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
      nombre: true,
      slug: true,
      whatsapp: true,
      logoUrl: true,
      descripcionCorta: true,
      metodosPagoTexto: true,
      yapeNumero: true,
      yapeTitular: true,
      yapeQrUrl: true,
      aceptaDelivery: true,
      aceptaRecojo: true,
      costoDelivery: true,
      direccionLocal: true,
      abiertoAhora: true,
      horarioTexto: true,
      moneda: true,
      simboloMoneda: true,
      pais: true,
      plan: true,
      pruebaTerminaEn: true,
      suscripcionTerminaEn: true,
      activo: true,
      categorias: {
        orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          nombre: true,
          orden: true,
        },
      },
    },
  });

  if (!negocio || !negocio.activo) {
    return NextResponse.json({ error: 'Catálogo no encontrado.' }, { status: 404 });
  }

  const vigente = estaVigente(negocio);

  return NextResponse.json({
    negocio: {
      nombre: negocio.nombre,
      slug: negocio.slug,
      whatsapp: negocio.whatsapp,
      logoUrl: negocio.logoUrl,
      descripcionCorta: negocio.descripcionCorta,
      metodosPagoTexto: negocio.metodosPagoTexto,
      yapeNumero: negocio.yapeNumero,
      yapeTitular: negocio.yapeTitular,
      yapeQrUrl: negocio.yapeQrUrl,
      aceptaDelivery: negocio.aceptaDelivery,
      aceptaRecojo: negocio.aceptaRecojo,
      costoDelivery:
        negocio.costoDelivery !== null && negocio.costoDelivery !== undefined
          ? Number(negocio.costoDelivery).toFixed(2)
          : null,
      direccionLocal: negocio.direccionLocal,
      abiertoAhora: negocio.abiertoAhora,
      horarioTexto: negocio.horarioTexto,
      moneda: negocio.moneda,
      simboloMoneda: negocio.simboloMoneda,
      pais: negocio.pais,
      vigente,
    },
    categorias: vigente ? negocio.categorias : [],
  });
}
