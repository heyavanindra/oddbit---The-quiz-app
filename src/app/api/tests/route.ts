import { NextResponse } from "next/server";
import { listPublicPracticeSets } from "@/lib/test-repository";

export async function GET() {
  // Future: resolve Supabase session & paid entitlements here
  const sets = listPublicPracticeSets({ hasPaidAccess: false });
  return NextResponse.json(
    { sets },
    { headers: { "Cache-Control": "no-store" } }
  );
}
