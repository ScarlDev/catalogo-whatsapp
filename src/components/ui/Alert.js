const ALERT_STYLES = {
  danger: 'border-danger-border bg-danger-bg text-danger-ink',
  warning: 'border-warning-border bg-warning-bg text-warning-ink',
  success: 'border-success-border bg-success-bg text-success-ink',
  info: 'border-info-border bg-info-bg text-info-ink',
};

export default function Alert({ tone = 'info', role, className = '', children }) {
  const effectiveRole = role || (tone === 'danger' || tone === 'warning' ? 'alert' : 'status');
  return (
    <div
      role={effectiveRole}
      aria-live={effectiveRole === 'alert' ? 'assertive' : 'polite'}
      className={`rounded-[10px] border px-4 py-3 text-sm leading-relaxed ${
        ALERT_STYLES[tone] || ALERT_STYLES.info
      } ${className}`}
    >
      {children}
    </div>
  );
}
