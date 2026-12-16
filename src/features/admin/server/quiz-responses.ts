import { NextResponse } from "next/server";
import { QuizSettingsError } from "@/features/admin/quiz-settings";

export function adminQuizResponse(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function adminQuizWriteFailure(error: unknown, message: string) {
  if (error instanceof QuizSettingsError) {
    return adminQuizResponse({ error: error.message }, 400);
  }

  console.error(message, error);
  return adminQuizResponse({ error: message }, 503);
}
