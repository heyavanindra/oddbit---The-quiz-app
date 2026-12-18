import styles from "./quiz-loading.module.css";

export const activeQuizLayout = {
  page: "bg-card md:bg-background lg:h-dvh lg:overflow-hidden",
  main: "md:items-center md:px-6 md:py-8 lg:min-h-0 lg:items-stretch lg:overflow-hidden lg:p-[var(--quiz-outer-pad)]",
  panel:
    "flex w-full flex-1 flex-col bg-card md:flex-none md:max-w-[560px] md:overflow-x-clip md:rounded-[30px] md:border md:border-border/90 md:shadow-[0_18px_48px_-14px_rgba(20,18,16,0.11),0_2px_8px_rgba(20,18,16,0.04)] dark:md:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.58)] lg:mx-auto lg:grid lg:h-full lg:min-h-0 lg:max-w-[1200px] lg:grid-cols-[30%_1fr] lg:overflow-hidden lg:rounded-[20px] lg:border-border/80 lg:shadow-[0_20px_50px_-16px_rgba(10,10,20,0.28)] dark:lg:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.62)]",
};

export function PracticeQuizSkeleton({
  label = "Loading quiz…",
}: {
  label?: string;
}) {
  return (
    <div className={`flex min-h-dvh flex-col ${activeQuizLayout.page}`}>
      <div
        aria-hidden="true"
        className="hidden h-[60px] shrink-0 border-b border-border/75 bg-background/90 lg:block"
      >
        <div
          className={`mx-auto flex h-full max-w-[1200px] items-center justify-between px-6 ${styles.pulse}`}
        >
          <div className="h-4 w-40 rounded-full bg-secondary" />
          <div className="h-9 w-48 rounded-lg bg-secondary" />
        </div>
      </div>
      <div className={`flex flex-1 flex-col ${activeQuizLayout.main}`}>
        <div data-quiz-skeleton className={activeQuizLayout.panel}>
          <div
            aria-hidden="true"
            className="hidden border-r border-border/70 bg-highlighter-soft lg:block"
          />
          <div className="flex min-w-0 flex-1 flex-col lg:min-h-0">
            <div
              aria-hidden="true"
              className="h-16 shrink-0 rounded-b-[24px] bg-highlighter-soft md:rounded-t-[29px] lg:hidden"
            />
            <div className="flex-1 px-5 pt-5 pb-6 lg:px-[var(--quiz-panel-pad)] lg:pt-[var(--quiz-panel-pad)]">
              {label && (
                <p
                  role="status"
                  className="text-[13px] font-medium text-muted-foreground"
                >
                  {label}
                </p>
              )}
              <div
                aria-hidden="true"
                className={`max-w-[800px] ${styles.pulse}`}
              >
                <div className="mt-3 h-1 rounded-full bg-border" />
                <div className="mt-7 h-5 w-4/5 rounded-lg bg-secondary" />
                <div className="mt-3 h-4 w-2/3 rounded-lg bg-secondary" />
                <div className="mt-8 space-y-2">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div
                      key={index}
                      className="h-12 rounded-[14px] border border-border bg-background/50 lg:h-[var(--quiz-option-min-h)]"
                    />
                  ))}
                </div>
              </div>
            </div>
            <div
              aria-hidden="true"
              className={`flex h-[77px] shrink-0 items-center gap-2.5 border-t border-border/75 px-5 md:h-20 md:px-6 lg:h-16 lg:justify-between lg:px-[var(--quiz-panel-pad)] ${styles.pulse}`}
            >
              <div className="h-11 w-12 rounded-xl bg-secondary lg:w-24" />
              <div className="h-11 flex-1 rounded-xl bg-secondary lg:flex-none lg:basis-24" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
