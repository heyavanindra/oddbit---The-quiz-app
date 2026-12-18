import { useEffect, useEffectEvent, useState } from "react";
import { secondsLeft } from "../timing";
import type { QuizSession } from "@/schema/quiz/types";

export function useQuizTimer(
  session: QuizSession,
  onExpire: () => void,
  stopped = false,
) {
  const { deadlineMs, result } = session;
  const [clock, setClock] = useState(() => ({
    deadlineMs,
    left: secondsLeft(deadlineMs),
  }));
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (result || stopped) return;
    function tick() {
      const left = secondsLeft(deadlineMs);
      setClock((prev) =>
        prev.deadlineMs === deadlineMs && prev.left === left
          ? prev
          : { deadlineMs, left },
      );
      if (left > 0) return;
      window.clearInterval(timer);
      expire();
    }
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [deadlineMs, result, stopped]);

  return clock.deadlineMs === deadlineMs
    ? clock.left
    : (deadlineMs - session.startedAtMs) / 1000;
}
