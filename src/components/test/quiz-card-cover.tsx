interface CoverPalette {
  surfaceClass: string;
  bloomClass: string;
  contourStrokeClass: string;
  ridgeFillClass: string;
  routeStrokeClass: string;
  waypointHaloClass: string;
  waypointFillClass: string;
}

const COVER_PALETTES: readonly CoverPalette[] = [
  // 0: Deep Electric Indigo–Periwinkle (default & "biosphere-reserve")
  {
    surfaceClass:
      "bg-[linear-gradient(155deg,#2C238F_0%,#493ED6_52%,#6357F0_100%)] dark:bg-[linear-gradient(155deg,#1B1742_0%,#292266_55%,#171530_100%)]",
    bloomClass:
      "bg-[radial-gradient(65%_55%_at_86%_14%,rgba(197,189,255,0.34)_0%,transparent_72%),radial-gradient(80%_50%_at_50%_100%,rgba(14,10,48,0.48)_0%,transparent_70%)] dark:bg-[radial-gradient(65%_55%_at_86%_14%,rgba(140,142,255,0.22)_0%,transparent_72%),radial-gradient(80%_50%_at_50%_100%,rgba(8,7,24,0.58)_0%,transparent_70%)]",
    contourStrokeClass: "stroke-white/22 dark:stroke-[#BEB5FF]/20",
    ridgeFillClass: "fill-[#1A145E]/34 dark:fill-[#0E0C29]/48",
    routeStrokeClass: "stroke-white/60 dark:stroke-[#BEB5FF]/60",
    waypointHaloClass: "bg-[#FE9514]/28",
    waypointFillClass: "bg-[#FE9514]",
  },
  // 1: Botanical Forest
  {
    surfaceClass:
      "bg-[linear-gradient(155deg,#124536_0%,#1D664F_52%,#2A8266_100%)] dark:bg-[linear-gradient(155deg,#0D2920_0%,#143D30_55%,#0B211A_100%)]",
    bloomClass:
      "bg-[radial-gradient(65%_55%_at_86%_14%,rgba(158,236,204,0.26)_0%,transparent_72%),radial-gradient(80%_50%_at_50%_100%,rgba(7,30,22,0.50)_0%,transparent_70%)] dark:bg-[radial-gradient(65%_55%_at_86%_14%,rgba(97,213,128,0.18)_0%,transparent_72%),radial-gradient(80%_50%_at_50%_100%,rgba(5,18,14,0.60)_0%,transparent_70%)]",
    contourStrokeClass: "stroke-white/20 dark:stroke-[#9EECCC]/18",
    ridgeFillClass: "fill-[#0A2B20]/34 dark:fill-[#061812]/50",
    routeStrokeClass: "stroke-white/58 dark:stroke-[#9EECCC]/55",
    waypointHaloClass: "bg-[#FE9514]/28",
    waypointFillClass: "bg-[#FE9514]",
  },
  // 2: Warm Terracotta
  {
    surfaceClass:
      "bg-[linear-gradient(155deg,#A4351C_0%,#C84928_52%,#DF6339_100%)] dark:bg-[linear-gradient(155deg,#3E170F_0%,#5B2216_55%,#2E110B_100%)]",
    bloomClass:
      "bg-[radial-gradient(65%_55%_at_86%_14%,rgba(255,208,154,0.28)_0%,transparent_72%),radial-gradient(80%_50%_at_50%_100%,rgba(66,18,8,0.46)_0%,transparent_70%)] dark:bg-[radial-gradient(65%_55%_at_86%_14%,rgba(255,163,46,0.20)_0%,transparent_72%),radial-gradient(80%_50%_at_50%_100%,rgba(28,8,4,0.60)_0%,transparent_70%)]",
    contourStrokeClass: "stroke-white/22 dark:stroke-[#FFD09A]/18",
    ridgeFillClass: "fill-[#5E1A0B]/32 dark:fill-[#240B05]/50",
    routeStrokeClass: "stroke-white/60 dark:stroke-[#FFD09A]/55",
    waypointHaloClass: "bg-white/25",
    waypointFillClass: "bg-[#FDFCFA]",
  },
  // 3: Deep Cobalt
  {
    surfaceClass:
      "bg-[linear-gradient(155deg,#123A78_0%,#1D54A6_52%,#2F6EC8_100%)] dark:bg-[linear-gradient(155deg,#0D203F_0%,#15315E_55%,#0B1931_100%)]",
    bloomClass:
      "bg-[radial-gradient(65%_55%_at_86%_14%,rgba(176,214,255,0.28)_0%,transparent_72%),radial-gradient(80%_50%_at_50%_100%,rgba(8,22,52,0.48)_0%,transparent_70%)] dark:bg-[radial-gradient(65%_55%_at_86%_14%,rgba(128,178,255,0.20)_0%,transparent_72%),radial-gradient(80%_50%_at_50%_100%,rgba(5,13,30,0.60)_0%,transparent_70%)]",
    contourStrokeClass: "stroke-white/20 dark:stroke-[#B0D6FF]/18",
    ridgeFillClass: "fill-[#0A2047]/34 dark:fill-[#061229]/50",
    routeStrokeClass: "stroke-white/58 dark:stroke-[#B0D6FF]/55",
    waypointHaloClass: "bg-[#FE9514]/28",
    waypointFillClass: "bg-[#FE9514]",
  },
];

const SLUG_PALETTE_MAP: Record<string, number> = {
  "biosphere-reserve": 0,
};

function resolvePalette(slug: string): CoverPalette {
  const mapped = SLUG_PALETTE_MAP[slug];
  if (mapped !== undefined) {
    return COVER_PALETTES[mapped];
  }
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return COVER_PALETTES[hash % COVER_PALETTES.length];
}

interface QuizCardCoverProps {
  slug: string;
  coverImage?: string;
}

/**
 * Full-bleed editorial poster cover artwork for quiz list cards.
 * Supports an optional photographic coverImage with contrast scrim,
 * or falls back to a bespoke cartographic/topographic SVG illustration.
 */
export function QuizCardCover({ slug, coverImage }: QuizCardCoverProps) {
  const palette = resolvePalette(slug);

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${palette.surfaceClass}`}
    >
      {coverImage ? (
        <>
          <img
            src={coverImage}
            alt=""
            className="size-full object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,12,32,0.42)_0%,rgba(14,12,32,0.28)_45%,rgba(14,12,32,0.68)_100%)]" />
        </>
      ) : (
        <>
          {/* Atmospheric radial bloom & bottom contrast vignette */}
          <div className={`absolute inset-0 ${palette.bloomClass}`} />

          {/* Subtle tactile dot-grid poster texture */}
          <div
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          />

          {/* Cartographic & topographic illustration layer */}
          <div className="absolute inset-0">
            <svg
              viewBox="0 0 360 420"
              preserveAspectRatio="xMidYMid slice"
              className="size-full"
            >
              {/* Upper-left concentric topographic contour arcs */}
              <g
                fill="none"
                strokeWidth="1.25"
                className={palette.contourStrokeClass}
              >
                <circle cx="24" cy="36" r="56" />
                <circle cx="24" cy="36" r="90" />
                <circle cx="24" cy="36" r="126" />
                <circle cx="24" cy="36" r="164" strokeDasharray="4 6" />
              </g>

              {/* Lower-right concentric topographic contour arcs */}
              <g
                fill="none"
                strokeWidth="1.25"
                className={palette.contourStrokeClass}
              >
                <circle cx="348" cy="396" r="68" />
                <circle cx="348" cy="396" r="106" />
                <circle cx="348" cy="396" r="146" />
                <circle cx="348" cy="396" r="186" strokeDasharray="3 6" />
              </g>

              {/* Subtle organic terrain ridge silhouette in the lower third */}
              <path
                d="M -10 318 C 52 292, 108 330, 174 304 C 236 280, 294 316, 370 288 L 370 430 L -10 430 Z"
                className={palette.ridgeFillClass}
              />

              {/* Sketchbook dashed route curve in upper-mid band (clear of top pills & center title) */}
              <path
                d="M -16 142 C 54 126, 114 148, 178 122 C 238 98, 298 112, 376 92"
                fill="none"
                strokeWidth="2.2"
                strokeDasharray="6 7"
                strokeLinecap="round"
                className={palette.routeStrokeClass}
              />
            </svg>

            {/* Warm Tangerine circular waypoint pin along the upper-mid route */}
            <span
              style={{ left: "66.5%", top: "26.4%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <span
                className={`flex size-8 items-center justify-center rounded-full ${palette.waypointHaloClass}`}
              >
                <span
                  className={`size-3 rounded-full border-2 border-white shadow-sm ${palette.waypointFillClass}`}
                />
              </span>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
