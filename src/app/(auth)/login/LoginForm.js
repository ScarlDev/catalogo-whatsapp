'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthShell from '@/components/ui/AuthShell';
import Alert from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FieldLabel, Input, PasswordInput } from '@/components/ui/FormField';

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
      {error && <Alert tone="danger">{error}</Alert>}

      <div>
        <FieldLabel htmlFor="email" required>
          Correo electrónico
        </FieldLabel>
        <Input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@negocio.pe"
          className="mt-1.5"
        />
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLabel htmlFor="password" required>
            Contraseña
          </FieldLabel>
          <Link
            href="/olvide-password"
            className="inline-flex min-h-9 items-center rounded-[8px] px-1 text-xs font-semibold text-brand-hover hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <PasswordInput
          id="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="mt-1"
        />
      </div>

      <Button type="submit" variant="primary" size="lg" fullWidth disabled={cargando}>
        {cargando ? 'Ingresando...' : 'Iniciar sesión'}
      </Button>
    </form>
  );
}

export default function LoginScreen() {
  return (
    <AuthShell
      title="Inicia sesión en tu panel"
      subtitle="Administra tus productos, disponibilidad y pedidos recibidos por WhatsApp."
      footer={
        <p>
          ¿Todavía no tienes catálogo?{' '}
          <Link
            href="/registro"
            className="inline-flex min-h-10 items-center font-semibold text-brand-hover hover:underline"
          >
            Crea el tuyo gratis (14 días)
          </Link>
        </p>
      }
    >
      <Suspense fallback={<div className="mt-6 text-sm text-ink-muted">Cargando...</div>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
