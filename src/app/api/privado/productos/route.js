import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { estaVigente, obtenerLimiteProductos } from '@/lib/plan';
import { crearProductoSchemaPorNegocio, formatearErroresZod } from '@/lib/validators';

export const dynamic = 'force-dynamic';

const INCLUDE_PRODUCTO = {
  categoria: { select: { id: true, nombre: true } },
  gruposOpciones: {
    orderBy: { orden: 'asc' },
    include: { opciones: { orderBy: { orden: 'asc' } } },
  },
};

function serializarProducto(p) {
  return {
    id: p.id,
    categoriaId: p.categoriaId,
    categoria: p.categoria || null,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: Number(p.precio).toFixed(2),
    fotoUrl: p.fotoUrl,
    fotoPublicId: p.fotoPublicId,
    activo: p.activo,
    orden: p.orden,
    gruposOpciones: (p.gruposOpciones || []).map((g) => ({
      id: g.id,
      nombre: g.nombre,
      obligatorio: g.obligatorio,
      seleccionMultiple: g.seleccionMultiple,
      maxSelecciones: g.maxSelecciones,
      orden: g.orden,
      opciones: (g.opciones || []).map((o) => ({
        id: o.id,
        nombre: o.nombre,
        precioExtra: Number(o.precioExtra).toFixed(2),
        orden: o.orden,
      })),
    })),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export async function GET(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const categoriaId = searchParams.get('categoriaId');
  const activoParam = searchParams.get('activo');
  const q = (searchParams.get('q') || '').trim();

  const where = { negocioId: session.negocioId };

  if (categoriaId === 'sin-categoria') {
    where.categoriaId = null;
  } else if (categoriaId) {
    where.categoriaId = categoriaId;
  }

  if (activoParam === 'true') where.activo = true;
  if (activoParam === 'false') where.activo = false;

  if (q) {
    where.OR = [
      { nombre: { contains: q, mode: 'insensitive' } },
      { descripcion: { contains: q, mode: 'insensitive' } },
    ];
  }

  const productos = await prisma.producto.findMany({
    where,
    orderBy: [{ orden: 'asc' }, { createdAt: 'desc' }],
    include: INCLUDE_PRODUCTO,
  });

  return NextResponse.json({
    productos: productos.map(serializarProducto),
  });
}

export async function POST(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  if (!estaVigente(session.negocio)) {
    return NextResponse.json(
      { error: 'Tu catálogo está pausado. Activa o renueva tu plan para agregar nuevos productos.' },
      { status: 403 }
    );
  }

  const limiteProductos = obtenerLimiteProductos(session.negocio);
  const totalActual = await prisma.producto.count({
    where: { negocioId: session.negocioId },
  });
  if (totalActual >= limiteProductos) {
    return NextResponse.json(
      {
        error:
          session.negocio.plan === 'prueba'
            ? `Alcanzaste el límite de ${limiteProductos} productos del periodo de prueba. Activa el plan mensual para subir más.`
            : `Alcanzaste el límite de ${limiteProductos} productos para tu catálogo.`,
      },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  const parsed = crearProductoSchemaPorNegocio(session.negocioId).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los datos del producto.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Verifica pertenencia de la categoría al negocio de la sesión
  if (data.categoriaId) {
    const cat = await prisma.categoria.findFirst({
      where: { id: data.categoriaId, negocioId: session.negocioId },
      select: { id: true },
    });
    if (!cat) {
      return NextResponse.json(
        {
          error: 'La categoría seleccionada no existe en tu negocio.',
          errores: { categoriaId: 'Categoría inválida.' },
        },
        { status: 400 }
      );
    }
  }

  const producto = await prisma.producto.create({
    data: {
      negocioId: session.negocioId,
      categoriaId: data.categoriaId,
      nombre: data.nombre,
      descripcion: data.descripcion,
      precio: data.precio,
      fotoUrl: data.fotoUrl,
      fotoPublicId: data.fotoPublicId,
      activo: data.activo,
      orden: data.orden,
      ...(data.gruposOpciones?.length
        ? {
            gruposOpciones: {
              create: data.gruposOpciones.map((g, gIdx) => ({
                nombre: g.nombre,
                obligatorio: Boolean(g.obligatorio),
                seleccionMultiple: Boolean(g.seleccionMultiple),
                maxSelecciones: g.seleccionMultiple ? g.maxSelecciones ?? null : null,
                orden: gIdx,
                opciones: {
                  create: g.opciones.map((o, oIdx) => ({
                    nombre: o.nombre,
                    precioExtra: o.precioExtra,
                    orden: oIdx,
                  })),
                },
              })),
            },
          }
        : {}),
    },
    include: INCLUDE_PRODUCTO,
  });

  return NextResponse.json({ producto: serializarProducto(producto) }, { status: 201 });
}
