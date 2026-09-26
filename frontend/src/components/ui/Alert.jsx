import { AlertCircle, CheckCircle2, Info, XCircle } from "lucide-react";

const config = {
  error: {
    icon: XCircle,
    classes: "border-[var(--color-danger)]/25 bg-[var(--color-danger-muted)] text-[var(--color-danger)]",
  },
  success: {
    icon: CheckCircle2,
    classes: "border-[var(--color-success)]/25 bg-[var(--color-success-muted)] text-[var(--color-success)]",
  },
  warning: {
    icon: AlertCircle,
    classes: "border-[var(--color-warning)]/25 bg-[var(--color-warning-muted)] text-[var(--color-warning)]",
  },
  info: {
    icon: Info,
    classes: "border-[var(--color-primary)]/25 bg-[var(--color-primary-muted)] text-[var(--color-primary)]",
  },
};

const Alert = ({ variant = "info", title, children, action, className = "" }) => {
  const { icon: Icon, classes } = config[variant];

  return (
    <div
      className={`flex items-start gap-3 rounded-[var(--radius-md)] border px-4 py-3 text-sm ${classes} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />

      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="text-[13px] opacity-90">{children}</div>}
      </div>

      {action}
    </div>
  );
};

export default Alert;
