import type { User } from "firebase/auth";
import {
  doc,
  getDoc,
  runTransaction,
  updateDoc,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { computePlayerStatDelta } from "@/lib/game-engine";
import type {
  CustomDeck,
  RevealedData,
  UserProfile,
  UserStats,
} from "@/types/game";

const EMPTY_STATS: UserStats = {
  matchesPlayed: 0,
  civilWins: 0,
  impostorWins: 0,
  impostorGuessesCorrect: 0,
  timesVotedOutAsCivil: 0,
};

function normalizeUsernameKey(username: string): string {
  return username.trim().toLowerCase();
}

function buildFallbackUsername(user: User): string {
  const base =
    user.displayName?.trim() ||
    user.email?.split("@")[0]?.trim() ||
    `Jogador_${user.uid.slice(0, 5)}`;
  return base.slice(0, 24);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase não configurado.");
  }

  const userRef = doc(db, "users", user.uid);
  const existing = await getDoc(userRef);
  if (existing.exists()) {
    const data = existing.data() as Partial<UserProfile>;
    return {
      id: user.uid,
      username: data.username ?? buildFallbackUsername(user),
      email: data.email ?? user.email ?? "",
      avatarUrl: data.avatarUrl ?? user.photoURL ?? null,
      customDecks: Array.isArray(data.customDecks) ? data.customDecks : [],
      stats: { ...EMPTY_STATS, ...(data.stats ?? {}) },
      recordedMatchIds: Array.isArray(data.recordedMatchIds)
        ? data.recordedMatchIds
        : [],
    };
  }

  let candidate = buildFallbackUsername(user);
  if (candidate.length < 2) {
    candidate = `Jogador_${user.uid.slice(0, 4)}`;
  }

  const profile: UserProfile = {
    id: user.uid,
    username: candidate,
    email: user.email ?? "",
    avatarUrl: user.photoURL ?? null,
    customDecks: [],
    stats: { ...EMPTY_STATS },
    recordedMatchIds: [],
  };

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    if (snap.exists()) return;

    const key = normalizeUsernameKey(candidate);
    const unameRef = doc(db, "usernames", key);
    const unameSnap = await tx.get(unameRef);

    let finalUsername = candidate;
    let finalKey = key;

    if (unameSnap.exists() && unameSnap.data()?.uid !== user.uid) {
      finalUsername = `${candidate.slice(0, 18)}_${user.uid.slice(0, 4)}`;
      finalKey = normalizeUsernameKey(finalUsername);
    }

    const finalUnameRef = doc(db, "usernames", finalKey);
    profile.username = finalUsername;

    tx.set(finalUnameRef, { uid: user.uid });
    tx.set(userRef, profile);
  });

  return profile;
}

export async function updateUsername(
  userId: string,
  currentUsername: string,
  nextUsername: string
): Promise<string> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase não configurado.");

  const trimmed = nextUsername.trim();
  if (trimmed.length < 2 || trimmed.length > 32) {
    throw new Error("O nome deve ter entre 2 e 32 caracteres.");
  }

  const nextKey = normalizeUsernameKey(trimmed);
  const currentKey = normalizeUsernameKey(currentUsername);

  await runTransaction(db, async (tx) => {
    const userRef = doc(db, "users", userId);
    const nextNameRef = doc(db, "usernames", nextKey);
    const nextNameSnap = await tx.get(nextNameRef);

    if (nextNameSnap.exists() && nextNameSnap.data()?.uid !== userId) {
      throw new Error("Este nome de jogador já está em uso.");
    }

    if (currentKey && currentKey !== nextKey) {
      const oldNameRef = doc(db, "usernames", currentKey);
      const oldNameSnap = await tx.get(oldNameRef);
      if (oldNameSnap.exists() && oldNameSnap.data()?.uid === userId) {
        tx.delete(oldNameRef);
      }
    }

    if (!nextNameSnap.exists()) {
      tx.set(nextNameRef, { uid: userId });
    }

    tx.update(userRef, { username: trimmed });
  });

  return trimmed;
}

export async function saveCustomDecks(
  userId: string,
  decks: CustomDeck[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase não configurado.");

  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, { customDecks: decks });
}

export async function recordMatchStats(
  userId: string,
  revealedData: RevealedData
): Promise<boolean> {
  const db = getFirebaseDb();
  if (!db) return false;

  const delta = computePlayerStatDelta(userId, revealedData);
  if (!delta) return false;

  const userRef = doc(db, "users", userId);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists()) return false;

    const data = snap.data() as UserProfile;
    const recorded = Array.isArray(data.recordedMatchIds)
      ? data.recordedMatchIds
      : [];

    if (recorded.includes(revealedData.matchId)) {
      return false;
    }

    const currentStats: UserStats = {
      ...EMPTY_STATS,
      ...(data.stats ?? {}),
    };

    const nextStats: UserStats = {
      matchesPlayed: currentStats.matchesPlayed + (delta.matchesPlayed ?? 0),
      civilWins: currentStats.civilWins + (delta.civilWins ?? 0),
      impostorWins: currentStats.impostorWins + (delta.impostorWins ?? 0),
      impostorGuessesCorrect:
        currentStats.impostorGuessesCorrect +
        (delta.impostorGuessesCorrect ?? 0),
      timesVotedOutAsCivil:
        currentStats.timesVotedOutAsCivil + (delta.timesVotedOutAsCivil ?? 0),
    };

    const nextRecorded = [...recorded, revealedData.matchId].slice(-20);

    tx.update(userRef, {
      stats: nextStats,
      recordedMatchIds: nextRecorded,
    });

    return true;
  });
}
