import Link from 'next/link';

export const metadata = {
  title: 'Política de Privacidad — CatálogoWhatsApp',
  description: 'Cómo protegemos los datos de los comercios y clientes en CatálogoWhatsApp.',
};

export default function PrivacidadPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-sm font-semibold text-emerald-700 hover:underline">
        ← Volver al inicio
      </Link>

      <article className="mt-4 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <header>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Política de Privacidad
          </h1>
          <p className="mt-1 text-xs text-slate-500">Última actualización: diciembre 2026</p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">1. Datos que recopilamos</h2>
          <p>
            De los <strong>comercios registrados</strong> recopilamos nombre del responsable, correo
            electrónico, contraseña cifrada, nombre comercial, número de WhatsApp y catálogo
            (productos, categorías y fotos). De los <strong>clientes finales</strong> que realizan un
            pedido recopilamos únicamente el nombre, teléfono y nota/dirección proporcionada para
            enviar su orden al comercio elegido.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">2. Finalidad y aislamiento</h2>
          <p>
            Usamos esta información exclusivamente para operar el catálogo, registrar el historial
            de pedidos del comercio correspondiente y brindar soporte técnico. Los datos de cada
            negocio están aislados y nunca se venden ni comparten con otros comercios.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">3. Seguridad y cookies</h2>
          <p>
            Las contraseñas se almacenan con hash seguro (<code>bcryptjs</code>) y las sesiones
            utilizan cookies <code>HttpOnly</code> firmadas. El carrito del catálogo público se
            guarda localmente en tu navegador (<code>localStorage</code>) solo para recordar los
            productos seleccionados.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-bold text-slate-900">4. Tus derechos</h2>
          <p>
            Puedes actualizar los datos de tu negocio desde el panel en cualquier momento o
            solicitar la eliminación total de tu cuenta y datos asociados contactando a soporte.
          </p>
        </section>
      </article>
    </main>
  );
}
