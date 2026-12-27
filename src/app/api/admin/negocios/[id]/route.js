import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireSuperadminSession } from '@/lib/auth';
import { sumarDias } from '@/lib/plan';
import { accionAdminNegocioSchema, formatearErroresZod } from '@/lib/validators';
import { INCLUDE_NEGOCIO_ADMIN, serializarNegocioAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

export async function PATCH(request, { params }) {
  const { error } = await requireSuperadminSession();
  if (error) return error;

  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  const parsed = accionAdminNegocioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Acción inválida.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const existente = await prisma.negocio.findUnique({
    where: { id },
    select: {
      id: true,
      plan: true,
      pruebaTerminaEn: true,
      suscripcionTerminaEn: true,
      activo: true,
    },
  });

  if (!existente) {
    return NextResponse.json({ error: 'Negocio no encontrado.' }, { status: 404 });
  }

  const ahora = new Date();
  const { accion, dias } = parsed.data;
  let dataActualizar;

  if (accion === 'activar_30_dias' || accion === 'activar_dias') {
    const diasSumar = accion === 'activar_dias' ? dias || 30 : 30;
    const base =
      existente.plan === 'activo' &&
      existente.suscripcionTerminaEn &&
      new Date(existente.suscripcionTerminaEn) > ahora
        ? new Date(existente.suscripcionTerminaEn)
        : ahora;

    dataActualizar = {
      plan: 'activo',
      activo: true,
      suscripcionTerminaEn: sumarDias(base, diasSumar),
    };
  } else if (accion === 'extender_prueba_7_dias') {
    if (
      existente.activo &&
      existente.plan === 'activo' &&
      existente.suscripcionTerminaEn &&
      new Date(existente.suscripcionTerminaEn) > ahora
    ) {
      return NextResponse.json(
        {
          error:
            'Este negocio ya tiene un plan mensual activo vigente. Usa "+30 días (Activar)" para extenderlo sin pasarlo a prueba.',
        },
        { status: 409 }
      );
    }

    const base =
      existente.pruebaTerminaEn && new Date(existente.pruebaTerminaEn) > ahora
        ? new Date(existente.pruebaTerminaEn)
        : ahora;

    dataActualizar = {
      plan: 'prueba',
      activo: true,
      pruebaTerminaEn: sumarDias(base, 7),
    };
  } else if (accion === 'pausar') {
    // Mantiene activo=true y plan='vencido' para mostrar pantalla pausada amable (sin 404 ni borrar datos)
    dataActualizar = {
      plan: 'vencido',
      activo: true,
    };
  }

  const actualizado = await prisma.negocio.update({
    where: { id: existente.id },
    data: dataActualizar,
    include: INCLUDE_NEGOCIO_ADMIN,
  });

  return NextResponse.json({
    negocio: serializarNegocioAdmin(actualizado),
  });
}
