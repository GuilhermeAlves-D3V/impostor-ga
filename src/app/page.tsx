"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Crown,
  Flame,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { FirebaseSetupNotice } from "@/components/FirebaseSetupNotice";
import { PROFILE_SETUP_STORAGE_KEY } from "@/components/room/MiniProfileModal";
import { PwaInstallBanner } from "@/components/PwaManager";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import {
  clearActiveRoom,
  getActiveRoom,
  type ActiveRoomRef,
} from "@/lib/active-room";
import { createRoom, joinRoom } from "@/lib/room-service";
import { updateUsername } from "@/lib/user-service";
import type { GameMode } from "@/types/game";

export default function HomePage() {
  const router = useRouter();
  const { configured, loading, firebaseUser, profile, isGuest, authError } =
    useAuth();

  const [selectedMode, setSelectedMode] = useState<GameMode>("CATEGORIES");
  const [roomName, setRoomName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joinUsername, setJoinUsername] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeRoom, setActiveRoomState] = useState<ActiveRoomRef | null>(null);

  useEffect(() => {
    setActiveRoomState(getActiveRoom());
  }, []);

  if (!configured) {
    return <FirebaseSetupNotice />;
  }

  if (loading || !firebaseUser || !profile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-xs text-[var(--ga-text-muted)]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--ga-accent)]" />
        <span>A preparar a tua sessão...</span>
        {authError && (
          <p className="text-[var(--ga-danger)] text-center max-w-xs">
            {authError}
          </p>
        )}
      </div>
    );
  }

  const effectiveJoinName = joinUsername ?? profile.username;

  async function handleCreateRoom(e: FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !profile || busy) return;
    setBusy(true);
    setError(null);
    try {
      const code = await createRoom({
        leaderId: firebaseUser.uid,
        leaderUsername: profile.username,
        leaderAvatarUrl: profile.avatarUrl,
        roomName,
        gameMode: selectedMode,
      });
      router.push(`/room/${code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar sala.");
      setBusy(false);
    }
  }

  async function handleJoinRoom(e: FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !profile || busy) return;
    setBusy(true);
    setError(null);
    try {
      let playerName = profile.username;
      const trimmedInput = effectiveJoinName.trim();
      if (trimmedInput && trimmedInput !== profile.username) {
        playerName = await updateUsername(
          firebaseUser.uid,
          profile.username,
          trimmedInput
        );
        try {
          window.localStorage.setItem(PROFILE_SETUP_STORAGE_KEY, "1");
        } catch {
          // ignore
        }
      }
      const code = await joinRoom(
        joinCode,
        firebaseUser.uid,
        playerName,
        profile.avatarUrl
      );
      router.push(`/room/${code}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível entrar na sala."
      );
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PwaInstallBanner />
      {activeRoom && (
        <div className="flex items-center justify-between gap-2 rounded-[var(--ga-radius-lg)] bg-[var(--ga-accent-soft)]/55 border border-[var(--ga-accent)] px-3.5 py-2.5">
          <Link
            href={`/room/${activeRoom.code}`}
            className="flex-1 min-w-0 flex items-center justify-between gap-2 min-h-[40px]"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--ga-accent-soft-text)]">
                Tens uma sala aberta
              </div>
              <div className="font-display text-sm font-bold text-[var(--ga-text)] truncate">
                {activeRoom.name} ·{" "}
                <span className="font-mono-ga">{activeRoom.code}</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ga-accent-soft-text)] shrink-0">
              Voltar
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </Link>
          <button
            type="button"
            onClick={() => {
              clearActiveRoom();
              setActiveRoomState(null);
            }}
            aria-label="Dispensar atalho da sala"
            className="inline-flex items-center justify-center w-9 h-9 -mr-1 rounded-[var(--ga-radius)] text-[var(--ga-accent-soft-text)]/80 hover:text-[var(--ga-text)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <Link
        href="/stats"
        className="flex items-center justify-between gap-3 rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border border-[var(--ga-border)] hover:border-[var(--ga-accent)] px-3.5 py-2.5 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <AnimalAvatar
            avatarUrl={profile.avatarUrl}
            username={profile.username}
            size={42}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-sm font-bold text-[var(--ga-text)] truncate">
                {profile.username}
              </span>
              {isGuest && (
                <span className="text-[10px] font-mono-ga uppercase px-1.5 py-0.5 rounded bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] text-[var(--ga-text-muted)] shrink-0">
                  Convidado
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--ga-text-muted)]">
              {isGuest
                ? "Toca para mudar animal, nome ou guardar win streaks"
                : "Ver perfil, estatísticas e win streaks"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 text-xs font-mono-ga text-[var(--ga-accent)] shrink-0">
          <Flame className="w-3.5 h-3.5" />
          <span>{profile.stats.currentWinStreak}</span>
        </div>
      </Link>

      <Card accent>
        <CardTitle subtitle="Escolhe o modo de jogo e cria uma sala para os teus amigos.">
          Criar Sala
        </CardTitle>

        <form onSubmit={handleCreateRoom} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedMode("CATEGORIES")}
              className={`rounded-[var(--ga-radius)] border p-3 text-left transition-colors cursor-pointer ${
                selectedMode === "CATEGORIES"
                  ? "bg-[var(--ga-accent-soft)]/55 border-[var(--ga-accent)]"
                  : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] hover:border-[var(--ga-accent)]/60"
              }`}
            >
              <div className="flex items-center gap-1.5 font-display text-sm font-bold text-[var(--ga-text)]">
                <Sparkles className="w-4 h-4 text-[var(--ga-accent)] shrink-0" />
                Categorias
              </div>
              <p className="text-xs text-[var(--ga-text-muted)] mt-1 leading-snug">
                Palavras automáticas por tema. Todos jogam.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMode("MODERATOR")}
              className={`rounded-[var(--ga-radius)] border p-3 text-left transition-colors cursor-pointer ${
                selectedMode === "MODERATOR"
                  ? "bg-[var(--ga-accent-soft)]/55 border-[var(--ga-accent)]"
                  : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] hover:border-[var(--ga-accent)]/60"
              }`}
            >
              <div className="flex items-center gap-1.5 font-display text-sm font-bold text-[var(--ga-text)]">
                <Crown className="w-4 h-4 text-[var(--ga-warning)] shrink-0" />
                Moderador
              </div>
              <p className="text-xs text-[var(--ga-text-muted)] mt-1 leading-snug">
                1 moderador escreve as palavras e roda por ronda.
              </p>
            </button>
          </div>

          <Input
            id="room-name-input"
            label="Nome da Sala (opcional)"
            placeholder="Ex: Noite de Sexta"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            maxLength={60}
          />

          <Button type="submit" size="lg" fullWidth disabled={busy}>
            <Plus className="w-5 h-5" />
            Criar Sala ({selectedMode === "CATEGORIES" ? "Categorias" : "Moderador"})
          </Button>
        </form>
      </Card>

      <Card>
        <CardTitle subtitle="Introduz o código da sala e confirma o teu nome antes de entrar.">
          Juntar a Sala
        </CardTitle>

        <form onSubmit={handleJoinRoom} className="flex flex-col gap-3">
          <Input
            id="room-code-input"
            label="Código da Sala"
            placeholder="EX: K7P4"
            value={joinCode}
            onChange={(e) => {
              setError(null);
              setJoinCode(e.target.value.toUpperCase().slice(0, 4));
            }}
            maxLength={4}
            className="font-mono-ga text-center text-xl tracking-[0.25em] uppercase"
            required
          />

          <Input
            id="join-username-input"
            label="O teu Nome na Sala"
            placeholder="Ex: Raposa Veloz"
            value={effectiveJoinName}
            onChange={(e) => {
              setError(null);
              setJoinUsername(e.target.value);
            }}
            minLength={2}
            maxLength={32}
            required
          />

          {error && (
            <div className="text-xs text-[var(--ga-danger)] bg-[var(--ga-danger)]/10 border border-[var(--ga-danger)]/30 rounded-[var(--ga-radius)] px-3 py-2">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="secondary"
            size="lg"
            fullWidth
            disabled={busy || joinCode.trim().length !== 4}
          >
            <Users className="w-4 h-4" />
            Entrar na Sala
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
      </Card>

      <Link
        href="/decks"
        className="flex items-center justify-between rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border border-[var(--ga-border)] hover:border-[var(--ga-accent)] px-4 py-3 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-[var(--ga-accent)]" />
          <div>
            <div className="font-display text-sm font-bold">
              Meus Baralhos Personalizados
            </div>
            <div className="text-xs text-[var(--ga-text-muted)]">
              {profile.customDecks.length} baralho(s) guardado(s)
            </div>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-[var(--ga-text-muted)]" />
      </Link>
    </div>
  );
}
