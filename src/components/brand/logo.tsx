import type { HTMLAttributes, SVGProps } from "react";

/** oddbit 2x2 mark (3 bits + 1 warm-tangerine "odd bit"). Uses currentColor for the 3 squares. */
export function LogoMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="oddbit"
      {...props}
    >
      <rect width="21.5" height="21.5" rx="6" fill="currentColor" />
      <rect x="26.5" width="21.5" height="21.5" rx="6" fill="currentColor" />
      <rect y="26.5" width="21.5" height="21.5" rx="6" fill="currentColor" />
      <circle cx="37.25" cy="37.25" r="10.75" fill="var(--spark, #FE9514)" />
    </svg>
  );
}

interface LogoProps extends HTMLAttributes<HTMLSpanElement> {
  size?: "sm" | "md";
}

/**
 * Oddbit brand lockup: tactile physical tile badge (echoing the landing page's
 * die-cut tiles) paired with an optically aligned GoeistSans wordmark.
 */
export function Logo({ size = "md", className = "", ...props }: LogoProps) {
  const isSmall = size === "sm";

  return (
    <span
      className={`inline-flex items-center select-none text-foreground ${
        isSmall ? "gap-2" : "gap-2.5"
      } ${className}`}
      {...props}
    >
      {/* Tactile framed badge tile */}
      <span
        aria-hidden
        className={`inline-flex shrink-0 items-center justify-center border border-black/[0.08] bg-white shadow-[0_2px_6px_-1px_rgba(20,18,16,0.12),0_1px_2px_rgba(20,18,16,0.06)] dark:border-white/[0.12] dark:bg-[#23252E] dark:shadow-[0_2px_8px_-1px_rgba(0,0,0,0.45)] ${
          isSmall
            ? "size-[22px] rounded-[7px] p-[2px]"
            : "size-[26px] rounded-[8.5px] p-[2.5px]"
        }`}
      >
        <span
          className={`flex size-full items-center justify-center bg-[#141210] text-[#FDFCFA] dark:bg-[#101014] dark:text-[#F7F6F2] ${
            isSmall ? "rounded-[5px] p-[3px]" : "rounded-[6px] p-[3.5px]"
          }`}
        >
          <LogoMark className="size-full" aria-hidden />
        </span>
      </span>

      {/* Native GoeistSans wordmark */}
      <span
        className={`leading-none font-bold tracking-[-0.04em] ${
          isSmall ? "text-[16px]" : "text-[19px]"
        }`}
      >
        oddbit
      </span>
    </span>
  );
}
