'use client';

import BrandMark from '@/components/ui/BrandMark';
import { Button, ButtonLink } from '@/components/ui/Button';

export default function GlobalError({ reset }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-lg items-center justify-center px-4 py-2.5">
          <BrandMark href="/" size="sm" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-10 text-center">
        <div className="surface-card w-full p-7 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-danger-ink">
            Error inesperado
          </p>
          <h1 className="font-display mt-2 text-2xl font-bold text-ink">Algo salió mal</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Ocurrió un problema al cargar esta pantalla. Puedes reintentar o volver al inicio.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button type="button" variant="primary" size="md" onClick={() => reset()}>
              Reintentar
            </Button>
            <ButtonLink href="/" variant="secondary" size="md">
              Ir al inicio
            </ButtonLink>
          </div>
        </div>
      </main>
    </div>
  );
}
