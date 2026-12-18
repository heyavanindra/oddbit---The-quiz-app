import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { neonUser } from "./neon-user.reference";

export const quizSetAccess = pgEnum("quiz_set_access", ["free", "paid"]);

export const quizSets = pgTable(
  "quiz_set",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: varchar("slug").notNull().unique(),
    access: quizSetAccess("access"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    timeLimitMinutes: integer("time_limit_minutes"),
    coverImage: text("cover_image"),
    createdBy: uuid("created_by").references(() => neonUser.id, {
      onDelete: "set null",
    }),
    topic: text("topic"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check("quiz_set_name_not_blank", sql`${table.name} ~ '[^[:space:]]'`),
    check(
      "quiz_set_slug_format",
      sql`${table.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`,
    ),
    check(
      "quiz_set_time_limit_range",
      sql`${table.timeLimitMinutes} between 1 and 300`,
    ),
    check(
      "quiz_set_publish_settings",
      sql`${table.publishedAt} is null or (${table.access} is not null and ${table.timeLimitMinutes} is not null)`,
    ),
    index("quiz_set_created_by_idx").on(table.createdBy),
  ],
);
