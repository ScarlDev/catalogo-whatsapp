'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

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

  async function eliminarProducto(producto) {
    if (!window.confirm(`¿Eliminar "${producto.nombre}" de tu catálogo?`)) return;
    setErrorAccion('');
    setEliminandoId(producto.id);
    try {
      const res = await fetch(`/api/privado/productos/${producto.id}`, { method: 'DELETE' });
      if (res.ok) {
        setProductos((prev) => prev.filter((p) => p.id !== producto.id));
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorAccion(data.error || 'No se pudo eliminar el producto.');
      }
    } catch {
      setErrorAccion('Error de conexión al eliminar el producto.');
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

  async function eliminarCategoria(cat) {
    if (
      !window.confirm(
        `¿Eliminar la categoría "${cat.nombre}"? Sus productos NO se borrarán, quedarán en "General".`
      )
    ) {
      return;
    }
    setErrorCat('');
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
    }
  }

  const limiteAlcanzado = productos.length >= limiteProductos;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Productos</h1>
          <p className="text-xs text-slate-500">
            {productos.filter((p) => p.activo).length} visibles ·{' '}
            <strong className={limiteAlcanzado ? 'text-amber-700' : 'text-slate-700'}>
              {productos.length} / {limiteProductos}
            </strong>{' '}
            en tu plan
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMostrarCategorias((v) => !v)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Categorías ({categorias.length})
          </button>
          <Link
            href="/panel/productos/nuevo"
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm ${
              !catalogoVigente || limiteAlcanzado
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            + Nuevo producto
          </Link>
        </div>
      </div>

      {errorAccion && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorAccion}
        </div>
      )}

      {/* Gestor rápido de categorías desplegable */}
      {mostrarCategorias && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Administrar categorías</h2>
            <button
              type="button"
              onClick={() => setMostrarCategorias(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Cerrar
            </button>
          </div>

          <form onSubmit={crearCategoria} className="mt-3 flex gap-2">
            <input
              type="text"
              value={nuevaCat}
              onChange={(e) => setNuevaCat(e.target.value)}
              placeholder="Ej. Bebidas, Promociones, Pollos..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={guardandoCat}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              Crear
            </button>
          </form>
          {errorCat && <p className="mt-1.5 text-xs text-red-600">{errorCat}</p>}

          {categorias.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              Aún no creas categorías. Son opcionales y ayudan a ordenar tu catálogo.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {categorias.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between gap-2 py-2.5">
                  {editandoCatId === cat.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editandoCatNombre}
                        onChange={(e) => setEditandoCatNombre(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => guardarNombreCategoria(cat.id)}
                        disabled={guardandoCat}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditandoCatId(null)}
                        className="text-xs text-slate-500"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-medium text-slate-800">{cat.nombre}</span>
                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setEditandoCatId(cat.id);
                            setEditandoCatNombre(cat.nombre);
                          }}
                          className="font-medium text-emerald-700 hover:underline"
                        >
                          Renombrar
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarCategoria(cat)}
                          className="font-medium text-red-600 hover:underline"
                        >
                          Eliminar
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Buscador y pills de categoría */}
      <div className="space-y-2.5">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar producto por nombre..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
        />

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoriaFiltro('todas')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              categoriaFiltro === 'todas'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 ring-1 ring-slate-200'
            }`}
          >
            Todos ({productos.length})
          </button>
          {categorias.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoriaFiltro(c.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                categoriaFiltro === c.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200'
              }`}
            >
              {c.nombre}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCategoriaFiltro('sin-categoria')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              categoriaFiltro === 'sin-categoria'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 ring-1 ring-slate-200'
            }`}
          >
            General
          </button>
        </div>
      </div>

      {/* Lista de productos */}
      {productosFiltrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-base font-semibold text-slate-800">
            {productos.length === 0
              ? 'Todavía no tienes productos en tu catálogo'
              : 'No encontramos productos con ese filtro'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {productos.length === 0
              ? 'Sube tu primer producto con foto y precio en menos de 1 minuto.'
              : 'Prueba buscando con otro término o cambiando de categoría.'}
          </p>
          {productos.length === 0 && (
            <Link
              href="/panel/productos/nuevo"
              className="mt-4 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              + Subir mi primer producto
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {productosFiltrados.map((producto) => (
            <article
              key={producto.id}
              className={`rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200 transition ${
                producto.activo ? '' : 'opacity-70'
              }`}
            >
              <div className="flex items-start gap-3">
                {producto.fotoUrl ? (
                  <img
                    src={producto.fotoUrl}
                    alt={producto.nombre}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-medium text-slate-400">
                    Sin foto
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                      {producto.nombre}
                    </h3>
                    <span className="shrink-0 text-sm font-bold text-emerald-700 sm:text-base">
                      {simboloMoneda} {producto.precio}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                      {producto.categoria?.nombre || 'General'}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium ${
                        producto.activo
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {producto.activo ? 'Visible' : 'Oculto / Agotado'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => toggleActivo(producto)}
                  disabled={togglingId === producto.id}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                      producto.activo ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                        producto.activo ? 'translate-x-4' : 'translate-x-1'
                      }`}
                    />
                  </span>
                  {producto.activo ? 'Disponible' : 'Oculto'}
                </button>

                <div className="flex items-center gap-3 text-xs font-semibold">
                  <Link
                    href={`/panel/productos/${producto.id}/editar`}
                    className="text-emerald-700 hover:underline"
                  >
                    Editar
                  </Link>
                  <button
                    type="button"
                    onClick={() => eliminarProducto(producto)}
                    disabled={eliminandoId === producto.id}
                    className="text-red-600 hover:underline disabled:opacity-50"
                  >
                    {eliminandoId === producto.id ? '...' : 'Eliminar'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
