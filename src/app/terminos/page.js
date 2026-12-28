import Link from 'next/link';
import BrandMark from '@/components/ui/BrandMark';
import { IconArrowLeft } from '@/components/ui/Icons';

export const metadata = {
  title: 'Términos y Condiciones — CatálogoWhatsApp',
  description: 'Condiciones de uso del servicio CatálogoWhatsApp.',
};

export default function TerminosPage() {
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
              Términos y Condiciones de Uso
            </h1>
            <p className="mt-1 text-xs text-ink-muted">Última actualización: diciembre 2026</p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <h2 className="font-display text-base font-bold text-ink">1. Naturaleza del servicio</h2>
            <p>
              <strong className="text-ink">CatálogoWhatsApp</strong> es una herramienta tecnológica
              que permite a comercios y emprendimientos publicar su catálogo de productos y recibir
              pedidos estructurados en su propio WhatsApp. No somos intermediarios de pago, no
              cobramos comisiones por venta ni participamos en la entrega de los productos ofrecidos
              por cada negocio.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <h2 className="font-display text-base font-bold text-ink">
              2. Prueba gratis y suscripción
            </h2>
            <p>
              Cada negocio nuevo recibe <strong className="text-ink">14 días de prueba gratuita</strong>{' '}
              sin tarjeta de crédito. Al finalizar el periodo de prueba, el catálogo público se
              pausa automáticamente sin eliminar tus productos ni tu historial de pedidos. Puedes
              activarlo o renovarlo mensualmente mediante pago por Yape, Plin o los medios
              habilitados por soporte.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <h2 className="font-display text-base font-bold text-ink">
              3. Responsabilidad del comercio
            </h2>
            <p>
              El dueño de cada tienda es el único responsable por la veracidad de los precios,
              disponibilidad, fotografías, atención al cliente, cobro y entrega de sus pedidos, así
              como de cumplir la normativa aplicable en su país. Está prohibido publicar productos o
              servicios ilícitos.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <h2 className="font-display text-base font-bold text-ink">4. Cancelación y datos</h2>
            <p>
              Puedes dejar de usar el servicio en cualquier momento sin penalidades ni renovaciones
              automáticas forzosas. Para solicitar la eliminación definitiva de tu cuenta y sus
              datos, escríbenos por el canal oficial de soporte.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
