import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { estaVigente } from '@/lib/plan';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const { slug } = await params;
  const slugLimpio = String(slug || '').trim().toLowerCase();

  const negocio = await prisma.negocio.findUnique({
    where: { slug: slugLimpio },
    select: {
      id: true,
      plan: true,
      pruebaTerminaEn: true,
      suscripcionTerminaEn: true,
      activo: true,
    },
  });

  if (!negocio || !negocio.activo) {
    return NextResponse.json({ error: 'Catálogo no encontrado.' }, { status: 404 });
  }

  if (!estaVigente(negocio)) {
    return NextResponse.json(
      { error: 'Este catálogo está temporalmente pausado.' },
      { status: 403 }
    );
  }

  const productos = await prisma.producto.findMany({
    where: {
      negocioId: negocio.id,
      activo: true,
    },
    orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
    select: {
      id: true,
      categoriaId: true,
      nombre: true,
      descripcion: true,
      precio: true,
      fotoUrl: true,
      orden: true,
      gruposOpciones: {
        orderBy: { orden: 'asc' },
        select: {
          id: true,
          nombre: true,
          obligatorio: true,
          seleccionMultiple: true,
          maxSelecciones: true,
          opciones: {
            orderBy: { orden: 'asc' },
            select: {
              id: true,
              nombre: true,
              precioExtra: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    productos: productos.map((p) => ({
      id: p.id,
      categoriaId: p.categoriaId,
      nombre: p.nombre,
      descripcion: p.descripcion,
      precio: Number(p.precio).toFixed(2),
      fotoUrl: p.fotoUrl,
      orden: p.orden,
      gruposOpciones: (p.gruposOpciones || []).map((g) => ({
        id: g.id,
        nombre: g.nombre,
        obligatorio: g.obligatorio,
        seleccionMultiple: g.seleccionMultiple,
        maxSelecciones: g.maxSelecciones,
        opciones: (g.opciones || []).map((o) => ({
          id: o.id,
          nombre: o.nombre,
          precioExtra: Number(o.precioExtra).toFixed(2),
        })),
      })),
    })),
  });
}
