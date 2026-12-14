import { NextResponse } from "next/server";
import { getPublicPracticeQuiz } from "@/lib/practice-repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const quiz = getPublicPracticeQuiz(slug, { hasPaidAccess: false });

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
