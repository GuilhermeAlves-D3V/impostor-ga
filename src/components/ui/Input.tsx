import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export function Input({
  label,
  hint,
  id,
  className = "",
  ...rest
}: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-xs font-medium text-[var(--ga-text-muted)]"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border-strong)] text-base text-[var(--ga-text)] placeholder:text-[var(--ga-text-muted)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ga-accent)]/60 focus-visible:border-[var(--ga-accent)] transition-colors ${className}`}
        {...rest}
      />
      {hint && (
        <span className="text-xs text-[var(--ga-text-muted)]">{hint}</span>
      )}
    </div>
  );
}
