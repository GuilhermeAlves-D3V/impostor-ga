"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, SkipForward, Vote } from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { finalizeVoting, submitVote } from "@/lib/room-service";
import type { RoomDoc, VoteReceiptDoc } from "@/types/game";

interface VotingViewProps {
  room: RoomDoc;
  currentUserId: string;
  receipts: VoteReceiptDoc[];
  myVoteTargetId: string | null;
}

export function VotingView({
  room,
  currentUserId,
  receipts,
  myVoteTargetId,
}: VotingViewProps) {
  const isModerator = room.moderatorId === currentUserId;
  const currentPlayer = room.players.find((p) => p.userId === currentUserId);
  const canVote = Boolean(currentPlayer?.isAlive);
  const alivePlayers = room.players.filter((p) => p.isAlive);

  const activeReceiptIds = new Set(
    receipts
      .filter((r) => r.voteRound === room.voteRound)
      .map((r) => r.voterId)
  );
  const votedCount = alivePlayers.filter((p) =>
    activeReceiptIds.has(p.userId)
  ).length;
  const hasVoted = activeReceiptIds.has(currentUserId);

  const [selectedTarget, setSelectedTarget] = useState<string | null>(
    myVoteTargetId
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (myVoteTargetId) {
      setSelectedTarget((prev) => prev ?? myVoteTargetId);
    }
  }, [myVoteTargetId]);

  async function handleConfirmVote() {
    if (!canVote || !selectedTarget || busy) return;
    setBusy(true);
    setError(null);
    try {
      await submitVote({
        roomCode: room.roomCode,
        voterId: currentUserId,
        targetId: selectedTarget,
        voteRound: room.voteRound,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao registar voto.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCloseVoting() {
    if (!isModerator || busy) return;
    setBusy(true);
    setError(null);
    try {
      await finalizeVoting(room.roomCode);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao apurar os votos."
      );
    } finally {
      setBusy(false);
    }
  }

  const progressPct =
    alivePlayers.length > 0
      ? Math.round((votedCount / alivePlayers.length) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-4">
      <Card accent>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Vote className="w-4 h-4 text-[var(--ga-accent)]" />
            <h2 className="font-display text-base font-bold">
              Votação · Ronda #{room.roundNumber}
            </h2>
          </div>
          <span className="font-mono-ga text-xs font-semibold text-[var(--ga-accent)]">
            {votedCount}/{alivePlayers.length}
          </span>
        </div>

        <div className="w-full h-2 rounded-full bg-[var(--ga-surface-alt)] overflow-hidden mb-3">
          <div
            className="h-full bg-[var(--ga-accent)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {alivePlayers.map((player) => {
            const done = activeReceiptIds.has(player.userId);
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

      {canVote ? (
        <Card>
          <CardTitle
            subtitle={
              hasVoted
                ? "O teu voto foi registado secretamente. Podes alterá-lo antes da contagem."
                : "Escolhe quem suspeitas ser o Impostor ou salta a votação."
            }
          >
            {hasVoted ? "Voto Registado" : "Quem queres eliminar?"}
          </CardTitle>

          <div className="flex flex-col gap-2">
            {alivePlayers
              .filter((p) => p.userId !== currentUserId)
              .map((player) => {
                const active = selectedTarget === player.userId;
                return (
                  <button
                    key={player.userId}
                    type="button"
                    onClick={() => setSelectedTarget(player.userId)}
                    className={`w-full min-h-[48px] px-3 py-2 rounded-[var(--ga-radius)] border text-left text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--ga-accent-soft)]/60 border-[var(--ga-accent)] text-[var(--ga-text)]"
                        : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] text-[var(--ga-text)] hover:border-[var(--ga-accent)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AnimalAvatar
                        avatarUrl={player.avatarUrl}
                        username={player.username}
                        size={30}
                      />
                      <span className="truncate">{player.username}</span>
                    </div>
                    {active && <Check className="w-4 h-4 text-[var(--ga-accent)] shrink-0" />}
                  </button>
                );
              })}

            <button
              type="button"
              onClick={() => setSelectedTarget("SKIP")}
              className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-[var(--ga-radius)] border text-left text-sm font-medium flex items-center justify-between transition-colors cursor-pointer mt-1 ${
                selectedTarget === "SKIP"
                  ? "bg-[var(--ga-warning)]/15 border-[var(--ga-warning)] text-[var(--ga-text)]"
                  : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] text-[var(--ga-text-muted)] hover:border-[var(--ga-warning)]"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <SkipForward className="w-4 h-4" />
                Pular Votação / Empate
              </span>
              {selectedTarget === "SKIP" && (
                <Check className="w-4 h-4 text-[var(--ga-warning)]" />
              )}
            </button>
          </div>

          {error && (
            <div className="mt-3 text-xs text-[var(--ga-danger)] bg-[var(--ga-danger)]/10 border border-[var(--ga-danger)]/30 rounded-[var(--ga-radius)] px-3 py-2">
              {error}
            </div>
          )}

          <div className="mt-4">
            <Button
              type="button"
              size="lg"
              fullWidth
              disabled={!selectedTarget || busy}
              onClick={handleConfirmVote}
            >
              {hasVoted ? "Atualizar Voto" : "Confirmar Voto"}
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <CardTitle subtitle="Estás como espectador nesta votação.">
            A Aguardar Votos
          </CardTitle>
          <p className="text-sm text-[var(--ga-text-muted)]">
            {isModerator && !room.settings.leaderIsPlaying
              ? "Como Moderador da ronda, podes encerrar a votação quando todos tiverem votado."
              : "Foste eliminado anteriormente. Aguarda o resultado desta votação."}
          </p>
        </Card>
      )}

      {isModerator && (
        <Button
          type="button"
          variant="secondary"
          fullWidth
          disabled={busy || votedCount === 0}
          onClick={handleCloseVoting}
        >
          Encerrar Votação e Apurar ({votedCount}/{alivePlayers.length})
        </Button>
      )}
    </div>
  );
}
