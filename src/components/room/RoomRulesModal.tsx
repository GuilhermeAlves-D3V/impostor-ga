"use client";

import { useEffect } from "react";
import { BookOpen, X } from "lucide-react";
import { WORD_CATEGORIES } from "@/data/wordPairs";
import type { RoomDoc } from "@/types/game";

interface RoomRulesModalProps {
  open: boolean;
  room: RoomDoc;
  onClose: () => void;
}

export function RoomRulesModal({ open, room, onClose }: RoomRulesModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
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
          : "Categorias (todos jogam)",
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px] p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-rules-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border border-[var(--ga-border)] p-4 shadow-2xl max-h-[85dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--ga-accent)]" />
            <h2
              id="room-rules-title"
              className="font-display text-base font-bold text-[var(--ga-text)]"
            >
              Regras da Sala
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar regras"
            className="p-1.5 rounded-[var(--ga-radius)] text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <dl className="divide-y divide-[var(--ga-border)] rounded-[var(--ga-radius)] border border-[var(--ga-border)] bg-[var(--ga-surface-alt)] px-3 mb-4">
          {rulesList.map((item) => (
            <div
              key={item.label}
              className="py-2 flex items-center justify-between gap-3 text-xs"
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
