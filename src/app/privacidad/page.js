import Link from 'next/link';
import BrandMark from '@/components/ui/BrandMark';
import { IconArrowLeft } from '@/components/ui/Icons';

export const metadata = {
  title: 'Política de Privacidad — CatálogoWhatsApp',
  description: 'Cómo protegemos los datos de los comercios y clientes en CatálogoWhatsApp.',
};

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-2 sm:px-6">
          <BrandMark href="/" size="sm" />
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1 rounded-[8px] px-2 text-xs font-semibold text-ink-secondary hover:bg-surface-subtle hover:text-ink sm:text-sm"
          >
            <IconArrowLeft className="h-4 w-4" />
            <span>Inicio</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <article className="surface-card space-y-6 p-6 sm:p-8">
          <header className="border-b border-border-subtle pb-4">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Política de Privacidad
            </h1>
            <p className="mt-1 text-xs text-ink-muted">Última actualización: diciembre 2026</p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <h2 className="font-display text-base font-bold text-ink">1. Datos que recopilamos</h2>
            <p>
              De los <strong className="text-ink">comercios registrados</strong> recopilamos nombre
              del responsable, correo electrónico, contraseña cifrada, nombre comercial, número de
              WhatsApp y catálogo (productos, categorías y fotos). De los{' '}
              <strong className="text-ink">clientes finales</strong> que realizan un pedido
              recopilamos únicamente el nombre, teléfono y nota/dirección proporcionada para enviar
              su orden al comercio elegido.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <h2 className="font-display text-base font-bold text-ink">
              2. Finalidad y aislamiento
            </h2>
            <p>
              Usamos esta información exclusivamente para operar el catálogo, registrar el historial
              de pedidos del comercio correspondiente y brindar soporte técnico. Los datos de cada
              negocio están aislados y nunca se venden ni comparten con otros comercios.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <h2 className="font-display text-base font-bold text-ink">3. Seguridad y cookies</h2>
            <p>
              Las contraseñas se almacenan con hash seguro (
              <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-xs text-ink">
                bcryptjs
              </code>
              ) y las sesiones utilizan cookies{' '}
              <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-xs text-ink">
                HttpOnly
              </code>{' '}
              firmadas. El carrito del catálogo público se guarda localmente en tu navegador (
              <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-xs text-ink">
                localStorage
              </code>
              ) solo para recordar los productos seleccionados.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <h2 className="font-display text-base font-bold text-ink">4. Tus derechos</h2>
            <p>
              Puedes actualizar los datos de tu negocio desde el panel en cualquier momento o
              solicitar la eliminación total de tu cuenta y datos asociados contactando a soporte.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
