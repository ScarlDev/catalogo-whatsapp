'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { construirUrlWhatsapp } from '@/lib/whatsapp';

const ESTADOS_META = {
  nuevo: { label: 'Nuevo', badge: 'bg-blue-100 text-blue-800' },
  confirmado: { label: 'Confirmado', badge: 'bg-amber-100 text-amber-800' },
  entregado: { label: 'Entregado', badge: 'bg-emerald-100 text-emerald-800' },
  cancelado: { label: 'Cancelado', badge: 'bg-red-100 text-red-700' },
};

function formatearFecha(iso) {
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pedidos</h1>
          <p className="text-xs text-slate-500">
            Revisa los pedidos de tu catálogo, cambia su estado y escribe al cliente en 1 toque.
          </p>
        </div>
        <button
          type="button"
          onClick={refrescarPedidos}
          disabled={refrescando}
          className="shrink-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {refrescando ? 'Actualizando...' : '↻ Actualizar'}
        </button>
      </div>

      {errorAccion && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorAccion}
        </div>
      )}

      {/* Filtros por estado */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {['todos', 'nuevo', 'confirmado', 'entregado', 'cancelado'].map((estado) => (
          <button
            key={estado}
            type="button"
            onClick={() => setEstadoFiltro(estado)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
              estadoFiltro === estado
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 ring-1 ring-slate-200'
            }`}
          >
            {estado === 'todos' ? 'Todos' : ESTADOS_META[estado].label} ({conteos[estado] ?? 0})
          </button>
        ))}
      </div>

      <input
        type="search"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar por código (PED-001), cliente o teléfono..."
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
      />

      {buscandoServidor && (
        <p className="text-xs text-slate-500">Buscando pedidos...</p>
      )}

      {pedidosFiltrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-base font-semibold text-slate-800">No hay pedidos para mostrar</p>
          <p className="mt-1 text-sm text-slate-500">
            Cuando tus clientes hagan un pedido desde tu catálogo, aparecerán aquí ordenados.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pedidosFiltrados.map((pedido) => {
            const meta = ESTADOS_META[pedido.estado] || ESTADOS_META.nuevo;
            const abierto = Boolean(expandidos[pedido.id]);
            const urlWhatsappCliente = construirUrlWhatsapp(
              pedido.clienteTelefono,
              `Hola ${pedido.clienteNombre}, te escribimos de ${nombreNegocio} sobre tu pedido ${pedido.codigo} por ${simboloMoneda} ${pedido.total}.`,
              paisNegocio
            );

            return (
              <article
                key={pedido.id}
                className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {pedido.codigo}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {pedido.clienteNombre}
                    </p>
                    <p className="text-xs text-slate-500">
                      +{pedido.clienteTelefono} · {formatearFecha(pedido.createdAt)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-emerald-700">
                      {simboloMoneda} {pedido.total}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandidos((prev) => ({ ...prev, [pedido.id]: !prev[pedido.id] }))
                      }
                      className="mt-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      {abierto
                        ? 'Ocultar detalle ▲'
                        : `Ver ${pedido.detalles.length} ${
                            pedido.detalles.length === 1 ? 'ítem' : 'ítems'
                          } ▼`}
                    </button>
                  </div>
                </div>

                {pedido.notaCliente && (
                  <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <strong>Nota:</strong> {pedido.notaCliente}
                  </p>
                )}

                {abierto && (
                  <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-1">
                    {pedido.detalles.map((d) => (
                      <li
                        key={d.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs text-slate-700"
                      >
                        <span>
                          <strong>{d.cantidad}x</strong> {d.nombreProducto}{' '}
                          <span className="text-slate-400">
                            ({simboloMoneda} {d.precioUnitario})
                          </span>
                        </span>
                        <span className="shrink-0 font-semibold text-slate-900">
                          {simboloMoneda} {d.subtotal}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <label htmlFor={`estado-${pedido.id}`} className="text-xs text-slate-500">
                      Estado:
                    </label>
                    <select
                      id={`estado-${pedido.id}`}
                      value={pedido.estado}
                      disabled={actualizandoId === pedido.id}
                      onChange={(e) => cambiarEstado(pedido.id, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    >
                      <option value="nuevo">Nuevo</option>
                      <option value="confirmado">Confirmado</option>
                      <option value="entregado">Entregado</option>
                      <option value="cancelado">Cancelado</option>
                    </select>
                  </div>

                  <a
                    href={urlWhatsappCliente}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Escribir por WhatsApp
                  </a>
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
              {cargandoMas ? 'Cargando más pedidos...' : 'Cargar más pedidos'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
