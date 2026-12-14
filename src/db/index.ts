import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as authSchema from "./auth-schema";
import * as quizSchema from "./quiz-schema";

const databaseUrl = process.env.DATABASE_URL ?? "./sqlite.db";

const sqlite = new Database(databaseUrl);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const schema = { ...authSchema, ...quizSchema };
export const db = drizzle(sqlite, { schema });
