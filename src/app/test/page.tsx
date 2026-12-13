import type { Metadata } from "next";
import { PracticeTestPlayer } from "@/components/test/practice-test-player";

export const metadata: Metadata = {
  title: "Practice Test | Oddbit",
};

export default function TestPage() {
  return <PracticeTestPlayer />;
}
