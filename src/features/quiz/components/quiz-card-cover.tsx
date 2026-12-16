import { resolveCoverIllustration } from "@/features/quiz/covers";

interface QuizCardCoverProps {
  slug: string;
  coverImage?: string | null;
}

/**
 * Full-bleed editorial poster cover artwork for quiz list cards.
 * Uses the illustration's sky color for the upper typography zone and
 * soft-masks the top edge of the bottom-anchored illustration for a seamless blend.
 */
export function QuizCardCover({ slug, coverImage }: QuizCardCoverProps) {
  const illustration = resolveCoverIllustration(coverImage, slug);

  return (
    <div
      aria-hidden
      style={{ backgroundColor: illustration.skyColor }}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={illustration.src}
        alt=""
        loading="eager"
        decoding="async"
        style={{
          maskImage: "linear-gradient(to bottom, transparent 0%, black 18%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 18%)",
        }}
        className="absolute inset-x-0 bottom-0 h-auto w-full select-none object-cover object-bottom transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_62%,rgba(10,10,20,0.48)_100%)]" />
    </div>
  );
}
