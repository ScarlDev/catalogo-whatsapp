/**
 * Lectura de variables de entorno en tiempo de ejecución (solo servidor).
 * Evita que Next.js/Webpack congele variables NEXT_PUBLIC_* durante `next build`
 * dentro de contenedores Docker/Podman donde `.env.production` solo existe en runtime.
 */
function leerEnvRuntime(clave, claveFallback = null, defecto = '') {
  const primaria = process.env[clave];
  if (primaria !== undefined && String(primaria).trim() !== '') {
    return String(primaria).trim();
  }
  if (claveFallback) {
    const secundaria = process.env[claveFallback];
    if (secundaria !== undefined && String(secundaria).trim() !== '') {
      return String(secundaria).trim();
    }
  }
  return defecto;
}

export function getAppUrl(request = null) {
  const configurada = leerEnvRuntime('APP_URL', 'NEXT_PUBLIC_APP_URL', '');
  if (configurada) {
    return configurada.replace(/\/+$/, '');
  }

  if (request?.headers) {
    const proto = (request.headers.get('x-forwarded-proto') || 'http').split(',')[0].trim();
    const host = (
      request.headers.get('x-forwarded-host') ||
      request.headers.get('host') ||
      ''
    )
      .split(',')[0]
      .trim();
    if (host) {
      return `${proto}://${host}`.replace(/\/+$/, '');
    }
  }

  return 'http://localhost:3000';
}

export function getPublicHttpsOrigin() {
  try {
    const url = new URL(getAppUrl());
    if (url.protocol === 'https:' && url.href === `${url.origin}/`) return url.origin;
  } catch {
    // La configuración no es una URL válida.
  }
  return null;
}

export function getSoporteWhatsapp() {
  return leerEnvRuntime('SOPORTE_WHATSAPP', 'NEXT_PUBLIC_SOPORTE_WHATSAPP', '');
}

export function esSoporteWhatsappValido(valor = getSoporteWhatsapp()) {
  return /\d{8,}/.test(String(valor || ''));
}

export function getPrecioPlanMensual() {
  return leerEnvRuntime('PRECIO_PLAN_MENSUAL', null, 'S/ 29');
}

export function getPrecioPlanUsd() {
  return leerEnvRuntime('PRECIO_PLAN_USD', null, 'US$ 9');
}

export function getPrecioPlanParaPais(pais = 'PE') {
  return String(pais || 'PE').toUpperCase() === 'PE'
    ? getPrecioPlanMensual()
    : getPrecioPlanUsd();
}
