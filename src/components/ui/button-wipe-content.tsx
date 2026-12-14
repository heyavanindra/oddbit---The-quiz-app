import type { ReactNode } from "react";

/**
 * Renders button children alongside a synchronized aria-hidden inverted layer
 * revealed from the bottom on fine-pointer hover via `.btn-wipe`.
 */
export function ButtonWipeContent({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <span aria-hidden className="btn-wipe-fill">
        {children}
      </span>
    </>
  );
}
