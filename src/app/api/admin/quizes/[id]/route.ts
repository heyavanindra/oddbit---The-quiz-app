import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth-session";
import {
  deleteQuizById,
  updateQuizSettings,
  type UpdateQuizSettingsPatch,
} from "@/lib/quiz-repository";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession(request.headers, [
    "update",
    "publish",
  ]);
  if (!guard.ok) {
    return NextResponse.json(
      { error: guard.error },
      { status: guard.status, headers: NO_STORE_HEADERS }
    );
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const patch: UpdateQuizSettingsPatch = {};

    if (typeof body.name === "string") {
      patch.name = body.name;
    }
    if (body.coverImage === null || typeof body.coverImage === "string") {
      patch.coverImage =
        typeof body.coverImage === "string" && body.coverImage.trim()
          ? body.coverImage.trim()
          : null;
    }
    if (
      body.access === null ||
      body.access === "free" ||
      body.access === "paid"
    ) {
      patch.access = body.access;
    }
    if (
      body.timeLimitMinutes === null ||
      typeof body.timeLimitMinutes === "number"
    ) {
      patch.timeLimitMinutes = body.timeLimitMinutes;
    }

    const updated = await updateQuizSettings(id, patch);
    if (!updated) {
      return NextResponse.json(
        { error: "Quiz not found." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json({ quiz: updated }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update quiz.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession(request.headers, ["delete"]);
  if (!guard.ok) {
    return NextResponse.json(
      { error: guard.error },
      { status: guard.status, headers: NO_STORE_HEADERS }
    );
  }

  const { id } = await context.params;
  const deleted = await deleteQuizById(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Quiz not found." },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json({ deleted: true }, { headers: NO_STORE_HEADERS });
}
