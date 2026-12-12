import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { PlayerRecord, RoomState } from "./types";

const isProd = process.env.NODE_ENV === "production";
export const SESSION_COOKIE_NAME = isProd ? "__Host-rfr_session" : "rfr_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 6; // 6 hours, matches room TTL

export interface SessionPayload {
  roomCode: string;
  playerId: string;
  token: string;
}

export function generatePlayerCredentials(): {
  playerId: string;
  token: string;
  tokenHash: string;
} {
  const playerId = crypto.randomBytes(12).toString("hex");
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  return { playerId, token, tokenHash };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

function verifyTokenHash(token: string, expectedHash: string): boolean {
  const actualBuf = Buffer.from(hashToken(token), "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function setSessionCookie(res: NextResponse, payload: SessionPayload): void {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  res.cookies.set(SESSION_COOKIE_NAME, encoded, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function readSessionCookie(): Promise<SessionPayload | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Partial<SessionPayload>;
    if (
      typeof parsed.roomCode === "string" &&
      typeof parsed.playerId === "string" &&
      typeof parsed.token === "string"
    ) {
      return {
        roomCode: parsed.roomCode,
        playerId: parsed.playerId,
        token: parsed.token,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function authenticateRoomPlayer(room: RoomState): Promise<PlayerRecord | null> {
  const session = await readSessionCookie();
  if (!session || session.roomCode !== room.code) {
    return null;
  }

  const player = room.players.find((p) => p.id === session.playerId);
  if (!player) return null;

  if (!verifyTokenHash(session.token, player.tokenHash)) {
    return null;
  }

  return player;
}
