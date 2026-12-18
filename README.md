# Oddbit

Oddbit is a timed practice quiz app with map, statement, and matching questions. The frontend includes a playable Biosphere Reserve example, the results screen, and an admin dashboard preview.

## Local setup

Use Node.js 22.13 or later in the Node 22 series and the Bun version pinned in [package.json](package.json).

1. Run `bun install --frozen-lockfile`.
2. Run `bun run dev` and open [Oddbit](http://localhost:3000).

Open [/quizes](http://localhost:3000/quizes) to play the example. The browser scores the answers and saves your attempt locally. Open [/admin](http://localhost:3000/admin) to sign in as a Neon Auth admin and import quizzes, or select **Preview dashboard** to try the form locally. You can use the [Biosphere Reserve example JSON](examples/biosphere-reserve.json). Preview changes reset when you exit the dashboard.

## Neon

[neon.ts](neon.ts) declares Managed Better Auth alongside Lakebase Postgres. Run `neon deploy` from the linked project to pull the branch settings into your local environment file. The app uses the Neon HTTP driver and `DATABASE_URL` for reads and batched transactions. Drizzle migrations use `DATABASE_URL_UNPOOLED`. Sign-in uses `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET`. Generate the cookie secret with `openssl rand -base64 32`.

The quiz catalog's login dialog uses Managed Better Auth through the same-origin `/api/auth` route. Configure your app's HTTPS origin in Neon's trusted domains and use your production Google OAuth credentials there. Set the same Neon environment variables in your hosting environment when deploying the app.

`GET /api/auth/get-session` returns the current session or `null`. With a signed-in session, `GET /api/health` runs a read-only Postgres query and returns `{"status":"ok","database":"ok"}`. Signed-in admins can see saved drafts, scheduled quizzes, and published quizzes in the dashboard.

The `quizzes.create` tRPC mutation accepts the contents of a quiz JSON file from a signed-in Neon Auth admin. To call it from an API client, send `POST /api/trpc/quizzes.create` with the file contents as `application/json`. It creates the quiz, its questions, and their options in one transaction. The `isCorrect` flag on each option stores the answer key. Omit `publishedAt` to save a draft. To publish, supply an ISO timestamp, `access` of `"free"` or `"paid"`, and `timeLimitMinutes`.

## Project structure

| Path                        | What belongs there                                          |
| --------------------------- | ----------------------------------------------------------- |
| `src/app`                   | Next.js route entry files and route metadata                |
| `src/features/quiz`         | Quiz UI, quiz creation, browser scoring, and saved attempts |
| `src/features/admin`        | Admin UI, JSON preview, and quiz settings validation        |
| `src/schema`                | Shared TypeScript types and Zod schemas grouped by feature  |
| `src/styles`                | Global styles imported by the root layout                   |
| `src/components`, `src/lib` | Shared UI, landing components, and browser utilities        |

Keep UI components, helpers, schemas, and styles outside `src/app`. Keep shared types and runtime validation under `src/schema/<feature>/`, using `*.types.ts` or `types.ts` for types and `*.schema.ts` for Zod schemas. Keep browser logic in each feature’s `client/` folder. Infer types from their Zod schemas where a runtime schema exists. Keep one-component helpers with their component.

## Checks

Run `bun run format` to apply the repository's Prettier rules, or `bun run format:check` to check formatting.

Husky uses lint-staged to check formatting and lint staged files before each commit. The checks report problems for you to fix and stage. Run `bun run check:staged` to check the staged changes manually or `bun run prepare` to reinstall the hook.

```bash
bun run check
```

Use this command for full verification locally and in CI. It checks Prettier formatting, runs ESLint with zero warnings allowed, generates Next.js route types and checks TypeScript, then runs the Bun tests. The app and test suite run without environment variables.
