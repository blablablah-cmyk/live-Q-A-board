# Classroom Q&A

**v1.0.1 — Stable**

A Sildo-style live Q&A board: students join a room with a short code, ask
questions anonymously, and upvote the ones they want answered. Built with the
Next.js App Router, Supabase, and Server Actions.

## Features

- **Join by code.** Six-character, case-insensitive codes; `abc-123`,
  `ABC 123`, and `ABC123` all work. No account, no app, no personal data.
- **Open room creation.** Anyone can start a room with just a title and share
  its code or direct link. No public room list — the code is the entry point.
- **Anonymous questions.** Up to 280 characters, posted straight to the board.
- **One vote per session.** Stored in the database as one row per
  `(question, session)`, so the primary key enforces it; click again to unvote.
- **Instant feedback.** Questions and votes render optimistically, with
  duplicate-click protection and automatic rollback if a write fails.
- **Live board.** Other viewers' questions and votes appear within about five
  seconds, no refresh needed.
- **Accessible interactions.** Labelled controls, `aria-pressed` vote state,
  `aria-busy` and polite live-region status updates, and form errors tied to
  their fields.
- **Readable codes.** No look-alike characters (`0/O/1/I/L/U`); older hex room
  codes still join through normalization.
- **Safe by default.** The Supabase secret key stays server-only, RLS is on
  with no public policies, and no IP addresses are stored.

## Project layout

- `app/page.tsx` — join a room by code, plus a collapsed create form
- `components/join-form.tsx`, `components/create-room-form.tsx` — inline
  errors via `useActionState`
- `app/rooms/[code]/page.tsx` — dynamic room route, data loading, partial
  prerender
- `components/question-board.tsx` — composer, pending state, optimistic list
- `components/vote-button.tsx` — optimistic vote toggle per question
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

**Creating.** The create form is collapsed under "Create a room" and needs only
a title — anyone who can open the page can start a room and share its code.
A six-character code is generated on creation.

**Voting.** The first vote mints a random, `httpOnly` session cookie. The
database stores one row per `(question, voter token)` in `votes`, so the
primary key — not application logic — blocks a second upvote. `add_vote` and
`remove_vote` update the counter in a single transaction and are idempotent,
so double clicks and stale tabs cannot push the count the wrong way. Clicking
an active button removes your own vote.

**Instant feedback.** Questions and votes render optimistically: a posted
question appears immediately in a faded "Sending" row, and a vote flips before
the server replies. The buttons disable while the request is in flight, so an
impatient second click cannot post twice or toggle a vote back off. If the
server rejects the change, the optimistic entry reverts and the text is kept,
so nothing typed is lost. Status changes are announced through a polite live
region rather than only shown visually.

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
covers joining, room creation, question posting, pending and optimistic states,
duplicate-click protection, failed-post rollback, add/remove votes across two
sessions, polling, legacy hex rooms, cookie flags, and counter/vote-row
consistency.

## Deploying to Vercel

Import the repository, then add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` under
Project Settings → Environment Variables (Production, and Preview if you use
preview deployments). No other configuration is needed.

If the project has Deployment Protection set to protect all deployments,
students will have to log in to Vercel. Set it to standard protection (or off
for the production domain) so the room codes actually work.

> Free Supabase projects pause after 7 days without activity. If the project
> was idle, open the dashboard and unpause it before the demo.

## Version history
- **v1.0.2 — Stable** (current): major user interface and user experience overhaul.
- **v1.0.1 — Stable** : optimistic posting and voting, pending
  states, duplicate-click protection, inline failure recovery, accessibility
  status announcements, and expanded regression coverage.
- **v1.0.0**: join by room code, open room creation, one vote per anonymous
  session, unvote, readable room codes, and live polling.
