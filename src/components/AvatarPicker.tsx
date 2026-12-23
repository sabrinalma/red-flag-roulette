"use client";

import { ALLOWED_AVATARS } from "@/lib/types";

interface AvatarPickerProps {
  value: string;
  onChange: (avatar: string) => void;
  disabledAvatars?: string[];
}

export function AvatarPicker({
  value,
  onChange,
  disabledAvatars = [],
}: AvatarPickerProps) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-rose-200/70">
        Pick your vibe
      </label>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {ALLOWED_AVATARS.map((emoji) => {
          const selected = value === emoji;
          const disabled = disabledAvatars.includes(emoji);
          return (
            <button
              key={emoji}
              type="button"
              disabled={disabled}
              onClick={() => onChange(emoji)}
              title={disabled ? "Already taken in this room" : undefined}
              className={`relative flex h-11 items-center justify-center rounded-xl text-xl transition-all ${
                disabled
                  ? "cursor-not-allowed border border-white/5 bg-black/30 opacity-30 grayscale"
                  : selected
                    ? "flame-gradient scale-105 shadow-lg shadow-crimson/40 ring-2 ring-amber/80"
                    : "border border-white/10 bg-white/5 hover:bg-white/10"
              }`}
              aria-label={
                disabled
                  ? `Avatar ${emoji} already taken`
                  : `Select avatar ${emoji}`
              }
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
