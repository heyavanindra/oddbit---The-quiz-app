import type { SVGProps } from "react";

/** oddbit mark. Uses currentColor, so set the colour with a text-* class. */
export function LogoMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" role="img" aria-label="oddbit" {...props}>
      <rect width="22" height="22" rx="6.5" />
      <rect x="26" width="22" height="22" rx="6.5" />
      <rect y="26" width="22" height="22" rx="6.5" />
      <circle cx="37" cy="37" r="11" />
    </svg>
  );
}

/** oddbit logo (mark + wordmark, Geist Medium outlined). Size it by height, e.g. className="h-6 w-auto". */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 391.8 71.0" fill="currentColor" role="img" aria-label="oddbit" {...props}>
      <g transform="scale(1.4792)">
        <rect width="22" height="22" rx="6.5" />
        <rect x="26" width="22" height="22" rx="6.5" />
        <rect y="26" width="22" height="22" rx="6.5" />
        <circle cx="37" cy="37" r="11" />
      </g>
      <path transform="translate(99.4 71.0)" d="M29.7 1.2C45 1.2 55 -9.6 55 -26.5C55 -43.4 45 -54.2 29.7 -54.2C14.4 -54.2 4.4 -43.4 4.4 -26.5C4.4 -9.6 14.4 1.2 29.7 1.2ZM15.6 -26.5C15.6 -38 20.7 -44.9 29.7 -44.9C38.7 -44.9 43.8 -38 43.8 -26.5C43.8 -15 38.7 -8.1 29.7 -8.1C20.7 -8.1 15.6 -15 15.6 -26.5Z M109.5 -71H98.7V-46C95.7 -51.1 89.7 -54.2 82.7 -54.2C68.9 -54.2 60.3 -43.5 60.3 -26.5C60.3 -9.5 68.9 1.2 82.7 1.2C90 1.2 96.2 -2.1 99.2 -7.5L99.5 0H109.5ZM71.4 -26.5C71.4 -38 76.9 -45.2 85.5 -45.2C94.1 -45.2 99.5 -38 99.5 -26.5C99.5 -15.2 94.1 -8.1 85.5 -8.1C77 -8.1 71.4 -15.2 71.4 -26.5Z M167.1 -71H156.3V-46C153.3 -51.1 147.3 -54.2 140.3 -54.2C126.5 -54.2 117.9 -43.5 117.9 -26.5C117.9 -9.5 126.5 1.2 140.3 1.2C147.6 1.2 153.8 -2.1 156.8 -7.5L157.1 0H167.1ZM129 -26.5C129 -38 134.5 -45.2 143.1 -45.2C151.7 -45.2 157.1 -38 157.1 -26.5C157.1 -15.2 151.7 -8.1 143.1 -8.1C134.6 -8.1 129 -15.2 129 -26.5Z M178.6 -71V0H188.6L188.9 -7.5C191.9 -2.1 198.1 1.2 205.4 1.2C219.2 1.2 227.8 -9.5 227.8 -26.5C227.8 -43.5 219.2 -54.2 205.4 -54.2C198.4 -54.2 192.4 -51.1 189.4 -46V-71ZM188.6 -26.5C188.6 -38 194 -45.2 202.6 -45.2C211.2 -45.2 216.7 -38 216.7 -26.5C216.7 -15.2 211.1 -8.1 202.6 -8.1C194 -8.1 188.6 -15.2 188.6 -26.5Z M236.2 -53V0H247V-53ZM236 -60.8H247.2V-71H236Z M264 -65V-53H256V-44.2H264V-15.3C264 -5.3 269.6 0 279.9 0H288.8V-8.8H280.9C276.9 -8.8 274.8 -11 274.8 -15.3V-44.2H288.9V-53H274.8V-65Z" />
    </svg>
  );
}
