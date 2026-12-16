import { headers } from "next/headers";
import { auth } from "./server";
import type {
  AdminSessionResult,
  QuizPermissionAction,
  Session,
} from "./types";
import type { QuizAccessContext } from "@/features/quiz/types";

export async function getOptionalSession(
  requestHeaders?: Headers,
  options?: { disableCookieCache?: boolean },
): Promise<Session | null> {
  try {
    const hdrs = requestHeaders ?? (await headers());
    const cookieHeader = hdrs.get("cookie") ?? "";
    if (!cookieHeader.includes("better-auth.session_token")) {
      return null;
    }
    return await auth.api.getSession({
      headers: hdrs,
      query: options?.disableCookieCache
        ? { disableCookieCache: true }
        : undefined,
    });
  } catch {
    return null;
  }
}

/**
 * Resolves quiz access from the current Better Auth session.
 * Unauthenticated or banned users only see free quizzes (`hasPaidAccess: false`).
 */
export async function getQuizAccessContext(
  requestHeaders?: Headers,
): Promise<QuizAccessContext> {
  const session = await getOptionalSession(requestHeaders);
  if (!session || session.user.banned) {
    return { userId: null, hasPaidAccess: false };
  }

  return {
    userId: session.user.id,
    hasPaidAccess: true,
  };
}

const DEFAULT_ADMIN_QUIZ_PERMISSIONS: QuizPermissionAction[] = [
  "create",
  "update",
  "delete",
  "publish",
];

/**
 * Verifies an authenticated, non-banned admin session and Better Auth RBAC permissions.
 */
export async function requireAdminSession(
  requestHeaders?: Headers,
  requiredQuizPermissions: QuizPermissionAction[] = DEFAULT_ADMIN_QUIZ_PERMISSIONS,
): Promise<AdminSessionResult> {
  const session = await getOptionalSession(requestHeaders, {
    disableCookieCache: true,
  });
  if (!session) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  if (session.user.banned || session.user.role !== "admin") {
    return { ok: false, status: 403, error: "Forbidden" };
  }

  const perm = await auth.api.userHasPermission({
    body: {
      userId: session.user.id,
      permissions: {
        quiz: requiredQuizPermissions,
      },
    },
  });
  if (!perm.success) {
    return { ok: false, status: 403, error: "Forbidden" };
  }

  return { ok: true, session };
}
