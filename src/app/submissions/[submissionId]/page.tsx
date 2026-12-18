import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { SubmissionDetailPage } from "@/features/quiz/components/submission-detail-page";

export const metadata: Metadata = {
  title: "Submission | Oddbit",
};

export default async function SubmissionByIdPage({
  params,
}: PageProps<"/submissions/[submissionId]">) {
  const { submissionId } = await params;
  const parsedId = z.uuid().safeParse(submissionId);

  if (!parsedId.success) {
    notFound();
  }

  return <SubmissionDetailPage submissionId={parsedId.data} />;
}
