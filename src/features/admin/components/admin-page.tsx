"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { hasAdminAccess } from "@/features/auth/admin-access";
import { authClient } from "@/features/auth/client";
import { clearQuizSessions } from "@/features/quiz/client/session-storage";
import { previewQuizSummary } from "@/features/quiz/preview-quiz";
import type { AdminQuizSetSummary } from "@/schema/admin/types";
import { useTRPC } from "@/trpc/client";
import { AdminAuthGate } from "./admin-auth-gate";
import { AdminDashboard } from "./admin-dashboard";
import { LiveAdminDashboard } from "./live-admin-dashboard";

const initialQuizzes: AdminQuizSetSummary[] = [
  {
    ...previewQuizSummary,
    cover_image: previewQuizSummary.cover_image ?? null,
    access: "free",
  },
];

export default function AdminPage() {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [authPending, setAuthPending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const {
    data: session,
    isPending,
    error: sessionError,
  } = authClient.useSession();
  const user = session?.user;
  const queryClient = useQueryClient();
  const trpc = useTRPC();

  async function signIn() {
    setAuthError(null);
    setAuthPending(true);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: new URL("/admin", window.location.origin).href,
      });
      if (error) setAuthError("Couldn’t sign in with Google. Try again.");
    } catch {
      setAuthError("Couldn’t sign in with Google. Try again.");
    } finally {
      setAuthPending(false);
    }
  }

  async function signOut() {
    setAuthError(null);
    setAuthPending(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setAuthError("Couldn’t sign out. Try again.");
        return;
      }

      clearQuizSessions();
      const queryKey = trpc.quizzes.listAdmin.queryKey();
      await queryClient.cancelQueries({ queryKey });
      queryClient.removeQueries({ queryKey });
    } catch {
      setAuthError("Couldn’t sign out. Try again.");
    } finally {
      setAuthPending(false);
    }
  }

  if (previewOpen) {
    return (
      <AdminDashboard
        initialQuizzes={initialQuizzes}
        initialUsers={[]}
        onExit={() => setPreviewOpen(false)}
      />
    );
  }

  if (!isPending && !sessionError && user && hasAdminAccess(user)) {
    return (
      <LiveAdminDashboard
        key={user.id}
        onSignOut={() => void signOut()}
        signOutPending={authPending}
        signOutError={authError}
      />
    );
  }

  return (
    <AdminAuthGate
      mode={
        isPending ? "loading" : user && !sessionError ? "forbidden" : "login"
      }
      email={user?.email}
      pending={authPending}
      error={
        authError ??
        (sessionError
          ? "Couldn’t check your session. Try signing in again."
          : null)
      }
      onSignIn={() => void signIn()}
      onSignOut={() => void signOut()}
      onPreview={() => setPreviewOpen(true)}
    />
  );
}
