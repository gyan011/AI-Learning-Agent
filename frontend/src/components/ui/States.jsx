export const EmptyState = ({ icon: Icon, title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-hover)]">
          <Icon className="h-5 w-5 text-[var(--color-text-muted)]" />
        </div>
      )}

      <h3 className="text-sm font-medium text-[var(--color-text)]">
        {title}
      </h3>

      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-[var(--color-text-muted)]">
          {description}
        </p>
      )}

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};

export const Skeleton = ({ className = "" }) => {
  return (
    <div
      className={`animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-surface-hover)] ${className}`}
    />
  );
};

export const ProgressBar = ({ value = 0, className = "" }) => {
  const safeValue = Math.min(100, Math.max(0, value));

  return (
    <div
      className={`h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-hover)] ${className}`}
    >
      <div
        className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-500"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
};

export const Dot = ({ tone = "muted", className = "" }) => {
  const tones = {
    muted: "bg-[var(--color-text-faint)]",
    success: "bg-[var(--color-success)]",
    warning: "bg-[var(--color-warning)]",
    danger: "bg-[var(--color-danger)]",
    primary: "bg-[var(--color-primary)]",
  };

  return (
    <span
      className={`h-1.5 w-1.5 shrink-0 rounded-full ${tones[tone]} ${className}`}
    />
  );
};
