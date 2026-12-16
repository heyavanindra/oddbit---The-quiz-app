import { useRef, useState, type DragEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import { COVER_ILLUSTRATIONS } from "@/features/quiz/covers";
import { slugifyQuizName } from "@/features/quiz/slug";
import type { ParseQuizCsvResult } from "@/features/quiz/csv/types";
import { CsvImportError, importCsv } from "../client/quiz-api";
import { previewCsv } from "../client/preview-csv";
import type { AdminQuizSetSummary, QuizMutationProps } from "../types";
import type { SetAccess } from "@/features/quiz/types";
import { quizTimeLimitInputSchema } from "../quiz-settings.schema";
import {
  formatAccessLabel,
  MAX_QUIZ_MINUTES,
  PUBLISH_TIME_ERROR,
} from "../quiz-settings";

const DEFAULT_TIME_LIMIT = "14";

interface CsvSelection {
  file: File;
  result: ParseQuizCsvResult | null;
}

export function QuizImportCard({
  onImported,
  quizMutationPending,
  runQuizMutation,
}: QuizMutationProps & {
  onImported: (quiz: AdminQuizSetSummary) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const latestRead = useRef(0);
  const [selection, setSelection] = useState<CsvSelection | null>(null);
  const [dragging, setDragging] = useState(false);
  const [showFormat, setShowFormat] = useState(false);
  const [quizName, setQuizName] = useState("");
  const [coverImage, setCoverImage] = useState(COVER_ILLUSTRATIONS[0].src);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(DEFAULT_TIME_LIMIT);
  const [access, setAccess] = useState<SetAccess>(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{
    error: boolean;
    message: string;
  } | null>(null);

  const selectedFile = selection?.file;
  const parsedCsv = selection?.result;
  const reading = selection !== null && parsedCsv === null;

  async function handleFilePicked(file: File) {
    if (quizMutationPending) return;
    const readId = ++latestRead.current;
    setSelection({ file, result: null });
    setQuizName("");
    setAccess(null);
    setFeedback(null);

    const result = await previewCsv(file);
    if (latestRead.current !== readId) return;

    setSelection({ file, result });
    if (result.ok) setQuizName(result.name);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void handleFilePicked(file);
  }

  function handleImportSubmit() {
    if (!selectedFile || !parsedCsv?.ok) return;
    const timeLimit = quizTimeLimitInputSchema.safeParse(timeLimitMinutes);
    if (!timeLimit.success) {
      setFeedback({ error: true, message: timeLimit.error.issues[0].message });
      return;
    }
    if (access !== null && timeLimit.data === null) {
      setFeedback({ error: true, message: PUBLISH_TIME_ERROR });
      return;
    }

    const formData = new FormData();
    formData.set("file", selectedFile);
    formData.set("name", quizName.trim() || parsedCsv.name);
    formData.set("coverImage", coverImage);
    formData.set("access", access ?? "");
    if (timeLimit.data !== null)
      formData.set("timeLimitMinutes", String(timeLimit.data));

    return runQuizMutation(async () => {
      setFeedback(null);
      setUploading(true);
      try {
        const quiz = await importCsv(formData);
        onImported(quiz);
        setSelection(null);
        setQuizName("");
        setFeedback({
          error: false,
          message: `Saved "${quiz.name}" as ${formatAccessLabel(quiz.access)}.`,
        });
      } catch (error) {
        if (error instanceof CsvImportError && error.issues?.length) {
          setSelection({
            file: selectedFile,
            result: { ok: false, errors: error.issues },
          });
        }
        setFeedback({
          error: true,
          message:
            error instanceof CsvImportError
              ? error.message
              : "Could not import CSV.",
        });
      } finally {
        setUploading(false);
      }
    });
  }

  const resolvedSlugPreview = parsedCsv?.ok
    ? slugifyQuizName(quizName) || parsedCsv.slug
    : "";

  return (
    <section className="rounded-[24px] border border-border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.025em]">
            Upload CSV
          </h1>
          <p className="mt-1 text-[13.5px] text-muted-foreground">
            Preview questions and choose when to publish.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showFormat}
          onClick={() => setShowFormat((prev) => !prev)}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <span>CSV columns</span>
          <ChevronDown
            className={`size-3.5 transition-transform ${
              showFormat ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {showFormat && (
        <div className="mt-4 rounded-[14px] border border-border bg-background p-3.5 text-[12px] leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">Required columns:</p>
          <code className="mt-1 block break-all font-mono text-[11.5px] text-foreground/85">
            id, quiz (or test), type (map | statement | match), topic,
            static_or_news (static | news), news_month, question,
            statements_or_pairs, latitude, longitude, option_a, option_b,
            option_c, option_d, correct_option (one option, e.g. B),
            explanation, source_url
          </code>
        </div>
      )}

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!quizMutationPending) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          aria-label="Quiz CSV file"
          disabled={quizMutationPending}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void handleFilePicked(file);
          }}
          className="hidden"
        />
        <button
          type="button"
          disabled={quizMutationPending}
          onClick={() => fileInput.current?.click()}
          className={`mt-5 flex w-full cursor-pointer flex-col items-center justify-center rounded-[18px] border border-dashed px-6 py-8 text-center transition-colors disabled:cursor-default disabled:opacity-60 ${
            dragging
              ? "border-ink-accent bg-highlighter/20"
              : "border-border bg-background/60 hover:border-foreground/35"
          }`}
        >
          <span className="inline-flex size-11 items-center justify-center rounded-full bg-secondary text-foreground">
            {selectedFile ? (
              <FileSpreadsheet className="size-5" />
            ) : (
              <Upload className="size-5" />
            )}
          </span>
          <span className="mt-3 text-[14.5px] font-semibold text-foreground">
            {selectedFile?.name ?? "Drop .csv file or browse"}
          </span>
          <span className="mt-1 text-[12.5px] text-muted-foreground">
            {selectedFile
              ? `${(selectedFile.size / 1024).toFixed(1)} KB`
              : "Max 5 MB · UTF-8 RFC 4180 CSV"}
          </span>
        </button>
      </div>

      {reading && (
        <p role="status" className="mt-3 text-sm">
          Reading CSV…
        </p>
      )}

      {parsedCsv && !parsedCsv.ok && (
        <div
          role="alert"
          className="mt-4 rounded-[16px] border border-incorrect/35 bg-incorrect/10 p-4"
        >
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-incorrect-foreground">
            <AlertCircle className="size-4 shrink-0" />
            <span>
              Validation failed ({parsedCsv.errors.length}{" "}
              {parsedCsv.errors.length === 1 ? "issue" : "issues"})
            </span>
          </div>
          <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-[12.5px] text-incorrect-foreground/90">
            {parsedCsv.errors.map((err, idx) => (
              <li key={idx}>• {err}</li>
            ))}
          </ul>
        </div>
      )}

      {parsedCsv && parsedCsv.ok && (
        <fieldset
          disabled={quizMutationPending}
          className="mt-5 min-w-0 space-y-5 rounded-[18px] border border-border bg-background/60 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-emerald-700 dark:text-[#7CD992]">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>
                {parsedCsv.questions.length} valid{" "}
                {parsedCsv.questions.length === 1 ? "question" : "questions"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground tabular-nums">
              {parsedCsv.typeCounts.map > 0 && (
                <span>{parsedCsv.typeCounts.map} map</span>
              )}
              {parsedCsv.typeCounts.statements > 0 && (
                <span>{parsedCsv.typeCounts.statements} statements</span>
              )}
              {parsedCsv.typeCounts.pairs > 0 && (
                <span>{parsedCsv.typeCounts.pairs} pairs</span>
              )}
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
              {resolvedSlugPreview && (
                <p className="mt-1 text-[11.5px] text-muted-foreground">
                  Slug: /quiz/{resolvedSlugPreview}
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
                  value={access ?? "draft"}
                  onChange={(e) => {
                    const value = e.target.value;
                    setAccess(
                      value === "free" || value === "paid" ? value : null,
                    );
                  }}
                  className="mt-1.5 h-10 w-full rounded-xl border border-border bg-card px-3 text-[14px] font-medium text-foreground focus:border-foreground focus:outline-none"
                >
                  <option value="draft">Draft (Hidden)</option>
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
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
              onClick={handleImportSubmit}
              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl bg-foreground px-5 text-[14px] font-semibold text-background transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
            >
              {uploading
                ? "Saving..."
                : access === null
                  ? "Save draft"
                  : "Publish quiz"}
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
