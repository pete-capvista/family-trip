# Family Trip Hub — shared Neon edition

This version replaces browser localStorage with a shared Neon Postgres database and adds a MapLibre map.

## Environment variables

Set these in Vercel → Project → Settings → Environment Variables:

- `DATABASE_URL` — Neon pooled PostgreSQL connection string (server only)
- `OPENAI_API_KEY` — OpenAI API key (server only)
- `OPENAI_MODEL` — optional, defaults to `gpt-5-mini`
- `FAMILY_PASSWORD` — family login password
- `FAMILY_SESSION_TOKEN` — long random session token
- `NEXT_PUBLIC_MAP_STYLE_URL` — optional MapLibre style. Defaults to OpenFreeMap Liberty.

Never prefix the database URL or OpenAI key with `NEXT_PUBLIC_`.

## What changed

- `/api/trip` loads the shared itinerary from Neon.
- Manual event additions/edits write directly to Neon.
- AI edits remain propose → confirm → save.
- The map uses stored event/stop coordinates and centres on selected itinerary items.
- The trip is now shared across family devices instead of being browser-local.

## Local run

```bash
npm install
cp .env.example .env.local
# Fill in .env.local
npm run dev
```

Open http://localhost:3000.

## Next production upgrades

- Add bookings UI with sensitive references hidden behind a details control.
- Add server-side geocoding for newly entered addresses.
- Add audit log rows for every manual/AI change.
- Replace the shared password with individual family accounts if desired.
