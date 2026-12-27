import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { hashTokenRecuperacion } from '@/lib/auth';
import { restablecerPasswordSchema, formatearErroresZod } from '@/lib/validators';
import { obtenerIpCliente, verificarRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const VENTANA_RESTABLECER_MS = 15 * 60 * 1000; // 15 minutos

export async function POST(request) {
  const ip = obtenerIpCliente(request);
  const limite = verificarRateLimit(`auth:restablecer:${ip}`, {
    maxIntentos: 10,
    ventanaMs: VENTANA_RESTABLECER_MS,
  });
  if (!limite.permitido) {
    return NextResponse.json(
      { error: 'Demasiados intentos. Espera unos minutos e intenta nuevamente.' },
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

  const parsed = restablecerPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los datos ingresados.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const { token, password } = parsed.data;
  const tokenHash = hashTokenRecuperacion(token);
  const ahora = new Date();

  try {
    const registroToken = await prisma.tokenRecuperacion.findUnique({
      where: { tokenHash },
      select: { id: true, usuarioId: true, expiraEn: true, usadoEn: true },
    });

    if (!registroToken || registroToken.usadoEn || registroToken.expiraEn <= ahora) {
      return NextResponse.json(
        { error: 'El enlace es inválido o ha expirado. Solicita uno nuevo.' },
        { status: 400 }
      );
    }

    const nuevoPasswordHash = await bcrypt.hash(password, 10);

    const actualizado = await prisma.$transaction(async (tx) => {
      // Marca el token como usado de forma atómica para evitar uso simultáneo doble
      const consumido = await tx.tokenRecuperacion.updateMany({
        where: {
          id: registroToken.id,
          usadoEn: null,
          expiraEn: { gt: ahora },
        },
        data: { usadoEn: ahora },
      });

      if (consumido.count !== 1) {
        return false;
      }

      await tx.usuario.update({
        where: { id: registroToken.usuarioId },
        data: {
          passwordHash: nuevoPasswordHash,
          passwordChangedAt: ahora,
        },
      });

      await tx.tokenRecuperacion.updateMany({
        where: { usuarioId: registroToken.usuarioId, usadoEn: null },
        data: { usadoEn: ahora },
      });

      return true;
    });

    if (!actualizado) {
      return NextResponse.json(
        { error: 'El enlace ya fue utilizado o ha expirado. Solicita uno nuevo.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.',
    });
  } catch (error) {
    console.error('Error en restablecer-password:', error);
    return NextResponse.json(
      { error: 'No se pudo actualizar la contraseña. Inténtalo nuevamente.' },
      { status: 500 }
    );
  }
}
