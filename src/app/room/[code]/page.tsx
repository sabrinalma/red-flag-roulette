"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Flame, Home } from "lucide-react";
import { AvatarPicker } from "@/components/AvatarPicker";
import { GuessView } from "@/components/room/GuessView";
import { LobbyView } from "@/components/room/LobbyView";
import { ResultsView } from "@/components/room/ResultsView";
import { RevealView } from "@/components/room/RevealView";
import { SubmitView } from "@/components/room/SubmitView";
import { ALLOWED_AVATARS, type PublicRoomView } from "@/lib/types";

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const code = String(params.code || "").toUpperCase();

  const [room, setRoom] = useState<PublicRoomView | null>(null);
  const [needsJoin, setNeedsJoin] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inline join state for invite links
  const [joinName, setJoinName] = useState("");
  const [joinAvatar, setJoinAvatar] = useState<string>(ALLOWED_AVATARS[0]);
  const [takenAvatars, setTakenAvatars] = useState<string[]>([]);
  const [joining, setJoining] = useState(false);

  const fetchRoom = useCallback(async () => {
    if (!code) return;
    try {
      const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
      if (res.status === 401) {
        const data = await res.json().catch(() => ({}));
        if (Array.isArray(data.takenAvatars)) {
          setTakenAvatars(data.takenAvatars);
          setJoinAvatar((prev) => {
            if (!data.takenAvatars.includes(prev)) return prev;
            return (
              ALLOWED_AVATARS.find((a) => !data.takenAvatars.includes(a)) ??
              prev
            );
          });
        }
        setNeedsJoin(true);
        setRoom(null);
        return;
      }
      if (res.status === 404) {
        setNotFound(true);
        setRoom(null);
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Unable to load room.");
        return;
      }
      const data = await res.json();
      setRoom(data.room);
      setNeedsJoin(false);
      setNotFound(false);
      setError(null);
    } catch {
      // Transient network errors shouldn't wipe the active view
    }
  }, [code]);

  useEffect(() => {
    fetchRoom();
    const interval = setInterval(fetchRoom, 1500);
    return () => clearInterval(interval);
  }, [fetchRoom]);

  async function handleInlineJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = joinName.trim();
    if (!trimmed) {
      setError("Enter a nickname to join.");
      return;
    }

    setJoining(true);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, avatar: joinAvatar }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (Array.isArray(data.takenAvatars)) {
          setTakenAvatars(data.takenAvatars);
          const nextFree = ALLOWED_AVATARS.find(
            (a) => !data.takenAvatars.includes(a)
          );
          if (nextFree) setJoinAvatar(nextFree);
        }
        setError(data.error || "Could not join room.");
        return;
      }
      setRoom(data.room);
      setNeedsJoin(false);
    } catch {
      setError("Network error while joining.");
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-rose-200/80 transition hover:bg-white/10 hover:text-white"
        >
          <Home className="h-3.5 w-3.5 text-flame" />
          Home
        </Link>
        <div className="flex items-center gap-1.5 text-sm font-black tracking-tight">
          <Flame className="h-4 w-4 text-flame" />
          <span className="flame-text">RED FLAG ROULETTE</span>
        </div>
        <span className="rounded-lg border border-crimson/35 bg-crimson/15 px-2.5 py-1 text-xs font-black tracking-widest text-amber">
          {code}
        </span>
      </header>

      {notFound ? (
        <div className="flame-card my-auto rounded-3xl p-6 text-center">
          <h2 className="text-xl font-black text-white">Room Not Found</h2>
          <p className="mt-2 text-sm text-rose-200/75">
            Room <span className="font-bold text-amber">{code}</span> doesn&apos;t
            exist or has expired.
          </p>
          <Link
            href="/"
            className="flame-gradient mt-5 inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold uppercase text-white"
          >
            Back to Home
          </Link>
        </div>
      ) : needsJoin ? (
        <div className="flame-card my-auto rounded-3xl p-6">
          <h2 className="text-center text-2xl font-black text-white">
            Join Room <span className="text-amber">{code}</span>
          </h2>
          <p className="mt-1 text-center text-xs text-rose-200/70">
            Pick a nickname and vibe to enter the game.
          </p>

          <form onSubmit={handleInlineJoin} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="inline-nickname"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-rose-200/70"
              >
                Your Nickname
              </label>
              <input
                id="inline-nickname"
                type="text"
                maxLength={20}
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
                placeholder="Enter your name..."
                className="w-full rounded-2xl border border-white/15 bg-black/50 px-4 py-3 text-base font-medium text-white placeholder:text-rose-200/30 focus:border-flame focus:outline-none focus:ring-2 focus:ring-flame/40"
              />
            </div>

            <AvatarPicker
              value={joinAvatar}
              onChange={setJoinAvatar}
              disabledAvatars={takenAvatars}
            />

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-crimson/50 bg-crimson/20 px-3 py-2 text-xs font-medium text-rose-100"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={joining}
              className="flame-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold uppercase tracking-wide text-white shadow-lg shadow-crimson/40 transition active:scale-[0.98] disabled:opacity-50"
            >
              <Flame className="h-5 w-5" />
              {joining ? "Joining..." : "Enter the Flames"}
            </button>
          </form>
        </div>
      ) : !room ? (
        <div className="my-auto text-center text-sm text-rose-200/70">
          {error ? (
            <span className="text-crimson">{error}</span>
          ) : (
            "Connecting to room..."
          )}
        </div>
      ) : (
        <div className="flex-1">
          {room.phase === "LOBBY" && (
            <LobbyView room={room} onRoomUpdate={setRoom} />
          )}
          {room.phase === "SUBMIT" && (
            <SubmitView room={room} onRoomUpdate={setRoom} />
          )}
          {room.phase === "GUESS" && (
            <GuessView room={room} onRoomUpdate={setRoom} />
          )}
          {room.phase === "REVEAL" && (
            <RevealView room={room} onRoomUpdate={setRoom} />
          )}
          {room.phase === "RESULTS" && (
            <ResultsView room={room} onRoomUpdate={setRoom} />
          )}
        </div>
      )}
    </div>
  );
}
