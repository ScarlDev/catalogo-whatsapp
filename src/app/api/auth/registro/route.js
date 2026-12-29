import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { calcularFinPrueba } from '@/lib/plan';
import { crearTokenSesion, establecerCookieSesion } from '@/lib/auth';
import { registroSchema, formatearErroresZod } from '@/lib/validators';
import { obtenerIpCliente, verificarRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const VENTANA_REGISTRO_MS = 15 * 60 * 1000; // 15 minutos

export async function POST(request) {
  const ip = obtenerIpCliente(request);
  const limite = verificarRateLimit(`auth:registro:${ip}`, {
    maxIntentos: 5,
    ventanaMs: VENTANA_REGISTRO_MS,
  });
  if (!limite.permitido) {
    return NextResponse.json(
      { error: 'Has realizado demasiados registros en poco tiempo. Espera unos minutos.' },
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

  const parsed = registroSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Revisa los datos ingresados.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const {
    nombreUsuario,
    email,
    password,
    nombreNegocio,
    slug,
    whatsapp,
    moneda,
    simboloMoneda,
    pais,
  } = parsed.data;

  try {
    const [usuarioExistente, negocioExistente] = await Promise.all([
      prisma.usuario.findUnique({ where: { email }, select: { id: true } }),
      prisma.negocio.findUnique({ where: { slug }, select: { id: true } }),
    ]);

    if (usuarioExistente || negocioExistente) {
      const errores = {};
      if (usuarioExistente) errores.email = 'Ya existe una cuenta registrada con este correo.';
      if (negocioExistente) errores.slug = 'Este link ya está ocupado. Elige otro.';
      return NextResponse.json(
        { error: 'Algunos datos ya están registrados.', errores },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const pruebaTerminaEn = calcularFinPrueba();

    const { negocio, usuario } = await prisma.$transaction(async (tx) => {
      const nuevoNegocio = await tx.negocio.create({
        data: {
          nombre: nombreNegocio,
          slug,
          whatsapp,
          ...(pais === 'PE' ? {} : { metodosPagoTexto: null }),
          moneda,
          simboloMoneda,
          pais,
          plan: 'prueba',
          pruebaTerminaEn,
          activo: true,
        },
        select: {
          id: true,
          nombre: true,
          slug: true,
          whatsapp: true,
          plan: true,
          pruebaTerminaEn: true,
          moneda: true,
          simboloMoneda: true,
          pais: true,
        },
      });

      const nuevoUsuario = await tx.usuario.create({
        data: {
          negocioId: nuevoNegocio.id,
          nombre: nombreUsuario,
          email,
          passwordHash,
          rol: 'dueno',
        },
        select: {
          id: true,
          negocioId: true,
          nombre: true,
          email: true,
          rol: true,
        },
      });

      return { negocio: nuevoNegocio, usuario: nuevoUsuario };
    });

    const token = await crearTokenSesion({
      userId: usuario.id,
      rol: usuario.rol,
      negocioId: negocio.id,
    });

    const response = NextResponse.json({ usuario, negocio }, { status: 201 });
    return establecerCookieSesion(response, token);
  } catch (error) {
    if (error?.code === 'P2002') {
      const target = Array.isArray(error?.meta?.target) ? error.meta.target.join(',') : '';
      const errores = {};
      if (target.includes('email')) {
        errores.email = 'Ya existe una cuenta registrada con este correo.';
      }
      if (target.includes('slug')) {
        errores.slug = 'Este link ya está ocupado. Elige otro.';
      }
      return NextResponse.json(
        { error: 'El correo o el link ya están registrados.', errores },
        { status: 409 }
      );
    }

    console.error('Error en registro:', error);
    return NextResponse.json(
      { error: 'No se pudo completar el registro. Inténtalo nuevamente.' },
      { status: 500 }
    );
  }
}
