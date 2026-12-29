import Link from 'next/link';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { obtenerSesionActual } from '@/lib/auth';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import { getAppUrl } from '@/lib/env';
import CompartirTiendaCard from '@/components/panel/CompartirTiendaCard';
import EstadoTiendaCard from '@/components/panel/EstadoTiendaCard';
import { ButtonLink } from '@/components/ui/Button';
import { IconCheck, IconExternalLink, IconPlus } from '@/components/ui/Icons';

export const dynamic = 'force-dynamic';

const OFFSET_HORAS_POR_PAIS = {
  PE: -5,
  CO: -5,
  EC: -5,
  MX: -6,
  BO: -4,
  CL: -3,
  AR: -3,
  US: -5,
};

function obtenerIniciosCaja(pais = 'PE', ahora = new Date()) {
  const offsetHoras = OFFSET_HORAS_POR_PAIS[String(pais || 'PE').toUpperCase()] ?? -5;
  const offsetMs = offsetHoras * 60 * 60 * 1000;
  const local = new Date(ahora.getTime() + offsetMs);
  const inicioHoyUtc = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - offsetMs;
  const inicioMesUtc = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - offsetMs;
  return {
    inicioHoy: new Date(inicioHoyUtc),
    inicioMes: new Date(inicioMesUtc),
  };
}

export default async function PanelHomePage() {
  const session = await obtenerSesionActual();
  if (!session || !session.negocio) redirect('/login?next=/panel');

  const { negocio, usuario } = session;
  const { inicioHoy, inicioMes } = obtenerIniciosCaja(negocio.pais);

  const [totalProductos, productosActivos, pedidosNuevos, totalPedidos, cajaHoy, cajaMes] =
    await Promise.all([
      prisma.producto.count({ where: { negocioId: negocio.id } }),
      prisma.producto.count({ where: { negocioId: negocio.id, activo: true } }),
      prisma.pedido.count({ where: { negocioId: negocio.id, estado: 'nuevo' } }),
      prisma.pedido.count({ where: { negocioId: negocio.id } }),
      prisma.pedido.aggregate({
        where: {
          negocioId: negocio.id,
          estado: { in: ['confirmado', 'entregado'] },
          createdAt: { gte: inicioHoy },
        },
        _sum: { total: true },
        _count: { _all: true },
      }),
      prisma.pedido.aggregate({
        where: {
          negocioId: negocio.id,
          estado: { in: ['confirmado', 'entregado'] },
          createdAt: { gte: inicioMes },
        },
        _sum: { total: true },
        _count: { _all: true },
      }),
    ]);

  const montoHoy = Number(cajaHoy._sum.total || 0).toFixed(2);
  const pedidosCajaHoy = cajaHoy._count._all || 0;
  const montoMes = Number(cajaMes._sum.total || 0).toFixed(2);
  const pedidosCajaMes = cajaMes._count._all || 0;

  const urlProbarWhatsapp = construirUrlWhatsapp(
    negocio.whatsapp,
    `Hola, esta es una prueba de mi catálogo ${negocio.nombre} en CatálogoWhatsApp.`,
    negocio.pais
  );

  const yaTieneCatalogo = totalProductos > 0;

  const bloquePrimerosPasos = (
    <section className="surface-card overflow-hidden">
      <div className="border-b border-border-subtle px-5 py-4">
        <h2 className="font-display text-base font-bold text-ink">
          {yaTieneCatalogo ? 'Lista rápida de tu tienda' : 'Primeros pasos para empezar a vender'}
        </h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          {yaTieneCatalogo
            ? 'Verifica tu WhatsApp, suma productos o revisa cómo ven tu tienda.'
            : 'En 3 pasos simples tu negocio ya puede recibir pedidos ordenados.'}
        </p>
      </div>

      <ol className="divide-y divide-border-subtle">
        <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-bold text-ink">
              1
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">Verifica tu WhatsApp</p>
              <p className="truncate font-mono text-xs text-ink-muted">+{negocio.whatsapp}</p>
            </div>
          </div>
          <ButtonLink
            href={urlProbarWhatsapp}
            external
            target="_blank"
            rel="noreferrer"
            variant="secondary"
            size="sm"
          >
            <span>Probar</span>
            <IconExternalLink className="h-3.5 w-3.5" />
          </ButtonLink>
        </li>

        <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                yaTieneCatalogo
                  ? 'bg-success-bg text-success-ink'
                  : 'bg-brand-soft text-brand-hover'
              }`}
            >
              {yaTieneCatalogo ? <IconCheck className="h-4 w-4" /> : '2'}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                {yaTieneCatalogo
                  ? `Tienes ${totalProductos} ${totalProductos === 1 ? 'producto cargado' : 'productos cargados'}`
                  : 'Sube tu primer producto'}
              </p>
              <p className="text-xs text-ink-muted">Foto, nombre y precio desde tu celular.</p>
            </div>
          </div>
          <ButtonLink
            href="/panel/productos/nuevo"
            variant={yaTieneCatalogo ? 'secondary' : 'primary'}
            size="sm"
          >
            <IconPlus className="h-4 w-4" />
            <span>Agregar</span>
          </ButtonLink>
        </li>

        <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-bold text-ink">
              3
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">Comparte tu enlace o código QR</p>
              <p className="text-xs text-ink-muted">
                Pégalo en Instagram, TikTok, Facebook o tu estado de WhatsApp.
              </p>
            </div>
          </div>
          <ButtonLink
            href={`/tienda/${negocio.slug}`}
            target="_blank"
            variant="secondary"
            size="sm"
          >
            <span>Ver tienda</span>
            <IconExternalLink className="h-3.5 w-3.5" />
          </ButtonLink>
        </li>
      </ol>
    </section>
  );

  return (
    <div className="space-y-5">
      {/* Encabezado y acción rápida principal */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Hola, {usuario.nombre}
          </h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Resumen diario de <strong className="font-semibold text-ink">{negocio.nombre}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ButtonLink href="/panel/productos/nuevo" variant="primary" size="md" className="flex-1 sm:flex-initial">
            <IconPlus className="h-4 w-4" />
            <span>Nuevo producto</span>
          </ButtonLink>
          {pedidosNuevos > 0 && (
            <ButtonLink href="/panel/pedidos" variant="secondary" size="md">
              <span className="tabular-nums">Pedidos ({pedidosNuevos})</span>
            </ButtonLink>
          )}
        </div>
      </div>

      {/* Interruptor rápido Abierto / Cerrado para cocina y delivery */}
      <EstadoTiendaCard
        abiertoInicial={negocio.abiertoAhora}
        horarioTexto={negocio.horarioTexto || ''}
      />

      {/* Resumen operativo compacto sin tarjetas apretadas */}
      <section aria-label="Resumen de tu negocio" className="surface-card overflow-hidden">
        <div className="grid grid-cols-3 divide-x divide-border-subtle">
          <Link
            href="/panel/productos"
            className="flex flex-col justify-between px-3.5 py-4 transition-colors hover:bg-surface-subtle sm:px-5"
          >
            <p className="text-xs font-medium leading-snug text-ink-muted">Productos activos</p>
            <p className="tabular-nums font-display mt-2 text-2xl font-bold text-ink sm:text-3xl">
              {productosActivos}
            </p>
          </Link>

          <Link
            href="/panel/pedidos"
            className="flex flex-col justify-between px-3.5 py-4 transition-colors hover:bg-surface-subtle sm:px-5"
          >
            <p className="text-xs font-medium leading-snug text-ink-muted">Pedidos nuevos</p>
            <p
              className={`tabular-nums font-display mt-2 text-2xl font-bold sm:text-3xl ${
                pedidosNuevos > 0 ? 'text-brand' : 'text-ink'
              }`}
            >
              {pedidosNuevos}
            </p>
          </Link>

          <Link
            href="/panel/pedidos"
            className="flex flex-col justify-between px-3.5 py-4 transition-colors hover:bg-surface-subtle sm:px-5"
          >
            <p className="text-xs font-medium leading-snug text-ink-muted">Total pedidos</p>
            <p className="tabular-nums font-display mt-2 text-2xl font-bold text-ink sm:text-3xl">
              {totalPedidos}
            </p>
          </Link>
        </div>
      </section>

      {/* Resumen de caja (pedidos confirmados y entregados) */}
      <section aria-label="Resumen de caja" className="surface-card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-3 sm:px-5">
          <h2 className="font-display text-sm font-bold text-ink">Resumen de caja</h2>
          <span className="text-[11px] font-medium text-ink-muted">
            Pedidos confirmados y entregados
          </span>
        </div>
        <div className="grid grid-cols-2 divide-x divide-border-subtle">
          <Link
            href="/panel/pedidos"
            className="flex flex-col justify-between px-4 py-3.5 transition-colors hover:bg-surface-subtle sm:px-5"
          >
            <p className="text-xs font-medium text-ink-muted">Ventas de hoy</p>
            <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-ink sm:text-2xl">
              {negocio.simboloMoneda} {montoHoy}
            </p>
            <p className="tabular-nums mt-0.5 text-[11px] text-ink-muted">
              {pedidosCajaHoy} {pedidosCajaHoy === 1 ? 'pedido' : 'pedidos'}
            </p>
          </Link>

          <Link
            href="/panel/pedidos"
            className="flex flex-col justify-between px-4 py-3.5 transition-colors hover:bg-surface-subtle sm:px-5"
          >
            <p className="text-xs font-medium text-ink-muted">Ventas del mes</p>
            <p className="tabular-nums font-display mt-1.5 text-xl font-bold text-ink sm:text-2xl">
              {negocio.simboloMoneda} {montoMes}
            </p>
            <p className="tabular-nums mt-0.5 text-[11px] text-ink-muted">
              {pedidosCajaMes} {pedidosCajaMes === 1 ? 'pedido' : 'pedidos'}
            </p>
          </Link>
        </div>
      </section>

      {/* Si ya tiene productos, priorizamos compartir tienda/QR primero; si recién inicia, primeros pasos arriba */}
      {yaTieneCatalogo ? (
        <>
          <CompartirTiendaCard
            nombreNegocio={negocio.nombre}
            slug={negocio.slug}
            appUrl={getAppUrl()}
          />
          {bloquePrimerosPasos}
        </>
      ) : (
        <>
          {bloquePrimerosPasos}
          <CompartirTiendaCard
            nombreNegocio={negocio.nombre}
            slug={negocio.slug}
            appUrl={getAppUrl()}
          />
        </>
      )}
    </div>
  );
}
