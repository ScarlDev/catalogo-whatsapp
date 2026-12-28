'use client';

import { useEffect, useId, useRef } from 'react';
import { IconClose } from '@/components/ui/Icons';

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  variant = 'sheet',
  maxWidthClass = 'max-w-lg',
  hideHeader = false,
  ariaLabel,
  bodyClassName = '',
  footer = null,
  children,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  // Mantiene siempre la referencia más reciente sin re-ejecutar el efecto de foco
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = requestAnimationFrame(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusable = container.querySelector(
        'input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      );
      if (focusable) {
        focusable.focus({ preventScroll: true });
      } else {
        container.focus({ preventScroll: true });
      }
    });

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const nodes = dialogRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  const isSheet = variant === 'sheet';

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-ink/55 ${
        isSheet ? 'items-end sm:items-center sm:p-4' : 'items-center p-4'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current?.();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={!hideHeader && title ? titleId : undefined}
        aria-label={hideHeader || !title ? ariaLabel : undefined}
        tabIndex={-1}
        className={`relative flex max-h-[92dvh] w-full flex-col ${maxWidthClass} overflow-hidden bg-surface shadow-2xl focus:outline-none ${
          isSheet ? 'rounded-t-2xl sm:rounded-2xl' : 'rounded-2xl'
        }`}
      >
        {isSheet && (
          <div className="flex shrink-0 justify-center pt-2.5 sm:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-border-subtle" />
          </div>
        )}

        {!hideHeader && (
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border-subtle bg-surface px-5 py-3.5 sm:px-6 sm:py-4">
            <div className="min-w-0">
              <h2 id={titleId} className="font-display text-lg font-bold text-ink">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={() => onCloseRef.current?.()}
                aria-label="Cerrar ventana"
                className="-mr-1.5 -mt-1.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
              >
                <IconClose className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        <div
          className={`min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 ${
            footer ? '' : 'pb-safe'
          } ${bodyClassName}`}
        >
          {children}
        </div>

        {footer && (
          <div className="pb-safe shrink-0 border-t border-border-subtle bg-surface px-5 pt-3 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
