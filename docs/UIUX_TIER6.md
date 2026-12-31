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
- Supporting, account, admin, and polish pages shipped in Phases 2, 3,
  4, and 5 below. The Tier 6 sequence is complete.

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

## Phase 5: motion, accessibility, performance proof (done)

- Motion system: `fade-up` keyframes and a progressive `Reveal`
  component (IntersectionObserver, opacity and transform only, visible
  by default when JavaScript is unavailable). Applied to the homepage
  hero and sections, product grids with a short stagger, collections,
  and the gallery. A global reduced-motion guard collapses animation
  and transition durations and disables smooth scrolling.
- Keyboard and focus audit: one base `:focus-visible` outline for every
  interactive element, with component rings layering above it. The
  product gallery now implements the full tabs pattern (roving
  tabindex, arrow/Home/End keys, a labelled tabpanel). Size,
  compression, color, and star rating groups implement the radio
  pattern with roving tabindex and disabled skipping. Quantity
  controls gain a focus-within ring. Remaining light `rose-100` focus
  rings on hand-rolled fields and selects were normalized to the
  standard rosewood ring.
- Mobile navigation: the desktop store nav was hidden below lg with no
  alternative, so small screens now get an accessible disclosure menu
  (aria-expanded, Escape to close with focus return, outside-click
  close, active route highlighting). Header search instances get
  unique per-instance ids. Touch targets were raised to 44px on header
  actions, variant pills, star buttons, pagination, shop filters, and
  account/admin nav rows; pagination wraps instead of overflowing.
- Contrast proof: the mid neutral scale shifted so body text passes
  WCAG AA on every light surface. neutral-500 (#76634f) measures 5.36
  on porcelain, 5.02 on cream, and 4.62 on blush. neutral-400
  (#97805f) clears 3:1 on porcelain for icons and decoration, and
  informational small text was swept from neutral-400 to the passing
  neutral-500. rose-700 measures 7.53 on porcelain and rose-600 5.96.
  Dark-surface footer text moved to passing neutral steps. Filled
  stars use the brand gold token (3.61 on white) instead of pale
  amber. Guarded by `tests/ui/design-system.test.ts`, which parses the
  palette tokens and asserts these ratios on every change.
- Loading and empty states: shared rose/blush skeletons
  (product grid, detail, list, form, checkout) now cover the root,
  shop, account, checkout, and auth route segments, reserving final
  layout space. A shared storefront `EmptyState` (brand sheen,
  circled icon, serif title) replaced the remaining bespoke and plain
  empty notes across shop, collections, cart, wishlist, account
  orders, home, reviews, and gallery.
- Performance proof: every `next/image` fill usage now carries a
  `sizes` hint (fixed-ratio journal, about, fit finder, size guide,
  and customer photo images gained correct sizes), every non-fill
  image carries explicit dimensions, and no raw `img` tags remain.
  Fill containers keep fixed aspect ratios and brand-tinted grounds,
  so imagery reserves its space before it loads, and the auth split
  keeps `priority` on its hero image only (the small logos load
  normally). Fonts were already
  on `display: swap` with automatic fallback adjustment. The new UI
  test scans all source files for raw img tags and unsized fill
  images, keeping CLS regressions out of future edits.
- Logic guardrail held: no queries, actions, schemas, prices, stock,
  cart, checkout, or analytics behavior changed. Interaction patches
  preserve every existing selection, navigation, and submit path.

## Guardrails

- No em dashes in customer/admin copy.
- Fail-soft data behavior unchanged; redesigns restyle, never rewire logic.
- Full test suite, lint, typecheck, and production build green per phase.
- Each phase ships as its own PR with a live preview for review.

## Gold refresh (2026-12-28)

After the rich demo catalog went live, the brand lead accent moved from
rosewood to the gold of the script logo: the `rose-*` token values in
`src/app/globals.css` are now a bronze-gold scale (500 is the deep logo
gold, 600/700 carry text and button contrast, 950 is the dark bronze
ground), blush is now a warm gold tint, shadows and the brand sheen
follow, and `--color-gold` (#a87f4e) stays the brighter metallic accent
for stars and decoration. Token names were kept so every `rose-*`
utility across the storefront and admin joins the palette without
per-page rewrites. The gold logo asset was trimmed to its artwork,
real favicon and app icons were added (dark bronze rounded tiles), and
the social share image now shows the gold mark on dark bronze.

### Hero redesign (same day)

The homepage hero was rebuilt in the split editorial style of a modern
activewear storefront, adapted to the brand: bold uppercase sans
headline with a serif italic gold accent line, a working search pill
(submits to the existing shop `q` filter), popular-collection pills,
an initials avatar stack with a live published-review rating summary,
the studio hero photo in a tall rounded panel, a slowly rotating
circular text badge, and a floating trust card carrying the real
store facts (flat $10 tracked shipping, 30-day returns, Cash App and
PayPal checkout, fit quiz link). Hero section only; everything below
kept its current design.

### Navbar refresh (same day)

The storefront header lost its bottom border and became transparent
at rest (the announcement strip that used to sit above it was
removed entirely later the same day at owner request; the shipping
and returns facts remain in the hero trust card), and the sticky
bar turns frosted porcelain glass with a soft shadow and
slightly tighter padding once the page scrolls. Desktop nav links
carry a growing gold underline, and Collections gained a hover and
focus dropdown listing the three goal collections plus a shop-all
row. The mobile menu is now a slide-in drawer (blurred backdrop,
serif links with gold index numerals, a dark fit-finder card, and
the account action pinned at the bottom with safe-area padding)
while keeping the existing Escape, outside-click, focus-return, and
active-route behavior. Cart badge, live search suggestions, and
account wiring are unchanged.

### Hero image and label cleanup (same day)

A new editorial hero photograph was generated to match the reference
mood (model seated on warm stone steps in a waist trainer and
leggings, model right-of-frame): the hero now treats the photo as a
full-bleed background panel on desktop (flush to the section edges
with a porcelain gradient blend into the copy column, circular badge
floating over the steps, trust card anchored over the photo) and a
full-width edge-to-edge band under the copy on mobile. The small
line-before-text eyebrow label was removed from the hero entirely,
and the gold dash line was removed from every remaining eyebrow
label site-wide (29 occurrences across shop, account, checkout, and
content pages); the label text itself stays where it names a section.

### Seamless backdrop hero (same day)

Studying the reference sample again: its hero is one seamless photo
(plain backdrop built into the left of the frame, model seated right)
and its transparent navbar floats directly on that photo. A second
generated image was composed that way (empty warm beige negative
space left, model on stone steps right) and now serves as the full
hero background on desktop with only a whisper of porcelain gradient
for text contrast. The homepage hero pulls up under the sticky
header by a per-breakpoint offset (`--hero-under-header` in
globals.css, mirroring the unscrolled header height) so the
transparent nav truly sits on the photo, exactly like the sample.
The previous steps photo was removed; mobile keeps the photo as an
edge-to-edge band under the copy.

### Hero polish: icon search, grain, no badge (same day)

Three refinements from owner review. The navbar search box became an
icon button (`header-search-toggle.tsx`) that drops a panel holding
the existing live-suggestion search, so the bar stays clean while
search remains one tap away on every page and screen size; the
mobile always-visible search row was removed and the
`--hero-under-header` offsets retuned to the shorter bar. The
rotating circular badge was removed from the hero (desktop and
mobile) along with its spin utility. A subtle SVG film-grain layer
(`hero-noise`, blend overlay) now sits over the hero photo for an
editorial finish, and the hero copy stack uses an intentional rhythm
(headline and subcopy grouped tighter, wider gaps before the search
pill, pills, and proof row) so the block reads calmer.

### Black-and-gold retheme (owner request, same day)

The whole site moved from cream to a deep black-and-gold scheme.
The neutral scale was inverted (low steps are now near-black panel
surfaces, high steps are light text), porcelain/cream/blush became
dark grounds, and the app background variables followed with
`color-scheme: dark` for native controls. Site-wide sweeps mapped
white surfaces to dark panels, deep bronze text to light gold steps,
pale gold chips and gradient stops to dark bronze, and near-black
surfaces to the bronze-black token, so cards, drawers, forms, admin,
and checkout all join the theme without per-page rewrites. The
homepage keeps its photo hero, now washed from the left in the dark
ground and faded at the bottom into the page, with a dark-glass
navbar state (`glassTop`) while unscrolled so the light nav stays
readable on the photo. A follow-up pass raised dim bronze focus
rings and selected-state rings to the light gold step so keyboard
focus and selection stay visible on black. Guardrail tests now
assert the dark-surface
contrast pairs.
