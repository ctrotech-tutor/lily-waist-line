# Tier 6 UI/UX deep redesign - plan and progress

Direction (approved): soft feminine luxury. Warm porcelain surfaces, deep
rosewood brand color, warm espresso ink, elegant serif display type with
italic accents, soft geometric sans for body text. Fresh generated editorial
imagery everywhere; no recycled placeholder photos.

## Phase 0: design system (done)

- `src/app/globals.css`: brand tokens. The rose and neutral Tailwind scales
  are redefined as warm rosewood/espresso, so every existing page joins the
  palette immediately. Porcelain/cream/blush surfaces, gold accent, soft
  brand-tinted shadows, `brand-sheen` panel texture.
- Fonts (`src/app/layout.tsx`): Cormorant Garamond (display serif, with
  italics) + Manrope (sans), loaded via next/font.
- Primitives: button (lift/press motion, brand variants), card (serif
  titles, soft shadow), input (warm borders, rose focus), label, and a new
  badge component.
- Logo: gold script knocks out to transparent (`public/logo-gold.png`) so it
  sits beautifully on light headers and the dark footer.
- Imagery: `public/images/brand/` (hero, three product editorials, fit
  lifestyle). Live product rows and the demo seed now use these.

## Phase 1: storefront money pages (homepage done, rest next)

- Header/footer redesigned; homepage rebuilt (editorial hero, featured,
  goal collections with imagery, fit-finder band, perks, journal/photos).
- Product card and bundle showcase restyled.
- Next: product page (gallery, variant selector, sticky bar), shop and
  collection listing (filters), cart, checkout, confirmation.

## Phase 2: storefront supporting pages

Shop filters polish, collections index, fit finder + result, gallery wall,
journal article reading experience, wishlist, size guide, FAQ, about,
contact, policy pages. Imagery per page generated as needed.

## Phase 3: account and auth

Account dashboard, orders list/detail (timeline, proof upload, photo
upload), addresses, loyalty page, login/signup/forgot/reset/verify flows
(with fresh auth imagery replacing the old placeholder).

## Phase 4: admin console (designed as its own product)

Admin rules differ: density, scannability, tables, status clarity. Planned
pass over dashboard/action queue, orders + detail (payment verification and
fulfillment panels), product editor, customers + loyalty panel, analytics
(including the Tier 5A health panel), bundles, posts, photos, reviews,
audit logs, settings. Shared primitives and tokens from Phase 0 carry over;
layout density and table patterns get dedicated components.

## Phase 5: motion, accessibility, performance proof

Scroll reveals and micro-interactions (respecting reduced motion), skeleton
loading states, empty states everywhere, keyboard/focus audit, contrast
checks on the new palette, Lighthouse targets (no CLS from imagery, font
display swap), mobile pass on every redesigned page.

## Guardrails

- No em dashes in customer/admin copy.
- Fail-soft data behavior unchanged; redesigns restyle, never rewire logic.
- Full test suite, lint, typecheck, and production build green per phase.
- Each phase ships as its own PR with a live preview for review.
