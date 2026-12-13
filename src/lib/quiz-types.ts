export type Coordinates = [longitude: number, latitude: number];

export interface BaseQuestion {
  id: string;
  category: string;
  /** Optional short hero banner heading (e.g. "Istanbul", "Kaziranga") */
  title?: string;
  /** Optional cover photo URL (https:// or /relative path) shown in the top banner */
  coverImage?: string;
  prompt: string;
  context?: string;
  source?: string;
}

export interface McqOption {
  id: string;
  label: string;
}

export interface McqQuestion extends BaseQuestion {
  type: "mcq";
  options: McqOption[];
  correctId: string;
}

export interface PinQuestion extends BaseQuestion {
  type: "pin";
  answer: string;
  target: Coordinates;
  radiusKm: number;
}

export interface MapPointOption {
  id: string;
  label: string;
  coords: Coordinates;
}

export interface MapPointQuestion extends BaseQuestion {
  type: "map-point";
  points: MapPointOption[];
  correctId: string;
}

export interface MapRegionQuestion extends BaseQuestion {
  type: "map-region";
  answer: string;
  correctRegions: string[];
}

export type QuizQuestion =
  | McqQuestion
  | PinQuestion
  | MapPointQuestion
  | MapRegionQuestion;

export interface QuizPack {
  schemaVersion: number;
  id: string;
  title: string;
  description: string;
  /** Optional default cover photo URL for the quiz banner */
  coverImage?: string;
  version?: number;
  questions: QuizQuestion[];
}

export interface QuestionAttempt {
  questionId: string;
  correct: boolean;
  /** Human-readable label for what the player submitted */
  submittedLabel: string;
  /** Human-readable label for the correct answer */
  correctLabel: string;
  /** Pin-drop distance in km, when applicable */
  distanceKm?: number;
}

// ---------------------------------------------------------------------------
// Haversine Great-Circle Scoring (reused from map-based-quiz prototype)
// ---------------------------------------------------------------------------

const EARTH_RADIUS_KM = 6371.0088;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function isCoordinate(value: unknown): value is Coordinates {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    Number.isFinite(value[0]) &&
    Math.abs(value[0]) <= 180 &&
    Number.isFinite(value[1]) &&
    Math.abs(value[1]) <= 90
  );
}

export function distanceBetween(
  [guessLng, guessLat]: Coordinates,
  [targetLng, targetLat]: Coordinates
): number {
  const a =
    Math.sin(radians(targetLat - guessLat) / 2) ** 2 +
    Math.cos(radians(guessLat)) *
      Math.cos(radians(targetLat)) *
      Math.sin(radians(targetLng - guessLng) / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function scorePin(
  guess: Coordinates,
  target: Coordinates,
  radiusKm: number
) {
  const distanceKm = distanceBetween(guess, target);
  return { guess, distanceKm, correct: distanceKm <= radiusKm };
}

export function formatDistance(distanceKm: number, radiusKm: number): string {
  if (distanceKm > radiusKm && Math.round(distanceKm) <= radiusKm) {
    return `more than ${radiusKm} km`;
  }
  if (distanceKm > 0 && distanceKm < 0.5) return "less than 1 km";
  return `${Math.round(distanceKm).toLocaleString("en-IN")} km`;
}

export function isMapQuestion(
  q: QuizQuestion
): q is PinQuestion | MapPointQuestion | MapRegionQuestion {
  return q.type === "pin" || q.type === "map-point" || q.type === "map-region";
}

// ---------------------------------------------------------------------------
// Friendly JSON Validation (for custom / pasted quiz JSON)
// ---------------------------------------------------------------------------

function sanitizeImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
    return trimmed;
  }
  return undefined;
}

export function parseAndValidateQuiz(
  raw: unknown,
  fallbackId = "custom"
): { ok: true; pack: QuizPack } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Quiz JSON must be an object." };
  }

  const obj = raw as Record<string, unknown>;
  const title =
    typeof obj.title === "string" && obj.title.trim()
      ? obj.title.trim()
      : "Untitled Quiz";
  const description =
    typeof obj.description === "string" ? obj.description.trim() : "";
  const id =
    typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : fallbackId;
  const packCoverImage = sanitizeImageUrl(obj.coverImage);

  if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
    return { ok: false, error: "Quiz must include a non-empty questions array." };
  }

  const questions: QuizQuestion[] = [];

  for (let i = 0; i < obj.questions.length; i++) {
    const item = obj.questions[i] as Record<string, unknown>;
    if (!item || typeof item !== "object") {
      return { ok: false, error: `Question #${i + 1} must be an object.` };
    }

    const qId =
      typeof item.id === "string" && item.id.trim() ? item.id : `q-${i + 1}`;
    const category =
      typeof item.category === "string" && item.category.trim()
        ? item.category
        : "General";
    const qTitle =
      typeof item.title === "string" && item.title.trim()
        ? item.title.trim()
        : undefined;
    const coverImage = sanitizeImageUrl(item.coverImage);
    const prompt = typeof item.prompt === "string" ? item.prompt.trim() : "";
    if (!prompt) {
      return { ok: false, error: `Question #${i + 1} is missing a prompt.` };
    }

    const context =
      typeof item.context === "string" ? item.context.trim() : undefined;
    const source =
      typeof item.source === "string" && /^https?:\/\//i.test(item.source)
        ? item.source
        : undefined;

    if (item.type === "pin") {
      if (!isCoordinate(item.target)) {
        return {
          ok: false,
          error: `Question #${i + 1} ("pin") needs valid [lng, lat] target coordinates.`,
        };
      }
      const radiusKm =
        typeof item.radiusKm === "number" && item.radiusKm > 0
          ? item.radiusKm
          : 50;
      const answer =
        typeof item.answer === "string" && item.answer.trim()
          ? item.answer.trim()
          : prompt;
      questions.push({
        id: qId,
        type: "pin",
        category,
        title: qTitle,
        coverImage,
        prompt,
        answer,
        target: item.target,
        radiusKm,
        context,
        source,
      });
    } else if (item.type === "map-point") {
      if (!Array.isArray(item.points) || item.points.length < 2) {
        return {
          ok: false,
          error: `Question #${i + 1} ("map-point") needs at least 2 points.`,
        };
      }
      const points: MapPointOption[] = [];
      for (const p of item.points) {
        const pt = p as Record<string, unknown>;
        if (
          typeof pt.id !== "string" ||
          typeof pt.label !== "string" ||
          !isCoordinate(pt.coords)
        ) {
          return {
            ok: false,
            error: `Question #${i + 1} has an invalid map point entry.`,
          };
        }
        points.push({ id: pt.id, label: pt.label, coords: pt.coords });
      }
      if (
        typeof item.correctId !== "string" ||
        !points.some((p) => p.id === item.correctId)
      ) {
        return {
          ok: false,
          error: `Question #${i + 1} needs a correctId matching one of its points.`,
        };
      }
      questions.push({
        id: qId,
        type: "map-point",
        category,
        title: qTitle,
        coverImage,
        prompt,
        points,
        correctId: item.correctId,
        context,
        source,
      });
    } else if (item.type === "map-region") {
      if (
        !Array.isArray(item.correctRegions) ||
        item.correctRegions.length === 0 ||
        !item.correctRegions.every((r) => typeof r === "string")
      ) {
        return {
          ok: false,
          error: `Question #${i + 1} ("map-region") needs a correctRegions string array.`,
        };
      }
      const answer =
        typeof item.answer === "string" && item.answer.trim()
          ? item.answer.trim()
          : item.correctRegions.join(", ");
      questions.push({
        id: qId,
        type: "map-region",
        category,
        title: qTitle,
        coverImage,
        prompt,
        answer,
        correctRegions: item.correctRegions as string[],
        context,
        source,
      });
    } else {
      // Default to "mcq"
      if (!Array.isArray(item.options) || item.options.length < 2) {
        return {
          ok: false,
          error: `Question #${i + 1} ("mcq") needs at least 2 options.`,
        };
      }
      const options: McqOption[] = item.options.map((opt, idx) => {
        if (typeof opt === "string") {
          return { id: String(idx), label: opt };
        }
        const o = opt as Record<string, unknown>;
        return {
          id: typeof o.id === "string" ? o.id : String(idx),
          label: typeof o.label === "string" ? o.label : String(idx + 1),
        };
      });
      const correctId =
        typeof item.correctId === "string"
          ? item.correctId
          : typeof item.correctIndex === "number" &&
              options[item.correctIndex]
            ? options[item.correctIndex].id
            : "";
      if (!correctId || !options.some((o) => o.id === correctId)) {
        return {
          ok: false,
          error: `Question #${i + 1} needs a valid correctId or correctIndex.`,
        };
      }
      questions.push({
        id: qId,
        type: "mcq",
        category,
        title: qTitle,
        coverImage,
        prompt,
        options,
        correctId,
        context,
        source,
      });
    }
  }

  return {
    ok: true,
    pack: {
      schemaVersion:
        typeof obj.schemaVersion === "number" ? obj.schemaVersion : 1,
      id,
      title,
      description,
      coverImage: packCoverImage,
      version: typeof obj.version === "number" ? obj.version : 1,
      questions,
    },
  };
}

export const INDIA_STATES_AND_UTS = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;
