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

-- One row per (question, anonymous voter token). The primary key is what
-- enforces "one upvote per browser session": a duplicate insert is a no-op.
create table if not exists public.votes (
  question_id bigint not null references public.questions(id) on delete cascade,
  room_id bigint not null references public.rooms(id) on delete cascade,
  voter_token text not null,
  created_at timestamptz not null default now(),
  primary key (question_id, voter_token)
);

create index if not exists votes_room_idx on public.votes (room_id);

-- No policies on purpose: the anon key gets nothing. The server-side
-- secret key used by the Server Actions bypasses RLS.
alter table public.rooms enable row level security;
alter table public.questions enable row level security;
alter table public.votes enable row level security;

-- Atomic upvote, scoped to the room so a guessed question id cannot be
-- upvoted from another room. Kept so rolling back to the previous deployment,
-- which still calls it, keeps working.
create or replace function public.increment_upvotes(qid bigint, rid bigint)
returns void
language sql
as $$
  update public.questions
     set upvotes = upvotes + 1
   where id = qid and room_id = rid;
$$;

-- Adds a vote once per (question, voter). Returns the new upvote count, or
-- null when the question does not belong to the room. The row lock serializes
-- concurrent requests for the same question, so parallel clicks are safe.
create or replace function public.add_vote(qid bigint, rid bigint, voter text)
returns integer
language plpgsql
as $$
declare
  inserted integer;
  total integer;
begin
  perform 1
     from public.questions
    where id = qid and room_id = rid
      for update;

  if not found then
    return null;
  end if;

  insert into public.votes (question_id, room_id, voter_token)
  values (qid, rid, voter)
  on conflict (question_id, voter_token) do nothing;

  get diagnostics inserted = row_count;

  if inserted > 0 then
    update public.questions
       set upvotes = upvotes + 1
     where id = qid and room_id = rid
     returning upvotes into total;
  else
    select upvotes into total
      from public.questions
     where id = qid and room_id = rid;
  end if;

  return total;
end;
$$;

-- Removes a vote if it exists. Returns the new upvote count, or null when the
-- question does not belong to the room. The floor at zero keeps the
-- denormalized counter consistent even if rows were removed manually.
create or replace function public.remove_vote(qid bigint, rid bigint, voter text)
returns integer
language plpgsql
as $$
declare
  removed integer;
  total integer;
begin
  perform 1
     from public.questions
    where id = qid and room_id = rid
      for update;

  if not found then
    return null;
  end if;

  delete from public.votes
   where question_id = qid and room_id = rid and voter_token = voter;

  get diagnostics removed = row_count;

  if removed > 0 then
    update public.questions
       set upvotes = greatest(upvotes - 1, 0)
     where id = qid and room_id = rid
     returning upvotes into total;
  else
    select upvotes into total
      from public.questions
     where id = qid and room_id = rid;
  end if;

  return total;
end;
$$;

-- RLS bypass is not the same as table privileges. The server-side secret key
-- runs as service_role, so grant it access explicitly. This also makes the
-- schema safe when run as a role that does not get Supabase's default grants.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.rooms to service_role;
grant select, insert, update, delete on public.questions to service_role;
grant select, insert, update, delete on public.votes to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.increment_upvotes(bigint, bigint) to service_role;
grant execute on function public.add_vote(bigint, bigint, text) to service_role;
grant execute on function public.remove_vote(bigint, bigint, text) to service_role;
