interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="w-full min-h-[48px] flex items-center justify-between gap-3 py-2.5 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-[var(--ga-radius)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ga-accent)]"
    >
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-[var(--ga-text)]">{label}</div>
        {description && (
          <div className="text-xs text-[var(--ga-text-muted)] mt-0.5">
            {description}
          </div>
        )}
      </div>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? "bg-[var(--ga-accent-solid)] border-[var(--ga-accent-solid)]"
            : "bg-[var(--ga-surface-alt)] border-[var(--ga-border-strong)]"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}
