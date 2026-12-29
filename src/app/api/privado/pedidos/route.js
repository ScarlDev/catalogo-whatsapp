import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { ESTADOS_PEDIDO } from '@/lib/validators';

export const dynamic = 'force-dynamic';

function serializarPedido(p) {
  return {
    id: p.id,
    codigo: p.codigo,
    clienteNombre: p.clienteNombre,
    clienteTelefono: p.clienteTelefono,
    notaCliente: p.notaCliente,
    tipoEntrega: p.tipoEntrega || 'delivery',
    costoDelivery: Number(p.costoDelivery || 0).toFixed(2),
    direccionEntrega: p.direccionEntrega || null,
    total: Number(p.total).toFixed(2),
    estado: p.estado,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : p.updatedAt,
    detalles: p.detalles.map((d) => ({
      id: d.id,
      productoId: d.productoId,
      nombreProducto: d.nombreProducto,
      opcionesTexto: d.opcionesTexto || null,
      precioUnitario: Number(d.precioUnitario).toFixed(2),
      cantidad: d.cantidad,
      subtotal: Number(d.subtotal).toFixed(2),
    })),
  };
}

export async function GET(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const estado = searchParams.get('estado');
  const q = (searchParams.get('q') || '').trim();
  const cursor = (searchParams.get('cursor') || '').trim() || null;
  const rawTake = Number(searchParams.get('take') || 50);
  const take = Number.isInteger(rawTake) ? Math.min(100, Math.max(1, rawTake)) : 50;

  const where = { negocioId: session.negocioId };
  if (estado && ESTADOS_PEDIDO.includes(estado)) {
    where.estado = estado;
  }
  if (q) {
    where.OR = [
      { codigo: { contains: q, mode: 'insensitive' } },
      { clienteNombre: { contains: q, mode: 'insensitive' } },
      { clienteTelefono: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [filas, agrupado] = await Promise.all([
    prisma.pedido.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: take + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: { detalles: true },
    }),
    prisma.pedido.groupBy({
      by: ['estado'],
      where: { negocioId: session.negocioId },
      _count: { _all: true },
    }),
  ]);

  const hasMore = filas.length > take;
  const pagina = hasMore ? filas.slice(0, take) : filas;
  const nextCursor = hasMore ? pagina[pagina.length - 1]?.id || null : null;

  const conteos = { todos: 0, nuevo: 0, confirmado: 0, entregado: 0, cancelado: 0 };
  for (const row of agrupado) {
    conteos[row.estado] = row._count._all;
    conteos.todos += row._count._all;
  }

  return NextResponse.json({
    pedidos: pagina.map(serializarPedido),
    conteos,
    hasMore,
    nextCursor,
  });
}
