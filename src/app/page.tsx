"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flame, Flag, Sparkles, Users } from "lucide-react";
import { AvatarPicker } from "@/components/AvatarPicker";
import { ALLOWED_AVATARS } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string>(ALLOWED_AVATARS[0]);
  const [takenAvatars, setTakenAvatars] = useState<string[]>([]);
  const [roomCode, setRoomCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Drop a nickname first!");
      return;
    }

    setLoading(true);
    try {
      if (mode === "create") {
        const res = await fetch("/api/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmedName, avatar }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Could not create room.");
          return;
        }
        router.push(`/room/${data.code}`);
      } else {
        const cleanedCode = roomCode.trim().toUpperCase();
        if (!/^[A-Z0-9]{4}$/.test(cleanedCode)) {
          setError("Enter a valid 4-character room code.");
          return;
        }
        const res = await fetch(`/api/rooms/${cleanedCode}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmedName, avatar }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (Array.isArray(data.takenAvatars)) {
            setTakenAvatars(data.takenAvatars);
            const nextFree = ALLOWED_AVATARS.find(
              (a) => !data.takenAvatars.includes(a)
            );
            if (nextFree) setAvatar(nextFree);
          }
          setError(data.error || "Could not join room.");
          return;
        }
        router.push(`/room/${cleanedCode}`);
      }
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-6 py-4">
      <header className="text-center">
        <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-crimson/40 bg-crimson/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-amber">
          <Flame className="h-3.5 w-3.5 text-flame" />
          Spicy Party Game
        </div>
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
          <span className="flame-text">RED FLAG</span>
          <br />
          <span className="text-white drop-shadow-[0_2px_18px_rgba(255,30,56,0.45)]">
            ROULETTE
          </span>
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-rose-100/75">
          Everyone anonymously confesses their most toxic dating trait—nobody
          knows it&apos;s you (until the reveal).
        </p>
      </header>

      <section className="flame-card animate-flame-pulse rounded-3xl p-5 sm:p-6">
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-black/40 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("create");
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
              mode === "create"
                ? "flame-gradient text-white shadow-md shadow-crimson/30"
                : "text-rose-200/70 hover:text-white"
            }`}
          >
            Host a Room
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("join");
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
              mode === "join"
                ? "flame-gradient text-white shadow-md shadow-crimson/30"
                : "text-rose-200/70 hover:text-white"
            }`}
          >
            Join Room
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "join" && (
            <div>
              <label
                htmlFor="room-code"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-rose-200/70"
              >
                Room Code
              </label>
              <input
                id="room-code"
                type="text"
                maxLength={4}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="e.g. BURN"
                className="w-full rounded-2xl border border-crimson/30 bg-black/50 px-4 py-3 text-center text-2xl font-black tracking-[0.35em] text-amber placeholder:text-rose-200/25 focus:border-flame focus:outline-none focus:ring-2 focus:ring-flame/40"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="nickname"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-rose-200/70"
            >
              Your Nickname
            </label>
            <input
              id="nickname"
              type="text"
              maxLength={20}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name..."
              className="w-full rounded-2xl border border-white/15 bg-black/50 px-4 py-3 text-base font-medium text-white placeholder:text-rose-200/30 focus:border-flame focus:outline-none focus:ring-2 focus:ring-flame/40"
            />
          </div>

          <AvatarPicker
            value={avatar}
            onChange={setAvatar}
            disabledAvatars={mode === "join" ? takenAvatars : []}
          />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-crimson/50 bg-crimson/20 px-3.5 py-2.5 text-sm font-medium text-rose-100"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flame-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold uppercase tracking-wide text-white shadow-lg shadow-crimson/40 transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            <Flame className="h-5 w-5" />
            {loading
              ? "Lighting up..."
              : mode === "create"
                ? "Create Spicy Room"
                : "Enter the Flames"}
          </button>
        </form>
      </section>

      <footer className="grid grid-cols-3 gap-2 text-center text-xs text-rose-200/65">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <Users className="mx-auto mb-1 h-4 w-4 text-amber" />
          Join on phones
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <Flag className="mx-auto mb-1 h-4 w-4 text-crimson" />
          Confess a flag
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <Sparkles className="mx-auto mb-1 h-4 w-4 text-flame" />
          Expose friends
        </div>
      </footer>
    </div>
  );
}
