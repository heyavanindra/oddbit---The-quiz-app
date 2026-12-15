import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql/web";
import * as authSchema from "./auth-schema";
import * as quizSchema from "./quiz-schema";

const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
if (!tursoUrl) {
  throw new Error("TURSO_DATABASE_URL is required.");
}

export const tursoClient = createClient({
  url: tursoUrl,
  authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
});

export const schema = { ...authSchema, ...quizSchema };
export const db = drizzle(tursoClient, { schema });
