import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { estaVigente } from '@/lib/plan';
import { crearPedidoPublicoSchemaPorPais, formatearErroresZod } from '@/lib/validators';
import { construirMensajePedidoWhatsapp, construirUrlWhatsapp } from '@/lib/whatsapp';
import { obtenerIpCliente, verificarRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  const { slug } = await params;
  const slugLimpio = String(slug || '').trim().toLowerCase();

  const ip = obtenerIpCliente(request);
  const limite = verificarRateLimit(`pedido:${slugLimpio}:${ip}`, { maxPorMinuto: 20 });
  if (!limite.permitido) {
    return NextResponse.json(
      { error: 'Has enviado demasiados pedidos seguidos. Espera un minuto e intenta nuevamente.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limite.reintentarEnSegundos) },
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  // Honeypot anti-bot
  if (typeof body?.website === 'string' && body.website.trim().length > 0) {
    return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 });
  }

  try {
    const negocio = await prisma.negocio.findUnique({
      where: { slug: slugLimpio },
      select: {
        id: true,
        nombre: true,
        slug: true,
        whatsapp: true,
        pais: true,
        simboloMoneda: true,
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
        { error: 'Este catálogo está temporalmente pausado y no está recibiendo pedidos.' },
        { status: 403 }
      );
    }

    const parsed = crearPedidoPublicoSchemaPorPais(negocio.pais).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Revisa los datos de tu pedido.',
          errores: formatearErroresZod(parsed.error),
        },
        { status: 400 }
      );
    }

    const { clienteNombre, clienteTelefono, notaCliente, items } = parsed.data;

    const idsSolicitados = items.map((i) => i.productoId);

    // El backend manda: busca únicamente productos activos pertenecientes a este negocio
    const productosDb = await prisma.producto.findMany({
      where: {
        id: { in: idsSolicitados },
        negocioId: negocio.id,
        activo: true,
      },
      select: {
        id: true,
        nombre: true,
        precio: true,
      },
    });

    if (productosDb.length !== idsSolicitados.length) {
      return NextResponse.json(
        {
          error:
            'Uno o más productos ya no están disponibles. Actualiza la página e intenta nuevamente.',
        },
        { status: 400 }
      );
    }

    const mapaProductos = new Map(productosDb.map((p) => [p.id, p]));

    let totalCentavos = 0;
    const detallesPreparados = items.map((item) => {
      const prod = mapaProductos.get(item.productoId);
      const precioCentavos = Math.round(Number(prod.precio) * 100);
      const subtotalCentavos = precioCentavos * item.cantidad;
      totalCentavos += subtotalCentavos;

      return {
        productoId: prod.id,
        nombreProducto: prod.nombre,
        precioUnitario: (precioCentavos / 100).toFixed(2),
        cantidad: item.cantidad,
        subtotal: (subtotalCentavos / 100).toFixed(2),
      };
    });

    const totalFormateado = (totalCentavos / 100).toFixed(2);

    // Incremento atómico del correlativo y creación del pedido + detalles en una transacción
    const pedidoCreado = await prisma.$transaction(async (tx) => {
      const negActualizado = await tx.negocio.update({
        where: { id: negocio.id },
        data: { ultimoNumeroPedido: { increment: 1 } },
        select: { ultimoNumeroPedido: true },
      });

      const codigo = `PED-${String(negActualizado.ultimoNumeroPedido).padStart(3, '0')}`;

      return tx.pedido.create({
        data: {
          negocioId: negocio.id,
          codigo,
          clienteNombre,
          clienteTelefono,
          notaCliente,
          total: totalFormateado,
          estado: 'nuevo',
          detalles: {
            create: detallesPreparados,
          },
        },
        include: { detalles: true },
      });
    });

    const detallesRespuesta = pedidoCreado.detalles.map((d) => ({
      id: d.id,
      productoId: d.productoId,
      nombreProducto: d.nombreProducto,
      precioUnitario: Number(d.precioUnitario).toFixed(2),
      cantidad: d.cantidad,
      subtotal: Number(d.subtotal).toFixed(2),
    }));

    const mensajeTexto = construirMensajePedidoWhatsapp({
      nombreNegocio: negocio.nombre,
      codigo: pedidoCreado.codigo,
      clienteNombre: pedidoCreado.clienteNombre,
      clienteTelefono: pedidoCreado.clienteTelefono,
      notaCliente: pedidoCreado.notaCliente,
      simboloMoneda: negocio.simboloMoneda,
      total: Number(pedidoCreado.total).toFixed(2),
      detalles: detallesRespuesta,
    });

    const whatsappUrl = construirUrlWhatsapp(negocio.whatsapp, mensajeTexto, negocio.pais);

    return NextResponse.json(
      {
        pedido: {
          id: pedidoCreado.id,
          codigo: pedidoCreado.codigo,
          clienteNombre: pedidoCreado.clienteNombre,
          clienteTelefono: pedidoCreado.clienteTelefono,
          notaCliente: pedidoCreado.notaCliente,
          total: Number(pedidoCreado.total).toFixed(2),
          estado: pedidoCreado.estado,
          createdAt: pedidoCreado.createdAt,
          detalles: detallesRespuesta,
        },
        whatsappUrl,
        mensajeTexto,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creando pedido público:', error);
    return NextResponse.json(
      { error: 'No se pudo registrar tu pedido. Inténtalo nuevamente.' },
      { status: 500 }
    );
  }
}
