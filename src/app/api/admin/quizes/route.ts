import { NextResponse } from "next/server";
import { requireAdminSession } from "@/features/auth/session";
import { listAllQuizzesForAdmin } from "@/features/admin/server/quiz-repository";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET(request: Request) {
  const guard = await requireAdminSession(request.headers, ["read"]);
  if (!guard.ok) {
    return NextResponse.json(
      { error: guard.error },
      { status: guard.status, headers: NO_STORE_HEADERS },
    );
  }

  const quizes = await listAllQuizzesForAdmin();
  return NextResponse.json({ quizes }, { headers: NO_STORE_HEADERS });
}
