import { NextRequest } from "next/server";
import { handleApiError, jsonNoStore, loadAuthenticatedRoom } from "@/lib/api-helpers";
import { toPublicRoomView, validateSettings } from "@/lib/game-logic";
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
    if (!player.isHost) {
      return jsonNoStore({ error: "Only the host can start the game." }, 403);
    }
    if (room.phase !== "LOBBY") {
      return jsonNoStore({ error: "Game is already in progress." }, 409);
    }
    if (room.players.length < 2) {
      return jsonNoStore({ error: "Need at least 2 players to start." }, 400);
    }

    const body = await req.json().catch(() => null);
    if (body?.settings) {
      room.settings = validateSettings(body.settings);
    }

    const now = Date.now();
    room.phase = "SUBMIT";
    room.traits = [];
    room.currentTraitIndex = 0;
    room.phaseStartedAt = now;
    room.version += 1;
    room.updatedAt = now;

    await saveRoom(room);

    return jsonNoStore({ room: toPublicRoomView(room, player.id) });
  } catch (err) {
    return handleApiError(err);
  }
}
