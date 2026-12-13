import { NextResponse } from "next/server";
import { getPublicPracticeTest } from "@/lib/test-repository";

export async function GET() {
  // Future: resolve Supabase session & paid entitlements here before loading questions
  const test = getPublicPracticeTest({ hasPaidAccess: false });
  return NextResponse.json(test, {
    headers: { "Cache-Control": "no-store" },
  });
}
