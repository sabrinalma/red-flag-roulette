# 🔥 Red Flag Roulette

> **Everyone anonymously confesses their most toxic dating trait—nobody knows it's you (until the reveal).**

Play live: **[red-flag-roulette-iz5l.vercel.app](https://red-flag-roulette-iz5l.vercel.app/)**

---

## Screenshots

| Host / Join Screen | Room Lobby |
| :---: | :---: |
| ![Red Flag Roulette Home Screen](docs/screenshots/home.png) | ![Red Flag Roulette Lobby](docs/screenshots/lobby.png) |

---

## How to Play

1. **Create or Join a Room** — The host creates a 4-letter room code and shares the invite link (`/room/[code]`). Everyone joins on their own phone with a nickname and spicy emoji vibe.
2. **Anonymous Confession (`SUBMIT`)** — Each player anonymously submits 1 or 2 of their most toxic dating traits (up to 180 characters, with optional inspiration prompts).
3. **Roulette & Guessing (`GUESS`)** — Traits are cryptographically shuffled and presented one at a time. Players tap who they think wrote it while the true author tries to keep a straight face.
4. **Reveal & Roast (`REVEAL`)** — The culprit is exposed! Players can react with `🚩`, `🔥`, `💀`, or `🤡` before spinning to the next red flag.
5. **Final Scoreboard (`RESULTS`)** — Crowns the winner and awards spicy superlatives, with a one-tap **Play Again** reset.

## Scoring & Superlatives

- **+100 pts** for every correct guess
- **+150 pts Stealth Bonus** for the author if *nobody* guesses them
- **Superlative Awards**:
  - **FBI Agent** — Most correct guesses
  - **Master Manipulator** — Most stealth bonuses (undetected red flags)
  - **Certified Menace** — Most flame reactions received

---

## Tech Stack & Security

- **Frontend & API**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Persistence**: Upstash Redis (`@upstash/redis`) in production with automatic 6-hour room TTL (and an in-memory fallback for local non-production development)
- **Privacy & Anti-Cheat**:
  - `authorId` and other players' votes are stripped from API responses until the `REVEAL` phase
  - `HttpOnly`, `SameSite=Lax` session cookies with SHA-256 token verification (`crypto.timingSafeEqual`)
  - Cryptographic Fisher-Yates shuffle (`crypto.randomInt`)
  - Strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Cache-Control: no-store` on room state

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3000` in multiple browser tabs to test multiplayer locally (uses the automatic in-memory store when Upstash env vars are not set).

## Deploying to Vercel

1. Import this repository into **Vercel**.
2. Add **Upstash Redis** via **Storage → Marketplace → Upstash Redis** (which sets `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`).
3. Deploy!

---

Made with ♥️ by Sabrina Ma
