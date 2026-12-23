import crypto from "node:crypto";
import {
  ALLOWED_AVATARS,
  ALLOWED_REACTIONS,
  type PublicCurrentTrait,
  type PublicRoomView,
  type PublicTraitReveal,
  type ReactionEmoji,
  type RoomSettings,
  type RoomState,
  type SuperlativeAward,
  type TraitRecord,
} from "./types";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes I, O, 0, 1
const MAX_PLAYERS_PER_ROOM = 16;

export const POINTS_CORRECT_GUESS = 100;
export const POINTS_SPEED_BONUS_MAX = 50;
export const POINTS_STEALTH_BONUS = 150;
const DEFAULT_SPEED_WINDOW_MS = 30_000;

export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += ROOM_CODE_ALPHABET[crypto.randomInt(ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(cleaned)) return null;
  return cleaned;
}

export function validateNickname(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (cleaned.length < 1 || cleaned.length > 20) return null;
  return cleaned;
}

export function validateAvatar(raw: unknown): string {
  if (typeof raw === "string" && ALLOWED_AVATARS.includes(raw)) {
    return raw;
  }
  return ALLOWED_AVATARS[0];
}

export function validateTraitText(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (cleaned.length < 3 || cleaned.length > 180) return null;
  return cleaned;
}

export function validateSettings(raw: unknown): RoomSettings {
  const defaults: RoomSettings = { traitsPerPlayer: 1, guessSeconds: 30 };
  if (!raw || typeof raw !== "object") return defaults;

  const obj = raw as Record<string, unknown>;
  const traitsPerPlayer = obj.traitsPerPlayer === 2 ? 2 : 1;
  const guessSeconds =
    obj.guessSeconds === 0 ||
    obj.guessSeconds === 20 ||
    obj.guessSeconds === 30 ||
    obj.guessSeconds === 45
      ? obj.guessSeconds
      : 30;

  return { traitsPerPlayer, guessSeconds };
}

export function validateReaction(raw: unknown): ReactionEmoji | null {
  if (typeof raw !== "string") return null;
  if (ALLOWED_REACTIONS.includes(raw as ReactionEmoji)) {
    return raw as ReactionEmoji;
  }
  return null;
}

export function canJoinRoom(room: RoomState): { ok: boolean; error?: string } {
  if (room.phase !== "LOBBY") {
    return { ok: false, error: "Game already in progress." };
  }
  if (room.players.length >= MAX_PLAYERS_PER_ROOM) {
    return { ok: false, error: "Room is full (max 16 players)." };
  }
  return { ok: true };
}

export function shuffleTraits(traits: TraitRecord[]): TraitRecord[] {
  const copy = [...traits];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function getEligibleVoterCount(room: RoomState, trait: TraitRecord): number {
  return room.players.filter((p) => p.id !== trait.authorId).length;
}

/**
 * Applies scoring for the current trait when transitioning from GUESS -> REVEAL.
 * Idempotent only if called once at transition time.
 */
export function scoreCurrentTrait(room: RoomState): void {
  const trait = room.traits[room.currentTraitIndex];
  if (!trait) return;

  const speedWindowMs =
    room.settings.guessSeconds > 0
      ? room.settings.guessSeconds * 1000
      : DEFAULT_SPEED_WINDOW_MS;
  const guessTimes = trait.guessTimesMs ?? {};
  const turnPoints: Record<string, number> = {};

  let correctCount = 0;
  for (const [voterId, suspectedAuthorId] of Object.entries(trait.guesses)) {
    if (voterId === trait.authorId) continue;
    if (suspectedAuthorId === trait.authorId) {
      correctCount++;
      const voter = room.players.find((p) => p.id === voterId);
      if (voter) {
        const elapsedMs = guessTimes[voterId];
        const speedBonus =
          typeof elapsedMs === "number"
            ? Math.round(
                POINTS_SPEED_BONUS_MAX *
                  Math.max(0, Math.min(1, 1 - elapsedMs / speedWindowMs))
              )
            : 0;
        const earned = POINTS_CORRECT_GUESS + speedBonus;
        voter.score += earned;
        voter.correctGuesses += 1;
        turnPoints[voterId] = (turnPoints[voterId] ?? 0) + earned;
      }
    }
  }

  const eligibleVoters = getEligibleVoterCount(room, trait);
  if (eligibleVoters > 0 && correctCount === 0) {
    const author = room.players.find((p) => p.id === trait.authorId);
    if (author) {
      author.score += POINTS_STEALTH_BONUS;
      author.stealthBonuses += 1;
      turnPoints[author.id] = (turnPoints[author.id] ?? 0) + POINTS_STEALTH_BONUS;
    }
  }

  trait.turnPoints = turnPoints;
}

export function computeAwards(room: RoomState): SuperlativeAward[] {
  if (room.players.length === 0) return [];
  const awards: SuperlativeAward[] = [];

  const byCorrect = [...room.players].sort((a, b) => b.correctGuesses - a.correctGuesses);
  if (byCorrect[0] && byCorrect[0].correctGuesses > 0) {
    awards.push({
      title: "FBI Agent",
      subtitle: "Best at spotting red flags",
      playerId: byCorrect[0].id,
      playerName: byCorrect[0].name,
      playerAvatar: byCorrect[0].avatar,
      metric: `${byCorrect[0].correctGuesses} correct`,
    });
  }

  const byStealth = [...room.players].sort((a, b) => b.stealthBonuses - a.stealthBonuses);
  if (byStealth[0] && byStealth[0].stealthBonuses > 0) {
    awards.push({
      title: "Master Manipulator",
      subtitle: "Undetected red flag",
      playerId: byStealth[0].id,
      playerName: byStealth[0].name,
      playerAvatar: byStealth[0].avatar,
      metric: `${byStealth[0].stealthBonuses} stealth`,
    });
  }

  const byReactions = [...room.players].sort((a, b) => b.reactionsReceived - a.reactionsReceived);
  if (byReactions[0] && byReactions[0].reactionsReceived > 0) {
    const winner = byReactions[0];
    const emojiCounts: Partial<Record<ReactionEmoji, number>> = {};
    for (const trait of room.traits) {
      if (trait.authorId !== winner.id) continue;
      for (const emoji of Object.values(trait.reactions)) {
        emojiCounts[emoji] = (emojiCounts[emoji] ?? 0) + 1;
      }
    }
    const topEmoji = (Object.entries(emojiCounts) as [ReactionEmoji, number][]).sort(
      (a, b) => b[1] - a[1]
    )[0]?.[0];

    awards.push({
      title: "Certified Menace",
      subtitle: "Most reactions received",
      playerId: winner.id,
      playerName: winner.name,
      playerAvatar: winner.avatar,
      metric: topEmoji
        ? `${winner.reactionsReceived} reactions (top: ${topEmoji})`
        : `${winner.reactionsReceived} reactions`,
    });
  }

  return awards;
}

/**
 * Projects RoomState into a client-safe view for `viewerPlayerId`.
 * Strictly omits `authorId` and other players' guesses during SUBMIT and GUESS.
 */
export function toPublicRoomView(room: RoomState, viewerPlayerId: string): PublicRoomView {
  const viewer = room.players.find((p) => p.id === viewerPlayerId);
  const currentTraitRecord = room.traits[room.currentTraitIndex] ?? null;

  const players = room.players.map((p) => {
    const submittedCount = room.traits.filter((t) => t.authorId === p.id).length;
    const hasVotedCurrent =
      room.phase === "GUESS" && currentTraitRecord
        ? currentTraitRecord.authorId === p.id ||
          Object.prototype.hasOwnProperty.call(currentTraitRecord.guesses, p.id)
        : false;

    return {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isHost: p.isHost,
      score: p.score,
      submittedCount,
      hasVotedCurrent,
    };
  });

  let currentTrait: PublicCurrentTrait | null = null;
  if (room.phase === "GUESS" && currentTraitRecord) {
    currentTrait = {
      id: currentTraitRecord.id,
      text: currentTraitRecord.text,
      isMine: currentTraitRecord.authorId === viewerPlayerId,
      myGuess: currentTraitRecord.guesses[viewerPlayerId] ?? null,
      voteCount: Object.keys(currentTraitRecord.guesses).length,
      eligibleVoterCount: getEligibleVoterCount(room, currentTraitRecord),
    };
  }

  let revealedTrait: PublicTraitReveal | null = null;
  if (room.phase === "REVEAL" && currentTraitRecord) {
    const reactionCounts: Record<ReactionEmoji, number> = {
      "🚩": 0,
      "🔥": 0,
      "💀": 0,
      "🤡": 0,
    };
    for (const emoji of Object.values(currentTraitRecord.reactions)) {
      if (emoji in reactionCounts) {
        reactionCounts[emoji] += 1;
      }
    }

    const correctCount = Object.entries(currentTraitRecord.guesses).filter(
      ([voterId, suspectId]) =>
        voterId !== currentTraitRecord.authorId && suspectId === currentTraitRecord.authorId
    ).length;
    const eligibleVoters = getEligibleVoterCount(room, currentTraitRecord);

    revealedTrait = {
      id: currentTraitRecord.id,
      text: currentTraitRecord.text,
      authorId: currentTraitRecord.authorId,
      guesses: currentTraitRecord.guesses,
      turnPoints: currentTraitRecord.turnPoints ?? {},
      reactions: reactionCounts,
      myReaction: currentTraitRecord.reactions[viewerPlayerId] ?? null,
      stealthBonusAwarded: eligibleVoters > 0 && correctCount === 0,
    };
  }

  const viewerSubmittedCount = room.traits.filter((t) => t.authorId === viewerPlayerId).length;

  return {
    code: room.code,
    phase: room.phase,
    version: room.version,
    settings: room.settings,
    me: {
      id: viewer?.id ?? viewerPlayerId,
      name: viewer?.name ?? "Player",
      avatar: viewer?.avatar ?? ALLOWED_AVATARS[0],
      isHost: viewer?.isHost ?? false,
      submittedCount: viewerSubmittedCount,
    },
    players,
    totalTraits: room.traits.length,
    currentTraitIndex: room.currentTraitIndex,
    phaseStartedAt: room.phaseStartedAt,
    currentTrait,
    revealedTrait,
    awards: room.phase === "RESULTS" ? computeAwards(room) : [],
  };
}
