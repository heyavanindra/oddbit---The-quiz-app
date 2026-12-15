import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/auth-schema";
import { ac, roles } from "@/lib/permissions";

function isSuperAdminEmail(email: string | null | undefined): boolean {
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configured || !email) return false;
  return email.trim().toLowerCase() === configured;
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema,
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
      strategy: "compact",
    },
  },
  rateLimit: {
    enabled: process.env.NODE_ENV === "production",
    window: 10,
    max: 100,
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (isSuperAdminEmail(user.email)) {
            return { data: { ...user, role: "admin" } };
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const [u] = await db
            .select({
              id: schema.user.id,
              email: schema.user.email,
              role: schema.user.role,
              banned: schema.user.banned,
            })
            .from(schema.user)
            .where(eq(schema.user.id, session.userId))
            .limit(1);

          if (u && isSuperAdminEmail(u.email) && (u.role !== "admin" || u.banned)) {
            await db
              .update(schema.user)
              .set({ role: "admin", banned: false })
              .where(eq(schema.user.id, u.id));
          }
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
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
        | { userId?: string; role?: string | string[] }
        | undefined;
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
    }),
  },
  plugins: [
    admin({
      ac,
      roles,
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
