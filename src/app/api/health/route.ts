import { sql } from "drizzle-orm";
import { db } from "@/db";
import { auth } from "@/features/auth/server";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  if (!auth || !db) {
    return Response.json({ status: "unavailable" }, { status: 503, headers });
  }

  try {
    const { data: session, error } = await auth.getSession();
    if (error) {
      return Response.json({ status: "unavailable" }, { status: 503, headers });
    }
    if (!session?.user) {
      return Response.json(
        { status: "unauthorized" },
        { status: 401, headers },
      );
    }

    await db.execute(sql`select 1`);
    return Response.json({ status: "ok", database: "ok" }, { headers });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503, headers });
  }
}
