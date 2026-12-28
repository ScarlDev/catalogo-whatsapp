export default function EmptyState({ title, description, action = null, className = '' }) {
  return (
    <div
      className={`rounded-[14px] border border-dashed border-border-control/70 bg-surface px-6 py-10 text-center ${className}`}
    >
      <p className="font-display text-base font-bold text-ink">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-ink-secondary">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
