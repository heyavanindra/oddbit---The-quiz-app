import { defineConfig } from "drizzle-kit";

const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();

export default defineConfig(
  tursoUrl
    ? {
        schema: ["./src/db/auth-schema.ts", "./src/db/quiz-schema.ts"],
        out: "./drizzle",
        dialect: "turso",
        dbCredentials: {
          url: tursoUrl,
          authToken: process.env.TURSO_AUTH_TOKEN?.trim(),
        },
      }
    : {
        schema: ["./src/db/auth-schema.ts", "./src/db/quiz-schema.ts"],
        out: "./drizzle",
        dialect: "sqlite",
        dbCredentials: {
          url: process.env.DATABASE_URL ?? "./sqlite.db",
        },
      }
);
