import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { estaVigente, obtenerLimiteProductos } from '@/lib/plan';
import { formatearErroresZod } from '@/lib/validators';

export const dynamic = 'force-dynamic';

const itemImportarSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio.').max(100, 'Máximo 100 caracteres.'),
  precio: z
    .preprocess((val) => {
      if (typeof val === 'string') return Number(val.trim().replace(',', '.'));
      return Number(val);
    }, z.number().finite().min(0, 'Precio inválido.').max(99999.99, 'Precio demasiado alto.'))
    .transform((n) => n.toFixed(2)),
  descripcion: z
    .string()
    .trim()
    .max(400)
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v ?? null)),
  categoria: z
    .string()
    .trim()
    .max(60)
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v ?? null)),
});

const importarLoteSchema = z.object({
  productos: z
    .array(itemImportarSchema)
    .min(1, 'Agrega al menos un producto para importar.')
    .max(50, 'Puedes importar hasta 50 productos por lote.'),
});

export async function POST(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  if (!estaVigente(session.negocio)) {
    return NextResponse.json(
      { error: 'Tu catálogo está pausado. Activa o renueva tu plan para publicar productos.' },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  const parsed = importarLoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los productos antes de publicar.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const items = parsed.data.productos;
  const limiteProductos = obtenerLimiteProductos(session.negocio);
  const totalActual = await prisma.producto.count({
    where: { negocioId: session.negocioId },
  });

  if (totalActual + items.length > limiteProductos) {
    const disponibles = Math.max(0, limiteProductos - totalActual);
    return NextResponse.json(
      {
        error:
          disponibles === 0
            ? `Alcanzaste el límite de ${limiteProductos} productos de tu plan.`
            : `Solo tienes espacio para ${disponibles} productos más en tu plan actual (${totalActual}/${limiteProductos}). Quita algunos ítems antes de publicar.`,
      },
      { status: 403 }
    );
  }

  try {
    const creados = await prisma.$transaction(async (tx) => {
      const categoriasExistentes = await tx.categoria.findMany({
        where: { negocioId: session.negocioId },
        select: { id: true, nombre: true, orden: true },
      });

      const mapaCategorias = new Map(
        categoriasExistentes.map((c) => [c.nombre.trim().toLowerCase(), c.id])
      );
      let siguienteOrdenCat = categoriasExistentes.length;

      for (const item of items) {
        if (!item.categoria) continue;
        const clave = item.categoria.trim().toLowerCase();
        if (!mapaCategorias.has(clave)) {
          const nueva = await tx.categoria.create({
            data: {
              negocioId: session.negocioId,
              nombre: item.categoria.trim(),
              orden: siguienteOrdenCat,
            },
            select: { id: true },
          });
          mapaCategorias.set(clave, nueva.id);
          siguienteOrdenCat += 1;
        }
      }

      const dataCrear = items.map((item, idx) => ({
        negocioId: session.negocioId,
        categoriaId: item.categoria
          ? mapaCategorias.get(item.categoria.trim().toLowerCase()) || null
          : null,
        nombre: item.nombre,
        descripcion: item.descripcion,
        precio: item.precio,
        activo: true,
        orden: totalActual + idx,
      }));

      await tx.producto.createMany({ data: dataCrear });
      return dataCrear.length;
    });

    return NextResponse.json({ ok: true, creados }, { status: 201 });
  } catch (err) {
    console.error('Error en importar-lote:', err);
    return NextResponse.json(
      { error: 'No se pudieron guardar los productos. Inténtalo nuevamente.' },
      { status: 500 }
    );
  }
}
