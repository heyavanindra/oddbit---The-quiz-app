import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listPublicPracticeSets } from "@/lib/practice-repository";
import {
  listAllQuizzesForAdmin,
  listPublicQuizzes,
} from "@/lib/quiz-repository";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");

  if (scope === "admin") {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const sets = await listAllQuizzesForAdmin();
    return NextResponse.json({ sets }, { headers: NO_STORE_HEADERS });
  }

  try {
    const dbSets = await listPublicQuizzes({ hasPaidAccess: false });
    if (dbSets.length > 0) {
      return NextResponse.json({ sets: dbSets }, { headers: NO_STORE_HEADERS });
    }
  } catch {
    // Fallback to static JSON sets when SQLite is unavailable (e.g. serverless)
  }

  const sets = listPublicPracticeSets({ hasPaidAccess: false });
  return NextResponse.json({ sets }, { headers: NO_STORE_HEADERS });
}
