import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { questions } from "./question.table";

export const questionOptions = pgTable(
  "question_option",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    label: text("label").notNull(),
    isCorrect: boolean("is_correct").notNull(),
  },
  (table) => [
    unique("question_option_question_position_unique").on(
      table.questionId,
      table.position,
    ),
    unique("question_option_question_id_unique").on(table.questionId, table.id),
    check("question_option_position_nonnegative", sql`${table.position} >= 0`),
    check(
      "question_option_label_not_blank",
      sql`${table.label} ~ '[^[:space:]]'`,
    ),
  ],
);
