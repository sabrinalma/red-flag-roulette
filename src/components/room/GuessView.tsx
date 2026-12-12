"use client";

import { useEffect, useState } from "react";
import { Clock, EyeOff, Flag, Flame } from "lucide-react";
import type { PublicRoomView } from "@/lib/types";

interface GuessViewProps {
  room: PublicRoomView;
  onRoomUpdate: (room: PublicRoomView) => void;
}

export function GuessView({ room, onRoomUpdate }: GuessViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const trait = room.currentTrait;

  useEffect(() => {
    if (!room.settings.guessSeconds) {
      setSecondsLeft(null);
      return;
    }
    const updateTimer = () => {
      const elapsed = Math.floor((Date.now() - room.phaseStartedAt) / 1000);
      setSecondsLeft(Math.max(0, room.settings.guessSeconds - elapsed));
    };
    updateTimer();
    const id = setInterval(updateTimer, 500);
    return () => clearInterval(id);
  }, [room.phaseStartedAt, room.settings.guessSeconds]);

  if (!trait) return null;

  async function handleGuess(suspectedPlayerId: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suspectedPlayerId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit guess.");
        return;
      }
      onRoomUpdate(data.room);
    } catch {
      setError("Network error while voting.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForceReveal() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceReveal: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reveal.");
        return;
      }
      onRoomUpdate(data.room);
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  const suspects = room.players.filter((p) => p.id !== room.me.id);

  return (
    <div className="animate-roulette-spin space-y-5">
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-200/75">
        <span>
          Red Flag {room.currentTraitIndex + 1} of {room.totalTraits}
        </span>
        {secondsLeft !== null && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${
              secondsLeft <= 5
                ? "bg-crimson/30 text-crimson animate-pulse"
                : "bg-white/10 text-amber"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {secondsLeft}s
          </span>
        )}
      </div>

      <div className="flame-card animate-flame-pulse rounded-3xl border-crimson/50 p-6 text-center">
        <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full bg-crimson/20 px-3 py-1 text-xs font-bold uppercase tracking-widest text-crimson">
          <Flag className="h-3.5 w-3.5" />
          Anonymous Red Flag
        </div>
        <p className="text-xl font-extrabold leading-snug text-white sm:text-2xl">
          &ldquo;{trait.text}&rdquo;
        </p>
      </div>

      {trait.isMine ? (
        <div className="flame-card rounded-3xl p-6 text-center">
          <EyeOff className="mx-auto mb-2 h-10 w-10 text-amber" />
          <h3 className="text-lg font-black text-white">
            This is YOUR Red Flag!
          </h3>
          <p className="mt-1 text-sm text-rose-200/75">
            Keep a straight face while everyone blames each other. If nobody
            guesses you, you get a +150 Stealth Bonus!
          </p>
        </div>
      ) : (
        <div className="flame-card rounded-3xl p-5">
          <h3 className="mb-3 text-center text-sm font-bold uppercase tracking-wider text-rose-100">
            {trait.myGuess ? "Lock changed? Tap to switch:" : "Who submitted this?"}
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {suspects.map((p) => {
              const selected = trait.myGuess === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={loading}
                  onClick={() => handleGuess(p.id)}
                  className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition-all active:scale-[0.98] ${
                    selected
                      ? "flame-gradient border-amber text-white shadow-lg shadow-crimson/35"
                      : "border-white/15 bg-black/40 text-rose-100 hover:border-flame/50 hover:bg-flame/15"
                  }`}
                >
                  <span className="text-2xl">{p.avatar}</span>
                  <span className="truncate text-sm font-bold">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-crimson/50 bg-crimson/20 px-3 py-2 text-xs font-medium text-rose-100"
        >
          {error}
        </div>
      )}

      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-xs text-rose-200/75">
        <span className="flex items-center gap-1.5">
          <Flame className="h-4 w-4 text-flame" />
          Votes locked: {trait.voteCount} / {trait.eligibleVoterCount}
        </span>
        {room.me.isHost && (
          <button
            type="button"
            disabled={loading}
            onClick={handleForceReveal}
            className="rounded-lg bg-crimson/25 px-3 py-1 font-bold text-rose-100 hover:bg-crimson/40"
          >
            Reveal Now
          </button>
        )}
      </div>
    </div>
  );
}
