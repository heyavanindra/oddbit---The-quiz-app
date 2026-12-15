import { NextResponse } from "next/server";
import { getQuizAccessContext } from "@/lib/auth-session";
import { getPublicPracticeQuiz } from "@/lib/practice-repository";
import type { PublicPracticeQuiz } from "@/lib/quiz-types";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const access = await getQuizAccessContext(request.headers);

  let quiz: PublicPracticeQuiz | null = null;
  try {
    const { getPublicQuizFromDb } = await import("@/lib/quiz-repository");
    quiz = await getPublicQuizFromDb(slug, access);
  } catch {
    // Fallback to static JSON when SQLite is unavailable
  }

  if (!quiz) {
    quiz = getPublicPracticeQuiz(slug, access);
  }

  if (!quiz) {
    return NextResponse.json(
      { error: "Quiz not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(quiz, {
    headers: { "Cache-Control": "no-store" },
  });
}
