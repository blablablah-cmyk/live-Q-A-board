# Surface brief — Classroom Q&A (home + live room board)

Mode: Operate. Target: `app/page.tsx`, `app/rooms/[code]/page.tsx`.

- **Job and audience:** Students on their phones in a dim lecture hall join with a
  six-character code, ask anonymously, and upvote; the instructor projects the
  room and reads it from a distance. Entry and board must be legible at arm's
  length and on a phone in one hand.
- **Outcome and proof:** The code field is the whole entry ritual; the board
  ranks by votes and refreshes every five seconds. No accounts, no app. The
  visible typographic system must prove the same restraint the data layer does.
- **Direction (pinned):** Swiss/International Typographic Style as a dark working
  surface — black ground, white text, amber signal (#F2BA52 / #D97904), Geist
  and Geist Mono retained, flush-left ragged-right type, hairline rules, strict
  grid, tabular numerals, no cards, no radii. Signature move: the board is set
  like a live timetable — ranked rows, numeral columns, and a five-second sweep
  on the status rule that marks the refresh.
- **Scope:** Both routes and their states (join error, create disclosure, empty
  board, pending row, vote on/off, composer error). Behavior, copy facts,
  server actions, and tests stay intact. Anti-goals: rounded cards, gradients,
  glass, white-on-grey mush, centered poster text.
- **States and ranges:** 0 to dozens of questions; 280-char bodies; long room
  titles; error paths already implemented.
- **Constraints:** Mobile taps ≥44px, inputs ≥16px to stop iOS zoom, visible
  labels, amber focus rings, 4.5:1 on every text token, reduced-motion honored.
