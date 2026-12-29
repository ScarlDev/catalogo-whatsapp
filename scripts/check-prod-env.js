#!/usr/bin/env node
/**
 * Verificación pre-vuelo de variables de entorno de producción.
 * Uso en local:
 *   node scripts/check-prod-env.js .env.production
 * Uso dentro del contenedor:
 *   podman exec catalogo_app node scripts/check-prod-env.js
 */
const fs = require('fs');
const path = require('path');

function cargarArchivoEnv(ruta) {
  const contenido = fs.readFileSync(ruta, 'utf8');
  const vars = {};
  for (const linea of contenido.split(/\r?\n/)) {
    const trimmed = linea.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const clave = trimmed.slice(0, eq).trim();
    let valor = trimmed.slice(eq + 1).trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    vars[clave] = valor;
  }
  return vars;
}

const archivoArg = process.argv[2];
let env = { ...process.env };
if (archivoArg) {
  const ruta = path.resolve(archivoArg);
  if (!fs.existsSync(ruta)) {
    console.error(`❌ No se encontró el archivo: ${ruta}`);
    process.exit(1);
  }
  env = { ...env, ...cargarArchivoEnv(ruta) };
  console.log(`Verificando variables desde: ${ruta}\n`);
} else {
  console.log('Verificando variables de entorno del proceso actual...\n');
}

const errores = [];
const advertencias = [];

const reqStr = (k) => String(env[k] || '').trim();

// 1. Base de datos
const dbUrl = reqStr('DATABASE_URL');
const pgPass = reqStr('POSTGRES_PASSWORD');
if (!dbUrl) {
  errores.push('DATABASE_URL está vacío.');
} else if (dbUrl.includes('cambia_esta_clave') || dbUrl.includes('catalogo_dev_pass')) {
  errores.push('DATABASE_URL usa una contraseña de ejemplo/desarrollo.');
}
if (pgPass && (pgPass.includes('cambia_esta_clave') || pgPass.includes('CAMBIA_ESTA_CLAVE') || pgPass.length < 16)) {
  errores.push('POSTGRES_PASSWORD es débil o usa un placeholder (mínimo 16 caracteres).');
}

// 2. AUTH_SECRET
const authSecret = reqStr('AUTH_SECRET');
if (!authSecret || authSecret.length < 32) {
  errores.push('AUTH_SECRET debe tener al menos 32 caracteres (generar con: openssl rand -hex 32).');
} else if (/cambia|genera|secreto|desarrollo/i.test(authSecret)) {
  errores.push('AUTH_SECRET contiene un texto de ejemplo; reemplázalo por un valor aleatorio.');
}

// 3. APP_URL y dominio
const appUrl = reqStr('APP_URL');
const origen = URL.parse(appUrl);
if (
  !origen ||
  origen.protocol !== 'https:' ||
  origen.href !== `${origen.origin}/` ||
  /localhost|127\.0\.0\.1|tuapp\.com/i.test(origen.hostname)
) {
  errores.push('APP_URL debe ser el origen HTTPS público, sin ruta, parámetros ni credenciales.');
}
if (reqStr('DYNO') && reqStr('TRUST_PROXY_FORWARDED_FOR') !== 'true') {
  errores.push('En Heroku configura TRUST_PROXY_FORWARDED_FOR=true para separar los límites por IP.');
}

// 4. WhatsApp de soporte comercial
const soporteWa = reqStr('SOPORTE_WHATSAPP').replace(/\D/g, '');
if (!soporteWa || soporteWa.length < 10) {
  errores.push('SOPORTE_WHATSAPP no tiene un número internacional válido.');
} else if (/^(51)?999999999$/.test(soporteWa) || soporteWa.includes('XXXX')) {
  errores.push(`SOPORTE_WHATSAPP sigue con valor de ejemplo (${soporteWa}).`);
}

// 5. Cloudinary
const cName = reqStr('CLOUDINARY_CLOUD_NAME');
const cKey = reqStr('CLOUDINARY_API_KEY');
const cSec = reqStr('CLOUDINARY_API_SECRET');
if (!cName || !cKey || !cSec || /tu_cloud|tu_api/i.test(`${cName}${cKey}${cSec}`)) {
  errores.push('Cloudinary incompleto o con placeholders (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).');
}

// 6. Correo (Resend o SMTP)
const resend = reqStr('RESEND_API_KEY');
const smtpHost = reqStr('SMTP_HOST');
if ((!resend || resend.includes('xxxxxxxx')) && !smtpHost) {
  errores.push('Falta configurar correo real: define RESEND_API_KEY o SMTP_HOST.');
}
const mailFrom = reqStr('MAIL_FROM');
if (!mailFrom || /tuapp\.com|\.(?:local|test|example|invalid)(?:>|$)/i.test(mailFrom)) {
  errores.push('MAIL_FROM debe usar un remitente real de un dominio verificado en tu proveedor.');
}
if (reqStr('ALLOW_CONSOLE_MAIL') === 'true') {
  errores.push('Elimina ALLOW_CONSOLE_MAIL=true de producción; el correo no puede usar la consola.');
}

// 7. Variables comerciales opcionales
if (!reqStr('DEMO_WHATSAPP')) {
  advertencias.push('DEMO_WHATSAPP no está definido; los pedidos de la tienda demo irán a SOPORTE_WHATSAPP.');
}
if (!reqStr('PRECIO_PLAN_USD')) {
  advertencias.push('PRECIO_PLAN_USD no está definido; negocios fuera de Perú verán el defecto "US$ 9".');
}

if (errores.length === 0) {
  console.log('✅ Todas las verificaciones críticas de producción pasaron.');
} else {
  console.error('❌ Errores bloqueantes encontrados:');
  for (const e of errores) console.error(`  - ${e}`);
}

if (advertencias.length > 0) {
  console.log('\n⚠️  Advertencias:');
  for (const a of advertencias) console.log(`  - ${a}`);
}

process.exit(errores.length > 0 ? 1 : 0);
