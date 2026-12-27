'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { construirUrlWhatsapp } from '@/lib/whatsapp';

export default function CatalogoTienda({ negocio, categorias, productos }) {
  const storageKey = `catalogo_carrito_v1_${negocio.slug}`;

  const [carrito, setCarrito] = useState({});
  const [hidratado, setHidratado] = useState(false);

  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState('todas');

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [notaCliente, setNotaCliente] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [enviando, setEnviando] = useState(false);
  const [errorPedido, setErrorPedido] = useState('');
  const [erroresCampo, setErroresCampo] = useState({});

  const [pedidoConfirmado, setPedidoConfirmado] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const mapaProductos = useMemo(
    () => new Map(productos.map((p) => [p.id, p])),
    [productos]
  );

  // Hidratar carrito desde localStorage reconciliando productos que sigan activos
  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(storageKey);
      if (guardado) {
        const parsed = JSON.parse(guardado);
        const limpio = {};
        if (parsed && typeof parsed === 'object') {
          for (const [id, qty] of Object.entries(parsed)) {
            const n = Number(qty);
            if (mapaProductos.has(id) && Number.isInteger(n) && n >= 1 && n <= 99) {
              limpio[id] = n;
            }
          }
        }
        setCarrito(limpio);
      }
    } catch {
      // Ignora storage bloqueado
    } finally {
      setHidratado(true);
    }
  }, [storageKey, mapaProductos]);

  // Persistir cambios en localStorage
  useEffect(() => {
    if (!hidratado) return;
    try {
      if (Object.keys(carrito).length === 0) {
        window.localStorage.removeItem(storageKey);
      } else {
        window.localStorage.setItem(storageKey, JSON.stringify(carrito));
      }
    } catch {
      // Ignora storage bloqueado
    }
  }, [carrito, hidratado, storageKey]);

  const categoriasVisibles = useMemo(() => {
    const idsConProductos = new Set(productos.map((p) => p.categoriaId).filter(Boolean));
    return categorias.filter((c) => idsConProductos.has(c.id));
  }, [categorias, productos]);

  const haySinCategoria = useMemo(
    () => productos.some((p) => !p.categoriaId),
    [productos]
  );

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (categoriaActiva === 'sin-categoria' && p.categoriaId !== null) return false;
      if (
        categoriaActiva !== 'todas' &&
        categoriaActiva !== 'sin-categoria' &&
        p.categoriaId !== categoriaActiva
      ) {
        return false;
      }
      if (q) {
        return (
          p.nombre.toLowerCase().includes(q) ||
          (p.descripcion || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [productos, categoriaActiva, busqueda]);

  const itemsCarrito = useMemo(() => {
    const lista = [];
    for (const [productoId, cantidad] of Object.entries(carrito)) {
      const prod = mapaProductos.get(productoId);
      if (prod && cantidad > 0) {
        const subtotalCentavos = Math.round(Number(prod.precio) * 100) * cantidad;
        lista.push({
          producto: prod,
          cantidad,
          subtotal: (subtotalCentavos / 100).toFixed(2),
          subtotalCentavos,
        });
      }
    }
    return lista;
  }, [carrito, mapaProductos]);

  const totalUnidades = useMemo(
    () => itemsCarrito.reduce((acc, i) => acc + i.cantidad, 0),
    [itemsCarrito]
  );

  const totalFormateado = useMemo(() => {
    const centavos = itemsCarrito.reduce((acc, i) => acc + i.subtotalCentavos, 0);
    return (centavos / 100).toFixed(2);
  }, [itemsCarrito]);

  function agregar(productoId) {
    setCarrito((prev) => {
      const actual = prev[productoId] || 0;
      if (actual >= 99) return prev;
      return { ...prev, [productoId]: actual + 1 };
    });
  }

  function quitar(productoId) {
    setCarrito((prev) => {
      const actual = prev[productoId] || 0;
      if (actual <= 1) {
        const copia = { ...prev };
        delete copia[productoId];
        return copia;
      }
      return { ...prev, [productoId]: actual - 1 };
    });
  }

  async function enviarPedido(e) {
    e.preventDefault();
    if (enviando || itemsCarrito.length === 0) return;

    setErrorPedido('');
    setErroresCampo({});
    setEnviando(true);

    try {
      const res = await fetch(`/api/publico/${encodeURIComponent(negocio.slug)}/pedidos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clienteNombre,
          clienteTelefono,
          notaCliente: notaCliente || null,
          website,
          items: itemsCarrito.map((i) => ({
            productoId: i.producto.id,
            cantidad: i.cantidad,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorPedido(data.error || 'No se pudo enviar tu pedido. Inténtalo nuevamente.');
        if (data.errores) setErroresCampo(data.errores);
        return;
      }

      // Limpiar carrito y mostrar pantalla de confirmación resiliente
      setCarrito({});
      setNotaCliente('');
      setDrawerAbierto(false);
      setPedidoConfirmado({
        codigo: data.pedido.codigo,
        total: data.pedido.total,
        whatsappUrl: data.whatsappUrl,
        mensajeTexto: data.mensajeTexto,
      });

      // Redirección directa compatible con Safari iOS y navegadores in-app de Instagram/TikTok
      setTimeout(() => {
        if (typeof window !== 'undefined' && data.whatsappUrl) {
          window.location.href = data.whatsappUrl;
        }
      }, 250);
    } catch {
      setErrorPedido('Error de conexión. Revisa tu internet e intenta nuevamente.');
    } finally {
      setEnviando(false);
    }
  }

  async function copiarResumen() {
    if (!pedidoConfirmado?.mensajeTexto) return;
    try {
      await navigator.clipboard.writeText(pedidoConfirmado.mensajeTexto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Fallback silencioso
    }
  }

  const iniciales = negocio.nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const urlConsultaDirecta = construirUrlWhatsapp(
    negocio.whatsapp,
    `Hola *${negocio.nombre}*, tengo una consulta sobre su catálogo.`,
    negocio.pais
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Encabezado compacto del negocio */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-2xl px-4 py-5">
          <div className="flex items-start gap-3.5">
            {negocio.logoUrl ? (
              <img
                src={negocio.logoUrl}
                alt={negocio.nombre}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-lg font-bold text-white shadow-sm">
                {iniciales || 'T'}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
                {negocio.nombre}
              </h1>
              {negocio.descripcionCorta && (
                <p className="mt-1 text-sm text-slate-600">{negocio.descripcionCorta}</p>
              )}
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {negocio.metodosPagoTexto && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                    {negocio.metodosPagoTexto}
                  </span>
                )}
                <a
                  href={urlConsultaDirecta}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Consultar por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Buscador y pills de categorías sticky */}
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-2xl space-y-2.5 px-4 py-3">
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar productos..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-200"
          />

          {(categoriasVisibles.length > 0 || haySinCategoria) && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setCategoriaActiva('todas')}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  categoriaActiva === 'todas'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Todos
              </button>
              {categoriasVisibles.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoriaActiva(cat.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    categoriaActiva === cat.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.nombre}
                </button>
              ))}
              {haySinCategoria && categoriasVisibles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCategoriaActiva('sin-categoria')}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    categoriaActiva === 'sin-categoria'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Otros
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Lista de productos */}
      <main className="mx-auto max-w-2xl px-4 pt-4">
        {productos.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
            <p className="text-base font-semibold text-slate-800">
              Esta tienda aún no tiene productos publicados.
            </p>
            <p className="mt-1 text-sm text-slate-500">Vuelve pronto o escríbenos por WhatsApp.</p>
          </div>
        ) : productosFiltrados.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
            <p className="text-sm font-semibold text-slate-800">
              No encontramos productos para &ldquo;{busqueda}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setBusqueda('');
                setCategoriaActiva('todas');
              }}
              className="mt-3 text-xs font-semibold text-emerald-700 hover:underline"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {productosFiltrados.map((producto) => {
              const qty = carrito[producto.id] || 0;

              return (
                <article
                  key={producto.id}
                  className={`flex gap-3.5 rounded-2xl bg-white p-3.5 shadow-sm ring-1 transition ${
                    qty > 0 ? 'ring-emerald-400' : 'ring-slate-200'
                  }`}
                >
                  {producto.fotoUrl ? (
                    <img
                      src={producto.fotoUrl}
                      alt={producto.nombre}
                      loading="lazy"
                      className="h-24 w-24 shrink-0 rounded-xl object-cover ring-1 ring-slate-100"
                    />
                  ) : (
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-medium text-slate-400">
                      {producto.nombre.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <h2 className="text-sm font-bold leading-snug text-slate-900 sm:text-base">
                        {producto.nombre}
                      </h2>
                      {producto.descripcion && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 sm:text-sm">
                          {producto.descripcion}
                        </p>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <p className="text-base font-extrabold text-emerald-700">
                        {negocio.simboloMoneda} {producto.precio}
                      </p>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => agregar(producto.id)}
                          className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-95 sm:text-sm"
                        >
                          + Agregar
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 p-1 ring-1 ring-emerald-200">
                          <button
                            type="button"
                            onClick={() => quitar(producto.id)}
                            aria-label={`Quitar uno de ${producto.nombre}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-base font-bold text-emerald-800 shadow-sm hover:bg-emerald-100"
                          >
                            −
                          </button>
                          <span className="min-w-[1.25rem] text-center text-sm font-bold text-emerald-900">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => agregar(producto.id)}
                            aria-label={`Agregar uno más de ${producto.nombre}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-base font-bold text-white shadow-sm hover:bg-emerald-700"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <footer className="mt-10 pb-4 text-center text-xs text-slate-400">
          Catálogo creado con{' '}
          <Link
            href="/?ref=tienda"
            className="font-semibold text-slate-500 transition hover:text-emerald-700 hover:underline"
          >
            CatálogoWhatsApp
          </Link>
        </footer>
      </main>

      {/* Barra inferior fija del carrito */}
      {totalUnidades > 0 && !drawerAbierto && !pedidoConfirmado && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setDrawerAbierto(true)}
              className="flex w-full items-center justify-between rounded-2xl bg-emerald-600 px-5 py-3.5 text-white shadow-lg transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              <span className="inline-flex items-center gap-2.5 text-sm font-bold sm:text-base">
                <span className="flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-white/20 px-2 text-xs font-extrabold">
                  {totalUnidades}
                </span>
                Ver mi pedido
              </span>
              <span className="text-base font-extrabold">
                {negocio.simboloMoneda} {totalFormateado}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Modal / Drawer de confirmación de pedido */}
      {drawerAbierto && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Tu pedido</h2>
              <button
                type="button"
                onClick={() => setDrawerAbierto(false)}
                className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                Cerrar ✕
              </button>
            </div>

            {itemsCarrito.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-600">Tu carrito está vacío.</p>
              </div>
            ) : (
              <>
                {/* Resumen editable de ítems */}
                <ul className="mt-3 divide-y divide-slate-100">
                  {itemsCarrito.map(({ producto, cantidad, subtotal }) => (
                    <li
                      key={producto.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {producto.nombre}
                        </p>
                        <p className="text-xs text-slate-500">
                          {negocio.simboloMoneda} {producto.precio} c/u
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 p-0.5">
                          <button
                            type="button"
                            onClick={() => quitar(producto.id)}
                            className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-sm font-bold text-slate-700"
                          >
                            −
                          </button>
                          <span className="min-w-[1.25rem] text-center text-xs font-bold text-slate-900">
                            {cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() => agregar(producto.id)}
                            className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-sm font-bold text-slate-700"
                          >
                            +
                          </button>
                        </div>
                        <span className="w-16 text-right text-sm font-bold text-slate-900">
                          {negocio.simboloMoneda} {subtotal}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
                  <span className="text-sm font-semibold text-emerald-900">Total del pedido</span>
                  <span className="text-lg font-extrabold text-emerald-700">
                    {negocio.simboloMoneda} {totalFormateado}
                  </span>
                </div>

                {/* Formulario del cliente */}
                <form onSubmit={enviarPedido} className="mt-4 space-y-3.5">
                  {errorPedido && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      {errorPedido}
                    </div>
                  )}

                  {/* Campo honeypot oculto anti-bot */}
                  <input
                    type="text"
                    name="website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    className="sr-only"
                    aria-hidden="true"
                  />

                  <div>
                    <label
                      htmlFor="clienteNombre"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Tu nombre *
                    </label>
                    <input
                      id="clienteNombre"
                      type="text"
                      required
                      value={clienteNombre}
                      onChange={(e) => setClienteNombre(e.target.value)}
                      placeholder="Ej. María Pérez"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                    />
                    {erroresCampo.clienteNombre && (
                      <p className="mt-1 text-xs text-red-600">{erroresCampo.clienteNombre}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="clienteTelefono"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Tu celular / WhatsApp *
                    </label>
                    <input
                      id="clienteTelefono"
                      type="tel"
                      required
                      value={clienteTelefono}
                      onChange={(e) => setClienteTelefono(e.target.value)}
                      placeholder="Ej. 987 654 321"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                    />
                    {erroresCampo.clienteTelefono ? (
                      <p className="mt-1 text-xs text-red-600">{erroresCampo.clienteTelefono}</p>
                    ) : (
                      <p className="mt-1 text-[11px] text-slate-500">
                        Para confirmar tu pedido y coordinar entrega o pago.
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="notaCliente"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Dirección o nota (opcional)
                    </label>
                    <textarea
                      id="notaCliente"
                      rows={2}
                      maxLength={300}
                      value={notaCliente}
                      onChange={(e) => setNotaCliente(e.target.value)}
                      placeholder="Ej. Av. Larco 123 · Sin ají · Pago con Yape"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={enviando}
                    className="w-full rounded-2xl bg-emerald-600 px-5 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {enviando
                      ? 'Registrando pedido...'
                      : `Pedir por WhatsApp (${negocio.simboloMoneda} ${totalFormateado})`}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Pantalla de confirmación resiliente (si el navegador interno bloquea el salto automático) */}
      {pedidoConfirmado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
              ✓
            </div>
            <h2 className="mt-3 text-xl font-bold text-slate-900">¡Pedido registrado!</h2>
            <p className="mt-1 text-sm text-slate-600">
              Código:{' '}
              <span className="font-mono font-bold text-slate-900">{pedidoConfirmado.codigo}</span>{' '}
              · Total:{' '}
              <strong className="text-emerald-700">
                {negocio.simboloMoneda} {pedidoConfirmado.total}
              </strong>
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Te estamos redirigiendo a WhatsApp. Si no se abrió automáticamente, toca el botón verde
              de abajo para enviar tu pedido a <strong>{negocio.nombre}</strong>.
            </p>

            <div className="mt-5 space-y-2.5">
              <a
                href={pedidoConfirmado.whatsappUrl}
                className="block w-full rounded-2xl bg-emerald-600 px-5 py-3.5 text-base font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                Abrir WhatsApp ahora
              </a>

              <button
                type="button"
                onClick={copiarResumen}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copiado ? '¡Resumen copiado!' : 'Copiar resumen del pedido'}
              </button>

              <button
                type="button"
                onClick={() => setPedidoConfirmado(null)}
                className="w-full rounded-xl px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Seguir viendo el catálogo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
