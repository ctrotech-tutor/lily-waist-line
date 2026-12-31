# Database migration workflow

## Selected migration owner

The replacement project will use the **Supabase CLI** as the single deployment owner for database DDL, including application tables, RLS, Storage policies, and bucket configuration. `prisma/schema.prisma` remains the application model and source used to generate the initial clean-install baseline and Prisma Client.

The active `supabase/migrations/` folder contains a new baseline sequence for a **brand-new, empty Supabase project only**. It includes the current application schema, security/storage configuration, and disabled payment-method defaults. The previous timestamped Supabase SQL files are preserved under `supabase/archive/migrations/`; the two loose Prisma SQL files are preserved under `prisma/legacy-sql/`. These are historical artifacts and are not part of the fresh-project sequence. In particular, do not replay the archived H-10 backfill against the new project: current schema already includes the snapshot fields and a fresh project has no historical orders to backfill. The archived performance-index script contains several indexes duplicating Prisma-declared indexes; custom indexes should be reintroduced only after confirming a relevant query and measuring its plan on realistic data.

No database has been connected to or modified by this workspace. The new baseline has not yet been applied to a live project or rehearsed against a local Supabase stack.

## Fresh project only: apply and verify

Follow `docs/fresh-supabase-rebuild.md` for the complete procedure. At a high level:

1. Create a separate, empty Supabase project; do not use the archived project's credentials or database.
2. Authenticate/link the local Supabase CLI without pasting credentials into chat or committing them.
3. Review the pending migration list, then use `supabase db push` to apply only the three active migrations.
4. Run `supabase/verify/fresh-install.sql`, create and promote one verified first admin, configure payment recipients, and smoke-test the app before changing Vercel environment values.

Do not run this baseline against any existing database. It contains ordinary `CREATE TYPE`, `CREATE TABLE`, and index DDL, not a destructive reset; it is not designed to merge into a partially populated schema. The old project should be retired separately in the Supabase Dashboard if it is no longer needed.

## Prisma safeguards

Prisma Client generation and runtime queries remain part of the application. Prisma schema tools use `DIRECT_URL`; runtime queries use the pooled `DATABASE_URL`. Prisma Migrate is not the selected deployment owner for this project. Therefore `db:migrate`, `db:migrate:deploy`, `db:push`, and `db:reset` all pass through `tools/check-prisma-migration-history.mjs` and remain blocked because there is no verified Prisma migration baseline or marker. Use the Supabase CLI for new database migrations.

Do not add `PRISMA_MIGRATIONS_VERIFIED` to make Prisma commands run. If the project later changes migration owners, that requires a separate, reviewed reconciliation and clean-install/upgrade rehearsal.

## Validation limits

The fresh baseline was generated from the checked-in Prisma schema, and source-level regression tests cover its required fields and security invariants. The workspace has no Docker daemon, so local Supabase migrations and policy behavior could not be executed here. The owner still needs to run the clean project migrations, verification SQL, and app smoke tests before treating the database as ready. The earlier failed H-10 SQL Editor attempt is not used as the new project's baseline and remains unverified for the old project.
