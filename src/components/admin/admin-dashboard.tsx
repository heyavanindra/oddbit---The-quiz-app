"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileSpreadsheet,
  LogOut,
  Moon,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { signOut } from "@/lib/auth-client";
import { useTheme } from "@/lib/use-theme";
import {
  COVER_ILLUSTRATIONS,
  resolveCoverIllustration,
} from "@/lib/illustrations";
import {
  parseQuizCsv,
  slugifyQuizName,
  type ParseQuizCsvResult,
} from "@/lib/quiz-csv";
import type { AdminQuizSetSummary } from "@/lib/quiz-repository";
import type { SetAccess } from "@/lib/quiz-types";
import {
  AdminUsersPanel,
  type AdminUserSummary,
} from "@/components/admin/admin-users-panel";

function formatAccessLabel(access: SetAccess): string {
  if (access === "free") return "Free";
  if (access === "paid") return "Paid";
  return "Draft";
}

function QuizManagementRow({
  quiz,
  onUpdated,
  onDeleted,
}: {
  quiz: AdminQuizSetSummary;
  onUpdated: (updated: AdminQuizSetSummary) => void;
  onDeleted: (id: string) => void;
}) {
  const [access, setAccess] = useState<SetAccess>(quiz.access);
  const [timeLimit, setTimeLimit] = useState<string>(
    quiz.time_limit_minutes ? String(quiz.time_limit_minutes) : "14"
  );
  const [coverImage, setCoverImage] = useState<string>(
    quiz.cover_image ?? COVER_ILLUSTRATIONS[0].src
  );
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);

  const cover = resolveCoverIllustration(coverImage, quiz.slug);
  const parsedTime = Number(timeLimit);
  const isDirty =
    access !== quiz.access ||
    (quiz.time_limit_minutes ?? null) !==
      (Number.isFinite(parsedTime) && parsedTime > 0
        ? Math.round(parsedTime)
        : null) ||
    (quiz.cover_image ?? COVER_ILLUSTRATIONS[0].src) !== coverImage;

  const handleSave = async () => {
    setRowError(null);
    const nextTime =
      Number.isFinite(parsedTime) && parsedTime > 0
        ? Math.round(parsedTime)
        : null;

    if (access !== null && (!nextTime || nextTime <= 0)) {
      setRowError("Enter a time limit > 0 min before publishing.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/quizes/${quiz.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          access,
          timeLimitMinutes: nextTime,
          coverImage,
        }),
      });
      const data = (await res.json()) as {
        quiz?: AdminQuizSetSummary;
        error?: string;
      };
      if (!res.ok || !data.quiz) {
        setRowError(data.error || "Could not update quiz.");
        return;
      }
      onUpdated(data.quiz);
    } catch {
      setRowError("Could not update quiz.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setRowError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/quizes/${quiz.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setRowError(data.error || "Could not delete quiz.");
        setDeleting(false);
        return;
      }
      onDeleted(quiz.id);
    } catch {
      setRowError("Could not delete quiz.");
      setDeleting(false);
    }
  };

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

        <div className="flex flex-wrap items-center gap-2">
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
              max={300}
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
              const v = e.target.value;
              setAccess(v === "free" || v === "paid" ? v : null);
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
              disabled={saving}
              onClick={handleSave}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-foreground px-3.5 text-[13px] font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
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
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-incorrect px-3 text-[12.5px] font-semibold text-white disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm"}
              </button>
              <button
                type="button"
                disabled={deleting}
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
        </div>
      </div>

      {rowError && (
        <p className="mt-2.5 text-[12.5px] font-medium text-incorrect-foreground">
          {rowError}
        </p>
      )}
    </div>
  );
}

export function AdminDashboard({
  adminEmail,
  currentAdminId,
  initialQuizes,
  initialUsers,
}: {
  adminEmail: string;
  currentAdminId: string;
  initialQuizes: AdminQuizSetSummary[];
  initialUsers: AdminUserSummary[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [theme, setTheme] = useTheme();
  const [activeTab, setActiveTab] = useState<"quizes" | "users">("quizes");
  const [quizes, setQuizes] = useState<AdminQuizSetSummary[]>(initialQuizes);
  const [usersCount, setUsersCount] = useState<number>(initialUsers.length);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedCsv, setParsedCsv] = useState<ParseQuizCsvResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const [showFormat, setShowFormat] = useState(false);

  const [quizName, setQuizName] = useState("");
  const [coverImage, setCoverImage] = useState<string>(
    COVER_ILLUSTRATIONS[0].src
  );
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<string>("14");
  const [access, setAccess] = useState<SetAccess>("free");

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const handleSignOut = async () => {
    await signOut();
    router.refresh();
  };

  const handleFilePicked = async (file: File) => {
    setUploadError(null);
    setUploadSuccess(null);
    setSelectedFile(file);

    const text = await file.text();
    const parsed = parseQuizCsv(text);
    setParsedCsv(parsed);

    if (parsed.ok) {
      setQuizName(parsed.name);
    }
  };

  const onFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFilePicked(file);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFilePicked(file);
    }
  };

  const handleImportSubmit = async () => {
    if (!selectedFile || !parsedCsv || !parsedCsv.ok || uploading) return;

    setUploadError(null);
    setUploadSuccess(null);

    const trimmedName = quizName.trim() || parsedCsv.name;
    const parsedTime = Number(timeLimitMinutes);
    const validTime =
      Number.isFinite(parsedTime) && parsedTime > 0
        ? Math.round(parsedTime)
        : null;

    if (access !== null && !validTime) {
      setUploadError(
        "Enter a positive time limit (minutes) before publishing."
      );
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("name", trimmedName);
      formData.append("coverImage", coverImage);
      formData.append("access", access ?? "");
      if (validTime) {
        formData.append("timeLimitMinutes", String(validTime));
      }

      const res = await fetch("/api/admin/quizes/import", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        quiz?: AdminQuizSetSummary;
        error?: string;
        errors?: string[];
      };

      if (!res.ok || !data.quiz) {
        if (Array.isArray(data.errors) && data.errors.length > 0) {
          setParsedCsv({ ok: false, errors: data.errors });
        }
        setUploadError(data.error || "Could not import CSV.");
        return;
      }

      const importedQuiz = data.quiz;
      setQuizes((prev) => [
        importedQuiz,
        ...prev.filter((item) => item.id !== importedQuiz.id),
      ]);
      setUploadSuccess(
        `Saved "${importedQuiz.name}" (${importedQuiz.questionCount} questions) as ${formatAccessLabel(importedQuiz.access)}.`
      );
      setSelectedFile(null);
      setParsedCsv(null);
      setQuizName("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch {
      setUploadError("Could not import CSV.");
    } finally {
      setUploading(false);
    }
  };

  const resolvedSlugPreview = quizName.trim()
    ? slugifyQuizName(quizName)
    : parsedCsv?.ok
      ? parsedCsv.slug
      : "";

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1040px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Home"
              className="inline-flex items-center rounded-lg"
            >
              <Logo aria-hidden />
            </Link>
            <span className="inline-flex h-5 items-center rounded-full bg-secondary px-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-[13px] text-muted-foreground sm:inline">
              {adminEmail}
            </span>

            <Link
              href="/quizes"
              className="inline-flex h-9 items-center rounded-full border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary"
            >
              Quizes
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95"
            >
              {theme === "dark" ? (
                <Sun className="size-[15px]" strokeWidth={2} />
              ) : (
                <Moon className="size-[15px]" strokeWidth={2} />
              )}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground active:scale-95"
            >
              <LogOut className="size-[15px]" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1040px] flex-1 space-y-8 px-4 pt-8 pb-16 sm:px-6 sm:pt-10">
        <nav
          aria-label="Admin sections"
          className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1"
        >
          <button
            type="button"
            onClick={() => setActiveTab("quizes")}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors ${
              activeTab === "quizes"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Quizes</span>
            <span className="text-[12px] opacity-75 tabular-nums">
              {quizes.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors ${
              activeTab === "users"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Users</span>
            <span className="text-[12px] opacity-75 tabular-nums">
              {usersCount}
            </span>
          </button>
        </nav>

        {activeTab === "users" ? (
          <AdminUsersPanel
            currentAdminId={currentAdminId}
            initialUsers={initialUsers}
            onUsersCountChange={setUsersCount}
          />
        ) : (
          <>
            {/* Upload & Publish CSV Card */}
        <section className="rounded-[24px] border border-border bg-card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[24px] font-bold tracking-[-0.025em]">
                Upload CSV
              </h1>
              <p className="mt-1 text-[13.5px] text-muted-foreground">
                Validate questions, pick a cover illustration, and publish to
                SQLite.
              </p>
            </div>

            <button
              type="button"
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
                option_c, option_d, correct_option (e.g. B or A,C), explanation,
                source_url
              </code>
            </div>
          )}

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-[18px] border border-dashed px-6 py-8 text-center transition-colors ${
              dragging
                ? "border-ink-accent bg-highlighter/20"
                : "border-border bg-background/60 hover:border-foreground/35"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={onFileInputChange}
              className="hidden"
            />
            <div className="inline-flex size-11 items-center justify-center rounded-full bg-secondary text-foreground">
              {selectedFile ? (
                <FileSpreadsheet className="size-5" />
              ) : (
                <Upload className="size-5" />
              )}
            </div>
            <p className="mt-3 text-[14.5px] font-semibold text-foreground">
              {selectedFile ? selectedFile.name : "Drop .csv file or browse"}
            </p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {selectedFile
                ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                : "Max 5 MB · UTF-8 RFC 4180 CSV"}
            </p>
          </div>

          {/* Validation Errors */}
          {parsedCsv && !parsedCsv.ok && (
            <div className="mt-4 rounded-[16px] border border-incorrect/35 bg-incorrect/10 p-4">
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

          {/* Valid Preview + Quiz Settings */}
          {parsedCsv && parsedCsv.ok && (
            <div className="mt-5 space-y-5 rounded-[18px] border border-border bg-background/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-emerald-700 dark:text-[#7CD992]">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>
                    {parsedCsv.questions.length} valid{" "}
                    {parsedCsv.questions.length === 1
                      ? "question"
                      : "questions"}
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
                      max={300}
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
                        const v = e.target.value;
                        setAccess(v === "free" || v === "paid" ? v : null);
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

              {/* Cover Illustration Picker */}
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
                  disabled={uploading}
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
            </div>
          )}

          {uploadError && (
            <p className="mt-3 text-[13px] font-medium text-incorrect-foreground">
              {uploadError}
            </p>
          )}

          {uploadSuccess && (
            <p className="mt-3 text-[13px] font-medium text-emerald-700 dark:text-[#7CD992]">
              {uploadSuccess}
            </p>
          )}
        </section>

        {/* Saved Quizes Section */}
        <section>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[20px] font-bold tracking-[-0.02em]">
              Quizes
            </h2>
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {quizes.length} total
            </span>
          </div>

          {quizes.length === 0 ? (
            <div className="mt-4 rounded-[20px] border border-border bg-card p-6 text-[14px] text-muted-foreground">
              No quizes in database yet. Upload a CSV above to create one.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {quizes.map((q) => (
                <QuizManagementRow
                  key={q.id}
                  quiz={q}
                  onUpdated={(updated) =>
                    setQuizes((prev) =>
                      prev.map((item) =>
                        item.id === updated.id ? updated : item
                      )
                    )
                  }
                  onDeleted={(deletedId) =>
                    setQuizes((prev) =>
                      prev.filter((item) => item.id !== deletedId)
                    )
                  }
                />
              ))}
            </div>
          )}
        </section>
          </>
        )}
      </main>
    </div>
  );
}
