import { obtenerResumenVigencia } from '@/lib/plan';

export function whereActivo(ahora) {
  return { activo: true, plan: 'activo', suscripcionTerminaEn: { gt: ahora } };
}

export function wherePrueba(ahora) {
  return { activo: true, plan: 'prueba', pruebaTerminaEn: { gt: ahora } };
}

export async function obtenerMetricasNegocios(db, ahora) {
  const [total, activos, prueba] = await Promise.all([
    db.negocio.count(),
    db.negocio.count({ where: whereActivo(ahora) }),
    db.negocio.count({ where: wherePrueba(ahora) }),
  ]);
  return { total, activos, prueba, vencidos: Math.max(0, total - activos - prueba) };
}

export const INCLUDE_NEGOCIO_ADMIN = {
  usuarios: {
    where: { rol: 'dueno' },
    orderBy: { createdAt: 'asc' },
    take: 1,
    select: { nombre: true, email: true },
  },
  _count: {
    select: { productos: true, pedidos: true },
  },
};

export function serializarNegocioAdmin(n) {
  const vigencia = obtenerResumenVigencia(n);
  const dueno = n.usuarios?.[0] || null;

  return {
    id: n.id,
    nombre: n.nombre,
    slug: n.slug,
    whatsapp: n.whatsapp,
    moneda: n.moneda,
    simboloMoneda: n.simboloMoneda,
    pais: n.pais,
    plan: n.plan,
    activo: n.activo,
    pruebaTerminaEn: n.pruebaTerminaEn ? n.pruebaTerminaEn.toISOString() : null,
    suscripcionTerminaEn: n.suscripcionTerminaEn ? n.suscripcionTerminaEn.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
    dueno: dueno ? { nombre: dueno.nombre, email: dueno.email } : null,
    totalProductos: n._count?.productos ?? 0,
    totalPedidos: n._count?.pedidos ?? 0,
    vigencia,
  };
}
