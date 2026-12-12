"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Loader2, LogOut, Save } from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { FirebaseSetupNotice } from "@/components/FirebaseSetupNotice";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { updateUsername } from "@/lib/user-service";

export default function StatsPage() {
  const { configured, loading, firebaseUser, profile, signOut } = useAuth();

  const [usernameInput, setUsernameInput] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!configured) return <FirebaseSetupNotice />;

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--ga-accent)]" />
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <AuthGate subtitle="Inicia sessão para ver o teu perfil." />;
  }

  const displayedUsername = usernameInput ?? profile.username;

  async function handleSaveUsername(e: FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !profile || busy) return;
    setBusy(true);
    setSavedOk(false);
    setError(null);
    try {
      await updateUsername(
        firebaseUser.uid,
        profile.username,
        displayedUsername
      );
      setSavedOk(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar nome.");
    } finally {
      setBusy(false);
    }
  }

  const statItems = [
    { label: "Partidas Jogadas", value: profile.stats.matchesPlayed },
    { label: "Vitórias como Civil", value: profile.stats.civilWins },
    { label: "Vitórias como Impostor", value: profile.stats.impostorWins },
    {
      label: "Acertos no Último Suspiro",
      value: profile.stats.impostorGuessesCorrect,
    },
    {
      label: "Expulso por Engano (Civil)",
      value: profile.stats.timesVotedOutAsCivil,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Link href="/">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </Button>
        </Link>
        <h1 className="font-display text-lg font-bold">Perfil & Estatísticas</h1>
      </div>

      <Card accent>
        <CardTitle subtitle="O teu nome único visível para todos os jogadores na sala.">
          Identidade na Sala
        </CardTitle>

        <form onSubmit={handleSaveUsername} className="flex flex-col gap-3">
          <Input
            id="username-edit"
            label="Nome de Jogador"
            value={displayedUsername}
            onChange={(e) => {
              setSavedOk(false);
              setError(null);
              setUsernameInput(e.target.value);
            }}
            minLength={2}
            maxLength={32}
            required
          />

          {error && (
            <div className="text-xs text-[var(--ga-danger)]">{error}</div>
          )}
          {savedOk && (
            <div className="inline-flex items-center gap-1.5 text-xs text-[var(--ga-success)]">
              <Check className="w-4 h-4" />
              Nome atualizado!
            </div>
          )}

          <Button type="submit" disabled={busy}>
            <Save className="w-4 h-4" />
            Guardar Nome
          </Button>
        </form>
      </Card>

      <Card>
        <CardTitle>Estatísticas da Conta</CardTitle>
        <div className="grid grid-cols-2 gap-2.5">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] p-3"
            >
              <div className="font-mono-ga text-2xl font-bold text-[var(--ga-text)]">
                {item.value}
              </div>
              <div className="text-xs text-[var(--ga-text-muted)] mt-0.5">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Button type="button" variant="danger" fullWidth onClick={signOut}>
        <LogOut className="w-4 h-4" />
        Terminar Sessão
      </Button>
    </div>
  );
}
