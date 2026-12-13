import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPublicPracticeTest } from "@/lib/test-repository";
import { PracticeTestPlayer } from "@/components/test/practice-test-player";

export const metadata: Metadata = {
  title: "Practice Test | Oddbit",
};

async function PracticeTestRouteContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const test = getPublicPracticeTest(slug, { hasPaidAccess: false });

  if (!test) {
    notFound();
  }

  return <PracticeTestPlayer testSlug={slug} initialTest={test} />;
}

export default function PracticeTestDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <PracticeTestRouteContent params={params} />
    </Suspense>
  );
}
