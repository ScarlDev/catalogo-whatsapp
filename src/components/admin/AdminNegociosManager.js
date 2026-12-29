'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import { FieldLabel, Input } from '@/components/ui/FormField';
import { IconClose, IconExternalLink, IconSearch } from '@/components/ui/Icons';

function formatearFechaCorta(iso, horaLocal = true) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: horaLocal ? undefined : 'UTC',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function BadgeVigencia({ vigencia }) {
  if (vigencia.estadoEfectivo === 'activo') {
    const porVencer = vigencia.diasRestantes <= 5;
    return (
      <Badge tone={porVencer ? 'warning' : 'success'} dot className="tabular-nums whitespace-nowrap">
        Activo · {vigencia.diasRestantes} d
      </Badge>
    );
  }
  if (vigencia.estadoEfectivo === 'prueba') {
    return (
      <Badge tone="info" dot className="tabular-nums whitespace-nowrap">
        Prueba · {vigencia.diasRestantes} d
      </Badge>
    );
  }
  return (
    <Badge tone="danger" dot className="whitespace-nowrap">
      Vencido / Pausado
    </Badge>
  );
}

export default function AdminNegociosManager({
  negociosIniciales,
  metricasIniciales = null,
  hasMoreInicial = false,
}) {
  const [negocios, setNegocios] = useState(negociosIniciales);
  const [metricasGlobales, setMetricasGlobales] = useState(metricasIniciales);
  const [hasMore, setHasMore] = useState(hasMoreInicial);
  const [nextSkip, setNextSkip] = useState(hasMoreInicial ? negociosIniciales.length : null);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [buscandoServidor, setBuscandoServidor] = useState(false);

  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [procesandoId, setProcesandoId] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [negocioAPausar, setNegocioAPausar] = useState(null);
  const [negocioAEliminar, setNegocioAEliminar] = useState(null);
  const [slugConfirmado, setSlugConfirmado] = useState('');
  const [errorEliminar, setErrorEliminar] = useState('');
  const [revision, setRevision] = useState(0);
  const [horaLocal, setHoraLocal] = useState(false);
  const revisionLista = useRef(0);

  useEffect(() => {
    setHoraLocal(true);
  }, []);

  const requiereConsultaServidor =
    hasMoreInicial || metricasIniciales?.total > negociosIniciales.length;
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
        if (filtro !== 'todos') params.set('estado', filtro);
        if (busqueda.trim()) params.set('q', busqueda.trim());
        const res = await fetch(`/api/admin/negocios?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (controller.signal.aborted || revision !== revisionLista.current) return;
        setNegocios(data.negocios || []);
        if (data.metricas) setMetricasGlobales(data.metricas);
        setHasMore(Boolean(data.hasMore));
        setNextSkip(data.nextSkip ?? null);
      } catch (err) {
        if (err.name !== 'AbortError') {
          // Mantiene lista actual
        }
      } finally {
        if (!controller.signal.aborted) setBuscandoServidor(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filtro, busqueda, requiereConsultaServidor, revision]);

  async function cargarMas() {
    if (!hasMore || nextSkip === null || cargandoMas || buscandoServidor) return;
    const revisionActual = revisionLista.current;
    setCargandoMas(true);
    try {
      const params = new URLSearchParams({ skip: String(nextSkip) });
      if (filtro !== 'todos') params.set('estado', filtro);
      if (busqueda.trim()) params.set('q', busqueda.trim());
      const res = await fetch(`/api/admin/negocios?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      if (revisionActual !== revisionLista.current) return;
      setNegocios((prev) => {
        const ids = new Set(prev.map((n) => n.id));
        const nuevos = (data.negocios || []).filter((n) => !ids.has(n.id));
        return [...prev, ...nuevos];
      });
      if (data.metricas) setMetricasGlobales(data.metricas);
      setHasMore(Boolean(data.hasMore));
      setNextSkip(data.nextSkip ?? null);
    } finally {
      setCargandoMas(false);
    }
  }

  const metricas = useMemo(() => {
    if (metricasGlobales) {
      return metricasGlobales;
    }
    let activos = 0;
    let prueba = 0;
    let vencidos = 0;
    for (const n of negocios) {
      if (n.vigencia.estadoEfectivo === 'activo') activos += 1;
      else if (n.vigencia.estadoEfectivo === 'prueba') prueba += 1;
      else vencidos += 1;
    }
    return {
      total: negocios.length,
      activos,
      prueba,
      vencidos,
    };
  }, [negocios, metricasGlobales]);

  const filtrados = useMemo(() => {
    if (requiereConsultaServidor) return negocios;
    const q = busqueda.trim().toLowerCase();
    return negocios.filter((n) => {
      if (filtro === 'activos' && n.vigencia.estadoEfectivo !== 'activo') return false;
      if (filtro === 'prueba' && n.vigencia.estadoEfectivo !== 'prueba') return false;
      if (filtro === 'vencidos' && n.vigencia.vigente) return false;
      if (q) {
        return (
          n.nombre.toLowerCase().includes(q) ||
          n.slug.toLowerCase().includes(q) ||
          n.whatsapp.includes(q) ||
          (n.dueno?.email || '').toLowerCase().includes(q) ||
          (n.dueno?.nombre || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [negocios, filtro, busqueda, requiereConsultaServidor]);

  async function ejecutarAccion(negocio, accion) {
    setProcesandoId(`${negocio.id}:${accion}`);
    setError('');
    setToast('');

    try {
      const res = await fetch(`/api/admin/negocios/${negocio.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo aplicar la acción.');
        return;
      }

      const prevEstado = negocio.vigencia.estadoEfectivo;
      const nuevoEstado = data.negocio.vigencia.estadoEfectivo;
      setNegocios((prev) => prev.map((n) => (n.id === negocio.id ? data.negocio : n)));

      if (metricasGlobales && prevEstado !== nuevoEstado) {
        const keyDe = (est) => (est === 'activo' ? 'activos' : est === 'prueba' ? 'prueba' : 'vencidos');
        setMetricasGlobales((prev) => {
          if (!prev) return prev;
          const kAnt = keyDe(prevEstado);
          const kNue = keyDe(nuevoEstado);
          if (kAnt === kNue) return prev;
          return {
            ...prev,
            [kAnt]: Math.max(0, prev[kAnt] - 1),
            [kNue]: prev[kNue] + 1,
          };
        });
      }

      if (accion === 'activar_30_dias') {
        setToast(
          `${data.negocio.nombre} activado (+30 días). Vigente hasta el ${formatearFechaCorta(
            data.negocio.vigencia.venceEn
          )}.`
        );
      } else if (accion === 'extender_prueba_7_dias') {
        setToast(
          `Prueba extendida (+7 días) para ${data.negocio.nombre} hasta el ${formatearFechaCorta(
            data.negocio.vigencia.venceEn
          )}.`
        );
      } else if (accion === 'pausar') {
        setToast(`${data.negocio.nombre} pausado. Su catálogo público ya no recibe pedidos.`);
      }
    } catch {
      setError('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setProcesandoId(null);
      setNegocioAPausar(null);
    }
  }

  function confirmarEliminacion(negocio) {
    setNegocioAEliminar(negocio);
    setSlugConfirmado('');
    setErrorEliminar('');
  }

  async function eliminarNegocio() {
    if (!negocioAEliminar || slugConfirmado !== negocioAEliminar.slug || procesandoId) return;
    const { id, nombre } = negocioAEliminar;
    setProcesandoId(`${id}:eliminar`);
    setErrorEliminar('');
    setToast('');
    setError('');

    try {
      const res = await fetch(`/api/admin/negocios/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: slugConfirmado }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorEliminar(data.error || 'No se pudo eliminar el negocio.');
        return;
      }

      // Invalida respuestas de búsqueda/paginación iniciadas antes del borrado.
      revisionLista.current += 1;
      setRevision(revisionLista.current);
      setNegocios((prev) => prev.filter((n) => n.id !== id));
      setMetricasGlobales(data.metricas);
      setNextSkip((prev) => (prev === null ? null : Math.max(0, prev - 1)));
      setNegocioAEliminar(null);
      setToast(`${nombre} fue eliminado definitivamente.`);
    } catch {
      setErrorEliminar('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setProcesandoId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Métricas globales operativas */}
      <section aria-label="Resumen de negocios" className="surface-card overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <div className="border-b border-border-subtle px-4 py-3.5 sm:border-b-0 sm:px-5 sm:py-4">
            <p className="text-xs font-medium text-ink-muted">Total negocios</p>
            <p className="tabular-nums font-display mt-1 text-2xl font-bold text-ink">
              {metricas.total}
            </p>
          </div>
          <div className="border-b border-l border-border-subtle px-4 py-3.5 sm:border-b-0 sm:px-5 sm:py-4">
            <p className="text-xs font-medium text-ink-muted">Activos (plan mensual)</p>
            <p className="tabular-nums font-display mt-1 text-2xl font-bold text-success-ink">
              {metricas.activos}
            </p>
          </div>
          <div className="px-4 py-3.5 sm:border-l sm:border-border-subtle sm:px-5 sm:py-4">
            <p className="text-xs font-medium text-ink-muted">En prueba gratis</p>
            <p className="tabular-nums font-display mt-1 text-2xl font-bold text-info-ink">
              {metricas.prueba}
            </p>
          </div>
          <div className="border-l border-border-subtle px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-xs font-medium text-ink-muted">Vencidos / Pausados</p>
            <p className="tabular-nums font-display mt-1 text-2xl font-bold text-danger-ink">
              {metricas.vencidos}
            </p>
          </div>
        </div>
      </section>

      {toast && <Alert tone="success">{toast}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      {/* Filtros y búsqueda */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'todos', label: `Todos (${metricas.total})` },
            { id: 'prueba', label: `En prueba (${metricas.prueba})` },
            { id: 'activos', label: `Activos (${metricas.activos})` },
            { id: 'vencidos', label: `Vencidos (${metricas.vencidos})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltro(tab.id)}
              aria-pressed={filtro === tab.id}
              className={`tabular-nums min-h-10 shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition-colors sm:px-4 ${
                filtro === tab.id
                  ? 'bg-accent-ink text-white'
                  : 'border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:max-w-sm">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-muted">
            <IconSearch className="h-4 w-4" />
          </span>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar negocio o slug..."
            aria-label="Buscar negocio por nombre, slug, WhatsApp o correo"
            className="min-h-11 w-full rounded-[10px] border border-border-control bg-surface pl-10 pr-11 text-base text-ink placeholder:text-ink-muted/85 transition-colors focus:border-accent-ink focus:outline-none focus:ring-2 focus:ring-accent-ink/20 sm:text-sm"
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
      </div>

      {buscandoServidor && (
        <p role="status" className="text-xs font-medium text-ink-muted">
          Buscando negocios...
        </p>
      )}

      {/* Lista de negocios: tabla escaneable en escritorio + tarjetas limpias en móvil */}
      {filtrados.length === 0 ? (
        <EmptyState
          title="No hay negocios que coincidan con ese filtro"
          description="Prueba limpiando el buscador o seleccionando otra pestaña."
        />
      ) : (
        <>
          {/* Vista tabla operativa (escritorio lg+) */}
          <div className="surface-card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle text-xs font-semibold text-ink-secondary">
                    <th className="px-4 py-3">Negocio y enlace</th>
                    <th className="px-4 py-3">Responsable y WhatsApp</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Actividad</th>
                    <th className="px-4 py-3">Vigencia</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filtrados.map((n) => {
                    const busy = procesandoId?.startsWith(`${n.id}:`);
                    const urlWhatsappDueno = construirUrlWhatsapp(
                      n.whatsapp,
                      `Hola ${n.dueno?.nombre || ''}, te escribimos de CatálogoWhatsApp sobre tu tienda ${n.nombre} (/tienda/${n.slug}).`.trim(),
                      n.pais
                    );

                    return (
                      <tr key={n.id} className="transition-colors hover:bg-canvas/70">
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-bold text-ink">{n.nombre}</p>
                          <Link
                            href={`/tienda/${n.slug}`}
                            target="_blank"
                            className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-semibold text-brand-hover hover:underline"
                          >
                            <span>/tienda/{n.slug}</span>
                            <IconExternalLink className="h-3 w-3" />
                          </Link>
                        </td>

                        <td className="px-4 py-3.5 align-top text-xs">
                          {n.dueno && (
                            <>
                              <p className="font-semibold text-ink">{n.dueno.nombre}</p>
                              <p className="text-ink-muted">{n.dueno.email}</p>
                            </>
                          )}
                          <a
                            href={urlWhatsappDueno}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-0.5 inline-block font-mono font-semibold text-whatsapp-hover hover:underline"
                          >
                            +{n.whatsapp}
                          </a>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <BadgeVigencia vigencia={n.vigencia} />
                        </td>

                        <td className="tabular-nums whitespace-nowrap px-4 py-3.5 text-right align-top text-xs">
                          <p className="font-bold text-ink">{n.totalProductos} prod.</p>
                          <p className="mt-0.5 text-ink-muted">{n.totalPedidos} pedidos</p>
                        </td>

                        <td className="tabular-nums whitespace-nowrap px-4 py-3.5 align-top text-xs text-ink-secondary">
                          <p>
                            Vence:{' '}
                            <strong className="font-semibold text-ink">
                              {formatearFechaCorta(n.vigencia.venceEn, horaLocal)}
                            </strong>
                          </p>
                          <p className="mt-0.5 text-ink-muted">
                            Alta: {formatearFechaCorta(n.createdAt, horaLocal)}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              disabled={busy}
                              onClick={() => ejecutarAccion(n, 'activar_30_dias')}
                            >
                              {procesandoId === `${n.id}:activar_30_dias`
                                ? 'Activando...'
                                : '+30 días'}
                            </Button>

                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={busy || n.vigencia.estadoEfectivo === 'activo'}
                              title={
                                n.vigencia.estadoEfectivo === 'activo'
                                  ? 'Ya tiene plan mensual activo; usa +30 días para extender.'
                                  : 'Extender prueba gratis por 7 días'
                              }
                              onClick={() => ejecutarAccion(n, 'extender_prueba_7_dias')}
                            >
                              {procesandoId === `${n.id}:extender_prueba_7_dias`
                                ? '...'
                                : '+7 d prueba'}
                            </Button>

                            <Button
                              type="button"
                              variant="danger-outline"
                              size="sm"
                              disabled={busy || !n.vigencia.vigente}
                              onClick={() => setNegocioAPausar(n)}
                            >
                              Pausar
                            </Button>

                            <Button
                              type="button"
                              variant="danger-outline"
                              size="sm"
                              disabled={Boolean(procesandoId)}
                              onClick={() => confirmarEliminacion(n)}
                            >
                              Eliminar
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Vista tarjetas compactas (móvil y tablet < lg) */}
          <div className="space-y-3 lg:hidden">
            {filtrados.map((n) => {
              const busy = procesandoId?.startsWith(`${n.id}:`);
              const urlWhatsappDueno = construirUrlWhatsapp(
                n.whatsapp,
                `Hola ${n.dueno?.nombre || ''}, te escribimos de CatálogoWhatsApp sobre tu tienda ${n.nombre} (/tienda/${n.slug}).`.trim(),
                n.pais
              );

              return (
                <article key={n.id} className="surface-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display truncate text-base font-bold text-ink">
                        {n.nombre}
                      </h2>
                      <Link
                        href={`/tienda/${n.slug}`}
                        target="_blank"
                        className="mt-0.5 inline-flex min-h-9 max-w-full items-center gap-1 font-mono text-xs font-semibold text-brand-hover hover:underline"
                      >
                        <span className="truncate">/tienda/{n.slug}</span>
                        <IconExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </Link>
                    </div>
                    <div className="shrink-0">
                      <BadgeVigencia vigencia={n.vigencia} />
                    </div>
                  </div>

                  <div className="mt-2 space-y-0.5 text-xs text-ink-secondary">
                    {n.dueno && (
                      <p className="truncate">
                        {n.dueno.nombre} · <span className="text-ink-muted">{n.dueno.email}</span>
                      </p>
                    )}
                    <p>
                      <a
                        href={urlWhatsappDueno}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center font-mono font-semibold text-whatsapp-hover hover:underline"
                      >
                        +{n.whatsapp}
                      </a>
                    </p>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 rounded-[10px] bg-surface-subtle px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="text-ink-muted">Productos</p>
                      <p className="tabular-nums mt-0.5 text-sm font-bold text-ink">
                        {n.totalProductos}
                      </p>
                    </div>
                    <div>
                      <p className="text-ink-muted">Pedidos</p>
                      <p className="tabular-nums mt-0.5 text-sm font-bold text-ink">
                        {n.totalPedidos}
                      </p>
                    </div>
                  </div>

                  <p className="tabular-nums mt-3 text-xs text-ink-muted">
                    Alta:{' '}
                    <strong className="text-ink">{formatearFechaCorta(n.createdAt, horaLocal)}</strong>{' '}
                    · Vence:{' '}
                    <strong className="text-ink">
                      {formatearFechaCorta(n.vigencia.venceEn, horaLocal)}
                    </strong>
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border-subtle pt-3 sm:flex sm:flex-wrap">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={busy}
                      onClick={() => ejecutarAccion(n, 'activar_30_dias')}
                      className="col-span-2 sm:col-span-1"
                    >
                      {procesandoId === `${n.id}:activar_30_dias`
                        ? 'Activando...'
                        : '+30 días (Activar)'}
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={busy || n.vigencia.estadoEfectivo === 'activo'}
                      onClick={() => ejecutarAccion(n, 'extender_prueba_7_dias')}
                    >
                      {procesandoId === `${n.id}:extender_prueba_7_dias`
                        ? '...'
                        : '+7 días prueba'}
                    </Button>

                    <Button
                      type="button"
                      variant="danger-outline"
                      size="sm"
                      disabled={busy || !n.vigencia.vigente}
                      onClick={() => setNegocioAPausar(n)}
                    >
                      Pausar
                    </Button>
                    <Button
                      type="button"
                      variant="danger-outline"
                      size="sm"
                      disabled={Boolean(procesandoId)}
                      onClick={() => confirmarEliminacion(n)}
                      className="col-span-2 sm:col-span-1"
                    >
                      Eliminar
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              fullWidth
              onClick={cargarMas}
              disabled={cargandoMas || buscandoServidor}
            >
              {cargandoMas ? 'Cargando más negocios...' : 'Cargar más negocios'}
            </Button>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(negocioAPausar)}
        title={`¿Pausar "${negocioAPausar?.nombre}"?`}
        description="Sus productos e historial no se borrarán, pero su catálogo público quedará temporalmente pausado y no podrá recibir nuevos pedidos hasta reactivarlo."
        confirmLabel="Sí, pausar catálogo"
        tone="danger"
        loading={Boolean(procesandoId)}
        onCancel={() => setNegocioAPausar(null)}
        onConfirm={() => {
          if (negocioAPausar) ejecutarAccion(negocioAPausar, 'pausar');
        }}
      />
      <ConfirmDialog
        open={Boolean(negocioAEliminar)}
        title={`¿Eliminar "${negocioAEliminar?.nombre}"?`}
        description={
          negocioAEliminar?.slug === 'el-buen-sabor'
            ? 'Esta es la tienda demo que se muestra en la landing. Se eliminará con sus usuarios, productos, categorías y pedidos. Esta acción no se puede deshacer.'
            : 'Se eliminarán la tienda, sus usuarios, productos, categorías y pedidos. Esta acción no se puede deshacer.'
        }
        confirmLabel="Eliminar definitivamente"
        loading={Boolean(procesandoId)}
        confirmDisabled={slugConfirmado !== negocioAEliminar?.slug}
        onCancel={() => setNegocioAEliminar(null)}
        onConfirm={eliminarNegocio}
      >
        <div className="mt-4 space-y-2">
          <FieldLabel htmlFor="confirmar-slug">
            Escribe <strong className="font-mono">{negocioAEliminar?.slug}</strong> para confirmar
          </FieldLabel>
          <Input
            id="confirmar-slug"
            value={slugConfirmado}
            onChange={(event) => setSlugConfirmado(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            disabled={Boolean(procesandoId)}
          />
          {errorEliminar && <Alert tone="danger">{errorEliminar}</Alert>}
        </div>
      </ConfirmDialog>
    </div>
  );
}
