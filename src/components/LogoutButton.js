'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { IconLogout } from '@/components/ui/Icons';

export default function LogoutButton({ className = '', compact = false }) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);

  async function handleLogout() {
    setCargando(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } finally {
      setCargando(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={cargando}
      aria-label={compact ? 'Cerrar sesión' : undefined}
      title="Cerrar sesión"
      className={
        className ||
        'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-border-control bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle disabled:opacity-50'
      }
    >
      <IconLogout className="h-4 w-4 shrink-0" />
      {compact ? (
        <span>{cargando ? '...' : 'Salir'}</span>
      ) : (
        <span>{cargando ? 'Saliendo...' : 'Cerrar sesión'}</span>
      )}
    </button>
  );
}
