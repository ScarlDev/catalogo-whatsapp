import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import { INCLUDE_NEGOCIO_ADMIN, serializarNegocioAdmin } from '@/lib/admin';
import LogoutButton from '@/components/LogoutButton';
import AdminNegociosManager from '@/components/admin/AdminNegociosManager';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;

export default async function AdminPage() {
  const session = await obtenerSesionActual();

  if (!session) {
    redirect('/login?next=/admin');
  }

  if (session.rol !== 'superadmin') {
    redirect('/panel');
  }

  const ahora = new Date();

  const [filas, total, activos, prueba] = await Promise.all([
    prisma.negocio.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: PAGE_SIZE + 1,
      include: INCLUDE_NEGOCIO_ADMIN,
    }),
    prisma.negocio.count(),
    prisma.negocio.count({
      where: { activo: true, plan: 'activo', suscripcionTerminaEn: { gt: ahora } },
    }),
    prisma.negocio.count({
      where: { activo: true, plan: 'prueba', pruebaTerminaEn: { gt: ahora } },
    }),
  ]);

  const hasMoreInicial = filas.length > PAGE_SIZE;
  const pagina = hasMoreInicial ? filas.slice(0, PAGE_SIZE) : filas;
  const negocios = pagina.map(serializarNegocioAdmin);
  const metricasIniciales = {
    total,
    activos,
    prueba,
    vencidos: Math.max(0, total - activos - prueba),
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Superadmin · Cobro manual Yape
            </p>
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              Gestión de negocios y suscripciones
            </h1>
          </div>
          <LogoutButton className="shrink-0 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:px-4 sm:py-2 sm:text-sm" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6">
        <AdminNegociosManager
          negociosIniciales={negocios}
          metricasIniciales={metricasIniciales}
          hasMoreInicial={hasMoreInicial}
        />
      </main>
    </div>
  );
}
