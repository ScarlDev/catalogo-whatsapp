import BrandMark from '@/components/ui/BrandMark';
import { ButtonLink } from '@/components/ui/Button';

export default function TiendaNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-lg items-center justify-center px-4 py-2.5">
          <BrandMark href="/" size="sm" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-10 text-center">
        <div className="surface-card w-full p-7 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">Enlace no encontrado</p>
          <h1 className="font-display mt-2 text-2xl font-bold text-ink">Catálogo no encontrado</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            No encontramos una tienda activa con esta dirección. Verifica que el enlace esté bien escrito.
          </p>
          <ButtonLink href="/" variant="primary" size="md" fullWidth className="mt-6">
            Ir al inicio
          </ButtonLink>
        </div>
      </main>
    </div>
  );
}
