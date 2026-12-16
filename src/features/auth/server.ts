import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/auth-schema";
import { ac, roles } from "./permissions";
import { isSuperAdminEmail, protectAdministrators } from "./admin-protection";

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

          if (
            u &&
            isSuperAdminEmail(u.email) &&
            (u.role !== "admin" || u.banned)
          ) {
            await db
              .update(schema.user)
              .set({ role: "admin", banned: false })
              .where(eq(schema.user.id, u.id));
          }
        },
      },
    },
  },
  hooks: { before: protectAdministrators },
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
