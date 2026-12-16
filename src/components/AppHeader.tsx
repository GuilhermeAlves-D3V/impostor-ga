"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Layers, Moon, Sun } from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { GALogo } from "@/components/GALogo";
import { usePwaInstall } from "@/components/PwaManager";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export function AppHeader() {
  const { theme, toggleTheme } = useTheme();
  const { profile } = useAuth();
  const { canPromptInstall, promptInstall } = usePwaInstall();
  const pathname = usePathname();

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center justify-center gap-1.5 px-2.5 rounded-[var(--ga-radius)] text-xs font-medium transition-colors min-h-[44px] min-w-[44px] ${
      active
        ? "bg-[var(--ga-accent-soft)] text-[var(--ga-accent-soft-text)]"
        : "text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:bg-[var(--ga-surface-alt)]"
    }`;

  return (
    <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)] bg-[var(--ga-bg)]/95 backdrop-blur border-b border-[var(--ga-border)]">
      <div className="max-w-[540px] mx-auto px-4 py-2 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 min-h-[44px] text-[var(--ga-text)] hover:opacity-90 transition-opacity shrink-0"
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

        <nav className="flex items-center gap-1 min-w-0" aria-label="Navegação principal">
          {canPromptInstall && (
            <button
              type="button"
              onClick={promptInstall}
              title="Instalar App"
              aria-label="Instalar App"
              className="inline-flex items-center justify-center gap-1 px-2.5 min-h-[44px] min-w-[44px] rounded-[var(--ga-radius)] bg-[var(--ga-accent-solid)] text-white text-xs font-semibold hover:bg-[var(--ga-accent-solid-hover)] transition-colors cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Instalar</span>
            </button>
          )}
          {profile && (
            <>
              <Link
                href="/decks"
                className={navLinkClass(pathname === "/decks")}
                title="Baralhos Personalizados"
                aria-label="Baralhos Personalizados"
              >
                <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Baralhos</span>
              </Link>
              <Link
                href="/stats"
                className={`${navLinkClass(pathname === "/stats")} max-w-[144px]`}
                title="Perfil, Avatar e Estatísticas"
              >
                <AnimalAvatar
                  avatarUrl={profile.avatarUrl}
                  username={profile.username}
                  size={24}
                />
                <span className="truncate">{profile.username}</span>
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"
            }
            className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--ga-radius)] border border-[var(--ga-border-strong)] bg-[var(--ga-surface)] text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:border-[var(--ga-accent)] transition-colors cursor-pointer shrink-0"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
