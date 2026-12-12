"use client";

import { ALLOWED_AVATARS } from "@/lib/types";

interface AvatarPickerProps {
  value: string;
  onChange: (avatar: string) => void;
}

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-rose-200/70">
        Pick your vibe
      </label>
      <div className="grid grid-cols-6 gap-2">
        {ALLOWED_AVATARS.map((emoji) => {
          const selected = value === emoji;
          return (
            <button
              key={emoji}
              type="button"
              onClick={() => onChange(emoji)}
              className={`flex h-11 items-center justify-center rounded-xl text-xl transition-all ${
                selected
                  ? "flame-gradient scale-105 shadow-lg shadow-crimson/40 ring-2 ring-amber/80"
                  : "bg-white/5 hover:bg-white/10 border border-white/10"
              }`}
              aria-label={`Select avatar ${emoji}`}
              aria-pressed={selected}
            >
              {emoji}
            </button>
          );
        })}
      </div>
    </div>
  );
}
