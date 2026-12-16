import { describe, expect, it } from "vitest";
import { generateRandomAnimalIdentity } from "@/data/animals";
import { PRESET_WORD_PAIRS, WORD_CATEGORIES } from "@/data/wordPairs";
import {
  DEFAULT_ROOM_SETTINGS,
  assignRoundRoles,
  computeNextUserStats,
  computePlayerStatDelta,
  generateRoomCode,
  getMaxImpostors,
  getNextRotatedModerator,
  isGuessCorrect,
  isRoomInactive,
  makePairKey,
  normalizeWord,
  resolveLastGuess,
  resolvePostVoteState,
  ROOM_INACTIVITY_MS,
  sanitizeSettings,
  tallyModeratorElection,
  tallyVotes,
  validateRoomStart,
} from "@/lib/game-engine";
import type { RoomPlayer, RoomSettings, UserStats, WordPair } from "@/types/game";

function makePlayers(count: number): RoomPlayer[] {
  return Array.from({ length: count }, (_, idx) => ({
    userId: `u${idx + 1}`,
    username: `Jogador ${idx + 1}`,
    avatarUrl: `animal:fox`,
    isLeader: idx === 0,
    isAlive: true,
    turnIndex: idx,
  }));
}

describe("game-engine", () => {
  it("generates 4-char uppercase room codes without ambiguous chars", () => {
    const code = generateRoomCode(() => 0.25);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
  });

  it("generates random animal guest identities with cartoon avatar url", () => {
    const foxIdentity = generateRandomAnimalIdentity(() => 0);
    expect(foxIdentity.avatarUrl).toBe("animal:fox");
    expect(foxIdentity.username).toMatch(/^Raposa /);
  });

  it("normalizes accents, case, and whitespace for last guess", () => {
    expect(normalizeWord("  Submaríno  ")).toBe("submarino");
    expect(isGuessCorrect("  PASTEL   de NATA ", "Pastel de Nata")).toBe(true);
    expect(isGuessCorrect("cafe", "Café")).toBe(true);
    expect(isGuessCorrect("chá", "Café")).toBe(false);
  });

  it("computes max impostors and sanitizes leaderIsPlaying + CUSTOM", () => {
    expect(getMaxImpostors(3)).toBe(1);
    expect(getMaxImpostors(5)).toBe(2);
    expect(getMaxImpostors(7)).toBe(3);

    const sanitized = sanitizeSettings(
      {
        ...DEFAULT_ROOM_SETTINGS,
        leaderIsPlaying: true,
        source: "CUSTOM",
        impostorCount: 5,
      },
      4
    );
    expect(sanitized.source).toBe("PRESET");
    expect(sanitized.impostorCount).toBe(1);
  });

  it("validates minimum players and custom inputs", () => {
    const tooFew = validateRoomStart({
      players: makePlayers(2),
      settings: DEFAULT_ROOM_SETTINGS,
    });
    expect(tooFew.ok).toBe(false);

    const modNeedsFour = validateRoomStart({
      players: makePlayers(3),
      settings: { ...DEFAULT_ROOM_SETTINGS, leaderIsPlaying: false },
    });
    expect(modNeedsFour.ok).toBe(false);

    const sameWord = validateRoomStart(
      {
        players: makePlayers(4),
        settings: {
          ...DEFAULT_ROOM_SETTINGS,
          leaderIsPlaying: false,
          source: "CUSTOM",
          impostorReceivesWord: true,
        },
      },
      { civilWord: "Café", impostorWord: "cafe" },
      undefined,
      true
    );
    expect(sameWord.ok).toBe(false);
  });

  it("assigns roles properly in Leader Player vs rotated Moderator and Infiltrated vs Blind modes", () => {
    const pairs: WordPair[] = [{ civil: "Café", impostor: "Chá" }];
    const players = makePlayers(4);

    // Leader playing + Infiltrated (impostor receives word, showRoleWarning = false)
    const infiltrated = assignRoundRoles({
      matchId: "m1",
      players,
      settings: {
        ...DEFAULT_ROOM_SETTINGS,
        leaderIsPlaying: true,
        impostorReceivesWord: true,
      },
      candidatePairs: pairs,
      rng: () => 0.1,
    });
    expect(infiltrated.turnOrder).toHaveLength(4);
    const impIds = Object.entries(infiltrated.privateRoundState.rolesByUserId)
      .filter(([, r]) => r === "IMPOSTOR")
      .map(([id]) => id);
    expect(impIds).toHaveLength(1);
    expect(infiltrated.secretsByUserId[impIds[0]!]?.word).toBe("Chá");
    expect(infiltrated.secretsByUserId[impIds[0]!]?.showRoleWarning).toBe(
      false
    );

    // Rotated Moderator (u2 is moderator, u1 leader plays) + Blind
    const modBlind = assignRoundRoles({
      matchId: "m2",
      players,
      moderatorId: "u2",
      settings: {
        ...DEFAULT_ROOM_SETTINGS,
        leaderIsPlaying: false,
        source: "CUSTOM",
        impostorReceivesWord: false,
      },
      customInput: {
        civilWord: "Submarino",
        impostorWord: "",
        manualImpostorIds: ["u3"],
      },
      rng: () => 0.5,
    });
    expect(modBlind.privateRoundState.rolesByUserId.u2).toBe("LEADER_MOD");
    expect(modBlind.secretsByUserId.u2?.role).toBe("LEADER_MOD");
    expect(modBlind.privateRoundState.rolesByUserId.u1).toBe("CIVIL");
    expect(modBlind.turnOrder).not.toContain("u2");
    expect(modBlind.turnOrder).toContain("u1");
    expect(modBlind.turnOrder).toHaveLength(3);
    expect(modBlind.secretsByUserId.u3?.role).toBe("IMPOSTOR");
    expect(modBlind.secretsByUserId.u3?.word).toBeNull();
    expect(modBlind.secretsByUserId.u3?.showRoleWarning).toBe(true);
    expect(modBlind.secretsByUserId.u1?.word).toBe("Submarino");
  });

  it("rotates moderator circularly and tallies moderator elections with tie-breaks", () => {
    const players = makePlayers(4);
    expect(getNextRotatedModerator(players, "u1")).toBe("u2");
    expect(getNextRotatedModerator(players, "u4")).toBe("u1");

    const clear = tallyModeratorElection(
      [
        { voterId: "u1", candidateId: "u2" },
        { voterId: "u2", candidateId: "u2" },
        { voterId: "u3", candidateId: "u4" },
        { voterId: "invalid", candidateId: "u4" },
      ],
      ["u2", "u4"],
      ["u1", "u2", "u3", "u4"]
    );
    expect(clear.winnerId).toBe("u2");
    expect(clear.wasTieBreak).toBe(false);

    const tie = tallyModeratorElection(
      [
        { voterId: "u1", candidateId: "u2" },
        { voterId: "u2", candidateId: "u4" },
      ],
      ["u2", "u4"],
      ["u1", "u2", "u3", "u4"],
      () => 0.9
    );
    expect(tie.winnerId).toBe("u4");
    expect(tie.wasTieBreak).toBe(true);
  });

  it("handles Chaos Mode ALL_IMPOSTORS and ZERO_IMPOSTORS", () => {
    const players = makePlayers(4);
    const pairs: WordPair[] = [{ civil: "Praia", impostor: "Piscina" }];
    const settings: RoomSettings = {
      ...DEFAULT_ROOM_SETTINGS,
      chaosMode: true,
    };

    const allImp = assignRoundRoles({
      matchId: "m-all",
      players,
      settings,
      candidatePairs: pairs,
      rng: () => 0.02,
    });
    expect(allImp.privateRoundState.chaosEvent).toBe("ALL_IMPOSTORS");
    expect(
      Object.values(allImp.privateRoundState.rolesByUserId).every(
        (r) => r === "IMPOSTOR"
      )
    ).toBe(true);

    const zeroImp = assignRoundRoles({
      matchId: "m-zero",
      players,
      settings,
      candidatePairs: pairs,
      rng: () => 0.1,
    });
    expect(zeroImp.privateRoundState.chaosEvent).toBe("ZERO_IMPOSTORS");
    expect(
      Object.values(zeroImp.privateRoundState.rolesByUserId).every(
        (r) => r === "CIVIL"
      )
    ).toBe(true);
  });

  it("tallies votes properly including ties and skips", () => {
    const alive = ["u1", "u2", "u3", "u4"];
    const tieResult = tallyVotes(
      [
        { voterId: "u1", targetId: "u2" },
        { voterId: "u2", targetId: "u3" },
        { voterId: "u3", targetId: "u2" },
        { voterId: "u4", targetId: "u3" },
      ],
      alive
    );
    expect(tieResult.outcome).toBe("TIE_OR_SKIP");
    expect(tieResult.eliminatedUserId).toBeNull();

    const skipResult = tallyVotes(
      [
        { voterId: "u1", targetId: "SKIP" },
        { voterId: "u2", targetId: "SKIP" },
        { voterId: "u3", targetId: "u2" },
      ],
      alive
    );
    expect(skipResult.outcome).toBe("TIE_OR_SKIP");

    const elimResult = tallyVotes(
      [
        { voterId: "u1", targetId: "u4" },
        { voterId: "u2", targetId: "u4" },
        { voterId: "u3", targetId: "u1" },
      ],
      alive
    );
    expect(elimResult.outcome).toBe("ELIMINATED");
    expect(elimResult.eliminatedUserId).toBe("u4");
  });

  it("transitions to IMPOSTOR_LAST_GUESS and resolves correct/wrong guesses", () => {
    const players = makePlayers(4);
    const privateState = {
      matchId: "m10",
      civilWord: "Helicóptero",
      impostorWord: "Drone",
      rolesByUserId: {
        u1: "CIVIL" as const,
        u2: "CIVIL" as const,
        u3: "CIVIL" as const,
        u4: "IMPOSTOR" as const,
      },
      chaosEvent: "NONE" as const,
      usedPairKeys: [],
    };

    const postVote = resolvePostVoteState({
      matchId: "m10",
      roundNumber: 1,
      players,
      settings: { ...DEFAULT_ROOM_SETTINGS, allowLastGuess: true },
      privateState,
      votes: [
        { voterId: "u1", targetId: "u4" },
        { voterId: "u2", targetId: "u4" },
        { voterId: "u3", targetId: "u4" },
        { voterId: "u4", targetId: "u1" },
      ],
    });

    expect(postVote.nextStatus).toBe("IMPOSTOR_LAST_GUESS");
    expect(postVote.pendingLastGuess?.userId).toBe("u4");

    const rightGuess = resolveLastGuess({
      matchId: "m10",
      roundNumber: 1,
      players: postVote.updatedPlayers,
      privateState,
      eliminatedImpostorId: "u4",
      guess: "helicoptero",
    });
    expect(rightGuess.nextStatus).toBe("GAME_OVER");
    expect(rightGuess.revealedData?.winner).toBe("IMPOSTORS");
    expect(rightGuess.revealedData?.reason).toBe("IMPOSTOR_GUESSED_WORD");

    const wrongGuess = resolveLastGuess({
      matchId: "m10",
      roundNumber: 1,
      players: postVote.updatedPlayers,
      privateState,
      eliminatedImpostorId: "u4",
      guess: "avião",
    });
    expect(wrongGuess.nextStatus).toBe("GAME_OVER");
    expect(wrongGuess.revealedData?.winner).toBe("CIVILS");
    expect(wrongGuess.revealedData?.reason).toBe("IMPOSTOR_FAILED_GUESS");
  });

  it("handles multi-impostor continuation and win when impostors >= civils", () => {
    const players = makePlayers(5);
    const privateState = {
      matchId: "m11",
      civilWord: "Praia",
      impostorWord: "Piscina",
      rolesByUserId: {
        u1: "CIVIL" as const,
        u2: "CIVIL" as const,
        u3: "CIVIL" as const,
        u4: "IMPOSTOR" as const,
        u5: "IMPOSTOR" as const,
      },
      chaosEvent: "NONE" as const,
      usedPairKeys: [],
    };

    const civilOut = resolvePostVoteState({
      matchId: "m11",
      roundNumber: 1,
      players,
      settings: { ...DEFAULT_ROOM_SETTINGS, impostorCount: 2 },
      privateState,
      votes: [
        { voterId: "u1", targetId: "u2" },
        { voterId: "u3", targetId: "u2" },
        { voterId: "u4", targetId: "u2" },
        { voterId: "u5", targetId: "u2" },
      ],
    });
    expect(civilOut.nextStatus).toBe("GAME_OVER");
    expect(civilOut.revealedData?.winner).toBe("IMPOSTORS");

    const impOut = resolvePostVoteState({
      matchId: "m11",
      roundNumber: 1,
      players,
      settings: {
        ...DEFAULT_ROOM_SETTINGS,
        impostorCount: 2,
        allowLastGuess: false,
      },
      privateState,
      votes: [
        { voterId: "u1", targetId: "u5" },
        { voterId: "u2", targetId: "u5" },
        { voterId: "u3", targetId: "u5" },
      ],
    });
    expect(impOut.nextStatus).toBe("CLUE_ROUND");
    expect(impOut.nextRoundNumber).toBe(2);
    expect(impOut.lastRoundBanner?.type).toBe("IMPOSTOR_ELIMINATED_CONTINUE");
  });

  it("computes player stat deltas and win streaks accurately while ignoring LEADER_MOD", () => {
    const revealed = {
      matchId: "m99",
      winner: "IMPOSTORS" as const,
      reason: "IMPOSTOR_GUESSED_WORD" as const,
      civilWord: "Café",
      impostorWord: "Chá",
      chaosEvent: "NONE" as const,
      lastGuessWord: "cafe",
      lastGuessCorrect: true,
      lastGuessByUserId: "u3",
      players: [
        {
          userId: "u1",
          username: "Mod",
          role: "LEADER_MOD" as const,
          word: "Café",
          isAlive: false,
          wasVotedOut: false,
        },
        {
          userId: "u2",
          username: "Civ",
          role: "CIVIL" as const,
          word: "Café",
          isAlive: false,
          wasVotedOut: true,
        },
        {
          userId: "u3",
          username: "Imp",
          role: "IMPOSTOR" as const,
          word: "Chá",
          isAlive: false,
          wasVotedOut: true,
        },
      ],
    };

    expect(computePlayerStatDelta("u1", revealed)).toBeNull();
    expect(computePlayerStatDelta("u2", revealed)).toEqual({
      matchesPlayed: 1,
      timesVotedOutAsCivil: 1,
    });
    expect(computePlayerStatDelta("u3", revealed)).toEqual({
      matchesPlayed: 1,
      impostorWins: 1,
      impostorGuessesCorrect: 1,
    });

    const baseStats: UserStats = {
      matchesPlayed: 3,
      civilWins: 1,
      impostorWins: 1,
      impostorGuessesCorrect: 0,
      timesVotedOutAsCivil: 0,
      currentWinStreak: 2,
      bestWinStreak: 2,
    };

    expect(computeNextUserStats(baseStats, "u1", revealed)).toBeNull();
    expect(computeNextUserStats(baseStats, "u2", revealed)).toMatchObject({
      matchesPlayed: 4,
      timesVotedOutAsCivil: 1,
      currentWinStreak: 0,
      bestWinStreak: 2,
    });
    expect(computeNextUserStats(baseStats, "u3", revealed)).toMatchObject({
      matchesPlayed: 4,
      impostorWins: 2,
      impostorGuessesCorrect: 1,
      currentWinStreak: 3,
      bestWinStreak: 3,
    });
  });

  it("ships rich built-in word decks with valid unique civil/impostor pairs", () => {
    expect(WORD_CATEGORIES.length).toBeGreaterThanOrEqual(16);
    expect(PRESET_WORD_PAIRS.length).toBeGreaterThanOrEqual(350);

    const seenKeys = new Set<string>();
    const seenIds = new Set<string>();

    for (const cat of WORD_CATEGORIES) {
      expect(seenIds.has(cat.id)).toBe(false);
      seenIds.add(cat.id);
      expect(cat.pairs.length).toBeGreaterThanOrEqual(20);

      for (const pair of cat.pairs) {
        const civilNorm = normalizeWord(pair.civil);
        const impostorNorm = normalizeWord(pair.impostor);
        expect(civilNorm.length).toBeGreaterThan(0);
        expect(impostorNorm.length).toBeGreaterThan(0);
        expect(civilNorm).not.toBe(impostorNorm);

        const key = makePairKey(pair);
        expect(seenKeys.has(key)).toBe(false);
        seenKeys.add(key);
      }
    }
  });

  it("flags rooms as inactive after 10 minutes without updates", () => {
    const now = 1_700_000_000_000;
    expect(
      isRoomInactive({ createdAt: now - 5_000, updatedAt: now - 5_000 }, now)
    ).toBe(false);
    expect(
      isRoomInactive(
        {
          createdAt: now - ROOM_INACTIVITY_MS - 10_000,
          updatedAt: now - ROOM_INACTIVITY_MS + 1,
        },
        now
      )
    ).toBe(false);
    expect(
      isRoomInactive(
        {
          createdAt: now - ROOM_INACTIVITY_MS - 10_000,
          updatedAt: now - ROOM_INACTIVITY_MS,
        },
        now
      )
    ).toBe(true);
  });
});
