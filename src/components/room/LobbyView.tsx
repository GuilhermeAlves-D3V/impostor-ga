"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  LogOut,
  Minus,
  Pencil,
  Play,
  Plus,
  QrCode,
  Share2,
  Sparkles,
  UserX,
  Users,
  X,
} from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import {
  MiniProfileModal,
  PROFILE_SETUP_STORAGE_KEY,
} from "@/components/room/MiniProfileModal";
import { RoomQrModal } from "@/components/room/RoomQrModal";
import { RoomRulesModal } from "@/components/room/RoomRulesModal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { PRESET_WORD_PAIRS, WORD_CATEGORIES } from "@/data/wordPairs";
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
  currentUsername: string;
  currentAvatarUrl: string | null;
  userDecks: CustomDeck[];
  justJoined?: boolean;
  onDismissJoined?: () => void;
  onLeftRoom: () => void;
}

export function LobbyView({
  room,
  currentUserId,
  currentUsername,
  currentAvatarUrl,
  userDecks,
  justJoined = false,
  onDismissJoined,
  onLeftRoom,
}: LobbyViewProps) {
  const isLeader = room.leaderId === currentUserId;
  const isModerator = room.moderatorId === currentUserId;
  const moderatorInRoom = room.playerIds.includes(room.moderatorId);
  const canConfigure = isLeader || isModerator;
  const canStart = isModerator || (isLeader && !moderatorInRoom);

  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [openedFromJoin, setOpenedFromJoin] = useState(false);

  // When a friend arrives via invite link, confirm entry and open mini-profile popup right away if they haven't set one up yet.
  useEffect(() => {
    if (!justJoined || isLeader) return;
    let alreadySetUp = false;
    try {
      alreadySetUp =
        window.localStorage.getItem(PROFILE_SETUP_STORAGE_KEY) === "1";
    } catch {
      alreadySetUp = false;
    }
    if (alreadySetUp) return;

    const timer = window.setTimeout(() => {
      setOpenedFromJoin(true);
      setShowProfileModal(true);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [justJoined, isLeader]);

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

  const hostPlayer = room.players.find((p) => p.userId === room.leaderId);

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
          text: `Entra na minha sala "${room.roomName}" no Jogo do Impostor (código ${room.roomCode}):`,
          url,
        });
        return;
      } catch {
        // fallback to copy link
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
    if (!canStart) return;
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
      { id: "PRESET", label: "Baralhos" },
      { id: "USER_DECK", label: "Os Meus" },
      {
        id: "CUSTOM",
        label: "Manual",
        disabled: room.settings.leaderIsPlaying,
      },
    ];

  return (
    <div className="flex flex-col gap-4">
      {justJoined && !isLeader && (
        <div className="flex items-center justify-between gap-2 rounded-[var(--ga-radius)] bg-[var(--ga-success)]/12 border border-[var(--ga-success)]/40 px-3.5 py-2.5 text-xs text-[var(--ga-text)]">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[var(--ga-success)] shrink-0" />
            <span className="truncate font-medium">
              Entraste na sala <strong>{room.roomName}</strong>!
            </span>
          </div>
          {onDismissJoined && (
            <button
              type="button"
              onClick={onDismissJoined}
              aria-label="Fechar confirmação"
              className="inline-flex items-center justify-center w-9 h-9 -mr-1.5 rounded-[var(--ga-radius)] text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {canConfigure ? (
        <Card accent>
          <div className="flex flex-col gap-3">
            <div className="font-display text-base font-bold text-[var(--ga-text)] truncate">
              {room.roomName}
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="font-mono-ga text-3xl font-bold tracking-[0.2em] text-[var(--ga-text)]">
                {room.roomCode}
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopyCode}
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[var(--ga-success)]" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
                {copied ? "Copiado" : "Código"}
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => setShowQrModal(true)}
              >
                <QrCode className="w-4 h-4" aria-hidden="true" />
                QR Code
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                fullWidth
                onClick={handleShareLink}
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                Convidar
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border border-[var(--ga-border)] px-4 py-3">
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold text-[var(--ga-text)] truncate">
              {room.roomName}
            </h1>
            <span className="font-mono-ga text-xs tracking-[0.18em] text-[var(--ga-text-muted)]">
              {room.roomCode}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowQrModal(true)}
              aria-label="Mostrar QR Code da sala"
              title="QR Code da sala"
              className="px-2.5"
            >
              <QrCode className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowRulesModal(true)}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Ver regras
            </Button>
          </div>
        </div>
      )}

      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--ga-accent)]" />
            <h2 className="font-display text-base font-bold">
              Jogadores ({room.players.length})
            </h2>
          </div>
          {canConfigure && (
            <span className="text-[11px] font-mono-ga text-[var(--ga-text-muted)]">
              {participating.length} em jogo
            </span>
          )}
        </div>

        <ul className="flex flex-col gap-2">
          {room.players.map((player) => {
            const isSelf = player.userId === currentUserId;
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
                  {isSelf && (
                    <span className="text-[10px] font-mono-ga uppercase px-1.5 py-0.5 rounded bg-[var(--ga-accent-soft)] text-[var(--ga-accent-soft-text)] shrink-0">
                      Tu
                    </span>
                  )}
                  {isMod && (
                    <span className="text-[10px] font-mono-ga uppercase px-1.5 py-0.5 rounded bg-[var(--ga-surface)] border border-[var(--ga-accent)]/50 text-[var(--ga-accent)] shrink-0">
                      Mod
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0 -mr-1.5">
                  {isSelf && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenedFromJoin(false);
                        setShowProfileModal(true);
                      }}
                      className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--ga-radius)] text-[var(--ga-text-muted)] hover:text-[var(--ga-accent)] hover:bg-[var(--ga-surface)] cursor-pointer"
                      aria-label="Editar o teu nome e imagem"
                      title="Editar nome e imagem"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  {isLeader && !isSelf && (
                    <button
                      type="button"
                      onClick={() => kickPlayer(room.roomCode, player.userId)}
                      className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--ga-radius)] text-[var(--ga-text-muted)] hover:text-[var(--ga-danger)] hover:bg-[var(--ga-surface)] cursor-pointer"
                      aria-label={`Remover ${player.username}`}
                    >
                      <UserX className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      {canConfigure && (
        <Card>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="font-display text-base font-bold text-[var(--ga-text)]">
              Configuração
            </h2>
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 -mr-2 rounded-[var(--ga-radius)] text-xs font-medium text-[var(--ga-text-muted)] hover:text-[var(--ga-accent)] hover:bg-[var(--ga-surface-alt)] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Regras
            </button>
          </div>

          <div className="flex flex-col divide-y divide-[var(--ga-border)]">
            <div className="pb-3 flex flex-col gap-2">
              <span className="text-sm font-medium">Modo</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={room.gameMode === "CATEGORIES"}
                  onClick={() => switchGameMode("CATEGORIES")}
                  className={`min-h-[44px] px-3 py-2 rounded-[var(--ga-radius)] text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    room.gameMode === "CATEGORIES"
                      ? "bg-[var(--ga-accent-solid)] text-white border-[var(--ga-accent-solid)]"
                      : "bg-[var(--ga-surface-alt)] text-[var(--ga-text)] border-[var(--ga-border-strong)]"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Automático
                </button>
                <button
                  type="button"
                  aria-pressed={room.gameMode === "MODERATOR"}
                  onClick={() => switchGameMode("MODERATOR")}
                  className={`min-h-[44px] px-3 py-2 rounded-[var(--ga-radius)] text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    room.gameMode === "MODERATOR"
                      ? "bg-[var(--ga-accent-solid)] text-white border-[var(--ga-accent-solid)]"
                      : "bg-[var(--ga-surface-alt)] text-[var(--ga-text)] border-[var(--ga-border-strong)]"
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  Moderador
                </button>
              </div>
            </div>

            <div className="py-3 flex flex-col gap-2">
              <span className="text-sm font-medium">Palavras</span>
              <div className="grid grid-cols-3 gap-2">
                {sourceOptions.map((opt) => {
                  const active = room.settings.source === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      disabled={opt.disabled}
                      onClick={() => patchSettings({ source: opt.id })}
                      className={`min-h-[44px] px-2 py-2 rounded-[var(--ga-radius)] text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        active
                          ? "bg-[var(--ga-accent-solid)] text-white border-[var(--ga-accent-solid)]"
                          : "bg-[var(--ga-surface-alt)] text-[var(--ga-text)] border-[var(--ga-border-strong)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {room.settings.source === "PRESET" && (
                <select
                  aria-label="Selecionar baralho"
                  value={room.settings.selectedCategory ?? "ALL"}
                  onChange={(e) =>
                    patchSettings({ selectedCategory: e.target.value })
                  }
                  className="w-full min-h-[48px] mt-1 px-3 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border-strong)] text-base text-[var(--ga-text)]"
                >
                  <option value="ALL">
                    Todos os Baralhos ({PRESET_WORD_PAIRS.length} pares)
                  </option>
                  {WORD_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label} ({cat.pairs.length})
                    </option>
                  ))}
                </select>
              )}

              {room.settings.source === "USER_DECK" && (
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
                      aria-label="Selecionar baralho personalizado"
                      value={room.settings.selectedDeckId ?? ""}
                      onChange={(e) =>
                        patchSettings({
                          selectedDeckId: e.target.value || null,
                        })
                      }
                      className="w-full min-h-[48px] px-3 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border-strong)] text-base text-[var(--ga-text)]"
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
                <div className="text-sm font-medium">Impostores</div>
                <div className="text-xs text-[var(--ga-text-muted)]">
                  Máx. {maxImpostors} para{" "}
                  {participating.length === 1
                    ? "1 jogador"
                    : `${participating.length} jogadores`}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={room.settings.impostorCount <= 1}
                  onClick={() =>
                    patchSettings({
                      impostorCount: room.settings.impostorCount - 1,
                    })
                  }
                  aria-label="Menos um impostor"
                  className="w-11 h-11 rounded-[var(--ga-radius)] border border-[var(--ga-border-strong)] bg-[var(--ga-surface-alt)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="font-mono-ga text-base font-bold w-6 text-center">
                  {room.settings.impostorCount}
                </span>
                <button
                  type="button"
                  disabled={room.settings.impostorCount >= maxImpostors}
                  onClick={() =>
                    patchSettings({
                      impostorCount: room.settings.impostorCount + 1,
                    })
                  }
                  aria-label="Mais um impostor"
                  className="w-11 h-11 rounded-[var(--ga-radius)] border border-[var(--ga-border-strong)] bg-[var(--ga-surface-alt)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <Toggle
              label="Palavra para o Impostor"
              description="Ativo: recebe palavra parecida. Desligado: sem palavra."
              checked={room.settings.impostorReceivesWord}
              onChange={(checked) =>
                patchSettings({ impostorReceivesWord: checked })
              }
            />

            <Toggle
              label="Último Suspiro"
              description="Se apanhado, tenta adivinhar a palavra dos Civis."
              checked={room.settings.allowLastGuess}
              onChange={(checked) => patchSettings({ allowLastGuess: checked })}
            />

            <Toggle
              label="Modo Caos"
              description="Rondas raras com todos ou zero impostores."
              checked={room.settings.chaosMode}
              onChange={(checked) => patchSettings({ chaosMode: checked })}
            />
          </div>
        </Card>
      )}

      {error && (
        <div className="text-xs text-[var(--ga-danger)] bg-[var(--ga-danger)]/10 border border-[var(--ga-danger)]/30 rounded-[var(--ga-radius)] px-3.5 py-2.5">
          {error}
        </div>
      )}

      {canStart ? (
        <Button
          type="button"
          size="lg"
          fullWidth
          disabled={busy || !startValidation.ok}
          onClick={handleStart}
        >
          <Play className="w-5 h-5" />
          {room.settings.source === "CUSTOM"
            ? "Escrever Palavras e Começar"
            : "Iniciar Partida"}
        </Button>
      ) : (
        <p className="text-center text-xs text-[var(--ga-text-muted)] py-1">
          A aguardar que {hostPlayer?.username ?? "o anfitrião"} inicie a
          partida...
        </p>
      )}

      {!startValidation.ok && canStart && (
        <p className="text-center text-xs text-[var(--ga-text-muted)]">
          {startValidation.error}
        </p>
      )}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        fullWidth
        disabled={busy}
        onClick={handleLeave}
      >
        <LogOut className="w-4 h-4" />
        {isLeader ? "Fechar Sala" : "Sair da Sala"}
      </Button>

      <MiniProfileModal
        open={showProfileModal}
        roomCode={room.roomCode}
        roomName={room.roomName}
        userId={currentUserId}
        initialUsername={currentUsername}
        initialAvatarUrl={currentAvatarUrl}
        showJoinConfirmation={openedFromJoin}
        onClose={() => {
          setShowProfileModal(false);
          setOpenedFromJoin(false);
        }}
      />

      <RoomRulesModal
        open={showRulesModal}
        room={room}
        onClose={() => setShowRulesModal(false)}
      />

      <RoomQrModal
        open={showQrModal}
        roomCode={room.roomCode}
        roomName={room.roomName}
        onClose={() => setShowQrModal(false)}
        onShareLink={handleShareLink}
        copied={copied}
      />
    </div>
  );
}
