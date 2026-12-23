import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { handleApiError, jsonNoStore, loadAuthenticatedRoom } from "@/lib/api-helpers";
import {
  shuffleTraits,
  toPublicRoomView,
  validateTraitText,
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
    if (room.phase !== "SUBMIT") {
      return jsonNoStore({ error: "Not in submission phase." }, 409);
    }

    const body = await req.json().catch(() => null);
    const now = Date.now();

    if (body?.forceAdvance === true) {
      if (!player.isHost) {
        return jsonNoStore({ error: "Only the host can force advance." }, 403);
      }
      if (room.traits.length === 0) {
        return jsonNoStore({ error: "Wait for at least 1 red flag first." }, 400);
      }
      room.traits = shuffleTraits(room.traits);
      room.phase = "GUESS";
      room.currentTraitIndex = 0;
      room.phaseStartedAt = now;
      room.version += 1;
      room.updatedAt = now;
      await saveRoom(room);
      return jsonNoStore({ room: toPublicRoomView(room, player.id) });
    }

    const myCount = room.traits.filter((t) => t.authorId === player.id).length;
    if (myCount >= room.settings.traitsPerPlayer) {
      return jsonNoStore({ error: "You already submitted all your red flags!" }, 409);
    }

    const text = validateTraitText(body?.text);
    if (!text) {
      return jsonNoStore({ error: "Trait must be between 3 and 180 characters." }, 400);
    }

    room.traits.push({
      id: crypto.randomBytes(8).toString("hex"),
      authorId: player.id,
      text,
      guesses: {},
      guessTimesMs: {},
      turnPoints: {},
      reactions: {},
    });

    const totalExpected = room.players.length * room.settings.traitsPerPlayer;
    if (room.traits.length >= totalExpected) {
      room.traits = shuffleTraits(room.traits);
      room.phase = "GUESS";
      room.currentTraitIndex = 0;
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
