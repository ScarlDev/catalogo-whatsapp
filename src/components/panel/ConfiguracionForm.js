'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ImageUploader from '@/components/panel/ImageUploader';
import { MONEDAS_SOPORTADAS } from '@/lib/validators';
import { construirUrlWhatsapp } from '@/lib/whatsapp';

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
    <form onSubmit={handleSubmit} className="space-y-5">
      {mensaje && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {mensaje}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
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
          <label htmlFor="nombre" className="block text-sm font-medium text-slate-700">
            Nombre del negocio
          </label>
          <input
            id="nombre"
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          />
          {erroresCampo.nombre && (
            <p className="mt-1 text-xs text-red-600">{erroresCampo.nombre}</p>
          )}
        </div>

        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-slate-700">
            Link de tu catálogo
          </label>
          <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-slate-50 focus-within:border-emerald-500">
            <span className="select-none pl-3 text-sm text-slate-500">/tienda/</span>
            <input
              id="slug"
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              className="w-full rounded-r-xl bg-white px-2 py-2.5 text-base text-slate-900 outline-none"
            />
          </div>
          {erroresCampo.slug ? (
            <p className="mt-1 text-xs text-red-600">{erroresCampo.slug}</p>
          ) : slugCambio && estadoSlug.revisando ? (
            <p className="mt-1 text-xs text-slate-500">Verificando disponibilidad...</p>
          ) : slugCambio && estadoSlug.disponible === true ? (
            <p className="mt-1 text-xs text-emerald-700">Disponible: /tienda/{slug}</p>
          ) : slugCambio && estadoSlug.error ? (
            <p className="mt-1 text-xs text-red-600">{estadoSlug.error}</p>
          ) : null}
          {slugCambio && (
            <p className="mt-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Atención: si cambias el link, los enlaces anteriores que compartiste dejarán de abrir
              tu tienda.
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="whatsapp" className="block text-sm font-medium text-slate-700">
              WhatsApp para recibir pedidos
            </label>
            <a
              href={urlProbarWhatsapp}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Probar mi WhatsApp ↗
            </a>
          </div>
          <input
            id="whatsapp"
            type="tel"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="51987654321"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          />
          {erroresCampo.whatsapp && (
            <p className="mt-1 text-xs text-red-600">{erroresCampo.whatsapp}</p>
          )}
        </div>

        <div>
          <label htmlFor="descripcionCorta" className="block text-sm font-medium text-slate-700">
            Descripción corta (aparece al compartir el link)
          </label>
          <textarea
            id="descripcionCorta"
            rows={2}
            maxLength={180}
            value={descripcionCorta}
            onChange={(e) => setDescripcionCorta(e.target.value)}
            placeholder="Ej. Delivery rápido de pollos a la brasa y parrillas en Lima."
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="metodosPagoTexto" className="block text-sm font-medium text-slate-700">
            Métodos de pago que aceptas
          </label>
          <input
            id="metodosPagoTexto"
            type="text"
            maxLength={120}
            value={metodosPagoTexto}
            onChange={(e) => setMetodosPagoTexto(e.target.value)}
            placeholder="Yape, Plin y efectivo"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="moneda" className="block text-sm font-medium text-slate-700">
            Moneda del catálogo
          </label>
          <select
            id="moneda"
            value={moneda}
            onChange={(e) => handleMonedaChange(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          >
            {MONEDAS_SOPORTADAS.map((m) => (
              <option key={m.codigo} value={m.codigo}>
                {m.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={guardando}
        className="w-full rounded-xl bg-emerald-600 px-5 py-3 text-base font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
      >
        {guardando ? 'Guardando...' : 'Guardar configuración'}
      </button>
    </form>
  );
}
