import { NextRequest } from "next/server";
import { handleApiError, jsonNoStore } from "@/lib/api-helpers";
import {
  generateRoomCode,
  toPublicRoomView,
  validateAvatar,
  validateNickname,
  validateSettings,
} from "@/lib/game-logic";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generatePlayerCredentials, setSessionCookie } from "@/lib/session";
import { getRoom, saveRoom } from "@/lib/store";
import type { RoomState } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`create:${ip}`, 12, 60_000);
    if (!limit.allowed) {
      return jsonNoStore(
        { error: `Too many requests. Try again in ${limit.retryAfterSec}s.` },
        429
      );
    }

    const body = await req.json().catch(() => null);
    const name = validateNickname(body?.name);
    if (!name) {
      return jsonNoStore({ error: "Nickname must be 1 to 20 characters." }, 400);
    }

    const avatar = validateAvatar(body?.avatar);
    const settings = validateSettings(body?.settings);

    let code = generateRoomCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const existing = await getRoom(code);
      if (!existing) break;
      code = generateRoomCode();
    }

    const { playerId, token, tokenHash } = generatePlayerCredentials();
    const now = Date.now();

    const room: RoomState = {
      code,
      phase: "LOBBY",
      version: 1,
      createdAt: now,
      updatedAt: now,
      settings,
      players: [
        {
          id: playerId,
          name,
          avatar,
          tokenHash,
          isHost: true,
          score: 0,
          correctGuesses: 0,
          stealthBonuses: 0,
          reactionsReceived: 0,
          joinedAt: now,
        },
      ],
      traits: [],
      currentTraitIndex: 0,
      phaseStartedAt: now,
    };

    await saveRoom(room);

    const res = jsonNoStore({
      code: room.code,
      room: toPublicRoomView(room, playerId),
    });
    setSessionCookie(res, { roomCode: room.code, playerId, token });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
