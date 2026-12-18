import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { databaseUrlSchema } from "./src/schema/db/env.schema";

loadEnvConfig(process.cwd());

const connectionString = process.env.DATABASE_URL_UNPOOLED?.trim();
const databaseUrl = connectionString
  ? databaseUrlSchema.safeParse(connectionString)
  : undefined;

if (databaseUrl && !databaseUrl.success) {
  throw new Error(
    "DATABASE_URL_UNPOOLED must be a PostgreSQL URL with a hostname.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/**/*.table.ts",
  out: "./drizzle",
  dbCredentials: databaseUrl ? { url: databaseUrl.data } : undefined,
});
