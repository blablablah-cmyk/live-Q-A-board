import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { QuestionBoard } from "@/components/question-board";
import { LiveRefresh } from "@/components/live-refresh";
import { getRoomByCode, listQuestions, listVotedQuestionIds } from "@/lib/data";
import { readVoterToken } from "@/lib/voter";

export default function Page({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense fallback={<Fallback />}>
      <Board params={params} />
    </Suspense>
  );
}

function Fallback() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <p className="text-sm text-zinc-500">Loading room…</p>
    </main>
  );
}

async function Board({ params }: { params: Promise<{ code: string }> }) {
  // params are unknown at build time; connection() guarantees the room
  // content is rendered per request instead of being cached.
  await connection();

  const code = (await params).code.toUpperCase();
  const room = await getRoomByCode(code);

  if (!room) notFound();

  const voterToken = await readVoterToken();
  const [questions, votedIds] = await Promise.all([
    listQuestions(room.id),
    listVotedQuestionIds(room.id, voterToken),
  ]);

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <LiveRefresh />

      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="text-xs text-zinc-500 hover:underline">
          ← Join another room
        </Link>
        <span className="rounded-md bg-black/5 px-2 py-1 font-mono text-xs dark:bg-white/10">
          {room.code}
        </span>
      </div>

      <h1 className="mt-4 text-3xl font-semibold tracking-tight">
        {room.title}
      </h1>

      <QuestionBoard
        code={room.code}
        questions={questions.map((question) => ({
          ...question,
          voted: votedIds.has(question.id),
        }))}
      />
    </main>
  );
}
