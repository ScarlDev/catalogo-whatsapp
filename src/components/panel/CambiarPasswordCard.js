'use client';

import { useState } from 'react';
import Alert from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FieldError, FieldLabel, PasswordInput } from '@/components/ui/FormField';

export default function CambiarPasswordCard() {
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [erroresCampo, setErroresCampo] = useState({});

  async function handleSubmit(e) {
    e.preventDefault();
    setMensaje('');
    setError('');
    setErroresCampo({});

    if (passwordNueva !== confirmar) {
      setError('Las contraseñas nuevas no coinciden.');
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch('/api/auth/cambiar-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passwordActual, passwordNueva }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo cambiar la contraseña.');
        if (data.errores) setErroresCampo(data.errores);
        return;
      }

      setPasswordActual('');
      setPasswordNueva('');
      setConfirmar('');
      setMensaje(
        data.message ||
          'Contraseña actualizada correctamente. Se cerraron sesiones en otros dispositivos.'
      );
    } catch {
      setError('Error de conexión. Inténtalo nuevamente.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="surface-card p-5">
      <div className="border-b border-border-subtle pb-3">
        <h2 className="font-display text-base font-bold text-ink">Seguridad de tu cuenta</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Al cambiar tu contraseña, las sesiones abiertas en otros dispositivos se cerrarán
          automáticamente.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {mensaje && <Alert tone="success">{mensaje}</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}

        <div>
          <FieldLabel htmlFor="passwordActual" required>
            Contraseña actual
          </FieldLabel>
          <PasswordInput
            id="passwordActual"
            required
            autoComplete="current-password"
            value={passwordActual}
            onChange={(e) => setPasswordActual(e.target.value)}
            placeholder="••••••••"
            error={Boolean(erroresCampo.passwordActual)}
            aria-describedby={erroresCampo.passwordActual ? 'err-passwordActual' : undefined}
            className="mt-1.5"
          />
          <FieldError id="err-passwordActual">{erroresCampo.passwordActual}</FieldError>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="passwordNueva" required>
              Nueva contraseña
            </FieldLabel>
            <PasswordInput
              id="passwordNueva"
              required
              minLength={8}
              autoComplete="new-password"
              value={passwordNueva}
              onChange={(e) => setPasswordNueva(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              error={Boolean(erroresCampo.passwordNueva)}
              aria-describedby={erroresCampo.passwordNueva ? 'err-passwordNueva' : undefined}
              className="mt-1.5"
            />
            <FieldError id="err-passwordNueva">{erroresCampo.passwordNueva}</FieldError>
          </div>

          <div>
            <FieldLabel htmlFor="confirmarPasswordNueva" required>
              Repite la nueva contraseña
            </FieldLabel>
            <PasswordInput
              id="confirmarPasswordNueva"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              placeholder="Repite tu contraseña"
              className="mt-1.5"
            />
          </div>
        </div>

        <div className="pt-1">
          <Button
            type="submit"
            variant="ink"
            size="lg"
            disabled={guardando}
            className="w-full sm:w-auto"
          >
            {guardando ? 'Actualizando...' : 'Actualizar contraseña'}
          </Button>
        </div>
      </form>
    </section>
  );
}
