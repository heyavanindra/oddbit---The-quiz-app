"use client";

import { useState } from "react";
import { previewQuizSummary } from "@/features/quiz/preview-quiz";
import type { AdminQuizSetSummary } from "@/schema/admin/types";
import { AdminAuthGate } from "./admin-auth-gate";
import { AdminDashboard } from "./admin-dashboard";

const initialQuizzes: AdminQuizSetSummary[] = [
  {
    ...previewQuizSummary,
    cover_image: previewQuizSummary.cover_image ?? null,
    access: "free",
  },
];

export default function AdminPage() {
  const [previewOpen, setPreviewOpen] = useState(false);

  return previewOpen ? (
    <AdminDashboard
      initialQuizzes={initialQuizzes}
      initialUsers={[]}
      onExit={() => setPreviewOpen(false)}
    />
  ) : (
    <AdminAuthGate mode="login" onPreview={() => setPreviewOpen(true)} />
  );
}
