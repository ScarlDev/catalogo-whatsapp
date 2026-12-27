import nodemailer from 'nodemailer';

function escaparHtml(texto) {
  return String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function correoConfigurado() {
  return Boolean(process.env.RESEND_API_KEY || process.env.SMTP_HOST);
}

export async function enviarCorreoRecuperacion({ to, nombre, resetUrl }) {
  const from = process.env.MAIL_FROM || 'CatálogoWhatsApp <no-reply@catalogowhatsapp.local>';
  const subject = 'Restablece tu contraseña — CatálogoWhatsApp';
  const nombreSeguro = escaparHtml(nombre);
  const urlSegura = escaparHtml(resetUrl);
  const text = [
    `Hola ${nombre || ''},`.trim(),
    '',
    'Recibimos una solicitud para restablecer la contraseña de tu cuenta en CatálogoWhatsApp.',
    `Abre este enlace para crear una nueva contraseña (válido por 60 minutos):`,
    resetUrl,
    '',
    'Si no solicitaste este cambio, puedes ignorar este mensaje.',
  ].join('\n');

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #059669;">Restablece tu contraseña</h2>
      <p>Hola ${nombreSeguro ? `<strong>${nombreSeguro}</strong>` : ''},</p>
      <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>CatálogoWhatsApp</strong>.</p>
      <p style="margin: 24px 0;">
        <a href="${urlSegura}" style="display: inline-block; background-color: #059669; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-weight: 600;">
          Crear nueva contraseña
        </a>
      </p>
      <p style="font-size: 13px; color: #475569;">Este enlace expira en 60 minutos y solo puede usarse una vez.</p>
      <p style="font-size: 12px; color: #64748b; word-break: break-all;">Si el botón no funciona, copia y pega este enlace: ${urlSegura}</p>
    </div>
  `;

  // 1. Proveedor Resend por API HTTP
  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, text, html }),
    });

    if (!res.ok) {
      const detalle = await res.text();
      throw new Error(`Error enviando correo con Resend (${res.status}): ${detalle}`);
    }

    return { proveedor: 'resend' };
  }

  // 2. Proveedor SMTP estándar (nodemailer)
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    });

    await transporter.sendMail({ from, to, subject, text, html });
    return { proveedor: 'smtp' };
  }

  // 3. En producción, exigir proveedor real (nunca imprimir tokens secretos en logs ni responder 200 silencioso)
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_CONSOLE_MAIL !== 'true') {
    const err = new Error(
      'Servicio de correo no configurado en producción (define RESEND_API_KEY o SMTP_HOST).'
    );
    err.code = 'MAIL_NOT_CONFIGURED';
    throw err;
  }

  // 4. Fallback en desarrollo local
  console.log('\n======================================================');
  console.log('[DESARROLLO] Enlace de recuperación de contraseña:');
  console.log(`Para: ${to}`);
  console.log(`URL:  ${resetUrl}`);
  console.log('======================================================\n');

  return { proveedor: 'consola' };
}
