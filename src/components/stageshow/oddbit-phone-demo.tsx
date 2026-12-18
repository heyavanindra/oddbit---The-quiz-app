"use client";

import { LogoMark } from "@/components/brand/logo";
import type { Act } from "./kit/act";
import { Stage } from "./kit/stage";
import { Phone } from "./kit/phone";
import { Expand } from "./kit/motion/Expand";
import { Roll } from "./kit/motion/Roll";
import { States } from "./kit/motion/States";
import { Icon } from "./kit/parts/Icon";
import { Meter } from "./kit/parts/Meter";
import { Bar } from "./kit/window";
import "./oddbit-look.css";
import "./oddbit-phone-demo.css";

// Oddbit phone-first landing demo, modeled on stageshow gold `phone-touch`.
// Story in 4 beats:
// 1. Opening (context): Oddbit phone app on "World Cities" interactive route.
// 2. Tap (action): Finger taps the highlighted "Istanbul" card -> Expand opens
//    the card seamlessly into the full quiz screen.
// 3. Answer & Check (payoff): Finger taps "Bosphorus", then "Check answer" ->
//    option turns emerald correct, check icon appears, score rolls 2/4 -> 3/4,
//    progress meter advances, button morphs to "Next stop".
// 4. Caused Reset: Finger taps Close -> card folds smoothly back into the list,
//    state resets unseen behind the closed clip via a.snap.

type S = {
  open: boolean;
  picked: number | null;
  checked: boolean;
  score: number;
};

const START: S = { open: false, picked: null, checked: false, score: 2 };
const POSTER: S = { open: true, picked: 1, checked: true, score: 3 };

const CARD = { x: 16, h: 122 };
const TOPS = [164, 300, 436];
const PICK = 1;
const HEADER = 212;
const REST = { x: 210, y: 290 };

const OPTIONS = [
  { key: "1", label: "Gibraltar" },
  { key: "2", label: "Bosphorus" },
  { key: "3", label: "Malacca" },
];

const script = async (a: Act<S>) => {
  await a.wait(1000);
  a.mark("tap-card");
  await a.click("card");
  a.put({ open: true });
  await a.wait(1100);

  a.mark("pick-answer");
  await a.click("opt-1");
  a.put({ picked: 1 });
  await a.wait(650);

  a.mark("check");
  await a.click("action");
  a.put({ checked: true, score: 3 });
  await a.wait(2200);

  a.mark("close");
  await a.click("close");
  a.put({ open: false });
  await a.wait(850);

  // Hidden behind closed card clip now: reset question unseen
  await a.snap({ picked: null, checked: false, score: 2 });
  await a.move(REST);
  await a.wait(300);
};

export function OddbitPhoneDemo({
  theme = "light",
}: {
  theme?: "light" | "dark";
}) {
  const isDark = theme === "dark";

  return (
    <Stage<S>
      width={420}
      height={540}
      compact={{ below: 410, width: 358, height: 520 }}
      initial={START}
      poster={POSTER}
      script={script}
      theme={theme}
      cursor={{ at: REST, style: "touch" }}
      className="look-oddbit ob-demo ss-fade-b"
    >
      {(s, rect, layout) => {
        const top = TOPS[PICK];
        return (
          <>
            <Phone
              width={layout === "compact" ? 326 : 316}
              dark={isDark}
              className="ob-phone"
              data-open={s.open || undefined}
            >
              {/* Route / Map List Screen */}
              <div className="ob-list" data-back={s.open || undefined}>
                <header className="ob-head">
                  <div className="ob-brand-row">
                    <span className="ob-mini-mark">
                      <LogoMark width={14} height={14} aria-hidden />
                    </span>
                    <Bar w={78} h={7} r={3.5} tone={3} />
                  </div>
                  <div className="ob-head__row">
                    <div className="ob-title">World Cities</div>
                    <span className="ob-progress-pill">2 / 4</span>
                  </div>
                </header>

                {/* Stop 1: Completed */}
                <div className="ob-card ob-card--done" style={{ top: TOPS[0] }}>
                  <div className="ob-card__top">
                    <span className="ob-stop-dot ob-stop-dot--done">
                      <Icon name="check" size={10} stroke={2.4} />
                    </span>
                    <Bar w={52} h={7} r={3.5} tone={2} />
                  </div>
                  <div className="ob-card__name">Tokyo</div>
                  <Bar w={92} h={7} r={3.5} tone={2} />
                </div>

                {/* Stop 2: Measurement slot for the Expand card */}
                <span
                  className="ob-slot"
                  data-target="card"
                  style={{ top: TOPS[1] }}
                />

                {/* Stop 3: Upcoming filler card */}
                <div className="ob-card ob-card--next" style={{ top: TOPS[2] }}>
                  <div className="ob-card__top">
                    <span className="ob-stop-dot" />
                    <Bar w={48} h={7} r={3.5} tone={2} />
                  </div>
                  <Bar w={108} h={13} r={4} tone={3} />
                  <Bar w={76} h={7} r={3.5} tone={2} />
                </div>
              </div>

              {/* Stop 2 Card <-> Expanded Quiz Screen (single continuous element) */}
              <div
                className="ob-press"
                style={{ transformOrigin: `50% ${top + CARD.h / 2}px` }}
              >
                <Expand
                  className="ob-detail"
                  open={s.open}
                  from={rect("card")}
                  radius={20}
                  duration={580}
                >
                  <div
                    className="ob-detail__inner"
                    style={{
                      transform: `translateY(${s.open ? 0 : CARD.h - HEADER}px)`,
                    }}
                  >
                    {/* Periwinkle Sketchbook Map Hero Banner */}
                    <div
                      className="ob-hero"
                      style={{
                        clipPath: s.open
                          ? "inset(0px 0px 0px 0px round 0px 0px 0px 0px)"
                          : `inset(0px ${CARD.x}px 0px ${CARD.x}px round 0px 0px 20px 20px)`,
                      }}
                    >
                      {/* Subtle sketchbook route graphic inside banner */}
                      <svg
                        viewBox="0 0 320 212"
                        className="ob-map-art"
                        aria-hidden
                      >
                        <path
                          d="M-12 138 C 54 118, 92 156, 152 104 S 246 72, 336 96"
                          fill="none"
                          stroke="#5347E6"
                          strokeWidth="3"
                          strokeDasharray="6 6"
                          strokeLinecap="round"
                          opacity="0.45"
                        />
                        <path
                          d="M-12 138 C 54 118, 92 156, 152 104"
                          fill="none"
                          stroke="#5347E6"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <circle
                          cx="152"
                          cy="104"
                          r="14"
                          fill="#5347E6"
                          opacity="0.16"
                        />
                        <circle
                          cx="152"
                          cy="104"
                          r="6.5"
                          fill="#FE9514"
                          stroke="#141210"
                          strokeWidth="2.2"
                        />
                      </svg>

                      <span className="ob-close" data-target="close">
                        <Icon name="close" size={14} stroke={2} />
                      </span>

                      <div
                        className="ob-hero__text"
                        style={{
                          transform: `translateX(${s.open ? 0 : CARD.x}px)`,
                        }}
                      >
                        <span className="ob-hero__kicker">
                          Stop 2 · Map Quiz
                        </span>
                        <div className="ob-hero__title">Istanbul</div>
                      </div>
                    </div>

                    {/* Quiz Body */}
                    <div className="ob-body">
                      <div className="ob-question">
                        Which strait divides Istanbul?
                      </div>

                      <div className="ob-options">
                        {OPTIONS.map((opt, idx) => {
                          const isPicked = s.picked === idx;
                          const isCorrect = s.checked && idx === 1;
                          return (
                            <div
                              key={opt.key}
                              data-target={`opt-${idx}`}
                              data-picked={isPicked || undefined}
                              data-correct={isCorrect || undefined}
                              className="ob-option"
                            >
                              <span className="ob-option__key">{opt.key}</span>
                              <span className="ob-option__label">
                                {opt.label}
                              </span>
                              <span
                                className="ob-option__mark"
                                data-show={isCorrect || undefined}
                              >
                                <Icon name="check" size={12} stroke={2.6} />
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Rolling score + meter */}
                      <div className="ob-score-row">
                        <span className="ob-score-label">Score</span>
                        <span className="ob-score-val">
                          <Roll>{`${s.score}/4`}</Roll>
                        </span>
                      </div>
                      <Meter value={s.score / 4} className="ob-meter" />

                      {/* Action button (morphs label on same element via States) */}
                      <span
                        className="ob-cta"
                        data-target="action"
                        data-ready={s.picked !== null || undefined}
                        data-done={s.checked || undefined}
                      >
                        <States
                          value={s.checked ? "next" : "check"}
                          states={{
                            check: <span>Check answer</span>,
                            next: <span>Next stop</span>,
                          }}
                        />
                      </span>
                    </div>
                  </div>
                </Expand>
              </div>
            </Phone>
          </>
        );
      }}
    </Stage>
  );
}
