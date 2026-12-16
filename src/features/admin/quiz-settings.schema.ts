import { z } from "zod";
import { MAX_CSV_BYTES } from "@/features/quiz/csv/constants";
import { MAX_QUIZ_MINUTES } from "./quiz-settings";

const quizTimeLimitSchema = z
  .int({
    error: "Time limit must be a whole number of minutes.",
  })
  .min(1, "Time limit must be at least 1 minute.")
  .max(
    MAX_QUIZ_MINUTES,
    `Time limit must be at most ${MAX_QUIZ_MINUTES} minutes.`,
  )
  .nullable();

export const quizTimeLimitInputSchema = z.preprocess(
  (value) =>
    typeof value === "string" ? (value.trim() ? Number(value) : null) : value,
  quizTimeLimitSchema,
);

const quizSettingsFields = {
  name: z
    .string("Enter a quiz name.")
    .trim()
    .min(1, "Quiz name cannot be empty."),
  coverImage: z
    .string("Cover must be text.")
    .trim()
    .nullable()
    .transform((value) => value || null),
  access: z.enum(["free", "paid"], "Choose Draft, Free, or Paid.").nullable(),
  timeLimitMinutes: quizTimeLimitSchema,
};

const quizSettingsSchema = z.strictObject(quizSettingsFields).partial();

export const quizSettingsPatchSchema = quizSettingsSchema.refine(
  (patch) => Object.keys(patch).length > 0,
  "Provide at least one quiz setting.",
);

export const quizImportSchema = quizSettingsSchema.extend({
  csv: z
    .string("Missing CSV payload.")
    .refine((csv) => csv.trim().length > 0, "Missing CSV payload."),
  name: z.string("Enter a quiz name.").trim().nullish(),
  access: z.preprocess(
    (value) => (value === "" ? null : value),
    quizSettingsFields.access.optional(),
  ),
  timeLimitMinutes: quizTimeLimitInputSchema.optional(),
});

export const csvFileSchema = z
  .file("Missing CSV file.")
  .max(MAX_CSV_BYTES, "CSV file exceeds 5 MB limit.");
