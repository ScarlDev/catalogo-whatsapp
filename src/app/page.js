import Link from 'next/link';
import {
  esSoporteWhatsappValido,
  getPrecioPlanMensual,
  getSoporteWhatsapp,
} from '@/lib/env';
import { construirUrlWhatsapp } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

const RUBROS = [
  'Pollerías y comida',
  'Bodegas y minimarkets',
  'Tiendas de ropa',
  'Cosméticos y belleza',
  'Ferreterías',
  'Postres y pastelerías',
  'Accesorios y regalos',
  'Emprendimientos',
];

const PASOS = [
  {
    numero: '1',
    titulo: 'Crea tu link en 2 minutos',
    descripcion:
      'Regístrate con el nombre de tu negocio y tu número de WhatsApp. Al instante tendrás tu propio enlace: /tienda/tunegocio.',
  },
  {
    numero: '2',
    titulo: 'Sube productos desde tu celular',
    descripcion:
      'Toma foto, escribe nombre y precio. En menos de 10 minutos tendrás tu catálogo ordenado y listo para vender.',
  },
  {
    numero: '3',
    titulo: 'Recibe pedidos ordenados por WhatsApp',
    descripcion:
      'Tus clientes eligen solos y tocan "Pedir por WhatsApp". El pedido llega con cantidades y total listo para cobrar por Yape.',
  },
];

export default function HomePage() {
  const precioMensual = getPrecioPlanMensual();
  const soporteWhatsapp = getSoporteWhatsapp();
  const urlSoporte = esSoporteWhatsappValido(soporteWhatsapp)
    ? construirUrlWhatsapp(
        soporteWhatsapp,
        'Hola, tengo una consulta sobre CatálogoWhatsApp antes de crear mi catálogo.'
      )
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navegación superior */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-1.5 px-3 py-3 sm:gap-2 sm:px-6 sm:py-3.5">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-1.5 font-extrabold tracking-tight text-slate-900 sm:gap-2"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs text-white sm:h-8 sm:w-8 sm:rounded-xl sm:text-sm">
              CW
            </span>
            <span className="whitespace-nowrap text-[13px] sm:text-lg">CatálogoWhatsApp</span>
          </Link>

          <nav className="flex shrink-0 items-center gap-1 sm:gap-3">
            <Link
              href="/tienda/el-buen-sabor"
              className="hidden whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 sm:inline-block"
            >
              Ver demo
            </Link>
            <Link
              href="/login"
              className="whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:px-3 sm:py-2 sm:text-sm"
            >
              Ingresar
            </Link>
            <Link
              href="/registro"
              className="whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 sm:px-3.5 sm:py-2 sm:text-sm"
            >
              Crear gratis
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero principal */}
      <section className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 sm:text-sm">
            14 días gratis · Sin tarjeta · Sin comisiones por venta
          </span>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Deja de responder precios todo el día. Recibe pedidos ordenados en tu WhatsApp.
          </h1>

          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Crea tu catálogo online desde tu celular en minutos, comparte un solo link en WhatsApp,
            Instagram, TikTok o Facebook y sigue cobrando por <strong>Yape, Plin o efectivo</strong>{' '}
            como ya trabajas hoy.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/registro"
              className="rounded-2xl bg-emerald-600 px-5 py-3.5 text-center text-sm font-bold text-white shadow-md transition hover:bg-emerald-700 sm:whitespace-nowrap sm:text-base"
            >
              Crear mi catálogo gratis 14 días
            </Link>
            <Link
              href="/tienda/el-buen-sabor"
              className="rounded-2xl border border-slate-300 bg-white px-5 py-3.5 text-center text-sm font-bold text-slate-800 transition hover:bg-slate-50 sm:whitespace-nowrap sm:text-base"
            >
              Ver tienda demo en vivo
            </Link>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            No necesitas página web, app móvil ni conocimientos técnicos.
          </p>
        </div>

        {/* Vista previa del pedido que llega a WhatsApp */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-emerald-950 p-4 shadow-xl ring-1 ring-emerald-900">
            <div className="flex items-center justify-between border-b border-emerald-800/80 pb-3 text-xs text-emerald-200">
              <span className="font-semibold text-white">Así llega cada pedido a tu WhatsApp</span>
              <span className="rounded-full bg-emerald-800 px-2 py-0.5 text-[11px] font-medium">
                Ordenado
              </span>
            </div>

            <div className="mt-3 rounded-2xl rounded-tl-sm bg-emerald-100 p-4 text-xs leading-relaxed text-slate-900 shadow-sm sm:text-sm">
              <p>
                Hola <strong>Pollería El Buen Sabor</strong> 👋
              </p>
              <p>
                Nuevo pedido <strong>PED-014</strong>
              </p>
              <p className="mt-2">
                <strong>Cliente:</strong> María Pérez
                <br />
                <strong>Teléfono:</strong> +51987654321
              </p>
              <p className="mt-2">
                <strong>Detalle:</strong>
                <br />• 2x 1/4 Pollo a la Brasa — S/ 37.00
                <br />• 1x Inca Kola 1.5L — S/ 9.50
              </p>
              <p className="mt-2 font-bold text-emerald-900">Total: S/ 46.50</p>
              <p className="mt-1 text-slate-700">
                <strong>Nota:</strong> Sin ají, pago por Yape
              </p>
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-emerald-200">
              <span>También queda guardado en tu panel</span>
              <span>Código QR incluido</span>
            </div>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Pensado para vender rápido desde el celular
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Sin pasarelas complicadas ni configuraciones eternas.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {PASOS.map((paso) => (
              <div
                key={paso.numero}
                className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/80"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-sm font-extrabold text-white">
                  {paso.numero}
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">{paso.titulo}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{paso.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rubros y modelo simple */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Ideal para negocios que ya venden por redes y WhatsApp
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Empieza en Perú con soles y Yape, y funciona en cualquier país de Latinoamérica
              cambiando moneda y método de pago.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {RUBROS.map((rubro) => (
                <span
                  key={rubro}
                  className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200"
                >
                  {rubro}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              Plan simple y transparente
            </span>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
                {precioMensual}
              </span>
              <span className="text-sm font-medium text-slate-500">/ mes después de 14 días gratis</span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Prueba 14 días sin compromiso ni tarjeta. Luego pagas una tarifa fija mensual por
              mantener tu catálogo activo. <strong>Nunca cobramos comisión por tus ventas.</strong>
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              <li>✓ Catálogo propio con link y código QR descargable</li>
              <li>✓ Productos, categorías y switch rápido de "agotado"</li>
              <li>✓ Historial de pedidos y botón directo al WhatsApp del cliente</li>
              <li>✓ Renovación sencilla por Yape, Plin o transferencia vía WhatsApp (sin cargos automáticos)</li>
            </ul>
            <Link
              href="/registro"
              className="mt-6 block w-full rounded-2xl bg-emerald-600 px-5 py-3.5 text-center text-base font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              Empezar mis 14 días gratis
            </Link>
            {urlSoporte && (
              <a
                href={urlSoporte}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 block w-full rounded-xl px-4 py-2 text-center text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                ¿Tienes dudas? Escríbenos por WhatsApp ↗
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <p>
            <strong className="text-slate-700">CatálogoWhatsApp</strong> — Tu catálogo online simple
            para vender por WhatsApp.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/tienda/el-buen-sabor" className="hover:text-slate-900 hover:underline">
              Tienda demo
            </Link>
            <Link href="/login" className="hover:text-slate-900 hover:underline">
              Iniciar sesión
            </Link>
            <Link href="/registro" className="hover:text-slate-900 hover:underline">
              Registrarse
            </Link>
            {urlSoporte && (
              <a
                href={urlSoporte}
                target="_blank"
                rel="noreferrer"
                className="hover:text-slate-900 hover:underline"
              >
                Soporte WhatsApp
              </a>
            )}
            <Link href="/terminos" className="hover:text-slate-900 hover:underline">
              Términos
            </Link>
            <Link href="/privacidad" className="hover:text-slate-900 hover:underline">
              Privacidad
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
