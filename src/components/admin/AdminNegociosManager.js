'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { construirUrlWhatsapp } from '@/lib/whatsapp';

function formatearFechaCorta(iso) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function BadgeVigencia({ vigencia }) {
  if (vigencia.estadoEfectivo === 'activo') {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
        Activo · {vigencia.diasRestantes} d
      </span>
    );
  }
  if (vigencia.estadoEfectivo === 'prueba') {
    return (
      <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
        Prueba · {vigencia.diasRestantes} d
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
      Vencido / Pausado
    </span>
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

  const requiereConsultaServidor =
    hasMoreInicial || (metricasGlobales && metricasGlobales.total > negociosIniciales.length);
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
        setNegocios(data.negocios || []);
        if (data.metricas) setMetricasGlobales(data.metricas);
        setHasMore(Boolean(data.hasMore));
        setNextSkip(data.nextSkip ?? null);
      } catch (err) {
        if (err.name !== 'AbortError') {
          // Mantiene lista actual
        }
      } finally {
        setBuscandoServidor(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filtro, busqueda, requiereConsultaServidor]);

  async function cargarMas() {
    if (!hasMore || nextSkip === null || cargandoMas) return;
    setCargandoMas(true);
    try {
      const params = new URLSearchParams({ skip: String(nextSkip) });
      if (filtro !== 'todos') params.set('estado', filtro);
      if (busqueda.trim()) params.set('q', busqueda.trim());
      const res = await fetch(`/api/admin/negocios?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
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
    if (requiereConsultaServidor && metricasGlobales) {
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
  }, [negocios, metricasGlobales, requiereConsultaServidor]);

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
    if (
      accion === 'pausar' &&
      !window.confirm(
        `¿Pausar el catálogo de "${negocio.nombre}"? Sus datos no se borrarán, pero no recibirá nuevos pedidos.`
      )
    ) {
      return;
    }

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
    }
  }

  return (
    <div className="space-y-5">
      {/* Métricas globales */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium text-slate-500">Total negocios</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{metricas.total}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium text-slate-500">Activos (pagando)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{metricas.activos}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium text-slate-500">En prueba</p>
          <p className="mt-1 text-2xl font-bold text-blue-700">{metricas.prueba}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium text-slate-500">Vencidos / Pausados</p>
          <p className="mt-1 text-2xl font-bold text-red-600">{metricas.vencidos}</p>
        </div>
      </section>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Filtros y buscador */}
      <div className="space-y-2.5">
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
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                filtro === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por negocio, slug, WhatsApp o correo..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
        />
      </div>

      {buscandoServidor && <p className="text-xs text-slate-500">Buscando negocios...</p>}

      {/* Lista de negocios */}
      {filtrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No hay negocios que coincidan con ese filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((n) => {
            const busy = procesandoId?.startsWith(`${n.id}:`);
            const urlWhatsappDueno = construirUrlWhatsapp(
              n.whatsapp,
              `Hola ${n.dueno?.nombre || ''}, te escribimos de CatálogoWhatsApp sobre tu tienda ${n.nombre} (/tienda/${n.slug}).`.trim(),
              n.pais
            );

            return (
              <article
                key={n.id}
                className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">{n.nombre}</h2>
                      <BadgeVigencia vigencia={n.vigencia} />
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <Link
                        href={`/tienda/${n.slug}`}
                        target="_blank"
                        className="font-mono font-semibold text-emerald-700 hover:underline"
                      >
                        /tienda/{n.slug} ↗
                      </Link>
                      {n.dueno && (
                        <span>
                          {n.dueno.nombre} ({n.dueno.email})
                        </span>
                      )}
                      <a
                        href={urlWhatsappDueno}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-slate-700 hover:text-emerald-700 hover:underline"
                      >
                        +{n.whatsapp}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-right text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{n.totalProductos}</p>
                      <p className="text-slate-500">Productos</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{n.totalPedidos}</p>
                      <p className="text-slate-500">Pedidos</p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-500">
                    Registrado: <strong>{formatearFechaCorta(n.createdAt)}</strong> · Vence:{' '}
                    <strong>{formatearFechaCorta(n.vigencia.venceEn)}</strong>
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => ejecutarAccion(n, 'activar_30_dias')}
                      className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {procesandoId === `${n.id}:activar_30_dias`
                        ? 'Activando...'
                        : '+30 días (Activar)'}
                    </button>

                    <button
                      type="button"
                      disabled={busy || n.vigencia.estadoEfectivo === 'activo'}
                      title={
                        n.vigencia.estadoEfectivo === 'activo'
                          ? 'Ya tiene plan mensual activo; usa +30 días para extender.'
                          : 'Extender prueba gratis por 7 días'
                      }
                      onClick={() => ejecutarAccion(n, 'extender_prueba_7_dias')}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      {procesandoId === `${n.id}:extender_prueba_7_dias`
                        ? '...'
                        : '+7 días (Prueba)'}
                    </button>

                    <button
                      type="button"
                      disabled={busy || !n.vigencia.vigente}
                      onClick={() => ejecutarAccion(n, 'pausar')}
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
                    >
                      Pausar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {hasMore && (
            <button
              type="button"
              onClick={cargarMas}
              disabled={cargandoMas}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {cargandoMas ? 'Cargando más negocios...' : 'Cargar más negocios'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
