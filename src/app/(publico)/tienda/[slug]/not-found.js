import Link from 'next/link';

export default function TiendaNotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">Catálogo no encontrado</h1>
        <p className="mt-2 text-sm text-slate-600">
          No encontramos una tienda activa con este enlace. Verifica que la dirección esté bien
          escrita.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
