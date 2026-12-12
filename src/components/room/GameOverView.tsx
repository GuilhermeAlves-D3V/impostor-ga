"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Shield, Skull, Sparkles, Trophy } from "lucide-react";
import { resetToLobby } from "@/lib/room-service";
import { recordMatchStats } from "@/lib/user-service";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import type { GameOverReason, PlayerRole, RoomDoc } from "@/types/game";

interface GameOverViewProps {
  room: RoomDoc;
  currentUserId: string;
}

const REASON_LABELS: Record<GameOverReason, string> = {
  ALL_IMPOSTORS_ELIMINATED: "Todos os Impostores foram eliminados na votação.",
  IMPOSTORS_OUTNUMBER_CIVILS:
    "Os Impostores igualaram ou superaram os Civis vivos.",
  IMPOSTOR_GUESSED_WORD:
    "O Impostor apanhado acertou na palavra dos Civis no Último Suspiro!",
  IMPOSTOR_FAILED_GUESS:
    "O último Impostor falhou o palpite final. Vitória dos Civis!",
  CHAOS_ALL_IMPOSTORS: "Evento Caos: Todos os jogadores eram Impostores!",
  CHAOS_ZERO_IMPOSTORS:
    "Evento Caos: Não havia nenhum Impostor nesta ronda!",
  ENDED_BY_LEADER: "Partida encerrada manualmente pelo Party Leader.",
};

const ROLE_LABELS: Record<PlayerRole, string> = {
  CIVIL: "Civil",
  IMPOSTOR: "Impostor",
  LEADER_MOD: "Mestre",
};

export function GameOverView({ room, currentUserId }: GameOverViewProps) {
  const revealed = room.revealedData;
  const isLeader = room.leaderId === currentUserId;
  const [busy, setBusy] = useState(false);
  const recordedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!revealed) return;
    if (recordedRef.current === revealed.matchId) return;
    recordedRef.current = revealed.matchId;
    recordMatchStats(currentUserId, revealed).catch(() => {
      // Non-blocking stats update
    });
  }, [currentUserId, revealed]);

  if (!revealed) {
    return (
      <Card>
        <CardTitle>Partida Terminada</CardTitle>
        <p className="text-sm text-[var(--ga-text-muted)]">
          A carregar resultados...
        </p>
      </Card>
    );
  }

  const winnerTitle =
    revealed.winner === "CIVILS"
      ? "Vitória dos Civis"
      : revealed.winner === "IMPOSTORS"
      ? "Vitória dos Impostores"
      : "Partida Empatada";

  const winnerAccent =
    revealed.winner === "CIVILS"
      ? "border-[var(--ga-success)] bg-[var(--ga-success)]/10"
      : revealed.winner === "IMPOSTORS"
      ? "border-[var(--ga-danger)] bg-[var(--ga-danger)]/10"
      : "border-[var(--ga-border)] bg-[var(--ga-surface)]";

  async function handleBackToLobby() {
    if (!isLeader || busy) return;
    setBusy(true);
    try {
      await resetToLobby(room.roomCode, room.players);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <section
        className={`rounded-[var(--ga-radius-lg)] border p-5 text-center ${winnerAccent}`}
      >
        <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[var(--ga-surface)] border border-[var(--ga-border)] mb-2">
          <Trophy
            className={`w-5 h-5 ${
              revealed.winner === "IMPOSTORS"
                ? "text-[var(--ga-danger)]"
                : revealed.winner === "CIVILS"
                ? "text-[var(--ga-success)]"
                : "text-[var(--ga-accent)]"
            }`}
          />
        </div>
        <h2 className="font-display text-2xl font-bold text-[var(--ga-text)]">
          {winnerTitle}
        </h2>
        <p className="text-xs text-[var(--ga-text-muted)] mt-1">
          {REASON_LABELS[revealed.reason]}
        </p>

        {revealed.chaosEvent !== "NONE" && (
          <div className="inline-flex items-center gap-1.5 mt-3 px-2.5 py-1 rounded bg-[var(--ga-warning)]/20 text-[var(--ga-warning)] text-xs font-mono-ga font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Modo Caos Ativado
          </div>
        )}
      </section>

      <Card>
        <CardTitle>Palavras da Ronda</CardTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] p-3">
            <div className="text-[11px] font-mono-ga uppercase text-[var(--ga-accent)]">
              Palavra dos Civis
            </div>
            <div className="font-display text-lg font-bold mt-0.5">
              {revealed.civilWord}
            </div>
          </div>

          <div className="rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] p-3">
            <div className="text-[11px] font-mono-ga uppercase text-[var(--ga-danger)]">
              Palavra do Impostor
            </div>
            <div className="font-display text-lg font-bold mt-0.5">
              {revealed.impostorWord ?? "Sem palavra (Modo Cego)"}
            </div>
          </div>
        </div>

        {revealed.lastGuessWord && (
          <div className="mt-3 text-xs rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] px-3 py-2">
            Último Suspiro:{" "}
            <strong className="text-[var(--ga-text)]">
              {revealed.lastGuessWord}
            </strong>{" "}
            —{" "}
            <span
              className={
                revealed.lastGuessCorrect
                  ? "text-[var(--ga-success)] font-semibold"
                  : "text-[var(--ga-danger)] font-semibold"
              }
            >
              {revealed.lastGuessCorrect ? "Acertou!" : "Falhou"}
            </span>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>Revelação dos Papéis</CardTitle>
        <ul className="flex flex-col gap-2">
          {revealed.players.map((p) => {
            const isImp = p.role === "IMPOSTOR";
            return (
              <li
                key={p.userId}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-[var(--ga-radius)] border ${
                  isImp
                    ? "bg-[var(--ga-danger)]/10 border-[var(--ga-danger)]/40"
                    : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)]"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isImp ? (
                    <Skull className="w-4 h-4 text-[var(--ga-danger)] shrink-0" />
                  ) : (
                    <Shield className="w-4 h-4 text-[var(--ga-accent)] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {p.username}
                      {p.userId === currentUserId ? " (Tu)" : ""}
                    </div>
                    {p.word && (
                      <div className="text-[11px] text-[var(--ga-text-muted)]">
                        Palavra: {p.word}
                      </div>
                    )}
                  </div>
                </div>

                <span
                  className={`text-[11px] font-mono-ga uppercase font-semibold px-2 py-0.5 rounded ${
                    isImp
                      ? "bg-[var(--ga-danger)] text-white"
                      : "bg-[var(--ga-surface)] border border-[var(--ga-border)] text-[var(--ga-text-muted)]"
                  }`}
                >
                  {ROLE_LABELS[p.role]}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      {isLeader ? (
        <Button
          type="button"
          size="lg"
          fullWidth
          disabled={busy}
          onClick={handleBackToLobby}
        >
          <RotateCcw className="w-5 h-5" />
          Nova Ronda (Voltar ao Lobby)
        </Button>
      ) : (
        <div className="text-center text-xs text-[var(--ga-text-muted)] py-2">
          A aguardar que o Party Leader inicie uma nova ronda...
        </div>
      )}
    </div>
  );
}
