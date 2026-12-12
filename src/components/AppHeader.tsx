"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Layers, Moon, Sun } from "lucide-react";
import { GALogo } from "@/components/GALogo";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export function AppHeader() {
  const { theme, toggleTheme } = useTheme();
  const { firebaseUser } = useAuth();
  const pathname = usePathname();

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[var(--ga-radius)] text-xs font-medium transition-colors min-h-[38px] ${
      active
        ? "bg-[var(--ga-accent-soft)] text-[var(--ga-accent-soft-text)]"
        : "text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:bg-[var(--ga-surface-alt)]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[var(--ga-bg)]/95 backdrop-blur border-b border-[var(--ga-border)]">
      <div className="max-w-[540px] mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--ga-text)] hover:opacity-90 transition-opacity"
        >
          <GALogo size={28} />
          <div className="flex flex-col leading-none">
            <span className="font-mono-ga text-[10px] tracking-[0.14em] uppercase text-[var(--ga-accent)] font-semibold">
              GA · PARTY
            </span>
            <span className="font-display text-base font-bold tracking-tight">
              IMPOSTOR
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Navegação principal">
          {firebaseUser && (
            <>
              <Link
                href="/decks"
                className={navLinkClass(pathname === "/decks")}
                title="Baralhos Personalizados"
              >
                <Layers className="w-4 h-4" />
                <span className="hidden xs:inline sm:inline">Baralhos</span>
              </Link>
              <Link
                href="/stats"
                className={navLinkClass(pathname === "/stats")}
                title="Estatísticas e Perfil"
              >
                <BarChart3 className="w-4 h-4" />
                <span className="hidden xs:inline sm:inline">Perfil</span>
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"
            }
            className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--ga-radius)] border border-[var(--ga-border)] bg-[var(--ga-surface)] text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:border-[var(--ga-accent)] transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
