"use client";

import { useState } from "react";
import { Check, Copy, Crown, Flame, Settings2, Users } from "lucide-react";
import type { PublicRoomView, RoomSettings } from "@/lib/types";

interface LobbyViewProps {
  room: PublicRoomView;
  onRoomUpdate: (room: PublicRoomView) => void;
}

export function LobbyView({ room, onRoomUpdate }: LobbyViewProps) {
  const [copied, setCopied] = useState(false);
  const [traitsPerPlayer, setTraitsPerPlayer] = useState<1 | 2>(room.settings.traitsPerPlayer);
  const [guessSeconds, setGuessSeconds] = useState<0 | 20 | 30 | 45>(room.settings.guessSeconds);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copyInvite() {
    const url = `${window.location.origin}/room/${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy link automatically.");
    }
  }

  async function handleStart() {
    setError(null);
    setLoading(true);
    try {
      const settings: RoomSettings = { traitsPerPlayer, guessSeconds };
      const res = await fetch(`/api/rooms/${room.code}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to start game.");
        return;
      }
      onRoomUpdate(data.room);
    } catch {
      setError("Network error while starting game.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="animate-card-pop space-y-5">
      <div className="flame-card rounded-3xl p-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-200/70">
          Room Code
        </p>
        <div className="mt-1 text-5xl font-black tracking-[0.28em] text-amber drop-shadow-[0_0_20px_rgba(255,176,32,0.35)]">
          {room.code}
        </div>
        <button
          type="button"
          onClick={copyInvite}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-flame/40 bg-flame/15 px-4 py-2 text-xs font-bold uppercase tracking-wider text-rose-100 transition hover:bg-flame/25"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-amber" />
              Invite Link Copied!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-flame" />
              Copy Invite Link
            </>
          )}
        </button>
      </div>

      <div className="flame-card rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-rose-100">
            <Users className="h-4 w-4 text-flame" />
            Players ({room.players.length})
          </h2>
          <span className="text-xs text-rose-200/60">3+ recommended</span>
        </div>

        <ul className="grid grid-cols-2 gap-2.5">
          {room.players.map((p) => (
            <li
              key={p.id}
              className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 ${
                p.id === room.me.id
                  ? "border-flame/60 bg-flame/15"
                  : "border-white/10 bg-black/35"
              }`}
            >
              <span className="text-xl">{p.avatar}</span>
              <span className="truncate text-sm font-semibold text-white">
                {p.name}
              </span>
              {p.isHost && (
                <Crown className="ml-auto h-4 w-4 shrink-0 text-amber" aria-label="Host" />
              )}
            </li>
          ))}
        </ul>
      </div>

      {room.me.isHost ? (
        <div className="flame-card space-y-4 rounded-3xl p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-rose-100">
            <Settings2 className="h-4 w-4 text-amber" />
            Host Controls
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-rose-200/70">
                Flags per player
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-black/40 p-1">
                {([1, 2] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setTraitsPerPlayer(count)}
                    className={`rounded-lg py-1.5 text-xs font-bold transition ${
                      traitsPerPlayer === count
                        ? "flame-gradient text-white"
                        : "text-rose-200/70 hover:text-white"
                    }`}
                  >
                    {count} {count === 1 ? "Flag" : "Flags"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-rose-200/70">
                Guess Timer
              </label>
              <select
                value={guessSeconds}
                onChange={(e) =>
                  setGuessSeconds(Number(e.target.value) as 0 | 20 | 30 | 45)
                }
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs font-bold text-white focus:border-flame focus:outline-none"
              >
                <option value={20}>20 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={45}>45 seconds</option>
                <option value={0}>No limit</option>
              </select>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-crimson/50 bg-crimson/20 px-3 py-2 text-xs font-medium text-rose-100"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading || room.players.length < 2}
            onClick={handleStart}
            className="flame-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold uppercase tracking-wide text-white shadow-lg shadow-crimson/40 transition active:scale-[0.98] disabled:opacity-50"
          >
            <Flame className="h-5 w-5" />
            {loading
              ? "Igniting..."
              : room.players.length < 2
                ? "Waiting for 1+ more player"
                : "Ignite the Game"}
          </button>
        </div>
      ) : (
        <div className="flame-card rounded-3xl p-5 text-center text-sm text-rose-200/80">
          Waiting for the host to ignite the game...
        </div>
      )}
    </div>
  );
}
