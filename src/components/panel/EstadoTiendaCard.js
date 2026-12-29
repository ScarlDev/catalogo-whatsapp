'use client';

import { useState } from 'react';
import Badge from '@/components/ui/Badge';
import Switch from '@/components/ui/Switch';

export default function EstadoTiendaCard({ abiertoInicial = true, horarioTexto = '' }) {
  const [abierto, setAbierto] = useState(Boolean(abiertoInicial));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  async function cambiarEstado(nuevoValor) {
    if (guardando) return;
    setError('');
    setGuardando(true);
    setAbierto(nuevoValor);

    try {
      const res = await fetch('/api/privado/negocio', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ abiertoAhora: nuevoValor }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAbierto(!nuevoValor);
        setError(data.error || 'No se pudo cambiar el estado del local.');
      }
    } catch {
      setAbierto(!nuevoValor);
      setError('Error de conexión al actualizar el estado.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="surface-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-sm font-bold text-ink sm:text-base">
              Recepción de pedidos
            </h2>
            <Badge tone={abierto ? 'success' : 'warning'} dot>
              {abierto ? 'Abierto ahora' : 'Cerrado'}
            </Badge>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            {abierto
              ? 'Tus clientes pueden armar su pedido y enviarlo a tu WhatsApp.'
              : 'Tu carta sigue visible, pero los pedidos están pausados hasta que vuelvas a abrir.'}
            {horarioTexto ? ` Horario: ${horarioTexto}.` : ''}
          </p>
        </div>

        <Switch
          id="switch-abierto-ahora"
          checked={abierto}
          disabled={guardando}
          onChange={cambiarEstado}
          label={abierto ? 'Abierto' : 'Cerrado'}
          className="shrink-0"
        />
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-danger-ink">
          {error}
        </p>
      )}
    </section>
  );
}
