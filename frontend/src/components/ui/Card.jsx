export const Card = ({ className = "", hoverable = false, ...props }) => {
  return (
    <div
      className={`rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] ${
        hoverable
          ? "transition-colors hover:border-[var(--color-border-hover)]"
          : ""
      } ${className}`}
      {...props}
    />
  );
};

export const CardHeader = ({ className = "", ...props }) => {
  return (
    <div
      className={`flex items-center justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4 ${className}`}
      {...props}
    />
  );
};

export const CardBody = ({ className = "", ...props }) => {
  return <div className={`p-5 ${className}`} {...props} />;
};

const badgeVariants = {
  neutral:
    "bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)]",
  primary: "bg-[var(--color-primary-muted)] text-[var(--color-primary)]",
  success: "bg-[var(--color-success-muted)] text-[var(--color-success)]",
  warning: "bg-[var(--color-warning-muted)] text-[var(--color-warning)]",
  danger: "bg-[var(--color-danger-muted)] text-[var(--color-danger)]",
};

export const Badge = ({ variant = "neutral", className = "", children }) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${badgeVariants[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const Avatar = ({ name = "", size = 36, className = "" }) => {
  const initial = name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <div
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-on-primary)] ${className}`}
    >
      {initial}
    </div>
  );
};
