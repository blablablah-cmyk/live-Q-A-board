"use client";

import { useActionState } from "react";
import { createRoom, type FormState } from "@/app/actions";

const initialState: FormState = {};

export function CreateRoomForm() {
  const [state, formAction, pending] = useActionState(createRoom, initialState);

  return (
    <form action={formAction} className="mt-5 flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label
          htmlFor="room-title"
          className="text-[0.6875rem] font-medium tracking-[0.16em] text-white/55 uppercase"
        >
          Room title
        </label>
        <input
          id="room-title"
          name="title"
          defaultValue={state.title}
          required
          maxLength={80}
          placeholder="CS101 — Week 3"
          className="h-12 w-full border border-white/25 bg-transparent px-3 text-base text-paper transition-colors focus:border-accent focus:bg-white/[0.03]"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 items-center justify-center self-start bg-paper px-6 text-xs font-semibold tracking-[0.16em] text-ink uppercase transition-colors hover:bg-accent disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create room"}
      </button>
      {state.error ? (
        <p
          role="alert"
          className="flex items-start gap-2.5 text-sm leading-6 text-accent"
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
