import Link from 'next/link';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import { obtenerLimiteProductos } from '@/lib/plan';
import ImportarCartaClient from '@/components/panel/ImportarCartaClient';
import { IconArrowLeft } from '@/components/ui/Icons';

export const dynamic = 'force-dynamic';

export default async function ImportarCartaPage() {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel/productos/importar');

  const totalActual = await prisma.producto.count({
    where: { negocioId: session.negocioId },
  });
  const limite = obtenerLimiteProductos(session.negocio);
  const espacioDisponible = Math.max(0, limite - totalActual);

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/panel/productos"
          className="inline-flex min-h-10 items-center gap-1 rounded-[8px] px-1 text-sm font-semibold text-brand-hover hover:underline"
        >
          <IconArrowLeft className="h-4 w-4" />
          <span>Volver a productos</span>
        </Link>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-ink">
          Importar carta rápida
        </h1>
        <p className="mt-0.5 text-sm text-ink-secondary">
          Carga decenas de platos en segundos desde una foto de tu carta o pegando tu lista de
          WhatsApp.
        </p>
      </div>

      <ImportarCartaClient
        simboloMoneda={session.negocio.simboloMoneda}
        espacioDisponible={espacioDisponible}
        iaConfigurada={Boolean(process.env.GEMINI_API_KEY)}
      />
    </div>
  );
}
