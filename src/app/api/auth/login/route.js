import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { crearTokenSesion, establecerCookieSesion } from '@/lib/auth';
import { loginSchema, formatearErroresZod } from '@/lib/validators';
import { obtenerIpCliente, verificarRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const VENTANA_LOGIN_MS = 15 * 60 * 1000; // 15 minutos

// Hash dummy para mantener tiempos de respuesta consistentes cuando el correo no existe
const DUMMY_HASH = '$2a$10$CwTycUXWue0Thq9StjUM0uJ8lK6u4t1f9xY4J7q1rX3L7t9S5p1G2';

export async function POST(request) {
  const ip = obtenerIpCliente(request);
  const limiteIp = verificarRateLimit(`auth:login:ip:${ip}`, {
    maxIntentos: 10,
    ventanaMs: VENTANA_LOGIN_MS,
  });
  if (!limiteIp.permitido) {
    return NextResponse.json(
      { error: 'Demasiados intentos de inicio de sesión. Espera unos minutos e intenta nuevamente.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limiteIp.reintentarEnSegundos) },
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Ingresa un correo y contraseña válidos.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;

  const limiteEmail = verificarRateLimit(`auth:login:email:${ip}:${email}`, {
    maxIntentos: 8,
    ventanaMs: VENTANA_LOGIN_MS,
  });
  if (!limiteEmail.permitido) {
    return NextResponse.json(
      { error: 'Demasiados intentos para esta cuenta. Espera unos minutos e intenta nuevamente.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limiteEmail.reintentarEnSegundos) },
      }
    );
  }

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { email },
      select: {
        id: true,
        negocioId: true,
        nombre: true,
        email: true,
        passwordHash: true,
        rol: true,
        negocio: {
          select: {
            id: true,
            nombre: true,
            slug: true,
            whatsapp: true,
            plan: true,
            pruebaTerminaEn: true,
            suscripcionTerminaEn: true,
            activo: true,
          },
        },
      },
    });

    const hashAComparar = usuario ? usuario.passwordHash : DUMMY_HASH;
    const passwordValido = await bcrypt.compare(password, hashAComparar);

    if (!usuario || !passwordValido) {
      return NextResponse.json(
        { error: 'Correo o contraseña incorrectos.' },
        { status: 401 }
      );
    }

    const token = await crearTokenSesion({
      userId: usuario.id,
      rol: usuario.rol,
      negocioId: usuario.negocioId,
    });

    const response = NextResponse.json({
      usuario: {
        id: usuario.id,
        negocioId: usuario.negocioId,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
      negocio: usuario.negocio,
    });

    return establecerCookieSesion(response, token);
  } catch (error) {
    console.error('Error en login:', error);
    return NextResponse.json(
      { error: 'No se pudo iniciar sesión. Inténtalo nuevamente.' },
      { status: 500 }
    );
  }
}
