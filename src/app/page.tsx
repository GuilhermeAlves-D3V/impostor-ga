"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Layers,
  Loader2,
  Plus,
  Users,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { FirebaseSetupNotice } from "@/components/FirebaseSetupNotice";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { createRoom, joinRoom } from "@/lib/room-service";

export default function HomePage() {
  const router = useRouter();
  const { configured, loading, firebaseUser, profile } = useAuth();

  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!configured) {
    return <FirebaseSetupNotice />;
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--ga-accent)]" />
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <AuthGate />;
  }

  async function handleCreateRoom() {
    if (!firebaseUser || !profile || busy) return;
    setBusy(true);
    setError(null);
    try {
      const code = await createRoom(firebaseUser.uid, profile.username);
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
      const code = await joinRoom(joinCode, firebaseUser.uid, profile.username);
      router.push(`/room/${code}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível entrar na sala."
      );
      setBusy(false);
    }
  }

  const totalWins = profile.stats.civilWins + profile.stats.impostorWins;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 px-1">
        <div>
          <span className="text-xs text-[var(--ga-text-muted)]">Bem-vindo,</span>
          <h1 className="font-display text-xl font-bold text-[var(--ga-text)]">
            {profile.username}
          </h1>
        </div>
        <Link
          href="/stats"
          className="text-xs font-mono-ga px-2.5 py-1.5 rounded-[var(--ga-radius)] bg-[var(--ga-surface)] border border-[var(--ga-border)] text-[var(--ga-text-muted)] hover:border-[var(--ga-accent)] hover:text-[var(--ga-text)] transition-colors"
        >
          {profile.stats.matchesPlayed} jogos · {totalWins} vitórias
        </Link>
      </div>

      <Card accent>
        <CardTitle subtitle="Gera um código de 4 letras para os teus amigos entrarem no telemóvel.">
          Criar Nova Sala
        </CardTitle>
        <Button
          type="button"
          size="lg"
          fullWidth
          disabled={busy}
          onClick={handleCreateRoom}
        >
          <Plus className="w-5 h-5" />
          Criar Sala como Party Leader
        </Button>
      </Card>

      <Card>
        <CardTitle subtitle="Introduz o código de 4 caracteres partilhado pelo anfitrião.">
          Entrar numa Sala
        </CardTitle>
        <form onSubmit={handleJoinRoom} className="flex flex-col gap-3">
          <Input
            id="room-code-input"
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

      <div className="grid grid-cols-2 gap-3">
        <Link href="/decks" className="block">
          <Card className="h-full hover:border-[var(--ga-accent)] transition-colors">
            <Layers className="w-5 h-5 text-[var(--ga-accent)] mb-2" />
            <div className="font-display text-sm font-bold">
              Meus Baralhos
            </div>
            <p className="text-xs text-[var(--ga-text-muted)] mt-0.5">
              {profile.customDecks.length} baralho(s) guardado(s)
            </p>
          </Card>
        </Link>

        <Link href="/stats" className="block">
          <Card className="h-full hover:border-[var(--ga-accent)] transition-colors">
            <BarChart3 className="w-5 h-5 text-[var(--ga-accent)] mb-2" />
            <div className="font-display text-sm font-bold">
              Perfil & Stats
            </div>
            <p className="text-xs text-[var(--ga-text-muted)] mt-0.5">
              Alterar nome e ver histórico
            </p>
          </Card>
        </Link>
      </div>
    </div>
  );
}
