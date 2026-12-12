"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Crown,
  LogOut,
  Minus,
  Play,
  Plus,
  Share2,
  Sparkles,
  UserX,
  Users,
} from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { WORD_CATEGORIES } from "@/data/wordPairs";
import {
  getMaxImpostors,
  getParticipatingPlayers,
  validateRoomStart,
} from "@/lib/game-engine";
import {
  enterRoleAssignment,
  kickPlayer,
  launchRound,
  leaveRoom,
  updateRoomSettings,
} from "@/lib/room-service";
import type {
  CustomDeck,
  GameMode,
  RoomDoc,
  RoomSettings,
  WordSource,
} from "@/types/game";

interface LobbyViewProps {
  room: RoomDoc;
  currentUserId: string;
  userDecks: CustomDeck[];
  onLeftRoom: () => void;
}

export function LobbyView({
  room,
  currentUserId,
  userDecks,
  onLeftRoom,
}: LobbyViewProps) {
  const isLeader = room.leaderId === currentUserId;
  const isModerator = room.moderatorId === currentUserId;
  const canConfigure = isLeader || isModerator;

  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const participating = getParticipatingPlayers(
    room.players,
    room.settings.leaderIsPlaying,
    room.moderatorId
  );
  const maxImpostors = getMaxImpostors(participating.length);
  const selectedDeck = userDecks.find(
    (d) => d.deckId === room.settings.selectedDeckId
  );

  const startValidation = validateRoomStart(
    room,
    undefined,
    selectedDeck?.pairs,
    false
  );

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  async function handleShareLink() {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/room/${room.roomCode}`
        : "";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${room.roomName} · Impostor GA`,
          text: `Usa o código ${room.roomCode} para entrar na sala "${room.roomName}"!`,
          url,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  async function patchSettings(
    partial: Partial<RoomSettings>,
    extra?: Partial<Pick<RoomDoc, "gameMode" | "moderatorId">>
  ) {
    if (!canConfigure) return;
    setError(null);
    const next: RoomSettings = { ...room.settings, ...partial };
    try {
      await updateRoomSettings(room.roomCode, next, room.players.length, extra);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao guardar definições."
      );
    }
  }

  async function switchGameMode(mode: GameMode) {
    if (!canConfigure) return;
    if (mode === "MODERATOR") {
      await patchSettings(
        { leaderIsPlaying: false, source: "CUSTOM" },
        { gameMode: "MODERATOR" }
      );
    } else {
      await patchSettings(
        { leaderIsPlaying: true, source: "PRESET" },
        { gameMode: "CATEGORIES", moderatorId: room.leaderId }
      );
    }
  }

  async function handleStart() {
    if (!isModerator) return;
    if (!startValidation.ok) {
      setError(startValidation.error);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      if (room.settings.source === "CUSTOM") {
        await enterRoleAssignment(room.roomCode);
      } else {
        await launchRound({
          room,
          userDeckPairs: selectedDeck?.pairs,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao iniciar partida.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLeave() {
    setBusy(true);
    try {
      await leaveRoom(room.roomCode, currentUserId);
      onLeftRoom();
    } finally {
      setBusy(false);
    }
  }

  const sourceOptions: { id: WordSource; label: string; disabled?: boolean }[] =
    [
      { id: "PRESET", label: "Base GA" },
      { id: "USER_DECK", label: "Meus Baralhos" },
      {
        id: "CUSTOM",
        label: "Manual",
        disabled: room.settings.leaderIsPlaying,
      },
    ];

  return (
    <div className="flex flex-col gap-4">
      <Card accent>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-sm font-bold text-[var(--ga-text)] truncate">
                {room.roomName}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono-ga uppercase px-2 py-0.5 rounded bg-[var(--ga-accent-soft)] text-[var(--ga-accent-soft-text)]">
                {room.gameMode === "MODERATOR" ? "Modo Moderador" : "Modo Categorias"}
              </span>
            </div>
            <div className="font-mono-ga text-3xl font-bold tracking-[0.2em] text-[var(--ga-text)] mt-1">
              {room.roomCode}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleCopyCode}
            >
              {copied ? (
                <Check className="w-4 h-4 text-[var(--ga-success)]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copied ? "Copiado" : "Copiar"}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleShareLink}
            >
              <Share2 className="w-4 h-4" />
              Partilhar
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--ga-accent)]" />
            <h2 className="font-display text-base font-bold">
              Jogadores ({room.players.length})
            </h2>
          </div>
          <span className="text-[11px] font-mono-ga text-[var(--ga-text-muted)]">
            {participating.length} em jogo
          </span>
        </div>

        <ul className="flex flex-col gap-2">
          {room.players.map((player) => {
            const isMod =
              !room.settings.leaderIsPlaying &&
              player.userId === room.moderatorId;
            return (
              <li
                key={player.userId}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AnimalAvatar
                    avatarUrl={player.avatarUrl}
                    username={player.username}
                    size={32}
                  />
                  <span className="text-sm font-medium truncate">
                    {player.username}
                  </span>
                  {player.isLeader && (
                    <Crown
                      className="w-3.5 h-3.5 text-[var(--ga-warning)] shrink-0"
                      aria-label="Anfitrião"
                    />
                  )}
                  {player.userId === currentUserId && (
                    <span className="text-[10px] font-mono-ga uppercase px-1.5 py-0.5 rounded bg-[var(--ga-accent-soft)] text-[var(--ga-accent-soft-text)]">
                      Tu
                    </span>
                  )}
                  {isMod && (
                    <span className="text-[10px] font-mono-ga uppercase px-1.5 py-0.5 rounded bg-[var(--ga-surface)] border border-[var(--ga-accent)]/50 text-[var(--ga-accent)]">
                      Moderador
                    </span>
                  )}
                </div>

                {isLeader && player.userId !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => kickPlayer(room.roomCode, player.userId)}
                    className="text-[var(--ga-text-muted)] hover:text-[var(--ga-danger)] p-1.5 rounded cursor-pointer"
                    aria-label={`Remover ${player.username}`}
                  >
                    <UserX className="w-4 h-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <CardTitle
          subtitle={
            canConfigure
              ? "Personaliza o modo e as regras antes de iniciar."
              : "Regras configuradas para esta sala."
          }
        >
          Regras da Partida
        </CardTitle>

        <div className="flex flex-col divide-y divide-[var(--ga-border)]">
          <div className="pb-3 flex flex-col gap-2">
            <span className="text-sm font-medium">Modo de Sala</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!canConfigure}
                onClick={() => switchGameMode("CATEGORIES")}
                className={`min-h-[44px] px-3 py-2 rounded-[var(--ga-radius)] text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 ${
                  room.gameMode === "CATEGORIES"
                    ? "bg-[var(--ga-accent)] text-white border-[var(--ga-accent)]"
                    : "bg-[var(--ga-surface-alt)] text-[var(--ga-text)] border-[var(--ga-border)]"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Categorias
              </button>
              <button
                type="button"
                disabled={!canConfigure}
                onClick={() => switchGameMode("MODERATOR")}
                className={`min-h-[44px] px-3 py-2 rounded-[var(--ga-radius)] text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 ${
                  room.gameMode === "MODERATOR"
                    ? "bg-[var(--ga-accent)] text-white border-[var(--ga-accent)]"
                    : "bg-[var(--ga-surface-alt)] text-[var(--ga-text)] border-[var(--ga-border)]"
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                Moderador (Roda)
              </button>
            </div>
          </div>

          <div className="py-3 flex flex-col gap-2">
            <span className="text-sm font-medium">Fonte das Palavras</span>
            <div className="grid grid-cols-3 gap-2">
              {sourceOptions.map((opt) => {
                const active = room.settings.source === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!canConfigure || opt.disabled}
                    onClick={() => patchSettings({ source: opt.id })}
                    className={`min-h-[42px] px-2 py-2 rounded-[var(--ga-radius)] text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? "bg-[var(--ga-accent)] text-white border-[var(--ga-accent)]"
                        : "bg-[var(--ga-surface-alt)] text-[var(--ga-text)] border-[var(--ga-border)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {room.settings.source === "PRESET" && (
              <select
                disabled={!canConfigure}
                value={room.settings.selectedCategory ?? "ALL"}
                onChange={(e) =>
                  patchSettings({ selectedCategory: e.target.value })
                }
                className="w-full min-h-[44px] mt-1 px-3 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] text-sm text-[var(--ga-text)]"
              >
                <option value="ALL">Todas as Categorias (120 pares)</option>
                {WORD_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label} ({cat.pairs.length})
                  </option>
                ))}
              </select>
            )}

            {room.settings.source === "USER_DECK" && canConfigure && (
              <div className="mt-1 flex flex-col gap-1.5">
                {userDecks.length === 0 ? (
                  <div className="text-xs text-[var(--ga-text-muted)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] rounded-[var(--ga-radius)] p-3 flex items-center justify-between">
                    <span>Ainda não criaste nenhum baralho.</span>
                    <Link
                      href="/decks"
                      className="text-[var(--ga-accent)] font-semibold hover:underline"
                    >
                      Criar Baralho
                    </Link>
                  </div>
                ) : (
                  <select
                    value={room.settings.selectedDeckId ?? ""}
                    onChange={(e) =>
                      patchSettings({ selectedDeckId: e.target.value || null })
                    }
                    className="w-full min-h-[44px] px-3 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] text-sm text-[var(--ga-text)]"
                  >
                    <option value="">Seleciona um baralho...</option>
                    {userDecks.map((deck) => (
                      <option key={deck.deckId} value={deck.deckId}>
                        {deck.title} ({deck.pairs.length} pares)
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          <div className="py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium">Número de Impostores</div>
              <div className="text-xs text-[var(--ga-text-muted)]">
                Máximo {maxImpostors} para {participating.length} jogadores
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canConfigure || room.settings.impostorCount <= 1}
                onClick={() =>
                  patchSettings({
                    impostorCount: room.settings.impostorCount - 1,
                  })
                }
                aria-label="Menos um impostor"
                className="w-10 h-10 rounded-[var(--ga-radius)] border border-[var(--ga-border)] bg-[var(--ga-surface-alt)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono-ga text-base font-bold w-6 text-center">
                {room.settings.impostorCount}
              </span>
              <button
                type="button"
                disabled={
                  !canConfigure || room.settings.impostorCount >= maxImpostors
                }
                onClick={() =>
                  patchSettings({
                    impostorCount: room.settings.impostorCount + 1,
                  })
                }
                aria-label="Mais um impostor"
                className="w-10 h-10 rounded-[var(--ga-radius)] border border-[var(--ga-border)] bg-[var(--ga-surface-alt)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <Toggle
            label="Impostor Recebe Palavra Semelhante"
            description="Ativo: Infiltrado (não sabe que é impostor). Desligado: Modo Cego."
            checked={room.settings.impostorReceivesWord}
            disabled={!canConfigure}
            onChange={(checked) =>
              patchSettings({ impostorReceivesWord: checked })
            }
          />

          <Toggle
            label="Último Suspiro do Impostor"
            description="Se apanhado, pode tentar adivinhar a palavra dos Civis para vencer."
            checked={room.settings.allowLastGuess}
            disabled={!canConfigure}
            onChange={(checked) => patchSettings({ allowLastGuess: checked })}
          />

          <Toggle
            label="Modo Caos"
            description="Eventos raros: Todos Impostores ou Zero Impostores (só em Categorias/Baralhos)."
            checked={room.settings.chaosMode}
            disabled={!canConfigure}
            onChange={(checked) => patchSettings({ chaosMode: checked })}
          />
        </div>
      </Card>

      {error && (
        <div className="text-xs text-[var(--ga-danger)] bg-[var(--ga-danger)]/10 border border-[var(--ga-danger)]/30 rounded-[var(--ga-radius)] px-3.5 py-2.5">
          {error}
        </div>
      )}

      {isModerator ? (
        <Button
          type="button"
          size="lg"
          fullWidth
          disabled={busy || !startValidation.ok}
          onClick={handleStart}
        >
          <Play className="w-5 h-5" />
          {room.settings.source === "CUSTOM"
            ? "Escrever Palavras e Distribuir"
            : "Iniciar Partida"}
        </Button>
      ) : (
        <div className="text-center text-xs text-[var(--ga-text-muted)] py-2">
          A aguardar que o Moderador/Anfitrião inicie a partida...
        </div>
      )}

      {!startValidation.ok && isModerator && (
        <p className="text-center text-xs text-[var(--ga-text-muted)]">
          {startValidation.error}
        </p>
      )}

      <Button
        type="button"
        variant="ghost"
        fullWidth
        disabled={busy}
        onClick={handleLeave}
      >
        <LogOut className="w-4 h-4" />
        {isLeader ? "Fechar Sala" : "Sair da Sala"}
      </Button>
    </div>
  );
}
