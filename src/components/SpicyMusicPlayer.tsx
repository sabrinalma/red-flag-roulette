"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const BPM = 114;
const STEP_SECONDS = 60 / BPM / 4; // 16th note

// E Phrygian dominant bass frequencies (Hz) for a spicy Latin-club groove
const BASS_PATTERN = [
  82.41, 0, 82.41, 87.31,
  0, 82.41, 103.83, 0,
  87.31, 0, 87.31, 103.83,
  110.0, 0, 98.0, 87.31,
];

// Chord stabs (Em -> Fmaj7 -> G#dim -> Em)
const CHORD_STEPS: Record<number, number[]> = {
  0: [329.63, 392.0, 493.88],
  6: [349.23, 440.0, 523.25],
  12: [311.13, 415.3, 493.88],
};

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 0.15);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function SpicyMusicPlayer() {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const nextNoteTimeRef = useRef(0);
  const noiseBufferRef = useRef<AudioBuffer | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (ctxRef.current) {
        void ctxRef.current.close();
      }
    };
  }, []);

  function scheduleStep(ctx: AudioContext, step: number, time: number) {
    // 1. Kick drum (dembow / club pulse)
    if (step === 0 || step === 6 || step === 8 || step === 12) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
      gain.gain.setValueAtTime(0.32, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.15);
    }

    // 2. Crisp snare / clap on 4 and 12, plus light shaker on off-beats
    if (noiseBufferRef.current) {
      const isClap = step === 4 || step === 12;
      const isHat = step % 2 === 1;
      if (isClap || isHat) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBufferRef.current;
        const filter = ctx.createBiquadFilter();
        filter.type = isClap ? "bandpass" : "highpass";
        filter.frequency.setValueAtTime(isClap ? 1800 : 6500, time);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(isClap ? 0.12 : 0.035, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + (isClap ? 0.11 : 0.04));
        src.connect(filter).connect(gain).connect(ctx.destination);
        src.start(time);
        src.stop(time + 0.12);
      }
    }

    // 3. Spicy Phrygian bassline
    const bassFreq = BASS_PATTERN[step % BASS_PATTERN.length];
    if (bassFreq > 0) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(bassFreq, time);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(620, time);
      filter.frequency.exponentialRampToValueAtTime(190, time + 0.16);
      gain.gain.setValueAtTime(0.14, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.19);
    }

    // 4. Warm sultry chord stabs
    const chord = CHORD_STEPS[step];
    if (chord) {
      for (const freq of chord) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, time);
        gain.gain.setValueAtTime(0.045, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
        osc.connect(gain).connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.36);
      }
    }
  }

  async function toggleMusic() {
    if (playing) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (ctxRef.current && ctxRef.current.state === "running") {
        await ctxRef.current.suspend();
      }
      setPlaying(false);
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
      noiseBufferRef.current = createNoiseBuffer(ctxRef.current);
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    stepRef.current = 0;
    nextNoteTimeRef.current = ctx.currentTime + 0.05;

    timerRef.current = window.setInterval(() => {
      while (nextNoteTimeRef.current < ctx.currentTime + 0.15) {
        scheduleStep(ctx, stepRef.current, nextNoteTimeRef.current);
        nextNoteTimeRef.current += STEP_SECONDS;
        stepRef.current = (stepRef.current + 1) % 16;
      }
    }, 35);

    setPlaying(true);
  }

  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-pressed={playing}
      aria-label={playing ? "Mute spicy music" : "Play spicy music"}
      className={`fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold shadow-lg transition-all active:scale-95 ${
        playing
          ? "flame-gradient border-amber/70 text-white shadow-crimson/40 animate-pulse"
          : "border-crimson/35 bg-charcoal/90 text-rose-100/85 backdrop-blur-md hover:border-flame hover:text-white"
      }`}
    >
      {playing ? (
        <>
          <Volume2 className="h-4 w-4" />
          <span>Spicy Beats: ON</span>
        </>
      ) : (
        <>
          <VolumeX className="h-4 w-4 text-flame" />
          <span>Spicy Beats</span>
        </>
      )}
    </button>
  );
}
