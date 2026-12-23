"use client";

import { useState } from "react";
import { ArrowRight, Check, Flame, ShieldAlert, Trophy, X } from "lucide-react";
import {
  ALLOWED_REACTIONS,
  type PublicRoomView,
  type ReactionEmoji,
} from "@/lib/types";

interface RevealViewProps {
  room: PublicRoomView;
  onRoomUpdate: (room: PublicRoomView) => void;
}

export function RevealView({ room, onRoomUpdate }: RevealViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const revealed = room.revealedTrait;
  if (!revealed) return null;

  const author = room.players.find((p) => p.id === revealed.authorId);
  const isLast = room.currentTraitIndex + 1 >= room.totalTraits;

  async function handleReact(emoji: ReactionEmoji) {
    try {
      const res = await fetch(`/api/rooms/${room.code}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emoji }),
      });
      if (res.ok) {
        const data = await res.json();
        onRoomUpdate(data.room);
      }
    } catch {
      // Ignore transient reaction network errors
    }
  }

  async function handleNext() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/next`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not advance.");
        return;
      }
      onRoomUpdate(data.room);
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  const guessEntries = Object.entries(revealed.guesses);
  const standings = [...room.players].sort((a, b) => b.score - a.score);

  return (
    <div className="animate-card-pop space-y-5">
      <div className="flame-card animate-flame-pulse rounded-3xl border-amber/50 p-6 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-amber">
          Exposed! The culprit is...
        </p>
        <div className="mt-3 flex items-center justify-center gap-3">
          <span className="text-4xl">{author?.avatar ?? "🔥"}</span>
          <span className="flame-text text-3xl font-black">
            {author?.name ?? "Unknown"}
          </span>
        </div>

        <p className="mt-4 rounded-2xl border border-white/10 bg-black/40 p-3.5 text-sm font-medium text-rose-100">
          &ldquo;{revealed.text}&rdquo;
        </p>

        {revealed.stealthBonusAwarded && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber/20 px-3 py-1 text-xs font-extrabold text-amber">
            <ShieldAlert className="h-3.5 w-3.5" />
            Stealth Bonus! Nobody guessed them (+150 pts)
          </div>
        )}

        <div className="mt-4 flex items-center justify-center gap-2">
          {ALLOWED_REACTIONS.map((emoji) => {
            const count = revealed.reactions[emoji] ?? 0;
            const active = revealed.myReaction === emoji;
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => handleReact(emoji)}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold transition active:scale-95 ${
                  active
                    ? "border-amber bg-amber/20 text-white"
                    : "border-white/15 bg-black/40 text-rose-100 hover:bg-white/10"
                }`}
              >
                <span>{emoji}</span>
                {count > 0 && <span className="text-xs">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flame-card rounded-3xl p-4">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-200/75">
          Who guessed what
        </h3>
        {guessEntries.length === 0 ? (
          <p className="text-center text-xs text-rose-200/55">
            No votes were cast on this one.
          </p>
        ) : (
          <ul className="space-y-2">
            {guessEntries.map(([voterId, suspectId]) => {
              const voter = room.players.find((p) => p.id === voterId);
              const suspect = room.players.find((p) => p.id === suspectId);
              const isCorrect = suspectId === revealed.authorId;
              const earned = revealed.turnPoints[voterId] ?? 0;
              return (
                <li
                  key={voterId}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                    isCorrect
                      ? "border-amber/40 bg-amber/10 text-amber"
                      : "border-white/10 bg-black/30 text-rose-200/75"
                  }`}
                >
                  <span className="font-semibold">
                    {voter?.avatar} {voter?.name}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span>guessed {suspect?.name}</span>
                    {isCorrect ? (
                      <>
                        {earned > 0 && (
                          <span className="rounded bg-amber/20 px-1.5 py-0.5 text-[10px] font-black">
                            +{earned}
                          </span>
                        )}
                        <Check className="h-4 w-4 text-amber" />
                      </>
                    ) : (
                      <X className="h-4 w-4 text-crimson" />
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flame-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber">
            <Trophy className="h-3.5 w-3.5" />
            Scoreboard
          </h3>
          <span className="text-[11px] text-rose-200/55">
            Faster correct guesses earn up to +50 bonus
          </span>
        </div>
        <ol className="space-y-1.5">
          {standings.map((p, idx) => {
            const delta = revealed.turnPoints[p.id] ?? 0;
            return (
              <li
                key={p.id}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                  p.id === room.me.id
                    ? "border-flame/50 bg-flame/15"
                    : "border-white/10 bg-black/30"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-4 font-black text-rose-200/60">
                    #{idx + 1}
                  </span>
                  <span className="text-base">{p.avatar}</span>
                  <span className="font-bold text-white">{p.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  {delta > 0 && (
                    <span className="rounded-full bg-amber/20 px-2 py-0.5 text-[10px] font-black text-amber">
                      +{delta}
                    </span>
                  )}
                  <span className="font-black text-white">{p.score} pts</span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-crimson/50 bg-crimson/20 px-3 py-2 text-xs font-medium text-rose-100"
        >
          {error}
        </div>
      )}

      {room.me.isHost ? (
        <button
          type="button"
          disabled={loading}
          onClick={handleNext}
          className="flame-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold uppercase tracking-wide text-white shadow-lg shadow-crimson/40 transition active:scale-[0.98] disabled:opacity-50"
        >
          {isLast ? (
            <>
              <Trophy className="h-5 w-5" />
              {loading ? "Loading..." : "Show Final Scoreboard"}
            </>
          ) : (
            <>
              <Flame className="h-5 w-5" />
              {loading ? "Spinning..." : "Next Red Flag"}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-black/35 py-3 text-center text-xs text-rose-200/70">
          Waiting for host to continue...
        </div>
      )}
    </div>
  );
}
