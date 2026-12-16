import { defineConfig } from "drizzle-kit";

const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();

if (!tursoUrl) {
  throw new Error("TURSO_DATABASE_URL is required.");
}

export default defineConfig({
  schema: ["./src/db/auth-schema.ts", "./src/db/quiz-schema.ts"],
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: {
    url: tursoUrl,
    authToken: process.env.TURSO_AUTH_TOKEN?.trim(),
  },
});
