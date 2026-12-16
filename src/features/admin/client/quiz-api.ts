import type { AdminQuizSetSummary, QuizSettingsPatch } from "../types";

export class CsvImportError extends Error {
  constructor(
    message: string,
    readonly issues?: string[],
  ) {
    super(message);
  }
}

export async function importCsv(body: FormData): Promise<AdminQuizSetSummary> {
  const response = await fetch("/api/admin/quizes/import", {
    method: "POST",
    body,
  });
  const data = (await response.json()) as {
    quiz?: AdminQuizSetSummary;
    error?: string;
    errors?: string[];
  };

  if (!response.ok || !data.quiz) {
    const issues = Array.isArray(data.errors) ? data.errors : undefined;
    throw new CsvImportError(data.error || "Could not import CSV.", issues);
  }

  return data.quiz;
}

export class QuizMutationError extends Error {}

function quizEndpoint(id: string) {
  return `/api/admin/quizes/${encodeURIComponent(id)}`;
}

export async function saveQuizSettings(id: string, patch: QuizSettingsPatch) {
  const response = await fetch(quizEndpoint(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const data = (await response.json()) as {
    quiz?: AdminQuizSetSummary;
    error?: string;
  };
  if (!response.ok || !data.quiz) {
    throw new QuizMutationError(data.error || "Could not update quiz.");
  }
  return data.quiz;
}

export async function removeQuiz(id: string) {
  const response = await fetch(quizEndpoint(id), { method: "DELETE" });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new QuizMutationError(data.error || "Could not delete quiz.");
  }
}
