import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  derivePageEvent,
  sanitizeEventMetadata,
  sanitizeEventPath,
  sanitizeStorefrontEventInput,
} from '../../src/features/observability/policy'

describe('storefront event sanitization', () => {
  it('keeps allowlisted fields and drops private or unknown metadata', () => {
    const event = sanitizeStorefrontEventInput({
      eventType: 'add_to_cart',
      path: '/product/p1/example?email=shopper@example.com',
      productId: ' product-1 ',
      variantId: 'variant_1',
      sessionId: 'session-123456',
      metadata: {
        source: 'product_page',
        quantity: 2,
        capped: false,
        email: 'shopper@example.com',
        waist: 30,
        nested: { secret: true },
      },
    })

    assert.equal(event?.path, '/product/p1/example')
    assert.equal(event?.productId, 'product-1')
    assert.deepEqual(event?.metadata, {
      source: 'product_page',
      quantity: 2,
      capped: false,
    })
  })

  it('rejects unknown event types and unsafe paths', () => {
    assert.equal(sanitizeStorefrontEventInput({ eventType: 'password_reset' }), null)
    assert.equal(sanitizeEventPath('https://example.com/shop'), null)
    assert.equal(sanitizeEventPath('shop'), null)
    assert.deepEqual(sanitizeEventMetadata(['not', 'an', 'object']), {})
  })
})

describe('page event derivation', () => {
  it('derives product views without storing query values', () => {
    const event = derivePageEvent('/product/abc123/sculpting', '?size=M&email=a@example.com')
    assert.equal(event?.eventType, 'product_view')
    assert.equal(event?.productId, 'abc123')
    assert.equal(event?.path, '/product/abc123/sculpting')
  })

  it('derives checkout, fit result, loyalty, and referral landing events', () => {
    assert.equal(derivePageEvent('/checkout', '')?.eventType, 'checkout_view')
    assert.equal(derivePageEvent('/account/loyalty', '')?.eventType, 'loyalty_view')

    const fitResult = derivePageEvent('/fit-finder', '?goal=sculpt&waist=30&size=M')
    assert.equal(fitResult?.eventType, 'fit_result_view')
    assert.deepEqual(fitResult?.metadata, {
      source: 'fit_finder',
      goal: 'sculpt',
      hasWaist: true,
      hasSize: true,
    })

    const referral = derivePageEvent('/signup', '?ref=SECRET123')
    assert.equal(referral?.eventType, 'referral_landing_view')
    assert.deepEqual(referral?.metadata, { source: 'referral', hasReferralCode: true })
  })

  it('ignores admin, auth, and unknown routes', () => {
    assert.equal(derivePageEvent('/admin/analytics', ''), null)
    assert.equal(derivePageEvent('/login', ''), null)
    assert.equal(derivePageEvent('/definitely-not-a-page', ''), null)
  })
})
