import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import type { QuestionPair } from "@/features/quiz/types";
import { user } from "./auth-schema";

export const quizSet = sqliteTable(
  "quiz_set",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    coverImage: text("cover_image"),
    access: text("access", { enum: ["free", "paid"] }),
    timeLimitMinutes: integer("time_limit_minutes"),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("quiz_set_access_idx").on(table.access),
    check(
      "quiz_set_access_check",
      sql`${table.access} IS NULL OR ${table.access} IN ('free', 'paid')`,
    ),
    check(
      "quiz_set_time_limit_check",
      sql`${table.timeLimitMinutes} IS NULL OR ${table.timeLimitMinutes} > 0`,
    ),
  ],
);

export const question = sqliteTable(
  "question",
  {
    id: text("id").primaryKey(),
    setId: text("set_id")
      .notNull()
      .references(() => quizSet.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    position: integer("position").notNull(),
    type: text("type", { enum: ["map", "statements", "pairs"] }).notNull(),
    selectionMode: text("selection_mode", {
      enum: ["single", "multiple"],
    })
      .default("single")
      .notNull(),
    topic: text("topic").notNull(),
    staticOrNews: text("static_or_news", {
      enum: ["static", "news"],
    }).notNull(),
    newsMonth: text("news_month"),
    question: text("question").notNull(),
    statementsOrPairs: text("statements_or_pairs", {
      mode: "json",
    }).$type<string[] | QuestionPair[] | null>(),
    latitude: real("latitude"),
    longitude: real("longitude"),
    explanation: text("explanation").notNull(),
    sourceUrl: text("source_url"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("question_set_code_uidx").on(table.setId, table.code),
    uniqueIndex("question_set_position_uidx").on(table.setId, table.position),
    index("question_topic_idx").on(table.topic),
    check(
      "question_type_check",
      sql`${table.type} IN ('map', 'statements', 'pairs')`,
    ),
    check(
      "question_selection_mode_check",
      sql`${table.selectionMode} IN ('single', 'multiple')`,
    ),
    check(
      "question_static_or_news_check",
      sql`${table.staticOrNews} IN ('static', 'news')`,
    ),
    check(
      "question_map_coords_check",
      sql`${table.type} != 'map' OR (${table.latitude} IS NOT NULL AND ${table.longitude} IS NOT NULL)`,
    ),
    check(
      "question_statements_or_pairs_check",
      sql`${table.type} = 'map' OR ${table.statementsOrPairs} IS NOT NULL`,
    ),
  ],
);

export const questionOption = sqliteTable(
  "question_option",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id")
      .notNull()
      .references(() => question.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    label: text("label").notNull(),
    position: integer("position").notNull(),
    isCorrect: integer("is_correct", { mode: "boolean" })
      .default(false)
      .notNull(),
  },
  (table) => [
    uniqueIndex("question_option_question_key_uidx").on(
      table.questionId,
      table.key,
    ),
    uniqueIndex("question_option_question_position_uidx").on(
      table.questionId,
      table.position,
    ),
  ],
);

export const quizAttempt = sqliteTable(
  "quiz_attempt",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    setId: text("set_id")
      .notNull()
      .references(() => quizSet.id, { onDelete: "cascade" }),
    totalQuestions: integer("total_questions").notNull(),
    maxMarks: integer("max_marks").notNull(),
    correctCount: integer("correct_count").notNull(),
    wrongCount: integer("wrong_count").notNull(),
    skippedCount: integer("skipped_count").notNull(),
    totalMarks: real("total_marks").notNull(),
    elapsedSeconds: integer("elapsed_seconds").notNull(),
    submittedAt: integer("submitted_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
  },
  (table) => [
    index("quiz_attempt_user_set_idx").on(table.userId, table.setId),
    index("quiz_attempt_submitted_idx").on(table.submittedAt),
  ],
);

export const quizAttemptAnswer = sqliteTable(
  "quiz_attempt_answer",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => quizAttempt.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => question.id, { onDelete: "cascade" }),
    outcome: text("outcome", {
      enum: ["correct", "wrong", "skipped"],
    }).notNull(),
  },
  (table) => [
    uniqueIndex("quiz_attempt_answer_attempt_question_uidx").on(
      table.attemptId,
      table.questionId,
    ),
    index("quiz_attempt_answer_outcome_idx").on(table.outcome),
    check(
      "quiz_attempt_answer_outcome_check",
      sql`${table.outcome} IN ('correct', 'wrong', 'skipped')`,
    ),
  ],
);

export const quizAttemptAnswerOption = sqliteTable(
  "quiz_attempt_answer_option",
  {
    attemptAnswerId: text("attempt_answer_id")
      .notNull()
      .references(() => quizAttemptAnswer.id, { onDelete: "cascade" }),
    optionId: text("option_id")
      .notNull()
      .references(() => questionOption.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.attemptAnswerId, table.optionId] }),
    index("quiz_attempt_answer_option_option_idx").on(table.optionId),
  ],
);

export const quizSetRelations = relations(quizSet, ({ one, many }) => ({
  author: one(user, {
    fields: [quizSet.createdBy],
    references: [user.id],
  }),
  questions: many(question),
  attempts: many(quizAttempt),
}));

export const questionRelations = relations(question, ({ one, many }) => ({
  set: one(quizSet, {
    fields: [question.setId],
    references: [quizSet.id],
  }),
  options: many(questionOption),
  attemptAnswers: many(quizAttemptAnswer),
}));

export const questionOptionRelations = relations(
  questionOption,
  ({ one, many }) => ({
    question: one(question, {
      fields: [questionOption.questionId],
      references: [question.id],
    }),
    attemptAnswerOptions: many(quizAttemptAnswerOption),
  }),
);

export const quizAttemptRelations = relations(quizAttempt, ({ one, many }) => ({
  user: one(user, {
    fields: [quizAttempt.userId],
    references: [user.id],
  }),
  set: one(quizSet, {
    fields: [quizAttempt.setId],
    references: [quizSet.id],
  }),
  answers: many(quizAttemptAnswer),
}));

export const quizAttemptAnswerRelations = relations(
  quizAttemptAnswer,
  ({ one, many }) => ({
    attempt: one(quizAttempt, {
      fields: [quizAttemptAnswer.attemptId],
      references: [quizAttempt.id],
    }),
    question: one(question, {
      fields: [quizAttemptAnswer.questionId],
      references: [question.id],
    }),
    selectedOptions: many(quizAttemptAnswerOption),
  }),
);

export const quizAttemptAnswerOptionRelations = relations(
  quizAttemptAnswerOption,
  ({ one }) => ({
    attemptAnswer: one(quizAttemptAnswer, {
      fields: [quizAttemptAnswerOption.attemptAnswerId],
      references: [quizAttemptAnswer.id],
    }),
    option: one(questionOption, {
      fields: [quizAttemptAnswerOption.optionId],
      references: [questionOption.id],
    }),
  }),
);
