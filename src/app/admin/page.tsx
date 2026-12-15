import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { desc } from "drizzle-orm";
import { getOptionalSession } from "@/lib/auth-session";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import type { AdminUserSummary } from "@/components/admin/admin-users-panel";

export const metadata: Metadata = {
  title: "Admin | Oddbit",
};

async function AdminContent() {
  await connection();
  const session = await getOptionalSession(undefined, {
    disableCookieCache: true,
  });

  if (!session) {
    return <AdminAuthGate mode="login" />;
  }

  if (session.user.banned || session.user.role !== "admin") {
    return <AdminAuthGate mode="forbidden" email={session.user.email} />;
  }

  const [{ listAllQuizzesForAdmin }, { db }, { user }] = await Promise.all([
    import("@/lib/quiz-repository"),
    import("@/db"),
    import("@/db/auth-schema"),
  ]);

  const initialQuizes = await listAllQuizzesForAdmin();
  const userRows = db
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
    .limit(100)
    .all();

  const initialUsers: AdminUserSummary[] = userRows.map((u) => ({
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

  return (
    <AdminDashboard
      adminEmail={session.user.email}
      currentAdminId={session.user.id}
      initialQuizes={initialQuizes}
      initialUsers={initialUsers}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <AdminContent />
    </Suspense>
  );
}
