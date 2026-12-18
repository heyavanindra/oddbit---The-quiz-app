import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PracticeSetsHeader } from "./practice-sets-header";
import { SubmissionDetail } from "./submission-detail";

export function SubmissionDetailPage({
  submissionId,
}: {
  submissionId: string;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <PracticeSetsHeader callbackPath={`/submissions/${submissionId}`} />

      <main className="mx-auto w-full max-w-[740px] flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
        <div className="mb-4">
          <Link
            href="/submissions"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            <span>Submissions</span>
          </Link>
        </div>

        <SubmissionDetail submissionId={submissionId} />
      </main>
    </div>
  );
}
