"use client";

import { useState, type FormEvent } from "react";
import { AlertOctagon, Send, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  resolveSubmittedLastGuess,
  submitLastGuess,
} from "@/lib/room-service";
import type { RoomDoc } from "@/types/game";

interface LastGuessViewProps {
  room: RoomDoc;
  currentUserId: string;
}

export function LastGuessView({ room, currentUserId }: LastGuessViewProps) {
  const pending = room.pendingLastGuess;
  const isTarget = pending?.userId === currentUserId;
  const isModerator = room.moderatorId === currentUserId;

  const [guess, setGuess] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pending || !guess.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await submitLastGuess({
        roomCode: room.roomCode,
        matchId: room.matchId,
        userId: currentUserId,
        guess,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao enviar o palpite."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleForfeit() {
    if (!isModerator || busy) return;
    setBusy(true);
    try {
      await resolveSubmittedLastGuess({
        roomCode: room.roomCode,
        guess: "",
        forfeited: true,
      });
    } finally {
      setBusy(false);
    }
  }

  if (isTarget) {
    return (
      <Card className="border-[var(--ga-danger)]">
        <div className="flex items-center gap-2 text-[var(--ga-danger)] mb-2">
          <AlertOctagon className="w-5 h-5" />
          <span className="font-mono-ga text-xs uppercase tracking-wider font-bold">
            Último Suspiro
          </span>
        </div>

        <CardTitle subtitle="Se acertares na palavra exata dos Civis (sem contar maiúsculas ou acentos), os Impostores vencem imediatamente!">
          Foste apanhado! Qual é a palavra dos Civis?
        </CardTitle>

        {submitted ? (
          <div className="text-sm text-[var(--ga-text-muted)] py-2">
            Palpite enviado:{" "}
            <strong className="text-[var(--ga-text)]">{guess}</strong>. A
            validar resultado...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <Input
              id="last-guess-input"
              placeholder="Escreve a palavra dos Civis..."
              value={guess}
              onChange={(e) => {
                setError(null);
                setGuess(e.target.value);
              }}
              maxLength={100}
              required
              autoFocus
            />

            {error && (
              <div className="text-xs text-[var(--ga-danger)]">{error}</div>
            )}

            <Button
              type="submit"
              variant="danger"
              size="lg"
              fullWidth
              disabled={busy}
            >
              <Send className="w-4 h-4" />
              Arriscar Palpite Final
            </Button>
          </form>
        )}
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card accent>
        <div className="flex items-center gap-2 text-[var(--ga-warning)] mb-2">
          <AlertOctagon className="w-5 h-5" />
          <span className="font-mono-ga text-xs uppercase tracking-wider font-bold">
            Último Suspiro em Curso
          </span>
        </div>
        <CardTitle
          subtitle={`${pending?.username ?? "O Impostor"} foi descoberto e tem uma última hipótese!`}
        >
          Aguarda pelo Palpite Final...
        </CardTitle>
        <p className="text-sm text-[var(--ga-text-muted)]">
          Silêncio! Se o Impostor adivinhar a palavra dos Civis agora, rouba a
          vitória.
        </p>
      </Card>

      {isModerator && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          fullWidth
          disabled={busy}
          onClick={handleForfeit}
        >
          <SkipForward className="w-4 h-4" />
          Saltar Palpite (se o jogador saiu)
        </Button>
      )}
    </div>
  );
}
