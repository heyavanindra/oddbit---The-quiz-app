import { NextResponse } from "next/server";
import { getQuizAccessContext } from "@/lib/auth-session";
import { getPublicQuizFromDb } from "@/lib/quiz-repository";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const access = await getQuizAccessContext(request.headers);
  const quiz = await getPublicQuizFromDb(slug, access);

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
