"use client";

import { useState } from "react";
import { Award, Flame, RotateCcw, Trophy } from "lucide-react";
import type { PublicRoomView } from "@/lib/types";

interface ResultsViewProps {
  room: PublicRoomView;
  onRoomUpdate: (room: PublicRoomView) => void;
}

export function ResultsView({ room, onRoomUpdate }: ResultsViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);
  const winner = sortedPlayers[0];

  async function handlePlayAgain() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/next`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reset room.");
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
      <div className="flame-card animate-flame-pulse rounded-3xl p-6 text-center">
        <Trophy className="mx-auto mb-2 h-11 w-11 text-amber" />
        <p className="text-xs font-bold uppercase tracking-widest text-amber">
          Game Over — Top Detective
        </p>
        {winner && (
          <div className="mt-2">
            <div className="text-4xl">{winner.avatar}</div>
            <h2 className="flame-text mt-1 text-3xl font-black">
              {winner.name}
            </h2>
            <p className="text-sm font-bold text-rose-100/80">
              {winner.score} pts
            </p>
          </div>
        )}
      </div>

      {room.awards.length > 0 && (
        <div className="flame-card rounded-3xl p-5">
          <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber">
            <Award className="h-4 w-4" />
            Spicy Superlatives
          </h3>
          <div className="space-y-2.5">
            {room.awards.map((award) => (
              <div
                key={award.title}
                className="flex items-center justify-between rounded-2xl border border-flame/30 bg-flame/10 px-3.5 py-2.5"
              >
                <div>
                  <div className="text-sm font-black text-white">
                    {award.title}
                  </div>
                  <div className="text-xs text-rose-200/70">
                    {award.subtitle}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-amber">
                    {award.playerAvatar} {award.playerName}
                  </div>
                  <div className="text-[11px] text-rose-200/65">
                    {award.metric}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flame-card rounded-3xl p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-200/75">
          <Flame className="h-4 w-4 text-flame" />
          Leaderboard
        </h3>
        <ol className="space-y-2">
          {sortedPlayers.map((p, idx) => (
            <li
              key={p.id}
              className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 ${
                idx === 0
                  ? "border-amber/50 bg-amber/15"
                  : "border-white/10 bg-black/35"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="w-5 text-sm font-black text-rose-200/70">
                  #{idx + 1}
                </span>
                <span className="text-xl">{p.avatar}</span>
                <span className="text-sm font-bold text-white">{p.name}</span>
              </div>
              <span className="text-sm font-black text-amber">{p.score} pts</span>
            </li>
          ))}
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
          onClick={handlePlayAgain}
          className="flame-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold uppercase tracking-wide text-white shadow-lg shadow-crimson/40 transition active:scale-[0.98] disabled:opacity-50"
        >
          <RotateCcw className="h-5 w-5" />
          {loading ? "Resetting..." : "Play Again"}
        </button>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-black/35 py-3 text-center text-xs text-rose-200/70">
          Waiting for host to start another round...
        </div>
      )}
    </div>
  );
}
