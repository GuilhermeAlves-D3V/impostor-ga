import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
type ButtonSize = "md" | "lg" | "sm";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--ga-accent-solid)] text-[var(--ga-accent-text)] hover:bg-[var(--ga-accent-solid-hover)] border border-transparent",
  secondary:
    "bg-[var(--ga-surface-alt)] text-[var(--ga-text)] border border-[var(--ga-border-strong)] hover:border-[var(--ga-accent)]",
  danger:
    "bg-[var(--ga-danger-solid)] text-white hover:opacity-90 border border-transparent",
  ghost:
    "bg-transparent text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:bg-[var(--ga-surface-alt)] border border-transparent",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-3.5 py-2 text-xs",
  md: "min-h-[48px] px-4 py-2.5 text-sm",
  lg: "min-h-[54px] px-5 py-3 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 font-semibold rounded-[var(--ga-radius)] transition-colors cursor-pointer active:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ga-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ga-bg)] ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
