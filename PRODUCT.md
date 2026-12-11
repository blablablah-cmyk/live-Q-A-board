# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

This repository is a demo/portfolio project: the people who evaluate it are
recruiters, other developers, and reviewers judging the implementation and
craft. The product it models serves two roles in a live class:

- **Students** in a lecture or seminar, on their own phones, who want to ask or
  upvote a question without raising a hand, installing an app, or creating an
  account.
- **The instructor or presenter** running the session, who creates a room,
  shows its code or link, and watches the board fill up while teaching. The
  instructor's attention is on the room, not the screen.

## Product Purpose

Classroom Q&A is a Sildo-style live question board. A room is opened with a
title, its short code is shared, and anyone who joins can post a question
anonymously and upvote the ones they want answered. The board refreshes on its
own so the room stays current without anyone reloading.

Success for this repository is a working reference/demo: the full loop — join,
create, ask, vote, unvote, live update — runs end to end against a real
Supabase project, looks credible, and is covered by tests. Depth beyond that
loop is not required.

## Positioning

The whole loop runs on a room code and one anonymous session cookie: no
accounts, no app, no personal data, and no stored IP addresses, with vote
integrity enforced by the database (`votes` primary key on question + voter
token) rather than by application logic. The visible surface is deliberately
small: a six-character code with no look-alike characters is the only thing a
student has to handle.

## Operating Context

- Used during a live class: the instructor shares a code or direct link from
  the room page; students join on phones over campus Wi-Fi, often shared.
- Rooms are private by unguessability: there is no public room list, and the
  code is the entry point. Direct links (`/rooms/ABC123`) also work.
- Anyone who can open the page can create a room; creation needs only a title.
- Hosting is a Vercel deployment backed by a Supabase project; both are
  configured through environment variables (see `README.md`).
- The repository is versioned and documented as a stable release (currently
  v1.0.1); changes are expected to keep the documented behavior and tests
  truthful.

## Capabilities and Constraints

- **Stack is fixed:** Next.js App Router (16.x) with React 19, TypeScript,
  Tailwind CSS 4, Supabase (`@supabase/supabase-js`), Server Actions, and
  deployment on Vercel. The data layer is Supabase Postgres with RLS on and no
  public policies; the secret key stays server-only and is never prefixed
  `NEXT_PUBLIC_`.
- **Anonymous, no accounts:** joins, questions, and votes require no sign-in.
  Voting mints a random `httpOnly` session cookie; one row per
  `(question, session)` enforces one vote, and clicking again removes it.
  Clearing cookies or a private window starts a new session — an accepted
  trade-off; no IP addresses are stored.
- **Rooms:** six-character uppercase codes without `0/O/1/I/L/U`; input is
  case-insensitive and accepts `abc-123`, `ABC 123`, or `ABC123`. Older hex
  room codes still join through normalization.
- **Questions:** up to 280 characters, posted anonymously to the board.
- **Feedback and freshness:** posts and votes render optimistically with
  pending states, duplicate-click protection, and rollback with preserved text
  on failure; other viewers' changes appear within about five seconds via
  polling (`router.refresh()`), no manual refresh.
- **Verification:** `npm test` (unit tests for code normalization/generation),
  `npm run check` (typecheck, lint, production build), and `npm run test:e2e`
  (browser regression suite against real Supabase, cleaning up after itself).
- **Undecided:** scale limits, moderation or room-closing controls, and any
  growth beyond the demo scope are not established.

## Brand Commitments

- Name: **Classroom Q&A** (page title and README). Keep the plain, direct,
  instructional voice of the existing copy; no marketing claims.
- No logo, custom type, palette, or brand assets exist. `public/` holds only
  the Next.js starter SVGs; future work must not present them as branding.

## Evidence on Hand

- `README.md`: product description, feature list, how-it-works notes, setup,
  testing, and Vercel deployment guidance.
- `supabase/schema.sql`: rooms, questions, votes schema and vote RPCs.
- `tests/unit.test.mjs` and `tests/e2e.mjs`: the documented behaviors as
  executable checks.
- **Absences:** no real users, testimonials, screenshots, usage metrics,
  benchmarks, press, or customer logos. Future work must not fabricate them.

## Product Principles

1. **Join in one step, with nothing to install.** The room code is the entire
   entry ritual; every added step costs participation.
2. **Anonymity is a product promise, not a setting.** Design and data handling
   assume no identity, no accounts, and no stored network identifiers.
3. **The room, not the screen, has the user's attention.** Feedback must be
   immediate and the board must stay current without anyone tending it.
4. **Correctness lives in the system.** Constraints such as one vote per
   session are enforced where they cannot be bypassed, and failures recover
   without losing what the user typed.
5. **Practice what the README claims.** Documented behavior, tests, and the
   running app stay in agreement.

## Accessibility & Inclusion

- Interactive controls are labelled; vote buttons expose `aria-pressed`,
  pending regions use `aria-busy`, status updates are announced through a
  polite live region, and form errors are tied to their fields.
- Code entry tolerates case, spaces, and hyphens, and codes avoid look-alike
  characters for readability.
- The product must keep working on shared campus Wi-Fi and on ordinary
  phones; no product-specific formal accessibility audit or standard has been
  recorded.
