import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { actualizarProductoSchemaPorNegocio, formatearErroresZod } from '@/lib/validators';
import { eliminarImagen } from '@/lib/upload';

export const dynamic = 'force-dynamic';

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
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export async function GET(_request, { params }) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  const { id } = await params;

  const producto = await prisma.producto.findFirst({
    where: { id, negocioId: session.negocioId },
    include: { categoria: { select: { id: true, nombre: true } } },
  });

  if (!producto) {
    return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
  }

  return NextResponse.json({ producto: serializarProducto(producto) });
}

export async function PATCH(request, { params }) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  const parsed = actualizarProductoSchemaPorNegocio(session.negocioId).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los datos del producto.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const existente = await prisma.producto.findFirst({
    where: { id, negocioId: session.negocioId },
    select: { id: true, fotoPublicId: true },
  });

  if (!existente) {
    return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
  }

  const data = parsed.data;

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

  const producto = await prisma.producto.update({
    where: { id: existente.id },
    data,
    include: { categoria: { select: { id: true, nombre: true } } },
  });

  if (
    existente.fotoPublicId &&
    data.fotoPublicId !== undefined &&
    data.fotoPublicId !== existente.fotoPublicId
  ) {
    await eliminarImagen(existente.fotoPublicId, session.negocioId);
  }

  return NextResponse.json({ producto: serializarProducto(producto) });
}

export async function DELETE(_request, { params }) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  const { id } = await params;

  const existente = await prisma.producto.findFirst({
    where: { id, negocioId: session.negocioId },
    select: { id: true, fotoPublicId: true },
  });

  if (!existente) {
    return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
  }

  const eliminado = await prisma.producto.deleteMany({
    where: { id: existente.id, negocioId: session.negocioId },
  });

  if (eliminado.count === 0) {
    return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
  }

  if (existente.fotoPublicId) {
    await eliminarImagen(existente.fotoPublicId, session.negocioId);
  }

  return NextResponse.json({ ok: true });
}
