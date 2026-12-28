import Link from 'next/link';

const VARIANT_CLASSES = {
  primary:
    'bg-brand text-white shadow-xs hover:bg-brand-hover active:bg-brand-active',
  whatsapp:
    'bg-whatsapp text-white shadow-xs hover:bg-whatsapp-hover active:bg-whatsapp-active',
  secondary:
    'border border-border-control bg-surface text-ink hover:bg-surface-subtle active:bg-surface-hover',
  subtle:
    'border border-border-subtle bg-surface-subtle text-ink hover:bg-surface-hover',
  ghost:
    'text-ink-secondary hover:bg-surface-subtle hover:text-ink',
  ink:
    'bg-ink text-white shadow-xs hover:bg-ink/90',
  warning:
    'bg-warning-cta text-white shadow-xs hover:bg-warning-cta-hover',
  danger:
    'bg-danger-cta text-white shadow-xs hover:bg-danger-cta-hover',
  'danger-outline':
    'border border-danger-border bg-danger-bg text-danger-ink hover:bg-danger-border/40',
};

const SIZE_CLASSES = {
  sm: 'min-h-10 px-3.5 py-2 text-xs sm:text-sm gap-1.5',
  md: 'min-h-11 px-4 py-2.5 text-sm gap-2',
  lg: 'min-h-12 px-5 py-3 text-base gap-2',
};

export function buttonClasses({ variant = 'primary', size = 'md', fullWidth = false, className = '' } = {}) {
  return [
    'inline-flex items-center justify-center rounded-[10px] font-semibold transition-colors duration-150 cursor-pointer select-none text-center',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    fullWidth ? 'w-full whitespace-normal' : 'whitespace-nowrap',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  external = false,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...props
}) {
  const cls = buttonClasses({ variant, size, fullWidth, className });

  if (external) {
    return (
      <a href={href} className={cls} {...props}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={cls} {...props}>
      {children}
    </Link>
  );
}
