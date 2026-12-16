import type {
  ChaosEvent,
  ModVoteDoc,
  PlayerRole,
  PlayerSecret,
  PrivateRoundState,
  RevealedData,
  RevealedPlayer,
  RoomDoc,
  RoomPlayer,
  RoomSettings,
  RoomStatus,
  UserStats,
  VoteDoc,
  WordPair,
} from "@/types/game";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const ROOM_INACTIVITY_MS = 10 * 60 * 1000;

export function isRoomInactive(
  room: Pick<RoomDoc, "updatedAt" | "createdAt">,
  now: number = Date.now()
): boolean {
  const lastActivity =
    typeof room.updatedAt === "number" ? room.updatedAt : room.createdAt;
  if (typeof lastActivity !== "number") return false;
  return now - lastActivity >= ROOM_INACTIVITY_MS;
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  source: "PRESET",
  selectedCategory: "ALL",
  selectedDeckId: null,
  leaderIsPlaying: true,
  impostorCount: 1,
  impostorReceivesWord: true,
  allowLastGuess: true,
  chaosMode: false,
};

export function applyRoomProfileOverrides(room: RoomDoc): RoomDoc {
  if (!room.profiles) return room;
  return {
    ...room,
    players: room.players.map((player) => {
      const override = room.profiles?.[player.userId];
      if (!override) return player;
      return {
        ...player,
        username: override.username,
        avatarUrl: override.avatarUrl ?? null,
      };
    }),
  };
}

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(rng() * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[idx] ?? "A";
  }
  return code;
}

export function normalizeWord(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export function isGuessCorrect(guess: string, civilWord: string): boolean {
  const normalizedGuess = normalizeWord(guess);
  const normalizedCivil = normalizeWord(civilWord);
  if (!normalizedGuess || !normalizedCivil) return false;
  return normalizedGuess === normalizedCivil;
}

export function getMaxImpostors(participatingCount: number): number {
  if (participatingCount < 3) return 1;
  return Math.max(1, Math.floor((participatingCount - 1) / 2));
}

export function getParticipatingPlayers(
  players: RoomPlayer[],
  leaderIsPlaying: boolean,
  moderatorId?: string
): RoomPlayer[] {
  if (leaderIsPlaying) return players;
  const modId =
    moderatorId ?? players.find((p) => p.isLeader)?.userId ?? undefined;
  return modId ? players.filter((p) => p.userId !== modId) : players;
}

export function sanitizeSettings(
  settings: RoomSettings,
  totalPlayers: number
): RoomSettings {
  const participatingCount = settings.leaderIsPlaying
    ? totalPlayers
    : Math.max(0, totalPlayers - 1);
  const maxImpostors = getMaxImpostors(participatingCount);
  const safeImpostorCount = Math.min(
    Math.max(1, Math.floor(settings.impostorCount || 1)),
    maxImpostors
  );

  // If the Moderator is playing, they cannot manually author the round's secret words.
  const safeSource =
    settings.leaderIsPlaying && settings.source === "CUSTOM"
      ? "PRESET"
      : settings.source;

  return {
    ...settings,
    source: safeSource,
    impostorCount: safeImpostorCount,
    selectedCategory: settings.selectedCategory ?? "ALL",
    selectedDeckId: settings.selectedDeckId ?? null,
  };
}

export interface CustomWordInput {
  civilWord: string;
  impostorWord: string;
  manualImpostorIds?: string[];
}

export interface ValidationResult {
  ok: boolean;
  error: string | null;
}

export function validateRoomStart(
  room: Pick<RoomDoc, "players" | "settings"> & { moderatorId?: string },
  customInput?: CustomWordInput,
  deckPairs?: WordPair[],
  requireCustomWords = false
): ValidationResult {
  const participating = getParticipatingPlayers(
    room.players,
    room.settings.leaderIsPlaying,
    room.moderatorId
  );

  if (participating.length < 3) {
    return {
      ok: false,
      error: room.settings.leaderIsPlaying
        ? "São necessários pelo menos 3 jogadores na sala para iniciar."
        : "Com Moderador, são necessários pelo menos 3 jogadores participantes (4 na sala).",
    };
  }

  const maxImpostors = getMaxImpostors(participating.length);
  if (
    room.settings.impostorCount < 1 ||
    room.settings.impostorCount > maxImpostors
  ) {
    return {
      ok: false,
      error: `Número de impostores inválido (máximo permitido: ${maxImpostors}).`,
    };
  }

  if (room.settings.source === "USER_DECK") {
    if (!deckPairs || deckPairs.length === 0) {
      return {
        ok: false,
        error: "Seleciona um baralho personalizado com pelo menos 1 par de palavras.",
      };
    }
  }

  if (room.settings.source === "CUSTOM" && requireCustomWords) {
    const civil = customInput?.civilWord?.trim() ?? "";
    const impostor = customInput?.impostorWord?.trim() ?? "";
    if (!civil) {
      return {
        ok: false,
        error: "Escreve a palavra dos Civis antes de distribuir os papéis.",
      };
    }
    if (room.settings.impostorReceivesWord && !impostor) {
      return {
        ok: false,
        error: "Escreve a palavra semelhante do Impostor ou desativa a opção no Lobby.",
      };
    }
    if (
      room.settings.impostorReceivesWord &&
      normalizeWord(civil) === normalizeWord(impostor)
    ) {
      return {
        ok: false,
        error: "A palavra do Impostor deve ser diferente da palavra dos Civis.",
      };
    }
    if (
      customInput?.manualImpostorIds &&
      customInput.manualImpostorIds.length > 0 &&
      customInput.manualImpostorIds.length !== room.settings.impostorCount
    ) {
      return {
        ok: false,
        error: `Seleciona exatamente ${room.settings.impostorCount} impostor(es) ou usa o sorteio automático.`,
      };
    }
  }

  return { ok: true, error: null };
}

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function makePairKey(pair: WordPair): string {
  return `${normalizeWord(pair.civil)}::${normalizeWord(pair.impostor)}`;
}

export function pickWordPair(
  pairs: WordPair[],
  usedPairKeys: string[],
  rng: () => number = Math.random
): { pair: WordPair; nextUsedPairKeys: string[] } {
  const usedSet = new Set(usedPairKeys);
  const unused = pairs.filter((pair) => !usedSet.has(makePairKey(pair)));
  const pool = unused.length > 0 ? unused : pairs;
  const chosen = pool[Math.floor(rng() * pool.length)] ?? pairs[0]!;
  const chosenKey = makePairKey(chosen);
  const nextUsedPairKeys =
    unused.length > 0 ? [...usedPairKeys, chosenKey] : [chosenKey];

  return { pair: chosen, nextUsedPairKeys };
}

export interface AssignRoundRolesParams {
  matchId: string;
  players: RoomPlayer[];
  settings: RoomSettings;
  moderatorId?: string;
  candidatePairs?: WordPair[];
  customInput?: CustomWordInput;
  usedPairKeys?: string[];
  rng?: () => number;
}

export interface AssignRoundRolesResult {
  secretsByUserId: Record<string, PlayerSecret>;
  privateRoundState: PrivateRoundState;
  turnOrder: string[];
  players: RoomPlayer[];
}

export function assignRoundRoles(
  params: AssignRoundRolesParams
): AssignRoundRolesResult {
  const {
    matchId,
    players,
    settings,
    moderatorId,
    candidatePairs = [],
    customInput,
    usedPairKeys = [],
    rng = Math.random,
  } = params;

  const activeModeratorId =
    moderatorId ?? players.find((p) => p.isLeader)?.userId ?? "";

  const participating = getParticipatingPlayers(
    players,
    settings.leaderIsPlaying,
    activeModeratorId
  );
  const participatingIds = participating.map((p) => p.userId);

  let civilWord = "";
  let impostorWord: string | null = null;
  let nextUsedPairKeys = [...usedPairKeys];

  if (settings.source === "CUSTOM" && customInput) {
    civilWord = customInput.civilWord.trim();
    impostorWord = settings.impostorReceivesWord
      ? customInput.impostorWord.trim()
      : null;
  } else {
    const picked = pickWordPair(candidatePairs, usedPairKeys, rng);
    civilWord = picked.pair.civil;
    impostorWord = settings.impostorReceivesWord ? picked.pair.impostor : null;
    nextUsedPairKeys = picked.nextUsedPairKeys;
  }

  let chaosEvent: ChaosEvent = "NONE";
  if (settings.chaosMode && settings.source !== "CUSTOM") {
    const roll = rng();
    if (roll < 0.075) {
      chaosEvent = "ALL_IMPOSTORS";
    } else if (roll < 0.15) {
      chaosEvent = "ZERO_IMPOSTORS";
    }
  }

  const impostorSet = new Set<string>();
  if (chaosEvent === "ALL_IMPOSTORS") {
    for (const id of participatingIds) {
      impostorSet.add(id);
    }
  } else if (chaosEvent === "ZERO_IMPOSTORS") {
    // Nobody is impostor
  } else if (
    settings.source === "CUSTOM" &&
    customInput?.manualImpostorIds &&
    customInput.manualImpostorIds.length > 0
  ) {
    for (const id of customInput.manualImpostorIds) {
      if (participatingIds.includes(id)) {
        impostorSet.add(id);
      }
    }
  } else {
    const shuffledIds = shuffleArray(participatingIds, rng);
    for (const id of shuffledIds.slice(0, settings.impostorCount)) {
      impostorSet.add(id);
    }
  }

  const rolesByUserId: Record<string, PlayerRole> = {};
  const secretsByUserId: Record<string, PlayerSecret> = {};

  for (const player of players) {
    if (!settings.leaderIsPlaying && player.userId === activeModeratorId) {
      rolesByUserId[player.userId] = "LEADER_MOD";
      secretsByUserId[player.userId] = {
        matchId,
        role: "LEADER_MOD",
        word: civilWord,
        showRoleWarning: false,
        message: impostorWord
          ? `Moderador · Civis: "${civilWord}" | Impostor: "${impostorWord}"`
          : `Moderador · Palavra dos Civis: "${civilWord}" (Impostor sem palavra)`,
      };
      continue;
    }

    const isImpostor = impostorSet.has(player.userId);
    const role: PlayerRole = isImpostor ? "IMPOSTOR" : "CIVIL";
    rolesByUserId[player.userId] = role;

    if (isImpostor) {
      const showRoleWarning = !settings.impostorReceivesWord;
      secretsByUserId[player.userId] = {
        matchId,
        role: "IMPOSTOR",
        word: showRoleWarning ? null : impostorWord,
        showRoleWarning,
        message: showRoleWarning
          ? "És o Impostor! Não recebeste palavra — improvisa pelas pistas."
          : null,
      };
    } else {
      secretsByUserId[player.userId] = {
        matchId,
        role: "CIVIL",
        word: civilWord,
        showRoleWarning: false,
        message: null,
      };
    }
  }

  const turnOrder = shuffleArray(participatingIds, rng);
  const turnIndexMap = new Map<string, number>();
  turnOrder.forEach((uid, index) => {
    turnIndexMap.set(uid, index);
  });

  const updatedPlayers: RoomPlayer[] = players.map((player) => {
    const isMod =
      !settings.leaderIsPlaying && player.userId === activeModeratorId;
    return {
      ...player,
      isAlive: !isMod,
      turnIndex: turnIndexMap.get(player.userId) ?? -1,
    };
  });

  return {
    secretsByUserId,
    privateRoundState: {
      matchId,
      civilWord,
      impostorWord,
      rolesByUserId,
      chaosEvent,
      usedPairKeys: nextUsedPairKeys,
    },
    turnOrder,
    players: updatedPlayers,
  };
}

export interface TallyVotesResult {
  tally: Record<string, number>;
  eliminatedUserId: string | null;
  outcome: "ELIMINATED" | "TIE_OR_SKIP";
}

export function tallyVotes(
  votes: Pick<VoteDoc, "voterId" | "targetId">[],
  alivePlayerIds: string[]
): TallyVotesResult {
  const aliveSet = new Set(alivePlayerIds);
  const tally: Record<string, number> = {};

  for (const vote of votes) {
    if (!aliveSet.has(vote.voterId)) continue;
    if (vote.targetId !== "SKIP" && !aliveSet.has(vote.targetId)) continue;
    if (vote.targetId === vote.voterId) continue;
    tally[vote.targetId] = (tally[vote.targetId] ?? 0) + 1;
  }

  let topTarget: string | null = null;
  let topCount = 0;
  let isTie = false;

  for (const [targetId, count] of Object.entries(tally)) {
    if (count > topCount) {
      topTarget = targetId;
      topCount = count;
      isTie = false;
    } else if (count === topCount && count > 0) {
      isTie = true;
    }
  }

  if (!topTarget || topCount === 0 || isTie || topTarget === "SKIP") {
    return {
      tally,
      eliminatedUserId: null,
      outcome: "TIE_OR_SKIP",
    };
  }

  return {
    tally,
    eliminatedUserId: topTarget,
    outcome: "ELIMINATED",
  };
}

export function getNextRotatedModerator(
  players: RoomPlayer[],
  currentModeratorId: string
): string {
  if (players.length === 0) return currentModeratorId;
  const idx = players.findIndex((p) => p.userId === currentModeratorId);
  if (idx === -1) return players[0]!.userId;
  const nextIdx = (idx + 1) % players.length;
  return players[nextIdx]!.userId;
}

export interface TallyModElectionResult {
  tally: Record<string, number>;
  winnerId: string;
  wasTieBreak: boolean;
}

export function tallyModeratorElection(
  votes: Pick<ModVoteDoc, "voterId" | "candidateId">[],
  candidateIds: string[],
  eligibleVoterIds: string[],
  rng: () => number = Math.random
): TallyModElectionResult {
  const candidateSet = new Set(candidateIds);
  const voterSet = new Set(eligibleVoterIds);
  const tally: Record<string, number> = {};

  for (const candidateId of candidateIds) {
    tally[candidateId] = 0;
  }

  for (const vote of votes) {
    if (!voterSet.has(vote.voterId)) continue;
    if (!candidateSet.has(vote.candidateId)) continue;
    tally[vote.candidateId] = (tally[vote.candidateId] ?? 0) + 1;
  }

  let maxVotes = -1;
  let topCandidates: string[] = [];

  for (const candidateId of candidateIds) {
    const count = tally[candidateId] ?? 0;
    if (count > maxVotes) {
      maxVotes = count;
      topCandidates = [candidateId];
    } else if (count === maxVotes) {
      topCandidates.push(candidateId);
    }
  }

  if (topCandidates.length === 0) {
    return {
      tally,
      winnerId: candidateIds[0] ?? eligibleVoterIds[0] ?? "",
      wasTieBreak: false,
    };
  }

  if (topCandidates.length === 1) {
    return {
      tally,
      winnerId: topCandidates[0]!,
      wasTieBreak: false,
    };
  }

  const chosenIdx = Math.floor(rng() * topCandidates.length);
  return {
    tally,
    winnerId: topCandidates[chosenIdx] ?? topCandidates[0]!,
    wasTieBreak: true,
  };
}

export function buildRevealedPlayers(
  players: RoomPlayer[],
  privateState: PrivateRoundState,
  lastEliminatedUserId: string | null
): RevealedPlayer[] {
  return players.map((player) => {
    const role = privateState.rolesByUserId[player.userId] ?? "CIVIL";
    let word: string | null = null;
    if (role === "CIVIL" || role === "LEADER_MOD") {
      word = privateState.civilWord;
    } else if (role === "IMPOSTOR") {
      word = privateState.impostorWord;
    }

    return {
      userId: player.userId,
      username: player.username,
      role,
      word,
      isAlive:
        player.userId === lastEliminatedUserId ? false : player.isAlive,
      wasVotedOut: player.userId === lastEliminatedUserId || !player.isAlive,
    };
  });
}

function countAliveByRole(
  players: RoomPlayer[],
  rolesByUserId: Record<string, PlayerRole>
): { aliveCivils: number; aliveImpostors: number } {
  let aliveCivils = 0;
  let aliveImpostors = 0;
  for (const p of players) {
    if (!p.isAlive) continue;
    const role = rolesByUserId[p.userId];
    if (role === "IMPOSTOR") aliveImpostors += 1;
    else if (role === "CIVIL") aliveCivils += 1;
  }
  return { aliveCivils, aliveImpostors };
}

export interface ResolvePostVoteParams {
  matchId: string;
  roundNumber: number;
  players: RoomPlayer[];
  settings: RoomSettings;
  privateState: PrivateRoundState;
  votes: Pick<VoteDoc, "voterId" | "targetId">[];
  rng?: () => number;
}

export interface ResolveStateTransition {
  nextStatus: RoomStatus;
  nextRoundNumber: number;
  updatedPlayers: RoomPlayer[];
  nextTurnOrder: string[];
  pendingLastGuess: { userId: string; username: string } | null;
  lastRoundBanner: RoomDoc["lastRoundBanner"];
  revealedData: RevealedData | null;
}

export function resolvePostVoteState(
  params: ResolvePostVoteParams
): ResolveStateTransition {
  const {
    matchId,
    roundNumber,
    players,
    settings,
    privateState,
    votes,
    rng = Math.random,
  } = params;

  const aliveIds = players.filter((p) => p.isAlive).map((p) => p.userId);
  const tallyResult = tallyVotes(votes, aliveIds);

  const resetPlayersForNextRound = (eliminatedId: string | null) =>
    players.map((p) => ({
      ...p,
      isAlive: p.userId === eliminatedId ? false : p.isAlive,
    }));

  if (privateState.chaosEvent === "ALL_IMPOSTORS") {
    const updatedPlayers = resetPlayersForNextRound(tallyResult.eliminatedUserId);
    return {
      nextStatus: "GAME_OVER",
      nextRoundNumber: roundNumber,
      updatedPlayers,
      nextTurnOrder: [],
      pendingLastGuess: null,
      lastRoundBanner: null,
      revealedData: {
        matchId,
        winner: "IMPOSTORS",
        reason: "CHAOS_ALL_IMPOSTORS",
        civilWord: privateState.civilWord,
        impostorWord: privateState.impostorWord,
        chaosEvent: privateState.chaosEvent,
        lastGuessWord: null,
        lastGuessCorrect: null,
        lastGuessByUserId: null,
        players: buildRevealedPlayers(
          updatedPlayers,
          privateState,
          tallyResult.eliminatedUserId
        ),
      },
    };
  }

  if (privateState.chaosEvent === "ZERO_IMPOSTORS") {
    const updatedPlayers = resetPlayersForNextRound(tallyResult.eliminatedUserId);
    const nobodyEliminated = tallyResult.outcome === "TIE_OR_SKIP";
    return {
      nextStatus: "GAME_OVER",
      nextRoundNumber: roundNumber,
      updatedPlayers,
      nextTurnOrder: [],
      pendingLastGuess: null,
      lastRoundBanner: null,
      revealedData: {
        matchId,
        winner: nobodyEliminated ? "CIVILS" : "DRAW",
        reason: "CHAOS_ZERO_IMPOSTORS",
        civilWord: privateState.civilWord,
        impostorWord: privateState.impostorWord,
        chaosEvent: privateState.chaosEvent,
        lastGuessWord: null,
        lastGuessCorrect: null,
        lastGuessByUserId: null,
        players: buildRevealedPlayers(
          updatedPlayers,
          privateState,
          tallyResult.eliminatedUserId
        ),
      },
    };
  }

  if (tallyResult.outcome === "TIE_OR_SKIP" || !tallyResult.eliminatedUserId) {
    const updatedPlayers = resetPlayersForNextRound(null);
    const nextTurnOrder = shuffleArray(
      updatedPlayers.filter((p) => p.isAlive).map((p) => p.userId),
      rng
    );
    return {
      nextStatus: "CLUE_ROUND",
      nextRoundNumber: roundNumber + 1,
      updatedPlayers,
      nextTurnOrder,
      pendingLastGuess: null,
      lastRoundBanner: {
        type: "TIE_OR_SKIP",
        eliminatedUserId: null,
        eliminatedUsername: null,
        eliminatedRole: null,
        message: "Empate ou votação saltada. Ninguém foi eliminado!",
      },
      revealedData: null,
    };
  }

  const eliminatedId = tallyResult.eliminatedUserId;
  const eliminatedPlayer = players.find((p) => p.userId === eliminatedId);
  const eliminatedRole = privateState.rolesByUserId[eliminatedId] ?? "CIVIL";
  const updatedPlayers = resetPlayersForNextRound(eliminatedId);

  if (eliminatedRole === "IMPOSTOR" && settings.allowLastGuess) {
    return {
      nextStatus: "IMPOSTOR_LAST_GUESS",
      nextRoundNumber: roundNumber,
      updatedPlayers,
      nextTurnOrder: [],
      pendingLastGuess: {
        userId: eliminatedId,
        username: eliminatedPlayer?.username ?? "Impostor",
      },
      lastRoundBanner: null,
      revealedData: null,
    };
  }

  const { aliveCivils, aliveImpostors } = countAliveByRole(
    updatedPlayers,
    privateState.rolesByUserId
  );

  if (aliveImpostors === 0) {
    return {
      nextStatus: "GAME_OVER",
      nextRoundNumber: roundNumber,
      updatedPlayers,
      nextTurnOrder: [],
      pendingLastGuess: null,
      lastRoundBanner: null,
      revealedData: {
        matchId,
        winner: "CIVILS",
        reason: "ALL_IMPOSTORS_ELIMINATED",
        civilWord: privateState.civilWord,
        impostorWord: privateState.impostorWord,
        chaosEvent: privateState.chaosEvent,
        lastGuessWord: null,
        lastGuessCorrect: null,
        lastGuessByUserId: null,
        players: buildRevealedPlayers(updatedPlayers, privateState, eliminatedId),
      },
    };
  }

  if (aliveImpostors >= aliveCivils) {
    return {
      nextStatus: "GAME_OVER",
      nextRoundNumber: roundNumber,
      updatedPlayers,
      nextTurnOrder: [],
      pendingLastGuess: null,
      lastRoundBanner: null,
      revealedData: {
        matchId,
        winner: "IMPOSTORS",
        reason: "IMPOSTORS_OUTNUMBER_CIVILS",
        civilWord: privateState.civilWord,
        impostorWord: privateState.impostorWord,
        chaosEvent: privateState.chaosEvent,
        lastGuessWord: null,
        lastGuessCorrect: null,
        lastGuessByUserId: null,
        players: buildRevealedPlayers(updatedPlayers, privateState, eliminatedId),
      },
    };
  }

  const nextTurnOrder = shuffleArray(
    updatedPlayers.filter((p) => p.isAlive).map((p) => p.userId),
    rng
  );

  return {
    nextStatus: "CLUE_ROUND",
    nextRoundNumber: roundNumber + 1,
    updatedPlayers,
    nextTurnOrder,
    pendingLastGuess: null,
    lastRoundBanner: {
      type:
        eliminatedRole === "IMPOSTOR"
          ? "IMPOSTOR_ELIMINATED_CONTINUE"
          : "ELIMINATED",
      eliminatedUserId: eliminatedId,
      eliminatedUsername: eliminatedPlayer?.username ?? "Jogador",
      eliminatedRole: eliminatedRole === "IMPOSTOR" ? "IMPOSTOR" : "CIVIL",
      message:
        eliminatedRole === "IMPOSTOR"
          ? `${eliminatedPlayer?.username ?? "Jogador"} era um Impostor, mas ainda há outro em jogo!`
          : `${eliminatedPlayer?.username ?? "Jogador"} foi eliminado e era Civil!`,
    },
    revealedData: null,
  };
}

export interface ResolveLastGuessParams {
  matchId: string;
  roundNumber: number;
  players: RoomPlayer[];
  privateState: PrivateRoundState;
  eliminatedImpostorId: string;
  guess: string;
  forfeited?: boolean;
  rng?: () => number;
}

export function resolveLastGuess(
  params: ResolveLastGuessParams
): ResolveStateTransition {
  const {
    matchId,
    roundNumber,
    players,
    privateState,
    eliminatedImpostorId,
    guess,
    forfeited = false,
    rng = Math.random,
  } = params;

  const trimmedGuess = guess.trim();
  const correct =
    !forfeited && isGuessCorrect(trimmedGuess, privateState.civilWord);
  const eliminatedPlayer = players.find(
    (p) => p.userId === eliminatedImpostorId
  );

  if (correct) {
    return {
      nextStatus: "GAME_OVER",
      nextRoundNumber: roundNumber,
      updatedPlayers: players,
      nextTurnOrder: [],
      pendingLastGuess: null,
      lastRoundBanner: null,
      revealedData: {
        matchId,
        winner: "IMPOSTORS",
        reason: "IMPOSTOR_GUESSED_WORD",
        civilWord: privateState.civilWord,
        impostorWord: privateState.impostorWord,
        chaosEvent: privateState.chaosEvent,
        lastGuessWord: trimmedGuess,
        lastGuessCorrect: true,
        lastGuessByUserId: eliminatedImpostorId,
        players: buildRevealedPlayers(
          players,
          privateState,
          eliminatedImpostorId
        ),
      },
    };
  }

  const { aliveCivils, aliveImpostors } = countAliveByRole(
    players,
    privateState.rolesByUserId
  );

  if (aliveImpostors === 0) {
    return {
      nextStatus: "GAME_OVER",
      nextRoundNumber: roundNumber,
      updatedPlayers: players,
      nextTurnOrder: [],
      pendingLastGuess: null,
      lastRoundBanner: null,
      revealedData: {
        matchId,
        winner: "CIVILS",
        reason: "IMPOSTOR_FAILED_GUESS",
        civilWord: privateState.civilWord,
        impostorWord: privateState.impostorWord,
        chaosEvent: privateState.chaosEvent,
        lastGuessWord: forfeited ? null : trimmedGuess || null,
        lastGuessCorrect: false,
        lastGuessByUserId: eliminatedImpostorId,
        players: buildRevealedPlayers(
          players,
          privateState,
          eliminatedImpostorId
        ),
      },
    };
  }

  if (aliveImpostors >= aliveCivils) {
    return {
      nextStatus: "GAME_OVER",
      nextRoundNumber: roundNumber,
      updatedPlayers: players,
      nextTurnOrder: [],
      pendingLastGuess: null,
      lastRoundBanner: null,
      revealedData: {
        matchId,
        winner: "IMPOSTORS",
        reason: "IMPOSTORS_OUTNUMBER_CIVILS",
        civilWord: privateState.civilWord,
        impostorWord: privateState.impostorWord,
        chaosEvent: privateState.chaosEvent,
        lastGuessWord: forfeited ? null : trimmedGuess || null,
        lastGuessCorrect: false,
        lastGuessByUserId: eliminatedImpostorId,
        players: buildRevealedPlayers(
          players,
          privateState,
          eliminatedImpostorId
        ),
      },
    };
  }

  const nextTurnOrder = shuffleArray(
    players.filter((p) => p.isAlive).map((p) => p.userId),
    rng
  );

  return {
    nextStatus: "CLUE_ROUND",
    nextRoundNumber: roundNumber + 1,
    updatedPlayers: players,
    nextTurnOrder,
    pendingLastGuess: null,
    lastRoundBanner: {
      type: "IMPOSTOR_ELIMINATED_CONTINUE",
      eliminatedUserId: eliminatedImpostorId,
      eliminatedUsername: eliminatedPlayer?.username ?? "Impostor",
      eliminatedRole: "IMPOSTOR",
      message: `${eliminatedPlayer?.username ?? "Impostor"} falhou o último palpite, mas ainda resta outro Impostor!`,
    },
    revealedData: null,
  };
}

export function computePlayerStatDelta(
  userId: string,
  revealedData: RevealedData
): Partial<UserStats> | null {
  const entry = revealedData.players.find((p) => p.userId === userId);
  if (!entry || entry.role === "LEADER_MOD") {
    return null;
  }

  const delta: Partial<UserStats> = {
    matchesPlayed: 1,
  };

  if (entry.role === "CIVIL") {
    if (revealedData.winner === "CIVILS") {
      delta.civilWins = 1;
    }
    if (!entry.isAlive && entry.wasVotedOut) {
      delta.timesVotedOutAsCivil = 1;
    }
  } else if (entry.role === "IMPOSTOR") {
    if (revealedData.winner === "IMPOSTORS") {
      delta.impostorWins = 1;
    }
    if (
      revealedData.lastGuessCorrect === true &&
      revealedData.lastGuessByUserId === userId
    ) {
      delta.impostorGuessesCorrect = 1;
    }
  }

  return delta;
}

export function computeNextUserStats(
  currentStats: UserStats,
  userId: string,
  revealedData: RevealedData
): UserStats | null {
  const entry = revealedData.players.find((p) => p.userId === userId);
  if (!entry || entry.role === "LEADER_MOD") {
    return null;
  }

  const delta = computePlayerStatDelta(userId, revealedData);
  if (!delta) return null;

  let nextStreak = currentStats.currentWinStreak;
  if (revealedData.winner !== "DRAW") {
    const won =
      (entry.role === "CIVIL" && revealedData.winner === "CIVILS") ||
      (entry.role === "IMPOSTOR" && revealedData.winner === "IMPOSTORS");
    nextStreak = won ? currentStats.currentWinStreak + 1 : 0;
  }

  return {
    matchesPlayed: currentStats.matchesPlayed + (delta.matchesPlayed ?? 0),
    civilWins: currentStats.civilWins + (delta.civilWins ?? 0),
    impostorWins: currentStats.impostorWins + (delta.impostorWins ?? 0),
    impostorGuessesCorrect:
      currentStats.impostorGuessesCorrect + (delta.impostorGuessesCorrect ?? 0),
    timesVotedOutAsCivil:
      currentStats.timesVotedOutAsCivil + (delta.timesVotedOutAsCivil ?? 0),
    currentWinStreak: nextStreak,
    bestWinStreak: Math.max(currentStats.bestWinStreak, nextStreak),
  };
}
