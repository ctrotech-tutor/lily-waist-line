# `src/` - New Architecture (Greenfield Rebuild)

This directory is the home of the rebuilt Lily Waist Line platform. The legacy
code that this replaces lives in `archive/legacy/` for reference/parity and will
be removed at the final cutover.

## Principles
- **Vertical slices**: each business domain owns its actions, components, schemas, queries, and hooks under `features/`.
- **Infrastructure only in `lib/`**: db, supabase, auth, security, email, storage, cache, env. No business rules.
- **Design system only in `components/ui/`**: pure, business-free primitives (shadcn + custom).
- **`app/` is routing + composition only**: it wires features together, it does not contain logic.
- **Server is the source of truth**: every mutation is a typed Server Action behind a shared security wrapper; money is always recomputed server-side.

## Layout
```
src/
  app/              # routes + composition (thin)
  features/         # domain vertical slices (auth, catalog, cart, checkout, orders, payments, inventory, account, admin, notifications)
  lib/              # cross-cutting infrastructure
  components/ui/    # design-system primitives (no business logic)
  hooks/            # cross-cutting client hooks
  types/            # shared types
  styles/           # design tokens / theme
  tests/            # unit / integration / e2e
```

Path alias: `@/*` → `src/*` (see `tsconfig.json`).
