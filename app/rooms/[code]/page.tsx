import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { CopyLink } from "@/components/copy-link";
import { QuestionBoard } from "@/components/question-board";
import { LiveRefresh } from "@/components/live-refresh";
import { SiteHeader } from "@/components/site-header";
import { getRoomByCode, listQuestions, listVotedQuestionIds } from "@/lib/data";
import { readVoterToken } from "@/lib/voter";

export default function Page({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader
        trailing={
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-mono whitespace-nowrap transition-colors hover:text-accent"
          >
            Join another room
          </Link>
        }
      />
      <Suspense fallback={<Fallback />}>
        <Board params={params} />
      </Suspense>
    </div>
  );
}

function Fallback() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <p className="pt-14 font-mono text-[0.6875rem] tracking-[0.16em] text-white/50 uppercase">
        Loading room…
      </p>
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
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 sm:px-8">
      <LiveRefresh />

      <div className="grid gap-10 pt-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16 lg:pt-14">
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 border-y border-white/15 py-4 lg:block lg:border-y-0 lg:py-0">
            <div>
              <p className="text-[0.6875rem] font-medium tracking-[0.18em] text-white/50 uppercase">
                Room code
              </p>
              <p className="mt-1.5 font-mono text-2xl tracking-[0.18em] text-paper lg:mt-3 lg:text-3xl lg:tracking-[0.14em]">
                {room.code}
              </p>
            </div>

            <CopyLink code={room.code} />

            <div className="col-span-2 mt-2 lg:col-span-1 lg:mt-8">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="live-dot block h-2 w-2 bg-accent"
                />
                <span className="text-[0.6875rem] font-medium tracking-[0.16em] text-accent uppercase">
                  Live
                </span>
                <span className="font-mono text-[0.6875rem] tracking-[0.1em] text-white/50 uppercase">
                  every 5s
                </span>
              </div>
              <div className="live-sweep mt-3" aria-hidden="true" />
            </div>
          </div>

          <p className="mt-6 hidden max-w-[24ch] text-xs leading-5 text-white/50 lg:block">
            Anyone in the room can ask and upvote. One vote per question; tap the
            count again to take it back.
          </p>
        </aside>

        <div className="min-w-0">
          <h1 className="max-w-[22ch] text-[clamp(2rem,5.5vw,3.75rem)] leading-[0.98] font-medium tracking-[-0.035em] break-words text-balance">
            {room.title}
          </h1>

          <QuestionBoard
            code={room.code}
            questions={questions.map((question) => ({
              ...question,
              voted: votedIds.has(question.id),
            }))}
          />
        </div>
      </div>
    </main>
  );
}
