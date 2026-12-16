import {
  Timestamp,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { getPairsByCategory } from "@/data/wordPairs";
import { getFirebaseDb } from "@/lib/firebase";
import {
  applyRoomProfileOverrides,
  assignRoundRoles,
  buildRevealedPlayers,
  DEFAULT_ROOM_SETTINGS,
  generateRoomCode,
  getNextRotatedModerator,
  isRoomInactive,
  resolveLastGuess,
  resolvePostVoteState,
  ROOM_INACTIVITY_MS,
  sanitizeSettings,
  shuffleArray,
  tallyModeratorElection,
  type CustomWordInput,
} from "@/lib/game-engine";
import type {
  GameMode,
  LastGuessDoc,
  ModNominationDoc,
  ModVoteDoc,
  PrivateRoundState,
  RoomDoc,
  RoomPlayer,
  RoomSettings,
  VoteDoc,
  WordPair,
} from "@/types/game";

function requireDb() {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase não configurado.");
  return db;
}

function nextRoomExpiry(): Timestamp {
  return Timestamp.fromMillis(Date.now() + ROOM_INACTIVITY_MS);
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface CreateRoomParams {
  leaderId: string;
  leaderUsername: string;
  leaderAvatarUrl: string | null;
  roomName: string;
  gameMode: GameMode;
}

export async function createRoom(params: CreateRoomParams): Promise<string> {
  const db = requireDb();
  const {
    leaderId,
    leaderUsername,
    leaderAvatarUrl,
    roomName,
    gameMode,
  } = params;

  let roomCode = generateRoomCode();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const existingRef = doc(db, "rooms", roomCode);
    const existing = await getDoc(existingRef);
    if (!existing.exists()) break;
    if (isRoomInactive(existing.data() as RoomDoc)) {
      await deleteDoc(existingRef).catch(() => {});
      break;
    }
    roomCode = generateRoomCode();
  }

  const now = Date.now();
  const cleanName = roomName.trim().slice(0, 60) || `Sala ${roomCode}`;
  const settings: RoomSettings =
    gameMode === "MODERATOR"
      ? { ...DEFAULT_ROOM_SETTINGS, leaderIsPlaying: false, source: "CUSTOM" }
      : { ...DEFAULT_ROOM_SETTINGS, leaderIsPlaying: true, source: "PRESET" };

  const leaderPlayer: RoomPlayer = {
    userId: leaderId,
    username: leaderUsername,
    avatarUrl: leaderAvatarUrl ?? null,
    isLeader: true,
    isAlive: true,
    turnIndex: 0,
  };

  const roomDoc: RoomDoc = {
    roomCode,
    roomName: cleanName,
    gameMode,
    leaderId,
    moderatorId: leaderId,
    modElectionCandidates: [],
    status: "LOBBY",
    matchId: createId(),
    roundNumber: 1,
    voteRound: 0,
    settings,
    players: [leaderPlayer],
    playerIds: [leaderId],
    profiles: {},
    turnOrder: [],
    currentTurnIdx: 0,
    pendingLastGuess: null,
    lastRoundBanner: null,
    revealedData: null,
    createdAt: now,
    updatedAt: now,
    expiresAt: nextRoomExpiry(),
  };

  await setDoc(doc(db, "rooms", roomCode), roomDoc);
  return roomCode;
}

export async function joinRoom(
  rawRoomCode: string,
  userId: string,
  username: string,
  avatarUrl: string | null
): Promise<string> {
  const db = requireDb();
  const roomCode = rawRoomCode.trim().toUpperCase();
  if (!roomCode || roomCode.length !== 4) {
    throw new Error("O código da sala deve ter 4 caracteres.");
  }

  const roomRef = doc(db, "rooms", roomCode);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) {
    throw new Error("Sala não encontrada. Verifica o código.");
  }

  const room = snap.data() as RoomDoc;

  if (isRoomInactive(room)) {
    await deleteDoc(roomRef).catch(() => {});
    throw new Error(
      "Esta sala fechou por inatividade (10 minutos sem atividade)."
    );
  }

  if (room.playerIds.includes(userId)) {
    return roomCode;
  }

  if (room.status !== "LOBBY") {
    throw new Error("Esta partida já começou. Só é possível entrar no Lobby.");
  }

  const nextPlayer: RoomPlayer = {
    userId,
    username,
    avatarUrl: avatarUrl ?? null,
    isLeader: false,
    isAlive: true,
    turnIndex: room.players.length,
  };

  try {
    await updateDoc(roomRef, {
      players: arrayUnion(nextPlayer),
      playerIds: arrayUnion(userId),
      updatedAt: Date.now(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code ?? "";
    if (code === "permission-denied") {
      const recheck = await getDoc(roomRef);
      if (recheck.exists() && (recheck.data() as RoomDoc).playerIds.includes(userId)) {
        return roomCode;
      }
    }
    throw err;
  }

  return roomCode;
}

export async function leaveRoom(
  roomCode: string,
  userId: string
): Promise<void> {
  const db = requireDb();
  const roomRef = doc(db, "rooms", roomCode);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data() as RoomDoc;
  if (room.leaderId === userId) {
    await deleteDoc(roomRef);
    return;
  }

  const myPlayer = room.players.find((p) => p.userId === userId);
  if (!myPlayer) return;

  const patch: Record<string, unknown> = {
    players: arrayRemove(myPlayer),
    playerIds: arrayRemove(userId),
    updatedAt: Date.now(),
  };
  if (room.moderatorId === userId) {
    patch.moderatorId = room.leaderId;
  }
  await updateDoc(roomRef, patch);
}

export async function deleteInactiveRoom(roomCode: string): Promise<void> {
  const db = requireDb();
  await deleteDoc(doc(db, "rooms", roomCode)).catch(() => {});
}

export async function updatePlayerProfileInRoom(
  roomCode: string,
  userId: string,
  username: string,
  avatarUrl: string | null
): Promise<void> {
  const db = requireDb();
  const trimmed = username.trim();
  if (trimmed.length < 2 || trimmed.length > 32) {
    throw new Error("O nome deve ter entre 2 e 32 caracteres.");
  }

  // Atomic per-key map update avoids concurrent transaction contention when many guests customize profiles at once.
  await updateDoc(doc(db, "rooms", roomCode), {
    [`profiles.${userId}`]: {
      username: trimmed,
      avatarUrl: avatarUrl ?? null,
    },
    updatedAt: Date.now(),
  });
}

export async function kickPlayer(
  roomCode: string,
  targetUserId: string
): Promise<void> {
  const db = requireDb();
  const roomRef = doc(db, "rooms", roomCode);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef);
    if (!snap.exists()) return;
    const room = snap.data() as RoomDoc;
    if (targetUserId === room.leaderId) return;

    const nextPlayers = room.players.filter((p) => p.userId !== targetUserId);
    const nextPlayerIds = room.playerIds.filter((id) => id !== targetUserId);
    const nextSettings = sanitizeSettings(room.settings, nextPlayers.length);
    const nextProfiles = { ...(room.profiles ?? {}) };
    delete nextProfiles[targetUserId];

    tx.update(roomRef, {
      players: nextPlayers,
      playerIds: nextPlayerIds,
      profiles: nextProfiles,
      moderatorId:
        room.moderatorId === targetUserId ? room.leaderId : room.moderatorId,
      settings: nextSettings,
      updatedAt: Date.now(),
    });
  });
}

export async function updateRoomSettings(
  roomCode: string,
  nextSettings: RoomSettings,
  playerCount: number,
  extra?: Partial<Pick<RoomDoc, "gameMode" | "moderatorId">>
): Promise<void> {
  const db = requireDb();
  const sanitized = sanitizeSettings(nextSettings, playerCount);
  await updateDoc(doc(db, "rooms", roomCode), {
    settings: sanitized,
    ...(extra ?? {}),
    updatedAt: Date.now(),
    expiresAt: nextRoomExpiry(),
  });
}

export async function enterRoleAssignment(roomCode: string): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, "rooms", roomCode), {
    status: "ROLE_ASSIGNMENT",
    updatedAt: Date.now(),
  });
}

export async function cancelRoleAssignmentToLobby(
  roomCode: string
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, "rooms", roomCode), {
    status: "LOBBY",
    lastRoundBanner: null,
    updatedAt: Date.now(),
  });
}

// shortcut: round secret assignment & vote tally run in the moderator's browser on Spark tier (no Cloud Functions); move to Cloud Functions if host anti-cheat is ever required.
export async function launchRound(params: {
  room: RoomDoc;
  customInput?: CustomWordInput;
  userDeckPairs?: WordPair[];
}): Promise<void> {
  const db = requireDb();
  const { room, customInput, userDeckPairs } = params;

  const privateRef = doc(db, "rooms", room.roomCode, "private", "roundState");
  let usedPairKeys: string[] = [];
  try {
    const privateSnap = await getDoc(privateRef);
    if (privateSnap.exists()) {
      const prevPrivate = privateSnap.data() as Partial<PrivateRoundState>;
      usedPairKeys = Array.isArray(prevPrivate.usedPairKeys)
        ? prevPrivate.usedPairKeys
        : [];
    }
  } catch {
    usedPairKeys = [];
  }

  const candidatePairs =
    room.settings.source === "USER_DECK"
      ? userDeckPairs ?? []
      : getPairsByCategory(room.settings.selectedCategory);

  const matchId = createId();
  const assigned = assignRoundRoles({
    matchId,
    players: room.players,
    settings: room.settings,
    moderatorId: room.moderatorId,
    candidatePairs,
    customInput,
    usedPairKeys,
  });

  const batch = writeBatch(db);

  const [votesSnap, receiptsSnap, nomsSnap, modVotesSnap] = await Promise.all([
    getDocs(collection(db, "rooms", room.roomCode, "votes")),
    getDocs(collection(db, "rooms", room.roomCode, "voteReceipts")),
    getDocs(collection(db, "rooms", room.roomCode, "modNominations")),
    getDocs(collection(db, "rooms", room.roomCode, "modVotes")),
  ]);
  votesSnap.forEach((d) => batch.delete(d.ref));
  receiptsSnap.forEach((d) => batch.delete(d.ref));
  nomsSnap.forEach((d) => batch.delete(d.ref));
  modVotesSnap.forEach((d) => batch.delete(d.ref));

  for (const [uid, secret] of Object.entries(assigned.secretsByUserId)) {
    batch.set(doc(db, "rooms", room.roomCode, "secrets", uid), secret);
  }

  batch.set(privateRef, assigned.privateRoundState);

  batch.update(doc(db, "rooms", room.roomCode), {
    status: "CLUE_ROUND",
    matchId,
    roundNumber: 1,
    voteRound: 0,
    modElectionCandidates: [],
    players: assigned.players,
    turnOrder: assigned.turnOrder,
    currentTurnIdx: 0,
    pendingLastGuess: null,
    lastRoundBanner: null,
    revealedData: null,
    updatedAt: Date.now(),
    expiresAt: nextRoomExpiry(),
  });

  await batch.commit();
}

export async function advanceTurn(
  roomCode: string,
  nextTurnIdx: number
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, "rooms", roomCode), {
    currentTurnIdx: nextTurnIdx,
    updatedAt: Date.now(),
  });
}

export async function startVoting(room: RoomDoc): Promise<void> {
  const db = requireDb();
  const batch = writeBatch(db);

  const [votesSnap, receiptsSnap] = await Promise.all([
    getDocs(collection(db, "rooms", room.roomCode, "votes")),
    getDocs(collection(db, "rooms", room.roomCode, "voteReceipts")),
  ]);
  votesSnap.forEach((d) => batch.delete(d.ref));
  receiptsSnap.forEach((d) => batch.delete(d.ref));

  batch.update(doc(db, "rooms", room.roomCode), {
    status: "VOTING",
    voteRound: room.voteRound + 1,
    lastRoundBanner: null,
    updatedAt: Date.now(),
    expiresAt: nextRoomExpiry(),
  });

  await batch.commit();
}

export async function startAnotherClueRound(room: RoomDoc): Promise<void> {
  const db = requireDb();
  const aliveIds = room.players.filter((p) => p.isAlive).map((p) => p.userId);
  const shuffled = shuffleArray(aliveIds);

  await updateDoc(doc(db, "rooms", room.roomCode), {
    status: "CLUE_ROUND",
    roundNumber: room.roundNumber + 1,
    turnOrder: shuffled,
    currentTurnIdx: 0,
    lastRoundBanner: null,
    updatedAt: Date.now(),
    expiresAt: nextRoomExpiry(),
  });
}

export async function submitVote(params: {
  roomCode: string;
  voterId: string;
  targetId: string;
  voteRound: number;
}): Promise<void> {
  const db = requireDb();
  const { roomCode, voterId, targetId, voteRound } = params;
  const now = Date.now();

  const batch = writeBatch(db);
  batch.set(doc(db, "rooms", roomCode, "votes", voterId), {
    voterId,
    targetId,
    voteRound,
    votedAt: now,
  });
  batch.set(doc(db, "rooms", roomCode, "voteReceipts", voterId), {
    voterId,
    voteRound,
    votedAt: now,
  });

  await batch.commit();
}

export async function finalizeVoting(roomCode: string): Promise<void> {
  const db = requireDb();
  const roomRef = doc(db, "rooms", roomCode);
  const privateRef = doc(db, "rooms", roomCode, "private", "roundState");

  const [votesSnap, receiptsSnap] = await Promise.all([
    getDocs(collection(db, "rooms", roomCode, "votes")),
    getDocs(collection(db, "rooms", roomCode, "voteReceipts")),
  ]);

  const committed = await runTransaction(db, async (tx) => {
    const [roomSnap, privateSnap] = await Promise.all([
      tx.get(roomRef),
      tx.get(privateRef),
    ]);
    if (!roomSnap.exists() || !privateSnap.exists()) return false;
    const room = applyRoomProfileOverrides(roomSnap.data() as RoomDoc);
    if (room.status !== "VOTING") return false;

    const privateState = privateSnap.data() as PrivateRoundState;
    const votes: VoteDoc[] = [];
    votesSnap.forEach((d) => {
      const v = d.data() as VoteDoc;
      if (v.voteRound === room.voteRound) {
        votes.push(v);
      }
    });

    const transition = resolvePostVoteState({
      matchId: room.matchId,
      roundNumber: room.roundNumber,
      players: room.players,
      settings: room.settings,
      privateState,
      votes,
    });

    tx.update(roomRef, {
      status: transition.nextStatus,
      roundNumber: transition.nextRoundNumber,
      players: transition.updatedPlayers,
      turnOrder: transition.nextTurnOrder,
      currentTurnIdx: 0,
      pendingLastGuess: transition.pendingLastGuess,
      lastRoundBanner: transition.lastRoundBanner,
      revealedData: transition.revealedData,
      updatedAt: Date.now(),
    });
    return true;
  });

  if (!committed) return;

  const cleanup = writeBatch(db);
  votesSnap.forEach((d) => cleanup.delete(d.ref));
  receiptsSnap.forEach((d) => cleanup.delete(d.ref));
  await cleanup.commit().catch(() => {});
}

export async function submitLastGuess(params: {
  roomCode: string;
  matchId: string;
  userId: string;
  guess: string;
}): Promise<void> {
  const db = requireDb();
  const { roomCode, matchId, userId, guess } = params;
  const trimmed = guess.trim();
  if (!trimmed) {
    throw new Error("Escreve um palpite antes de enviar.");
  }

  const payload: LastGuessDoc = {
    matchId,
    userId,
    guess: trimmed,
    submittedAt: Date.now(),
  };

  await setDoc(doc(db, "rooms", roomCode, "guesses", matchId), payload);
}

export async function resolveSubmittedLastGuess(params: {
  roomCode: string;
  guess: string;
  forfeited?: boolean;
}): Promise<void> {
  const db = requireDb();
  const { roomCode, guess, forfeited = false } = params;

  const roomRef = doc(db, "rooms", roomCode);
  const privateRef = doc(db, "rooms", roomCode, "private", "roundState");

  const [roomSnap, privateSnap] = await Promise.all([
    getDoc(roomRef),
    getDoc(privateRef),
  ]);

  if (!roomSnap.exists() || !privateSnap.exists()) return;
  const room = applyRoomProfileOverrides(roomSnap.data() as RoomDoc);
  if (room.status !== "IMPOSTOR_LAST_GUESS" || !room.pendingLastGuess) return;

  const privateState = privateSnap.data() as PrivateRoundState;
  const transition = resolveLastGuess({
    matchId: room.matchId,
    roundNumber: room.roundNumber,
    players: room.players,
    privateState,
    eliminatedImpostorId: room.pendingLastGuess.userId,
    guess,
    forfeited,
  });

  const batch = writeBatch(db);
  batch.delete(doc(db, "rooms", roomCode, "guesses", room.matchId));
  batch.update(roomRef, {
    status: transition.nextStatus,
    roundNumber: transition.nextRoundNumber,
    players: transition.updatedPlayers,
    turnOrder: transition.nextTurnOrder,
    currentTurnIdx: 0,
    pendingLastGuess: transition.pendingLastGuess,
    lastRoundBanner: transition.lastRoundBanner,
    revealedData: transition.revealedData,
    updatedAt: Date.now(),
  });
  await batch.commit();
}

export async function endMatchEarly(roomCode: string): Promise<void> {
  const db = requireDb();
  const roomRef = doc(db, "rooms", roomCode);
  const privateRef = doc(db, "rooms", roomCode, "private", "roundState");

  const [roomSnap, privateSnap] = await Promise.all([
    getDoc(roomRef),
    getDoc(privateRef),
  ]);
  if (!roomSnap.exists()) return;

  const room = applyRoomProfileOverrides(roomSnap.data() as RoomDoc);
  if (!privateSnap.exists()) {
    await resetToLobby(roomCode, room.players);
    return;
  }

  const privateState = privateSnap.data() as PrivateRoundState;
  await updateDoc(roomRef, {
    status: "GAME_OVER",
    pendingLastGuess: null,
    lastRoundBanner: null,
    revealedData: {
      matchId: room.matchId,
      winner: "DRAW",
      reason: "ENDED_BY_LEADER",
      civilWord: privateState.civilWord,
      impostorWord: privateState.impostorWord,
      chaosEvent: privateState.chaosEvent,
      lastGuessWord: null,
      lastGuessCorrect: null,
      lastGuessByUserId: null,
      players: buildRevealedPlayers(room.players, privateState, null),
    },
    updatedAt: Date.now(),
  });
}

export async function toggleModNomination(params: {
  roomCode: string;
  matchId: string;
  userId: string;
  username: string;
  avatarUrl: string | null;
  currentlyNominated: boolean;
}): Promise<void> {
  const db = requireDb();
  const {
    roomCode,
    matchId,
    userId,
    username,
    avatarUrl,
    currentlyNominated,
  } = params;

  const nomRef = doc(db, "rooms", roomCode, "modNominations", userId);
  if (currentlyNominated) {
    await deleteDoc(nomRef);
    return;
  }

  const payload: ModNominationDoc = {
    userId,
    username,
    avatarUrl: avatarUrl ?? null,
    matchId,
    nominatedAt: Date.now(),
  };
  await setDoc(nomRef, payload);
}

export async function proceedToNextModeratorRound(
  room: RoomDoc,
  nominatedUserIds: string[]
): Promise<void> {
  const db = requireDb();
  const roomRef = doc(db, "rooms", room.roomCode);

  const validCandidates = nominatedUserIds.filter((id) =>
    room.playerIds.includes(id)
  );

  const batch = writeBatch(db);
  const [nomsSnap, modVotesSnap] = await Promise.all([
    getDocs(collection(db, "rooms", room.roomCode, "modNominations")),
    getDocs(collection(db, "rooms", room.roomCode, "modVotes")),
  ]);
  nomsSnap.forEach((d) => batch.delete(d.ref));
  modVotesSnap.forEach((d) => batch.delete(d.ref));

  if (validCandidates.length >= 2) {
    batch.update(roomRef, {
      status: "MODERATOR_ELECTION",
      modElectionCandidates: validCandidates,
      revealedData: null,
      lastRoundBanner: null,
      updatedAt: Date.now(),
    });
    await batch.commit();
    return;
  }

  const nextModId =
    validCandidates.length === 1
      ? validCandidates[0]!
      : getNextRotatedModerator(room.players, room.moderatorId);

  const nextModPlayer = room.players.find((p) => p.userId === nextModId);

  batch.update(roomRef, {
    moderatorId: nextModId,
    modElectionCandidates: [],
    status: "ROLE_ASSIGNMENT",
    roundNumber: 1,
    voteRound: 0,
    turnOrder: [],
    currentTurnIdx: 0,
    pendingLastGuess: null,
    revealedData: null,
    lastRoundBanner: {
      type: "MODERATOR_ELECTED",
      eliminatedUserId: null,
      eliminatedUsername: nextModPlayer?.username ?? null,
      eliminatedRole: null,
      message:
        validCandidates.length === 1
          ? `${nextModPlayer?.username ?? "Jogador"} candidatou-se e é o novo Moderador!`
          : `Rotação automática: agora é a vez de ${nextModPlayer?.username ?? "Jogador"} moderar.`,
    },
    players: room.players.map((p) => ({
      ...p,
      isAlive: true,
    })),
    updatedAt: Date.now(),
  });

  await batch.commit();
}

export async function submitModVote(params: {
  roomCode: string;
  matchId: string;
  voterId: string;
  candidateId: string;
}): Promise<void> {
  const db = requireDb();
  const { roomCode, matchId, voterId, candidateId } = params;
  const payload: ModVoteDoc = {
    voterId,
    candidateId,
    matchId,
    votedAt: Date.now(),
  };
  await setDoc(doc(db, "rooms", roomCode, "modVotes", voterId), payload);
}

export async function finalizeModeratorElection(roomCode: string): Promise<void> {
  const db = requireDb();
  const roomRef = doc(db, "rooms", roomCode);
  const votesSnap = await getDocs(
    collection(db, "rooms", roomCode, "modVotes")
  );

  const committed = await runTransaction(db, async (tx) => {
    const roomSnap = await tx.get(roomRef);
    if (!roomSnap.exists()) return false;
    const room = applyRoomProfileOverrides(roomSnap.data() as RoomDoc);
    if (room.status !== "MODERATOR_ELECTION") return false;

    const votes: ModVoteDoc[] = [];
    votesSnap.forEach((d) => {
      const v = d.data() as ModVoteDoc;
      if (v.matchId === room.matchId) {
        votes.push(v);
      }
    });

    const result = tallyModeratorElection(
      votes,
      room.modElectionCandidates,
      room.playerIds
    );

    const winnerPlayer = room.players.find((p) => p.userId === result.winnerId);

    tx.update(roomRef, {
      moderatorId: result.winnerId,
      modElectionCandidates: [],
      status: "ROLE_ASSIGNMENT",
      roundNumber: 1,
      voteRound: 0,
      turnOrder: [],
      currentTurnIdx: 0,
      pendingLastGuess: null,
      revealedData: null,
      lastRoundBanner: {
        type: "MODERATOR_ELECTED",
        eliminatedUserId: null,
        eliminatedUsername: winnerPlayer?.username ?? null,
        eliminatedRole: null,
        message: result.wasTieBreak
          ? `Empate na eleição! Por sorteio, ${winnerPlayer?.username ?? "Jogador"} foi eleito Moderador.`
          : `${winnerPlayer?.username ?? "Jogador"} venceu a votação para Moderador!`,
      },
      players: room.players.map((p) => ({
        ...p,
        isAlive: true,
      })),
      updatedAt: Date.now(),
    });
    return true;
  });

  if (!committed) return;

  const cleanup = writeBatch(db);
  votesSnap.forEach((d) => cleanup.delete(d.ref));
  await cleanup.commit().catch(() => {});
}

export async function resetToLobby(
  roomCode: string,
  players: RoomPlayer[]
): Promise<void> {
  const db = requireDb();
  const batch = writeBatch(db);
  const [nomsSnap, modVotesSnap] = await Promise.all([
    getDocs(collection(db, "rooms", roomCode, "modNominations")),
    getDocs(collection(db, "rooms", roomCode, "modVotes")),
  ]);
  nomsSnap.forEach((d) => batch.delete(d.ref));
  modVotesSnap.forEach((d) => batch.delete(d.ref));

  batch.update(doc(db, "rooms", roomCode), {
    status: "LOBBY",
    roundNumber: 1,
    voteRound: 0,
    modElectionCandidates: [],
    turnOrder: [],
    currentTurnIdx: 0,
    pendingLastGuess: null,
    lastRoundBanner: null,
    revealedData: null,
    players: players.map((p) => ({
      ...p,
      isAlive: true,
    })),
    updatedAt: Date.now(),
    expiresAt: nextRoomExpiry(),
  });

  await batch.commit();
}
