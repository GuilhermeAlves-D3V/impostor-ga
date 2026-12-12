import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  accent?: boolean;
}

export function Card({ children, className = "", accent = false }: CardProps) {
  return (
    <section
      className={`rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border p-4 ${
        accent
          ? "border-[var(--ga-accent)]"
          : "border-[var(--ga-border)]"
      } ${className}`}
    >
      {children}
    </section>
  );
}

export function CardTitle({
  children,
  subtitle,
}: {
  children: ReactNode;
  subtitle?: string;
}) {
  return (
    <div className="mb-3">
      <h2 className="font-display text-base font-bold text-[var(--ga-text)]">
        {children}
      </h2>
      {subtitle && (
        <p className="text-xs text-[var(--ga-text-muted)] mt-0.5">{subtitle}</p>
      )}
    </div>
  );
}
