export type GamePhase = "LOBBY" | "SUBMIT" | "GUESS" | "REVEAL" | "RESULTS";

export type ReactionEmoji = "🚩" | "🔥" | "💀" | "🤡";

export const ALLOWED_REACTIONS: readonly ReactionEmoji[] = ["🚩", "🔥", "💀", "🤡"] as const;

export const ALLOWED_AVATARS: readonly string[] = [
  "🔥",
  "🌶️",
  "🚩",
  "😈",
  "💋",
  "💔",
  "🧨",
  "🦂",
  "🍷",
  "🐍",
  "⚡",
  "🖤",
  "🎭",
  "👑",
  "🍸",
  "🥂",
] as const;

export interface RoomSettings {
  traitsPerPlayer: 1 | 2;
  guessSeconds: 0 | 20 | 30 | 45;
}

export interface PlayerRecord {
  id: string;
  name: string;
  avatar: string;
  tokenHash: string;
  isHost: boolean;
  score: number;
  correctGuesses: number;
  stealthBonuses: number;
  reactionsReceived: number;
  joinedAt: number;
}

export interface TraitRecord {
  id: string;
  authorId: string;
  text: string;
  /** Map of voterPlayerId -> suspectedAuthorPlayerId */
  guesses: Record<string, string>;
  /** Map of voterPlayerId -> elapsed ms from GUESS phase start */
  guessTimesMs?: Record<string, number>;
  /** Map of playerId -> points earned on this turn */
  turnPoints?: Record<string, number>;
  /** Map of reactorPlayerId -> ReactionEmoji */
  reactions: Record<string, ReactionEmoji>;
}

export interface RoomState {
  code: string;
  phase: GamePhase;
  version: number;
  createdAt: number;
  updatedAt: number;
  settings: RoomSettings;
  players: PlayerRecord[];
  traits: TraitRecord[];
  currentTraitIndex: number;
  phaseStartedAt: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  score: number;
  submittedCount: number;
  hasVotedCurrent: boolean;
}

export interface PublicTraitReveal {
  id: string;
  text: string;
  authorId: string;
  guesses: Record<string, string>;
  turnPoints: Record<string, number>;
  reactions: Record<ReactionEmoji, number>;
  myReaction: ReactionEmoji | null;
  stealthBonusAwarded: boolean;
}

export interface PublicCurrentTrait {
  id: string;
  text: string;
  isMine: boolean;
  myGuess: string | null;
  voteCount: number;
  eligibleVoterCount: number;
}

export interface SuperlativeAward {
  title: string;
  subtitle: string;
  playerId: string;
  playerName: string;
  playerAvatar: string;
  metric: string;
}

export interface PublicRoomView {
  code: string;
  phase: GamePhase;
  version: number;
  settings: RoomSettings;
  me: {
    id: string;
    name: string;
    avatar: string;
    isHost: boolean;
    submittedCount: number;
  };
  players: PublicPlayer[];
  totalTraits: number;
  currentTraitIndex: number;
  phaseStartedAt: number;
  /** Present only during GUESS (authorId is strictly omitted) */
  currentTrait: PublicCurrentTrait | null;
  /** Present only during REVEAL */
  revealedTrait: PublicTraitReveal | null;
  /** Present only during RESULTS */
  awards: SuperlativeAward[];
}
