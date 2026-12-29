import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireNegocioSession } from '@/lib/auth';
import { estaVigente, diasRestantesPrueba } from '@/lib/plan';
import { crearActualizarNegocioSchema, formatearErroresZod } from '@/lib/validators';
import { eliminarImagen } from '@/lib/upload';

export const dynamic = 'force-dynamic';

const SELECT_NEGOCIO = {
  id: true,
  nombre: true,
  slug: true,
  whatsapp: true,
  logoUrl: true,
  logoPublicId: true,
  descripcionCorta: true,
  metodosPagoTexto: true,
  yapeNumero: true,
  yapeTitular: true,
  yapeQrUrl: true,
  yapeQrPublicId: true,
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
  createdAt: true,
};

export async function GET() {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  const negocio = await prisma.negocio.findUnique({
    where: { id: session.negocioId },
    select: SELECT_NEGOCIO,
  });

  if (!negocio) {
    return NextResponse.json({ error: 'Negocio no encontrado.' }, { status: 404 });
  }

  return NextResponse.json({
    negocio,
    vigencia: {
      vigente: estaVigente(negocio),
      diasRestantesPrueba: diasRestantesPrueba(negocio),
    },
  });
}

export async function PATCH(request) {
  const { session, error } = await requireNegocioSession();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  const schema = crearActualizarNegocioSchema(session.negocio.pais || 'PE', session.negocioId);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los datos ingresados.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const logoPublicIdAnterior = session.negocio.logoPublicId || null;
  const yapeQrPublicIdAnterior = session.negocio.yapeQrPublicId || null;

  try {
    if (data.slug && data.slug !== session.negocio.slug) {
      const ocupado = await prisma.negocio.findFirst({
        where: { slug: data.slug, NOT: { id: session.negocioId } },
        select: { id: true },
      });

      if (ocupado) {
        return NextResponse.json(
          {
            error: 'Este link ya está ocupado por otra tienda.',
            errores: { slug: 'Este link ya está ocupado. Elige otro.' },
          },
          { status: 409 }
        );
      }
    }

    const actualizado = await prisma.negocio.update({
      where: { id: session.negocioId },
      data,
      select: SELECT_NEGOCIO,
    });

    if (
      logoPublicIdAnterior &&
      data.logoPublicId !== undefined &&
      data.logoPublicId !== logoPublicIdAnterior
    ) {
      await eliminarImagen(logoPublicIdAnterior, session.negocioId);
    }

    if (
      yapeQrPublicIdAnterior &&
      data.yapeQrPublicId !== undefined &&
      data.yapeQrPublicId !== yapeQrPublicIdAnterior
    ) {
      await eliminarImagen(yapeQrPublicIdAnterior, session.negocioId);
    }

    return NextResponse.json({ negocio: actualizado });
  } catch (err) {
    if (err?.code === 'P2002') {
      return NextResponse.json(
        {
          error: 'Este link ya está ocupado.',
          errores: { slug: 'Este link ya está ocupado. Elige otro.' },
        },
        { status: 409 }
      );
    }
    console.error('Error actualizando negocio:', err);
    return NextResponse.json({ error: 'No se pudo actualizar tu negocio.' }, { status: 500 });
  }
}
