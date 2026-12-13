"use client";

import {
  Badge,
  Bar,
  Code,
  LockScreen,
  Notification,
  Phone,
  Stage,
  Window,
  WALLPAPER,
} from "./kit";
import "./oddbit-look.css";
import "./json-to-phone-demo.css";

// Oddbit "One JSON file -> Instant phone quiz" device pair, modeled directly on
// stageshow gold `device-pair`.
// Wide: JSON editor window pinned top-left running off bottom; dark iPhone
// straddles the right margin with an Oddbit share notification.
// Compact (phone column 358px): sidebar drops, JSON window bleeds off right,
// phone stands whole across at true iOS scale with its notification intact.

const QUIZ_JSON = [
  "{",
  '  "title": "World Cities",',
  '  "map": "route",',
  '  "stops": [',
  "    {",
  '      "city": "Istanbul",',
  '      "ask": "Which strait?",',
  '      "answer": "Bosphorus"',
  "    }",
  "  ]",
  "}",
];

function OddbitAppGlyph() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden>
      <rect x="4" y="4" width="18" height="18" rx="5" fill="#141210" />
      <rect x="26" y="4" width="18" height="18" rx="5" fill="#141210" />
      <rect x="4" y="26" width="18" height="18" rx="5" fill="#141210" />
      <circle cx="35" cy="35" r="9" fill="#5347E6" />
    </svg>
  );
}

export function JsonToPhoneDemo({ theme = "light" }: { theme?: "light" | "dark" }) {
  return (
    <Stage
      width={680}
      height={390}
      compact={{ below: 620, width: 358, height: 390 }}
      theme={theme}
      className="look-oddbit jp-section"
    >
      {(_s, _rect, layout) => (
        <>
          <Window url="oddbit.app/studio" className="jp-window">
            <aside className="jp-sidebar">
              <div className="jp-logo">oddbit</div>
              {[54, 42, 60, 48].map((w, i) => (
                <div
                  key={i}
                  className="jp-nav"
                  data-active={i === 0 || undefined}
                >
                  <Bar w={9} h={9} r={3} tone={i === 0 ? 4 : 2} />
                  <Bar w={w} h={5} tone={i === 0 ? 4 : 2} />
                </div>
              ))}
            </aside>

            <div className="jp-main">
              <div className="jp-head">
                <span className="jp-file">world-cities.json</span>
                <Badge tone="accent">Shareable</Badge>
              </div>
              <Code lines={QUIZ_JSON} className="jp-code" />
            </div>
          </Window>

          <Phone
            width={layout === "compact" ? 264 : 236}
            frame="pro"
            dark
            wallpaper={WALLPAPER}
            className="jp-phone"
          >
            <LockScreen size="satellite" stack="top">
              <Notification
                icon={<OddbitAppGlyph />}
                title="Oddbit · World Cities"
                body="Maya shared a 4-stop map quiz"
              />
            </LockScreen>
          </Phone>
        </>
      )}
    </Stage>
  );
}
