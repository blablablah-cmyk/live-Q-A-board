"use client";

import { useOptimistic, useState } from "react";
import { useFormStatus } from "react-dom";
import { upvoteQuestion } from "@/app/actions";

type VoteButtonProps = {
  code: string;
  questionId: number;
  body: string;
  upvotes: number;
  voted: boolean;
};

type VoteState = { voted: boolean; upvotes: number };

/**
 * Vote counts flip immediately, then reconcile with the server response.
 * The button is disabled while the action is in flight so a double click
 * cannot queue an "add" followed by a "remove".
 */
export function VoteButton({
  code,
  questionId,
  body,
  upvotes,
  voted,
}: VoteButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [optimistic, toggleOptimistic] = useOptimistic<VoteState, boolean>(
    { voted, upvotes },
    (state) => ({
      voted: !state.voted,
      upvotes: Math.max(0, state.upvotes + (state.voted ? -1 : 1)),
    }),
  );

  async function vote(formData: FormData) {
    setError(null);
    toggleOptimistic(true);

    try {
      const result = await upvoteQuestion(formData);
      if (result.error) setError(result.error);
    } catch {
      setError("Could not save your vote. Check your connection and try again.");
    }
  }

  return (
    <form action={vote} className="shrink-0">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="questionId" value={questionId} />
      <input
        type="hidden"
        name="intent"
        value={optimistic.voted ? "remove" : "add"}
      />
      <VoteSubmit
        pressed={optimistic.voted}
        count={optimistic.upvotes}
        body={body}
      />
      {error ? (
        <span role="alert" className="sr-only">
          {error}
        </span>
      ) : null}
    </form>
  );
}

function VoteSubmit({
  pressed,
  count,
  body,
}: {
  pressed: boolean;
  count: number;
  body: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      aria-pressed={pressed}
      aria-label={`${pressed ? "Remove upvote" : "Upvote"}: ${body} (${count} ${
        count === 1 ? "vote" : "votes"
      })`}
      className={`flex w-12 flex-col items-center rounded-lg border py-1 text-sm transition-colors disabled:opacity-60 ${
        pressed
          ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
          : "border-black/10 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
      }`}
    >
      <span aria-hidden="true">▲</span>
      <span className="font-medium">{count}</span>
    </button>
  );
}
