import { Redis } from "@upstash/redis";
import type { RoomState } from "./types";

const ROOM_TTL_SECONDS = 60 * 60 * 6; // 6 hours
const KEY_PREFIX = "rfr:room:";

export class StoreConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StoreConfigurationError";
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __rfrMemoryRooms: Map<string, { value: RoomState; expiresAt: number }> | undefined;
}

function getMemoryMap(): Map<string, { value: RoomState; expiresAt: number }> {
  if (!globalThis.__rfrMemoryRooms) {
    globalThis.__rfrMemoryRooms = new Map();
  }
  return globalThis.__rfrMemoryRooms;
}

let cachedRedis: Redis | null | undefined;

function getRedisClient(): Redis | null {
  if (cachedRedis !== undefined) return cachedRedis;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (url && token) {
    cachedRedis = new Redis({ url, token });
    return cachedRedis;
  }

  if (process.env.NODE_ENV === "production") {
    throw new StoreConfigurationError(
      "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be configured in production."
    );
  }

  cachedRedis = null;
  return null;
}

export async function getRoom(code: string): Promise<RoomState | null> {
  const key = `${KEY_PREFIX}${code}`;
  const redis = getRedisClient();

  if (redis) {
    const data = await redis.get<RoomState>(key);
    return data ?? null;
  }

  const map = getMemoryMap();
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return null;
  }
  return structuredClone(entry.value);
}

export async function saveRoom(room: RoomState): Promise<void> {
  const key = `${KEY_PREFIX}${room.code}`;
  const redis = getRedisClient();

  if (redis) {
    await redis.set(key, room, { ex: ROOM_TTL_SECONDS });
    return;
  }

  const map = getMemoryMap();
  map.set(key, {
    value: structuredClone(room),
    expiresAt: Date.now() + ROOM_TTL_SECONDS * 1000,
  });
}
