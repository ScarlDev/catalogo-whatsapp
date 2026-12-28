'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ImageUploader from '@/components/panel/ImageUploader';
import { MONEDAS_SOPORTADAS } from '@/lib/validators';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import Alert from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  FieldError,
  FieldLabel,
  Input,
  Select,
  Textarea,
} from '@/components/ui/FormField';
import { IconExternalLink } from '@/components/ui/Icons';

export default function ConfiguracionForm({ negocioInicial }) {
  const router = useRouter();

  const [nombre, setNombre] = useState(negocioInicial.nombre || '');
  const [slug, setSlug] = useState(negocioInicial.slug || '');
  const [whatsapp, setWhatsapp] = useState(negocioInicial.whatsapp || '');
  const [logoUrl, setLogoUrl] = useState(negocioInicial.logoUrl || null);
  const [logoPublicId, setLogoPublicId] = useState(negocioInicial.logoPublicId || null);
  const [descripcionCorta, setDescripcionCorta] = useState(negocioInicial.descripcionCorta || '');
  const [metodosPagoTexto, setMetodosPagoTexto] = useState(negocioInicial.metodosPagoTexto || '');
  const [moneda, setMoneda] = useState(negocioInicial.moneda || 'PEN');
  const [simboloMoneda, setSimboloMoneda] = useState(negocioInicial.simboloMoneda || 'S/');
  const [pais, setPais] = useState(negocioInicial.pais || 'PE');

  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [erroresCampo, setErroresCampo] = useState({});
  const [estadoSlug, setEstadoSlug] = useState({ revisando: false, disponible: null, error: null });

  const slugCambio = slug.trim().toLowerCase() !== negocioInicial.slug;

  useEffect(() => {
    const limpio = slug.trim().toLowerCase();
    if (!limpio || limpio === negocioInicial.slug) {
      setEstadoSlug({ revisando: false, disponible: null, error: null });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setEstadoSlug({ revisando: true, disponible: null, error: null });
      try {
        const res = await fetch(
          `/api/auth/slug-disponible?slug=${encodeURIComponent(limpio)}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        setEstadoSlug({
          revisando: false,
          disponible: Boolean(data.disponible),
          error: data.error || null,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          setEstadoSlug({ revisando: false, disponible: null, error: null });
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [slug, negocioInicial.slug]);

  function handleMonedaChange(codigo) {
    const found = MONEDAS_SOPORTADAS.find((m) => m.codigo === codigo);
    if (found) {
      setMoneda(found.codigo);
      setSimboloMoneda(found.simbolo);
      setPais(found.pais);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMensaje('');
    setError('');
    setErroresCampo({});
    setGuardando(true);

    try {
      const res = await fetch('/api/privado/negocio', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          slug,
          whatsapp,
          logoUrl,
          logoPublicId,
          descripcionCorta: descripcionCorta || null,
          metodosPagoTexto: metodosPagoTexto || null,
          moneda,
          simboloMoneda,
          pais,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudieron guardar los cambios.');
        if (data.errores) setErroresCampo(data.errores);
        return;
      }

      setWhatsapp(data.negocio.whatsapp);
      setSlug(data.negocio.slug);
      setMensaje('Datos de tu tienda actualizados correctamente.');
      router.refresh();
    } catch {
      setError('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setGuardando(false);
    }
  }

  const urlProbarWhatsapp = construirUrlWhatsapp(
    whatsapp,
    `Hola, esta es una prueba de mi catálogo ${nombre} en CatálogoWhatsApp.`,
    pais
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {mensaje && <Alert tone="success">{mensaje}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      <section className="surface-card space-y-4 p-5">
        <div className="border-b border-border-subtle pb-3">
          <h2 className="font-display text-base font-bold text-ink">Datos públicos del catálogo</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Esta información se muestra a tus compradores al abrir tu enlace.
          </p>
        </div>

        <ImageUploader
          valueUrl={logoUrl}
          onChange={({ url, publicId }) => {
            setLogoUrl(url);
            setLogoPublicId(publicId);
          }}
          tipo="logos"
          label="Logo de tu negocio"
          compact
        />

        <div>
          <FieldLabel htmlFor="nombre" required>
            Nombre del negocio
          </FieldLabel>
          <Input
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
            error={Boolean(erroresCampo.nombre)}
            aria-describedby={erroresCampo.nombre ? 'err-nombre' : undefined}
            className="mt-1.5"
          />
          <FieldError id="err-nombre">{erroresCampo.nombre}</FieldError>
        </div>

        <div>
          <FieldLabel htmlFor="slug" required>
            Link de tu catálogo
          </FieldLabel>
          <div
            className={`mt-1.5 flex min-h-11 items-center overflow-hidden rounded-[10px] border bg-surface-subtle transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${
              erroresCampo.slug || estadoSlug.error ? 'border-danger-cta' : 'border-border-control'
            }`}
          >
            <span className="select-none border-r border-border-subtle pl-3.5 pr-2.5 py-2.5 font-mono text-sm text-ink-muted">
              /tienda/
            </span>
            <input
              id="slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                if (erroresCampo.slug) {
                  setErroresCampo((prev) => ({ ...prev, slug: undefined }));
                }
              }}
              aria-invalid={erroresCampo.slug || estadoSlug.error ? 'true' : undefined}
              className="min-h-11 w-full bg-surface px-3 py-2.5 font-mono text-base text-ink focus:outline-none"
            />
          </div>
          <div aria-live="polite">
            {erroresCampo.slug ? (
              <FieldError>{erroresCampo.slug}</FieldError>
            ) : slugCambio && estadoSlug.revisando ? (
              <p className="mt-1.5 text-xs text-ink-muted">Verificando disponibilidad...</p>
            ) : slugCambio && estadoSlug.disponible === true ? (
              <p className="mt-1.5 text-xs font-semibold text-success-ink">
                Disponible: /tienda/{slug}
              </p>
            ) : slugCambio && estadoSlug.error ? (
              <FieldError>{estadoSlug.error}</FieldError>
            ) : null}
          </div>
          {slugCambio && (
            <Alert tone="warning" className="mt-2 py-2 text-xs">
              Si cambias el link, los enlaces o códigos QR anteriores que ya compartiste dejarán de
              abrir tu tienda.
            </Alert>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FieldLabel htmlFor="whatsapp" required>
              WhatsApp para recibir pedidos
            </FieldLabel>
            <a
              href={urlProbarWhatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-[8px] px-2 text-xs font-semibold text-brand-hover hover:bg-brand-soft"
            >
              <span>Probar WhatsApp</span>
              <IconExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <Input
            id="whatsapp"
            type="tel"
            required
            value={whatsapp}
            onChange={(e) => {
              setWhatsapp(e.target.value);
              if (erroresCampo.whatsapp) {
                setErroresCampo((prev) => ({ ...prev, whatsapp: undefined }));
              }
            }}
            placeholder="51987654321"
            error={Boolean(erroresCampo.whatsapp)}
            aria-describedby={erroresCampo.whatsapp ? 'err-whatsapp' : undefined}
            className="mt-1"
          />
          <FieldError id="err-whatsapp">{erroresCampo.whatsapp}</FieldError>
        </div>

        <div>
          <FieldLabel htmlFor="descripcionCorta">
            Descripción corta (aparece en tu tienda y al compartir)
          </FieldLabel>
          <Textarea
            id="descripcionCorta"
            rows={2}
            maxLength={180}
            value={descripcionCorta}
            onChange={(e) => setDescripcionCorta(e.target.value)}
            placeholder="Ej. Delivery rápido de pollos a la brasa y parrillas en Lima."
            className="mt-1.5"
          />
        </div>

        <div>
          <FieldLabel htmlFor="metodosPagoTexto">Métodos de pago que aceptas</FieldLabel>
          <Input
            id="metodosPagoTexto"
            type="text"
            maxLength={120}
            value={metodosPagoTexto}
            onChange={(e) => setMetodosPagoTexto(e.target.value)}
            placeholder="Yape, Plin y efectivo"
            className="mt-1.5"
          />
        </div>

        <div>
          <FieldLabel htmlFor="moneda">Moneda del catálogo</FieldLabel>
          <Select
            id="moneda"
            value={moneda}
            onChange={(e) => handleMonedaChange(e.target.value)}
            className="mt-1.5"
          >
            {MONEDAS_SOPORTADAS.map((m) => (
              <option key={m.codigo} value={m.codigo}>
                {m.nombre}
              </option>
            ))}
          </Select>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={guardando}
            className="w-full sm:w-auto"
          >
            {guardando ? 'Guardando...' : 'Guardar configuración'}
          </Button>
        </div>
      </section>
    </form>
  );
}
