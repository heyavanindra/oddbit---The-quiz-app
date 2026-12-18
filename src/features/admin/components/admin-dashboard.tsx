"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { LogOut, Moon, Sun } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useTheme } from "@/lib/preferences/use-theme";
import type {
  AdminQuizSetSummary,
  AdminUserSummary,
} from "@/schema/admin/types";
import type { QuizImport } from "@/schema/quiz/quiz-import.schema";
import { AdminUsersPanel } from "./admin-users-panel";
import { QuizImportCard } from "./quiz-import-card";
import { QuizManagementRow } from "./quiz-management-row";

export function AdminDashboard({
  initialQuizzes,
  initialUsers,
  onExit,
}: {
  initialQuizzes: AdminQuizSetSummary[];
  initialUsers: AdminUserSummary[];
  onExit: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"quizzes" | "users">("quizzes");
  const [quizzes, setQuizzes] = useState(initialQuizzes);
  function handleImported(quiz: QuizImport) {
    const imported = {
      slug: quiz.slug,
      name: quiz.name,
      cover_image: quiz.coverImage ?? null,
      access: quiz.access ?? null,
      time_limit_minutes: quiz.timeLimitMinutes ?? null,
      questionCount: quiz.questions.length,
    };
    setQuizzes((previous) => [
      imported,
      ...previous.filter((quiz) => quiz.slug !== imported.slug),
    ]);
  }

  function handleUpdated(updated: AdminQuizSetSummary) {
    setQuizzes((previous) =>
      previous.map((quiz) => (quiz.slug === updated.slug ? updated : quiz)),
    );
  }

  function handleDeleted(slug: string) {
    setQuizzes((previous) => previous.filter((quiz) => quiz.slug !== slug));
  }

  return (
    <AdminDashboardFrame preview onExit={onExit}>
      <nav
        aria-label="Admin sections"
        className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1"
      >
        <button
          type="button"
          aria-pressed={activeTab === "quizzes"}
          onClick={() => setActiveTab("quizzes")}
          className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors ${
            activeTab === "quizzes"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Quizzes</span>
          <span className="text-[12px] opacity-75 tabular-nums">
            {quizzes.length}
          </span>
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "users"}
          onClick={() => setActiveTab("users")}
          className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors ${
            activeTab === "users"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Users</span>
          <span className="text-[12px] opacity-75 tabular-nums">
            {initialUsers.length}
          </span>
        </button>
      </nav>

      <div hidden={activeTab !== "users"}>
        <AdminUsersPanel initialUsers={initialUsers} />
      </div>

      <div hidden={activeTab !== "quizzes"} className="space-y-8">
        <p role="status" className="text-[13px] text-muted-foreground">
          Changes in this preview reset when you leave the dashboard.
        </p>
        <QuizImportCard preview onSave={handleImported} />

        <section>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[20px] font-bold tracking-[-0.02em]">
              Quizzes
            </h2>
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {quizzes.length} total
            </span>
          </div>

          {quizzes.length === 0 ? (
            <div className="mt-4 rounded-[20px] border border-border bg-card p-6 text-[14px] text-muted-foreground">
              No quizzes yet. Upload a JSON file to create one.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {quizzes.map((quiz) => (
                <QuizManagementRow
                  key={JSON.stringify([
                    quiz.slug,
                    quiz.access,
                    quiz.time_limit_minutes,
                    quiz.cover_image,
                  ])}
                  quiz={quiz}
                  onUpdated={handleUpdated}
                  onDeleted={handleDeleted}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminDashboardFrame>
  );
}

export function AdminDashboardFrame({
  children,
  preview = false,
  onExit,
  exitPending = false,
}: {
  children: ReactNode;
  preview?: boolean;
  onExit: () => void;
  exitPending?: boolean;
}) {
  const [theme, setTheme] = useTheme();

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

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
            {preview && (
              <span className="hidden text-[13px] text-muted-foreground sm:inline">
                Preview
              </span>
            )}

            <Link
              href="/quizes"
              className="inline-flex h-9 items-center rounded-full border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary"
            >
              Quizzes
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
              onClick={onExit}
              disabled={exitPending}
              aria-label={preview ? "Exit preview" : "Sign out"}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground active:scale-95 disabled:opacity-50"
            >
              <LogOut className="size-[15px]" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1040px] flex-1 space-y-8 px-4 pt-8 pb-16 sm:px-6 sm:pt-10">
        {children}
      </main>
    </div>
  );
}
