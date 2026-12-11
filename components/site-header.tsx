import Link from "next/link";
import type { ReactNode } from "react";

export function SiteHeader({ trailing }: { trailing?: ReactNode }) {
  return (
    <header className="border-b border-white/15">
      <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-3 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-white/85 transition-colors hover:text-white"
        >
          <span aria-hidden="true" className="block h-2.5 w-2.5 bg-accent" />
          Classroom Q&amp;A
        </Link>
        {trailing ? (
          <div className="text-[0.6875rem] uppercase tracking-[0.08em] text-white/50">
            {trailing}
          </div>
        ) : null}
      </div>
    </header>
  );
}
