"use client";

import { useEffect, useRef } from "react";
import { Check, QrCode, Share2, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/Button";

interface RoomQrModalProps {
  open: boolean;
  roomCode: string;
  roomName: string;
  onClose: () => void;
  onShareLink: () => void;
  copied?: boolean;
}

export function RoomQrModal({
  open,
  roomCode,
  roomName,
  onClose,
  onShareLink,
  copied = false,
}: RoomQrModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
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
  }, [open, onClose]);

  if (!open) return null;

  const inviteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/room/${roomCode}`
      : `/room/${roomCode}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-qr-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-[380px] rounded-[var(--ga-radius-lg)] bg-[var(--ga-surface)] border border-[var(--ga-border-strong)] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <QrCode
              className="w-4 h-4 text-[var(--ga-accent)] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="room-qr-title"
              className="font-display text-base font-bold text-[var(--ga-text)] truncate"
            >
              Entrar por QR Code
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar QR Code"
            className="inline-flex items-center justify-center w-11 h-11 -mr-1.5 rounded-[var(--ga-radius)] text-[var(--ga-text-muted)] hover:text-[var(--ga-text)] hover:bg-[var(--ga-surface-alt)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-[var(--ga-text-muted)] mb-4">
          Aponta a câmara do telemóvel para entrar diretamente em{" "}
          <strong className="text-[var(--ga-text)]">{roomName}</strong>.
        </p>

        <div className="flex flex-col items-center gap-3 mb-4">
          <div className="rounded-[var(--ga-radius-lg)] bg-white p-3.5 shadow-inner border border-zinc-200">
            <QRCodeSVG
              value={inviteUrl}
              size={220}
              level="M"
              bgColor="#ffffff"
              fgColor="#09090b"
              marginSize={2}
              title={`QR Code para entrar na sala ${roomName} (${roomCode})`}
            />
          </div>

          <div className="text-center">
            <div className="font-mono-ga text-2xl font-bold tracking-[0.24em] text-[var(--ga-text)]">
              {roomCode}
            </div>
            <div className="text-[11px] font-mono-ga text-[var(--ga-text-muted)] mt-0.5 break-all">
              {inviteUrl.replace(/^https?:\/\//, "")}
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="md"
          fullWidth
          onClick={onShareLink}
        >
          {copied ? (
            <Check
              className="w-4 h-4 text-[var(--ga-success)]"
              aria-hidden="true"
            />
          ) : (
            <Share2 className="w-4 h-4" aria-hidden="true" />
          )}
          {copied ? "Link Copiado!" : "Partilhar Link"}
        </Button>
      </div>
    </div>
  );
}
