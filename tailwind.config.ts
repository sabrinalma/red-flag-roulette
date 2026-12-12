import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#0B0506",
        charcoal: "#15080A",
        crimson: "#FF1E38",
        flame: "#FF5A1F",
        amber: "#FFB020",
      },
      animation: {
        "flame-pulse": "flamePulse 2.4s ease-in-out infinite",
        "ember-rise": "emberRise 6s linear infinite",
        "card-pop": "cardPop 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "roulette-spin": "rouletteSpin 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        flamePulse: {
          "0%, 100%": {
            boxShadow: "0 0 24px rgba(255, 30, 56, 0.35), 0 0 60px rgba(255, 90, 31, 0.15)",
          },
          "50%": {
            boxShadow: "0 0 38px rgba(255, 30, 56, 0.55), 0 0 85px rgba(255, 176, 32, 0.25)",
          },
        },
        emberRise: {
          "0%": { transform: "translateY(0) scale(1)", opacity: "0" },
          "15%": { opacity: "0.85" },
          "85%": { opacity: "0.5" },
          "100%": { transform: "translateY(-100vh) scale(0.3)", opacity: "0" },
        },
        cardPop: {
          "0%": { opacity: "0", transform: "scale(0.94) translateY(10px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        rouletteSpin: {
          "0%": { opacity: "0", transform: "rotateX(25deg) scale(0.9)" },
          "100%": { opacity: "1", transform: "rotateX(0deg) scale(1)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
