'use client';

import { useState } from 'react';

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
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-base font-bold text-slate-900">Seguridad de tu cuenta</h2>
      <p className="mt-0.5 text-xs text-slate-500">
        Cambia tu contraseña cuando quieras. Al actualizarla, las sesiones abiertas en otros
        dispositivos se cerrarán automáticamente.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
        {mensaje && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {mensaje}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="passwordActual" className="block text-sm font-medium text-slate-700">
            Contraseña actual
          </label>
          <input
            id="passwordActual"
            type="password"
            required
            autoComplete="current-password"
            value={passwordActual}
            onChange={(e) => setPasswordActual(e.target.value)}
            placeholder="••••••••"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          />
          {erroresCampo.passwordActual && (
            <p className="mt-1 text-xs text-red-600">{erroresCampo.passwordActual}</p>
          )}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="passwordNueva" className="block text-sm font-medium text-slate-700">
              Nueva contraseña
            </label>
            <input
              id="passwordNueva"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={passwordNueva}
              onChange={(e) => setPasswordNueva(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
            />
            {erroresCampo.passwordNueva && (
              <p className="mt-1 text-xs text-red-600">{erroresCampo.passwordNueva}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirmarPasswordNueva" className="block text-sm font-medium text-slate-700">
              Repite la nueva contraseña
            </label>
            <input
              id="confirmarPasswordNueva"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              placeholder="Repite la contraseña"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={guardando}
          className="w-full rounded-xl border border-slate-300 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 sm:w-auto"
        >
          {guardando ? 'Actualizando...' : 'Actualizar contraseña'}
        </button>
      </form>
    </section>
  );
}
