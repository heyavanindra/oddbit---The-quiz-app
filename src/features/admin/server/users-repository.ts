import { desc } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/auth-schema";
import type { AdminUserSummary } from "../types";

export async function listAdminUsers(): Promise<AdminUserSummary[]> {
  const userRows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(desc(user.createdAt))
    .limit(100);

  return userRows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    banned: u.banned,
    createdAt:
      u.createdAt instanceof Date
        ? u.createdAt.toISOString()
        : String(u.createdAt),
  }));
}
