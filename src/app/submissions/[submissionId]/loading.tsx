export default function SubmissionByIdLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="h-5 w-20 animate-pulse rounded bg-muted" />
          <div className="flex items-center gap-2">
            <div className="size-9 animate-pulse rounded-full bg-muted" />
            <div className="size-9 animate-pulse rounded-full bg-muted" />
            <div className="size-9 animate-pulse rounded-full bg-muted" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[740px] flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
        <div className="mb-4 h-5 w-28 animate-pulse rounded bg-muted" />

        <div
          aria-busy="true"
          aria-label="Loading submission"
          className="space-y-8"
        >
          <div className="rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-capsule)] sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2.5">
                <div className="h-3.5 w-32 animate-pulse rounded bg-muted" />
                <div className="h-7 w-56 animate-pulse rounded bg-muted" />
              </div>
              <div className="h-11 w-28 animate-pulse rounded-full bg-muted" />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {["stat-0", "stat-1", "stat-2", "stat-3"].map((key) => (
                <div
                  key={key}
                  className="rounded-2xl border border-border bg-background/60 px-4 py-3"
                >
                  <div className="h-3 w-14 animate-pulse rounded bg-muted" />
                  <div className="mt-2 h-6 w-10 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <div className="h-10 w-28 animate-pulse rounded-full bg-muted" />
              <div className="h-10 w-28 animate-pulse rounded-full bg-muted" />
              <div className="h-10 w-24 animate-pulse rounded-full bg-muted" />
            </div>
          </div>

          <div className="space-y-4">
            <div className="h-5 w-28 animate-pulse rounded bg-muted" />
            {["q-0", "q-1", "q-2"].map((key) => (
              <div
                key={key}
                className="rounded-[24px] border border-border bg-card p-5 sm:p-6"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-6 animate-pulse rounded-full bg-muted" />
                  <div className="h-4 w-48 animate-pulse rounded bg-muted" />
                </div>
                <div className="mt-4 h-4 w-full animate-pulse rounded bg-muted" />
                <div className="mt-2 h-4 w-4/5 animate-pulse rounded bg-muted" />
                <div className="mt-4 space-y-2">
                  <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
                  <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
                  <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
                  <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
