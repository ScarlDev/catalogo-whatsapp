'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import { copiarTextoSeguro } from '@/lib/clipboard';
import { crearPedidoPublicoSchemaPorPais, formatearErroresZod } from '@/lib/validators';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { FieldError, FieldHelp, FieldLabel, Input, Textarea } from '@/components/ui/FormField';
import Modal from '@/components/ui/Modal';
import {
  IconCart,
  IconCheck,
  IconClose,
  IconCopy,
  IconMinus,
  IconPlus,
  IconSearch,
  IconTrash,
  IconWhatsApp,
} from '@/components/ui/Icons';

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
  const [redirigiendoAuto, setRedirigiendoAuto] = useState(false);
  const [estadoCopia, setEstadoCopia] = useState(''); // '', 'ok', 'error'
  const redirectTimerRef = useRef(null);
  const esquemaPedido = useMemo(() => crearPedidoPublicoSchemaPorPais(negocio.pais), [negocio.pais]);

  const mapaProductos = useMemo(
    () => new Map(productos.map((p) => [p.id, p])),
    [productos]
  );

  // Limpia cualquier temporizador de redirección al desmontar
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  function cancelarRedireccionAuto() {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    setRedirigiendoAuto(false);
  }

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

  function eliminarItem(productoId) {
    setCarrito((prev) => {
      const copia = { ...prev };
      delete copia[productoId];
      return copia;
    });
  }

  function mostrarErroresCampo(errores, formulario) {
    setErroresCampo(errores);
    const primerCampo = Array.from(formulario.elements).find((campo) => errores[campo.name]);
    if (primerCampo) requestAnimationFrame(() => primerCampo.focus());
  }

  async function enviarPedido(e) {
    e.preventDefault();
    if (enviando || itemsCarrito.length === 0) return;

    const formulario = e.currentTarget;
    const payload = {
      clienteNombre,
      clienteTelefono,
      notaCliente: notaCliente || null,
      website,
      items: itemsCarrito.map((item) => ({
        productoId: item.producto.id,
        cantidad: item.cantidad,
      })),
    };
    setErrorPedido('');
    const validacion = esquemaPedido.safeParse(payload);
    if (!validacion.success) {
      const errores = formatearErroresZod(validacion.error);
      mostrarErroresCampo(errores, formulario);
      setErrorPedido(errores.items || errores.general || '');
      return;
    }

    setErroresCampo({});
    setEnviando(true);

    try {
      const res = await fetch(`/api/publico/${encodeURIComponent(negocio.slug)}/pedidos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorPedido(data.error || 'No se pudo registrar tu pedido. Inténtalo nuevamente.');
        if (data.errores) mostrarErroresCampo(data.errores, formulario);
        return;
      }

      // Limpiar carrito y mostrar pantalla de confirmación visible antes del salto a WhatsApp
      setCarrito({});
      setNotaCliente('');
      setDrawerAbierto(false);
      setEstadoCopia('');
      setPedidoConfirmado({
        codigo: data.pedido.codigo,
        total: data.pedido.total,
        whatsappUrl: data.whatsappUrl,
        mensajeTexto: data.mensajeTexto,
      });

      // Pausa breve (1.6 s) para que el comprador vea su código PED-XXX antes de saltar a WhatsApp
      if (typeof window !== 'undefined' && data.whatsappUrl) {
        setRedirigiendoAuto(true);
        cancelarRedireccionAuto();
        setRedirigiendoAuto(true);
        redirectTimerRef.current = setTimeout(() => {
          redirectTimerRef.current = null;
          setRedirigiendoAuto(false);
          window.location.href = data.whatsappUrl;
        }, 1600);
      }
    } catch {
      setErrorPedido('Error de conexión. Revisa tu internet e intenta nuevamente.');
    } finally {
      setEnviando(false);
    }
  }

  async function copiarResumen() {
    if (!pedidoConfirmado?.mensajeTexto) return;
    cancelarRedireccionAuto();
    const ok = await copiarTextoSeguro(pedidoConfirmado.mensajeTexto);
    setEstadoCopia(ok ? 'ok' : 'error');
    setTimeout(() => setEstadoCopia(''), 2500);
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

  const muestraYape = /yape/i.test(negocio.metodosPagoTexto || '');

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a href="#catalogo-productos" className="skip-link">
        Ir al catálogo de productos
      </a>

      {/* Encabezado limpio del comercio */}
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5 sm:items-center">
              {negocio.logoUrl ? (
                <img
                  src={negocio.logoUrl}
                  alt={`Logo de ${negocio.nombre}`}
                  width={64}
                  height={64}
                  className="h-14 w-14 shrink-0 rounded-[12px] border border-border-subtle bg-surface-subtle object-cover sm:h-16 sm:w-16"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-ink text-lg font-bold text-white sm:h-16 sm:w-16 sm:text-xl"
                >
                  {iniciales || 'T'}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h1 className="font-display text-xl font-bold leading-tight tracking-tight text-ink sm:text-2xl">
                  {negocio.nombre}
                </h1>
                {negocio.descripcionCorta && (
                  <p className="mt-1 max-w-2xl text-sm leading-snug text-ink-secondary">
                    {negocio.descripcionCorta}
                  </p>
                )}
                {negocio.metodosPagoTexto && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge tone={muestraYape ? 'yape' : 'neutral'}>
                      Pagos: {negocio.metodosPagoTexto}
                    </Badge>
                  </div>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={urlConsultaDirecta}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-whatsapp-border bg-whatsapp-soft px-4 py-2 text-sm font-semibold text-whatsapp-hover transition-colors hover:bg-whatsapp-border/35 sm:w-auto"
              >
                <IconWhatsApp className="h-4 w-4 shrink-0" />
                <span>Consultar por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Buscador y categorías sticky */}
      <div className="sticky top-0 z-20 border-b border-border-subtle bg-surface/95 backdrop-blur">
        <div className="mx-auto max-w-5xl space-y-2.5 px-4 py-3 sm:px-6">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-muted">
              <IconSearch className="h-4 w-4" />
            </span>
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar producto..."
              aria-label="Buscar producto en el catálogo"
              className="min-h-11 w-full rounded-[10px] border border-border-control bg-canvas pl-10 pr-11 text-base text-ink placeholder:text-ink-muted/85 transition-colors focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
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

          {(categoriasVisibles.length > 0 || haySinCategoria) && (
            <div className="relative">
              <div
                role="tablist"
                aria-label="Filtrar por categoría"
                className="no-scrollbar flex gap-2 overflow-x-auto pr-8"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={categoriaActiva === 'todas'}
                  onClick={() => setCategoriaActiva('todas')}
                  className={`min-h-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                    categoriaActiva === 'todas'
                      ? 'bg-ink text-white'
                      : 'border border-border-subtle bg-surface-subtle text-ink-secondary hover:bg-surface-hover hover:text-ink'
                  }`}
                >
                  Todos
                </button>
                {categoriasVisibles.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={categoriaActiva === cat.id}
                    onClick={() => setCategoriaActiva(cat.id)}
                    className={`min-h-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                      categoriaActiva === cat.id
                        ? 'bg-ink text-white'
                        : 'border border-border-subtle bg-surface-subtle text-ink-secondary hover:bg-surface-hover hover:text-ink'
                    }`}
                  >
                    {cat.nombre}
                  </button>
                ))}
                {haySinCategoria && categoriasVisibles.length > 0 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={categoriaActiva === 'sin-categoria'}
                    onClick={() => setCategoriaActiva('sin-categoria')}
                    className={`min-h-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                      categoriaActiva === 'sin-categoria'
                        ? 'bg-ink text-white'
                        : 'border border-border-subtle bg-surface-subtle text-ink-secondary hover:bg-surface-hover hover:text-ink'
                    }`}
                  >
                    Otros
                  </button>
                )}
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-surface to-transparent sm:hidden"
              />
            </div>
          )}
        </div>
      </div>

      {/* Lista / grilla de productos */}
      <main id="catalogo-productos" className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 sm:px-6">
        {productos.length === 0 ? (
          <EmptyState
            title="Esta tienda aún no tiene productos publicados"
            description="Vuelve pronto o escríbenos directamente por WhatsApp para consultar disponibilidad."
            action={
              <ButtonLink href={urlConsultaDirecta} external target="_blank" rel="noreferrer" variant="whatsapp">
                <IconWhatsApp className="h-4 w-4" />
                Escribir por WhatsApp
              </ButtonLink>
            }
          />
        ) : productosFiltrados.length === 0 ? (
          <EmptyState
            title={`Sin resultados para "${busqueda}"`}
            description="Prueba con otro nombre o vuelve a ver todos los productos disponibles."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setBusqueda('');
                  setCategoriaActiva('todas');
                }}
              >
                Ver todo el catálogo
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {productosFiltrados.map((producto, idx) => {
              const qty = carrito[producto.id] || 0;

              return (
                <article
                  key={producto.id}
                  className={`flex gap-3 rounded-[14px] border bg-surface p-3.5 transition-colors sm:gap-3.5 sm:p-4 ${
                    qty > 0
                      ? 'border-brand ring-1 ring-brand shadow-xs'
                      : 'border-border-subtle shadow-[0_1px_2px_rgb(28_25_23/0.04)]'
                  }`}
                >
                  {producto.fotoUrl ? (
                    <img
                      src={producto.fotoUrl}
                      alt={producto.nombre}
                      width={112}
                      height={112}
                      loading={idx < 4 ? 'eager' : 'lazy'}
                      fetchPriority={idx < 2 ? 'high' : undefined}
                      className="h-[88px] w-[88px] shrink-0 rounded-[10px] border border-border-subtle bg-surface-subtle object-cover sm:h-28 sm:w-28"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="font-display flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-[10px] border border-border-subtle bg-surface-subtle text-lg font-bold text-ink-muted sm:h-28 sm:w-28"
                    >
                      {producto.nombre.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                    <div>
                      <h2 className="line-clamp-2 text-[15px] font-bold leading-snug text-ink sm:text-base">
                        {producto.nombre}
                      </h2>
                      {producto.descripcion && (
                        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-secondary">
                          {producto.descripcion}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <p className="tabular-nums shrink-0 whitespace-nowrap text-[15px] font-bold text-ink sm:text-[17px]">
                        {negocio.simboloMoneda} {producto.precio}
                      </p>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => agregar(producto.id)}
                          className="inline-flex min-h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-[10px] bg-brand px-3 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover active:scale-[0.98] sm:px-3.5"
                        >
                          <IconPlus className="h-4 w-4" />
                          <span>Agregar</span>
                        </button>
                      ) : (
                        <div className="inline-flex shrink-0 items-center gap-0.5 rounded-[10px] border border-brand-border bg-brand-soft p-0.5 sm:gap-1">
                          <button
                            type="button"
                            onClick={() => quitar(producto.id)}
                            aria-label={`Quitar uno de ${producto.nombre}`}
                            className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-surface text-ink shadow-xs transition-colors hover:bg-surface-subtle active:scale-95 sm:h-10 sm:w-10"
                          >
                            <IconMinus className="h-4 w-4" />
                          </button>
                          <span
                            aria-live="polite"
                            className="tabular-nums min-w-[1.5rem] text-center text-sm font-bold text-brand-hover sm:min-w-[1.75rem]"
                          >
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => agregar(producto.id)}
                            aria-label={`Agregar uno más de ${producto.nombre}`}
                            className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-brand text-white shadow-xs transition-colors hover:bg-brand-hover active:scale-95 sm:h-10 sm:w-10"
                          >
                            <IconPlus className="h-4 w-4" />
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

        <footer className="mt-10 border-t border-border-subtle pt-5 pb-4 text-center text-xs text-ink-muted">
          Catálogo creado con{' '}
          <Link
            href="/?ref=tienda"
            className="inline-flex min-h-10 items-center font-semibold text-ink-secondary transition-colors hover:text-brand hover:underline"
          >
            CatálogoWhatsApp
          </Link>
        </footer>
      </main>

      {/* La barra conserva su espacio en el flujo para dejar visible el pie al final. */}
      {totalUnidades > 0 && !drawerAbierto && !pedidoConfirmado && (
        <div className="pb-safe sticky bottom-0 z-30 border-t border-border-subtle bg-surface/95 px-4 pt-3 shadow-[0_-4px_16px_rgb(28_25_23/0.08)] backdrop-blur">
          <div className="mx-auto max-w-5xl">
            <button
              type="button"
              onClick={() => setDrawerAbierto(true)}
              className="flex min-h-13 w-full items-center justify-between rounded-[12px] bg-brand px-4 py-3 text-white shadow-md transition-colors hover:bg-brand-hover active:scale-[0.99] sm:px-5"
            >
              <span className="inline-flex items-center gap-2.5 text-sm font-bold sm:text-base">
                <span className="tabular-nums inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white/20 px-2 text-xs font-bold">
                  {totalUnidades}
                </span>
                <IconCart className="h-5 w-5 shrink-0" />
                <span>Ver mi pedido</span>
              </span>
              <span className="tabular-nums whitespace-nowrap text-base font-bold sm:text-lg">
                {negocio.simboloMoneda} {totalFormateado}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom sheet / Modal de revisión y envío a WhatsApp */}
      <Modal
        open={drawerAbierto}
        onClose={() => setDrawerAbierto(false)}
        title="Tu pedido"
        subtitle={`${negocio.nombre} · ${totalUnidades} ${totalUnidades === 1 ? 'producto' : 'productos'}`}
        variant="sheet"
        maxWidthClass="max-w-lg"
        footer={
          itemsCarrito.length > 0 ? (
            <Button
              type="submit"
              form="form-checkout-whatsapp"
              variant="whatsapp"
              size="lg"
              fullWidth
              disabled={enviando}
            >
              <IconWhatsApp className="h-5 w-5 shrink-0" />
              <span className="tabular-nums">
                {enviando
                  ? 'Preparando pedido...'
                  : `Pedir por WhatsApp (${negocio.simboloMoneda} ${totalFormateado})`}
              </span>
            </Button>
          ) : null
        }
      >
        {itemsCarrito.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-ink-secondary">Tu carrito está vacío.</p>
            <Button
              variant="secondary"
              onClick={() => setDrawerAbierto(false)}
              className="mt-4"
            >
              Seguir viendo productos
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Lista de ítems acotada en altura cuando hay 4+ productos sin scroll horizontal */}
            <div className={itemsCarrito.length >= 4 ? 'max-h-[28dvh] overflow-x-hidden overflow-y-auto pr-1' : ''}>
              <ul className="divide-y divide-border-subtle">
                {itemsCarrito.map(({ producto, cantidad, subtotal }) => (
                  <li key={producto.id} className="py-2.5 first:pt-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold leading-snug text-ink">
                          {producto.nombre}
                        </p>
                        <p className="tabular-nums mt-0.5 text-xs text-ink-muted">
                          {negocio.simboloMoneda} {producto.precio} c/u
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => eliminarItem(producto.id)}
                        aria-label={`Eliminar ${producto.nombre} del pedido`}
                        className="-mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-ink-muted transition-colors hover:bg-danger-bg hover:text-danger-ink"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-1 rounded-[10px] border border-border-subtle bg-surface-subtle p-0.5">
                        <button
                          type="button"
                          onClick={() => quitar(producto.id)}
                          aria-label={`Disminuir cantidad de ${producto.nombre}`}
                          className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-surface text-ink shadow-xs hover:bg-surface-hover sm:h-10 sm:w-10"
                        >
                          <IconMinus className="h-4 w-4" />
                        </button>
                        <span className="tabular-nums min-w-[1.75rem] text-center text-sm font-bold text-ink">
                          {cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => agregar(producto.id)}
                          aria-label={`Aumentar cantidad de ${producto.nombre}`}
                          className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-surface text-ink shadow-xs hover:bg-surface-hover sm:h-10 sm:w-10"
                        >
                          <IconPlus className="h-4 w-4" />
                        </button>
                      </div>

                      <span className="tabular-nums whitespace-nowrap text-sm font-bold text-ink">
                        {negocio.simboloMoneda} {subtotal}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Total y aclaración de pago */}
            <div className="rounded-[12px] border border-border-subtle bg-canvas px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink-secondary">Total a coordinar</span>
                <span className="tabular-nums font-display whitespace-nowrap text-xl font-bold text-ink">
                  {negocio.simboloMoneda} {totalFormateado}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Al continuar se abrirá tu WhatsApp con el pedido listo. El pago
                {negocio.metodosPagoTexto ? ` (${negocio.metodosPagoTexto})` : ''} y la entrega se
                coordinan directamente con {negocio.nombre}.
              </p>
            </div>

            {/* Formulario del cliente */}
            <form id="form-checkout-whatsapp" noValidate onSubmit={enviarPedido} className="space-y-3.5">
              {errorPedido && <Alert tone="danger">{errorPedido}</Alert>}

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
                <FieldLabel htmlFor="clienteNombre" required>
                  Tu nombre
                </FieldLabel>
                <Input
                  id="clienteNombre"
                  name="clienteNombre"
                  type="text"
                  required
                  autoComplete="name"
                  value={clienteNombre}
                  onChange={(e) => {
                    setClienteNombre(e.target.value);
                    if (erroresCampo.clienteNombre) {
                      setErroresCampo((prev) => ({ ...prev, clienteNombre: undefined }));
                    }
                  }}
                  placeholder="Ej. María Pérez"
                  error={Boolean(erroresCampo.clienteNombre)}
                  aria-describedby={erroresCampo.clienteNombre ? 'err-clienteNombre' : undefined}
                  className="mt-1.5"
                />
                <FieldError id="err-clienteNombre">{erroresCampo.clienteNombre}</FieldError>
              </div>

              <div>
                <FieldLabel htmlFor="clienteTelefono" required>
                  Tu celular / WhatsApp
                </FieldLabel>
                <Input
                  id="clienteTelefono"
                  name="clienteTelefono"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={clienteTelefono}
                  onChange={(e) => {
                    setClienteTelefono(e.target.value);
                    if (erroresCampo.clienteTelefono) {
                      setErroresCampo((prev) => ({ ...prev, clienteTelefono: undefined }));
                    }
                  }}
                  placeholder="Ej. 987 654 321"
                  error={Boolean(erroresCampo.clienteTelefono)}
                  aria-describedby={
                    erroresCampo.clienteTelefono ? 'err-clienteTelefono' : 'help-clienteTelefono'
                  }
                  className="mt-1.5"
                />
                {erroresCampo.clienteTelefono ? (
                  <FieldError id="err-clienteTelefono">{erroresCampo.clienteTelefono}</FieldError>
                ) : (
                  <FieldHelp id="help-clienteTelefono">
                    Lo usará el negocio para confirmar tu pedido y coordinar pago o entrega.
                  </FieldHelp>
                )}
              </div>

              <div>
                <FieldLabel htmlFor="notaCliente">Dirección o nota (opcional)</FieldLabel>
                <Textarea
                  id="notaCliente"
                  name="notaCliente"
                  rows={2}
                  maxLength={300}
                  value={notaCliente}
                  onChange={(e) => {
                    setNotaCliente(e.target.value);
                    if (erroresCampo.notaCliente) {
                      setErroresCampo((prev) => ({ ...prev, notaCliente: undefined }));
                    }
                  }}
                  placeholder="Ej. Av. Larco 123 · Sin ají · Pago con Yape"
                  error={Boolean(erroresCampo.notaCliente)}
                  aria-describedby={erroresCampo.notaCliente ? 'err-notaCliente' : undefined}
                  className="mt-1.5"
                />
                <FieldError id="err-notaCliente">{erroresCampo.notaCliente}</FieldError>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* Pantalla de confirmación resiliente */}
      <Modal
        open={Boolean(pedidoConfirmado)}
        onClose={() => {
          cancelarRedireccionAuto();
          setPedidoConfirmado(null);
        }}
        variant="dialog"
        maxWidthClass="max-w-md"
        hideHeader
        ariaLabel="Resumen de pedido listo para enviar por WhatsApp"
      >
        {pedidoConfirmado && (
          <div className="text-center">
            <div
              aria-hidden="true"
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-whatsapp-soft text-whatsapp-hover"
            >
              <IconCheck className="h-6 w-6" />
            </div>

            <h2 className="font-display mt-3 text-xl font-bold text-ink">
              Pedido guardado: falta enviarlo por WhatsApp
            </h2>

            <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-[10px] border border-border-subtle bg-canvas px-3.5 py-2 text-sm">
              <span className="text-ink-secondary">Código:</span>
              <span className="font-mono font-bold text-ink">{pedidoConfirmado.codigo}</span>
              <span className="text-border-control" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums font-bold text-ink">
                {negocio.simboloMoneda} {pedidoConfirmado.total}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
              {redirigiendoAuto ? (
                <>
                  Abriendo WhatsApp para enviarlo a <strong>{negocio.nombre}</strong> en un
                  instante... También puedes tocar el botón de abajo ahora mismo.
                </>
              ) : (
                <>
                  Pulsa <strong>&ldquo;Abrir WhatsApp ahora&rdquo;</strong> para enviar tu pedido a{' '}
                  <strong>{negocio.nombre}</strong> y coordinar el pago o la entrega.
                </>
              )}
            </p>

            <div className="mt-5 space-y-2.5">
              <ButtonLink
                href={pedidoConfirmado.whatsappUrl}
                external
                onClick={cancelarRedireccionAuto}
                variant="whatsapp"
                size="lg"
                fullWidth
              >
                <IconWhatsApp className="h-5 w-5" />
                <span>Abrir WhatsApp ahora</span>
              </ButtonLink>

              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={copiarResumen}
              >
                <IconCopy className="h-4 w-4" />
                <span>
                  {estadoCopia === 'ok'
                    ? '¡Resumen copiado!'
                    : estadoCopia === 'error'
                      ? 'No se pudo copiar automáticamente'
                      : 'Copiar resumen del pedido'}
                </span>
              </Button>

              <p className="sr-only" aria-live="polite">
                {estadoCopia === 'ok'
                  ? 'Resumen del pedido copiado al portapapeles.'
                  : estadoCopia === 'error'
                    ? 'Tu navegador bloqueó el copiado automático.'
                    : ''}
              </p>

              <Button
                variant="ghost"
                size="md"
                fullWidth
                onClick={() => {
                  cancelarRedireccionAuto();
                  setPedidoConfirmado(null);
                }}
              >
                Seguir viendo el catálogo
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
