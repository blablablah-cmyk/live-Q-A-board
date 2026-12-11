"use client";

import { useActionState, useState } from "react";
import { createRoom, type FormState } from "@/app/actions";

const initialState: FormState = {};

export function CreateRoomForm() {
  const [state, formAction, pending] = useActionState(createRoom, initialState);
  // Controlled so a failed attempt does not wipe what the teacher typed.
  const [hostCode, setHostCode] = useState("");

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <label htmlFor="room-title" className="sr-only">
        Room title
      </label>
      <input
        id="room-title"
        name="title"
        defaultValue={state.title}
        required
        maxLength={80}
        placeholder="Room title, e.g. CS101 — Week 3"
        className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/15 dark:bg-white/5 dark:focus:border-white/40"
      />
      <div className="flex flex-col gap-1">
        <label htmlFor="host-code" className="text-xs text-zinc-500">
          Teacher passcode{" "}
          <span className="text-zinc-400">(not the room code)</span>
        </label>
        <input
          id="host-code"
          name="hostCode"
          type="password"
          required
          maxLength={64}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={hostCode}
          onChange={(event) => setHostCode(event.target.value)}
          placeholder="Passcode"
          className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/15 dark:bg-white/5 dark:focus:border-white/40"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create room"}
      </button>
      {state.error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
