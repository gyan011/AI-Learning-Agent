const baseFieldClasses =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-subtle)] text-[var(--color-text)] outline-none transition-colors placeholder:text-[var(--color-text-faint)] focus:border-[var(--color-primary)] disabled:opacity-50";

export const Field = ({ label, hint, error, htmlFor, children }) => {
  return (
    <div>
      {label && (
        <label
          htmlFor={htmlFor}
          className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]"
        >
          {label}
        </label>
      )}

      {children}

      {error ? (
        <p className="mt-1.5 text-xs text-[var(--color-danger)]">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
};

const Input = ({ icon: Icon, iconRight, error, className = "", ...props }) => {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-faint)]" />
      )}

      <input
        className={`${baseFieldClasses} h-10 px-3.5 text-sm ${
          Icon ? "pl-10" : ""
        } ${iconRight ? "pr-10" : ""} ${
          error ? "border-[var(--color-danger)]/50" : ""
        } ${className}`}
        {...props}
      />

      {iconRight && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          {iconRight}
        </div>
      )}
    </div>
  );
};

export const Textarea = ({ error, className = "", ...props }) => {
  return (
    <textarea
      className={`${baseFieldClasses} resize-none p-3.5 text-sm leading-6 ${
        error ? "border-[var(--color-danger)]/50" : ""
      } ${className}`}
      {...props}
    />
  );
};

export default Input;
