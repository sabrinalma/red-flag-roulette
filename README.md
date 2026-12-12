# Red Flag Roulette

A spicy, flame-themed online multiplayer party game built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**, ready to deploy on **Vercel**.

Everyone joins a room on their own phone, anonymously submits their most toxic dating trait, and tries to guess who submitted what.

## Local Development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3000` in multiple browser tabs to test multiplayer locally (uses an automatic in-memory fallback store in non-production mode).

## Deploying to Vercel

1. Push this directory to a GitHub repository and import it into **Vercel**.
2. In your Vercel project, add **Upstash Redis** (via **Storage** -> **Marketplace** -> **Upstash Redis**), which sets:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
3. Deploy! Rooms automatically expire after 6 hours.

## Scripts

- `npm run dev` — Start local dev server on `127.0.0.1:3000`
- `npm run build` — Production build
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript type check
- `npm test` — Run unit tests (`node --experimental-strip-types --test`)
