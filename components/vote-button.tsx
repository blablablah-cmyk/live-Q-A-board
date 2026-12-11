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
      className={`flex h-12 w-12 flex-col items-center justify-center gap-1 border transition-colors disabled:opacity-60 sm:h-14 sm:w-14 ${
        pressed
          ? "border-accent bg-accent text-ink hover:border-accent-deep hover:bg-accent-deep"
          : "border-white/25 text-white hover:border-accent hover:text-accent"
      }`}
    >
      <svg
        viewBox="0 0 12 8"
        aria-hidden="true"
        className="h-2.5 w-3.5 fill-current"
      >
        <path d="M6 0 12 8H0Z" />
      </svg>
      <span className="font-mono text-sm leading-none tabular-nums">
        {count}
      </span>
    </button>
  );
}
