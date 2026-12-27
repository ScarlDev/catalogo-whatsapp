'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { generarSlug } from '@/lib/slug';
import { MONEDAS_SOPORTADAS } from '@/lib/validators';

export default function RegistroPage() {
  const router = useRouter();

  const [nombreNegocio, setNombreNegocio] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEditadoManual, setSlugEditadoManual] = useState(false);
  const [moneda, setMoneda] = useState('PEN');
  const [whatsapp, setWhatsapp] = useState('');
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [website, setWebsite] = useState(''); // honeypot anti-bot

  const [estadoSlug, setEstadoSlug] = useState({ revisando: false, disponible: null, error: null });
  const [errorGeneral, setErrorGeneral] = useState('');
  const [erroresCampo, setErroresCampo] = useState({});
  const [cargando, setCargando] = useState(false);

  function handleNombreNegocioChange(valor) {
    setNombreNegocio(valor);
    if (!slugEditadoManual) {
      setSlug(generarSlug(valor));
    }
  }

  function handleSlugChange(valor) {
    setSlugEditadoManual(true);
    setSlug(valor.toLowerCase().replace(/[^a-z0-9-]/g, ''));
  }

  useEffect(() => {
    const limpio = slug.trim();
    if (!limpio) {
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
  }, [slug]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorGeneral('');
    setErroresCampo({});
    setCargando(true);

    try {
      const res = await fetch('/api/auth/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombreNegocio,
          slug,
          moneda,
          whatsapp,
          nombreUsuario,
          email,
          password,
          website,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorGeneral(data.error || 'No se pudo crear tu cuenta.');
        if (data.errores) setErroresCampo(data.errores);
        return;
      }

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      router.push('/panel');
      router.refresh();
    } catch {
      setErrorGeneral('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-sm font-semibold text-emerald-700">
            CatálogoWhatsApp
          </Link>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
            14 días gratis
          </span>
        </div>

        <h1 className="mt-2 text-2xl font-bold text-slate-900">Crea tu catálogo en minutos</h1>
        <p className="mt-1 text-sm text-slate-600">
          Sin tarjeta de crédito. Empieza a recibir pedidos por WhatsApp hoy mismo.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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

          {errorGeneral && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorGeneral}
            </div>
          )}

          <div>
            <label htmlFor="nombreNegocio" className="block text-sm font-medium text-slate-700">
              Nombre de tu negocio
            </label>
            <input
              id="nombreNegocio"
              type="text"
              required
              value={nombreNegocio}
              onChange={(e) => handleNombreNegocioChange(e.target.value)}
              placeholder="Ej. Pollería El Buen Sabor"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            />
            {erroresCampo.nombreNegocio && (
              <p className="mt-1 text-xs text-red-600">{erroresCampo.nombreNegocio}</p>
            )}
          </div>

          <div>
            <label htmlFor="slug" className="block text-sm font-medium text-slate-700">
              Link de tu catálogo
            </label>
            <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-slate-50 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-200">
              <span className="select-none pl-3 text-sm text-slate-500">/tienda/</span>
              <input
                id="slug"
                type="text"
                required
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="mi-negocio"
                className="w-full rounded-r-xl bg-white px-2 py-2.5 text-base text-slate-900 outline-none"
              />
            </div>
            {erroresCampo.slug ? (
              <p className="mt-1 text-xs text-red-600">{erroresCampo.slug}</p>
            ) : estadoSlug.revisando ? (
              <p className="mt-1 text-xs text-slate-500">Verificando disponibilidad...</p>
            ) : estadoSlug.disponible === true ? (
              <p className="mt-1 text-xs text-emerald-700">Disponible: /tienda/{slug}</p>
            ) : estadoSlug.error ? (
              <p className="mt-1 text-xs text-red-600">{estadoSlug.error}</p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Solo minúsculas, números y guiones. Ej: bodega-san-juan
              </p>
            )}
          </div>

          <div>
            <label htmlFor="moneda" className="block text-sm font-medium text-slate-700">
              País y moneda del catálogo
            </label>
            <select
              id="moneda"
              value={moneda}
              onChange={(e) => setMoneda(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            >
              {MONEDAS_SOPORTADAS.map((m) => (
                <option key={m.codigo} value={m.codigo}>
                  {m.nombre}
                </option>
              ))}
            </select>
            {erroresCampo.moneda && (
              <p className="mt-1 text-xs text-red-600">{erroresCampo.moneda}</p>
            )}
          </div>

          <div>
            <label htmlFor="whatsapp" className="block text-sm font-medium text-slate-700">
              WhatsApp donde recibirás los pedidos
            </label>
            <input
              id="whatsapp"
              type="tel"
              required
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder={moneda === 'PEN' ? '987 654 321' : 'Número con o sin código de país'}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            />
            {erroresCampo.whatsapp ? (
              <p className="mt-1 text-xs text-red-600">{erroresCampo.whatsapp}</p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                {moneda === 'PEN'
                  ? 'Para Perú ingresa tus 9 dígitos (se agregará +51 automáticamente).'
                  : 'Ingresa tu número local o con código internacional.'}
              </p>
            )}
          </div>

          <hr className="border-slate-200" />

          <div>
            <label htmlFor="nombreUsuario" className="block text-sm font-medium text-slate-700">
              Tu nombre
            </label>
            <input
              id="nombreUsuario"
              type="text"
              required
              autoComplete="name"
              value={nombreUsuario}
              onChange={(e) => setNombreUsuario(e.target.value)}
              placeholder="Ej. María Quispe"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            />
            {erroresCampo.nombreUsuario && (
              <p className="mt-1 text-xs text-red-600">{erroresCampo.nombreUsuario}</p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maria@minegocio.pe"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            />
            {erroresCampo.email && (
              <p className="mt-1 text-xs text-red-600">{erroresCampo.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            />
            {erroresCampo.password && (
              <p className="mt-1 text-xs text-red-600">{erroresCampo.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {cargando ? 'Creando catálogo...' : 'Crear mi catálogo gratis'}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-slate-500">
            Al crear tu cuenta aceptas nuestros{' '}
            <Link href="/terminos" className="font-medium text-emerald-700 hover:underline">
              Términos y Condiciones
            </Link>{' '}
            y{' '}
            <Link href="/privacidad" className="font-medium text-emerald-700 hover:underline">
              Política de Privacidad
            </Link>
            .
          </p>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
