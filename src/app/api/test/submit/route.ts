import { NextResponse } from "next/server";
import { gradePracticeTest } from "@/lib/test-repository";
import type { SubmitTestRequest } from "@/lib/test-types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<SubmitTestRequest>;
    const answers =
      body && typeof body.answers === "object" && body.answers !== null
        ? (body.answers as Record<string, string | null>)
        : {};
    const elapsedSeconds =
      typeof body?.elapsedSeconds === "number" ? body.elapsedSeconds : 0;

    // Future: verify Supabase auth + persist attempt row server-side
    const graded = gradePracticeTest(answers, elapsedSeconds, {
      hasPaidAccess: false,
    });

    return NextResponse.json(graded, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid submission payload." },
      { status: 400 }
    );
  }
}
