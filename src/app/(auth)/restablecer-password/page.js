'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AuthShell from '@/components/ui/AuthShell';
import Alert from '@/components/ui/Alert';
import { Button, ButtonLink } from '@/components/ui/Button';
import { FieldLabel, PasswordInput } from '@/components/ui/FormField';

function RestablecerForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [tokenInvalido, setTokenInvalido] = useState(false);
  const [cargando, setCargando] = useState(false);

  if (!token) {
    return (
      <div className="mt-6 space-y-4">
        <Alert tone="danger">El enlace de recuperación está incompleto o es inválido.</Alert>
        <ButtonLink href="/olvide-password" variant="primary" size="lg" fullWidth>
          Solicitar un nuevo enlace
        </ButtonLink>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setTokenInvalido(false);

    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setCargando(true);
    try {
      const res = await fetch('/api/auth/restablecer-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'No se pudo actualizar la contraseña.');
        if (res.status === 400 || res.status === 410 || /enlace|token|expir|usado|inválid/i.test(data.error || '')) {
          setTokenInvalido(true);
        }
        return;
      }

      setMensaje(data.message || 'Contraseña actualizada correctamente.');
    } catch {
      setError('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setCargando(false);
    }
  }

  if (mensaje) {
    return (
      <div className="mt-6 space-y-4">
        <Alert tone="success">{mensaje}</Alert>
        <ButtonLink href="/login" variant="primary" size="lg" fullWidth>
          Iniciar sesión ahora
        </ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {error && (
        <div className="space-y-3">
          <Alert tone="danger">{error}</Alert>
          {tokenInvalido && (
            <ButtonLink href="/olvide-password" variant="secondary" size="md" fullWidth>
              Solicitar un nuevo enlace
            </ButtonLink>
          )}
        </div>
      )}

      <div>
        <FieldLabel htmlFor="password" required>
          Nueva contraseña
        </FieldLabel>
        <PasswordInput
          id="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mínimo 8 caracteres"
          className="mt-1.5"
        />
      </div>

      <div>
        <FieldLabel htmlFor="confirmarPassword" required>
          Repite la nueva contraseña
        </FieldLabel>
        <PasswordInput
          id="confirmarPassword"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirmarPassword}
          onChange={(e) => setConfirmarPassword(e.target.value)}
          placeholder="Repite tu contraseña"
          className="mt-1.5"
        />
      </div>

      <Button type="submit" variant="primary" size="lg" fullWidth disabled={cargando}>
        {cargando ? 'Guardando...' : 'Guardar nueva contraseña'}
      </Button>
    </form>
  );
}

export default function RestablecerPasswordPage() {
  return (
    <AuthShell
      title="Crea una nueva contraseña"
      subtitle="Elige una contraseña segura de al menos 8 caracteres."
    >
      <Suspense fallback={<div className="mt-6 text-sm text-ink-muted">Cargando...</div>}>
        <RestablecerForm />
      </Suspense>
    </AuthShell>
  );
}
