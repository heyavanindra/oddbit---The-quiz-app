import { z } from "zod";
import { requireAdminSession } from "@/features/auth/session";
import { quizImportSchema } from "@/features/admin/quiz-settings.schema";
import { MAX_CSV_BYTES } from "@/features/quiz/csv/constants";
import { parseQuizCsv } from "@/features/quiz/csv/parse";
import { slugifyQuizName } from "@/features/quiz/slug";
import { upsertQuizFromCsv } from "@/features/admin/server/quiz-repository";
import {
  adminQuizResponse,
  adminQuizWriteFailure,
} from "@/features/admin/server/quiz-responses";

import { readImportBody } from "@/features/admin/server/read-quiz-import";

export async function POST(request: Request) {
  const guard = await requireAdminSession(request.headers, ["create"]);
  if (!guard.ok) return adminQuizResponse({ error: guard.error }, guard.status);

  let body: unknown;
  try {
    body = await readImportBody(request);
  } catch (error) {
    const issue =
      error instanceof z.ZodError ? error.issues[0]?.message : undefined;
    return adminQuizResponse(
      { error: issue ?? "Could not read the import request." },
      400,
    );
  }

  const input = quizImportSchema.safeParse(body);
  if (!input.success) {
    return adminQuizResponse({ error: input.error.issues[0].message }, 400);
  }

  const { csv, name, coverImage, access, timeLimitMinutes } = input.data;
  if (Buffer.byteLength(csv, "utf8") > MAX_CSV_BYTES) {
    return adminQuizResponse({ error: "CSV payload exceeds 5 MB limit." }, 400);
  }

  const parsed = parseQuizCsv(csv);
  if (!parsed.ok) {
    return adminQuizResponse(
      { error: "CSV validation failed.", errors: parsed.errors },
      400,
    );
  }

  const finalName = name || parsed.name;
  try {
    const quiz = await upsertQuizFromCsv({
      slug: slugifyQuizName(finalName) || parsed.slug,
      name: finalName,
      coverImage: coverImage ?? null,
      access: access ?? null,
      timeLimitMinutes: timeLimitMinutes ?? null,
      createdBy: guard.session.user.id,
      questions: parsed.questions,
    });

    return adminQuizResponse({ quiz }, 201);
  } catch (error) {
    return adminQuizWriteFailure(error, "Could not import quiz. Try again.");
  }
}
