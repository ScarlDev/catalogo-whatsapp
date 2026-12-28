'use client';

import { useState } from 'react';
import Link from 'next/link';
import AuthShell from '@/components/ui/AuthShell';
import Alert from '@/components/ui/Alert';
import { Button, ButtonLink } from '@/components/ui/Button';
import { FieldLabel, Input } from '@/components/ui/FormField';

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
    <AuthShell
      title="Recuperar contraseña"
      subtitle="Ingresa tu correo y te enviaremos un enlace válido por 60 minutos para crear una nueva contraseña."
      footer={
        !mensaje && (
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center font-semibold text-brand-hover hover:underline"
          >
            Volver a iniciar sesión
          </Link>
        )
      }
    >
      {mensaje ? (
        <div className="mt-6 space-y-4">
          <Alert tone="success">{mensaje}</Alert>
          <ButtonLink href="/login" variant="primary" size="lg" fullWidth>
            Volver a iniciar sesión
          </ButtonLink>
        </div>
      ) : (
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

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={cargando}>
            {cargando ? 'Enviando enlace...' : 'Enviar enlace de recuperación'}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
