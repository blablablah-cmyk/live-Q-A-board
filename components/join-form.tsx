"use client";

import { useActionState } from "react";
import { joinRoom, type FormState } from "@/app/actions";

const initialState: FormState = {};

export function JoinForm() {
  const [state, formAction, pending] = useActionState(joinRoom, initialState);

  return (
    <form action={formAction} className="mt-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="room-code" className="sr-only">
          Room code
        </label>
        <input
          id="room-code"
          name="code"
          defaultValue={state.code}
          required
          maxLength={12}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="ABC123"
          className="h-16 w-full min-w-0 flex-1 border border-white/25 bg-transparent px-4 font-mono text-2xl tracking-[0.3em] text-paper uppercase transition-colors focus:border-accent focus:bg-white/[0.03] sm:text-3xl"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-14 items-center justify-center bg-accent px-7 text-xs font-semibold tracking-[0.16em] text-ink uppercase transition-colors hover:bg-accent-deep disabled:opacity-60 sm:h-16 sm:min-w-40"
        >
          {pending ? "Joining…" : "Join room"}
        </button>
      </div>
      {state.error ? (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2.5 text-sm leading-6 text-accent"
        >
          <span
            aria-hidden="true"
            className="mt-2.5 block h-2 w-2 shrink-0 bg-accent"
          />
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
