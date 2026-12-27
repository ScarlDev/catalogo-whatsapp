import Link from 'next/link';

export const metadata = {
  title: 'Términos y Condiciones — CatálogoWhatsApp',
  description: 'Condiciones de uso del servicio CatálogoWhatsApp.',
};

export default function TerminosPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-sm font-semibold text-emerald-700 hover:underline">
        ← Volver al inicio
      </Link>

      <article className="mt-4 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <header>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Términos y Condiciones de Uso
          </h1>
          <p className="mt-1 text-xs text-slate-500">Última actualización: diciembre 2026</p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">1. Naturaleza del servicio</h2>
          <p>
            <strong>CatálogoWhatsApp</strong> es una herramienta tecnológica que permite a comercios
            y emprendimientos publicar su catálogo de productos y recibir pedidos estructurados en
            su propio WhatsApp. No somos intermediarios de pago, no cobramos comisiones por venta ni
            participamos en la entrega de los productos ofrecidos por cada negocio.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">2. Prueba gratis y suscripción</h2>
          <p>
            Cada negocio nuevo recibe <strong>14 días de prueba gratuita</strong> sin tarjeta de
            crédito. Al finalizar el periodo de prueba, el catálogo público se pausa automáticamente
            sin eliminar tus productos ni tu historial de pedidos. Puedes activarlo o renovarlo
            mensualmente mediante pago por Yape, Plin o los medios habilitados por soporte.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">3. Responsabilidad del comercio</h2>
          <p>
            El dueño de cada tienda es el único responsable por la veracidad de los precios,
            disponibilidad, fotografías, atención al cliente, cobro y entrega de sus pedidos, así
            como de cumplir la normativa aplicable en su país. Está prohibido publicar productos o
            servicios ilícitos.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">4. Cancelación y datos</h2>
          <p>
            Puedes dejar de usar el servicio en cualquier momento sin penalidades ni renovaciones
            automáticas forzosas. Para solicitar la eliminación definitiva de tu cuenta y sus datos,
            escríbenos por el canal oficial de soporte.
          </p>
        </section>
      </article>
    </main>
  );
}
