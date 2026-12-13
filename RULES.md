# Practice Test Product Rules

## Core Scope
- Practice test web app focused on map-based and objective practice questions.
- Keep the existing visual system (`#F0F8FF` Day / `#101014` Night, `GoeistSans`, matte cards, paper-highlighter option selection, and homepage hanging rope animations).
- Mobile-first usability on phone screens alongside desktop.

## Copy & UI Text Rules
- Do not copy internal specification or prompt wording into the UI as headings, subtitles, labels, badges, or descriptions.
- Keep all UI text short and plain (for example: `Start test`, `Previous`, `Next`, `Skip`, `Mark`, `Clear`, `Submit`, `Retake`).
- Do not add taglines or promotional lines.

## Question Types (Only These Three)
1. **`map`**: A single place is marked on the map at `(latitude, longitude)` and the user picks its name from 4 options.
   - The map must not display any label, tooltip, or accessible text that reveals the answer.
   - Maps must render India's official boundaries (Survey of India Administrative Boundary Database geometry via local GeoJSON; never third-party basemaps with non-official boundaries).
2. **`statements`**: A list of numbered statements is shown, followed by 4 options about which or how many statements are correct.
3. **`pairs`**: A list of pairs is shown, followed by 4 options about how many or which pairs are correctly matched.

## Explicitly Removed Features
- No pin-drop questions.
- No distance-based scoring.
- No score sharing UI or share links.
- No other question types beyond `map`, `statements`, and `pairs`.

## Test Behaviour & Scoring
- **Marking scheme**:
  - Correct answer: **`+2`** marks.
  - Wrong answer: **`-2/3`** marks (exact one-third of 2 marks).
  - Skipped / unanswered: **`0`** marks.
  - Keep exact values during summation and **round only the final total to two decimal places**.
- **Timer**:
  - Each test defines its own time limit (`time_limit_minutes`) in the JSON dataset (`7` minutes for the 6-question sample test).
  - Auto-submits when the timer reaches `00:00`.
- **Navigation & Persistence**:
  - Users can move freely between questions (`Previous`, `Next`, and clickable question number list), skip questions, clear a selection, and mark questions for review.
  - A page refresh must not lose selected answers, marked-for-review state, current question index, or restart the countdown timer.
- **Result Reveal**:
  - Correct answers, explanations, and `source_url` links appear **only after the test is submitted**.

## Question JSON Schema
Every question record in the single JSON file (`src/data/sample-test.json`) contains these 14 fields:
- `id`
- `type` (`"map" | "statements" | "pairs"`)
- `topic`
- `static_or_news` (`"static" | "news"`)
- `news_month` (`string | null`)
- `question`
- `statements_or_pairs` (`string[] | Array<{ left: string; right: string }> | null`)
- `latitude` (`number | null`)
- `longitude` (`number | null`)
- `options` (4 options)
- `correct_option`
- `explanation`
- `source_url`
- `free_or_paid` (`"free" | "paid"`)

## Future Architecture & Security Rules (Not Built Yet, Leave Room For)
Planned next stages: Supabase database, login, CSV question import, wrong-answer revision, accuracy by topic, free sets, and paid packs via Razorpay.
- **No answer leakage**: Paid questions and `correct_option` / answer keys must never be sent to users who have not paid or before submission.
- **Server-side scoring**: All test grading runs on the server (`/api/test/submit` -> future Supabase-backed handler).
- **Database security**: Row Level Security (RLS) must be enabled on all Supabase tables.
- **Payment verification**: Razorpay payments must be confirmed on the server (signature/webhook verification) before unlocking paid packs.
- **Secrets**: No secret keys (`SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, webhook secrets) may exist in front-end code or `NEXT_PUBLIC_*` variables.
