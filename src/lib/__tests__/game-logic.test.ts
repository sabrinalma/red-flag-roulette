import assert from "node:assert/strict";
import test from "node:test";
import {
  POINTS_CORRECT_GUESS,
  POINTS_STEALTH_BONUS,
  scoreCurrentTrait,
  toPublicRoomView,
  validateNickname,
  validateTraitText,
} from "../game-logic.ts";
import type { RoomState } from "../types.ts";

function makeTestRoom(): RoomState {
  return {
    code: "BURN",
    phase: "GUESS",
    version: 1,
    createdAt: 1000,
    updatedAt: 1000,
    settings: { traitsPerPlayer: 1, guessSeconds: 30 },
    players: [
      {
        id: "p1",
        name: "Alex",
        avatar: "🔥",
        tokenHash: "hash1",
        isHost: true,
        score: 0,
        correctGuesses: 0,
        stealthBonuses: 0,
        reactionsReceived: 0,
        joinedAt: 1000,
      },
      {
        id: "p2",
        name: "Sam",
        avatar: "🚩",
        tokenHash: "hash2",
        isHost: false,
        score: 0,
        correctGuesses: 0,
        stealthBonuses: 0,
        reactionsReceived: 0,
        joinedAt: 1001,
      },
      {
        id: "p3",
        name: "Jordan",
        avatar: "😈",
        tokenHash: "hash3",
        isHost: false,
        score: 0,
        correctGuesses: 0,
        stealthBonuses: 0,
        reactionsReceived: 0,
        joinedAt: 1002,
      },
    ],
    traits: [
      {
        id: "t1",
        authorId: "p1",
        text: "I reply in my head and never send it",
        guesses: {
          p2: "p1",
          p3: "p2",
        },
        reactions: {},
      },
    ],
    currentTraitIndex: 0,
    phaseStartedAt: 1000,
  };
}

test("toPublicRoomView omits authorId and other players' guesses during GUESS", () => {
  const room = makeTestRoom();
  const viewForP2 = toPublicRoomView(room, "p2");

  assert.equal(viewForP2.revealedTrait, null);
  assert.ok(viewForP2.currentTrait);
  assert.equal("authorId" in viewForP2.currentTrait, false);
  assert.equal(viewForP2.currentTrait.isMine, false);
  assert.equal(viewForP2.currentTrait.myGuess, "p1");
  assert.equal(viewForP2.currentTrait.voteCount, 2);

  const viewForAuthor = toPublicRoomView(room, "p1");
  assert.equal(viewForAuthor.currentTrait?.isMine, true);
});

test("scoreCurrentTrait awards speed bonus and stealth bonus", () => {
  const room = makeTestRoom();
  room.traits[0].guessTimesMs = { p2: 3000 }; // 3s out of 30s => +45 speed bonus
  scoreCurrentTrait(room);

  const p1 = room.players.find((p) => p.id === "p1")!;
  const p2 = room.players.find((p) => p.id === "p2")!;
  const p3 = room.players.find((p) => p.id === "p3")!;

  assert.equal(p2.score, POINTS_CORRECT_GUESS + 45);
  assert.equal(room.traits[0].turnPoints?.p2, POINTS_CORRECT_GUESS + 45);
  assert.equal(p3.score, 0);
  assert.equal(p1.score, 0); // p2 guessed correctly, so no stealth bonus

  // Now test stealth bonus when nobody guesses p1
  const stealthRoom = makeTestRoom();
  stealthRoom.traits[0].guesses = { p2: "p3", p3: "p2" };
  scoreCurrentTrait(stealthRoom);
  const stealthAuthor = stealthRoom.players.find((p) => p.id === "p1")!;
  assert.equal(stealthAuthor.score, POINTS_STEALTH_BONUS);
  assert.equal(stealthAuthor.stealthBonuses, 1);
});

test("input validators enforce bounds", () => {
  assert.equal(validateNickname("   "), null);
  assert.equal(validateNickname("a".repeat(21)), null);
  assert.equal(validateNickname("  Spicy   Alex "), "Spicy Alex");

  assert.equal(validateTraitText("hi"), null);
  assert.equal(validateTraitText("a".repeat(181)), null);
  assert.equal(validateTraitText("Ghosting everyone"), "Ghosting everyone");
});
