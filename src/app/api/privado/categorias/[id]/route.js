import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { actualizarCategoriaSchema, formatearErroresZod } from '@/lib/validators';

export const dynamic = 'force-dynamic';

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

  const parsed = actualizarCategoriaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los datos de la categoría.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const existente = await prisma.categoria.findFirst({
    where: { id, negocioId: session.negocioId },
    select: { id: true },
  });

  if (!existente) {
    return NextResponse.json({ error: 'Categoría no encontrada.' }, { status: 404 });
  }

  if (parsed.data.nombre !== undefined) {
    const duplicada = await prisma.categoria.findFirst({
      where: {
        negocioId: session.negocioId,
        NOT: { id: existente.id },
        nombre: { equals: parsed.data.nombre, mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (duplicada) {
      return NextResponse.json(
        {
          error: 'Ya existe otra categoría con ese nombre.',
          errores: { nombre: 'Ya existe otra categoría con ese nombre.' },
        },
        { status: 409 }
      );
    }
  }

  const categoria = await prisma.categoria.update({
    where: { id: existente.id },
    data: parsed.data,
    include: {
      _count: { select: { productos: true } },
    },
  });

  return NextResponse.json({
    categoria: {
      id: categoria.id,
      nombre: categoria.nombre,
      orden: categoria.orden,
      totalProductos: categoria._count.productos,
      createdAt: categoria.createdAt,
    },
  });
}

export async function DELETE(_request, { params }) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  const { id } = await params;

  const eliminado = await prisma.categoria.deleteMany({
    where: { id, negocioId: session.negocioId },
  });

  if (eliminado.count === 0) {
    return NextResponse.json({ error: 'Categoría no encontrada.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
