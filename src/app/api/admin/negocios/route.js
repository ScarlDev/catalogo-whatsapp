import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireSuperadminSession } from '@/lib/auth';
import { INCLUDE_NEGOCIO_ADMIN, serializarNegocioAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

function whereActivo(ahora) {
  return {
    activo: true,
    plan: 'activo',
    suscripcionTerminaEn: { gt: ahora },
  };
}

function wherePrueba(ahora) {
  return {
    activo: true,
    plan: 'prueba',
    pruebaTerminaEn: { gt: ahora },
  };
}

export async function GET(request) {
  const { error } = await requireSuperadminSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const estado = searchParams.get('estado') || 'todos';
  const rawTake = Number(searchParams.get('take') || 50);
  const rawSkip = Number(searchParams.get('skip') || 0);
  const take = Number.isInteger(rawTake) ? Math.min(100, Math.max(1, rawTake)) : 50;
  const skip = Number.isInteger(rawSkip) && rawSkip >= 0 ? rawSkip : 0;

  const ahora = new Date();
  const condiciones = [];

  if (q) {
    condiciones.push({
      OR: [
        { nombre: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
        { whatsapp: { contains: q, mode: 'insensitive' } },
        {
          usuarios: {
            some: {
              rol: 'dueno',
              OR: [
                { email: { contains: q, mode: 'insensitive' } },
                { nombre: { contains: q, mode: 'insensitive' } },
              ],
            },
          },
        },
      ],
    });
  }

  if (estado === 'prueba') {
    condiciones.push(wherePrueba(ahora));
  } else if (estado === 'activos') {
    condiciones.push(whereActivo(ahora));
  } else if (estado === 'vencidos') {
    condiciones.push({
      NOT: {
        OR: [whereActivo(ahora), wherePrueba(ahora)],
      },
    });
  }

  const where = condiciones.length > 0 ? { AND: condiciones } : {};

  const [filas, total, activos, prueba] = await Promise.all([
    prisma.negocio.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: take + 1,
      skip,
      include: INCLUDE_NEGOCIO_ADMIN,
    }),
    prisma.negocio.count(),
    prisma.negocio.count({ where: whereActivo(ahora) }),
    prisma.negocio.count({ where: wherePrueba(ahora) }),
  ]);

  const hasMore = filas.length > take;
  const pagina = hasMore ? filas.slice(0, take) : filas;

  return NextResponse.json({
    negocios: pagina.map(serializarNegocioAdmin),
    metricas: {
      total,
      activos,
      prueba,
      vencidos: Math.max(0, total - activos - prueba),
    },
    hasMore,
    nextSkip: hasMore ? skip + pagina.length : null,
  });
}
