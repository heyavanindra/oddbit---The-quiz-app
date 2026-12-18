import { Flag } from "lucide-react";
import { isPairList, isStatementList } from "../question-content";
import type { PublicPracticeQuestion } from "@/schema/quiz/types";
import { HighlighterOptionRow } from "./highlighter-option-row";
import { PracticeMap } from "./practice-map";

export function QuizQuestion({
  question,
  theme,
  answer,
  marked,
  selectOption,
  toggleMark,
  clearCurrent,
  handleSkip,
}: {
  question: PublicPracticeQuestion;
  theme: "light" | "dark";
  answer: string[];
  marked: boolean;
  selectOption: (id: string) => void;
  toggleMark: () => void;
  clearCurrent: () => void;
  handleSkip: () => void;
}) {
  const multiple = question.selectionMode === "multiple";
  return (
    <>
      <h2 className="text-[19px] leading-[1.34] font-semibold tracking-[-0.02em] text-foreground sm:text-[21px] lg:text-[22px] lg:leading-[1.35]">
        {question.question}
      </h2>
      {question.type === "map" &&
        typeof question.latitude === "number" &&
        typeof question.longitude === "number" && (
          <div className="mt-4">
            <PracticeMap
              questionId={question.id}
              latitude={question.latitude}
              longitude={question.longitude}
              theme={theme}
            />
          </div>
        )}
      {question.type === "statements" &&
        isStatementList(question.statements_or_pairs) && (
          <ol className="mt-4 space-y-2.5 text-[15px] leading-[1.55] text-foreground lg:mt-5 lg:space-y-3">
            {question.statements_or_pairs.map((stmt, sIdx) => (
              <li key={sIdx} className="flex items-baseline gap-3">
                <span className="shrink-0 text-[13px] font-medium text-muted-foreground tabular-nums">
                  {String(sIdx + 1).padStart(2, "0")}
                </span>
                <span>{stmt}</span>
              </li>
            ))}
          </ol>
        )}

      {/* Type 3: Pairs Table */}
      {question.type === "pairs" &&
        isPairList(question.statements_or_pairs) && (
          <div className="mt-4 overflow-hidden rounded-[14px] border border-border bg-background/55 lg:mt-5">
            {question.statements_or_pairs.map((pair, pIdx) => (
              <div
                key={pIdx}
                className="grid grid-cols-[28px_1fr_1fr] items-baseline gap-3 border-b border-border/70 px-4 py-3 text-[14px] last:border-b-0 sm:text-[15px]"
              >
                <span className="font-semibold text-muted-foreground tabular-nums">
                  {String(pIdx + 1).padStart(2, "0")}
                </span>
                <span className="font-semibold text-foreground">
                  {pair.left}
                </span>
                <span className="text-muted-foreground">{pair.right}</span>
              </div>
            ))}
          </div>
        )}

      <p className="mt-5 mb-2 text-[13px] text-muted-foreground lg:mt-5">
        {multiple ? "Select all correct answers" : "Select one answer"}
      </p>
      <div
        role={multiple ? "group" : "radiogroup"}
        aria-label="Options"
        className="space-y-2"
      >
        {question.options.map((opt, idx) => {
          const isPicked = answer.includes(opt.id);
          return (
            <div
              key={opt.id}
              className={`flex min-h-[48px] items-center rounded-[14px] border px-4 transition-colors lg:min-h-[var(--quiz-option-min-h)] ${
                isPicked
                  ? "border-ink-accent/45"
                  : "border-border hover:border-foreground/25"
              }`}
            >
              <HighlighterOptionRow
                index={idx}
                label={opt.label}
                state={isPicked ? "selected" : "idle"}
                multiple={multiple}
                compact
                onSelect={() => selectOption(opt.id)}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 lg:hidden">
        <button
          type="button"
          onClick={toggleMark}
          aria-pressed={marked}
          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 text-[13px] font-medium transition-colors ${
            marked
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Flag
            className={`size-3.5 ${marked ? "fill-spark text-spark" : ""}`}
            strokeWidth={2}
          />
          <span>{marked ? "Marked" : "Mark"}</span>
        </button>

        <div className="flex items-center gap-3">
          {answer.length > 0 && (
            <button
              type="button"
              onClick={clearCurrent}
              className="inline-flex h-8 cursor-pointer items-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex h-8 cursor-pointer items-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Skip
          </button>
        </div>
      </div>
    </>
  );
}
