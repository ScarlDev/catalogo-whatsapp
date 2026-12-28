'use client';

export default function Switch({
  checked,
  onChange,
  disabled = false,
  label,
  description,
  id,
  className = '',
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex min-h-11 items-center gap-2 rounded-[10px] text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 ${
          checked
            ? 'border-success-ink bg-success-ink'
            : 'border-border-control bg-surface-subtle'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-150 ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </span>
      {(label || description) && (
        <span className="min-w-0">
          {label && (
            <span className="block whitespace-nowrap text-xs font-semibold leading-tight text-ink sm:text-sm">
              {label}
            </span>
          )}
          {description && (
            <span className="mt-0.5 block text-xs leading-snug text-ink-muted">
              {description}
            </span>
          )}
        </span>
      )}
    </button>
  );
}
