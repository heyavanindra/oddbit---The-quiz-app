import { z } from "zod";
import {
  gradedQuizResultSchema,
  quizSubmissionSchema,
} from "./submission.schema";

export const quizSessionSchema = quizSubmissionSchema
  .omit({ elapsedSeconds: true })
  .extend({
    startedAtMs: z.int().nonnegative(),
    deadlineMs: z.int().positive(),
    currentIndex: z.int().nonnegative(),
    markedIds: z.array(z.string()),
    result: gradedQuizResultSchema.nullable(),
  });
