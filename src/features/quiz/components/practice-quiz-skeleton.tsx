export function PracticeQuizSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-3.5 py-6"
    >
      <span className="sr-only">Loading quiz…</span>
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-[30px] border border-border bg-card shadow-[0_18px_48px_-14px_rgba(20,18,16,0.10),0_2px_8px_rgba(20,18,16,0.04)]"
      >
        <div className="motion-safe:animate-pulse">
          <div className="p-2.5 pb-0">
            <div className="h-[172px] w-full rounded-[22px] bg-highlighter-soft" />
          </div>
          <div className="space-y-3 p-5">
            <div className="h-7 w-4/5 rounded-xl bg-secondary" />
            <div className="mt-4 h-12 w-full rounded-2xl bg-background" />
            <div className="h-12 w-full rounded-2xl bg-background" />
            <div className="h-12 w-full rounded-2xl bg-background" />
          </div>
          <div className="border-t border-border/80 bg-background/45 p-4">
            <div className="h-[54px] w-full rounded-full bg-secondary" />
          </div>
        </div>
      </div>
    </div>
  );
}
