export const SLUGS_RESERVADOS = new Set([
  'admin',
  'api',
  'app',
  'assets',
  'ayuda',
  'catalogo',
  'cuenta',
  'demo',
  'health',
  'login',
  'logout',
  'negocio',
  'olvide-password',
  'panel',
  'perfil',
  'registro',
  'restablecer-password',
  'salud',
  'soporte',
  'static',
  'tienda',
  'www',
]);

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function generarSlug(texto) {
  if (!texto) return '';

  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 40)
    .replace(/-+$/g, '');
}

export function validarSlug(slug) {
  const limpio = String(slug || '').trim().toLowerCase();

  if (limpio.length < 3 || limpio.length > 40) {
    return {
      valido: false,
      slug: limpio,
      error: 'El link debe tener entre 3 y 40 caracteres.',
    };
  }

  if (!SLUG_REGEX.test(limpio)) {
    return {
      valido: false,
      slug: limpio,
      error: 'Usa solo letras minúsculas, números y guiones (sin espacios ni símbolos).',
    };
  }

  if (SLUGS_RESERVADOS.has(limpio)) {
    return {
      valido: false,
      slug: limpio,
      error: 'Ese nombre de link está reservado. Elige otro.',
    };
  }

  return { valido: true, slug: limpio, error: null };
}
