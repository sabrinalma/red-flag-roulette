import { NextRequest } from "next/server";
import { handleApiError, jsonNoStore, loadAuthenticatedRoom } from "@/lib/api-helpers";
import { toPublicRoomView } from "@/lib/game-logic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const auth = await loadAuthenticatedRoom(code);
    if (!auth.ok) return auth.response;

    return jsonNoStore({
      room: toPublicRoomView(auth.room, auth.player.id),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
