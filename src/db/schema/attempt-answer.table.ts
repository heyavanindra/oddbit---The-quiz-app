import { sql } from "drizzle-orm";
import {
  foreignKey,
  index,
  pgTable,
  primaryKey,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { questionOptions } from "./question-option.table";
import { questions, questionSelectionMode } from "./question.table";
import { quizAttempts } from "./quiz-attempt.table";

export const attemptAnswers = pgTable(
  "attempt_answer",
  {
    attemptId: uuid("attempt_id").notNull(),
    quizSetId: uuid("quiz_set_id").notNull(),
    questionId: uuid("question_id").notNull(),
    optionId: uuid("option_id").notNull(),
    selectionMode: questionSelectionMode("selection_mode").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.attemptId, table.questionId, table.optionId],
    }),
    foreignKey({
      name: "attempt_answer_attempt_fk",
      columns: [table.quizSetId, table.attemptId],
      foreignColumns: [quizAttempts.quizSetId, quizAttempts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "attempt_answer_question_fk",
      columns: [table.quizSetId, table.questionId, table.selectionMode],
      foreignColumns: [
        questions.quizSetId,
        questions.id,
        questions.selectionMode,
      ],
    }).onDelete("cascade"),
    foreignKey({
      name: "attempt_answer_option_fk",
      columns: [table.questionId, table.optionId],
      foreignColumns: [questionOptions.questionId, questionOptions.id],
    }).onDelete("cascade"),
    uniqueIndex("attempt_answer_single_selection_unique")
      .on(table.attemptId, table.questionId)
      .where(sql`${table.selectionMode} = 'single'`),
    index("attempt_answer_question_option_idx").on(
      table.questionId,
      table.optionId,
    ),
  ],
);
