const TONES = {
  neutral: 'bg-surface-subtle text-ink-secondary border border-border-subtle',
  brand: 'bg-brand-soft text-brand-hover border border-brand-border',
  success: 'bg-success-bg text-success-ink border border-success-border',
  warning: 'bg-warning-bg text-warning-ink border border-warning-border',
  danger: 'bg-danger-bg text-danger-ink border border-danger-border',
  info: 'bg-info-bg text-info-ink border border-info-border',
  whatsapp: 'bg-whatsapp-soft text-whatsapp-hover border border-whatsapp-border',
  yape: 'bg-yape-soft text-yape-ink border border-yape-border',
};

const DOT_TONES = {
  neutral: 'bg-ink-muted',
  brand: 'bg-brand',
  success: 'bg-success-ink',
  warning: 'bg-warning-cta',
  danger: 'bg-danger-cta',
  info: 'bg-info-ink',
  whatsapp: 'bg-whatsapp',
  yape: 'bg-yape-ink',
};

export default function Badge({ tone = 'neutral', dot = false, className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-0.5 text-xs font-semibold leading-5 ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_TONES[tone] || DOT_TONES.neutral}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
