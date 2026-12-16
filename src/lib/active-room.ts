import { ROOM_INACTIVITY_MS } from "@/lib/game-engine";

const ACTIVE_ROOM_KEY = "ga-impostor-active-room";

export interface ActiveRoomRef {
  code: string;
  name: string;
  updatedAt: number;
}

export function getActiveRoom(): ActiveRoomRef | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_ROOM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveRoomRef>;
    if (typeof parsed.code !== "string" || parsed.code.length !== 4) {
      return null;
    }
    const updatedAt =
      typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0;
    if (updatedAt > 0 && Date.now() - updatedAt >= ROOM_INACTIVITY_MS) {
      window.sessionStorage.removeItem(ACTIVE_ROOM_KEY);
      return null;
    }
    return {
      code: parsed.code,
      name: parsed.name || `Sala ${parsed.code}`,
      updatedAt,
    };
  } catch {
    return null;
  }
}

export function setActiveRoom(
  code: string,
  name: string,
  updatedAt: number = Date.now()
): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      ACTIVE_ROOM_KEY,
      JSON.stringify({ code, name, updatedAt })
    );
  } catch {
    // ignore storage errors
  }
}

export function clearActiveRoom(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ACTIVE_ROOM_KEY);
  } catch {
    // ignore storage errors
  }
}
