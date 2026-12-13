import { NextResponse } from "next/server";
import { getPublicPracticeTest } from "@/lib/test-repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  // Future: resolve Supabase session & paid entitlements here before loading questions
  const test = getPublicPracticeTest(slug, { hasPaidAccess: false });

  if (!test) {
    return NextResponse.json(
      { error: "Test not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(test, {
    headers: { "Cache-Control": "no-store" },
  });
}
