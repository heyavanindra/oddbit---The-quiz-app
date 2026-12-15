import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth-session";
import { parseQuizCsv, slugifyQuizName } from "@/lib/quiz-csv";
import { upsertQuizFromCsv } from "@/lib/quiz-repository";
import type { SetAccess } from "@/lib/quiz-types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const MAX_CSV_BYTES = 5 * 1024 * 1024;

function parseAccess(raw: unknown): SetAccess {
  if (raw === "free" || raw === "paid") return raw;
  return null;
}

function parseTimeLimit(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : null;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
  }
  return null;
}

export async function POST(request: Request) {
  const guard = await requireAdminSession(request.headers, ["create"]);
  if (!guard.ok) {
    return NextResponse.json(
      { error: guard.error },
      { status: guard.status, headers: NO_STORE_HEADERS }
    );
  }

  try {
    let csvText = "";
    let overrideName: string | null = null;
    let coverImage: string | null = null;
    let access: SetAccess = null;
    let timeLimitMinutes: number | null = null;

    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Missing CSV file." },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      if (file.size > MAX_CSV_BYTES) {
        return NextResponse.json(
          { error: "CSV file exceeds 5 MB limit." },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      csvText = await file.text();
      const rawName = formData.get("name");
      overrideName =
        typeof rawName === "string" && rawName.trim() ? rawName.trim() : null;
      const rawCover = formData.get("coverImage");
      coverImage =
        typeof rawCover === "string" && rawCover.trim()
          ? rawCover.trim()
          : null;
      access = parseAccess(formData.get("access"));
      timeLimitMinutes = parseTimeLimit(formData.get("timeLimitMinutes"));
    } else {
      const body = (await request.json()) as Record<string, unknown>;
      if (typeof body?.csv !== "string" || !body.csv.trim()) {
        return NextResponse.json(
          { error: "Missing CSV payload." },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      if (Buffer.byteLength(body.csv, "utf8") > MAX_CSV_BYTES) {
        return NextResponse.json(
          { error: "CSV payload exceeds 5 MB limit." },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      csvText = body.csv;
      overrideName =
        typeof body.name === "string" && body.name.trim()
          ? body.name.trim()
          : null;
      coverImage =
        typeof body.coverImage === "string" && body.coverImage.trim()
          ? body.coverImage.trim()
          : null;
      access = parseAccess(body.access);
      timeLimitMinutes = parseTimeLimit(body.timeLimitMinutes);
    }

    const parsed = parseQuizCsv(csvText);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: "CSV validation failed.", errors: parsed.errors },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const finalName = overrideName ?? parsed.name;
    const finalSlug = slugifyQuizName(finalName) || parsed.slug;

    const quiz = await upsertQuizFromCsv({
      slug: finalSlug,
      name: finalName,
      coverImage,
      access,
      timeLimitMinutes,
      createdBy: guard.session.user.id,
      questions: parsed.questions,
    });

    return NextResponse.json({ quiz }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to import quiz.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
