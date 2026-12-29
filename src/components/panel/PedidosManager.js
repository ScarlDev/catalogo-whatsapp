'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import {
  IconChevronDown,
  IconClose,
  IconRefresh,
  IconSearch,
  IconWhatsApp,
} from '@/components/ui/Icons';

const ESTADOS_META = {
  nuevo: { label: 'Nuevo', tone: 'info' },
  confirmado: { label: 'Confirmado', tone: 'warning' },
  entregado: { label: 'Entregado', tone: 'success' },
  cancelado: { label: 'Cancelado', tone: 'danger' },
};

function formatearFecha(iso, horaLocal) {
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: horaLocal ? undefined : 'UTC',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function PedidosManager({
  pedidosIniciales,
  conteosIniciales = null,
  nextCursorInicial = null,
  hasMoreInicial = false,
  simboloMoneda = 'S/',
  nombreNegocio = '',
  paisNegocio = 'PE',
  yapeNumero = '',
  yapeTitular = '',
}) {
  const [pedidos, setPedidos] = useState(pedidosIniciales);
  const [conteos, setConteos] = useState(() => {
    if (conteosIniciales) return conteosIniciales;
    const c = { todos: pedidosIniciales.length, nuevo: 0, confirmado: 0, entregado: 0, cancelado: 0 };
    for (const p of pedidosIniciales) {
      if (c[p.estado] !== undefined) c[p.estado] += 1;
    }
    return c;
  });
  const [nextCursor, setNextCursor] = useState(nextCursorInicial);
  const [hasMore, setHasMore] = useState(hasMoreInicial);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [buscandoServidor, setBuscandoServidor] = useState(false);
  const [refrescando, setRefrescando] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');

  const [estadoFiltro, setEstadoFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [expandidos, setExpandidos] = useState(() =>
    Object.fromEntries(pedidosIniciales.slice(0, 3).map((p) => [p.id, true]))
  );
  const [actualizandoId, setActualizandoId] = useState(null);
  const [horaLocal, setHoraLocal] = useState(false);

  useEffect(() => {
    setHoraLocal(true);
  }, []);

  const requiereConsultaServidor = hasMoreInicial || conteos.todos > pedidosIniciales.length;
  const primerRender = useRef(true);

  useEffect(() => {
    if (!requiereConsultaServidor) return;
    if (primerRender.current) {
      primerRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setBuscandoServidor(true);
      try {
        const params = new URLSearchParams();
        if (estadoFiltro !== 'todos') params.set('estado', estadoFiltro);
        if (busqueda.trim()) params.set('q', busqueda.trim());
        const res = await fetch(`/api/privado/pedidos?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        setPedidos(data.pedidos || []);
        if (data.conteos) setConteos(data.conteos);
        setNextCursor(data.nextCursor || null);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        if (err.name !== 'AbortError') {
          // Mantiene lista actual si falla red
        }
      } finally {
        setBuscandoServidor(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [estadoFiltro, busqueda, requiereConsultaServidor]);

  async function cargarMas() {
    if (!hasMore || !nextCursor || cargandoMas) return;
    setCargandoMas(true);
    try {
      const params = new URLSearchParams({ cursor: nextCursor });
      if (estadoFiltro !== 'todos') params.set('estado', estadoFiltro);
      if (busqueda.trim()) params.set('q', busqueda.trim());
      const res = await fetch(`/api/privado/pedidos?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setPedidos((prev) => {
        const ids = new Set(prev.map((p) => p.id));
        const nuevos = (data.pedidos || []).filter((p) => !ids.has(p.id));
        return [...prev, ...nuevos];
      });
      if (data.conteos) setConteos(data.conteos);
      setNextCursor(data.nextCursor || null);
      setHasMore(Boolean(data.hasMore));
    } finally {
      setCargandoMas(false);
    }
  }

  const pedidosFiltrados = useMemo(() => {
    if (requiereConsultaServidor) return pedidos;
    const q = busqueda.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (estadoFiltro !== 'todos' && p.estado !== estadoFiltro) return false;
      if (q) {
        return (
          p.codigo.toLowerCase().includes(q) ||
          p.clienteNombre.toLowerCase().includes(q) ||
          p.clienteTelefono.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [pedidos, estadoFiltro, busqueda, requiereConsultaServidor]);

  async function refrescarPedidos() {
    if (refrescando) return;
    setErrorAccion('');
    setRefrescando(true);
    try {
      const params = new URLSearchParams();
      if (requiereConsultaServidor) {
        if (estadoFiltro !== 'todos') params.set('estado', estadoFiltro);
        if (busqueda.trim()) params.set('q', busqueda.trim());
      }
      const query = params.toString();
      const res = await fetch(`/api/privado/pedidos${query ? `?${query}` : ''}`);
      if (!res.ok) {
        setErrorAccion('No se pudo actualizar la lista de pedidos.');
        return;
      }
      const data = await res.json();
      setPedidos(data.pedidos || []);
      if (data.conteos) setConteos(data.conteos);
      setNextCursor(data.nextCursor || null);
      setHasMore(Boolean(data.hasMore));
    } catch {
      setErrorAccion('Error de conexión al actualizar los pedidos.');
    } finally {
      setRefrescando(false);
    }
  }

  async function cambiarEstado(pedidoId, nuevoEstado) {
    setErrorAccion('');
    setActualizandoId(pedidoId);
    const snapshotAnterior = pedidos;
    const anterior = pedidos.find((p) => p.id === pedidoId)?.estado;
    const debeSalirDeVista =
      requiereConsultaServidor && estadoFiltro !== 'todos' && nuevoEstado !== estadoFiltro;

    setPedidos((prev) =>
      debeSalirDeVista
        ? prev.filter((p) => p.id !== pedidoId)
        : prev.map((p) => (p.id === pedidoId ? { ...p, estado: nuevoEstado } : p))
    );
    if (anterior && anterior !== nuevoEstado) {
      setConteos((prev) => ({
        ...prev,
        [anterior]: Math.max(0, (prev[anterior] || 0) - 1),
        [nuevoEstado]: (prev[nuevoEstado] || 0) + 1,
      }));
    }

    try {
      const res = await fetch(`/api/privado/pedidos/${pedidoId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevoEstado }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorAccion(data.error || 'No se pudo actualizar el estado del pedido.');
        setPedidos(snapshotAnterior);
        if (anterior && anterior !== nuevoEstado) {
          setConteos((prev) => ({
            ...prev,
            [nuevoEstado]: Math.max(0, (prev[nuevoEstado] || 0) - 1),
            [anterior]: (prev[anterior] || 0) + 1,
          }));
        }
      }
    } catch {
      setErrorAccion('Error de conexión al actualizar el pedido.');
      setPedidos(snapshotAnterior);
      if (anterior && anterior !== nuevoEstado) {
        setConteos((prev) => ({
          ...prev,
          [nuevoEstado]: Math.max(0, (prev[nuevoEstado] || 0) - 1),
          [anterior]: (prev[anterior] || 0) + 1,
        }));
      }
    } finally {
      setActualizandoId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">Pedidos</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Los pedidos se guardan antes de enviarse por WhatsApp. Confirma con el cliente antes de prepararlos.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={refrescarPedidos}
          disabled={refrescando}
          className="shrink-0"
        >
          <IconRefresh className={`h-4 w-4 ${refrescando ? 'animate-spin' : ''}`} />
          <span>{refrescando ? 'Actualizando...' : 'Actualizar'}</span>
        </Button>
      </div>

      {errorAccion && <Alert tone="danger">{errorAccion}</Alert>}

      {/* Filtros por estado */}
      <div className="relative">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 pr-8 sm:pr-0">
          {['todos', 'nuevo', 'confirmado', 'entregado', 'cancelado'].map((estado) => (
            <button
              key={estado}
              type="button"
              onClick={() => setEstadoFiltro(estado)}
              className={`tabular-nums min-h-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                estadoFiltro === estado
                  ? 'bg-ink text-white'
                  : 'border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              {estado === 'todos' ? 'Todos' : ESTADOS_META[estado].label} ({conteos[estado] ?? 0})
            </button>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-canvas to-transparent sm:hidden"
        />
      </div>

      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-muted">
          <IconSearch className="h-4 w-4" />
        </span>
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar código o cliente..."
          aria-label="Buscar pedido por código, cliente o celular"
          className="min-h-11 w-full rounded-[10px] border border-border-control bg-surface pl-10 pr-11 text-base text-ink placeholder:text-ink-muted/85 transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
        />
        {busqueda && (
          <button
            type="button"
            onClick={() => setBusqueda('')}
            aria-label="Limpiar búsqueda"
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-[10px] text-ink-muted hover:text-ink"
          >
            <IconClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {buscandoServidor && (
        <p role="status" className="text-xs font-medium text-ink-muted">
          Buscando pedidos...
        </p>
      )}

      {pedidosFiltrados.length === 0 ? (
        <EmptyState
          title="No hay pedidos para mostrar"
          description="Cuando tus clientes hagan un pedido desde tu catálogo, aparecerán aquí ordenados."
        />
      ) : (
        <div className="space-y-3.5">
          {pedidosFiltrados.map((pedido) => {
            const meta = ESTADOS_META[pedido.estado] || ESTADOS_META.nuevo;
            const abierto = Boolean(expandidos[pedido.id]);
            const urlWhatsappCliente = construirUrlWhatsapp(
              pedido.clienteTelefono,
              `Hola ${pedido.clienteNombre}, te escribimos de ${nombreNegocio} sobre tu pedido ${pedido.codigo} por ${simboloMoneda} ${pedido.total}.`,
              paisNegocio
            );
            const urlWhatsappConfirmar = construirUrlWhatsapp(
              pedido.clienteTelefono,
              `Hola ${pedido.clienteNombre}, confirmamos tu pedido ${pedido.codigo} en ${nombreNegocio} por ${simboloMoneda} ${pedido.total}. ¡Ya lo estamos preparando!`,
              paisNegocio
            );
            const urlWhatsappYape = yapeNumero
              ? construirUrlWhatsapp(
                  pedido.clienteTelefono,
                  `Hola ${pedido.clienteNombre}, para tu pedido ${pedido.codigo} (${simboloMoneda} ${pedido.total}) puedes pagar por Yape o Plin al ${yapeNumero}${
                    yapeTitular ? ` a nombre de ${yapeTitular}` : ''
                  }. Envíanos tu captura por aquí cuando lo realices.`,
                  paisNegocio
                )
              : null;
            const urlWhatsappEnCamino = construirUrlWhatsapp(
              pedido.clienteTelefono,
              `Hola ${pedido.clienteNombre}, ¡tu pedido ${pedido.codigo} de ${nombreNegocio} ya está listo / salió en camino!`,
              paisNegocio
            );

            return (
              <article key={pedido.id} className="surface-card overflow-hidden p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-ink">{pedido.codigo}</span>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                      <Badge tone="neutral">
                        {pedido.tipoEntrega === 'recojo' ? 'Recojo en local' : 'Delivery'}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-[15px] font-bold text-ink">{pedido.clienteNombre}</p>
                    <p className="tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                      <span className="font-mono">+{pedido.clienteTelefono}</span>
                      <span aria-hidden="true">·</span>
                      <time
                        className="whitespace-nowrap"
                        dateTime={pedido.createdAt}
                        title={horaLocal ? 'Hora local de tu dispositivo' : 'Hora UTC'}
                      >
                        {formatearFecha(pedido.createdAt, horaLocal)}{!horaLocal && ' UTC'}
                      </time>
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="tabular-nums font-display text-lg font-bold text-ink sm:text-xl">
                      {simboloMoneda} {pedido.total}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandidos((prev) => ({ ...prev, [pedido.id]: !prev[pedido.id] }))
                      }
                      aria-expanded={abierto}
                      className="mt-1 inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-[8px] px-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
                    >
                      <span>
                        {abierto
                          ? 'Ocultar detalle'
                          : `Ver detalle (${pedido.detalles.length} ${
                              pedido.detalles.length === 1 ? 'ítem' : 'ítems'
                            })`}
                      </span>
                      <IconChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-150 ${
                          abierto ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {pedido.direccionEntrega && (
                  <p className="mt-3 rounded-[10px] bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-ink">Dirección:</strong>{' '}
                    {pedido.direccionEntrega}
                  </p>
                )}

                {pedido.notaCliente && (
                  <p className="mt-3 rounded-[10px] bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-ink">Nota:</strong> {pedido.notaCliente}
                  </p>
                )}

                {abierto && (
                  <ul className="mt-3 divide-y divide-border-subtle border-t border-border-subtle pt-1">
                    {pedido.detalles.map((d) => (
                      <li
                        key={d.id}
                        className="flex items-baseline justify-between gap-3 py-2 text-xs sm:text-sm"
                      >
                        <span className="min-w-0 text-ink">
                          <strong className="tabular-nums font-bold">{d.cantidad}×</strong>{' '}
                          {d.nombreProducto}{' '}
                          <span className="tabular-nums whitespace-nowrap text-ink-muted">
                            ({simboloMoneda} {d.precioUnitario})
                          </span>
                          {d.opcionesTexto && (
                            <span className="mt-0.5 block text-xs text-ink-secondary">
                              {d.opcionesTexto}
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums shrink-0 font-semibold text-ink">
                          {simboloMoneda} {d.subtotal}
                        </span>
                      </li>
                    ))}
                    {Number(pedido.costoDelivery) > 0 && (
                      <li className="flex items-baseline justify-between gap-3 py-2 text-xs text-ink-secondary sm:text-sm">
                        <span>Costo de delivery</span>
                        <span className="tabular-nums shrink-0 font-semibold text-ink">
                          {simboloMoneda} {pedido.costoDelivery}
                        </span>
                      </li>
                    )}
                  </ul>
                )}

                <div className="mt-3.5 grid grid-cols-1 gap-2.5 border-t border-border-subtle pt-3.5 sm:flex sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`estado-${pedido.id}`}
                      className="shrink-0 text-xs font-semibold text-ink-secondary"
                    >
                      Estado:
                    </label>
                    <select
                      id={`estado-${pedido.id}`}
                      value={pedido.estado}
                      disabled={actualizandoId === pedido.id}
                      onChange={(e) => cambiarEstado(pedido.id, e.target.value)}
                      className="min-h-11 flex-1 rounded-[10px] border border-border-control bg-surface px-3 py-2 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:w-40 sm:flex-initial"
                    >
                      <option value="nuevo">Nuevo</option>
                      <option value="confirmado">Confirmado</option>
                      <option value="entregado">Entregado</option>
                      <option value="cancelado">Cancelado</option>
                    </select>
                  </div>

                  <ButtonLink
                    href={urlWhatsappCliente}
                    external
                    target="_blank"
                    rel="noreferrer"
                    variant="whatsapp"
                    size="md"
                    className="w-full sm:w-auto"
                  >
                    <IconWhatsApp className="h-4 w-4 shrink-0" />
                    <span>Escribir por WhatsApp</span>
                  </ButtonLink>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-ink-muted">
                    Mensajes rápidos:
                  </span>
                  <a
                    href={urlWhatsappConfirmar}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-9 items-center gap-1 rounded-full border border-whatsapp-border bg-whatsapp-soft px-3 py-1 text-xs font-semibold text-whatsapp-hover transition-colors hover:bg-whatsapp-border/35"
                  >
                    Confirmar pedido
                  </a>
                  {urlWhatsappYape && (
                    <a
                      href={urlWhatsappYape}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 items-center gap-1 rounded-full border border-whatsapp-border bg-whatsapp-soft px-3 py-1 text-xs font-semibold text-whatsapp-hover transition-colors hover:bg-whatsapp-border/35"
                    >
                      Enviar Yape / Plin
                    </a>
                  )}
                  <a
                    href={urlWhatsappEnCamino}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-9 items-center gap-1 rounded-full border border-whatsapp-border bg-whatsapp-soft px-3 py-1 text-xs font-semibold text-whatsapp-hover transition-colors hover:bg-whatsapp-border/35"
                  >
                    Listo / en camino
                  </a>
                </div>
              </article>
            );
          })}

          {hasMore && (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              fullWidth
              onClick={cargarMas}
              disabled={cargandoMas}
            >
              {cargandoMas ? 'Cargando más pedidos...' : 'Cargar más pedidos'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
