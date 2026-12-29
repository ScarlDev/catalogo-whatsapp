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
  const proveedor = process.env.RESEND_API_KEY?.trim() || process.env.SMTP_HOST?.trim();
  if (!proveedor) return false;
  if (process.env.NODE_ENV !== 'production') return true;

  const from = process.env.MAIL_FROM?.trim() || '';
  const direccion = from.match(/<([^<>]+)>$/)?.[1] || from;
  const tieneDominio = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(direccion);
  const usaEjemplo = /@(?:[^@]+\.)?(?:tuapp\.com|example\.(?:com|net|org))$|\.(?:local|localhost|test|example|invalid)$/i.test(direccion);
  return tieneDominio && !usaEjemplo;
}

export async function enviarCorreoRecuperacion({ to, nombre, resetUrl }) {
  if (process.env.NODE_ENV === 'production' && !correoConfigurado()) {
    const err = new Error('Configura un proveedor de correo y un MAIL_FROM real en producción.');
    err.code = 'MAIL_NOT_CONFIGURED';
    throw err;
  }

  const from = process.env.MAIL_FROM?.trim() || 'CatálogoWhatsApp <no-reply@catalogowhatsapp.local>';
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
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
  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, text, html }),
    });

    if (!res.ok) {
      const error = new Error(`Error enviando correo con Resend (${res.status}).`);
      error.status = res.status;
      throw error;
    }

    return { proveedor: 'resend' };
  }

  // 2. Proveedor SMTP estándar (nodemailer)
  if (smtpHost) {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure: port === 465,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    });

    await transporter.sendMail({ from, to, subject, text, html });
    return { proveedor: 'smtp' };
  }

  // Solo en desarrollo local.
  console.log('\n======================================================');
  console.log('[DESARROLLO] Enlace de recuperación de contraseña:');
  console.log(`Para: ${to}`);
  console.log(`URL:  ${resetUrl}`);
  console.log('======================================================\n');

  return { proveedor: 'consola' };
}
