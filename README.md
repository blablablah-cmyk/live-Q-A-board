# Classroom Q&A

A Sildo-style live Q&A board: students join a room with a short code, ask
questions anonymously, and upvote the ones they want answered. Built with the
Next.js App Router, Supabase, and Server Actions.

- `app/page.tsx` — join a room by code, plus a host-only create form
- `components/join-form.tsx`, `components/create-room-form.tsx` — inline
  errors via `useActionState`
- `app/rooms/[code]/page.tsx` — dynamic room route and vote buttons
- `app/actions.ts` — `joinRoom`, `createRoom`, `submitQuestion`,
  `upvoteQuestion`
- `lib/data.ts` — Supabase queries and the vote RPCs
- `lib/codes.ts` — room code generation and normalization
- `lib/voter.ts` — the anonymous voter cookie
- `components/live-refresh.tsx` — polls `router.refresh()` so other viewers
  see new questions every few seconds

## How it works

**Joining.** Room codes are six characters, uppercase, without look-alike
characters (`0/O/1/I/L/U`). The home page accepts `abc-123`, `ABC 123`, or the
exact code, and there is no public list of rooms — the code is the entry point.
Direct links (`/rooms/ABC123`) keep working, so sharing the URL is fine.

**Creating.** The create form is collapsed under "Teacher: create a room" and
requires `HOST_CODE` — a teacher passcode, not the room code. The room code is
generated when the room is created. The passcode is matched case-insensitively
and ignores surrounding whitespace. In production, creation is disabled until
`HOST_CODE` is set; in development it is open so a fresh clone runs without
extra setup. Changing `HOST_CODE` on Vercel requires a new deployment before it
takes effect.

**Voting.** The first vote mints a random, `httpOnly` session cookie. The
database stores one row per `(question, voter token)` in `votes`, so the
primary key — not application logic — blocks a second upvote. `add_vote` and
`remove_vote` update the counter in a single transaction and are idempotent,
so double clicks and stale tabs cannot push the count the wrong way. Clicking
an active button removes your own vote.

Clearing cookies or using a private window starts a new anonymous session and
therefore allows another vote. That is the accepted trade-off for anonymous
rooms; no IP addresses are stored, which also keeps shared campus Wi-Fi
working.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a project at [supabase.com](https://supabase.com) and run
   `supabase/schema.sql` in the SQL Editor. It creates the tables, the vote
   functions, and the `service_role` grants.

3. Copy the env file and fill it in:

   ```bash
   cp .env.example .env.local
   ```

   - `SUPABASE_URL` — bare project URL (`https://<ref>.supabase.co`), without
     `/rest/v1/`, since the client adds that path itself.
   - `SUPABASE_SECRET_KEY` — server-only secret key. Never prefix it with
     `NEXT_PUBLIC_`.
   - `HOST_CODE` — the teacher passcode you type to create rooms. It is not the
     room code; rooms get their own six-character code when created.

4. Run the app:

   ```bash
   npm run dev
   ```

## Testing

```bash
npm test          # unit tests for code normalization and generation
npm run check     # typecheck, lint, production build
```

End-to-end regression suite (real browser, real Supabase, cleans up after
itself):

```bash
npm run build
npm start -- -p 3100          # in another terminal
npm run test:e2e
```

`test:e2e` reads `.env.local`, uses the Chromium that Playwright already
downloaded (or set `CHROMIUM_PATH`), and deletes the rooms it creates. It
covers joining, the host-code gate, question posting, add/remove votes across
two sessions, polling, legacy hex rooms, cookie flags, and counter/vote-row
consistency.

## Deploying to Vercel

Import the repository, then add `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and
`HOST_CODE` under Project Settings → Environment Variables (Production, and
Preview if you use preview deployments). No other configuration is needed.

If the project has Deployment Protection set to protect all deployments,
students will have to log in to Vercel. Set it to standard protection (or off
for the production domain) so the room codes actually work.

> Free Supabase projects pause after 7 days without activity. If the project
> was idle, open the dashboard and unpause it before the demo.
