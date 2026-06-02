# [Project name]

_Replace the heading above with the project's name, and this line with one sentence describing what this app does for users._

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

**Is My Site Exposed?** — a passive website security scanner. A user enters a URL and gets an
instant report: an animated A–F score gauge plus collapsible per-category checks for security
headers, TLS/SSL, cookie flags, information disclosure, DNS/email (SPF/DMARC), and informational
Privacy & GDPR signals. Passive analysis only — no intrusive testing.

- Frontend: `artifacts/is-my-site-exposed` (React + Vite)
- Backend scan logic: `artifacts/api-server/src/lib/checks/*` + `lib/score.ts`, exposed at `POST /api/scan`
- GDPR category is informational only and excluded from the overall score (see `lib/score.ts`)
- Scanner blocks private/internal targets (SSRF guard in `artifacts/api-server/src/lib/ssrf.ts`)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
