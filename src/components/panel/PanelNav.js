'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';
import { BrandIcon } from '@/components/ui/BrandMark';
import {
  IconExternalLink,
  IconHome,
  IconOrders,
  IconProducts,
  IconStore,
} from '@/components/ui/Icons';

const NAV_ITEMS = [
  { href: '/panel', label: 'Inicio', exact: true, Icon: IconHome },
  { href: '/panel/productos', label: 'Productos', Icon: IconProducts },
  { href: '/panel/pedidos', label: 'Pedidos', Icon: IconOrders },
  { href: '/panel/configuracion', label: 'Tienda', Icon: IconStore },
];

export default function PanelNav({ nombreNegocio, slug }) {
  const pathname = usePathname();

  function isActive(item) {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/panel"
              className="inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-[10px]"
            >
              <BrandIcon className="h-8 w-8" />
              <div className="min-w-0">
                <span className="font-display block truncate text-[15px] font-bold leading-tight text-ink sm:text-base">
                  {nombreNegocio}
                </span>
                <span className="block truncate font-mono text-[11px] leading-tight text-ink-muted">
                  /tienda/{slug}
                </span>
              </div>
            </Link>
          </div>

          <nav aria-label="Navegación del panel" className="hidden items-center gap-1 sm:flex">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item);
              const ItemIcon = item.Icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-3 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-brand-soft text-brand-hover'
                      : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                  }`}
                >
                  <ItemIcon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href={`/tienda/${slug}`}
              target="_blank"
              className="inline-flex min-h-10 items-center gap-1 rounded-[10px] border border-border-control bg-surface px-2.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle sm:gap-1.5 sm:px-3 sm:text-sm"
            >
              <span className="sm:hidden">Tienda</span>
              <span className="hidden sm:inline">Ver tienda</span>
              <IconExternalLink className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
            </Link>

            <LogoutButton
              compact
              className="inline-flex min-h-10 items-center justify-center gap-1 rounded-[10px] border border-border-subtle bg-surface-subtle px-2.5 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink disabled:opacity-50 sm:gap-1.5 sm:px-3 sm:text-sm"
            />
          </div>
        </div>
      </header>

      {/* Navegación inferior fija en celular con soporte de safe-area */}
      <nav
        aria-label="Navegación principal móvil"
        className="pb-safe-nav fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface/98 shadow-[0_-2px_10px_rgb(28_25_23/0.06)] backdrop-blur sm:hidden"
      >
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const ItemIcon = item.Icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? 'text-brand-hover' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-brand"
                  />
                )}
                <ItemIcon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
