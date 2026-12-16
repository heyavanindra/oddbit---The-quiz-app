export interface CoverIllustration {
  id: string;
  label: string;
  src: string;
  /** Optional 2:3 or 3:4 portrait composition for tall desktop sidebars */
  portraitSrc?: string;
  skyColor: string;
}

export const COVER_ILLUSTRATIONS: readonly CoverIllustration[] = [
  {
    id: "wetlands",
    label: "Wetlands",
    src: "/illustrations/wetlands.webp",
    skyColor: "#15102f",
  },
  {
    id: "ancient-ruins",
    label: "Ancient Ruins",
    src: "/illustrations/ancient-ruins.webp",
    skyColor: "#211d31",
  },
  {
    id: "coastline",
    label: "Coastline",
    src: "/illustrations/coastline.webp",
    skyColor: "#142d3c",
  },
  {
    id: "planets",
    label: "Planets",
    src: "/illustrations/planets.webp",
    skyColor: "#171b37",
  },
  {
    id: "city-train",
    label: "City Train",
    src: "/illustrations/city-train.webp",
    skyColor: "#1f2631",
  },
];

export const DEFAULT_SLUG_ILLUSTRATION_MAP: Record<string, string> = {
  "biosphere-reserve": "wetlands",
};

export function resolveCoverIllustration(
  coverImage?: string | null,
  slug?: string,
): CoverIllustration {
  if (coverImage) {
    const matched = COVER_ILLUSTRATIONS.find(
      (item) => item.id === coverImage || item.src === coverImage,
    );
    if (matched) {
      return matched;
    }

    if (coverImage.startsWith("/") || coverImage.startsWith("http")) {
      return {
        id: "custom",
        label: "Custom",
        src: coverImage,
        skyColor: "#15102f",
      };
    }
  }

  if (slug) {
    const mappedId = DEFAULT_SLUG_ILLUSTRATION_MAP[slug];
    if (mappedId) {
      const mapped = COVER_ILLUSTRATIONS.find((item) => item.id === mappedId);
      if (mapped) return mapped;
    }

    let hash = 0;
    for (let i = 0; i < slug.length; i += 1) {
      hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
    }
    return COVER_ILLUSTRATIONS[hash % COVER_ILLUSTRATIONS.length];
  }

  return COVER_ILLUSTRATIONS[0];
}
