import { Suspense } from "react";
import { connection } from "next/server";
import { getOptionalSession } from "@/features/auth/session";
import { AdminAuthGate } from "@/features/admin/components/admin-auth-gate";
import { AdminDashboard } from "@/features/admin/components/admin-dashboard";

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

  const [{ listAllQuizzesForAdmin }, { listAdminUsers }] = await Promise.all([
    import("@/features/admin/server/quiz-repository"),
    import("@/features/admin/server/users-repository"),
  ]);
  const [initialQuizzes, initialUsers] = await Promise.all([
    listAllQuizzesForAdmin(),
    listAdminUsers(),
  ]);

  return (
    <AdminDashboard
      adminEmail={session.user.email}
      currentAdminId={session.user.id}
      initialQuizzes={initialQuizzes}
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
