export function secondsLeft(deadlineMs: number, now = Date.now()) {
  return Math.max(0, Math.ceil((deadlineMs - now) / 1000));
}

export function elapsedSeconds(
  startedAtMs: number,
  deadlineMs: number,
  now: number,
) {
  const elapsed = Math.min(now, deadlineMs) - startedAtMs;
  return Math.max(0, Math.round(elapsed / 1000));
}
