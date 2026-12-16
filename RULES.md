# Practice Test Product Rules

## Core Scope

- Practice test web app focused on map-based and objective practice questions.
- Keep the existing visual system (`#F0F8FF` Day / `#101014` Night, `GoeistSans`, matte cards, paper-highlighter option selection, and homepage hanging rope animations).
- Mobile-first usability on phone screens alongside desktop.

## Copy & UI Text Rules

- Do not copy internal specification or prompt wording into the UI as headings, subtitles, labels, badges, or descriptions.
- Keep all UI text short and plain (for example: `Start test`, `Tests`, `Start`, `Previous`, `Next`, `Skip`, `Mark`, `Clear`, `Submit`, `Retake`).
- Do not add taglines or promotional lines.

## Question Types (Only These Three)

1. **`map`** (CSV type `map`): A single place is marked on the map at `(latitude, longitude)` and the user picks its name from 4 options.
   - The map must not display any label, tooltip, or accessible text that reveals the answer.
   - Maps must render India's official boundaries (Survey of India Administrative Boundary Database geometry via local GeoJSON; never third-party basemaps with non-official boundaries).
2. **`statements`** (CSV type `statement`): A list of numbered statements is shown, followed by 4 options about which or how many statements are correct.
3. **`pairs`** (CSV type `match`): A list of pairs is shown, followed by 4 options about how many or which pairs are correctly matched.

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
  - Each set has a time limit configured in the admin dashboard and stored in the database.
  - Auto-submits when the timer reaches `00:00`.
- **Navigation & Persistence**:
  - Users can move freely between questions (`Previous`, `Next`, and clickable question number list), skip questions, clear a selection, and mark questions for review.
  - A page refresh must not lose selected answers, marked-for-review state, current question index, or restart the countdown timer.
- **Result Reveal**:
  - Correct answers, explanations, and `source_url` links appear **only after the test is submitted**.

## Set Settings & Visibility

- Free or paid status is set **once per set**, never on individual questions.
- The database stores each set's:
  - `slug`: unique key used in the quiz URL
  - `name`: set display name (from the CSV `test` column)
  - `access`: `"free" | "paid" | null`
  - `time_limit_minutes`: `number | null`
- **Hidden by default**: The import form starts with Draft selected. Publishing requires an explicit visibility choice (`"free"` or `"paid"`) and a positive time limit.
- **Paid/hidden isolation**: Only `"free"` sets are listed publicly. Paid and hidden sets are never listed, and their questions or answers are never sent to the browser.

## CSV Import

- Each set of questions comes as its own CSV file with these columns:
  `id, test, type, topic, static_or_news, news_month, question, statements_or_pairs, latitude, longitude, option_a, option_b, option_c, option_d, correct_option, explanation, source_url`
- The `quiz` or `test` column gives the set name.
- Upload through `/admin`. A matching slug replaces that set's questions and settings in one transaction.
- Validation rules (atomic — nothing is saved if any row fails):
  - Rejects missing columns, missing/inconsistent `test` set name, invalid `type` (`map`, `statement`, `match`), invalid `static_or_news` (`static`, `news`).
  - Stops and names the exact CSV row if `id` is missing or repeated, `question` or any option (`option_a`–`option_d`) is missing, `correct_option` is missing or does not name exactly one available option, a `map` row lacks valid numeric `latitude`/`longitude`, or a `statement`/`match` row lacks valid `statements_or_pairs`.
  - `news_month` and `source_url` may be empty (`null`).

## Future Architecture & Security Rules (Not Built Yet, Leave Room For)

Planned next stages: Supabase database, login, wrong-answer revision, accuracy by topic, and paid packs via Razorpay.

- **No answer leakage**: Paid/hidden sets and `correct_option` / answer keys must never be sent to users who have not paid or before submission.
- **Server-side scoring**: All test grading runs on the server through `/api/quiz/submit`.
- **Database security**: Row Level Security (RLS) must be enabled on all Supabase tables.
- **Payment verification**: Razorpay payments must be confirmed on the server (signature/webhook verification) before unlocking paid packs.
- **Secrets**: No secret keys (`SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, webhook secrets) may exist in front-end code or `NEXT_PUBLIC_*` variables.
