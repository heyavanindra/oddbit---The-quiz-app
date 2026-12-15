import { NextResponse } from "next/server";
import { getQuizAccessContext, requireAdminSession } from "@/lib/auth-session";
import {
  listAllQuizzesForAdmin,
  listPublicQuizzes,
} from "@/lib/quiz-repository";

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

    const sets = await listAllQuizzesForAdmin();
    return NextResponse.json({ sets }, { headers: NO_STORE_HEADERS });
  }

  const access = await getQuizAccessContext(request.headers);
  const sets = await listPublicQuizzes(access);

  return NextResponse.json({ sets }, { headers: NO_STORE_HEADERS });
}
