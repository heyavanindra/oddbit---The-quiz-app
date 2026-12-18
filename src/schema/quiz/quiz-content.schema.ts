import { z } from "zod";
import { quizSlugSchema } from "./quiz-import.schema";

export const quizContentInputSchema = z.union([
  z.strictObject({ slug: quizSlugSchema }),
  z.strictObject({ id: z.uuid() }),
]);

export type QuizContentInput = z.infer<typeof quizContentInputSchema>;
