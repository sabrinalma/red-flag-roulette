"use client";

import { useState } from "react";
import { CheckCircle2, Flame, Lock, Sparkles } from "lucide-react";
import type { PublicRoomView } from "@/lib/types";

const SPICY_PROMPTS = [
  "I ghost for 3 days then reply 'sorry crazy week'",
  "I stalk their Venmo transactions before a second date",
  "I start an argument just to see if they care",
  "I still compare everyone to my toxic ex",
];

interface SubmitViewProps {
  room: PublicRoomView;
  onRoomUpdate: (room: PublicRoomView) => void;
}

export function SubmitView({ room, onRoomUpdate }: SubmitViewProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needed = room.settings.traitsPerPlayer;
  const submitted = room.me.submittedCount;
  const isDone = submitted >= needed;

  const totalSubmitted = room.players.reduce((acc, p) => acc + p.submittedCount, 0);
  const totalExpected = room.players.length * needed;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned = text.trim();
    if (cleaned.length < 3) {
      setError("Write at least 3 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit red flag.");
        return;
      }
      setText("");
      onRoomUpdate(data.room);
    } catch {
      setError("Network error while submitting.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForceAdvance() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceAdvance: true }),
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

  return (
    <div className="animate-card-pop space-y-5">
      <div className="flame-card rounded-3xl p-5">
        <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber">
          <span className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            100% Anonymous
          </span>
          <span>
            {submitted} / {needed} submitted
          </span>
        </div>

        {!isDone ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-xl font-black text-white">
              Confess your most toxic dating trait
              {needed === 2 ? ` (#${submitted + 1})` : ""}
            </h2>

            <textarea
              rows={3}
              maxLength={180}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Be honest... nobody knows it's you."
              className="w-full resize-none rounded-2xl border border-crimson/35 bg-black/50 p-4 text-base text-white placeholder:text-rose-200/30 focus:border-flame focus:outline-none focus:ring-2 focus:ring-flame/40"
            />

            <div className="flex items-center justify-between text-xs text-rose-200/50">
              <span>Keep it spicy</span>
              <span>{text.length} / 180</span>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-rose-200/70">
                <Sparkles className="h-3.5 w-3.5 text-amber" />
                Need inspiration? Tap one:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SPICY_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setText(prompt)}
                    className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-left text-xs text-rose-100/80 transition hover:border-flame/40 hover:bg-flame/15"
                  >
                    {prompt}
                  </button>
                ))}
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
              type="submit"
              disabled={loading}
              className="flame-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold uppercase tracking-wide text-white shadow-lg shadow-crimson/40 transition active:scale-[0.98] disabled:opacity-50"
            >
              <Flame className="h-5 w-5" />
              {loading ? "Locking in..." : "Lock In Red Flag"}
            </button>
          </form>
        ) : (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-amber" />
            <h2 className="text-xl font-black text-white">You&apos;re Locked In!</h2>
            <p className="mt-1 text-sm text-rose-200/75">
              Waiting for everyone else to confess their sins...
            </p>
          </div>
        )}
      </div>

      <div className="flame-card rounded-3xl p-4">
        <div className="mb-2.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-200/75">
          <span>Confession Progress</span>
          <span className="text-amber">
            {totalSubmitted} / {totalExpected} flags
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {room.players.map((p) => {
            const ready = p.submittedCount >= needed;
            return (
              <span
                key={p.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  ready
                    ? "border-amber/50 bg-amber/15 text-amber"
                    : "border-white/10 bg-white/5 text-rose-200/50"
                }`}
              >
                <span>{p.avatar}</span>
                <span>{p.name}</span>
                {ready && <CheckCircle2 className="h-3.5 w-3.5" />}
              </span>
            );
          })}
        </div>

        {room.me.isHost && totalSubmitted > 0 && totalSubmitted < totalExpected && (
          <button
            type="button"
            disabled={loading}
            onClick={handleForceAdvance}
            className="mt-4 w-full rounded-xl border border-crimson/40 bg-crimson/15 py-2 text-xs font-bold uppercase tracking-wider text-rose-100 hover:bg-crimson/25"
          >
            Host: Start Roulette Now ({totalSubmitted} flags)
          </button>
        )}
      </div>
    </div>
  );
}
