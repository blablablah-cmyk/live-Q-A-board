import { CreateRoomForm } from "@/components/create-room-form";
import { JoinForm } from "@/components/join-form";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Classroom Q&amp;A</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        Enter the room code from the board to ask and upvote questions live.
        Hosting? Create a room and share its code.
      </p>

      <section className="mt-8">
        <h2 className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
          Join a room
        </h2>
        <JoinForm />
      </section>

      <details className="mt-12 rounded-xl border border-black/10 p-4 dark:border-white/15">
        <summary className="cursor-pointer text-sm text-zinc-600 dark:text-zinc-400">
          Teacher: create a room
        </summary>
        <CreateRoomForm />
      </details>
    </main>
  );
}
