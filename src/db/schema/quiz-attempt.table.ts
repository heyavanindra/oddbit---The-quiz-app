import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { neonUser } from "./neon-user.reference";
import { quizSets } from "./quiz-set.table";

export const quizAttempts = pgTable(
  "quiz_attempt",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quizSetId: uuid("quiz_set_id")
      .notNull()
      .references(() => quizSets.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => neonUser.id, {
      onDelete: "set null",
    }),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    score: numeric("score", { precision: 12, scale: 2, mode: "number" }),
    maxScore: integer("max_score"),
  },
  (table) => [
    unique("quiz_attempt_quiz_set_id_unique").on(table.quizSetId, table.id),
    index("quiz_attempt_user_id_idx").on(table.userId),
    check(
      "quiz_attempt_result_valid",
      sql`(
        ${table.submittedAt} is null and ${table.score} is null and ${table.maxScore} is null
      ) or (
        ${table.submittedAt} is not null and ${table.score} is not null and ${table.maxScore} is not null
        and ${table.maxScore} >= 0 and ${table.score} <= ${table.maxScore}
      )`,
    ),
  ],
);
