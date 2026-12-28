'use client';

import { useRef, useState } from 'react';
import { comprimirImagenCliente } from '@/lib/image-compress';
import { Button } from '@/components/ui/Button';
import { FieldError } from '@/components/ui/FormField';
import { IconTrash, IconUpload } from '@/components/ui/Icons';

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
      <span className="block text-sm font-semibold text-ink">{label}</span>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {valueUrl ? (
        <div className="mt-2 flex flex-wrap items-center gap-3.5">
          <img
            src={valueUrl}
            alt="Vista previa"
            width={compact ? 64 : 84}
            height={compact ? 64 : 84}
            className={`${
              compact ? 'h-16 w-16' : 'h-20 w-20'
            } rounded-[10px] border border-border-subtle bg-surface-subtle object-cover`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={subiendo}
            >
              <IconUpload className="h-4 w-4" />
              <span>{subiendo ? 'Subiendo...' : 'Cambiar foto'}</span>
            </Button>
            <Button
              type="button"
              variant="danger-outline"
              size="sm"
              onClick={handleQuitar}
              disabled={subiendo}
            >
              <IconTrash className="h-4 w-4" />
              <span>Quitar</span>
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={subiendo}
          className="mt-2 flex min-h-[116px] w-full flex-col items-center justify-center rounded-[12px] border border-dashed border-border-control bg-canvas px-4 py-5 text-center transition-colors hover:border-brand hover:bg-brand-soft/40 disabled:opacity-50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-surface text-brand shadow-xs ring-1 ring-border-subtle">
            <IconUpload className="h-5 w-5" />
          </span>
          <span className="mt-2.5 text-sm font-semibold text-ink">
            {subiendo ? 'Optimizando y subiendo foto...' : 'Toca para tomar o elegir una foto'}
          </span>
          <span className="mt-0.5 text-xs text-ink-muted">JPG, PNG o WebP · Máx. 5 MB</span>
        </button>
      )}

      <FieldError>{error}</FieldError>
    </div>
  );
}
