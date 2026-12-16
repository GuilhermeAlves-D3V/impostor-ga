"use client";

import { useEffect, useRef } from "react";
import { BookOpen, X } from "lucide-react";
import { WORD_CATEGORIES } from "@/data/wordPairs";
import type { RoomDoc } from "@/types/game";

interface RoomRulesModalProps {
  open: boolean;
  room: RoomDoc;
  onClose: () => void;
}

export function RoomRulesModal({ open, room, onClose }: RoomRulesModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      opener?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const deckLabel =
    room.settings.source === "CUSTOM"
      ? "Palavras manuais (Moderador)"
      : room.settings.source === "USER_DECK"
      ? "Baralho personalizado"
      : room.settings.selectedCategory &&
        room.settings.selectedCategory !== "ALL"
      ? WORD_CATEGORIES.find((c) => c.id === room.settings.selectedCategory)
          ?.label ?? "Baralhos GA"
      : "Todos os baralhos";

  const rulesList = [
    {
      label: "Modo",
      value:
        room.gameMode === "MODERATOR"
          ? "Moderador rotativo"
          : "Automático (todos jogam)",
    },
    { label: "Baralho", value: deckLabel },
    {
      label: "Impostores",
      value: `${room.settings.impostorCount}`,
    },
    {
      label: "Palavra do Impostor",
      value: room.settings.impostorReceivesWord
        ? "Recebe palavra parecida (Infiltrado)"
        : "Sem palavra (Modo Cego)",
    },
    {
      label: "Último Suspiro",
      value: room.settings.allowLastGuess ? "Ativo" : "Desligado",
    },
    {
      label: "Modo Caos",
      value: room.settings.chaosMode ? "Ativo (eventos raros)" : "Desligado",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-rules-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-[440px] rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border border-[var(--ga-border-strong)] p-4 shadow-2xl max-h-[85dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--ga-accent)]" aria-hidden="true" />
            <h2
              id="room-rules-title"
              className="font-display text-base font-bold text-[var(--ga-text)]"
            >
              Regras da Sala
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar regras"
            className="inline-flex items-center justify-center w-11 h-11 -mr-1.5 rounded-[var(--ga-radius)] text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:bg-[var(--ga-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <dl className="divide-y divide-[var(--ga-border)] rounded-[var(--ga-radius)] border border-[var(--ga-border)] bg-[var(--ga-surface-alt)] px-3 mb-4">
          {rulesList.map((item) => (
            <div
              key={item.label}
              className="py-2.5 flex items-center justify-between gap-3 text-xs"
            >
              <dt className="text-[var(--ga-text-muted)]">{item.label}</dt>
              <dd className="font-semibold text-[var(--ga-text)] text-right">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="space-y-2">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ga-text-muted)]">
            Como jogar
          </h3>
          <ol className="text-xs text-[var(--ga-text)] space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>
              Mantém o dedo no cartão secreto para ver a tua palavra sem ninguém
              espreitar.
            </li>
            <li>
              Na tua vez, diz uma pista curta em voz alta — óbvia para os Civis,
              discreta para o Impostor.
            </li>
            <li>
              Votem em quem parece suspeito. Se apanharem o Impostor (e Último
              Suspiro estiver ativo), ele ainda pode adivinhar a palavra dos
              Civis para vencer.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
