"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Download,
  Flame,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  Save,
  Share,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
} from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { FirebaseSetupNotice } from "@/components/FirebaseSetupNotice";
import { GoogleIcon } from "@/components/GoogleIcon";
import { PROFILE_SETUP_STORAGE_KEY } from "@/components/room/MiniProfileModal";
import { usePwaInstall } from "@/components/PwaManager";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { CARTOON_ANIMALS, getAnimalByAvatarUrl } from "@/data/animals";
import {
  clearActiveRoom,
  getActiveRoom,
  type ActiveRoomRef,
} from "@/lib/active-room";
import { updatePlayerProfileInRoom } from "@/lib/room-service";
import { updateAvatar, updateUsername } from "@/lib/user-service";

export default function StatsPage() {
  const {
    configured,
    loading,
    firebaseUser,
    profile,
    isGuest,
    authError,
    clearError,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    signOut,
    deleteAccount,
  } = useAuth();
  const { canPromptInstall, isIos, isInstalled, promptInstall } =
    usePwaInstall();

  const [usernameInput, setUsernameInput] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailMode, setEmailMode] = useState<"register" | "login">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [activeRoom, setActiveRoomState] = useState<ActiveRoomRef | null>(null);

  useEffect(() => {
    setActiveRoomState(getActiveRoom());
  }, []);

  if (!configured) return <FirebaseSetupNotice />;

  if (loading || !firebaseUser || !profile) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--ga-accent)]" />
      </div>
    );
  }

  const displayedUsername = usernameInput ?? profile.username;
  const activeAnimalId = getAnimalByAvatarUrl(profile.avatarUrl)?.id ?? null;

  async function handleSaveUsername(e: FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !profile || busy) return;
    setBusy(true);
    setSavedOk(false);
    setError(null);
    try {
      const updated = await updateUsername(
        firebaseUser.uid,
        profile.username,
        displayedUsername
      );
      if (activeRoom) {
        updatePlayerProfileInRoom(
          activeRoom.code,
          firebaseUser.uid,
          updated,
          profile.avatarUrl
        ).catch(() => {});
      }
      try {
        window.localStorage.setItem(PROFILE_SETUP_STORAGE_KEY, "1");
      } catch {
        // ignore
      }
      setSavedOk(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar nome.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectAnimal(animalId: string) {
    if (!firebaseUser || busy) return;
    setError(null);
    try {
      const nextAvatar = `animal:${animalId}`;
      await updateAvatar(firebaseUser.uid, nextAvatar);
      if (activeRoom && profile) {
        updatePlayerProfileInRoom(
          activeRoom.code,
          firebaseUser.uid,
          profile.username,
          nextAvatar
        ).catch(() => {});
      }
      try {
        window.localStorage.setItem(PROFILE_SETUP_STORAGE_KEY, "1");
      } catch {
        // ignore
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao mudar avatar.");
    }
  }

  async function handleGoogleAuth() {
    setAuthBusy(true);
    clearError();
    try {
      await signInWithGoogle();
    } catch {
      // handled in authError
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setAuthBusy(true);
    clearError();
    try {
      if (emailMode === "register") {
        await registerWithEmail(email, password);
      } else {
        await signInWithEmail(email, password);
      }
      setShowEmailForm(false);
    } catch {
      // handled in authError
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleDeleteAccount() {
    if (deleteBusy) return;
    setDeleteBusy(true);
    clearError();
    try {
      await deleteAccount();
      clearActiveRoom();
      setActiveRoomState(null);
      setConfirmDelete(false);
      setUsernameInput(null);
    } catch {
      // handled in authError
    } finally {
      setDeleteBusy(false);
    }
  }

  const statItems = [
    {
      label: "Win Streak Atual",
      value: profile.stats.currentWinStreak,
      highlight: true,
    },
    {
      label: "Melhor Win Streak",
      value: profile.stats.bestWinStreak,
      highlight: true,
    },
    { label: "Partidas Jogadas", value: profile.stats.matchesPlayed },
    { label: "Vitórias como Civil", value: profile.stats.civilWins },
    { label: "Vitórias como Impostor", value: profile.stats.impostorWins },
    {
      label: "Acertos no Último Suspiro",
      value: profile.stats.impostorGuessesCorrect,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Link
          href={activeRoom ? `/room/${activeRoom.code}` : "/"}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 -ml-2 rounded-[var(--ga-radius)] text-xs font-semibold text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:bg-[var(--ga-surface-alt)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {activeRoom ? `Voltar à sala ${activeRoom.code}` : "Voltar"}
        </Link>
        <h1 className="font-display text-lg font-bold">Perfil & Estatísticas</h1>
      </div>

      <Card accent>
        <div className="flex items-center gap-3.5 mb-4">
          <AnimalAvatar
            avatarUrl={profile.avatarUrl}
            username={profile.username}
            size={64}
          />
          <div className="min-w-0">
            <div className="font-display text-lg font-bold text-[var(--ga-text)] truncate">
              {profile.username}
            </div>
            {isGuest ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-ga px-2 py-0.5 rounded bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] text-[var(--ga-text-muted)] mt-1">
                Sessão Convidado (Temporária)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-ga px-2 py-0.5 rounded bg-[var(--ga-success)]/15 border border-[var(--ga-success)]/40 text-[var(--ga-success)] mt-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                {profile.email || "Conta Guardada"}
              </span>
            )}
          </div>
        </div>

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
        <CardTitle subtitle="Escolhe o animal cartoon da tua personagem.">
          Avatar Cartoon
        </CardTitle>

        <div className="grid grid-cols-4 gap-2">
          {CARTOON_ANIMALS.map((animal) => {
            const selected = activeAnimalId === animal.id;
            return (
              <button
                key={animal.id}
                type="button"
                onClick={() => handleSelectAnimal(animal.id)}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-[var(--ga-radius)] border transition-all cursor-pointer ${
                  selected
                    ? "bg-[var(--ga-accent-soft)]/55 border-[var(--ga-accent)]"
                    : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] hover:border-[var(--ga-accent)]/60"
                }`}
              >
                <AnimalAvatar
                  avatarUrl={`animal:${animal.id}`}
                  username={animal.name}
                  size={44}
                />
                <span className="text-[11px] font-medium truncate w-full text-center">
                  {animal.name}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardTitle>Estatísticas & Win Streaks</CardTitle>
        <div className="grid grid-cols-2 gap-2.5">
          {statItems.map((item) => (
            <div
              key={item.label}
              className={`rounded-[var(--ga-radius)] border p-3 ${
                item.highlight
                  ? "bg-[var(--ga-accent-soft)]/30 border-[var(--ga-accent)]/50"
                  : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)]"
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono-ga text-2xl font-bold text-[var(--ga-text)]">
                {item.highlight && (
                  <Flame className="w-5 h-5 text-[var(--ga-accent)]" />
                )}
                <span>{item.value}</span>
              </div>
              <div className="text-xs text-[var(--ga-text-muted)] mt-0.5">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle subtitle="Instala o Impostor no ecrã principal para abrir em ecrã inteiro como app nativa.">
          Instalar App no Telemóvel
        </CardTitle>

        {isInstalled ? (
          <div className="inline-flex items-center gap-2 text-xs text-[var(--ga-success)] font-medium">
            <Check className="w-4 h-4" />
            App já instalada e a correr em modo standalone!
          </div>
        ) : canPromptInstall ? (
          <Button type="button" fullWidth onClick={promptInstall}>
            <Download className="w-4 h-4" />
            Instalar Impostor · GA
          </Button>
        ) : isIos ? (
          <p className="text-xs text-[var(--ga-text-muted)] leading-relaxed">
            No Safari (iPhone/iPad), toca no botão{" "}
            <Share className="inline w-3.5 h-3.5 mx-0.5 text-[var(--ga-accent)]" />{" "}
            <strong>Partilhar</strong> em baixo e escolhe{" "}
            <strong>Adicionar ao ecrã principal</strong>.
          </p>
        ) : (
          <div className="flex items-start gap-2.5 text-xs text-[var(--ga-text-muted)] leading-relaxed">
            <Smartphone className="w-4 h-4 text-[var(--ga-accent)] shrink-0 mt-0.5" />
            <span>
              Abre o menu do browser (⋮ no Chrome/Android ou ícone de instalação
              na barra de endereço no PC) e escolhe{" "}
              <strong>Instalar aplicação</strong>.
            </span>
          </div>
        )}
      </Card>

      {isGuest ? (
        <Card>
          <CardTitle subtitle="Opcional: inicia sessão para não perderes as tuas Win Streaks, nome e baralhos se mudares de telemóvel.">
            Guardar Progresso na Conta
          </CardTitle>

          <div className="flex flex-col gap-2.5">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={authBusy}
              onClick={handleGoogleAuth}
            >
              <GoogleIcon size={18} />
              Continuar com Google
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              fullWidth
              onClick={() => {
                clearError();
                setShowEmailForm((v) => !v);
              }}
            >
              <Mail className="w-4 h-4" />
              {showEmailForm ? "Esconder Email" : "Ou usar Email e Palavra-passe"}
            </Button>

            {showEmailForm && (
              <form
                onSubmit={handleEmailSubmit}
                className="flex flex-col gap-2.5 pt-2 border-t border-[var(--ga-border)]"
              >
                <Input
                  id="profile-email"
                  type="email"
                  label="Email"
                  placeholder="tu@exemplo.com"
                  value={email}
                  onChange={(e) => {
                    clearError();
                    setEmail(e.target.value);
                  }}
                  required
                />
                <Input
                  id="profile-password"
                  type="password"
                  label="Palavra-passe"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => {
                    clearError();
                    setPassword(e.target.value);
                  }}
                  minLength={6}
                  required
                />

                <Button type="submit" fullWidth disabled={authBusy}>
                  {emailMode === "register" ? (
                    <>
                      <UserPlus className="w-4 h-4" />
                      Guardar esta Sessão com Email
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      Entrar numa Conta Existente
                    </>
                  )}
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    setEmailMode(
                      emailMode === "register" ? "login" : "register"
                    );
                  }}
                  className="text-xs text-[var(--ga-accent)] hover:underline text-center py-1 cursor-pointer"
                >
                  {emailMode === "register"
                    ? "Já tens conta? Entrar na conta existente"
                    : "Queres guardar esta sessão convidado? Criar conta"}
                </button>
              </form>
            )}

            {authError && (
              <div className="text-xs text-[var(--ga-danger)] bg-[var(--ga-danger)]/10 border border-[var(--ga-danger)]/30 rounded-[var(--ga-radius)] px-3 py-2">
                {authError}
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Button type="button" variant="secondary" fullWidth onClick={signOut}>
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Terminar Sessão (Voltar a Convidado)
        </Button>
      )}

      <Card>
        <div className="flex flex-col gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-[var(--ga-text)]">
              Privacidade e Dados
            </h2>
            <p className="text-xs text-[var(--ga-text-muted)] mt-0.5">
              Podes apagar permanentemente o teu perfil, baralhos personalizados e estatísticas a qualquer momento.
            </p>
          </div>

          {!confirmDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              fullWidth
              disabled={deleteBusy}
              onClick={() => setConfirmDelete(true)}
              className="text-[var(--ga-danger)] hover:text-[var(--ga-danger)] hover:bg-[var(--ga-danger)]/10"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Apagar Conta e Dados
            </Button>
          ) : (
            <div className="rounded-[var(--ga-radius)] border border-[var(--ga-danger)]/40 bg-[var(--ga-danger)]/10 p-3 flex flex-col gap-2.5">
              <p className="text-xs text-[var(--ga-text)] font-medium">
                Tens a certeza? Esta ação é irreversível e elimina o teu perfil,
                win streaks e baralhos guardados.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={deleteBusy}
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={deleteBusy}
                  onClick={handleDeleteAccount}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Confirmar
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
