import { NextResponse } from "next/server";
import { getQuizAccessContext } from "@/features/auth/session";
import { gradeQuizFromDb } from "@/features/quiz/server/grade-quiz";
import {
  gradedQuizResultSchema,
  quizSubmissionSchema,
} from "@/features/quiz/submission.schema";
import {
  NO_STORE_HEADERS,
  submissionError,
} from "@/features/quiz/server/submission-response";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return submissionError(
      "invalid_submission",
      "Send a valid JSON submission.",
    );
  }

  const submission = quizSubmissionSchema.safeParse(body);
  if (!submission.success) {
    return submissionError(
      "invalid_submission",
      submission.error.issues[0]?.message,
    );
  }

  try {
    const access = await getQuizAccessContext(request.headers);
    const graded = await gradeQuizFromDb(submission.data, access);
    if (graded.status !== "graded") return submissionError(graded.status);

    return NextResponse.json(gradedQuizResultSchema.parse(graded.result), {
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    console.error("Could not grade quiz submission:", error);
    return submissionError("submission_failed");
  }
}
