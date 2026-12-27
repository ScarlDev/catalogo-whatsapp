'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'No se pudo iniciar sesión.');
        return;
      }

      const destinoSeguro =
        nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : null;

      if (data.usuario?.rol === 'superadmin') {
        router.push(destinoSeguro || '/admin');
      } else {
        router.push(destinoSeguro && !destinoSeguro.startsWith('/admin') ? destinoSeguro : '/panel');
      }
      router.refresh();
    } catch {
      setError('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setCargando(false);
    }
  }

  return (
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

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Contraseña
          </label>
          <Link
            href="/olvide-password"
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
        />
      </div>

      <button
        type="submit"
        disabled={cargando}
        className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {cargando ? 'Ingresando...' : 'Iniciar sesión'}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <Link href="/" className="text-sm font-semibold text-emerald-700">
          CatálogoWhatsApp
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Inicia sesión en tu panel</h1>
        <p className="mt-1 text-sm text-slate-600">
          Administra tus productos, precios y pedidos recibidos por WhatsApp.
        </p>

        <Suspense fallback={<div className="mt-6 text-sm text-slate-500">Cargando...</div>}>
          <LoginForm />
        </Suspense>

        <p className="mt-6 text-center text-sm text-slate-600">
          ¿Todavía no tienes catálogo?{' '}
          <Link href="/registro" className="font-semibold text-emerald-700 hover:underline">
            Crea el tuyo gratis (14 días)
          </Link>
        </p>
      </div>
    </main>
  );
}
