import { headers } from "next/headers";
import { auth, type Session } from "@/lib/auth";
import type { QuizPermissionAction } from "@/lib/permissions";
import type { AccessContext } from "@/lib/practice-repository";

export async function getOptionalSession(
  requestHeaders?: Headers,
  options?: { disableCookieCache?: boolean }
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
  requestHeaders?: Headers
): Promise<AccessContext> {
  const session = await getOptionalSession(requestHeaders);
  if (!session || session.user.banned) {
    return { userId: null, hasPaidAccess: false };
  }

  return {
    userId: session.user.id,
    hasPaidAccess: true,
  };
}

export type AdminSessionResult =
  | { ok: true; session: Session }
  | { ok: false; status: 401 | 403; error: string };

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
  requiredQuizPermissions: QuizPermissionAction[] = DEFAULT_ADMIN_QUIZ_PERMISSIONS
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
