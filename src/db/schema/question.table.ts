import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { QuestionPair } from "@/schema/quiz/types";
import { quizSets } from "./quiz-set.table";

export const questionType = pgEnum("question_type", [
  "map",
  "statements",
  "pairs",
]);
export const questionSelectionMode = pgEnum("question_selection_mode", [
  "single",
  "multiple",
]);
export const questionStaticOrNews = pgEnum("question_static_or_news", [
  "static",
  "news",
]);

export const questions = pgTable(
  "question",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quizSetId: uuid("quiz_set_id")
      .notNull()
      .references(() => quizSets.id, { onDelete: "cascade" }),
    type: questionType("type").notNull(),
    question: text("question").notNull(),
    position: integer("position").notNull(),
    selectionMode: questionSelectionMode("selection_mode")
      .default("single")
      .notNull(),
    explanation: text("explanation").default("").notNull(),
    sourceUrl: text("source_url"),
    topic: text("topic").notNull(),
    staticOrNews: questionStaticOrNews("static_or_news").notNull(),
    newsMonth: text("news_month"),
    statementsOrPairs: jsonb("statements_or_pairs").$type<
      string[] | QuestionPair[]
    >(),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    unique("question_quiz_set_position_unique").on(
      table.quizSetId,
      table.position,
    ),
    unique("question_quiz_set_id_selection_mode_unique").on(
      table.quizSetId,
      table.id,
      table.selectionMode,
    ),
    check("question_position_nonnegative", sql`${table.position} >= 0`),
    check("question_text_not_blank", sql`${table.question} ~ '[^[:space:]]'`),
    check("question_topic_not_blank", sql`${table.topic} ~ '[^[:space:]]'`),
    check(
      "question_content_matches_type",
      sql`case ${table.type}
        when 'map' then
          ${table.latitude} is not null and ${table.latitude} between -90 and 90
          and ${table.longitude} is not null and ${table.longitude} between -180 and 180
          and ${table.statementsOrPairs} is null
        else
          ${table.latitude} is null and ${table.longitude} is null
          and jsonb_typeof(${table.statementsOrPairs}) = 'array'
          and (${table.statementsOrPairs} -> 0) is not null
      end`,
    ),
  ],
);
