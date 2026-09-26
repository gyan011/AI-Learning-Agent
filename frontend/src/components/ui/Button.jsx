import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

const variantClasses = {
  primary:
    "bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] active:bg-[var(--color-primary-active)] disabled:opacity-50",
  secondary:
    "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-hover)] disabled:opacity-50",
  ghost:
    "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] disabled:opacity-50",
  danger:
    "border border-[var(--color-danger)]/25 bg-[var(--color-danger-muted)] text-[var(--color-danger)] hover:bg-[var(--color-danger)]/20 disabled:opacity-50",
};

const sizeClasses = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

/**
 * Shared button. Renders a <Link> when `to` is provided, otherwise a
 * native <button>. Keep every clickable action in the app going through
 * this component so hover/focus/disabled states stay consistent.
 */
const Button = ({
  as,
  to,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon: Icon,
  iconRight: IconRight,
  className = "",
  children,
  ...props
}) => {
  const classes = `inline-flex shrink-0 items-center justify-center rounded-[var(--radius-md)] font-medium transition-colors focus-ring ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  const content = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        Icon && <Icon className="h-4 w-4" />
      )}
      {children}
      {!loading && IconRight && <IconRight className="h-4 w-4" />}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }

  return (
    <button
      className={classes}
      disabled={disabled || loading}
      {...props}
    >
      {content}
    </button>
  );
};

export default Button;
