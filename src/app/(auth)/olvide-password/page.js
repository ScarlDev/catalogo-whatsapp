'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function OlvidePasswordPage() {
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);

    try {
      const res = await fetch('/api/auth/olvide-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'No se pudo procesar tu solicitud.');
        return;
      }

      setMensaje(
        data.message ||
          'Si el correo está registrado, enviamos un enlace para restablecer tu contraseña.'
      );
      setEmail('');
    } catch {
      setError('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <Link href="/" className="text-sm font-semibold text-emerald-700">
          CatálogoWhatsApp
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Recuperar contraseña</h1>
        <p className="mt-1 text-sm text-slate-600">
          Ingresa tu correo y te enviaremos un enlace válido por 60 minutos para crear una nueva
          contraseña.
        </p>

        {mensaje ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {mensaje}
            </div>
            <Link
              href="/login"
              className="block w-full rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Volver a iniciar sesión
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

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
                placeholder="tu@negocio.pe"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {cargando ? 'Enviando enlace...' : 'Enviar enlace de recuperación'}
            </button>
          </form>
        )}

        {!mensaje && (
          <p className="mt-6 text-center text-sm text-slate-600">
            <Link href="/login" className="font-medium text-emerald-700 hover:underline">
              Volver a iniciar sesión
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
