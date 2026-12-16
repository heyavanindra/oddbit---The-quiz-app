import { quizSettingsPatchSchema } from "@/features/admin/quiz-settings.schema";
import { requireAdminSession } from "@/features/auth/session";
import {
  deleteQuizById,
  updateQuizSettings,
} from "@/features/admin/server/quiz-repository";
import {
  adminQuizResponse,
  adminQuizWriteFailure,
} from "@/features/admin/server/quiz-responses";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdminSession(request.headers, [
    "update",
    "publish",
  ]);
  if (!guard.ok) return adminQuizResponse({ error: guard.error }, guard.status);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return adminQuizResponse({ error: "Send valid JSON quiz settings." }, 400);
  }

  const patch = quizSettingsPatchSchema.safeParse(body);
  if (!patch.success) {
    return adminQuizResponse({ error: patch.error.issues[0].message }, 400);
  }

  const { id } = await context.params;
  try {
    const quiz = await updateQuizSettings(id, patch.data);
    if (!quiz) return adminQuizResponse({ error: "Quiz not found." }, 404);
    return adminQuizResponse({ quiz });
  } catch (error) {
    return adminQuizWriteFailure(error, "Could not update quiz. Try again.");
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdminSession(request.headers, ["delete"]);
  if (!guard.ok) return adminQuizResponse({ error: guard.error }, guard.status);

  const { id } = await context.params;
  try {
    if (!(await deleteQuizById(id))) {
      return adminQuizResponse({ error: "Quiz not found." }, 404);
    }
    return adminQuizResponse({ deleted: true });
  } catch (error) {
    return adminQuizWriteFailure(error, "Could not delete quiz. Try again.");
  }
}
