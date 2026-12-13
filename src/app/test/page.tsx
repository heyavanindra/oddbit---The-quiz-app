import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { listPublicPracticeSets } from "@/lib/test-repository";
import { PracticeSetsList } from "@/components/test/practice-sets-list";

export const metadata: Metadata = {
  title: "Tests | Oddbit",
};

async function FreeSetsContent() {
  await connection();
  const sets = listPublicPracticeSets({ hasPaidAccess: false });
  return <PracticeSetsList sets={sets} />;
}

export default function TestsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <FreeSetsContent />
    </Suspense>
  );
}
