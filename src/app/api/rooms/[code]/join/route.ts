import { NextRequest } from "next/server";
import { handleApiError, jsonNoStore } from "@/lib/api-helpers";
import {
  canJoinRoom,
  normalizeRoomCode,
  toPublicRoomView,
  validateAvatar,
  validateNickname,
} from "@/lib/game-logic";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  authenticateRoomPlayer,
  generatePlayerCredentials,
  setSessionCookie,
} from "@/lib/session";
import { getRoom, saveRoom } from "@/lib/store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`join:${ip}`, 30, 60_000);
    if (!limit.allowed) {
      return jsonNoStore(
        { error: `Too many join attempts. Try again in ${limit.retryAfterSec}s.` },
        429
      );
    }

    const { code: rawCode } = await context.params;
    const code = normalizeRoomCode(rawCode);
    if (!code) {
      return jsonNoStore({ error: "Invalid room code." }, 400);
    }

    const room = await getRoom(code);
    if (!room) {
      return jsonNoStore({ error: "Room not found. Check the code!" }, 404);
    }

    // If already authenticated in this room, return existing session cleanly
    const existingPlayer = await authenticateRoomPlayer(room);
    if (existingPlayer) {
      return jsonNoStore({ room: toPublicRoomView(room, existingPlayer.id) });
    }

    const joinCheck = canJoinRoom(room);
    if (!joinCheck.ok) {
      return jsonNoStore({ error: joinCheck.error }, 409);
    }

    const body = await req.json().catch(() => null);
    const name = validateNickname(body?.name);
    if (!name) {
      return jsonNoStore({ error: "Nickname must be 1 to 20 characters." }, 400);
    }

    const nameTaken = room.players.some(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    if (nameTaken) {
      return jsonNoStore({ error: "That nickname is already taken in this room." }, 409);
    }

    const avatar = validateAvatar(body?.avatar);
    const avatarTaken = room.players.some((p) => p.avatar === avatar);
    if (avatarTaken) {
      return jsonNoStore(
        {
          error: "That icon is already taken in this room. Pick another vibe!",
          takenAvatars: room.players.map((p) => p.avatar),
        },
        409
      );
    }

    const { playerId, token, tokenHash } = generatePlayerCredentials();
    const now = Date.now();

    room.players.push({
      id: playerId,
      name,
      avatar,
      tokenHash,
      isHost: false,
      score: 0,
      correctGuesses: 0,
      stealthBonuses: 0,
      reactionsReceived: 0,
      joinedAt: now,
    });
    room.version += 1;
    room.updatedAt = now;

    await saveRoom(room);

    const res = jsonNoStore({ room: toPublicRoomView(room, playerId) });
    setSessionCookie(res, { roomCode: room.code, playerId, token });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
