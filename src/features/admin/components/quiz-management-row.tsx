import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Trash2 } from "lucide-react";
import {
  COVER_ILLUSTRATIONS,
  resolveCoverIllustration,
} from "@/features/quiz/covers";
import type {
  AdminQuizSetSummary,
  QuizMutationProps,
  QuizSettingsPatch,
} from "../types";
import type { SetAccess } from "@/features/quiz/types";
import {
  QuizMutationError,
  removeQuiz,
  saveQuizSettings,
} from "../client/quiz-api";
import { quizTimeLimitInputSchema } from "../quiz-settings.schema";
import {
  formatAccessLabel,
  MAX_QUIZ_MINUTES,
  PUBLISH_TIME_ERROR,
} from "../quiz-settings";

export function QuizManagementRow({
  quiz,
  onUpdated,
  onDeleted,
  quizMutationPending,
  runQuizMutation,
}: QuizMutationProps & {
  quiz: AdminQuizSetSummary;
  onUpdated: (updated: AdminQuizSetSummary) => void;
  onDeleted: (id: string) => void;
}) {
  const [access, setAccess] = useState(quiz.access);
  const savedTime = quiz.time_limit_minutes?.toString() ?? "";
  const [timeLimit, setTimeLimit] = useState(savedTime);
  const savedCover = quiz.cover_image ?? COVER_ILLUSTRATIONS[0].src;
  const [coverImage, setCoverImage] = useState(savedCover);
  const [pendingAction, setPendingAction] = useState<"save" | "delete" | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);

  const cover = resolveCoverIllustration(coverImage, quiz.slug);
  const nextTime = quizTimeLimitInputSchema.safeParse(timeLimit);
  const isTimeChanged = nextTime.success
    ? nextTime.data !== quiz.time_limit_minutes
    : timeLimit !== savedTime;
  const isDirty =
    access !== quiz.access || isTimeChanged || coverImage !== savedCover;

  function handleSave() {
    setRowError(null);
    const patch: QuizSettingsPatch = {};
    if (access !== quiz.access) patch.access = access;
    if (coverImage !== savedCover) patch.coverImage = coverImage;
    if (isTimeChanged) {
      if (!nextTime.success) {
        setRowError(nextTime.error.issues[0].message);
        return;
      }
      patch.timeLimitMinutes = nextTime.data;
    }
    const publishTime = isTimeChanged
      ? patch.timeLimitMinutes
      : quiz.time_limit_minutes;
    if (access !== null && publishTime == null) {
      setRowError(PUBLISH_TIME_ERROR);
      return;
    }

    return runQuizMutation(async () => {
      setPendingAction("save");
      try {
        onUpdated(await saveQuizSettings(quiz.id, patch));
      } catch (error) {
        setRowError(
          error instanceof QuizMutationError
            ? error.message
            : "Could not update quiz.",
        );
      } finally {
        setPendingAction(null);
      }
    });
  }

  function handleDelete() {
    return runQuizMutation(async () => {
      setRowError(null);
      setPendingAction("delete");
      try {
        await removeQuiz(quiz.id);
        onDeleted(quiz.id);
      } catch (error) {
        setRowError(
          error instanceof QuizMutationError
            ? error.message
            : "Could not delete quiz.",
        );
      } finally {
        setPendingAction(null);
      }
    });
  }

  return (
    <div className="rounded-[20px] border border-border bg-card p-4 transition-colors">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            style={{ backgroundColor: cover.skyColor }}
            className="relative size-14 shrink-0 overflow-hidden rounded-[14px] border border-border"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cover.src}
              alt=""
              className="size-full object-cover object-bottom"
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-[16px] font-bold tracking-[-0.015em] text-foreground">
                {quiz.name}
              </h3>
              <span
                className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold ${
                  quiz.access === "free"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-[#7CD992]"
                    : quiz.access === "paid"
                      ? "bg-highlighter text-highlighter-foreground"
                      : "bg-secondary text-muted-foreground"
                }`}
              >
                {formatAccessLabel(quiz.access)}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground tabular-nums">
              /quiz/{quiz.slug} · {quiz.questionCount}{" "}
              {quiz.questionCount === 1 ? "question" : "questions"}
            </p>
          </div>
        </div>

        <fieldset
          disabled={quizMutationPending}
          className="flex min-w-0 flex-wrap items-center gap-2"
        >
          <select
            aria-label={`Cover for ${quiz.name}`}
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-2.5 text-[13px] text-foreground focus:border-foreground focus:outline-none"
          >
            {COVER_ILLUSTRATIONS.map((item) => (
              <option key={item.id} value={item.src}>
                {item.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-lg border border-border bg-background px-2.5">
            <input
              type="number"
              min={1}
              max={MAX_QUIZ_MINUTES}
              aria-label={`Time limit in minutes for ${quiz.name}`}
              value={timeLimit}
              onChange={(e) => setTimeLimit(e.target.value)}
              className="h-9 w-12 bg-transparent text-[13px] font-medium text-foreground tabular-nums focus:outline-none"
            />
            <span className="text-[12px] text-muted-foreground">min</span>
          </div>

          <select
            aria-label={`Visibility for ${quiz.name}`}
            value={access ?? "draft"}
            onChange={(e) => {
              const value = e.target.value as
                Exclude<SetAccess, null> | "draft";
              setAccess(value === "draft" ? null : value);
            }}
            className="h-9 rounded-lg border border-border bg-background px-2.5 text-[13px] font-medium text-foreground focus:border-foreground focus:outline-none"
          >
            <option value="draft">Draft</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>

          {isDirty && (
            <button
              type="button"

              onClick={handleSave}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-foreground px-3.5 text-[13px] font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {pendingAction === "save" ? "Saving..." : "Save"}
            </button>
          )}

          {quiz.access !== null && (
            <Link
              href={`/quiz/${quiz.slug}`}
              aria-label={`Open ${quiz.name}`}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:text-foreground"
            >
              <ExternalLink className="size-4" />
            </Link>
          )}

          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"

                onClick={handleDelete}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-incorrect px-3 text-[12.5px] font-semibold text-white disabled:opacity-50"
              >
                {pendingAction === "delete" ? "Deleting..." : "Confirm"}
              </button>
              <button
                type="button"

                onClick={() => setConfirmDelete(false)}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-border px-2.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete ${quiz.name}`}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-incorrect/40 hover:text-incorrect-foreground"
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </fieldset>
      </div>

      {rowError && (
        <p
          role="alert"
          className="mt-2.5 text-[12.5px] font-medium text-incorrect-foreground"
        >
          {rowError}
        </p>
      )}
    </div>
  );
}
