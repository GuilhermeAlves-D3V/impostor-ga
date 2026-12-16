"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, CheckCircle2, X } from "lucide-react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CARTOON_ANIMALS, getAnimalByAvatarUrl } from "@/data/animals";
import { updatePlayerProfileInRoom } from "@/lib/room-service";
import { updateProfileIdentity } from "@/lib/user-service";

export const PROFILE_SETUP_STORAGE_KEY = "ga-impostor-profile-setup";

interface MiniProfileModalProps {
  open: boolean;
  roomCode: string;
  roomName: string;
  userId: string;
  initialUsername: string;
  initialAvatarUrl: string | null;
  showJoinConfirmation?: boolean;
  onClose: () => void;
}

export function MiniProfileModal({
  open,
  roomCode,
  roomName,
  userId,
  initialUsername,
  initialAvatarUrl,
  showJoinConfirmation = false,
  onClose,
}: MiniProfileModalProps) {
  const [name, setName] = useState(initialUsername);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setName(initialUsername);
      setAvatarUrl(initialAvatarUrl);
      setError(null);
    }
  }, [open, initialUsername, initialAvatarUrl]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        handleKeepCurrent();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      opener?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, busy]);

  if (!open) return null;

  const activeAnimalId = getAnimalByAvatarUrl(avatarUrl)?.id ?? null;

  function markSetupDone() {
    try {
      window.localStorage.setItem(PROFILE_SETUP_STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
  }

  function handleKeepCurrent() {
    markSetupDone();
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 32) {
      setError("O nome deve ter entre 2 e 32 caracteres.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await updateProfileIdentity(userId, trimmed, avatarUrl);
      await updatePlayerProfileInRoom(roomCode, userId, trimmed, avatarUrl);
      markSetupDone();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível guardar o perfil."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mini-profile-title"
      onClick={() => {
        if (!busy) handleKeepCurrent();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-[440px] rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border border-[var(--ga-border-strong)] p-4 shadow-2xl max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            {showJoinConfirmation && (
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ga-success)] bg-[var(--ga-success)]/12 border border-[var(--ga-success)]/35 rounded-full px-2.5 py-0.5 mb-2 max-w-full">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Entraste na sala {roomName} ({roomCode})
                </span>
              </div>
            )}
            <h2
              id="mini-profile-title"
              className="font-display text-lg font-bold text-[var(--ga-text)]"
            >
              O teu mini perfil
            </h2>
            <p className="text-xs text-[var(--ga-text-muted)]">
              Escolhe o teu nome e imagem para esta sala.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleKeepCurrent}
            aria-label="Fechar"
            className="inline-flex items-center justify-center w-11 h-11 -mr-1.5 -mt-1.5 rounded-[var(--ga-radius)] text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:bg-[var(--ga-surface-alt)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="flex items-center gap-3">
            <AnimalAvatar
              avatarUrl={avatarUrl}
              username={name || initialUsername}
              size={54}
            />
            <div className="flex-1 min-w-0">
              <Input
                id="mini-profile-name"
                label="Nome"
                placeholder="Ex: João"
                value={name}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  setError(null);
                  setName(e.target.value);
                }}
                minLength={2}
                maxLength={32}
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[var(--ga-text-muted)]">
                Imagem (opcional)
              </span>
              <span className="text-xs text-[var(--ga-text-muted)]">
                Desliza para ver mais
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 max-h-[254px] overflow-y-auto pr-0.5 pb-1">
              {CARTOON_ANIMALS.map((animal) => {
                const selected = activeAnimalId === animal.id;
                return (
                  <button
                    key={animal.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAvatarUrl(`animal:${animal.id}`)}
                    className={`flex flex-col items-center justify-center gap-1 min-h-[68px] p-1.5 rounded-[var(--ga-radius)] border transition-colors cursor-pointer ${
                      selected
                        ? "bg-[var(--ga-accent-soft)]/55 border-[var(--ga-accent)]"
                        : "bg-[var(--ga-surface-alt)] border-[var(--ga-border)] hover:border-[var(--ga-accent)]/60"
                    }`}
                  >
                    <AnimalAvatar
                      avatarUrl={`animal:${animal.id}`}
                      username={animal.name}
                      size={36}
                    />
                    <span className="text-[11px] font-medium truncate w-full text-center">
                      {animal.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs text-[var(--ga-danger)] bg-[var(--ga-danger)]/10 border border-[var(--ga-danger)]/30 rounded-[var(--ga-radius)] px-3 py-2"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <Button type="submit" size="lg" fullWidth disabled={busy}>
              <Check className="w-4 h-4" aria-hidden="true" />
              Guardar e ficar pronto
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              fullWidth
              disabled={busy}
              onClick={handleKeepCurrent}
            >
              Manter assim
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
