import { NextResponse } from "next/server";
import { getQuizAccessContext, requireAdminSession } from "@/lib/auth-session";
import { listPublicPracticeSets } from "@/lib/practice-repository";
import type { PublicPracticeSetSummary } from "@/lib/quiz-types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");

  if (scope === "admin") {
    const guard = await requireAdminSession(request.headers);
    if (!guard.ok) {
      return NextResponse.json(
        { error: guard.error },
        { status: guard.status, headers: NO_STORE_HEADERS }
      );
    }

    const { listAllQuizzesForAdmin } = await import("@/lib/quiz-repository");
    const sets = await listAllQuizzesForAdmin();
    return NextResponse.json({ sets }, { headers: NO_STORE_HEADERS });
  }

  const access = await getQuizAccessContext(request.headers);
  let dbSets: PublicPracticeSetSummary[] = [];
  try {
    const { listPublicQuizzes } = await import("@/lib/quiz-repository");
    dbSets = await listPublicQuizzes(access);
  } catch {
    // Fallback to static JSON sets when SQLite is unavailable
  }

  const jsonSets = listPublicPracticeSets(access);
  const seenSlugs = new Set(dbSets.map((s) => s.slug));
  const sets = [...dbSets, ...jsonSets.filter((s) => !seenSlugs.has(s.slug))];

  return NextResponse.json({ sets }, { headers: NO_STORE_HEADERS });
}
