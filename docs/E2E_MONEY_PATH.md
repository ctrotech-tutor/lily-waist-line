# Authenticated money-path proof - Lily Waist Line (Tier 5A)

Use this runbook in preview or production after every money-path release.
It proves one full order from referral signup to post-delivery prompt, plus
the two reversal paths (payment rejection and refund-style reversal). Demo
data is expected here; never run it with real payment destinations enabled.

Automated pre-check first (no login needed):

```bash
npm run smoke:public -- https://www.lilywaistline.com
npm test && npm run lint:error
```

## Status at 2026-12-28

Automated parts done; the browser-run steps below are still pending a human
session (they need two real inboxes for email confirmation).

- CI on main is green (run 52535684111 on `2324c07`): typecheck, lint, full
  test suite, and production build all pass.
- Live pages `/`, `/shop`, `/collections`, one product page, and `/login`
  fetched successfully against the production deployment.
- Database funnel snapshot: 48 `StorefrontEvent` rows (`page_view` 43,
  `product_view` 3, `fit_finder_started` 1, `loyalty_view` 1). No
  `order_placed` event yet, which is expected: the only order is the earlier
  demo order from before funnel recording.
- Open flags from the snapshot: zero `AutomationRun` rows and zero
  `EmailDeliveryLog` rows in production. Confirm the daily cron records a
  SUCCESS run by triggering it once manually with the `CRON_SECRET` from the
  Vercel dashboard (see `docs/LAUNCH.md` section 3).
- Payment destinations are still the demo seed values, so this is the safe
  window to run the full browser proof. Do not run it with real payment
  destinations enabled. Decision (2026-12-28): the store owner runs the
  browser proof personally, later, while demo destinations are still live;
  real destinations and the demo-data wipe happen together on launch day.

## Accounts and setup

1. Create a referrer account (Person A) and note the referral code on
   Account → Loyalty and referrals.
2. Open `/signup?ref=<code>` in a private window and create Person B.
   Confirm the email, sign in, and add a US shipping address
   (Cash App is US-only; use a non-US address with PayPal for that path).
3. Place a small manual points adjustment for Person B in
   Admin → Customers if you also want to prove redemption (note it; the
   adjustment is audited).

## Happy path

1. **Referral landing**: `referral_landing_view` appears in Admin →
   Analytics funnel counts (30d). The stored metadata is only
   `hasReferralCode: true`; the code itself is never stored.
2. **Fit Finder**: complete the quiz. Expect `fit_finder_started`,
   `fit_finder_completed`, and `fit_result_view` events, then a product
   page with the recommended size/compression preselected.
3. **Bundle**: on a product page, use "Complete the set" to add the partner
   trainers. Expect a `bundle_set_added` event and a cart summary showing
   bundle savings (10% of one unit of each member product per complete set).
4. **Checkout**: Cart → Begin checkout (`checkout_started`), apply
   `WELCOME10` if testing coupons, redeem points if Person B has a balance
   (100 points = $1.00 off merchandise only, never shipping), then place the
   order with Cash App. Expect:
   - confirmation page with order number, payment instructions email arrives;
   - variant stock decremented once, cart cleared;
   - one `order_placed` event (recorded server-side after the transaction
     commits; resubmitting the same checkout does not double-count);
   - points redeemed show as a negative `REDEEM` ledger entry.
5. **Proof upload**: from the order page, upload a small proof image.
   Expect a "proof received" email, proof listed as pending on the order,
   and a `payment_proof_uploaded` event.
6. **Admin approval**: Admin → Orders → order → approve the proof.
   Expect payment status Paid, a payment-received email showing points
   earned (1 point per whole $1 of paid total), and:
   - Person B welcome bonus +50 points (first paid order, once);
   - Person A referral bonus +100 points (once per referrer/buyer pair);
   - no self-referral credit when both accounts are the same person.
7. **Fulfillment**: Admin sets Processing, saves tracking (order auto-moves
   to Shipped), then marks Delivered. Shipping/delivered emails arrive.
8. **Post-delivery**: the delivered order shows the photo upload card.
   Upload a fit photo (`photo_submitted` event; photo starts unpublished).
   Admin publishes it via photo moderation; it appears in `/gallery` and
   on the product page strip. Submit a product review from the product
   page (`review_submitted` event) and moderate it if hidden.
9. **Loyalty reminder (optional)**: with a balance of 100+ points and no
   paid order for 45 days, the next daily cron sends one reminder, then
   respects the 30-day cooldown. In staging you can verify the policy with
   `npm run test:lifecycle` instead of waiting 45 days.

## Reversal paths

1. **Reject proof**: place a second order, upload proof, reject it in
   Admin with a reason. Expect: order cancelled, stock restored exactly,
   any redeemed points returned, no points earned, customer email shows
   the rejection reason.
2. **Refund reversal**: for a paid order, use the admin reversal/refund
   flow. Expect points earned (including referral/welcome bonuses) reversed
   exactly once, stock restored, and a matching negative ledger entry.
   Running it twice must not double-reverse.

## Health checks after the run

- Admin → Analytics → "Funnel and automation health": funnel counts moved,
  failed automations (7d) is 0, email sent/failed/skipped counts look sane.
- Admin home action queue: no urgent automation/email failure cards.
- Trigger the cron manually once (`Authorization: Bearer <CRON_SECRET>`
  against `/api/cron/reservations`) and confirm a SUCCESS AutomationRun
  per sweep in the health panel.
- Spot-check the database (single aggregate queries only):
  `StorefrontEvent`, `AutomationRun`, `EmailDeliveryLog` rows exist;
  rollup by event type matches the admin funnel.

## Cleanup

Delete the test orders/customers through Admin → Settings danger zone only
in a disposable environment. In production, prefer leaving demo proof
orders untouched and recording the order numbers tested here.

## Proof run log

Write one row per run (order numbers only, no personal data):

| Date | Happy-path order | Proof-reject order | Refund-reversal order | Result |
| --- | --- | --- | --- | --- |
| 2026-12-28 | pending | pending | pending | Automated pre-checks and database audit only; browser steps still to run |
