import { after, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generarTokenRecuperacion, hashTokenRecuperacion } from '@/lib/auth';
import { correoConfigurado, enviarCorreoRecuperacion } from '@/lib/mail';
import { olvidePasswordSchema, formatearErroresZod } from '@/lib/validators';
import { obtenerIpCliente, verificarRateLimit } from '@/lib/rate-limit';
import { getAppUrl, getPublicHttpsOrigin } from '@/lib/env';

export const dynamic = 'force-dynamic';

const EXPIRACION_MS = 60 * 60 * 1000; // 60 minutos
const VENTANA_RESET_MS = 15 * 60 * 1000; // 15 minutos
const MENSAJE_GENERICO =
  'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.';

export async function POST(request) {
  const ip = obtenerIpCliente(request);
  const limiteIp = verificarRateLimit(`auth:reset:ip:${ip}`, {
    maxIntentos: 5,
    ventanaMs: VENTANA_RESET_MS,
  });
  if (!limiteIp.permitido) {
    return NextResponse.json(
      { error: 'Has solicitado demasiados enlaces de recuperación. Espera unos minutos.' },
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

  const parsed = olvidePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Ingresa un correo electrónico válido.',
        errores: formatearErroresZod(parsed.error),
      },
      { status: 400 }
    );
  }

  const { email } = parsed.data;

  const limiteEmail = verificarRateLimit(`auth:reset:email:${email}`, {
    maxIntentos: 3,
    ventanaMs: VENTANA_RESET_MS,
  });
  if (!limiteEmail.permitido) {
    return NextResponse.json(
      { error: 'Ya enviamos varios enlaces recientemente. Revisa tu bandeja o espera unos minutos.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limiteEmail.reintentarEnSegundos) },
      }
    );
  }

  const esProduccion = process.env.NODE_ENV === 'production';
  const appUrl = esProduccion ? getPublicHttpsOrigin() : getAppUrl();
  if (esProduccion && (!correoConfigurado() || !appUrl)) {
    console.error('Recuperación no disponible: revisa el correo y APP_URL en producción.');
    return NextResponse.json(
      {
        error:
          'El envío de correos de recuperación no está disponible en este momento. Contáctanos por soporte.',
      },
      { status: 503 }
    );
  }

  // Responde antes de consultar la cuenta o al proveedor para no distinguir correos por latencia.
  after(async () => {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { email },
        select: { id: true, nombre: true, email: true },
      });
      if (!usuario) return;

      const rawToken = generarTokenRecuperacion();
      const tokenHash = hashTokenRecuperacion(rawToken);
      const ahora = new Date();
      const expiraEn = new Date(ahora.getTime() + EXPIRACION_MS);

      await prisma.$transaction([
        // Invalida tokens anteriores no usados del mismo usuario
        prisma.tokenRecuperacion.updateMany({
          where: { usuarioId: usuario.id, usadoEn: null },
          data: { usadoEn: ahora },
        }),
        prisma.tokenRecuperacion.create({
          data: {
            usuarioId: usuario.id,
            tokenHash,
            expiraEn,
          },
        }),
      ]);

      const resetUrl = `${appUrl}/restablecer-password?token=${encodeURIComponent(rawToken)}`;

      await enviarCorreoRecuperacion({
        to: usuario.email,
        nombre: usuario.nombre,
        resetUrl,
      });
    } catch (error) {
      // No imprimir datos de la cuenta ni el enlace en los logs.
      console.error('No se pudo completar la solicitud de recuperación.', {
        codigo: error?.code || error?.name,
        estadoProveedor: error?.responseCode || error?.status,
      });
    }
  });

  return NextResponse.json({ ok: true, message: MENSAJE_GENERICO });
}
