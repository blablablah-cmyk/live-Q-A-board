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

  return (
    <>
      <p className="mt-1 text-sm text-zinc-500">
        {items.length} {items.length === 1 ? "question" : "questions"} · updates
        every few seconds
      </p>

      <form
        action={formAction}
        aria-busy={pending || undefined}
        className="mt-8 flex flex-col gap-2"
      >
        <input type="hidden" name="code" value={code} />
        <label htmlFor="question-body" className="sr-only">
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
          placeholder="Ask a question…"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "question-error" : undefined}
          className="w-full resize-y rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/15 dark:bg-white/5 dark:focus:border-white/40"
        />
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-zinc-500">
            Anonymous · max 280 characters
          </span>
          <button
            type="submit"
            disabled={pending}
            className="min-w-[7.5rem] rounded-lg bg-foreground px-4 py-2 text-center text-sm font-medium text-background disabled:opacity-60"
          >
            {pending ? "Posting…" : "Post question"}
          </button>
        </div>
        {state.error ? (
          <p
            id="question-error"
            role="alert"
            className="text-sm text-red-600 dark:text-red-400"
          >
            {state.error}
          </p>
        ) : null}
      </form>

      {/* Outside the form's aria-busy region so the update is announced. */}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>

      {items.length === 0 ? (
        <p className="mt-10 text-sm text-zinc-500">
          No questions yet — be the first.
        </p>
      ) : (
        <ol className="mt-10 space-y-3">
          {items.map((question) => (
            <li
              key={question.id}
              aria-busy={question.pending || undefined}
              className={`flex items-start gap-3 rounded-xl border border-black/10 p-3 dark:border-white/15 ${
                question.pending ? "opacity-60" : ""
              }`}
            >
              {question.pending ? (
                <span className="w-12 shrink-0 rounded-lg border border-dashed border-black/15 py-2 text-center text-[10px] leading-tight text-zinc-500 dark:border-white/20">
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
              <p className="min-w-0 flex-1 text-sm leading-6 whitespace-pre-wrap">
                {question.body}
              </p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
