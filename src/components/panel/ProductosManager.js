'use client';

import { useMemo, useState } from 'react';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import { FieldError, Input } from '@/components/ui/FormField';
import Switch from '@/components/ui/Switch';
import {
  IconClose,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@/components/ui/Icons';

export default function ProductosManager({
  productosIniciales,
  categoriasIniciales,
  simboloMoneda = 'S/',
  limiteProductos = 50,
  catalogoVigente = true,
}) {
  const [productos, setProductos] = useState(productosIniciales);
  const [categorias, setCategorias] = useState(categoriasIniciales);

  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [togglingId, setTogglingId] = useState(null);
  const [eliminandoId, setEliminandoId] = useState(null);
  const [errorAccion, setErrorAccion] = useState('');

  // Diálogo de confirmación accesible (reemplaza window.confirm)
  const [confirmacion, setConfirmacion] = useState(null);

  // Gestor rápido de categorías
  const [mostrarCategorias, setMostrarCategorias] = useState(false);
  const [nuevaCat, setNuevaCat] = useState('');
  const [editandoCatId, setEditandoCatId] = useState(null);
  const [editandoCatNombre, setEditandoCatNombre] = useState('');
  const [guardandoCat, setGuardandoCat] = useState(false);
  const [errorCat, setErrorCat] = useState('');

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (categoriaFiltro === 'sin-categoria' && p.categoriaId !== null) return false;
      if (
        categoriaFiltro !== 'todas' &&
        categoriaFiltro !== 'sin-categoria' &&
        p.categoriaId !== categoriaFiltro
      ) {
        return false;
      }
      if (q) {
        const enNombre = p.nombre.toLowerCase().includes(q);
        const enDesc = (p.descripcion || '').toLowerCase().includes(q);
        return enNombre || enDesc;
      }
      return true;
    });
  }, [productos, categoriaFiltro, busqueda]);

  async function toggleActivo(producto) {
    const nuevoEstado = !producto.activo;
    setErrorAccion('');
    setTogglingId(producto.id);
    setProductos((prev) =>
      prev.map((p) => (p.id === producto.id ? { ...p, activo: nuevoEstado } : p))
    );

    try {
      const res = await fetch(`/api/privado/productos/${producto.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activo: nuevoEstado }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorAccion(data.error || 'No se pudo actualizar la disponibilidad del producto.');
        setProductos((prev) =>
          prev.map((p) => (p.id === producto.id ? { ...p, activo: producto.activo } : p))
        );
      }
    } catch {
      setErrorAccion('Error de conexión al actualizar el producto.');
      setProductos((prev) =>
        prev.map((p) => (p.id === producto.id ? { ...p, activo: producto.activo } : p))
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function confirmarEliminacionProducto(producto) {
    setErrorAccion('');
    setEliminandoId(producto.id);
    try {
      const res = await fetch(`/api/privado/productos/${producto.id}`, { method: 'DELETE' });
      if (res.ok) {
        setProductos((prev) => prev.filter((p) => p.id !== producto.id));
        setConfirmacion(null);
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorAccion(data.error || 'No se pudo eliminar el producto.');
        setConfirmacion(null);
      }
    } catch {
      setErrorAccion('Error de conexión al eliminar el producto.');
      setConfirmacion(null);
    } finally {
      setEliminandoId(null);
    }
  }

  async function crearCategoria(e) {
    e.preventDefault();
    const limpio = nuevaCat.trim();
    if (!limpio) return;
    setErrorCat('');
    setGuardandoCat(true);
    try {
      const res = await fetch('/api/privado/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: limpio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorCat(data.error || 'No se pudo crear la categoría.');
        return;
      }
      setCategorias((prev) => [...prev, data.categoria]);
      setNuevaCat('');
    } catch {
      setErrorCat('Error de conexión al crear la categoría.');
    } finally {
      setGuardandoCat(false);
    }
  }

  async function guardarNombreCategoria(catId) {
    const limpio = editandoCatNombre.trim();
    if (!limpio) return;
    setErrorCat('');
    setGuardandoCat(true);
    try {
      const res = await fetch(`/api/privado/categorias/${catId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: limpio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorCat(data.error || 'No se pudo renombrar la categoría.');
        return;
      }
      if (data.categoria) {
        setCategorias((prev) => prev.map((c) => (c.id === catId ? data.categoria : c)));
        setProductos((prev) =>
          prev.map((p) =>
            p.categoriaId === catId ? { ...p, categoria: { id: catId, nombre: limpio } } : p
          )
        );
        setEditandoCatId(null);
      }
    } catch {
      setErrorCat('Error de conexión al renombrar la categoría.');
    } finally {
      setGuardandoCat(false);
    }
  }

  async function confirmarEliminacionCategoria(cat) {
    setErrorCat('');
    setGuardandoCat(true);
    try {
      const res = await fetch(`/api/privado/categorias/${cat.id}`, { method: 'DELETE' });
      if (res.ok) {
        setCategorias((prev) => prev.filter((c) => c.id !== cat.id));
        setProductos((prev) =>
          prev.map((p) =>
            p.categoriaId === cat.id ? { ...p, categoriaId: null, categoria: null } : p
          )
        );
        if (categoriaFiltro === cat.id) setCategoriaFiltro('todas');
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorCat(data.error || 'No se pudo eliminar la categoría.');
      }
    } catch {
      setErrorCat('Error de conexión al eliminar la categoría.');
    } finally {
      setGuardandoCat(false);
      setConfirmacion(null);
    }
  }

  const limiteAlcanzado = productos.length >= limiteProductos;
  const productosVisiblesCount = productos.filter((p) => p.activo).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">Productos</h1>
          <p className="tabular-nums mt-0.5 text-sm text-ink-secondary">
            {productosVisiblesCount} disponibles ·{' '}
            <strong className={limiteAlcanzado ? 'text-warning-ink' : 'text-ink'}>
              {productos.length} / {limiteProductos}
            </strong>{' '}
            en tu plan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            className="px-3 sm:px-4"
            onClick={() => setMostrarCategorias((v) => !v)}
            aria-expanded={mostrarCategorias}
          >
            <span className="tabular-nums">Categorías ({categorias.length})</span>
          </Button>
          <ButtonLink
            href="/panel/productos/importar"
            variant="secondary"
            size="md"
            className="px-3 sm:px-4"
          >
            <span>Importar carta</span>
          </ButtonLink>
          <ButtonLink
            href="/panel/productos/nuevo"
            variant={!catalogoVigente || limiteAlcanzado ? 'warning' : 'primary'}
            size="md"
            className="flex-1 px-3 sm:flex-initial sm:px-4"
          >
            <IconPlus className="h-4 w-4 shrink-0" />
            <span>Nuevo producto</span>
          </ButtonLink>
        </div>
      </div>

      {errorAccion && <Alert tone="danger">{errorAccion}</Alert>}

      {/* Gestor rápido de categorías desplegable */}
      {mostrarCategorias && (
        <section className="surface-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink">Administrar categorías</h2>
            <button
              type="button"
              onClick={() => setMostrarCategorias(false)}
              aria-label="Cerrar panel de categorías"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={crearCategoria} className="mt-3 flex gap-2">
            <Input
              type="text"
              value={nuevaCat}
              onChange={(e) => setNuevaCat(e.target.value)}
              placeholder="Ej. Bebidas, Promociones, Pollos..."
              aria-label="Nombre de nueva categoría"
              className="flex-1"
            />
            <Button type="submit" variant="ink" size="md" disabled={guardandoCat}>
              Crear
            </Button>
          </form>
          <FieldError>{errorCat}</FieldError>

          {categorias.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              Aún no creas categorías. Son opcionales y ayudan a ordenar tu catálogo.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border-subtle">
              {categorias.map((cat) => (
                <li key={cat.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  {editandoCatId === cat.id ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <Input
                        type="text"
                        value={editandoCatNombre}
                        onChange={(e) => setEditandoCatNombre(e.target.value)}
                        aria-label="Nuevo nombre de categoría"
                        className="min-w-[160px] flex-1"
                      />
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => guardarNombreCategoria(cat.id)}
                        disabled={guardandoCat}
                      >
                        Guardar
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditandoCatId(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-semibold text-ink">{cat.nombre}</span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditandoCatId(cat.id);
                            setEditandoCatNombre(cat.nombre);
                          }}
                        >
                          Renombrar
                        </Button>
                        <Button
                          type="button"
                          variant="danger-outline"
                          size="sm"
                          onClick={() =>
                            setConfirmacion({
                              tipo: 'categoria',
                              item: cat,
                            })
                          }
                        >
                          Eliminar
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Buscador y filtros de categoría */}
      <div className="space-y-2.5">
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-muted">
            <IconSearch className="h-4 w-4" />
          </span>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar producto..."
            aria-label="Buscar producto por nombre"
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

        <div className="relative">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 pr-8 sm:pr-0">
            <button
              type="button"
              onClick={() => setCategoriaFiltro('todas')}
              className={`tabular-nums min-h-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                categoriaFiltro === 'todas'
                  ? 'bg-ink text-white'
                  : 'border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              Todos ({productos.length})
            </button>
            {categorias.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoriaFiltro(c.id)}
                className={`min-h-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  categoriaFiltro === c.id
                    ? 'bg-ink text-white'
                    : 'border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                }`}
              >
                {c.nombre}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCategoriaFiltro('sin-categoria')}
              className={`min-h-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                categoriaFiltro === 'sin-categoria'
                  ? 'bg-ink text-white'
                  : 'border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              General
            </button>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-canvas to-transparent sm:hidden"
          />
        </div>
      </div>

      {/* Lista de productos */}
      {productosFiltrados.length === 0 ? (
        <EmptyState
          title={
            productos.length === 0
              ? 'Todavía no tienes productos en tu catálogo'
              : 'No encontramos productos con ese filtro'
          }
          description={
            productos.length === 0
              ? 'Sube tu primer producto con foto y precio en menos de 1 minuto.'
              : 'Prueba buscando con otro término o cambiando de categoría.'
          }
          action={
            productos.length === 0 ? (
              <ButtonLink href="/panel/productos/nuevo" variant="primary" size="md">
                <IconPlus className="h-4 w-4" />
                <span>Subir mi primer producto</span>
              </ButtonLink>
            ) : (
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setBusqueda('');
                  setCategoriaFiltro('todas');
                }}
              >
                Limpiar filtros
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {productosFiltrados.map((producto) => (
            <article
              key={producto.id}
              className={`surface-card p-3.5 transition-opacity sm:p-4 ${
                producto.activo ? '' : 'bg-surface-subtle/60 opacity-80'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {producto.fotoUrl ? (
                  <img
                    src={producto.fotoUrl}
                    alt={producto.nombre}
                    width={72}
                    height={72}
                    loading="lazy"
                    className="h-[72px] w-[72px] shrink-0 rounded-[10px] border border-border-subtle bg-surface-subtle object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[10px] border border-border-subtle bg-surface-subtle text-xs font-semibold text-ink-muted"
                  >
                    Sin foto
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2.5">
                    <h2 className="line-clamp-2 text-[15px] font-bold leading-snug text-ink sm:text-base">
                      {producto.nombre}
                    </h2>
                    <span className="tabular-nums shrink-0 text-[15px] font-bold text-ink sm:text-base">
                      {simboloMoneda} {producto.precio}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Badge tone="neutral">{producto.categoria?.nombre || 'General'}</Badge>
                    {!producto.activo && <Badge tone="warning">Agotado / Oculto</Badge>}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
                <Switch
                  checked={producto.activo}
                  disabled={togglingId === producto.id}
                  onChange={() => toggleActivo(producto)}
                  label={producto.activo ? 'Disponible' : 'Agotado'}
                  className="shrink-0"
                />

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <ButtonLink
                    href={`/panel/productos/${producto.id}/editar`}
                    variant="secondary"
                    size="sm"
                    className="px-2.5 sm:px-3.5"
                  >
                    <IconEdit className="hidden h-3.5 w-3.5 sm:inline-block" />
                    <span>Editar</span>
                  </ButtonLink>
                  <Button
                    type="button"
                    variant="danger-outline"
                    size="sm"
                    className="px-2.5 sm:px-3.5"
                    onClick={() =>
                      setConfirmacion({
                        tipo: 'producto',
                        item: producto,
                      })
                    }
                    disabled={eliminandoId === producto.id}
                  >
                    <IconTrash className="hidden h-3.5 w-3.5 sm:inline-block" />
                    <span>{eliminandoId === producto.id ? '...' : 'Eliminar'}</span>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmacion)}
        title={
          confirmacion?.tipo === 'categoria'
            ? `¿Eliminar la categoría "${confirmacion?.item?.nombre}"?`
            : `¿Eliminar "${confirmacion?.item?.nombre}"?`
        }
        description={
          confirmacion?.tipo === 'categoria'
            ? 'Los productos de esta categoría no se borrarán; pasarán automáticamente a "General".'
            : 'Este producto dejará de aparecer en tu catálogo público. El historial de pedidos anteriores se conservará intacto.'
        }
        confirmLabel="Sí, eliminar"
        tone="danger"
        loading={Boolean(eliminandoId) || guardandoCat}
        onCancel={() => setConfirmacion(null)}
        onConfirm={() => {
          if (!confirmacion) return;
          if (confirmacion.tipo === 'categoria') {
            confirmarEliminacionCategoria(confirmacion.item);
          } else {
            confirmarEliminacionProducto(confirmacion.item);
          }
        }}
      />
    </div>
  );
}
