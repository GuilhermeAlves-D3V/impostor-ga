"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Flag,
  Mic,
  RefreshCw,
  Vote,
} from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { SecretCard } from "@/components/room/SecretCard";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import {
  advanceTurn,
  endMatchEarly,
  startAnotherClueRound,
  startVoting,
} from "@/lib/room-service";
import type { PlayerSecret, RoomDoc } from "@/types/game";

interface ClueRoundViewProps {
  room: RoomDoc;
  secret: PlayerSecret | null;
  currentUserId: string;
}

export function ClueRoundView({
  room,
  secret,
  currentUserId,
}: ClueRoundViewProps) {
  const isModerator = room.moderatorId === currentUserId;
  const [busy, setBusy] = useState(false);

  const allSpoke = room.currentTurnIdx >= room.turnOrder.length;
  const currentSpeakerId = !allSpoke
    ? room.turnOrder[room.currentTurnIdx]
    : null;
  const currentSpeaker = room.players.find(
    (p) => p.userId === currentSpeakerId
  );
  const canAdvanceTurn =
    !allSpoke && (isModerator || currentSpeakerId === currentUserId);

  async function handleNextTurn() {
    if (!canAdvanceTurn || busy) return;
    setBusy(true);
    try {
      await advanceTurn(room.roomCode, room.currentTurnIdx + 1);
    } finally {
      setBusy(false);
    }
  }

  async function handleStartVoting() {
    if (!isModerator || busy) return;
    setBusy(true);
    try {
      await startVoting(room);
    } finally {
      setBusy(false);
    }
  }

  async function handleAnotherRound() {
    if (!isModerator || busy) return;
    setBusy(true);
    try {
      await startAnotherClueRound(room);
    } finally {
      setBusy(false);
    }
  }

  async function handleEndEarly() {
    if (!isModerator || busy) return;
    setBusy(true);
    try {
      await endMatchEarly(room.roomCode);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {room.lastRoundBanner && (
        <div className="rounded-[var(--ga-radius)] border border-[var(--ga-warning)]/40 bg-[var(--ga-warning)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--ga-text)]">
          {room.lastRoundBanner.message}
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="font-mono-ga text-xs uppercase tracking-wider px-2.5 py-1 rounded bg-[var(--ga-accent-soft)] text-[var(--ga-accent-soft-text)] font-semibold">
          Ronda de Pistas #{room.roundNumber}
        </span>
        <span className="text-xs text-[var(--ga-text-muted)] font-mono-ga">
          {Math.min(room.currentTurnIdx, room.turnOrder.length)}/
          {room.turnOrder.length} falaram
        </span>
      </div>

      <SecretCard secret={secret} />

      <Card>
        <CardTitle
          subtitle={
            allSpoke
              ? "Todos deram a sua pista nesta ronda."
              : currentSpeaker
              ? `É a vez de ${currentSpeaker.username} dizer uma pista em voz alta.`
              : undefined
          }
        >
          Ordem de Fala
        </CardTitle>

        <ol className="flex flex-col gap-2">
          {room.turnOrder.map((uid, idx) => {
            const player = room.players.find((p) => p.userId === uid);
            if (!player) return null;
            const spoke = idx < room.currentTurnIdx;
            const active = idx === room.currentTurnIdx;
            return (
              <li
                key={uid}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--ga-radius)] border transition-colors ${
                  active
                    ? "bg-[var(--ga-accent-soft)]/50 border-[var(--ga-accent)]"
                    : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)]"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-ga text-xs text-[var(--ga-text-muted)] w-4 shrink-0">
                    {idx + 1}.
                  </span>
                  <AnimalAvatar
                    avatarUrl={player.avatarUrl}
                    username={player.username}
                    size={26}
                  />
                  <span
                    className={`text-sm truncate ${
                      spoke
                        ? "line-through text-[var(--ga-text-muted)]"
                        : "font-semibold"
                    }`}
                  >
                    {player.username}
                  </span>
                  {uid === currentUserId && (
                    <span className="text-[10px] font-mono-ga uppercase px-1.5 py-0.5 rounded bg-[var(--ga-surface)] border border-[var(--ga-border)] shrink-0">
                      Tu
                    </span>
                  )}
                </div>

                {spoke ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--ga-success)] shrink-0" />
                ) : active ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono-ga uppercase text-[var(--ga-accent)] font-semibold shrink-0">
                    <Mic className="w-3.5 h-3.5" />A falar
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </Card>

      {canAdvanceTurn && (
        <Button
          type="button"
          size="lg"
          fullWidth
          disabled={busy}
          onClick={handleNextTurn}
        >
          <ArrowRight className="w-5 h-5" />
          {room.currentTurnIdx === room.turnOrder.length - 1
            ? "Concluir Pistas"
            : "Próximo Turno"}
        </Button>
      )}

      {allSpoke && isModerator && (
        <div className="flex flex-col gap-2.5">
          <Button
            type="button"
            size="lg"
            fullWidth
            disabled={busy}
            onClick={handleStartVoting}
          >
            <Vote className="w-5 h-5" />
            Avançar para Votação
          </Button>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            disabled={busy}
            onClick={handleAnotherRound}
          >
            <RefreshCw className="w-4 h-4" />
            Mais uma Ronda de Pistas
          </Button>
        </div>
      )}

      {allSpoke && !isModerator && (
        <div className="text-center text-xs text-[var(--ga-text-muted)] py-1">
          A aguardar que o Moderador decida: Votação ou nova ronda de pistas.
        </div>
      )}

      {isModerator && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          fullWidth
          disabled={busy}
          onClick={handleEndEarly}
        >
          <Flag className="w-3.5 h-3.5" />
          Terminar Partida e Revelar Tudo
        </Button>
      )}
    </div>
  );
}
