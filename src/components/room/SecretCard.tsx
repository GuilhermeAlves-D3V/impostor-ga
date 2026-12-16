"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, ShieldAlert } from "lucide-react";
import type { PlayerSecret } from "@/types/game";

interface SecretCardProps {
  secret: PlayerSecret | null;
}

export function SecretCard({ secret }: SecretCardProps) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const hide = () => setRevealed(false);
    const onVisibility = () => {
      if (document.hidden) setRevealed(false);
    };
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const handlePressStart = () => {
    setRevealed(true);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // Ignore if blocked
      }
    }
  };

  const handlePressEnd = () => {
    setRevealed(false);
  };

  const isBlindImpostor = Boolean(secret?.showRoleWarning);
  const isMod = secret?.role === "LEADER_MOD";

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Manter pressionado para revelar o cartão secreto"
      onPointerDown={handlePressStart}
      onPointerUp={handlePressEnd}
      onPointerCancel={handlePressEnd}
      onPointerLeave={handlePressEnd}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          setRevealed(true);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          setRevealed(false);
        }
      }}
      className={`hold-reveal-surface relative w-full rounded-[var(--ga-radius-lg)] border p-6 min-h-[172px] flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
        revealed
          ? isBlindImpostor
            ? "bg-[var(--ga-danger)]/15 border-[var(--ga-danger)]"
            : "bg-[var(--ga-accent-soft)]/55 border-[var(--ga-accent)]"
          : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] hover:border-[var(--ga-accent)]"
      }`}
    >
      {!revealed ? (
        <div className="flex flex-col items-center gap-2.5 pointer-events-none">
          <div className="w-12 h-12 rounded-full bg-[var(--ga-surface)] border border-[var(--ga-border)] flex items-center justify-center text-[var(--ga-accent)]">
            <EyeOff className="w-5 h-5" />
          </div>
          <div className="font-display text-base font-bold text-[var(--ga-text)]">
            Mantém Pressionado para Ver
          </div>
          <p className="text-xs text-[var(--ga-text-muted)] max-w-[260px]">
            Proteção anti-espreitadelas: a palavra esconde-se mal soltes o dedo.
          </p>
        </div>
      ) : !secret ? (
        <div className="text-sm text-[var(--ga-text-muted)] pointer-events-none">
          A carregar o teu cartão...
        </div>
      ) : isMod ? (
        <div className="flex flex-col items-center gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-ga uppercase tracking-wider px-2.5 py-1 rounded bg-[var(--ga-accent-solid)] text-white font-semibold">
            <Eye className="w-3.5 h-3.5" />
            Mestre da Sala
          </span>
          <p className="text-sm font-medium text-[var(--ga-text)] mt-1">
            {secret.message}
          </p>
        </div>
      ) : isBlindImpostor ? (
        <div className="flex flex-col items-center gap-2 pointer-events-none">
          <ShieldAlert className="w-8 h-8 text-[var(--ga-danger)]" />
          <div className="font-display text-2xl font-bold text-[var(--ga-danger)] tracking-tight">
            ÉS O IMPOSTOR
          </div>
          <p className="text-xs text-[var(--ga-text)]/90 max-w-[260px]">
            {secret.message ??
              "Não recebeste palavra! Ouve as pistas dos outros e disfarça."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-ga uppercase tracking-wider text-[var(--ga-accent-soft-text)]">
            <Eye className="w-3.5 h-3.5" />
            A Tua Palavra
          </span>
          <div className="font-display text-3xl font-bold text-[var(--ga-text)] tracking-tight">
            {secret.word}
          </div>
          <p className="text-[11px] text-[var(--ga-text-muted)] max-w-[260px]">
            Dá pistas subtis. Se o modo Infiltrado estiver ativo, confirma se a
            tua palavra bate com a dos outros.
          </p>
        </div>
      )}
    </div>
  );
}
