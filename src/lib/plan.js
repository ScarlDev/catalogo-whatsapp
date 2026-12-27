export const DIAS_PRUEBA_GRATIS = 14;
export const LIMITE_PRODUCTOS_PRUEBA = 50;
export const LIMITE_PRODUCTOS_ACTIVO = 500;

const MS_POR_DIA = 24 * 60 * 60 * 1000;

export function obtenerLimiteProductos(negocio) {
  if (!negocio) return 0;
  if (negocio.plan === 'activo') return LIMITE_PRODUCTOS_ACTIVO;
  return LIMITE_PRODUCTOS_PRUEBA;
}

export function calcularFinPrueba(fechaBase = new Date()) {
  return new Date(fechaBase.getTime() + DIAS_PRUEBA_GRATIS * MS_POR_DIA);
}

export function sumarDias(fechaBase, dias) {
  return new Date(new Date(fechaBase).getTime() + dias * MS_POR_DIA);
}

export function estaVigente(negocio, ahora = new Date()) {
  if (!negocio || !negocio.activo) {
    return false;
  }

  if (negocio.plan === 'prueba') {
    return Boolean(negocio.pruebaTerminaEn && new Date(negocio.pruebaTerminaEn) > ahora);
  }

  if (negocio.plan === 'activo') {
    return Boolean(negocio.suscripcionTerminaEn && new Date(negocio.suscripcionTerminaEn) > ahora);
  }

  return false;
}

export function diasRestantesPrueba(negocio, ahora = new Date()) {
  if (!negocio || negocio.plan !== 'prueba' || !negocio.pruebaTerminaEn) {
    return 0;
  }

  const diffMs = new Date(negocio.pruebaTerminaEn).getTime() - ahora.getTime();
  if (diffMs <= 0) {
    return 0;
  }

  return Math.ceil(diffMs / MS_POR_DIA);
}

export function obtenerResumenVigencia(negocio, ahora = new Date()) {
  if (!negocio || !negocio.activo) {
    return {
      vigente: false,
      estadoEfectivo: 'pausado',
      diasRestantes: 0,
      venceEn: null,
    };
  }

  if (negocio.plan === 'activo' && negocio.suscripcionTerminaEn) {
    const fin = new Date(negocio.suscripcionTerminaEn);
    const diffMs = fin.getTime() - ahora.getTime();
    if (diffMs > 0) {
      return {
        vigente: true,
        estadoEfectivo: 'activo',
        diasRestantes: Math.ceil(diffMs / MS_POR_DIA),
        venceEn: fin.toISOString(),
      };
    }
    return {
      vigente: false,
      estadoEfectivo: 'vencido',
      diasRestantes: 0,
      venceEn: fin.toISOString(),
    };
  }

  if (negocio.plan === 'prueba' && negocio.pruebaTerminaEn) {
    const fin = new Date(negocio.pruebaTerminaEn);
    const diffMs = fin.getTime() - ahora.getTime();
    if (diffMs > 0) {
      return {
        vigente: true,
        estadoEfectivo: 'prueba',
        diasRestantes: Math.ceil(diffMs / MS_POR_DIA),
        venceEn: fin.toISOString(),
      };
    }
    return {
      vigente: false,
      estadoEfectivo: 'vencido',
      diasRestantes: 0,
      venceEn: fin.toISOString(),
    };
  }

  return {
    vigente: false,
    estadoEfectivo: 'vencido',
    diasRestantes: 0,
    venceEn: negocio.suscripcionTerminaEn
      ? new Date(negocio.suscripcionTerminaEn).toISOString()
      : negocio.pruebaTerminaEn
        ? new Date(negocio.pruebaTerminaEn).toISOString()
        : null,
  };
}
