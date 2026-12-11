"use client";

import { useEffect, useRef, useState } from "react";

type CopyState = "idle" | "copied" | "failed";

/**
 * Copies the room's direct link so the instructor can paste it into a shared
 * channel. Falls back to a plain message when the clipboard is unavailable.
 */
export function CopyLink({ code }: { code: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/rooms/${code}`,
      );
      setState("copied");
    } catch {
      setState("failed");
    }

    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2400);
  }

  return (
    <div className="flex flex-col items-end gap-1.5 lg:items-start">
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 items-center border border-white/25 px-3 font-mono text-[0.6875rem] tracking-[0.1em] text-white/70 uppercase transition-colors hover:border-accent hover:text-accent"
      >
        {state === "copied" ? "Link copied" : "Copy link"}
      </button>
      <span aria-live="polite" className="sr-only">
        {state === "copied"
          ? "Room link copied to clipboard."
          : state === "failed"
            ? "Could not copy. Share the room code instead."
            : ""}
      </span>
      {state === "failed" ? (
        <span className="max-w-40 text-right font-mono text-[0.625rem] leading-4 text-accent">
          Clipboard blocked — share the code.
        </span>
      ) : null}
    </div>
  );
}
