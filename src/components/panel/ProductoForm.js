'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import ImageUploader from '@/components/panel/ImageUploader';
import Alert from '@/components/ui/Alert';
import { Button, ButtonLink } from '@/components/ui/Button';
import { FieldError, FieldLabel, Input, Select, Textarea } from '@/components/ui/FormField';
import Switch from '@/components/ui/Switch';
import { IconPlus, IconTrash } from '@/components/ui/Icons';

const PLANTILLAS_OPCIONES = [
  {
    etiqueta: '+ Presa (Pecho / Pierna)',
    grupo: {
      nombre: 'Elige tu presa',
      obligatorio: true,
      seleccionMultiple: false,
      maxSelecciones: null,
      opciones: [
        { nombre: 'Pecho', precioExtra: '0.00' },
        { nombre: 'Pierna', precioExtra: '0.00' },
      ],
    },
  },
  {
    etiqueta: '+ Cremas',
    grupo: {
      nombre: 'Cremas',
      obligatorio: false,
      seleccionMultiple: true,
      maxSelecciones: null,
      opciones: [
        { nombre: 'Ají pollero', precioExtra: '0.00' },
        { nombre: 'Mayonesa', precioExtra: '0.00' },
        { nombre: 'Ketchup', precioExtra: '0.00' },
        { nombre: 'Sin cremas', precioExtra: '0.00' },
      ],
    },
  },
  {
    etiqueta: '+ Adicionales',
    grupo: {
      nombre: 'Adicionales',
      obligatorio: false,
      seleccionMultiple: true,
      maxSelecciones: null,
      opciones: [
        { nombre: 'Extra papas fritas', precioExtra: '5.00' },
        { nombre: 'Porción de arroz chaufa', precioExtra: '6.00' },
      ],
    },
  },
];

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
  const [gruposOpciones, setGruposOpciones] = useState(() =>
    (productoInicial?.gruposOpciones || []).map((g) => ({
      nombre: g.nombre || '',
      obligatorio: Boolean(g.obligatorio),
      seleccionMultiple: Boolean(g.seleccionMultiple),
      maxSelecciones: g.maxSelecciones ?? '',
      opciones: (g.opciones || []).map((o) => ({
        nombre: o.nombre || '',
        precioExtra: o.precioExtra ?? '0.00',
      })),
    }))
  );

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

  function agregarPlantillaGrupo(plantilla) {
    setGruposOpciones((prev) => [
      ...prev,
      {
        ...plantilla,
        maxSelecciones: plantilla.maxSelecciones ?? '',
        opciones: plantilla.opciones.map((o) => ({ ...o })),
      },
    ]);
  }

  function agregarGrupoVacio() {
    setGruposOpciones((prev) => [
      ...prev,
      {
        nombre: '',
        obligatorio: false,
        seleccionMultiple: false,
        maxSelecciones: '',
        opciones: [{ nombre: '', precioExtra: '0.00' }],
      },
    ]);
  }

  function actualizarGrupo(idx, patch) {
    setGruposOpciones((prev) => prev.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  }

  function eliminarGrupo(idx) {
    setGruposOpciones((prev) => prev.filter((_, i) => i !== idx));
  }

  function agregarOpcion(gIdx) {
    setGruposOpciones((prev) =>
      prev.map((g, i) =>
        i === gIdx ? { ...g, opciones: [...g.opciones, { nombre: '', precioExtra: '0.00' }] } : g
      )
    );
  }

  function actualizarOpcion(gIdx, oIdx, patch) {
    setGruposOpciones((prev) =>
      prev.map((g, i) =>
        i === gIdx
          ? { ...g, opciones: g.opciones.map((o, j) => (j === oIdx ? { ...o, ...patch } : o)) }
          : g
      )
    );
  }

  function eliminarOpcion(gIdx, oIdx) {
    setGruposOpciones((prev) =>
      prev.map((g, i) =>
        i === gIdx ? { ...g, opciones: g.opciones.filter((_, j) => j !== oIdx) } : g
      )
    );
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
          gruposOpciones: gruposOpciones.map((g) => ({
            nombre: g.nombre,
            obligatorio: Boolean(g.obligatorio),
            seleccionMultiple: Boolean(g.seleccionMultiple),
            maxSelecciones:
              g.seleccionMultiple && String(g.maxSelecciones).trim() !== ''
                ? Number(g.maxSelecciones)
                : null,
            opciones: g.opciones.map((o) => ({
              nombre: o.nombre,
              precioExtra: o.precioExtra === '' ? '0.00' : o.precioExtra,
            })),
          })),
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
        setGruposOpciones([]);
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
      {exitoToast && <Alert tone="success">{exitoToast}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      {/* 3 campos esenciales arriba para subir 10 productos en minutos */}
      <div className="surface-card space-y-4 p-5">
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
          <FieldLabel htmlFor="nombre" required>
            Nombre del producto
          </FieldLabel>
          <Input
            ref={nombreInputRef}
            id="nombre"
            type="text"
            required
            value={nombre}
            onChange={(e) => {
              setNombre(e.target.value);
              if (erroresCampo.nombre) {
                setErroresCampo((prev) => ({ ...prev, nombre: undefined }));
              }
            }}
            placeholder="Ej. 1/4 Pollo a la Brasa"
            error={Boolean(erroresCampo.nombre)}
            aria-describedby={erroresCampo.nombre ? 'err-nombre' : undefined}
            className="mt-1.5"
          />
          <FieldError id="err-nombre">{erroresCampo.nombre}</FieldError>
        </div>

        <div>
          <FieldLabel htmlFor="precio" required>
            Precio
          </FieldLabel>
          <div
            className={`mt-1.5 flex min-h-11 items-center rounded-[10px] border bg-surface-subtle transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${
              erroresCampo.precio ? 'border-danger-cta' : 'border-border-control'
            }`}
          >
            <span className="select-none px-3.5 text-base font-bold text-ink-secondary">
              {simboloMoneda}
            </span>
            <input
              id="precio"
              type="text"
              inputMode="decimal"
              required
              value={precio}
              onChange={(e) => {
                setPrecio(e.target.value);
                if (erroresCampo.precio) {
                  setErroresCampo((prev) => ({ ...prev, precio: undefined }));
                }
              }}
              placeholder="18.50"
              aria-invalid={erroresCampo.precio ? 'true' : undefined}
              aria-describedby={erroresCampo.precio ? 'err-precio' : undefined}
              className="tabular-nums min-h-11 w-full rounded-r-[10px] bg-surface px-3 py-2.5 text-base font-semibold text-ink placeholder:font-normal placeholder:text-ink-muted/80 focus:outline-none"
            />
          </div>
          <FieldError id="err-precio">{erroresCampo.precio}</FieldError>
        </div>
      </div>

      {/* Campos opcionales */}
      <div className="surface-card space-y-4 p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Opcional (puedes llenarlo luego)
        </p>

        <div>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="categoriaId">Categoría</FieldLabel>
            <button
              type="button"
              onClick={() => {
                setMostrandoNuevaCat((v) => !v);
                setErrorNuevaCat('');
              }}
              className="inline-flex min-h-10 items-center gap-1 rounded-[8px] px-2 text-xs font-semibold text-brand-hover hover:bg-brand-soft"
            >
              {!mostrandoNuevaCat && <IconPlus className="h-3.5 w-3.5" />}
              <span>{mostrandoNuevaCat ? 'Cancelar' : 'Crear categoría'}</span>
            </button>
          </div>

          {mostrandoNuevaCat && (
            <div className="mt-2 space-y-1.5">
              <div className="flex gap-2">
                <Input
                  type="text"
                  value={nuevaCatNombre}
                  onChange={(e) => {
                    setNuevaCatNombre(e.target.value);
                    if (errorNuevaCat) setErrorNuevaCat('');
                  }}
                  placeholder="Ej. Bebidas"
                  aria-label="Nombre de la nueva categoría"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="ink"
                  size="md"
                  onClick={crearCategoriaRapida}
                  disabled={creandoCat}
                >
                  {creandoCat ? '...' : 'Agregar'}
                </Button>
              </div>
              <FieldError>{errorNuevaCat}</FieldError>
            </div>
          )}

          <Select
            id="categoriaId"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            className="mt-1.5"
          >
            <option value="">Sin categoría (General)</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <FieldLabel htmlFor="descripcion">Descripción corta</FieldLabel>
          <Textarea
            id="descripcion"
            rows={2}
            maxLength={400}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Ej. Incluye papas fritas, ensalada y cremas."
            className="mt-1.5"
          />
        </div>

        <div className="border-t border-border-subtle pt-3">
          <Switch
            checked={activo}
            onChange={setActivo}
            label="Visible en el catálogo"
            description="Desactívalo si el producto está agotado hoy."
            className="w-full"
          />
        </div>
      </div>

      {/* Opciones y adicionales del plato */}
      <div className="surface-card space-y-4 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Opciones y adicionales (opcional)
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            Permite que tus clientes elijan presa, cremas o adicionales antes de agregar el plato.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PLANTILLAS_OPCIONES.map((p) => (
            <button
              key={p.etiqueta}
              type="button"
              onClick={() => agregarPlantillaGrupo(p.grupo)}
              className="inline-flex min-h-9 items-center rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-hover transition-colors hover:bg-brand-border/40"
            >
              {p.etiqueta}
            </button>
          ))}
          <button
            type="button"
            onClick={agregarGrupoVacio}
            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border-control bg-surface px-3 py-1 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>Grupo personalizado</span>
          </button>
        </div>

        {gruposOpciones.length > 0 && (
          <div className="space-y-4">
            {gruposOpciones.map((grupo, gIdx) => (
              <div
                key={gIdx}
                className="space-y-3 rounded-[12px] border border-border-subtle bg-canvas p-4"
              >
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <FieldLabel htmlFor={`grupo-nombre-${gIdx}`} required>
                      Nombre del grupo
                    </FieldLabel>
                    <Input
                      id={`grupo-nombre-${gIdx}`}
                      type="text"
                      required
                      maxLength={60}
                      value={grupo.nombre}
                      onChange={(e) => actualizarGrupo(gIdx, { nombre: e.target.value })}
                      placeholder="Ej. Elige tu presa, Cremas, Adicionales"
                      className="mt-1"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => eliminarGrupo(gIdx)}
                    aria-label="Eliminar grupo de opciones"
                    className="mt-6 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-ink-muted transition-colors hover:bg-danger-bg hover:text-danger-ink"
                  >
                    <IconTrash className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <Switch
                    checked={grupo.obligatorio}
                    onChange={(v) => actualizarGrupo(gIdx, { obligatorio: v })}
                    label="Obligatorio"
                  />
                  <Switch
                    checked={grupo.seleccionMultiple}
                    onChange={(v) => actualizarGrupo(gIdx, { seleccionMultiple: v })}
                    label="Elegir varias"
                  />
                </div>

                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <p className="text-xs font-semibold text-ink-secondary">
                    Opciones (deja 0.00 si no tiene costo extra)
                  </p>
                  {grupo.opciones.map((op, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <Input
                        type="text"
                        required
                        maxLength={60}
                        value={op.nombre}
                        onChange={(e) => actualizarOpcion(gIdx, oIdx, { nombre: e.target.value })}
                        placeholder="Ej. Pierna, Sin ají..."
                        aria-label="Nombre de la opción"
                        className="flex-1"
                      />
                      <div className="flex w-28 shrink-0 items-center rounded-[10px] border border-border-control bg-surface-subtle">
                        <span className="px-2 text-xs font-bold text-ink-muted">
                          +{simboloMoneda}
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={op.precioExtra}
                          onChange={(e) =>
                            actualizarOpcion(gIdx, oIdx, { precioExtra: e.target.value })
                          }
                          placeholder="0.00"
                          aria-label="Precio adicional"
                          className="tabular-nums min-h-11 w-full rounded-r-[10px] bg-surface px-2 text-sm font-semibold text-ink focus:outline-none"
                        />
                      </div>
                      {grupo.opciones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => eliminarOpcion(gIdx, oIdx)}
                          aria-label="Quitar opción"
                          className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-[8px] text-ink-muted hover:bg-danger-bg hover:text-danger-ink"
                        >
                          <IconTrash className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => agregarOpcion(gIdx)}
                    className="inline-flex min-h-9 items-center gap-1 rounded-[8px] px-2 text-xs font-semibold text-brand-hover hover:bg-brand-soft"
                  >
                    <IconPlus className="h-3.5 w-3.5" />
                    <span>Agregar otra opción</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Acciones */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        {modo === 'crear' ? (
          <>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={guardando}
              className="flex-1"
            >
              {guardando ? 'Guardando...' : 'Guardar y agregar otro'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => guardar({ agregarOtro: false })}
              disabled={guardando}
            >
              Guardar y volver
            </Button>
          </>
        ) : (
          <>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={guardando}
              className="flex-1"
            >
              {guardando ? 'Guardando cambios...' : 'Guardar cambios'}
            </Button>
            <ButtonLink href="/panel/productos" variant="secondary" size="lg">
              Cancelar
            </ButtonLink>
          </>
        )}
      </div>
    </form>
  );
}
