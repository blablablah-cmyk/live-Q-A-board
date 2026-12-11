import { CreateRoomForm } from "@/components/create-room-form";
import { JoinForm } from "@/components/join-form";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader
        trailing={
          <span className="hidden font-mono min-[360px]:inline">No account · No app</span>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-8">
        <div className="grid flex-1 content-start gap-16 pt-14 pb-20 lg:grid-cols-12 lg:gap-10 lg:pt-24">
          <section className="lg:col-span-7">
            <h1 className="text-[clamp(2.5rem,8vw,5.5rem)] leading-[0.92] font-medium tracking-[-0.035em]">
              <span className="block text-balance">Ask anything,</span>{" "}
              <span className="block">
                in class<span className="text-accent">.</span>
              </span>
            </h1>
            <p className="mt-7 max-w-[36ch] text-pretty text-lg leading-relaxed text-white/65">
              Join the room with the code on the board, ask questions
              anonymously, and upvote the ones you want answered.
            </p>

            <section aria-labelledby="join-heading" className="mt-12 border-t border-white/20 pt-5">
              <h2
                id="join-heading"
                className="text-[0.6875rem] font-medium tracking-[0.18em] text-white/55 uppercase"
              >
                Join a room
              </h2>
              <JoinForm />
            </section>
          </section>

          <aside className="border-t border-white/20 pt-5 lg:col-span-4 lg:col-start-9 lg:mt-2">
            <h2 className="text-[0.6875rem] font-medium tracking-[0.18em] text-white/55 uppercase">
              For the instructor
            </h2>
            <p className="mt-4 max-w-[32ch] text-base leading-relaxed text-white/60">
              Open a room, then put its code or link in front of the class.
            </p>

            <details className="group mt-7 border border-white/20">
              <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 px-4 text-sm font-medium text-white transition-colors hover:text-accent">
                Create a room
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className="h-3 w-3 shrink-0 text-accent transition-transform duration-200 group-open:rotate-45"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path d="M6 0v12M0 6h12" />
                </svg>
              </summary>
              <div className="border-t border-white/15 px-4 pb-5">
                <CreateRoomForm />
              </div>
            </details>
          </aside>
        </div>

        <section
          aria-label="How a room works"
          className="mt-auto hidden border-t border-white/15 pt-6 pb-10 sm:grid sm:grid-cols-3"
        >
          {[
            {
              step: "01",
              label: "Join",
              copy: "Type the six-character code from the board. Nothing to install.",
            },
            {
              step: "02",
              label: "Ask",
              copy: "Post your question anonymously, up to 280 characters.",
            },
            {
              step: "03",
              label: "Upvote",
              copy: "Raise what you want answered. One vote per question.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="border-b border-white/10 py-5 sm:border-b-0 sm:border-l sm:border-white/15 sm:px-6 sm:py-0 sm:first:border-l-0 sm:first:pl-0 sm:last:pr-0"
            >
              <p className="font-mono text-[0.6875rem] tracking-[0.12em] text-white/50 tabular-nums">
                {item.step}
              </p>
              <h2 className="mt-2 text-sm font-medium tracking-[0.02em] text-white">
                {item.label}
              </h2>
              <p className="mt-1 max-w-[30ch] text-sm leading-6 text-white/55">
                {item.copy}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-white/15">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-6 sm:flex-row sm:items-baseline sm:justify-between sm:px-8">
          <p className="font-mono text-[0.6875rem] tracking-[0.12em] text-white/50 uppercase">
            Join · Ask · Upvote
          </p>
          <p className="text-xs text-white/50">
            The board updates every few seconds.
          </p>
        </div>
      </footer>
    </div>
  );
}
