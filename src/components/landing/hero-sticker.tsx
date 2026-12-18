import { useId } from "react";

const STICKERS = {
  places: {
    shape:
      "M13 29Q13 24 18 23L36 16Q39 15 43 17L58 23L72 18Q79 16 79 23L78 63Q78 68 73 70L57 76Q53 78 49 76L34 70L19 75Q12 77 12 70Z",
    paper: "#ffab9c",
    ink: "#692e3d",
    accent: "#bd495b",
    art: (
      <>
        <path d="M35 22 33 65M56 29 54 70" opacity=".24" />
        <path d="M22 56c8 7 10-10 18-8 5 1 7 7 13 4" strokeDasharray="3 5" />
        <circle cx="22" cy="56" r="2.5" fill="#fff4e3" />
        <path
          d="M69 38c0 7-9 14-9 14s-9-7-9-14a9 9 0 0 1 18 0Z"
          fill="#fff4e3"
        />
        <circle cx="60" cy="38" r="3" fill="currentColor" stroke="none" />
      </>
    ),
    doodle: <path d="m21 15-3-5m-3 9-6-2M74 77l6 5m-2-10 7 2" />,
  },
  globe: {
    shape:
      "M48 12C67 12 80 26 80 45C80 64 66 79 47 79C27 79 13 66 13 46C13 27 27 13 48 12Z",
    paper: "#a8def4",
    ink: "#23496b",
    accent: "#387ba5",
    art: (
      <>
        <circle cx="46.5" cy="45.5" r="21" fill="#dff5fd" />
        <ellipse cx="46.5" cy="45.5" rx="9.5" ry="21" />
        <path d="M28 36q18.5 8 37 0M28 55q18.5-8 37 0" />
        <path d="M25 45.5h43" opacity=".6" />
        <circle cx="56" cy="38" r="3.5" fill="#ffad81" />
      </>
    ),
    doodle: (
      <>
        <path d="M72 18c8-2 13-1 14 3 2 6-6 14-12 19M19 57C9 64 6 71 10 74c4 3 11 1 17-1" />
        <path d="M15 15v10m-5-5h10" />
      </>
    ),
  },
  pairs: {
    shape:
      "M16 20Q20 15 32 16L67 15Q77 16 78 27L79 63Q79 74 69 75L28 77Q17 77 15 67L13 33Q12 25 16 20Z",
    paper: "#b5e9c6",
    ink: "#224c45",
    accent: "#348068",
    art: (
      <>
        <path d="M40 33c10 0 6 25 15 25" />
        <path d="M40 59c10 0 6-25 15-25" strokeDasharray="2.5 4" />
        <rect x="23" y="26" width="17" height="14" rx="4" fill="#f3fff5" />
        <rect x="23" y="52" width="17" height="14" rx="4" fill="#f3fff5" />
        <rect x="55" y="26" width="15" height="14" rx="4" fill="#7ed1a9" />
        <rect x="55" y="52" width="15" height="14" rx="4" fill="#7ed1a9" />
        <path d="M29 33h5m-5 26h5m26-25 2 2 3-4m-5 27 2 2 3-4" />
      </>
    ),
    doodle: <path d="m74 15 4-6m1 11 7-3M9 57l-4 5m10 9-7 3" />,
  },
  atlas: {
    shape:
      "M30 17Q45 8 62 16Q78 23 80 42Q82 64 63 75Q45 85 27 74Q11 65 12 45Q13 28 30 17Z",
    paper: "#ebc0e8",
    ink: "#573560",
    accent: "#915681",
    art: (
      <>
        <circle cx="46" cy="46" r="22" fill="#fae6f3" />
        <path d="M46 24v5m0 34v5M24 46h5m34 0h5" />
        <path d="m56 34-6 17-15 8 5-17Z" fill="#b28ae2" />
        <path d="m56 34-6 17-10-9Z" fill="#704c9d" />
        <circle cx="46" cy="46" r="2" fill="#fff4e3" stroke="none" />
      </>
    ),
    doodle: (
      <>
        <path d="M75 12v12m-6-6h12M14 66l-6 4m11 2-2 6" />
        <circle cx="83" cy="31" r="1.6" fill="currentColor" stroke="none" />
      </>
    ),
  },
  timed: {
    shape:
      "M17 23Q22 17 35 17L65 16Q77 17 78 29L78 61Q79 73 66 76L29 77Q16 77 14 65L13 38Q13 27 17 23Z",
    paper: "#ffce89",
    ink: "#613a24",
    accent: "#b26331",
    art: (
      <>
        <path d="M43 26h11m-5 0v7m14 1 4 4" />
        <circle cx="49" cy="50" r="17" fill="#fff1d2" />
        <path d="M49 39v11l7 5" strokeWidth="2.8" />
        <circle cx="49" cy="50" r="2.5" fill="currentColor" stroke="none" />
        <path d="M25 42h-5m9 8h-8m6 8h-4" />
      </>
    ),
    doodle: <path d="m69 16 3-7m4 12 7-5M11 69l-5 3m10 2-4 7" />,
  },
};

export type HeroStickerKind = keyof typeof STICKERS;

export function HeroSticker({ kind }: { kind: HeroStickerKind }) {
  const clipId = useId();
  const { shape, paper, ink, accent, art, doodle } = STICKERS[kind];

  return (
    <svg
      viewBox="0 0 92 92"
      fill="none"
      aria-hidden
      data-hero-sticker={kind}
      className="size-full overflow-visible"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path
        d={shape}
        fill={paper}
        stroke="#fff9ef"
        strokeWidth="5"
        strokeLinejoin="round"
        className="[filter:drop-shadow(0_2px_2px_rgba(20,18,16,0.22))]"
      />
      <path
        d="M7 35 32 11M7 46 40 13M7 57 37 27M10 66l18-18m37 27 19-19M54 77l32-31M43 80l37-37"
        clipPath={`url(#${clipId})`}
        stroke={accent}
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity=".26"
      />
      <path d={shape} stroke={ink} strokeWidth="1.15" opacity=".28" />
      <g
        color={ink}
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {art}
      </g>
      <g
        color={accent}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        className="dark:brightness-150"
      >
        {doodle}
      </g>
    </svg>
  );
}
