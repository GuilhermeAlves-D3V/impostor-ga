"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { FirebaseSetupNotice } from "@/components/FirebaseSetupNotice";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { getActiveRoom, type ActiveRoomRef } from "@/lib/active-room";
import { normalizeWord } from "@/lib/game-engine";
import { saveCustomDecks } from "@/lib/user-service";
import type { CustomDeck, WordPair } from "@/types/game";

export default function DecksPage() {
  const { configured, loading, firebaseUser, profile } = useAuth();

  const [title, setTitle] = useState("");
  const [civilWord, setCivilWord] = useState("");
  const [impostorWord, setImpostorWord] = useState("");
  const [draftPairs, setDraftPairs] = useState<WordPair[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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

  function handleAddPair() {
    const civil = civilWord.trim();
    const impostor = impostorWord.trim();
    if (!civil || !impostor) {
      setError("Preenche a palavra dos Civis e a palavra do Impostor.");
      return;
    }
    if (normalizeWord(civil) === normalizeWord(impostor)) {
      setError("A palavra do Impostor deve ser diferente da palavra dos Civis.");
      return;
    }
    setError(null);
    setDraftPairs((prev) => [...prev, { civil, impostor }]);
    setCivilWord("");
    setImpostorWord("");
  }

  async function handleSaveDeck(e: FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    if (profile.customDecks.length >= 50) {
      setError("Atingiste o limite máximo de 50 baralhos personalizados.");
      return;
    }
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Dá um título ao baralho.");
      return;
    }
    if (draftPairs.length === 0) {
      setError("Adiciona pelo menos 1 par de palavras ao baralho.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const deckId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `deck-${Date.now()}`;
      const newDeck: CustomDeck = {
        deckId,
        title: cleanTitle,
        pairs: draftPairs,
      };
      await saveCustomDecks(firebaseUser.uid, [
        ...profile.customDecks,
        newDeck,
      ]);
      setTitle("");
      setDraftPairs([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao guardar baralho."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteDeck(deckId: string) {
    if (!firebaseUser || !profile || busy) return;
    setBusy(true);
    try {
      await saveCustomDecks(
        firebaseUser.uid,
        profile.customDecks.filter((d) => d.deckId !== deckId)
      );
    } finally {
      setBusy(false);
    }
  }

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
        <h1 className="font-display text-lg font-bold">
          Baralhos Personalizados
        </h1>
      </div>

      <Card accent>
        <CardTitle subtitle="Cria pares temáticos (ex: grupo de amigos, faculdade, trabalho) para usar nas tuas salas.">
          Novo Baralho
        </CardTitle>

        <form onSubmit={handleSaveDeck} className="flex flex-col gap-3">
          <Input
            id="deck-title"
            label="Nome do Baralho"
            placeholder="Ex: Piadas do Grupo"
            value={title}
            onChange={(e) => {
              setError(null);
              setTitle(e.target.value);
            }}
          />

          <div className="grid grid-cols-2 gap-2">
            <Input
              id="pair-civil"
              label="Palavra Civil"
              placeholder="Ex: Café"
              value={civilWord}
              onChange={(e) => setCivilWord(e.target.value)}
            />
            <Input
              id="pair-impostor"
              label="Palavra Impostor"
              placeholder="Ex: Chá"
              value={impostorWord}
              onChange={(e) => setImpostorWord(e.target.value)}
            />
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddPair}
          >
            <Plus className="w-4 h-4" />
            Adicionar Par ({draftPairs.length})
          </Button>

          {draftPairs.length > 0 && (
            <ul className="flex flex-col gap-1.5 max-h-44 overflow-y-auto">
              {draftPairs.map((pair, idx) => (
                <li
                  key={`${pair.civil}-${pair.impostor}-${idx}`}
                  className="flex items-center justify-between text-xs px-3 py-2 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)]"
                >
                  <span>
                    <strong>{pair.civil}</strong> vs {pair.impostor}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftPairs((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="inline-flex items-center justify-center w-11 h-11 -my-2 -mr-2 text-[var(--ga-text-muted)] hover:text-[var(--ga-danger)] cursor-pointer shrink-0"
                    aria-label="Remover par"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <div className="text-xs text-[var(--ga-danger)]">{error}</div>
          )}

          <Button type="submit" fullWidth disabled={busy}>
            Guardar Baralho na Conta
          </Button>
        </form>
      </Card>

      <Card>
        <CardTitle>Os Teus Baralhos ({profile.customDecks.length})</CardTitle>
        {profile.customDecks.length === 0 ? (
          <p className="text-xs text-[var(--ga-text-muted)]">
            Ainda não tens baralhos guardados.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {profile.customDecks.map((deck) => (
              <li
                key={deck.deckId}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)]"
              >
                <div>
                  <div className="text-sm font-semibold">{deck.title}</div>
                  <div className="text-xs text-[var(--ga-text-muted)]">
                    {deck.pairs.length} pares de palavras
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDeleteDeck(deck.deckId)}
                  className="inline-flex items-center justify-center w-11 h-11 -mr-1.5 text-[var(--ga-text-muted)] hover:text-[var(--ga-danger)] cursor-pointer shrink-0"
                  aria-label={`Apagar ${deck.title}`}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
