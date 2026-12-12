"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaContextValue {
  canPromptInstall: boolean;
  isIos: boolean;
  isInstalled: boolean;
  promptInstall: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue>({
  canPromptInstall: false,
  isIos: false,
  isInstalled: false,
  promptInstall: async () => {},
});

const DISMISS_KEY = "ga-impostor-pwa-dismissed";

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIos(iosDevice && !standalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  }, [deferredPrompt]);

  return (
    <PwaContext.Provider
      value={{
        canPromptInstall: Boolean(deferredPrompt),
        isIos,
        isInstalled,
        promptInstall,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}

export function usePwaInstall() {
  return useContext(PwaContext);
}

export function PwaInstallBanner() {
  const { canPromptInstall, isIos, isInstalled, promptInstall } =
    usePwaInstall();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  if (isInstalled || dismissed || (!canPromptInstall && !isIos)) {
    return null;
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  }

  return (
    <div className="rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border border-[var(--ga-accent)]/60 p-3.5 flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <Smartphone className="w-4 h-4 text-[var(--ga-accent)] shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="font-display text-sm font-bold text-[var(--ga-text)]">
            Instalar Impostor no Telemóvel
          </div>
          {canPromptInstall ? (
            <div className="mt-2">
              <Button
                type="button"
                size="sm"
                onClick={promptInstall}
              >
                <Download className="w-3.5 h-3.5" />
                Instalar App
              </Button>
            </div>
          ) : (
            <p className="text-xs text-[var(--ga-text-muted)] mt-1 leading-relaxed">
              No Safari, toca em{" "}
              <Share className="inline w-3.5 h-3.5 mx-0.5 text-[var(--ga-accent)]" />{" "}
              <strong>Partilhar</strong> e escolhe{" "}
              <strong>Adicionar ao ecrã principal</strong>.
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Fechar aviso de instalação"
        className="text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] p-1 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
