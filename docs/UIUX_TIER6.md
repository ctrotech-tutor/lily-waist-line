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

Logo and color rationale: the gold metallic script logo is warm, so the
palette pairs it with pink family colors at three depths. Cream porcelain
grounds keep pages calm, blush pink tints carry soft surfaces and the
logo's warmth, and deep rosewood (a plum-pink) anchors buttons, prices,
and selected states. Gold itself is used sparingly (logo, eyebrow rules,
stars, thin dividers) so it stays precious.

## Phase 1: storefront money pages (homepage, product, shop, collections, cart, checkout done)

- Header/footer redesigned; homepage rebuilt (editorial hero, featured,
  goal collections with imagery, fit-finder band, perks, journal/photos).
- Product card and bundle showcase restyled.
- Done: product page (larger serif title, enriched gallery with fabric
  detail shots, rosewood selected pills, sheen fit panel), shop and
  collection listings (image cards, split collection hero), cart, checkout
  heading and summary polish, confirmation gold-kissed success moment.
- Supporting, account, and admin pages shipped in Phases 2, 3, and 4
  below. Next: the motion, accessibility, and performance proof pass.

## Phase 2: storefront supporting pages (done)

- Site shell widened to a 6xl canvas; reading pages keep their own
  centered prose column inside it.
- Fit finder: split editorial hero with fresh measuring tape imagery,
  polished quiz card (check indicators, rosewood progress, softer size
  step), redesigned result with sheen reasoning card and fit chips.
- Gallery wall: larger cards with hover zoom, gold verified markers,
  sheen empty state, and a share your fit call to action band.
- Journal: index with split hero and a featured latest entry layout,
  article pages with centered serif headers, drop cap opening
  paragraph, and a gold accented closing band.
- Size guide: split hero with tape measure imagery, numbered measure
  step cards, rosewood chart header, firmness dot meters on compression
  cards, and a care panel with fabric detail photography.
- FAQ, about, contact, shipping, returns, privacy, terms: shared
  eyebrow and serif heading system, highlight cards, gold ruled section
  headings, and dark closing bands. Wishlist, 404, error, and access
  denied pages brought into the same system with the gold logo.
- Fresh imagery: fit-finder.jpg, size-guide.jpg, journal-hero.jpg,
  about-atelier.jpg (all flat lay garment photography, QA checked).

## Phase 3: account and auth (done)

- Account shell: sticky frosted header, identity card with avatar and
  verified badge, and a proper sidebar navigation with icons and active
  route highlighting (new account-nav component).
- Profile, addresses, loyalty, and orders pages share the eyebrow and
  serif heading system; cards gain circled section icons and softer
  shadows. Address cards, loyalty stats and referral panel, and avatar
  uploader restyled.
- Order detail: serif order number, pill back link, circled card icons,
  payment proof deadline surfaced in the upload card, redesigned proof
  dropzone and photo upload inputs, status badges with ring contrast,
  and a timeline with per-step icons (placed, payment, shipped,
  delivered) and a gentle pulse on the current step.
- Auth: split screen rebuilt on a fresh generated welcome image
  (auth-welcome.jpg) replacing the old dark placeholder, frosted gold
  logo pill, brand perks row, and a porcelain form panel with soft
  blush and gold glows. All form headings, links, dividers, field
  labels, hints, errors, and alerts brought into the system. Verify
  email gains a numbered steps card.
- Logic guardrail held: every server action, schema, redirect, cookie,
  and tracking call is unchanged.

## Phase 4: admin console (done)

Admin rules differ from the storefront: density, scannability, tables, and
status clarity come first, with the same rosewood and porcelain language in
a more compact register.

- Shell: porcelain ground, frosted white header with the gold logo and a
  rosewood Admin pill, and a new icon navigation with solid active pills
  and exact dashboard matching. The loading skeleton uses rose and blush
  blocks to match the console.
- Shared kit (`admin-kit.tsx`): eyebrow page headers with gold rules,
  brand-sheen empty states, and stat cards with circled icons and optional
  links. Every admin list, detail, and form page now uses this system.
- Lists: orders, products, and customers get framed filter toolbars,
  unified pill selects, initials avatars, serif money values, rose dividers,
  and pill pagination labels. Reviews, photos, bundles, posts, audit logs,
  and analytics share the same card rhythm and status pills.
- Dashboard and action queue: eyebrow header, linked KPI stat cards, a
  softer amber attention strip, circled card icons, and bolder severity
  labels with serif counts.
- Order detail: pill back link, serif order number, circled payment,
  fulfillment, customer, item, audit, and shipping card headers; mono
  action chips in the audit trail. Payment proof rows, rejection notes,
  shipment rows, and tracking states were restyled without changing any
  verification or fulfillment behavior.
- Editors and settings: product form sections, bundle and post fields,
  loyalty adjustments, payment fieldsets, and the danger zone all use the
  unified rounded controls, rose focus rings, blush surfaces, and stronger
  status contrast.
- Logic guardrail held: queries, server actions, schemas, pagination,
  moderation, payment verification, fulfillment, and export behavior are
  unchanged. Only presentation, labels, and focus/hover styling moved.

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
