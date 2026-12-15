import { NextResponse } from "next/server";
import { getQuizAccessContext } from "@/lib/auth-session";
import { gradeQuizFromDb } from "@/lib/quiz-repository";
import type { SubmitQuizRequest } from "@/lib/quiz-types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<SubmitQuizRequest>;
    const quizId = typeof body?.quizId === "string" ? body.quizId.trim() : "";
    if (!quizId) {
      return NextResponse.json(
        { error: "Missing quizId." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const answers =
      body && typeof body.answers === "object" && body.answers !== null
        ? (body.answers as Record<string, string | null>)
        : {};
    const elapsedSeconds =
      typeof body?.elapsedSeconds === "number" ? body.elapsedSeconds : 0;

    const access = await getQuizAccessContext(request.headers);
    const graded = await gradeQuizFromDb(quizId, answers, elapsedSeconds, access);

    if (!graded) {
      return NextResponse.json(
        { error: "Quiz not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(graded, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid submission payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}
