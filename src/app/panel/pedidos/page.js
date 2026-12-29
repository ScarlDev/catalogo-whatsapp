import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import PedidosManager from '@/components/panel/PedidosManager';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;

export default async function PanelPedidosPage() {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel/pedidos');

  const [filas, agrupado] = await Promise.all([
    prisma.pedido.findMany({
      where: { negocioId: session.negocioId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: PAGE_SIZE + 1,
      include: { detalles: true },
    }),
    prisma.pedido.groupBy({
      by: ['estado'],
      where: { negocioId: session.negocioId },
      _count: { _all: true },
    }),
  ]);

  const hasMoreInicial = filas.length > PAGE_SIZE;
  const pagina = hasMoreInicial ? filas.slice(0, PAGE_SIZE) : filas;
  const nextCursorInicial = hasMoreInicial ? pagina[pagina.length - 1]?.id || null : null;

  const conteosIniciales = { todos: 0, nuevo: 0, confirmado: 0, entregado: 0, cancelado: 0 };
  for (const row of agrupado) {
    conteosIniciales[row.estado] = row._count._all;
    conteosIniciales.todos += row._count._all;
  }

  const serializados = pagina.map((p) => ({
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
    createdAt: p.createdAt.toISOString(),
    detalles: p.detalles.map((d) => ({
      id: d.id,
      nombreProducto: d.nombreProducto,
      opcionesTexto: d.opcionesTexto || null,
      precioUnitario: Number(d.precioUnitario).toFixed(2),
      cantidad: d.cantidad,
      subtotal: Number(d.subtotal).toFixed(2),
    })),
  }));

  return (
    <PedidosManager
      pedidosIniciales={serializados}
      conteosIniciales={conteosIniciales}
      nextCursorInicial={nextCursorInicial}
      hasMoreInicial={hasMoreInicial}
      simboloMoneda={session.negocio.simboloMoneda}
      nombreNegocio={session.negocio.nombre}
      paisNegocio={session.negocio.pais}
      yapeNumero={session.negocio.yapeNumero || ''}
      yapeTitular={session.negocio.yapeTitular || ''}
    />
  );
}
