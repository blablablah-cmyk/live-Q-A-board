"use client";

import { useActionState } from "react";
import { joinRoom, type FormState } from "@/app/actions";

const initialState: FormState = {};

export function JoinForm() {
  const [state, formAction, pending] = useActionState(joinRoom, initialState);

  return (
    <form action={formAction} className="mt-3">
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
          placeholder="Room code, e.g. ABC123"
          className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 font-mono text-sm tracking-widest uppercase outline-none focus:border-black/30 dark:border-white/15 dark:bg-white/5 dark:focus:border-white/40"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-60"
        >
          {pending ? "Joining…" : "Join room"}
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
