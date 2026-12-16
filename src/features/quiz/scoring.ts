export const MARKS_CORRECT = 2;

/**
 * Exact marking calculation: +2 per correct, -(2/3) per wrong, 0 per skipped.
 * Rounds ONLY the final total to two decimal places.
 */
export function calculateFinalMarks(
  correctCount: number,
  wrongCount: number,
): number {
  const exactTotal = (correctCount * MARKS_CORRECT * 3 - wrongCount * 2) / 3;
  return Math.round(exactTotal * 100) / 100;
}
