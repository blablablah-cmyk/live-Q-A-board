import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createRoom } from "@/app/actions";
import { listRecentRooms } from "@/lib/data";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Classroom Q&amp;A</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        Create a room, share the link, and let the class ask and upvote
        questions live.
      </p>

      <form
        action={createRoom}
        className="mt-8 flex flex-col gap-3 sm:flex-row"
      >
        <input
          name="title"
          required
          maxLength={80}
          placeholder="Room title, e.g. CS101 — Week 3"
          className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/15 dark:bg-white/5 dark:focus:border-white/40"
        />
        <button
          type="submit"
          className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background"
        >
          Create room
        </button>
      </form>

      <section className="mt-12">
        <h2 className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
          Recent rooms
        </h2>
        <Suspense
          fallback={<p className="mt-3 text-sm text-zinc-500">Loading rooms…</p>}
        >
          <RecentRooms />
        </Suspense>
      </section>
    </main>
  );
}

async function RecentRooms() {
  // Exclude this read from the static shell and the ISR cache.
  await connection();

  const rooms = await listRecentRooms();

  if (rooms.length === 0) {
    return (
      <p className="mt-3 text-sm text-zinc-500">
        No rooms yet — create the first one.
      </p>
    );
  }

  return (
    <ul className="mt-3 divide-y divide-black/5 dark:divide-white/10">
      {rooms.map((room) => (
        <li key={room.code}>
          <Link
            href={`/rooms/${room.code}`}
            className="flex items-center justify-between gap-4 py-3 text-sm hover:opacity-70"
          >
            <span className="truncate">{room.title}</span>
            <span className="font-mono text-xs text-zinc-500">{room.code}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
