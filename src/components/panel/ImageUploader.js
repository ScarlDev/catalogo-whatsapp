'use client';

import { useRef, useState } from 'react';
import { comprimirImagenCliente } from '@/lib/image-compress';

export default function ImageUploader({
  valueUrl,
  onChange,
  tipo = 'productos',
  label = 'Foto del producto',
  compact = false,
}) {
  const inputRef = useRef(null);
  const tempPublicIdRef = useRef(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');

  async function limpiarTemporalSiExiste() {
    const publicId = tempPublicIdRef.current;
    if (!publicId) return;
    tempPublicIdRef.current = null;
    try {
      await fetch('/api/privado/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicId }),
      });
    } catch {
      // Limpieza best-effort
    }
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setSubiendo(true);

    try {
      const optimizada = await comprimirImagenCliente(file);
      const formData = new FormData();
      formData.append('file', optimizada);
      formData.append('tipo', tipo);

      const res = await fetch('/api/privado/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo subir la imagen.');
        return;
      }

      // Si el usuario subió otra imagen temporal antes de guardar, limpia la anterior
      await limpiarTemporalSiExiste();
      tempPublicIdRef.current = data.publicId || null;
      onChange({ url: data.url, publicId: data.publicId || null });
    } catch {
      setError('Error de conexión subiendo la imagen.');
    } finally {
      setSubiendo(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function handleQuitar() {
    await limpiarTemporalSiExiste();
    onChange({ url: null, publicId: null });
  }

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700">{label}</label>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {valueUrl ? (
        <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <img
            src={valueUrl}
            alt="Vista previa"
            className={`${compact ? 'h-16 w-16' : 'h-20 w-20'} rounded-lg object-cover ring-1 ring-slate-200`}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={subiendo}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {subiendo ? 'Subiendo...' : 'Cambiar foto'}
            </button>
            <button
              type="button"
              onClick={handleQuitar}
              disabled={subiendo}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              Quitar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={subiendo}
          className="mt-1.5 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40 disabled:opacity-60"
        >
          <span className="text-sm font-semibold text-slate-700">
            {subiendo ? 'Optimizando y subiendo foto...' : 'Toca para tomar o elegir una foto'}
          </span>
          <span className="mt-1 text-xs text-slate-500">JPG, PNG o WebP · Máx. 5 MB</span>
        </button>
      )}

      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
