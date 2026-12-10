# Classroom Q&A

A Sildo-style live Q&A board: create a room, share the link, and let people
submit questions and upvote them. Built with the Next.js App Router, Supabase,
and Server Actions.

- `app/rooms/[code]/page.tsx` — dynamic room route
- `app/actions.ts` — `createRoom`, `submitQuestion`, `upvoteQuestion`
- `lib/data.ts` — Supabase queries and the atomic upvote RPC
- `components/live-refresh.tsx` — polls `router.refresh()` so other viewers
  see new questions every few seconds

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a project at [supabase.com](https://supabase.com) and run
   `supabase/schema.sql` in the SQL Editor.

3. Copy the env file and fill in your project URL and **secret** key
   (Project Settings → API):

   ```bash
   cp .env.example .env.local
   ```

   Keep `SUPABASE_SECRET_KEY` server-side only — never prefix it with
   `NEXT_PUBLIC_`.

4. Run the app:

   ```bash
   npm run dev
   ```

## Deploying to Vercel

Import the repository, then add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` under
Project Settings → Environment Variables (Production and Preview). No other
configuration is needed.

> Free Supabase projects pause after 7 days without activity. If the project
> was idle, open the dashboard and unpause it before the demo.
