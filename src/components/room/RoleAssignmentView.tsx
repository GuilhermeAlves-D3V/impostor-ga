"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, Dices, Play } from "lucide-react";
import { getParticipatingPlayers, validateRoomStart } from "@/lib/game-engine";
import {
  cancelRoleAssignmentToLobby,
  launchRound,
} from "@/lib/room-service";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import type { RoomDoc } from "@/types/game";

interface RoleAssignmentViewProps {
  room: RoomDoc;
  currentUserId: string;
}

export function RoleAssignmentView({
  room,
  currentUserId,
}: RoleAssignmentViewProps) {
  const isLeader = room.leaderId === currentUserId;
  const participating = getParticipatingPlayers(
    room.players,
    room.settings.leaderIsPlaying
  );

  const [civilWord, setCivilWord] = useState("");
  const [impostorWord, setImpostorWord] = useState("");
  const [manualImpostorIds, setManualImpostorIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isLeader) {
    return (
      <Card accent>
        <CardTitle subtitle="O Party Leader está a definir as palavras e os papéis desta ronda.">
          A Preparar a Ronda...
        </CardTitle>
        <p className="text-sm text-[var(--ga-text-muted)]">
          Fica atento ao telemóvel — vais receber o teu cartão secreto dentro de
          instantes.
        </p>
      </Card>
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
      <Card accent>
        <CardTitle subtitle="Como Mestre da Sala, define a palavra dos Civis e quem será o Impostor.">
          Distribuição Manual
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
                className={`w-full min-h-[46px] px-3.5 py-2 rounded-[var(--ga-radius)] border text-left text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  selected
                    ? "bg-[var(--ga-danger)]/15 border-[var(--ga-danger)] text-[var(--ga-text)]"
                    : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] text-[var(--ga-text)]"
                }`}
              >
                <span>{player.username}</span>
                <span className="text-xs font-mono-ga uppercase">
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
