import Link from 'next/link';
import { obtenerSesionActual } from '@/lib/auth';
import {
  esSoporteWhatsappValido,
  getPrecioPlanMensual,
  getPrecioPlanUsd,
  getSoporteWhatsapp,
} from '@/lib/env';
import { construirUrlWhatsapp } from '@/lib/whatsapp';
import BrandMark from '@/components/ui/BrandMark';
import Badge from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { IconCheck, IconExternalLink, IconWhatsApp } from '@/components/ui/Icons';

export const dynamic = 'force-dynamic';

export const metadata = {
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'CatálogoWhatsApp — Tu catálogo online con pedidos a WhatsApp',
    description:
      'Publica tus productos desde el celular y recibe pedidos ordenados por WhatsApp. Prueba 14 días gratis, sin tarjeta ni comisiones.',
    url: '/',
    siteName: 'CatálogoWhatsApp',
    type: 'website',
  },
};

const RUBROS = [
  'Pollerías y brasas',
  'Restaurantes y menús',
  'Hamburguesas y fast food',
  'Chifas y cevicherías',
  'Pastelerías y postres',
  'Dark kitchens y delivery',
  'Cafeterías y juguerías',
  'Bodegas y más rubros',
];

const PASOS = [
  {
    numero: '01',
    titulo: 'Crea tu enlace en 2 minutos',
    descripcion:
      'Regístrate con el nombre de tu negocio y tu número de WhatsApp. Al instante tendrás tu tienda lista en /tienda/tunegocio.',
  },
  {
    numero: '02',
    titulo: 'Sube productos desde tu celular',
    descripcion:
      'Toma foto, escribe nombre y precio. En menos de 10 minutos puedes publicar tus primeros 10 productos ordenados por categoría.',
  },
  {
    numero: '03',
    titulo: 'Recibe pedidos ordenados en WhatsApp',
    descripcion:
      'Tus clientes eligen solos y envían su orden con código, cantidades y total. Tú confirmas y cobras por Yape, Plin o efectivo.',
  },
];

export default async function HomePage() {
  const session = await obtenerSesionActual();
  const esSuperadmin = session?.rol === 'superadmin';
  const panelHref = esSuperadmin ? '/admin' : '/panel';
  const precioMensual = getPrecioPlanMensual();
  const precioInternacional = getPrecioPlanUsd();
  const soporteWhatsapp = getSoporteWhatsapp();
  const urlSoporte = esSoporteWhatsappValido(soporteWhatsapp)
    ? construirUrlWhatsapp(
        soporteWhatsapp,
        'Hola, tengo una consulta sobre CatálogoWhatsApp antes de crear mi catálogo.'
      )
    : null;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a href="#contenido-principal" className="skip-link">
        Ir al contenido principal
      </a>

      {/* Navegación superior */}
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3.5 py-2 sm:px-6">
          <BrandMark href="/" size="responsive" />

          <nav aria-label="Navegación principal" className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/tienda/el-buen-sabor"
              className="hidden min-h-11 items-center rounded-[10px] px-3 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink sm:inline-flex"
            >
              Ver demo
            </Link>
            {session ? (
              <ButtonLink href={panelHref} variant="primary" size="sm" className="min-h-11">
                {esSuperadmin ? 'Panel Admin' : 'Ir a mi panel'}
              </ButtonLink>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-11 items-center rounded-[10px] px-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle sm:px-3 sm:text-sm"
                >
                  Ingresar
                </Link>
                <ButtonLink href="/registro" variant="primary" size="sm" className="min-h-11 px-2.5 sm:px-4">
                  Crear gratis
                </ButtonLink>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="contenido-principal">
        {/* Hero comercial */}
        <section className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <Badge tone="brand">14 días gratis · Sin tarjeta · 0% comisiones</Badge>

            <h1 className="font-display mt-4 text-[32px] font-bold leading-[1.12] tracking-[-0.02em] text-ink sm:text-5xl">
              Tu carta digital con pedidos ordenados directo a tu WhatsApp.
            </h1>

            <p className="mt-4 text-base leading-relaxed text-ink-secondary sm:text-[17px]">
              Ideal para <strong className="font-semibold text-ink">pollerías, restaurantes, pastelerías y delivery local</strong>. Tus clientes eligen presas, cremas, delivery o recojo y te envían el pedido listo con tu QR de{' '}
              <strong className="font-semibold text-ink">Yape o Plin</strong>.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/registro" variant="primary" size="lg">
                Crear mi catálogo gratis 14 días
              </ButtonLink>
              <ButtonLink href="/tienda/el-buen-sabor" variant="secondary" size="lg">
                <span>Ver tienda demo en vivo</span>
                <IconExternalLink className="h-4 w-4 text-ink-muted" />
              </ButtonLink>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-ink-muted">
              Sin instalar aplicaciones, sin pasarelas complicadas y sin conocimientos técnicos.
            </p>
          </div>

          {/* Demostración realista del flujo: enlace de tienda -> mensaje ordenado en WhatsApp */}
          <div className="min-w-0 lg:col-span-5">
            <div className="surface-card overflow-hidden shadow-md">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink">Pollería El Buen Sabor</p>
                  <p className="truncate font-mono text-[11px] text-ink-muted">
                    /tienda/el-buen-sabor
                  </p>
                </div>
                <Badge tone="whatsapp" dot className="shrink-0 whitespace-nowrap">
                  Pedido WhatsApp
                </Badge>
              </div>

              <div className="bg-canvas p-4">
                <div className="rounded-[12px] rounded-tl-[4px] border border-whatsapp-border bg-whatsapp-soft p-4 text-[13px] leading-relaxed text-ink sm:text-sm">
                  <p>
                    Hola <strong>Pollería El Buen Sabor</strong>
                  </p>
                  <p>
                    Nuevo pedido <strong className="font-mono">PED-014</strong>
                  </p>
                  <p className="mt-2.5 text-ink-secondary">
                    <strong className="text-ink">Cliente:</strong> María Pérez
                    <br />
                    <strong className="text-ink">Teléfono:</strong>{' '}
                    <span className="font-mono">+51987654321</span>
                  </p>
                  <div className="mt-2.5 border-t border-whatsapp-border/70 pt-2.5">
                    <p className="font-semibold text-ink">Detalle:</p>
                    <p className="tabular-nums mt-0.5 text-ink-secondary">
                      • 2× 1/4 Pollo a la Brasa — S/ 37.00
                      <br />• 1× Inca Kola 1.5L — S/ 9.50
                    </p>
                  </div>
                  <p className="tabular-nums mt-2.5 font-bold text-whatsapp-hover">
                    Total: S/ 46.50
                  </p>
                  <p className="mt-1 text-ink-secondary">
                    <strong className="text-ink">Nota:</strong> Sin ají, pago por Yape
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <span>Guardado automáticamente en tu panel</span>
                  <span className="font-semibold text-ink-secondary">QR listo para imprimir</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cómo funciona — recorrido numerado editorial sin 3 tarjetas repetitivas */}
        <section className="border-y border-border-subtle bg-surface py-12 sm:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">Cómo funciona</p>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Pensado para vender rápido desde el celular
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
                Sin aprender sistemas administrativos ni cambiar tu forma de atender clientes.
              </p>
            </div>

            <ol className="mt-8 grid divide-y divide-border-subtle border-t border-border-subtle sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {PASOS.map((paso, idx) => (
                <li
                  key={paso.numero}
                  className={`py-6 sm:py-7 ${
                    idx === 0 ? 'sm:pr-7' : idx === 1 ? 'sm:px-7' : 'sm:pl-7'
                  }`}
                >
                  <span className="font-display tabular-nums text-2xl font-bold text-brand">
                    {paso.numero}
                  </span>
                  <h3 className="font-display mt-2.5 text-lg font-bold text-ink">{paso.titulo}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {paso.descripcion}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Rubros y plan simple */}
        <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Hecho para negocios reales
              </p>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Ideal para comercios que ya venden por redes y WhatsApp
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
                Listo para operar en Perú con soles, Yape y Plin, y adaptable a otros países de
                Latinoamérica cambiando moneda y métodos de pago desde tu panel.
              </p>

              <ul className="mt-6 flex flex-wrap gap-2">
                {RUBROS.map((rubro) => (
                  <li
                    key={rubro}
                    className="rounded-[8px] border border-border-subtle bg-surface px-3.5 py-2 text-xs font-semibold text-ink sm:text-sm"
                  >
                    {rubro}
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="surface-card p-5 sm:p-8">
                <Badge tone="brand">Plan único y transparente</Badge>
                <dl className="mt-4 grid grid-cols-2 gap-4">
                  <div className="row-span-2 grid grid-rows-subgrid gap-1">
                    <dt className="text-sm font-semibold text-ink-secondary">Perú</dt>
                    <dd className="text-sm text-ink-secondary">
                      <strong className="font-display tabular-nums text-2xl font-bold text-ink sm:text-3xl">
                        {precioMensual}
                      </strong>
                      {' / mes'}
                    </dd>
                  </div>
                  <div className="row-span-2 grid grid-rows-subgrid gap-1">
                    <dt className="text-sm font-semibold text-ink-secondary">Resto de Latinoamérica</dt>
                    <dd className="text-sm text-ink-secondary">
                      <strong className="font-display tabular-nums text-2xl font-bold text-ink sm:text-3xl">
                        {precioInternacional}
                      </strong>
                      {' / mes'}
                    </dd>
                  </div>
                </dl>

                <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                  Prueba 14 días sin tarjeta (hasta 50 productos). Luego pagas una tarifa fija
                  mensual por mantener tu catálogo activo con hasta 500 productos.{' '}
                  <strong className="font-semibold text-ink">
                    Nunca cobramos comisión por tus ventas.
                  </strong>
                </p>

                <ul className="mt-5 space-y-2.5 border-t border-border-subtle pt-5 text-sm text-ink">
                  {[
                    'Carta digital propia con enlace, código QR y botón rápido Abierto / Cerrado',
                    'Opciones por plato (presas, cremas, adicionales) y delivery o recojo en local',
                    'QR y número de Yape/Plin al confirmar + respuestas rápidas y resumen de caja',
                    'Importador rápido de carta desde foto o texto, sin comisiones por tus ventas',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-bg text-success-ink">
                        <IconCheck className="h-3.5 w-3.5" />
                      </span>
                      <span className="leading-snug text-ink-secondary">{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 space-y-2.5">
                  <ButtonLink href="/registro" variant="primary" size="lg" fullWidth>
                    Empezar mis 14 días gratis
                  </ButtonLink>

                  {urlSoporte && (
                    <ButtonLink
                      href={urlSoporte}
                      external
                      target="_blank"
                      rel="noreferrer"
                      variant="ghost"
                      size="md"
                      fullWidth
                      className="text-whatsapp-hover hover:bg-whatsapp-soft"
                    >
                      <IconWhatsApp className="h-4 w-4 shrink-0" />
                      <span>¿Tienes dudas? Escríbenos por WhatsApp</span>
                    </ButtonLink>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-surface py-8">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-4 px-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <BrandMark href="/" size="sm" />
            <p>Tu catálogo online simple para recibir pedidos ordenados por WhatsApp.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
            <Link
              href="/tienda/el-buen-sabor"
              className="inline-flex min-h-10 items-center rounded-[8px] px-2.5 font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
            >
              Tienda demo
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center rounded-[8px] px-2.5 font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/registro"
              className="inline-flex min-h-10 items-center rounded-[8px] px-2.5 font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
            >
              Registrarse
            </Link>
            {urlSoporte && (
              <a
                href={urlSoporte}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center rounded-[8px] px-2.5 font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
              >
                Soporte WhatsApp
              </a>
            )}
            <Link
              href="/terminos"
              className="inline-flex min-h-10 items-center rounded-[8px] px-2.5 font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
            >
              Términos
            </Link>
            <Link
              href="/privacidad"
              className="inline-flex min-h-10 items-center rounded-[8px] px-2.5 font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
            >
              Privacidad
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
