export type RoomStatus =
  | "LOBBY"
  | "ROLE_ASSIGNMENT"
  | "CLUE_ROUND"
  | "VOTING"
  | "IMPOSTOR_LAST_GUESS"
  | "GAME_OVER"
  | "MODERATOR_ELECTION";

export type GameMode = "CATEGORIES" | "MODERATOR";

export type WordSource = "PRESET" | "CUSTOM" | "USER_DECK";

export type PlayerRole = "LEADER_MOD" | "CIVIL" | "IMPOSTOR";

export type ChaosEvent = "NONE" | "ALL_IMPOSTORS" | "ZERO_IMPOSTORS";

export type MatchWinner = "CIVILS" | "IMPOSTORS" | "DRAW";

export type GameOverReason =
  | "ALL_IMPOSTORS_ELIMINATED"
  | "IMPOSTORS_OUTNUMBER_CIVILS"
  | "IMPOSTOR_GUESSED_WORD"
  | "IMPOSTOR_FAILED_GUESS"
  | "CHAOS_ALL_IMPOSTORS"
  | "CHAOS_ZERO_IMPOSTORS"
  | "ENDED_BY_LEADER";

export interface WordPair {
  civil: string;
  impostor: string;
}

export interface CustomDeck {
  deckId: string;
  title: string;
  pairs: WordPair[];
}

export interface UserStats {
  matchesPlayed: number;
  civilWins: number;
  impostorWins: number;
  impostorGuessesCorrect: number;
  timesVotedOutAsCivil: number;
  currentWinStreak: number;
  bestWinStreak: number;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  customDecks: CustomDeck[];
  stats: UserStats;
  recordedMatchIds: string[];
}

export interface RoomSettings {
  source: WordSource;
  selectedCategory: string | null;
  selectedDeckId: string | null;
  leaderIsPlaying: boolean;
  impostorCount: number;
  impostorReceivesWord: boolean;
  allowLastGuess: boolean;
  chaosMode: boolean;
}

export interface RoomPlayer {
  userId: string;
  username: string;
  avatarUrl: string | null;
  isLeader: boolean;
  isAlive: boolean;
  turnIndex: number;
}

export interface PendingLastGuess {
  userId: string;
  username: string;
}

export interface LastRoundBanner {
  type:
    | "ELIMINATED"
    | "TIE_OR_SKIP"
    | "IMPOSTOR_ELIMINATED_CONTINUE"
    | "MODERATOR_ELECTED";
  eliminatedUserId: string | null;
  eliminatedUsername: string | null;
  eliminatedRole: "CIVIL" | "IMPOSTOR" | null;
  message: string;
}

export interface RevealedPlayer {
  userId: string;
  username: string;
  role: PlayerRole;
  word: string | null;
  isAlive: boolean;
  wasVotedOut: boolean;
}

export interface RevealedData {
  matchId: string;
  winner: MatchWinner;
  reason: GameOverReason;
  civilWord: string;
  impostorWord: string | null;
  chaosEvent: ChaosEvent;
  lastGuessWord: string | null;
  lastGuessCorrect: boolean | null;
  lastGuessByUserId: string | null;
  players: RevealedPlayer[];
}

export interface PlayerProfileOverride {
  username: string;
  avatarUrl: string | null;
}

export interface RoomDoc {
  roomCode: string;
  roomName: string;
  gameMode: GameMode;
  leaderId: string;
  moderatorId: string;
  modElectionCandidates: string[];
  status: RoomStatus;
  matchId: string;
  roundNumber: number;
  voteRound: number;
  settings: RoomSettings;
  players: RoomPlayer[];
  playerIds: string[];
  profiles?: Record<string, PlayerProfileOverride>;
  turnOrder: string[];
  currentTurnIdx: number;
  pendingLastGuess: PendingLastGuess | null;
  lastRoundBanner: LastRoundBanner | null;
  revealedData: RevealedData | null;
  createdAt: number;
  updatedAt: number;
  expiresAt?: unknown;
}

export interface PlayerSecret {
  matchId: string;
  role: PlayerRole;
  word: string | null;
  showRoleWarning: boolean;
  message: string | null;
}

export interface PrivateRoundState {
  matchId: string;
  civilWord: string;
  impostorWord: string | null;
  rolesByUserId: Record<string, PlayerRole>;
  chaosEvent: ChaosEvent;
  usedPairKeys: string[];
}

export interface VoteDoc {
  voterId: string;
  targetId: string; // userId or "SKIP"
  voteRound: number;
  votedAt: number;
}

export interface VoteReceiptDoc {
  voterId: string;
  voteRound: number;
  votedAt: number;
}

export interface LastGuessDoc {
  matchId: string;
  userId: string;
  guess: string;
  submittedAt: number;
}

export interface ModNominationDoc {
  userId: string;
  username: string;
  avatarUrl: string | null;
  matchId: string;
  nominatedAt: number;
}

export interface ModVoteDoc {
  voterId: string;
  candidateId: string;
  matchId: string;
  votedAt: number;
}
