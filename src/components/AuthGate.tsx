"use client";

import { useState, type FormEvent } from "react";
import { LogIn, ShieldCheck, Sparkles, UserPlus } from "lucide-react";
import { GALogo } from "@/components/GALogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";

export function AuthGate({ subtitle }: { subtitle?: string }) {
  const {
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    signInAsGuest,
    authError,
    clearError,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      if (mode === "login") {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail(email, password);
      }
    } catch {
      // handled in context authError
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuest() {
    setSubmitting(true);
    try {
      await signInAsGuest();
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 my-auto py-4">
      <div className="flex flex-col items-center text-center gap-2">
        <GALogo size={48} />
        <h1 className="font-display text-2xl font-bold text-[var(--ga-text)]">
          Jogo do Impostor
        </h1>
        <p className="text-sm text-[var(--ga-text-muted)] max-w-xs">
          {subtitle ??
            "Entra com a tua conta para criar salas, guardar baralhos e acompanhar as tuas vitórias."}
        </p>
      </div>

      <Card>
        <div className="flex flex-col gap-3">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            disabled={submitting}
            onClick={handleGoogle}
          >
            <ShieldCheck className="w-4 h-4 text-[var(--ga-accent)]" />
            Continuar com Google
          </Button>

          <Button
            type="button"
            variant="ghost"
            fullWidth
            disabled={submitting}
            onClick={handleGuest}
            className="border border-[var(--ga-border)]"
          >
            <Sparkles className="w-4 h-4 text-[var(--ga-accent)]" />
            Entrar como Convidado Rápido
          </Button>

          <div className="flex items-center gap-3 my-1">
            <div className="h-px flex-1 bg-[var(--ga-border)]" />
            <span className="text-[11px] font-mono-ga uppercase text-[var(--ga-text-muted)]">
              ou email
            </span>
            <div className="h-px flex-1 bg-[var(--ga-border)]" />
          </div>

          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
            <Input
              id="auth-email"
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
              id="auth-password"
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

            {authError && (
              <div className="text-xs text-[var(--ga-danger)] bg-[var(--ga-danger)]/10 border border-[var(--ga-danger)]/30 rounded-[var(--ga-radius)] px-3 py-2">
                {authError}
              </div>
            )}

            <Button type="submit" fullWidth disabled={submitting}>
              {mode === "login" ? (
                <>
                  <LogIn className="w-4 h-4" />
                  Entrar
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Criar Conta
                </>
              )}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => {
              clearError();
              setMode(mode === "login" ? "register" : "login");
            }}
            className="text-xs text-[var(--ga-accent)] hover:underline text-center py-1 cursor-pointer"
          >
            {mode === "login"
              ? "Ainda não tens conta? Regista-te aqui"
              : "Já tens conta? Iniciar sessão"}
          </button>
        </div>
      </Card>
    </div>
  );
}
