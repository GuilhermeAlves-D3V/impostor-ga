"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, Dices, Play } from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { getParticipatingPlayers, validateRoomStart } from "@/lib/game-engine";
import {
  cancelRoleAssignmentToLobby,
  launchRound,
} from "@/lib/room-service";
import type { RoomDoc } from "@/types/game";

interface RoleAssignmentViewProps {
  room: RoomDoc;
  currentUserId: string;
}

export function RoleAssignmentView({
  room,
  currentUserId,
}: RoleAssignmentViewProps) {
  const isModerator = room.moderatorId === currentUserId;
  const isLeader = room.leaderId === currentUserId;
  const moderatorPlayer = room.players.find(
    (p) => p.userId === room.moderatorId
  );

  const participating = getParticipatingPlayers(
    room.players,
    room.settings.leaderIsPlaying,
    room.moderatorId
  );

  const [civilWord, setCivilWord] = useState("");
  const [impostorWord, setImpostorWord] = useState("");
  const [manualImpostorIds, setManualImpostorIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isModerator) {
    return (
      <div className="flex flex-col gap-4">
        {room.lastRoundBanner && (
          <div className="rounded-[var(--ga-radius)] border border-[var(--ga-accent)]/40 bg-[var(--ga-accent-soft)]/40 px-3.5 py-2.5 text-xs font-medium text-[var(--ga-text)]">
            {room.lastRoundBanner.message}
          </div>
        )}

        <Card accent>
          <div className="flex items-center gap-3 mb-3">
            <AnimalAvatar
              avatarUrl={moderatorPlayer?.avatarUrl}
              username={moderatorPlayer?.username}
              size={44}
            />
            <div>
              <div className="text-[11px] font-mono-ga uppercase text-[var(--ga-accent)]">
                Moderador desta Ronda
              </div>
              <div className="font-display text-base font-bold">
                {moderatorPlayer?.username ?? "Moderador"}
              </div>
            </div>
          </div>

          <CardTitle subtitle="O Moderador está a escrever a palavra dos Civis e a do Impostor.">
            A Preparar a Ronda...
          </CardTitle>
          <p className="text-sm text-[var(--ga-text-muted)]">
            Fica atento ao telemóvel — vais receber o teu cartão secreto dentro
            de instantes.
          </p>
        </Card>

        {isLeader && (
          <Button
            type="button"
            variant="ghost"
            fullWidth
            disabled={busy}
            onClick={() => cancelRoleAssignmentToLobby(room.roomCode)}
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Lobby
          </Button>
        )}
      </div>
    );
  }

  function toggleImpostor(userId: string) {
    setError(null);
    setManualImpostorIds((prev) => {
      if (prev.includes(userId)) {
        return prev.filter((id) => id !== userId);
      }
      if (prev.length >= room.settings.impostorCount) {
        return [...prev.slice(1), userId];
      }
      return [...prev, userId];
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validation = validateRoomStart(
      room,
      {
        civilWord,
        impostorWord,
        manualImpostorIds,
      },
      undefined,
      true
    );

    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await launchRound({
        room,
        customInput: {
          civilWord,
          impostorWord,
          manualImpostorIds:
            manualImpostorIds.length > 0 ? manualImpostorIds : undefined,
        },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao distribuir os papéis."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {room.lastRoundBanner && (
        <div className="rounded-[var(--ga-radius)] border border-[var(--ga-accent)]/40 bg-[var(--ga-accent-soft)]/40 px-3.5 py-2.5 text-xs font-medium text-[var(--ga-text)]">
          {room.lastRoundBanner.message}
        </div>
      )}

      <Card accent>
        <CardTitle subtitle="És o Moderador desta ronda! Define a palavra dos Civis e a do Impostor.">
          Palavras da Ronda
        </CardTitle>

        <div className="flex flex-col gap-3">
          <Input
            id="civil-word"
            label="Palavra dos Civis (obrigatória)"
            placeholder="Ex: Submarino"
            value={civilWord}
            onChange={(e) => {
              setError(null);
              setCivilWord(e.target.value);
            }}
            required
          />

          {room.settings.impostorReceivesWord && (
            <Input
              id="impostor-word"
              label="Palavra do Impostor (obrigatória)"
              placeholder="Ex: Navio Pirata"
              value={impostorWord}
              onChange={(e) => {
                setError(null);
                setImpostorWord(e.target.value);
              }}
              required
            />
          )}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-display text-sm font-bold">
              Escolher Impostor(es) ({manualImpostorIds.length}/
              {room.settings.impostorCount})
            </h3>
            <p className="text-xs text-[var(--ga-text-muted)]">
              Deixa vazio para sortear aleatoriamente.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setManualImpostorIds([])}
          >
            <Dices className="w-4 h-4" />
            Sortear
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          {participating.map((player) => {
            const selected = manualImpostorIds.includes(player.userId);
            return (
              <button
                key={player.userId}
                type="button"
                onClick={() => toggleImpostor(player.userId)}
                className={`w-full min-h-[48px] px-3 py-2 rounded-[var(--ga-radius)] border text-left text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  selected
                    ? "bg-[var(--ga-danger)]/15 border-[var(--ga-danger)] text-[var(--ga-text)]"
                    : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] text-[var(--ga-text)]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AnimalAvatar
                    avatarUrl={player.avatarUrl}
                    username={player.username}
                    size={28}
                  />
                  <span className="truncate">{player.username}</span>
                </div>
                <span className="text-xs font-mono-ga uppercase shrink-0">
                  {selected ? "Impostor" : "Civil"}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {error && (
        <div className="text-xs text-[var(--ga-danger)] bg-[var(--ga-danger)]/10 border border-[var(--ga-danger)]/30 rounded-[var(--ga-radius)] px-3.5 py-2.5">
          {error}
        </div>
      )}

      <Button type="submit" size="lg" fullWidth disabled={busy}>
        <Play className="w-5 h-5" />
        Distribuir Papéis e Começar
      </Button>

      <Button
        type="button"
        variant="ghost"
        fullWidth
        disabled={busy}
        onClick={() => cancelRoleAssignmentToLobby(room.roomCode)}
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar ao Lobby
      </Button>
    </form>
  );
}
