import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import {
  crearTokenSesion,
  establecerCookieSesion,
  requireAuth,
} from '@/lib/auth';
import { cambiarPasswordSchema, formatearErroresZod } from '@/lib/validators';
import { verificarRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const VENTANA_CAMBIO_MS = 15 * 60 * 1000; // 15 minutos

export async function POST(request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const limite = verificarRateLimit(`auth:cambiar-password:${session.userId}`, {
    maxIntentos: 5,
    ventanaMs: VENTANA_CAMBIO_MS,
  });
  if (!limite.permitido) {
    return NextResponse.json(
      { error: 'Demasiados intentos de cambio de contraseña. Espera unos minutos.' },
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

  const parsed = cambiarPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los datos ingresados.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const { passwordActual, passwordNueva } = parsed.data;

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: session.userId },
      select: { id: true, passwordHash: true, rol: true, negocioId: true },
    });

    if (!usuario) {
      return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 });
    }

    const coincide = await bcrypt.compare(passwordActual, usuario.passwordHash);
    if (!coincide) {
      return NextResponse.json(
        {
          error: 'Tu contraseña actual es incorrecta.',
          errores: { passwordActual: 'Contraseña actual incorrecta.' },
        },
        { status: 400 }
      );
    }

    const nuevoHash = await bcrypt.hash(passwordNueva, 10);
    const ahora = new Date();

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        passwordHash: nuevoHash,
        passwordChangedAt: ahora,
      },
    });

    // Emite un nuevo JWT para mantener activa la sesión actual y revocar otros dispositivos
    const nuevoToken = await crearTokenSesion({
      userId: usuario.id,
      rol: usuario.rol,
      negocioId: usuario.negocioId,
    });

    const response = NextResponse.json({
      ok: true,
      message: 'Contraseña actualizada correctamente.',
    });
    return establecerCookieSesion(response, nuevoToken);
  } catch (err) {
    console.error('Error cambiando contraseña:', err);
    return NextResponse.json(
      { error: 'No se pudo actualizar tu contraseña. Inténtalo nuevamente.' },
      { status: 500 }
    );
  }
}
