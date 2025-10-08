# OpsDB CRM

Enterprise-grade but compact CRM tailored for insurance sales organizations. Built with Next.js App Router, Supabase Postgres, and Tailwind UI for rapid onboarding and compliant operations.

## Features
- Google OAuth via Supabase Auth with middleware-protected dashboard routes.
- SQL-first data model with migrations covering leads, activities, audit logging, and automation workflows.
- RLS policies enforcing RBAC: managers/admins have global edit access; agents edit owned leads with PII masking otherwise.
- Lead lifecycle API: list, claim, assign, recycle, enroll, plus webhook ingestion for GoHighLevel and Apollo.
- Lead detail experience with merged timeline, audit tab, quick actions, and admin panel for users/teams.
- Vitest coverage for masking utilities, stage validation, API smoke tests, and migration policy verification.

## Getting Started
1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Environment**: copy `.env.example` to `.env.local` and set Supabase + Google OAuth credentials.
3. **Database**: point `DATABASE_URL` to your Supabase Postgres connection (service role required for migrations).
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
4. **Development server**
   ```bash
   npm run dev
   ```
5. **Testing & QA**
   ```bash
   npm run lint
   npm run typecheck
   npm run test
   ```

## Architecture Notes
- `lib/db/pool.ts` injects `app.user_id` for each request to attribute audit logs and respect RLS policies.
- SQL migrations define views (`lead_detail`, `leads_overview`, `lead_timeline`) consumed by the UI and APIs.
- Webhooks are designed idempotently with JSON payload validation via Zod.
- Scripts under `scripts/` offer idempotent migrations, seeding, and reset helpers.

## Mermaid Data Flow
See [`docs/DIAGRAM.md`](docs/DIAGRAM.md) for integration overview of Apollo imports, OpsDB processing, and GoHighLevel feedback loop.

## Metabase Dashboard
`docs/METABASE.md` outlines cards for SLA attainment, queue health, and reply rates to instrument revenue operations.

## Next Steps
1. Renewals engine for policy upsell automation.
2. Commission ledger to reconcile payouts.
3. Dedupe merge wizard for cross-source hygiene.
