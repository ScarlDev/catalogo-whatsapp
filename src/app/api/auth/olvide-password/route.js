import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generarTokenRecuperacion, hashTokenRecuperacion } from '@/lib/auth';
import { correoConfigurado, enviarCorreoRecuperacion } from '@/lib/mail';
import { olvidePasswordSchema, formatearErroresZod } from '@/lib/validators';
import { obtenerIpCliente, verificarRateLimit } from '@/lib/rate-limit';
import { getAppUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

const EXPIRACION_MS = 60 * 60 * 1000; // 60 minutos
const VENTANA_RESET_MS = 15 * 60 * 1000; // 15 minutos
const MENSAJE_GENERICO =
  'Si el correo está registrado, enviamos un enlace para restablecer tu contraseña.';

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

  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_CONSOLE_MAIL !== 'true' &&
    !correoConfigurado()
  ) {
    console.error('Error de configuración en olvide-password: proveedor de correo no configurado.');
    return NextResponse.json(
      {
        error:
          'El envío de correos de recuperación no está disponible en este momento. Contáctanos por soporte.',
      },
      { status: 503 }
    );
  }

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { email },
      select: { id: true, nombre: true, email: true },
    });

    if (usuario) {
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

      const appUrl = getAppUrl(request);
      const resetUrl = `${appUrl}/restablecer-password?token=${encodeURIComponent(rawToken)}`;

      try {
        await enviarCorreoRecuperacion({
          to: usuario.email,
          nombre: usuario.nombre,
          resetUrl,
        });
      } catch (mailError) {
        // Registra el fallo pero mantiene respuesta uniforme para no revelar si el correo existe
        console.error('Error enviando correo de recuperación:', mailError);
      }
    }

    // Siempre respuesta genérica para no revelar si el correo existe
    return NextResponse.json({ ok: true, message: MENSAJE_GENERICO });
  } catch (error) {
    console.error('Error en olvide-password:', error);
    return NextResponse.json(
      { error: 'No se pudo procesar la solicitud. Inténtalo nuevamente.' },
      { status: 500 }
    );
  }
}
