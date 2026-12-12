import { NextRequest } from "next/server";
import { handleApiError, jsonNoStore, loadAuthenticatedRoom } from "@/lib/api-helpers";
import { toPublicRoomView, validateReaction } from "@/lib/game-logic";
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
    if (room.phase !== "REVEAL") {
      return jsonNoStore({ error: "Reactions are only allowed during reveal." }, 409);
    }

    const trait = room.traits[room.currentTraitIndex];
    if (!trait) {
      return jsonNoStore({ error: "No active trait." }, 400);
    }

    const body = await req.json().catch(() => null);
    const emoji = validateReaction(body?.emoji);
    if (!emoji) {
      return jsonNoStore({ error: "Invalid reaction." }, 400);
    }

    const hadReaction = Object.prototype.hasOwnProperty.call(trait.reactions, player.id);
    trait.reactions[player.id] = emoji;

    if (!hadReaction) {
      const author = room.players.find((p) => p.id === trait.authorId);
      if (author) {
        author.reactionsReceived += 1;
      }
    }

    room.version += 1;
    room.updatedAt = Date.now();
    await saveRoom(room);

    return jsonNoStore({ room: toPublicRoomView(room, player.id) });
  } catch (err) {
    return handleApiError(err);
  }
}
