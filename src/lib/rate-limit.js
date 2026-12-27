const VENTANA_POR_DEFECTO_MS = 60 * 1000; // 1 minuto
const MAX_ENTRADAS = 5000;

const globalForRateLimit = globalThis;
const buckets = globalForRateLimit.__catalogoRateLimit || new Map();
globalForRateLimit.__catalogoRateLimit = buckets;

export function verificarRateLimit(
  clave,
  { maxPorMinuto = 20, maxIntentos = null, ventanaMs = VENTANA_POR_DEFECTO_MS } = {}
) {
  const limite = maxIntentos ?? maxPorMinuto;
  const ahora = Date.now();

  // Limpieza preventiva si el mapa crece demasiado
  if (buckets.size > MAX_ENTRADAS) {
    for (const [k, v] of buckets.entries()) {
      if (v.expiraEn <= ahora) buckets.delete(k);
    }
  }

  const actual = buckets.get(clave);
  if (!actual || actual.expiraEn <= ahora) {
    buckets.set(clave, { conteo: 1, expiraEn: ahora + ventanaMs });
    return {
      permitido: true,
      restantes: Math.max(0, limite - 1),
      reintentarEnSegundos: 0,
    };
  }

  if (actual.conteo >= limite) {
    const reintentarEnSegundos = Math.max(1, Math.ceil((actual.expiraEn - ahora) / 1000));
    return { permitido: false, restantes: 0, reintentarEnSegundos };
  }

  actual.conteo += 1;
  return {
    permitido: true,
    restantes: Math.max(0, limite - actual.conteo),
    reintentarEnSegundos: 0,
  };
}

/**
 * Extrae la IP real del cliente evitando bypass por headers X-Forwarded-For falsificados.
 * - En producción detrás de Caddy, Caddy fija `X-Real-IP` con `{remote_host}` (no falsificable).
 * - Solo se consulta `X-Forwarded-For` si `TRUST_PROXY_FORWARDED_FOR=true`, tomando el último hop.
 */
export function obtenerIpCliente(request) {
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  if (process.env.TRUST_CLOUDFLARE_IP === 'true') {
    const cfIp = request.headers.get('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp;
  }

  if (process.env.TRUST_PROXY_FORWARDED_FOR === 'true') {
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) {
      const partes = forwarded
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      if (partes.length > 0) {
        return partes[partes.length - 1];
      }
    }
  }

  return 'local';
}
