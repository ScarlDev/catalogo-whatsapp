import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import { INCLUDE_NEGOCIO_ADMIN, obtenerMetricasNegocios, serializarNegocioAdmin } from '@/lib/admin';
import LogoutButton from '@/components/LogoutButton';
import AdminNegociosManager from '@/components/admin/AdminNegociosManager';
import { BrandIcon } from '@/components/ui/BrandMark';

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

  const [filas, metricasIniciales] = await Promise.all([
    prisma.negocio.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: PAGE_SIZE + 1,
      include: INCLUDE_NEGOCIO_ADMIN,
    }),
    obtenerMetricasNegocios(prisma, ahora),
  ]);

  const hasMoreInicial = filas.length > PAGE_SIZE;
  const pagina = hasMoreInicial ? filas.slice(0, PAGE_SIZE) : filas;
  const negocios = pagina.map(serializarNegocioAdmin);
  return (
    <div className="min-h-screen bg-canvas pb-12">
      <a href="#contenido-admin" className="skip-link">
        Ir a la gestión de negocios
      </a>

      <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandIcon className="h-8 w-8" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-accent-ink">
                Administración · Suscripciones
              </p>
              <h1 className="font-display truncate text-lg font-bold leading-tight text-ink sm:text-xl">
                Gestión de negocios
              </h1>
            </div>
          </div>

          <LogoutButton
            compact
            className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-border-control bg-surface px-2.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle disabled:opacity-50 sm:px-3.5 sm:text-sm"
          />
        </div>
      </header>

      <main id="contenido-admin" className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-6">
        <AdminNegociosManager
          negociosIniciales={negocios}
          metricasIniciales={metricasIniciales}
          hasMoreInicial={hasMoreInicial}
        />
      </main>
    </div>
  );
}
