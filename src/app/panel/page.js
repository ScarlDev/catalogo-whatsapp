import Link from 'next/link';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import { getAppUrl } from '@/lib/env';
import CompartirTiendaCard from '@/components/panel/CompartirTiendaCard';

export const dynamic = 'force-dynamic';

export default async function PanelHomePage() {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel');

  const { negocio, usuario } = session;

  const [totalProductos, productosActivos, pedidosNuevos, totalPedidos] = await Promise.all([
    prisma.producto.count({ where: { negocioId: negocio.id } }),
    prisma.producto.count({ where: { negocioId: negocio.id, activo: true } }),
    prisma.pedido.count({ where: { negocioId: negocio.id, estado: 'nuevo' } }),
    prisma.pedido.count({ where: { negocioId: negocio.id } }),
  ]);

  const urlProbarWhatsapp = construirUrlWhatsapp(
    negocio.whatsapp,
    `Hola, esta es una prueba de mi catálogo ${negocio.nombre} en CatálogoWhatsApp.`,
    negocio.pais
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hola, {usuario.nombre}</h1>
        <p className="text-sm text-slate-600">
          Aquí tienes un resumen rápido de <strong>{negocio.nombre}</strong>.
        </p>
      </div>

      {/* Métricas rápidas */}
      <section className="grid grid-cols-3 gap-3">
        <Link
          href="/panel/productos"
          className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-300"
        >
          <p className="text-xs font-medium text-slate-500">Productos activos</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{productosActivos}</p>
        </Link>
        <Link
          href="/panel/pedidos"
          className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-300"
        >
          <p className="text-xs font-medium text-slate-500">Pedidos nuevos</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{pedidosNuevos}</p>
        </Link>
        <Link
          href="/panel/pedidos"
          className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-300"
        >
          <p className="text-xs font-medium text-slate-500">Total pedidos</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{totalPedidos}</p>
        </Link>
      </section>

      {/* Checklist de 3 pasos para arrancar en < 10 minutos */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-base font-bold text-slate-900">Primeros pasos</h2>
        <p className="text-xs text-slate-500">
          En 3 pasos simples tu negocio ya puede recibir pedidos ordenados.
        </p>

        <ol className="mt-4 space-y-3">
          <li className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                1
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">Verifica tu WhatsApp</p>
                <p className="text-xs text-slate-500">Actual: +{negocio.whatsapp}</p>
              </div>
            </div>
            <a
              href={urlProbarWhatsapp}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Probar ↗
            </a>
          </li>

          <li className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  totalProductos > 0
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {totalProductos > 0 ? '✓' : '2'}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {totalProductos > 0
                    ? `Ya tienes ${totalProductos} productos cargados`
                    : 'Sube tu primer producto'}
                </p>
                <p className="text-xs text-slate-500">Foto, nombre y precio desde tu celular.</p>
              </div>
            </div>
            <Link
              href="/panel/productos/nuevo"
              className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              + Agregar
            </Link>
          </li>

          <li className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                3
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">Comparte tu enlace o QR</p>
                <p className="text-xs text-slate-500">
                  Pégalo en tu perfil de Instagram, TikTok o estado de WhatsApp.
                </p>
              </div>
            </div>
            <Link
              href={`/tienda/${negocio.slug}`}
              target="_blank"
              className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Ver tienda
            </Link>
          </li>
        </ol>
      </section>

      {/* Compartir link + QR descargable */}
      <CompartirTiendaCard
        nombreNegocio={negocio.nombre}
        slug={negocio.slug}
        appUrl={getAppUrl()}
      />
    </div>
  );
}
