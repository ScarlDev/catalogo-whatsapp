'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { comprimirImagenCliente } from '@/lib/image-compress';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { FieldLabel, Input, Textarea } from '@/components/ui/FormField';
import { IconPlus, IconTrash, IconUpload } from '@/components/ui/Icons';

export default function ImportarCartaClient({
  simboloMoneda = 'S/',
  espacioDisponible = 50,
  iaConfigurada = false,
}) {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [archivo, setArchivo] = useState(null);
  const [texto, setTexto] = useState('');
  const [analizando, setAnalizando] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [error, setError] = useState('');
  const [proveedorUsado, setProveedorUsado] = useState('');
  const [borrador, setBorrador] = useState([]);

  async function analizarCarta(e) {
    e.preventDefault();
    setError('');

    if (!archivo && !texto.trim()) {
      setError('Sube una foto de tu carta o pega tu lista de precios en texto.');
      return;
    }

    setAnalizando(true);
    try {
      const formData = new FormData();
      if (archivo) {
        const optimizada = await comprimirImagenCliente(archivo, { maxAncho: 1600, calidad: 0.85 });
        formData.append('file', optimizada);
      }
      if (texto.trim()) {
        formData.append('texto', texto.trim());
      }

      const res = await fetch('/api/privado/productos/importar-ia', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo analizar tu carta.');
        return;
      }

      setProveedorUsado(data.proveedor || '');
      setBorrador(data.productos || []);
    } catch {
      setError('Error de conexión al analizar la carta. Inténtalo nuevamente.');
    } finally {
      setAnalizando(false);
    }
  }

  function actualizarFila(idx, patch) {
    setBorrador((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function eliminarFila(idx) {
    setBorrador((prev) => prev.filter((_, i) => i !== idx));
  }

  function agregarFilaVacia() {
    setBorrador((prev) => [
      ...prev,
      { nombre: '', precio: '', categoria: '', descripcion: '' },
    ]);
  }

  async function publicarLote() {
    setError('');
    if (borrador.length === 0) return;

    if (borrador.length > espacioDisponible) {
      setError(
        `Tu plan tiene espacio para ${espacioDisponible} productos más. Quita ${
          borrador.length - espacioDisponible
        } filas antes de publicar.`
      );
      return;
    }

    setPublicando(true);
    try {
      const res = await fetch('/api/privado/productos/importar-lote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productos: borrador }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudieron publicar los productos.');
        return;
      }

      router.push('/panel/productos');
      router.refresh();
    } catch {
      setError('Error de conexión al publicar los productos.');
    } finally {
      setPublicando(false);
    }
  }

  return (
    <div className="space-y-5">
      {error && <Alert tone="danger">{error}</Alert>}

      {borrador.length === 0 ? (
        <form onSubmit={analizarCarta} className="surface-card space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                1. Sube tu carta o pega tu lista de precios
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Detectamos nombres, precios y categorías automáticamente para que solo revises y
                publiques.
              </p>
            </div>
            <Badge tone={iaConfigurada ? 'brand' : 'neutral'}>
              {iaConfigurada ? 'IA activa (foto y texto)' : 'Modo texto rápido'}
            </Badge>
          </div>

          <div>
            <FieldLabel>Foto de tu carta impresa o pizarra {iaConfigurada ? '' : '(requiere IA)'}</FieldLabel>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setArchivo(e.target.files?.[0] || null)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!iaConfigurada || analizando}
              className="mt-1.5 flex min-h-[104px] w-full flex-col items-center justify-center rounded-[12px] border border-dashed border-border-control bg-canvas px-4 py-4 text-center transition-colors hover:border-brand hover:bg-brand-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <IconUpload className="h-5 w-5 text-brand" />
              <span className="mt-2 text-sm font-semibold text-ink">
                {archivo
                  ? `Foto seleccionada: ${archivo.name}`
                  : iaConfigurada
                    ? 'Toca para subir foto de tu carta (JPG, PNG o WebP)'
                    : 'Lectura de fotos disponible al configurar GEMINI_API_KEY'}
              </span>
              {archivo && (
                <span className="mt-0.5 text-xs text-ink-muted">Toca de nuevo para cambiarla</span>
              )}
            </button>
          </div>

          <div>
            <FieldLabel htmlFor="texto-carta">
              O pega tu lista de precios (como la envías hoy por WhatsApp)
            </FieldLabel>
            <Textarea
              id="texto-carta"
              rows={7}
              maxLength={8000}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder={`POLLOS A LA BRASA\n1 Pollo Familiar - 64.90\n1/2 Pollo a la Brasa - 35.00\n1/4 Pollo (Pecho o Pierna) - 18.50\n\nBEBIDAS\nInca Kola 1.5L - 9.50\nJarra de Chicha 1L - 12.00`}
              className="mt-1.5 font-mono text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button type="submit" variant="primary" size="lg" disabled={analizando} className="flex-1">
              {analizando ? 'Analizando carta...' : 'Analizar carta'}
            </Button>
            <ButtonLink href="/panel/productos" variant="secondary" size="lg">
              Cancelar
            </ButtonLink>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="surface-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  2. Revisa y ajusta antes de publicar ({borrador.length} productos)
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Las categorías nuevas se crearán automáticamente. Puedes agregar fotos a cada plato
                  después.
                  {proveedorUsado === 'gemini' ? ' · Detectado con IA.' : ''}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setBorrador([]);
                  setError('');
                }}
              >
                Volver a analizar
              </Button>
            </div>

            <div className="space-y-3">
              {borrador.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2.5 rounded-[12px] border border-border-subtle bg-canvas p-3.5 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <Input
                      type="text"
                      value={item.nombre}
                      onChange={(e) => actualizarFila(idx, { nombre: e.target.value })}
                      placeholder="Nombre del plato"
                      aria-label="Nombre del plato"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <div className="flex items-center rounded-[10px] border border-border-control bg-surface-subtle">
                      <span className="px-2 text-xs font-bold text-ink-muted">{simboloMoneda}</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.precio}
                        onChange={(e) => actualizarFila(idx, { precio: e.target.value })}
                        placeholder="0.00"
                        aria-label="Precio"
                        className="tabular-nums min-h-11 w-full rounded-r-[10px] bg-surface px-2 text-sm font-semibold text-ink focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      type="text"
                      value={item.categoria}
                      onChange={(e) => actualizarFila(idx, { categoria: e.target.value })}
                      placeholder="Categoría (ej. Pollos)"
                      aria-label="Categoría"
                    />
                  </div>
                  <div className="flex items-center justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => eliminarFila(idx)}
                      aria-label="Quitar producto de la lista"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-ink-muted hover:bg-danger-bg hover:text-danger-ink"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={agregarFilaVacia}
              className="inline-flex min-h-10 items-center gap-1 rounded-[8px] px-2 text-xs font-semibold text-brand-hover hover:bg-brand-soft"
            >
              <IconPlus className="h-4 w-4" />
              <span>Agregar fila manual</span>
            </button>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={publicando || borrador.length === 0}
              onClick={publicarLote}
              className="flex-1"
            >
              {publicando
                ? 'Publicando productos...'
                : `Publicar ${borrador.length} ${borrador.length === 1 ? 'producto' : 'productos'}`}
            </Button>
            <ButtonLink href="/panel/productos" variant="secondary" size="lg">
              Cancelar
            </ButtonLink>
          </div>
        </div>
      )}
    </div>
  );
}
