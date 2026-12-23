import { NextResponse } from "next/server";
import { normalizeRoomCode } from "./game-logic";
import { authenticateRoomPlayer } from "./session";
import { getRoom, StoreConfigurationError } from "./store";
import type { PlayerRecord, RoomState } from "./types";

export function jsonNoStore(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof StoreConfigurationError) {
    return jsonNoStore({ error: "Server storage is not configured." }, 503);
  }
  console.error("API error:", err instanceof Error ? err.message : "Unknown error");
  return jsonNoStore({ error: "Internal server error." }, 500);
}

export async function loadAuthenticatedRoom(
  rawCode: string
): Promise<
  | { ok: true; room: RoomState; player: PlayerRecord }
  | { ok: false; response: NextResponse }
> {
  const code = normalizeRoomCode(rawCode);
  if (!code) {
    return { ok: false, response: jsonNoStore({ error: "Invalid room code." }, 400) };
  }

  const room = await getRoom(code);
  if (!room) {
    return { ok: false, response: jsonNoStore({ error: "Room not found." }, 404) };
  }

  const player = await authenticateRoomPlayer(room);
  if (!player) {
    return {
      ok: false,
      response: jsonNoStore(
        {
          error: "Unauthorized.",
          takenAvatars: room.players.map((p) => p.avatar),
        },
        401
      ),
    };
  }

  return { ok: true, room, player };
}
