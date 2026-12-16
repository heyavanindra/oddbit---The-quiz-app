# Oddbit

Oddbit is a timed practice quiz app with map, statement, and matching questions. Next.js serves the quiz player and admin dashboard. Turso stores quiz sets, questions, and Better Auth data.

## Local setup

Use Node.js 22.13 or later in the Node 22 series and the Bun version pinned in [package.json](package.json).

1. Install dependencies with `bun install --frozen-lockfile`.
2. Create `.env.local` in the project root and fill in the values for your development environment.

   ```dotenv
   TURSO_DATABASE_URL=
   TURSO_AUTH_TOKEN=
   BETTER_AUTH_URL=http://localhost:3000
   BETTER_AUTH_SECRET=
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   ADMIN_EMAIL=
   ```

   Use the Google OAuth callback `http://localhost:3000/api/auth/callback/google`. Set `ADMIN_EMAIL` to the Google account you will use to manage quizzes.

3. Apply the schema to your development Turso database with `bun --env-file=.env.local run drizzle-kit push`.
4. Run `bun run dev` and open [Oddbit](http://localhost:3000).

## Import a quiz

1. Sign in with your admin account at [/admin](http://localhost:3000/admin).
2. Upload a CSV. The [Biosphere Reserve example](examples/biosphere-reserve.csv) contains 12 questions and can be imported as-is.
3. Review the preview and save a draft, or select visibility and enter a time limit of 1–300 whole minutes to publish. To reproduce the sample's original settings, choose Free visibility, the Wetlands cover, and a 14-minute limit.

Each question needs one correct option. An invalid row rejects the whole CSV. Importing a title whose slug already exists replaces that set's questions and applies the selected settings.

The former `bun run import:csv` command wrote JSON files that the app no longer reads. Upload the original CSV through the dashboard to add it to Turso.

## Project structure

| Path                        | What belongs there                                                                |
| --------------------------- | --------------------------------------------------------------------------------- |
| `src/app`                   | Next.js route entry files and route metadata                                      |
| `src/features/quiz`         | Quiz UI, CSV parsing, submission and session schemas, quiz types, and scoring     |
| `src/features/admin`        | Admin UI, settings validation, browser requests, and database writes              |
| `src/features/auth`         | Better Auth setup, sessions, permission definitions, and administrator protection |
| `src/db`                    | The database connection and Drizzle table definitions                             |
| `src/styles`                | Global styles imported by the root layout                                         |
| `src/components`, `src/lib` | Shared UI, landing components, and browser utilities                              |

Keep UI components, helpers, schemas, and styles outside `src/app`. Within a feature, keep shared types in `types.ts`, runtime validation in `*.schema.ts`, browser logic in `client/`, and database queries in `server/`. Infer API types from their Zod schemas so they stay in sync. Keep one-component helpers with their component.

## Checks

Run `bun run format` to apply the repository's Prettier rules, or `bun run format:check` to check formatting.

Husky uses lint-staged to check formatting and lint staged files before each commit. The checks report problems for you to fix and stage. Run `bun run check:staged` to check the staged changes manually or `bun run prepare` to reinstall the hook.

```bash
bun run check
```

Use this command for full verification locally and in CI. It checks Prettier formatting, runs ESLint with zero warnings allowed, generates Next.js route types and checks TypeScript, then runs the Bun tests. The test suite uses disposable fixtures and works without `.env.local`, Turso credentials, or Google OAuth credentials.
