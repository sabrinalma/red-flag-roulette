import { NextRequest } from "next/server";
import { handleApiError, jsonNoStore, loadAuthenticatedRoom } from "@/lib/api-helpers";
import { toPublicRoomView } from "@/lib/game-logic";
import { saveRoom } from "@/lib/store";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const auth = await loadAuthenticatedRoom(code);
    if (!auth.ok) return auth.response;

    const { room, player } = auth;
    if (!player.isHost) {
      return jsonNoStore({ error: "Only the host can advance the game." }, 403);
    }

    const now = Date.now();

    if (room.phase === "REVEAL") {
      const nextIndex = room.currentTraitIndex + 1;
      if (nextIndex < room.traits.length) {
        room.currentTraitIndex = nextIndex;
        room.phase = "GUESS";
      } else {
        room.phase = "RESULTS";
      }
      room.phaseStartedAt = now;
      room.version += 1;
      room.updatedAt = now;
      await saveRoom(room);
      return jsonNoStore({ room: toPublicRoomView(room, player.id) });
    }

    if (room.phase === "RESULTS") {
      // Play Again: keep room & players, reset scores & traits
      for (const p of room.players) {
        p.score = 0;
        p.correctGuesses = 0;
        p.stealthBonuses = 0;
        p.reactionsReceived = 0;
      }
      room.traits = [];
      room.currentTraitIndex = 0;
      room.phase = "LOBBY";
      room.phaseStartedAt = now;
      room.version += 1;
      room.updatedAt = now;
      await saveRoom(room);
      return jsonNoStore({ room: toPublicRoomView(room, player.id) });
    }

    return jsonNoStore({ error: "Cannot advance from current phase." }, 409);
  } catch (err) {
    return handleApiError(err);
  }
}
