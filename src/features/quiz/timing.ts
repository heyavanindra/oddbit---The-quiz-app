export function secondsLeft(deadlineMs: number, now = Date.now()) {
  return Math.max(0, Math.ceil((deadlineMs - now) / 1000));
}
