"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, Crown, Vote } from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { finalizeModeratorElection, submitModVote } from "@/lib/room-service";
import type { ModVoteDoc, RoomDoc } from "@/types/game";

interface ModeratorElectionViewProps {
  room: RoomDoc;
  currentUserId: string;
  modVotes: ModVoteDoc[];
}

export function ModeratorElectionView({
  room,
  currentUserId,
  modVotes,
}: ModeratorElectionViewProps) {
  const isAuthority =
    room.leaderId === currentUserId || room.moderatorId === currentUserId;

  const activeVotes = modVotes.filter((v) => v.matchId === room.matchId);
  const myVote = activeVotes.find((v) => v.voterId === currentUserId);
  const voterIds = new Set(activeVotes.map((v) => v.voterId));
  const votedCount = room.playerIds.filter((id) => voterIds.has(id)).length;

  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(
    myVote?.candidateId ?? null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (myVote?.candidateId) {
      setSelectedCandidate((prev) => prev ?? myVote.candidateId);
    }
  }, [myVote?.candidateId]);

  const candidates = room.modElectionCandidates
    .map((id) => room.players.find((p) => p.userId === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const progressPct =
    room.playerIds.length > 0
      ? Math.round((votedCount / room.playerIds.length) * 100)
      : 0;

  async function handleConfirmVote() {
    if (!selectedCandidate || busy) return;
    setBusy(true);
    setError(null);
    try {
      await submitModVote({
        roomCode: room.roomCode,
        matchId: room.matchId,
        voterId: currentUserId,
        candidateId: selectedCandidate,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao registar voto."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleFinalize() {
    if (!isAuthority || busy) return;
    setBusy(true);
    setError(null);
    try {
      await finalizeModeratorElection(room.roomCode);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao concluir eleição."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card accent>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-[var(--ga-warning)]" />
            <h2 className="font-display text-base font-bold">
              Eleição de Moderador
            </h2>
          </div>
          <span className="font-mono-ga text-xs font-semibold text-[var(--ga-accent)]">
            {votedCount}/{room.playerIds.length}
          </span>
        </div>

        <div className="w-full h-2 rounded-full bg-[var(--ga-surface-alt)] overflow-hidden mb-3">
          <div
            className="h-full bg-[var(--ga-accent)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {room.players.map((player) => {
            const done = voterIds.has(player.userId);
            return (
              <span
                key={player.userId}
                className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-[var(--ga-radius)] border ${
                  done
                    ? "bg-[var(--ga-success)]/15 border-[var(--ga-success)]/40 text-[var(--ga-text)]"
                    : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] text-[var(--ga-text-muted)]"
                }`}
              >
                <AnimalAvatar
                  avatarUrl={player.avatarUrl}
                  username={player.username}
                  size={18}
                />
                {done && (
                  <CheckCircle2 className="w-3 h-3 text-[var(--ga-success)]" />
                )}
                <span>{player.username}</span>
              </span>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardTitle
          subtitle={
            myVote
              ? "O teu voto foi registado. Podes alterá-lo antes da contagem."
              : "Há vários candidatos! Vota em quem queres como Moderador na próxima ronda."
          }
        >
          Escolhe o Novo Moderador
        </CardTitle>

        <div className="flex flex-col gap-2">
          {candidates.map((candidate) => {
            const active = selectedCandidate === candidate.userId;
            return (
              <button
                key={candidate.userId}
                type="button"
                onClick={() => setSelectedCandidate(candidate.userId)}
                className={`w-full min-h-[52px] px-3 py-2 rounded-[var(--ga-radius)] border text-left text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--ga-accent-soft)]/60 border-[var(--ga-accent)] text-[var(--ga-text)]"
                    : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] text-[var(--ga-text)] hover:border-[var(--ga-accent)]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AnimalAvatar
                    avatarUrl={candidate.avatarUrl}
                    username={candidate.username}
                    size={34}
                  />
                  <span className="truncate font-semibold">
                    {candidate.username}
                    {candidate.userId === currentUserId ? " (Tu)" : ""}
                  </span>
                </div>
                {active && (
                  <Check className="w-4 h-4 text-[var(--ga-accent)] shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mt-3 text-xs text-[var(--ga-danger)]">{error}</div>
        )}

        <div className="mt-4">
          <Button
            type="button"
            size="lg"
            fullWidth
            disabled={!selectedCandidate || busy}
            onClick={handleConfirmVote}
          >
            <Vote className="w-4 h-4" />
            {myVote ? "Atualizar Voto" : "Confirmar Voto"}
          </Button>
        </div>
      </Card>

      {isAuthority && (
        <Button
          type="button"
          variant="secondary"
          fullWidth
          disabled={busy || votedCount === 0}
          onClick={handleFinalize}
        >
          Encerrar Eleição Agora ({votedCount}/{room.playerIds.length})
        </Button>
      )}
    </div>
  );
}
