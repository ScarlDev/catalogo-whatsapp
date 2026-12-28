'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { generarSlug } from '@/lib/slug';
import { MONEDAS_SOPORTADAS } from '@/lib/validators';
import AuthShell from '@/components/ui/AuthShell';
import Alert from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  FieldError,
  FieldHelp,
  FieldLabel,
  Input,
  PasswordInput,
  Select,
} from '@/components/ui/FormField';

export default function RegistroForm() {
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
    <AuthShell
      title="Crea tu catálogo en minutos"
      subtitle="Sin tarjeta de crédito. Empieza a recibir pedidos organizados por WhatsApp hoy mismo."
      badgeText="14 días gratis"
      footer={
        <p>
          ¿Ya tienes cuenta?{' '}
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center font-semibold text-brand-hover hover:underline"
          >
            Inicia sesión
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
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

        {errorGeneral && <Alert tone="danger">{errorGeneral}</Alert>}

        {/* Bloque 1: Datos de tu negocio */}
        <fieldset className="space-y-4">
          <legend className="text-xs font-bold uppercase tracking-wider text-brand">
            1. Datos de tu negocio
          </legend>

          <div>
            <FieldLabel htmlFor="nombreNegocio" required>
              Nombre de tu negocio
            </FieldLabel>
            <Input
              id="nombreNegocio"
              type="text"
              required
              value={nombreNegocio}
              onChange={(e) => {
                handleNombreNegocioChange(e.target.value);
                if (erroresCampo.nombreNegocio) {
                  setErroresCampo((prev) => ({ ...prev, nombreNegocio: undefined }));
                }
              }}
              placeholder="Ej. Pollería El Buen Sabor"
              error={Boolean(erroresCampo.nombreNegocio)}
              aria-describedby={erroresCampo.nombreNegocio ? 'err-nombreNegocio' : undefined}
              className="mt-1.5"
            />
            <FieldError id="err-nombreNegocio">{erroresCampo.nombreNegocio}</FieldError>
          </div>

          <div>
            <FieldLabel htmlFor="slug" required>
              Link de tu catálogo
            </FieldLabel>
            <div
              className={`mt-1.5 flex min-h-11 items-center overflow-hidden rounded-[10px] border bg-surface-subtle transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${
                erroresCampo.slug || estadoSlug.error
                  ? 'border-danger-cta'
                  : 'border-border-control'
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
                  handleSlugChange(e.target.value);
                  if (erroresCampo.slug) {
                    setErroresCampo((prev) => ({ ...prev, slug: undefined }));
                  }
                }}
                placeholder="mi-negocio"
                aria-invalid={erroresCampo.slug || estadoSlug.error ? 'true' : undefined}
                aria-describedby="slug-status"
                className="min-h-11 w-full bg-surface px-3 py-2.5 font-mono text-base text-ink placeholder:font-sans placeholder:text-ink-muted/80 focus:outline-none"
              />
            </div>
            <div id="slug-status" aria-live="polite">
              {erroresCampo.slug ? (
                <FieldError>{erroresCampo.slug}</FieldError>
              ) : estadoSlug.revisando ? (
                <FieldHelp>Verificando disponibilidad...</FieldHelp>
              ) : estadoSlug.disponible === true ? (
                <p className="mt-1.5 text-[13px] font-semibold text-success-ink">
                  Disponible: /tienda/{slug}
                </p>
              ) : estadoSlug.error ? (
                <FieldError>{estadoSlug.error}</FieldError>
              ) : (
                <FieldHelp>Solo minúsculas, números y guiones. Ej: bodega-san-juan</FieldHelp>
              )}
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="moneda" required>
              País y moneda del catálogo
            </FieldLabel>
            <Select
              id="moneda"
              value={moneda}
              onChange={(e) => setMoneda(e.target.value)}
              error={Boolean(erroresCampo.moneda)}
              className="mt-1.5"
            >
              {MONEDAS_SOPORTADAS.map((m) => (
                <option key={m.codigo} value={m.codigo}>
                  {m.nombre}
                </option>
              ))}
            </Select>
            <FieldError>{erroresCampo.moneda}</FieldError>
          </div>

          <div>
            <FieldLabel htmlFor="whatsapp" required>
              WhatsApp donde recibirás los pedidos
            </FieldLabel>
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
              placeholder={moneda === 'PEN' ? '987 654 321' : 'Número con o sin código de país'}
              error={Boolean(erroresCampo.whatsapp)}
              aria-describedby={erroresCampo.whatsapp ? 'err-whatsapp' : 'help-whatsapp'}
              className="mt-1.5"
            />
            {erroresCampo.whatsapp ? (
              <FieldError id="err-whatsapp">{erroresCampo.whatsapp}</FieldError>
            ) : (
              <FieldHelp id="help-whatsapp">
                {moneda === 'PEN'
                  ? 'Para Perú ingresa tus 9 dígitos (se agregará +51 automáticamente).'
                  : 'Ingresa tu número local o con código internacional.'}
              </FieldHelp>
            )}
          </div>
        </fieldset>

        {/* Bloque 2: Tu acceso */}
        <div className="border-t border-border-subtle pt-5">
          <fieldset className="space-y-4">
            <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-brand">
              2. Tu acceso al panel
            </legend>

          <div>
            <FieldLabel htmlFor="nombreUsuario" required>
              Tu nombre
            </FieldLabel>
            <Input
              id="nombreUsuario"
              type="text"
              required
              autoComplete="name"
              value={nombreUsuario}
              onChange={(e) => setNombreUsuario(e.target.value)}
              placeholder="Ej. María Quispe"
              error={Boolean(erroresCampo.nombreUsuario)}
              aria-describedby={erroresCampo.nombreUsuario ? 'err-nombreUsuario' : undefined}
              className="mt-1.5"
            />
            <FieldError id="err-nombreUsuario">{erroresCampo.nombreUsuario}</FieldError>
          </div>

          <div>
            <FieldLabel htmlFor="email" required>
              Correo electrónico
            </FieldLabel>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maria@minegocio.pe"
              error={Boolean(erroresCampo.email)}
              aria-describedby={erroresCampo.email ? 'err-email' : undefined}
              className="mt-1.5"
            />
            <FieldError id="err-email">{erroresCampo.email}</FieldError>
          </div>

          <div>
            <FieldLabel htmlFor="password" required>
              Contraseña
            </FieldLabel>
            <PasswordInput
              id="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (erroresCampo.password) {
                  setErroresCampo((prev) => ({ ...prev, password: undefined }));
                }
              }}
              placeholder="Mínimo 8 caracteres"
              error={Boolean(erroresCampo.password)}
              aria-describedby={erroresCampo.password ? 'err-password' : undefined}
              className="mt-1.5"
            />
            <FieldError id="err-password">{erroresCampo.password}</FieldError>
          </div>
          </fieldset>
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth disabled={cargando}>
          {cargando ? 'Creando catálogo...' : 'Crear mi catálogo gratis'}
        </Button>

        <p className="text-center text-xs leading-relaxed text-ink-muted">
          Al crear tu cuenta aceptas nuestros{' '}
          <Link href="/terminos" className="font-semibold text-brand-hover hover:underline">
            Términos y Condiciones
          </Link>{' '}
          y{' '}
          <Link href="/privacidad" className="font-semibold text-brand-hover hover:underline">
            Política de Privacidad
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  );
}
