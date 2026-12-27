'use client';

import Link from 'next/link';

export default function GlobalError({ reset }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">Algo salió mal</h1>
        <p className="mt-2 text-sm text-slate-600">
          Ocurrió un error inesperado al cargar esta pantalla. Puedes reintentar o volver al inicio.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Reintentar
          </button>
          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
