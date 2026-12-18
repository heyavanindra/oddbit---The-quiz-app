import { useRef, useState, type DragEvent } from "react";
import { z } from "zod";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  FileJson,
  Upload,
} from "lucide-react";
import { COVER_ILLUSTRATIONS } from "@/features/quiz/covers";
import { slugifyQuizName } from "@/features/quiz/slug";
import {
  quizImportSchema,
  type QuizImport,
} from "@/schema/quiz/quiz-import.schema";
import {
  DEFAULT_QUIZ_MINUTES,
  MAX_QUIZ_MINUTES,
  quizTimeLimitInputSchema,
  quizVisibilitySchema,
} from "@/schema/admin/quiz-settings.schema";
import { previewQuizJson } from "../client/preview-quiz-json";
import { formatAccessLabel } from "../quiz-settings";

const saveErrorSchema = z.object({ message: z.string().trim().min(1) });

type FileSelection =
  | { status: "empty" }
  | { status: "reading"; file: File }
  | { status: "invalid"; file: File; errors: string[] }
  | { status: "ready"; file: File; quiz: QuizImport; scheduledAt: Date | null };

export function QuizImportCard({
  onSave,
  preview = false,
}: {
  onSave: (quiz: QuizImport) => Promise<void> | void;
  preview?: boolean;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const latestRead = useRef(0);
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const [selection, setSelection] = useState<FileSelection>({
    status: "empty",
  });
  const [dragging, setDragging] = useState(false);
  const [showFormat, setShowFormat] = useState(false);
  const [quizName, setQuizName] = useState("");
  const [coverImage, setCoverImage] = useState(COVER_ILLUSTRATIONS[0].src);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(
    String(DEFAULT_QUIZ_MINUTES),
  );
  const [visibility, setVisibility] =
    useState<z.output<typeof quizVisibilitySchema>>("draft");
  const [feedback, setFeedback] = useState<{
    error: boolean;
    message: string;
  } | null>(null);

  const selectedFile = selection.status === "empty" ? null : selection.file;
  const ready = selection.status === "ready" ? selection : null;
  const name = ready ? quizName.trim() || ready.quiz.name : "";
  const slug =
    ready && name === ready.quiz.name ? ready.quiz.slug : slugifyQuizName(name);
  const access = visibility === "draft" ? null : visibility;

  async function handleFilePicked(file: File) {
    if (submitting.current) return;
    const readId = ++latestRead.current;
    setSelection({ status: "reading", file });
    setQuizName("");
    setVisibility("draft");
    setFeedback(null);

    const result = await previewQuizJson(file);
    if (latestRead.current !== readId) return;

    if (!result.ok) {
      setSelection({ status: "invalid", file, errors: result.errors });
      return;
    }

    const { quiz } = result;
    const publishedAt = quiz.publishedAt ? new Date(quiz.publishedAt) : null;
    setSelection({
      status: "ready",
      file,
      quiz,
      scheduledAt:
        publishedAt && publishedAt.getTime() > Date.now() ? publishedAt : null,
    });
    setQuizName(quiz.name);
    setCoverImage(quiz.coverImage ?? COVER_ILLUSTRATIONS[0].src);
    setTimeLimitMinutes(String(quiz.timeLimitMinutes ?? ""));
    setVisibility(quiz.access ?? "draft");
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files.item(0);
    if (file) void handleFilePicked(file);
  }

  async function handleImportSubmit() {
    if (!ready || submitting.current) return;
    const timeLimit = quizTimeLimitInputSchema.safeParse(timeLimitMinutes);
    if (!timeLimit.success) {
      setFeedback({ error: true, message: timeLimit.error.issues[0].message });
      return;
    }
    const now = new Date();
    const { scheduledAt } = ready;
    const scheduled =
      !preview && access !== null && scheduledAt !== null && scheduledAt > now;
    const payload = quizImportSchema.safeParse({
      ...ready.quiz,
      slug,
      name,
      coverImage,
      access,
      timeLimitMinutes: timeLimit.data,
      publishedAt:
        access === null ? null : (scheduled ? scheduledAt : now).toISOString(),
    });
    if (!payload.success) {
      setFeedback({ error: true, message: payload.error.issues[0].message });
      return;
    }

    submitting.current = true;
    setSaving(true);
    setFeedback(null);
    try {
      await onSave(payload.data);
      setSelection({ status: "empty" });
      setQuizName("");
      const status = scheduled ? "scheduled" : formatAccessLabel(access);
      const location = preview ? " in this preview" : "";
      setFeedback({
        error: false,
        message: `Saved "${name}" as ${status}${location}.`,
      });
    } catch (error) {
      const result = saveErrorSchema.safeParse(error);
      setFeedback({
        error: true,
        message: result.success
          ? result.data.message
          : "Could not save the quiz.",
      });
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <section className="rounded-[24px] border border-border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.025em]">
            Upload JSON
          </h1>
          <p className="mt-1 text-[13.5px] text-muted-foreground">
            Preview questions and quiz settings.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showFormat}
          onClick={() => setShowFormat((prev) => !prev)}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <span>JSON format</span>
          <ChevronDown
            className={`size-3.5 transition-transform ${
              showFormat ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {showFormat && (
        <div className="mt-4 rounded-[14px] border border-border bg-background p-3.5 text-[12px] leading-relaxed text-muted-foreground">
          <p>
            Include a name, slug, and questions array. Set each question type to
            map, statements, or pairs. Give each option a label and mark the
            correct options with isCorrect.
          </p>
        </div>
      )}

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!submitting.current) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={fileInput}
          type="file"
          disabled={saving}
          accept=".json,application/json"
          aria-label="Quiz JSON file"
          onChange={(event) => {
            const file = event.currentTarget.files?.item(0) ?? null;
            event.currentTarget.value = "";
            if (file) void handleFilePicked(file);
          }}
          className="hidden"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => fileInput.current?.click()}
          className={`mt-5 flex w-full cursor-pointer flex-col items-center justify-center rounded-[18px] border border-dashed px-6 py-8 text-center transition-colors disabled:cursor-default disabled:opacity-60 ${
            dragging
              ? "border-ink-accent bg-highlighter/20"
              : "border-border bg-background/60 hover:border-foreground/35"
          }`}
        >
          <span className="inline-flex size-11 items-center justify-center rounded-full bg-secondary text-foreground">
            {selectedFile ? (
              <FileJson className="size-5" />
            ) : (
              <Upload className="size-5" />
            )}
          </span>
          <span className="mt-3 text-[14.5px] font-semibold text-foreground">
            {selectedFile?.name ?? "Drop a .json file or browse"}
          </span>
          <span className="mt-1 text-[12.5px] text-muted-foreground">
            {selectedFile
              ? `${(selectedFile.size / 1024).toFixed(1)} KB`
              : "Max 5 MB"}
          </span>
        </button>
      </div>

      {selection.status === "reading" && (
        <p role="status" className="mt-3 text-sm">
          Reading JSON…
        </p>
      )}

      {selection.status === "invalid" && (
        <div
          role="alert"
          className="mt-4 rounded-[16px] border border-incorrect/35 bg-incorrect/10 p-4"
        >
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-incorrect-foreground">
            <AlertCircle className="size-4 shrink-0" />
            <span>
              Validation failed ({selection.errors.length}{" "}
              {selection.errors.length === 1 ? "issue" : "issues"})
            </span>
          </div>
          <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-[12.5px] text-incorrect-foreground/90">
            {selection.errors.map((err, idx) => (
              <li key={idx}>• {err}</li>
            ))}
          </ul>
        </div>
      )}

      {ready && (
        <fieldset
          disabled={saving}
          className="mt-5 min-w-0 space-y-5 rounded-[18px] border border-border bg-background/60 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-emerald-700 dark:text-[#7CD992]">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>
                {ready.quiz.questions.length} valid{" "}
                {ready.quiz.questions.length === 1 ? "question" : "questions"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground tabular-nums">
              {(["map", "statements", "pairs"] as const).map((type) => {
                const count = ready.quiz.questions.filter(
                  (question) => question.type === type,
                ).length;
                return (
                  count > 0 && (
                    <span key={type}>
                      {count} {type}
                    </span>
                  )
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="quiz-name-input"
                className="block text-[12.5px] font-medium text-muted-foreground"
              >
                Quiz title
              </label>
              <input
                id="quiz-name-input"
                type="text"
                value={quizName}
                onChange={(e) => setQuizName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-border bg-card px-3 text-[14px] text-foreground focus:border-foreground focus:outline-none"
              />
              {slug && (
                <p className="mt-1 text-[11.5px] text-muted-foreground">
                  Slug: /quiz/{slug}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quiz-time-input"
                  className="block text-[12.5px] font-medium text-muted-foreground"
                >
                  Time limit (min)
                </label>
                <input
                  id="quiz-time-input"
                  type="number"
                  min={1}
                  max={MAX_QUIZ_MINUTES}
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-border bg-card px-3 text-[14px] text-foreground tabular-nums focus:border-foreground focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="quiz-access-select"
                  className="block text-[12.5px] font-medium text-muted-foreground"
                >
                  Visibility
                </label>
                <select
                  id="quiz-access-select"
                  value={visibility}
                  onChange={(e) => {
                    const result = quizVisibilitySchema.safeParse(
                      e.target.value,
                    );
                    if (result.success) setVisibility(result.data);
                  }}
                  className="mt-1.5 h-10 w-full rounded-xl border border-border bg-card px-3 text-[14px] font-medium text-foreground focus:border-foreground focus:outline-none"
                >
                  <option value="draft">Draft (Hidden)</option>
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
                {!preview && visibility !== "draft" && ready.scheduledAt && (
                  <p className="mt-1 text-[11.5px] text-muted-foreground">
                    Scheduled for {ready.scheduledAt.toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div>
            <p className="text-[12.5px] font-medium text-muted-foreground">
              Cover illustration
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {COVER_ILLUSTRATIONS.map((item) => {
                const selected = coverImage === item.src;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCoverImage(item.src)}
                    className={`group cursor-pointer overflow-hidden rounded-[14px] border text-left transition-all ${
                      selected
                        ? "border-foreground ring-2 ring-foreground/20"
                        : "border-border opacity-80 hover:opacity-100"
                    }`}
                  >
                    <div
                      style={{ backgroundColor: item.skyColor }}
                      className="h-14 w-full overflow-hidden"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.src}
                        alt=""
                        className="size-full object-cover object-bottom"
                      />
                    </div>
                    <p className="truncate bg-card px-2 py-1.5 text-[11.5px] font-medium text-foreground">
                      {item.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleImportSubmit()}
              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl bg-foreground px-5 text-[14px] font-semibold text-background transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
            >
              {saving ? "Saving…" : preview ? "Save preview" : "Save quiz"}
            </button>
          </div>
        </fieldset>
      )}

      {feedback && (
        <p
          role={feedback.error ? "alert" : "status"}
          className={`mt-3 text-[13px] font-medium ${
            feedback.error
              ? "text-incorrect-foreground"
              : "text-emerald-700 dark:text-[#7CD992]"
          }`}
        >
          {feedback.message}
        </p>
      )}
    </section>
  );
}
