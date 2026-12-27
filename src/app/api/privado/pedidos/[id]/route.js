import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { actualizarEstadoPedidoSchema, formatearErroresZod } from '@/lib/validators';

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

  const parsed = actualizarEstadoPedidoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Estado de pedido inválido.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const existente = await prisma.pedido.findFirst({
    where: { id, negocioId: session.negocioId },
    select: { id: true },
  });

  if (!existente) {
    return NextResponse.json({ error: 'Pedido no encontrado.' }, { status: 404 });
  }

  const pedido = await prisma.pedido.update({
    where: { id: existente.id },
    data: { estado: parsed.data.estado },
    include: { detalles: true },
  });

  return NextResponse.json({
    pedido: {
      id: pedido.id,
      codigo: pedido.codigo,
      clienteNombre: pedido.clienteNombre,
      clienteTelefono: pedido.clienteTelefono,
      notaCliente: pedido.notaCliente,
      total: Number(pedido.total).toFixed(2),
      estado: pedido.estado,
      createdAt: pedido.createdAt,
      updatedAt: pedido.updatedAt,
      detalles: pedido.detalles.map((d) => ({
        id: d.id,
        productoId: d.productoId,
        nombreProducto: d.nombreProducto,
        precioUnitario: Number(d.precioUnitario).toFixed(2),
        cantidad: d.cantidad,
        subtotal: Number(d.subtotal).toFixed(2),
      })),
    },
  });
}
