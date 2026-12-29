import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SignJWT, jwtVerify } from 'jose';
import prisma from '@/lib/prisma';

export const SESSION_COOKIE_NAME = 'catalogo_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 días

function getJwtSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('AUTH_SECRET no está configurado o es demasiado corto (mín. 16 caracteres).');
  }
  return new TextEncoder().encode(secret);
}

export async function crearTokenSesion({ userId, rol, negocioId }) {
  return new SignJWT({ rol, negocioId: negocioId || null })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verificarTokenSesion(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload?.sub) return null;
    return {
      userId: String(payload.sub),
      rol: payload.rol || null,
      negocioId: payload.negocioId || null,
      iat: typeof payload.iat === 'number' ? payload.iat : null,
    };
  } catch {
    return null;
  }
}

export function establecerCookieSesion(response, token) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

export function limpiarCookieSesion(response) {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}

export async function obtenerSesionActual() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verificarTokenSesion(token);
  if (!payload?.userId) return null;

  const usuario = await prisma.usuario.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      negocioId: true,
      nombre: true,
      email: true,
      rol: true,
      passwordChangedAt: true,
      createdAt: true,
      negocio: {
        select: {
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
        },
      },
    },
  });

  if (!usuario) return null;

  if (usuario.passwordChangedAt) {
    const cambiadoMs = new Date(usuario.passwordChangedAt).getTime();
    const emitidoMs = typeof payload.iat === 'number' ? payload.iat * 1000 : 0;
    // Tolerancia de 1 segundo por redondeo de `iat` en segundos
    if (!emitidoMs || emitidoMs < cambiadoMs - 1000) {
      return null;
    }
  }

  return {
    userId: usuario.id,
    rol: usuario.rol,
    negocioId: usuario.negocioId,
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      negocioId: usuario.negocioId,
      createdAt: usuario.createdAt,
    },
    negocio: usuario.negocio,
  };
}

export async function requireAuth() {
  const session = await obtenerSesionActual();
  if (!session) {
    return {
      session: null,
      error: NextResponse.json(
        { error: 'Debes iniciar sesión para continuar.' },
        { status: 401 }
      ),
    };
  }
  return { session, error: null };
}

/**
 * Helper multi-cliente obligatorio para rutas privadas de negocio.
 * El negocioId SIEMPRE proviene de la sesión verificada en servidor, nunca del frontend.
 */
export async function requireNegocioSession() {
  const { session, error } = await requireAuth();
  if (error) return { session: null, error };

  if (!session.negocioId || !session.negocio) {
    return {
      session: null,
      error: NextResponse.json(
        { error: 'Esta cuenta no tiene un negocio asociado.' },
        { status: 403 }
      ),
    };
  }

  return { session, error: null };
}

export async function requireSuperadminSession() {
  const { session, error } = await requireAuth();
  if (error) return { session: null, error };

  if (session.rol !== 'superadmin') {
    return {
      session: null,
      error: NextResponse.json(
        { error: 'No tienes permisos para acceder a este recurso.' },
        { status: 403 }
      ),
    };
  }

  return { session, error: null };
}

export function generarTokenRecuperacion() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashTokenRecuperacion(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}
