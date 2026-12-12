"use client";

const EMBERS = [
  { left: "6%", size: 4, delay: "0s", duration: "6.2s", color: "bg-crimson" },
  { left: "14%", size: 6, delay: "1.4s", duration: "7.5s", color: "bg-flame" },
  { left: "23%", size: 3, delay: "2.8s", duration: "5.8s", color: "bg-amber" },
  { left: "34%", size: 5, delay: "0.7s", duration: "6.9s", color: "bg-crimson" },
  { left: "46%", size: 4, delay: "3.3s", duration: "7.1s", color: "bg-flame" },
  { left: "58%", size: 6, delay: "1.9s", duration: "6.4s", color: "bg-amber" },
  { left: "69%", size: 3, delay: "4.1s", duration: "5.5s", color: "bg-crimson" },
  { left: "78%", size: 5, delay: "0.4s", duration: "7.8s", color: "bg-flame" },
  { left: "87%", size: 4, delay: "2.2s", duration: "6.1s", color: "bg-amber" },
  { left: "94%", size: 5, delay: "3.7s", duration: "6.7s", color: "bg-crimson" },
];

export function EmberBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="absolute -bottom-24 left-1/2 h-64 w-[120%] -translate-x-1/2 rounded-full bg-gradient-to-t from-crimson/20 via-flame/10 to-transparent blur-3xl" />
      {EMBERS.map((ember, idx) => (
        <span
          key={idx}
          className={`absolute -bottom-4 rounded-full ${ember.color} opacity-0 blur-[0.5px] animate-ember-rise`}
          style={{
            left: ember.left,
            width: `${ember.size}px`,
            height: `${ember.size}px`,
            animationDelay: ember.delay,
            animationDuration: ember.duration,
          }}
        />
      ))}
    </div>
  );
}
