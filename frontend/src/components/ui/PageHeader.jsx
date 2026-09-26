const PageHeader = ({ title, description, actions, icon: Icon }) => {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="mt-0.5 hidden h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] sm:flex">
            <Icon className="h-5 w-5 text-[var(--color-text-secondary)]" />
          </div>
        )}

        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text)] sm:text-2xl">
            {title}
          </h1>

          {description && (
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              {description}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </div>
  );
};

export default PageHeader;
