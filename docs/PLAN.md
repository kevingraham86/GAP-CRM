# Implementation Plan

## Milestones
1. **Scaffold & Tooling**: Initialize Next.js App Router project structure with Tailwind, Supabase helpers, Vitest, and lint/typecheck tooling. Provide package scripts and base layout components.
2. **Database Layer**: Author SQL migrations for core CRM schema, RLS policies, masking function, audit triggers, and seed data scripts. Supply DB helper utilities.
3. **Auth & Session**: Integrate Supabase Google OAuth, middleware to enforce auth, and server utilities that propagate `app.user_id` into Postgres sessions.
4. **Core APIs**: Implement REST endpoints for lead management, notes, enrollments, and webhooks with Zod validation, RBAC, and audit integration.
5. **UI Pages**: Build Leads list, Lead detail with tabs, admin users & teams, including timeline rendering and quick actions.
6. **Testing & Docs**: Add Vitest coverage (masking, stage validation, API smoke), document setup in README, provide `.env.example`, Mermaid dataflow diagram, and Metabase dashboard spec.

## Target File Tree
```
/README.md
/.env.example
/app/
  layout.tsx
  page.tsx
  (auth)/signin/page.tsx
  (dashboard)/layout.tsx
  (dashboard)/leads/page.tsx
  (dashboard)/leads/[id]/page.tsx
  (dashboard)/admin/users/page.tsx
  api/... (route handlers)
/components/
  ui/*
  leads/*
/lib/
  db.ts
  auth.ts
  rbac.ts
  validators.ts
  timeline.ts
/supabase/
  migrations/0001_init.sql
  seed.sql
  policies/
/docs/
  PLAN.md
  DIAGRAM.md
  METABASE.md
/tests/
  unit/*.test.ts
  app/*.test.ts
```

## Notes
- Keep implementation modular with shared service layer functions reused by route handlers and tests.
- Ensure SQL migrations are idempotent and include comments for maintainability.
- Provide light but functional Tailwind-based UI with accessible components.
