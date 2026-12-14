import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  listAllQuizzesForAdmin,
  listPublicPracticeSets,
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

  const dbSets = await listPublicQuizzes({ hasPaidAccess: false });
  const sets =
    dbSets.length > 0
      ? dbSets
      : listPublicPracticeSets({ hasPaidAccess: false });
  return NextResponse.json({ sets }, { headers: NO_STORE_HEADERS });
}
