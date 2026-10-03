# Fresh Supabase project rebuild

## Scope and safety

This setup is for a **brand-new, empty Supabase project**. It creates the current application schema and security/storage configuration; it does not contain `DROP`, `TRUNCATE`, or data-wiping statements. Do not run it against the previous project or any database that contains data you need. The previous project was not connected to or modified by this workspace.

The active migration owner for the replacement project is the **Supabase CLI**. The current Prisma schema is used to generate the application baseline and Prisma Client, but Prisma Migrate/`db push`/`db reset` are kept fail-closed. The old SQL files are preserved in `supabase/archive/migrations/` and `prisma/legacy-sql/`; they are not part of the new project's active migration sequence because several assume existing tables/columns and should not be replayed on a clean database.

Never paste a database password, service-role key, access token, or connection URL into chat or commit one to Git. The earlier password/service-role value was exposed in chat; if the old project still exists, ensure those values have been revoked/rotated before using it again. Use the Supabase CLI's local login/link flow and store application secrets only in local environment files or Vercel's encrypted environment settings. `SUPABASE_SERVICE_ROLE_KEY` must never use a `NEXT_PUBLIC_` prefix.

## Active fresh-install migrations

The replacement project's active `supabase/migrations/` folder is intentionally small and ordered:

1. `20261003150000_initial_application_schema.sql` — generated offline from `prisma/schema.prisma`; creates the current application tables, relations, indexes, reservations, payment snapshots, and order display snapshots.
2. `20261003151000_storage_and_rls_security.sql` — enables RLS on all application tables, removes direct anon/authenticated table access, configures the three storage buckets, and applies owner/admin access controls.
3. `20261003152000_seed_disabled_payment_methods.sql` — inserts Cash App and PayPal rows disabled, so checkout stays closed until real recipient details are configured.

The old H-10 migration is archived, not replayed: the current Prisma baseline already includes the snapshot columns, and its historical backfill is only relevant when upgrading the old populated database. For the replacement project there are no historical orders to backfill.

## Apply to the new project

1. In Supabase Dashboard, create a **new project**. Do not paste its credentials here. The new project itself is the clean reset; do not manually drop Supabase-managed `auth`, `storage`, or extension schemas.
2. From the repository on your PC, use Supabase CLI login and link commands. Keep the project reference and database password in your local CLI/session; do not put them in source files:

   ```sh
   npx supabase login
   npx supabase link --project-ref <NEW_PROJECT_REF>
   npx supabase migration list
   ```

   Confirm the linked target is the new empty project before proceeding. It should not show application migrations already applied there.
3. Review the pending migration list, then push the migrations:

   ```sh
   npx supabase db push --dry-run
   npx supabase db push
   npx supabase migration list
   ```

   If your installed CLI does not support `--dry-run`, inspect `npx supabase db push --help` and use the supported preview option before the actual push. Do not use `--include-all` to force old migrations into the new project.
4. Run `supabase/verify/fresh-install.sql` in the new project's SQL Editor. Expected results: all 12 app tables exist; RLS is enabled and not forced on each; anon/authenticated cannot directly select app tables; `payment-proofs` is private; product-images and user-avatars are public; payment methods exist but are disabled; all three active migration versions are recorded.
5. In the new project's Supabase Dashboard, set Authentication → URL Configuration to the production site and allow the exact production callback `https://www.lilywaistline.com/auth/callback` plus local development `http://localhost:4000/auth/callback`. Enable email confirmations and configure the project's email delivery settings. The checked-in `config.toml` is for local Supabase only; hosted Auth settings must be set in the dashboard.
6. Create the first account through the app and verify its email. Copy `supabase/bootstrap/promote-first-admin.sql.template` to a temporary local file, replace the email placeholder with the verified account you control, and run that SQL once in the new project's SQL Editor. It promotes exactly one matching account in both the Prisma-backed User table and Supabase Auth metadata. Sign out and back in afterward.
7. In admin settings, enter and verify the real payment recipients before enabling either payment method. No customer or admin credentials are seeded by these migrations.
8. Only after schema/security checks pass, replace Vercel's database URL, Supabase URL, anon key, and server-only service-role key with values from the new project, then redeploy and test signup, admin access, product-image upload, avatar upload, payment-proof upload/read, and a test order. Use the pooled runtime URL for `DATABASE_URL` and the direct/session connection URL for `DIRECT_URL`; Prisma schema tools now read `DIRECT_URL`.

## Verification and limitations

`supabase/verify/fresh-install.sql` is read-only and avoids customer PII and payment-recipient values. Keep its output with the rebuild notes. After the push, run the normal app tests/build and perform the smoke checks above before using the new project.

This workspace has no Docker daemon, so it cannot run a local Supabase stack or execute these migrations against a database for rehearsal. The baseline was generated from the checked-in Prisma schema, and the SQL/policy source is statically reviewed; the scripts have **not** been applied to any database. A successful remote migration list plus the verification queries and application smoke tests are still required before calling the rebuild complete.
