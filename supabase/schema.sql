-- Run this once in the Supabase SQL Editor.

create table if not exists public.rooms (
  id bigint generated always as identity primary key,
  code text not null unique,
  title text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id bigint generated always as identity primary key,
  room_id bigint not null references public.rooms(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  upvotes integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists questions_room_idx on public.questions (room_id);

-- No policies on purpose: the anon key gets nothing. The server-side
-- secret key used by the Server Actions bypasses RLS.
alter table public.rooms enable row level security;
alter table public.questions enable row level security;

-- Atomic upvote, scoped to the room so a guessed question id cannot be
-- upvoted from another room.
create or replace function public.increment_upvotes(qid bigint, rid bigint)
returns void
language sql
as $$
  update public.questions
     set upvotes = upvotes + 1
   where id = qid and room_id = rid;
$$;
