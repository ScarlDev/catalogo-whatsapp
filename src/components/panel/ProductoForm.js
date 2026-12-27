'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ImageUploader from '@/components/panel/ImageUploader';

export default function ProductoForm({
  modo = 'crear',
  productoInicial = null,
  categoriasIniciales = [],
  simboloMoneda = 'S/',
}) {
  const router = useRouter();
  const nombreInputRef = useRef(null);

  const [categorias, setCategorias] = useState(categoriasIniciales);
  const [nombre, setNombre] = useState(productoInicial?.nombre || '');
  const [precio, setPrecio] = useState(productoInicial?.precio || '');
  const [fotoUrl, setFotoUrl] = useState(productoInicial?.fotoUrl || null);
  const [fotoPublicId, setFotoPublicId] = useState(productoInicial?.fotoPublicId || null);
  const [categoriaId, setCategoriaId] = useState(productoInicial?.categoriaId || '');
  const [descripcion, setDescripcion] = useState(productoInicial?.descripcion || '');
  const [activo, setActivo] = useState(productoInicial?.activo ?? true);

  // Creación rápida de categoría sin salir del formulario
  const [mostrandoNuevaCat, setMostrandoNuevaCat] = useState(false);
  const [nuevaCatNombre, setNuevaCatNombre] = useState('');
  const [creandoCat, setCreandoCat] = useState(false);
  const [errorNuevaCat, setErrorNuevaCat] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [erroresCampo, setErroresCampo] = useState({});
  const [exitoToast, setExitoToast] = useState('');

  async function crearCategoriaRapida() {
    const limpio = nuevaCatNombre.trim();
    if (!limpio) {
      setErrorNuevaCat('Ingresa un nombre para la categoría.');
      return;
    }
    setErrorNuevaCat('');
    setCreandoCat(true);
    try {
      const res = await fetch('/api/privado/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: limpio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorNuevaCat(data.error || 'No se pudo crear la categoría.');
        return;
      }
      if (data.categoria) {
        setCategorias((prev) => [...prev, data.categoria]);
        setCategoriaId(data.categoria.id);
        setNuevaCatNombre('');
        setErrorNuevaCat('');
        setMostrandoNuevaCat(false);
      }
    } catch {
      setErrorNuevaCat('Error de conexión al crear la categoría.');
    } finally {
      setCreandoCat(false);
    }
  }

  async function guardar({ agregarOtro = false } = {}) {
    setError('');
    setErroresCampo({});
    setExitoToast('');
    setGuardando(true);

    try {
      const endpoint =
        modo === 'editar'
          ? `/api/privado/productos/${productoInicial.id}`
          : '/api/privado/productos';
      const method = modo === 'editar' ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          precio,
          fotoUrl,
          fotoPublicId,
          categoriaId: categoriaId || null,
          descripcion: descripcion || null,
          activo,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo guardar el producto.');
        if (data.errores) setErroresCampo(data.errores);
        return;
      }

      if (modo === 'crear' && agregarOtro) {
        setNombre('');
        setPrecio('');
        setFotoUrl(null);
        setFotoPublicId(null);
        setDescripcion('');
        setActivo(true);
        setExitoToast(`"${data.producto.nombre}" guardado. Agrega el siguiente.`);
        router.refresh();
        setTimeout(() => nombreInputRef.current?.focus(), 50);
      } else {
        router.push('/panel/productos');
        router.refresh();
      }
    } catch {
      setError('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setGuardando(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    guardar({ agregarOtro: modo === 'crear' });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {exitoToast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {exitoToast}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 3 campos esenciales arriba para subir 10 productos en minutos */}
      <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <ImageUploader
          valueUrl={fotoUrl}
          onChange={({ url, publicId }) => {
            setFotoUrl(url);
            setFotoPublicId(publicId);
          }}
          tipo="productos"
          label="Foto del producto (recomendado)"
        />

        <div>
          <label htmlFor="nombre" className="block text-sm font-medium text-slate-700">
            Nombre del producto *
          </label>
          <input
            ref={nombreInputRef}
            id="nombre"
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. 1/4 Pollo a la Brasa"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
          />
          {erroresCampo.nombre && (
            <p className="mt-1 text-xs text-red-600">{erroresCampo.nombre}</p>
          )}
        </div>

        <div>
          <label htmlFor="precio" className="block text-sm font-medium text-slate-700">
            Precio *
          </label>
          <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-slate-50 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-200">
            <span className="select-none px-3 text-base font-semibold text-slate-600">
              {simboloMoneda}
            </span>
            <input
              id="precio"
              type="text"
              inputMode="decimal"
              required
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              placeholder="18.50"
              className="w-full rounded-r-xl bg-white px-3 py-2.5 text-base text-slate-900 outline-none"
            />
          </div>
          {erroresCampo.precio && (
            <p className="mt-1 text-xs text-red-600">{erroresCampo.precio}</p>
          )}
        </div>
      </div>

      {/* Campos opcionales */}
      <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Opcional (puedes llenarlo luego)
        </p>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="categoriaId" className="block text-sm font-medium text-slate-700">
              Categoría
            </label>
            <button
              type="button"
              onClick={() => {
                setMostrandoNuevaCat((v) => !v);
                setErrorNuevaCat('');
              }}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              {mostrandoNuevaCat ? 'Cancelar' : '+ Crear categoría'}
            </button>
          </div>

          {mostrandoNuevaCat && (
            <div className="mt-2 space-y-1.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={nuevaCatNombre}
                  onChange={(e) => {
                    setNuevaCatNombre(e.target.value);
                    if (errorNuevaCat) setErrorNuevaCat('');
                  }}
                  placeholder="Ej. Bebidas"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={crearCategoriaRapida}
                  disabled={creandoCat}
                  className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {creandoCat ? '...' : 'Agregar'}
                </button>
              </div>
              {errorNuevaCat && <p className="text-xs text-red-600">{errorNuevaCat}</p>}
            </div>
          )}

          <select
            id="categoriaId"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          >
            <option value="">Sin categoría (General)</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="descripcion" className="block text-sm font-medium text-slate-700">
            Descripción corta
          </label>
          <textarea
            id="descripcion"
            rows={2}
            maxLength={400}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Ej. Incluye papas fritas, ensalada y cremas."
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
          <div>
            <span className="block text-sm font-medium text-slate-900">
              Visible en el catálogo
            </span>
            <span className="block text-xs text-slate-500">
              Desactívalo si el producto está agotado hoy.
            </span>
          </div>
          <input
            type="checkbox"
            checked={activo}
            onChange={(e) => setActivo(e.target.checked)}
            className="h-5 w-5 accent-emerald-600"
          />
        </label>
      </div>

      {/* Acciones */}
      <div className="flex flex-col gap-2 sm:flex-row">
        {modo === 'crear' ? (
          <>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 rounded-xl bg-emerald-600 px-5 py-3 text-base font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {guardando ? 'Guardando...' : 'Guardar y agregar otro'}
            </button>
            <button
              type="button"
              onClick={() => guardar({ agregarOtro: false })}
              disabled={guardando}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Guardar y volver
            </button>
          </>
        ) : (
          <>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 rounded-xl bg-emerald-600 px-5 py-3 text-base font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {guardando ? 'Guardando cambios...' : 'Guardar cambios'}
            </button>
            <Link
              href="/panel/productos"
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-center text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </Link>
          </>
        )}
      </div>
    </form>
  );
}
