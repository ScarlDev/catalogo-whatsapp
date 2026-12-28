import Link from 'next/link';
import BrandMark from '@/components/ui/BrandMark';
import Badge from '@/components/ui/Badge';

export default function AuthShell({
  title,
  subtitle,
  badgeText = null,
  footer = null,
  children,
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <a href="#contenido-principal" className="skip-link">
        Ir al contenido principal
      </a>

      <header className="border-b border-border-subtle bg-surface/95">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-2 sm:max-w-lg sm:px-6">
          <BrandMark href="/" size="sm" />
          {badgeText ? (
            <Badge tone="brand">{badgeText}</Badge>
          ) : (
            <Link
              href="/tienda/el-buen-sabor"
              className="inline-flex min-h-11 items-center rounded-[10px] px-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              Ver tienda demo
            </Link>
          )}
        </div>
      </header>

      <main
        id="contenido-principal"
        className="mx-auto flex max-w-md flex-col px-4 py-7 sm:max-w-lg sm:px-6 sm:py-10"
      >
        <div className="surface-card p-5 sm:p-8">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{subtitle}</p>
          )}

          {children}
        </div>

        {footer && <div className="mt-5 text-center text-sm text-ink-secondary">{footer}</div>}
      </main>
    </div>
  );
}
