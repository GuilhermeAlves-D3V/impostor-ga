const ACTIVE_ROOM_KEY = "ga-impostor-active-room";

export interface ActiveRoomRef {
  code: string;
  name: string;
}

export function getActiveRoom(): ActiveRoomRef | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_ROOM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveRoomRef>;
    if (typeof parsed.code === "string" && parsed.code.length === 4) {
      return { code: parsed.code, name: parsed.name || `Sala ${parsed.code}` };
    }
    return null;
  } catch {
    return null;
  }
}

export function setActiveRoom(code: string, name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      ACTIVE_ROOM_KEY,
      JSON.stringify({ code, name })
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
