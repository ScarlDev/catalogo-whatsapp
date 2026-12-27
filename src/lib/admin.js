import { obtenerResumenVigencia } from '@/lib/plan';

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
