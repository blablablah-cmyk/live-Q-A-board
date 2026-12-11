"use client";

import {
  useActionState,
  useEffect,
  useOptimistic,
  useRef,
  useState,
} from "react";
import { submitQuestion, type ActionResult } from "@/app/actions";
import { VoteButton } from "@/components/vote-button";

export type BoardQuestion = {
  id: number;
  body: string;
  upvotes: number;
  voted: boolean;
};

type BoardItem = {
  id: number | string;
  body: string;
  upvotes: number;
  voted: boolean;
  pending?: boolean;
};

type ComposerState = ActionResult & { postedAt?: number };

type PendingQuestion = { key: string; body: string };

/**
 * Renders the composer and the question list. A posted question appears
 * immediately while the Server Action is in flight, then is replaced by the
 * revalidated row that comes back with the action response. The empty and
 * count states derive from the same list, so the header cannot disagree with
 * what is on screen.
 */
export function QuestionBoard({
  code,
  questions,
}: {
  code: string;
  questions: BoardQuestion[];
}) {
  const [body, setBody] = useState("");
  const submittedBody = useRef<string | null>(null);
  const pendingKey = useRef(0);

  const [items, addPendingQuestion] = useOptimistic<
    BoardItem[],
    PendingQuestion
  >(questions, (state, question) => [
    ...state,
    {
      id: `pending-${question.key}`,
      body: question.body,
      upvotes: 0,
      voted: false,
      pending: true,
    },
  ]);

  const [state, formAction, pending] = useActionState<ComposerState, FormData>(
    async (previous, formData) => {
      const text = String(formData.get("body") ?? "").trim();
      if (!text) return { error: "Write a question before posting." };

      submittedBody.current = text;
      addPendingQuestion({ key: String(++pendingKey.current), body: text });

      try {
        const result = await submitQuestion(previous, formData);
        if (result.error) return result;
        return { postedAt: Date.now() };
      } catch {
        return {
          error:
            "Could not post your question. Check your connection and try again.",
        };
      }
    },
    {},
  );

  // Clear the textarea only when the post succeeded and the field was not
  // retyped while the action was in flight.
  useEffect(() => {
    if (!state.postedAt) return;
    setBody((current) =>
      current === submittedBody.current ? "" : current,
    );
  }, [state.postedAt]);

  const status = pending
    ? "Posting your question…"
    : state.postedAt
      ? "Question posted."
      : "";

  const countLabel = `${items.length} ${
    items.length === 1 ? "question" : "questions"
  }`;

  return (
    <>
      <form
        action={formAction}
        aria-busy={pending || undefined}
        className="mt-10 border border-white/20 transition-colors focus-within:border-accent"
      >
        <input type="hidden" name="code" value={code} />
        <label
          htmlFor="question-body"
          className="block px-4 pt-3 text-[0.6875rem] font-medium tracking-[0.16em] text-white/55 uppercase"
        >
          Your question
        </label>
        <textarea
          id="question-body"
          name="body"
          required
          maxLength={280}
          rows={3}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="What should the class dig into?"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "question-error" : undefined}
          className="block min-h-26 w-full resize-none bg-transparent px-4 pt-2 pb-3 text-base leading-7 text-paper outline-none sm:resize-y"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 px-4 py-3">
          <span
            aria-hidden="true"
            className="font-mono text-[0.6875rem] tracking-[0.1em] text-white/50 tabular-nums"
          >
            {body.length}/280 · Anonymous
          </span>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 w-full items-center justify-center bg-accent px-6 text-xs font-semibold tracking-[0.16em] text-ink uppercase transition-colors hover:bg-accent-deep disabled:opacity-60 sm:w-auto sm:min-w-40"
          >
            {pending ? "Posting…" : "Post question"}
          </button>
        </div>
        {state.error ? (
          <p
            id="question-error"
            role="alert"
            className="flex items-start gap-2.5 border-t border-accent/40 px-4 py-3 text-sm leading-6 text-accent"
          >
            <span
              aria-hidden="true"
              className="mt-2.5 block h-2 w-2 shrink-0 bg-accent"
            />
            {state.error}
          </p>
        ) : null}
      </form>

      {/* Outside the form's aria-busy region so the update is announced. */}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>

      <div className="mt-12 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-white/20 pb-3">
        <h2 className="text-[0.6875rem] font-medium tracking-[0.18em] text-white/60 uppercase">
          Board
        </h2>
        <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-white/50 uppercase">
          {countLabel} · highest votes first
        </p>
      </div>

      {items.length === 0 ? (
        <p className="mt-10 max-w-[26ch] text-pretty text-2xl leading-[1.25] tracking-[-0.02em] text-white/65 sm:text-3xl">
          Nothing asked yet.{" "}
          <span className="text-white">Ask the first question.</span>
        </p>
      ) : (
        <ol>
          {items.map((question, index) => (
            <li
              key={question.id}
              aria-busy={question.pending || undefined}
              className={`grid grid-cols-[1.75rem_3rem_minmax(0,1fr)] items-start gap-3 border-b border-white/15 py-4 transition-colors hover:bg-white/[0.025] sm:grid-cols-[2.5rem_3.5rem_minmax(0,1fr)] sm:gap-5 sm:py-5 ${
                question.pending ? "opacity-60" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className="pt-1.5 font-mono text-[0.6875rem] text-white/50 tabular-nums"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              {question.pending ? (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-dashed border-white/25 text-[0.625rem] leading-none text-white/55 sm:h-14 sm:w-14">
                  Sending
                </span>
              ) : (
                <VoteButton
                  code={code}
                  questionId={question.id as number}
                  body={question.body}
                  upvotes={question.upvotes}
                  voted={question.voted}
                />
              )}
              <p className="min-w-0 pt-0.5 text-base leading-7 break-words whitespace-pre-wrap text-white/90 sm:pt-1 sm:text-[1.0625rem]">
                {question.body}
              </p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
