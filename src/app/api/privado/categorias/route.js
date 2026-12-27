import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { estaVigente } from '@/lib/plan';
import { categoriaSchema, formatearErroresZod } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  const categorias = await prisma.categoria.findMany({
    where: { negocioId: session.negocioId },
    orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
    include: {
      _count: {
        select: { productos: true },
      },
    },
  });

  return NextResponse.json({
    categorias: categorias.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      orden: c.orden,
      totalProductos: c._count.productos,
      createdAt: c.createdAt,
    })),
  });
}

export async function POST(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  if (!estaVigente(session.negocio)) {
    return NextResponse.json(
      { error: 'Tu catálogo está pausado. Activa o renueva tu plan para crear nuevas categorías.' },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  const parsed = categoriaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los datos de la categoría.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const duplicada = await prisma.categoria.findFirst({
    where: {
      negocioId: session.negocioId,
      nombre: { equals: parsed.data.nombre, mode: 'insensitive' },
    },
    select: { id: true },
  });
  if (duplicada) {
    return NextResponse.json(
      {
        error: 'Ya existe una categoría con ese nombre.',
        errores: { nombre: 'Ya existe una categoría con ese nombre.' },
      },
      { status: 409 }
    );
  }

  let orden = parsed.data.orden;
  if (orden === undefined) {
    const ultima = await prisma.categoria.findFirst({
      where: { negocioId: session.negocioId },
      orderBy: { orden: 'desc' },
      select: { orden: true },
    });
    orden = (ultima?.orden ?? 0) + 1;
  }

  const categoria = await prisma.categoria.create({
    data: {
      negocioId: session.negocioId,
      nombre: parsed.data.nombre,
      orden,
    },
  });

  return NextResponse.json(
    {
      categoria: {
        id: categoria.id,
        nombre: categoria.nombre,
        orden: categoria.orden,
        totalProductos: 0,
        createdAt: categoria.createdAt,
      },
    },
    { status: 201 }
  );
}
