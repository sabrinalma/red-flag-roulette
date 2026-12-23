import { NextRequest } from "next/server";
import { handleApiError, jsonNoStore, loadAuthenticatedRoom } from "@/lib/api-helpers";
import {
  getEligibleVoterCount,
  scoreCurrentTrait,
  toPublicRoomView,
} from "@/lib/game-logic";
import { saveRoom } from "@/lib/store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const auth = await loadAuthenticatedRoom(code);
    if (!auth.ok) return auth.response;

    const { room, player } = auth;
    if (room.phase !== "GUESS") {
      return jsonNoStore({ error: "Not in guessing phase." }, 409);
    }

    const trait = room.traits[room.currentTraitIndex];
    if (!trait) {
      return jsonNoStore({ error: "No active red flag." }, 400);
    }

    const body = await req.json().catch(() => null);
    const now = Date.now();

    if (body?.forceReveal === true) {
      if (!player.isHost) {
        return jsonNoStore({ error: "Only the host can reveal early." }, 403);
      }
      scoreCurrentTrait(room);
      room.phase = "REVEAL";
      room.phaseStartedAt = now;
      room.version += 1;
      room.updatedAt = now;
      await saveRoom(room);
      return jsonNoStore({ room: toPublicRoomView(room, player.id) });
    }

    if (trait.authorId === player.id) {
      return jsonNoStore({ error: "You cannot vote on your own red flag!" }, 403);
    }

    const suspectedPlayerId = typeof body?.suspectedPlayerId === "string" ? body.suspectedPlayerId : "";
    const suspectExists = room.players.some((p) => p.id === suspectedPlayerId);
    if (!suspectExists) {
      return jsonNoStore({ error: "Selected player is not in this room." }, 400);
    }

    trait.guesses[player.id] = suspectedPlayerId;
    if (!trait.guessTimesMs) {
      trait.guessTimesMs = {};
    }
    trait.guessTimesMs[player.id] = Math.max(0, now - room.phaseStartedAt);

    const eligibleCount = getEligibleVoterCount(room, trait);
    if (Object.keys(trait.guesses).length >= eligibleCount) {
      scoreCurrentTrait(room);
      room.phase = "REVEAL";
      room.phaseStartedAt = now;
    }

    room.version += 1;
    room.updatedAt = now;
    await saveRoom(room);

    return jsonNoStore({ room: toPublicRoomView(room, player.id) });
  } catch (err) {
    return handleApiError(err);
  }
}
