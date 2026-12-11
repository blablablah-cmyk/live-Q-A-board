import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { submitQuestion, upvoteQuestion } from "@/app/actions";
import { getRoomByCode, listQuestions, listVotedQuestionIds } from "@/lib/data";
import { readVoterToken } from "@/lib/voter";
import { LiveRefresh } from "@/components/live-refresh";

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
      <p className="mt-1 text-sm text-zinc-500">
        {questions.length} {questions.length === 1 ? "question" : "questions"} ·
        updates every few seconds
      </p>

      <form action={submitQuestion} className="mt-8 flex flex-col gap-2">
        <input type="hidden" name="code" value={room.code} />
        <textarea
          name="body"
          required
          maxLength={280}
          rows={3}
          placeholder="Ask a question…"
          className="w-full resize-y rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/15 dark:bg-white/5 dark:focus:border-white/40"
        />
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-zinc-500">
            Anonymous · max 280 characters
          </span>
          <button
            type="submit"
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background"
          >
            Post question
          </button>
        </div>
      </form>

      {questions.length === 0 ? (
        <p className="mt-10 text-sm text-zinc-500">
          No questions yet — be the first.
        </p>
      ) : (
        <ol className="mt-10 space-y-3">
          {questions.map((question) => {
            const voted = votedIds.has(question.id);

            return (
              <li
                key={question.id}
                className="flex items-start gap-3 rounded-xl border border-black/10 p-3 dark:border-white/15"
              >
                <form action={upvoteQuestion}>
                  <input type="hidden" name="code" value={room.code} />
                  <input
                    type="hidden"
                    name="questionId"
                    value={question.id}
                  />
                  <input
                    type="hidden"
                    name="intent"
                    value={voted ? "remove" : "add"}
                  />
                  <button
                    type="submit"
                    aria-pressed={voted}
                    aria-label={`${voted ? "Remove upvote" : "Upvote"}: ${question.body}`}
                    className={`flex w-12 flex-col items-center rounded-lg border py-1 text-sm transition-colors ${
                      voted
                        ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                        : "border-black/10 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
                    }`}
                  >
                    <span aria-hidden="true">▲</span>
                    <span className="font-medium">{question.upvotes}</span>
                  </button>
                </form>
                <p className="min-w-0 flex-1 text-sm leading-6 whitespace-pre-wrap">
                  {question.body}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}
