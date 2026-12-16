import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/auth-schema";

export function isSuperAdminEmail(email: string | null | undefined): boolean {
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configured || !email) return false;
  return email.trim().toLowerCase() === configured;
}

export const protectAdministrators = createAuthMiddleware(async (ctx) => {
  if (ctx.path === "/admin/ban-user" || ctx.path === "/admin/remove-user") {
    const body = ctx.body as { userId?: string } | undefined;
    if (!body?.userId) return;

    const [target] = await db
      .select({ id: schema.user.id, email: schema.user.email })
      .from(schema.user)
      .where(eq(schema.user.id, body.userId))
      .limit(1);

    if (target && isSuperAdminEmail(target.email)) {
      throw new APIError("BAD_REQUEST", {
        message: "Cannot ban or remove the super admin.",
      });
    }
    return;
  }

  if (ctx.path !== "/admin/set-role") return;

  const body = ctx.body as
    { userId?: string; role?: string | string[] } | undefined;
  if (!body?.userId) return;

  const nextRole = Array.isArray(body.role)
    ? body.role.join(",")
    : String(body.role ?? "");
  if (nextRole === "admin") return;

  const [target] = await db
    .select({
      id: schema.user.id,
      email: schema.user.email,
      role: schema.user.role,
    })
    .from(schema.user)
    .where(eq(schema.user.id, body.userId))
    .limit(1);

  if (!target) return;

  if (isSuperAdminEmail(target.email)) {
    throw new APIError("BAD_REQUEST", {
      message: "Cannot demote the super admin.",
    });
  }

  if (target.role !== "admin") return;

  const session = await getSessionFromCtx(ctx);
  if (session?.user.id === body.userId) {
    throw new APIError("BAD_REQUEST", {
      message: "You cannot demote yourself.",
    });
  }

  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.user)
    .where(eq(schema.user.role, "admin"));

  if ((row?.count ?? 0) <= 1) {
    throw new APIError("BAD_REQUEST", {
      message: "Cannot demote the last remaining admin.",
    });
  }
});
