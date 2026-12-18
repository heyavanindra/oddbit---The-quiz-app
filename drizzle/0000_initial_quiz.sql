CREATE TYPE "public"."question_selection_mode" AS ENUM('single', 'multiple');--> statement-breakpoint
CREATE TYPE "public"."question_static_or_news" AS ENUM('static', 'news');--> statement-breakpoint
CREATE TYPE "public"."question_type" AS ENUM('map', 'statements', 'pairs');--> statement-breakpoint
CREATE TYPE "public"."quiz_set_access" AS ENUM('free', 'paid');--> statement-breakpoint
CREATE TABLE "attempt_answer" (
	"attempt_id" uuid NOT NULL,
	"quiz_set_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"option_id" uuid NOT NULL,
	"selection_mode" "question_selection_mode" NOT NULL,
	CONSTRAINT "attempt_answer_attempt_id_question_id_option_id_pk" PRIMARY KEY("attempt_id","question_id","option_id")
);
--> statement-breakpoint
CREATE TABLE "question_option" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"label" text NOT NULL,
	"is_correct" boolean NOT NULL,
	CONSTRAINT "question_option_question_position_unique" UNIQUE("question_id","position"),
	CONSTRAINT "question_option_question_id_unique" UNIQUE("question_id","id"),
	CONSTRAINT "question_option_position_nonnegative" CHECK ("question_option"."position" >= 0),
	CONSTRAINT "question_option_label_not_blank" CHECK ("question_option"."label" ~ '[^[:space:]]')
);
--> statement-breakpoint
CREATE TABLE "question" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quiz_set_id" uuid NOT NULL,
	"type" "question_type" NOT NULL,
	"question" text NOT NULL,
	"position" integer NOT NULL,
	"selection_mode" "question_selection_mode" DEFAULT 'single' NOT NULL,
	"explanation" text DEFAULT '' NOT NULL,
	"source_url" text,
	"topic" text NOT NULL,
	"static_or_news" "question_static_or_news" NOT NULL,
	"news_month" text,
	"statements_or_pairs" jsonb,
	"latitude" double precision,
	"longitude" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_quiz_set_position_unique" UNIQUE("quiz_set_id","position"),
	CONSTRAINT "question_quiz_set_id_selection_mode_unique" UNIQUE("quiz_set_id","id","selection_mode"),
	CONSTRAINT "question_position_nonnegative" CHECK ("question"."position" >= 0),
	CONSTRAINT "question_text_not_blank" CHECK ("question"."question" ~ '[^[:space:]]'),
	CONSTRAINT "question_topic_not_blank" CHECK ("question"."topic" ~ '[^[:space:]]'),
	CONSTRAINT "question_content_matches_type" CHECK (case "question"."type"
        when 'map' then
          "question"."latitude" is not null and "question"."latitude" between -90 and 90
          and "question"."longitude" is not null and "question"."longitude" between -180 and 180
          and "question"."statements_or_pairs" is null
        else
          "question"."latitude" is null and "question"."longitude" is null
          and jsonb_typeof("question"."statements_or_pairs") = 'array'
          and ("question"."statements_or_pairs" -> 0) is not null
      end)
);
--> statement-breakpoint
CREATE TABLE "quiz_attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quiz_set_id" uuid NOT NULL,
	"user_id" uuid,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone,
	"score" numeric(12, 2),
	"max_score" integer,
	CONSTRAINT "quiz_attempt_quiz_set_id_unique" UNIQUE("quiz_set_id","id"),
	CONSTRAINT "quiz_attempt_result_valid" CHECK ((
        "quiz_attempt"."submitted_at" is null and "quiz_attempt"."score" is null and "quiz_attempt"."max_score" is null
      ) or (
        "quiz_attempt"."submitted_at" is not null and "quiz_attempt"."score" is not null and "quiz_attempt"."max_score" is not null
        and "quiz_attempt"."max_score" >= 0 and "quiz_attempt"."score" <= "quiz_attempt"."max_score"
      ))
);
--> statement-breakpoint
CREATE TABLE "quiz_set" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" varchar NOT NULL,
	"access" "quiz_set_access",
	"published_at" timestamp with time zone,
	"time_limit_minutes" integer,
	"cover_image" text,
	"created_by" uuid,
	"topic" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quiz_set_slug_unique" UNIQUE("slug"),
	CONSTRAINT "quiz_set_name_not_blank" CHECK ("quiz_set"."name" ~ '[^[:space:]]'),
	CONSTRAINT "quiz_set_slug_format" CHECK ("quiz_set"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "quiz_set_time_limit_range" CHECK ("quiz_set"."time_limit_minutes" between 1 and 300),
	CONSTRAINT "quiz_set_publish_settings" CHECK ("quiz_set"."published_at" is null or ("quiz_set"."access" is not null and "quiz_set"."time_limit_minutes" is not null))
);
--> statement-breakpoint
ALTER TABLE "attempt_answer" ADD CONSTRAINT "attempt_answer_attempt_fk" FOREIGN KEY ("quiz_set_id","attempt_id") REFERENCES "public"."quiz_attempt"("quiz_set_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_answer" ADD CONSTRAINT "attempt_answer_question_fk" FOREIGN KEY ("quiz_set_id","question_id","selection_mode") REFERENCES "public"."question"("quiz_set_id","id","selection_mode") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_answer" ADD CONSTRAINT "attempt_answer_option_fk" FOREIGN KEY ("question_id","option_id") REFERENCES "public"."question_option"("question_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_option" ADD CONSTRAINT "question_option_question_id_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_quiz_set_id_quiz_set_id_fk" FOREIGN KEY ("quiz_set_id") REFERENCES "public"."quiz_set"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_attempt" ADD CONSTRAINT "quiz_attempt_quiz_set_id_quiz_set_id_fk" FOREIGN KEY ("quiz_set_id") REFERENCES "public"."quiz_set"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_attempt" ADD CONSTRAINT "quiz_attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_set" ADD CONSTRAINT "quiz_set_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "neon_auth"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attempt_answer_single_selection_unique" ON "attempt_answer" USING btree ("attempt_id","question_id") WHERE "attempt_answer"."selection_mode" = 'single';--> statement-breakpoint
CREATE INDEX "attempt_answer_question_option_idx" ON "attempt_answer" USING btree ("question_id","option_id");--> statement-breakpoint
CREATE INDEX "quiz_attempt_user_id_idx" ON "quiz_attempt" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "quiz_set_created_by_idx" ON "quiz_set" USING btree ("created_by");