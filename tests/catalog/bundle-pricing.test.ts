import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { computeBundleDiscounts } from '../../src/features/bundles/pricing'

const SET = {
  id: 'bundle-1',
  name: 'The Complete Set',
  discountPercent: 10,
  productIds: ['p1', 'p2', 'p3'],
}

describe('computeBundleDiscounts', () => {
  it('discounts one complete set by the bundle percent', () => {
    const result = computeBundleDiscounts(
      [
        { productId: 'p1', unitPrice: 50, quantity: 1 },
        { productId: 'p2', unitPrice: 40, quantity: 1 },
        { productId: 'p3', unitPrice: 60, quantity: 1 },
      ],
      [SET],
    )
    assert.equal(result.totalDiscount, 15)
    assert.deepEqual(result.applied, [
      { bundleId: 'bundle-1', name: 'The Complete Set', sets: 1, discountAmount: 15 },
    ])
  })

  it('applies nothing when a member is missing', () => {
    const result = computeBundleDiscounts(
      [
        { productId: 'p1', unitPrice: 50, quantity: 1 },
        { productId: 'p2', unitPrice: 40, quantity: 1 },
      ],
      [SET],
    )
    assert.equal(result.totalDiscount, 0)
    assert.deepEqual(result.applied, [])
  })

  it('counts sets by the scarcest member quantity', () => {
    const result = computeBundleDiscounts(
      [
        { productId: 'p1', unitPrice: 50, quantity: 3 },
        { productId: 'p2', unitPrice: 40, quantity: 2 },
        { productId: 'p3', unitPrice: 60, quantity: 5 },
      ],
      [SET],
    )
    assert.equal(result.applied[0]?.sets, 2)
    assert.equal(result.totalDiscount, 30)
  })

  it('uses the cheapest line per product and sums bundles', () => {
    const duo = { id: 'bundle-2', name: 'Duo', discountPercent: 25, productIds: ['p1', 'p2'] }
    const result = computeBundleDiscounts(
      [
        { productId: 'p1', unitPrice: 50, quantity: 1 },
        { productId: 'p1', unitPrice: 44, quantity: 1 },
        { productId: 'p2', unitPrice: 40, quantity: 2 },
        { productId: 'p3', unitPrice: 60, quantity: 1 },
      ],
      [SET, duo],
    )
    // SET: quantities p1=2,p2=2,p3=1 -> 1 set: (44+40+60)*10% = 14.40
    // Duo: quantities p1=2,p2=2 -> 2 sets: (44+40)*25% = 21.00 each = 42.00
    assert.equal(result.totalDiscount, 56.4)
    assert.equal(result.applied.length, 2)
  })

  it('ignores empty or zero-percent bundles', () => {
    const result = computeBundleDiscounts(
      [{ productId: 'p1', unitPrice: 50, quantity: 1 }],
      [
        { id: 'b0', name: 'Empty', discountPercent: 10, productIds: [] },
        { id: 'b1', name: 'Zero', discountPercent: 0, productIds: ['p1'] },
      ],
    )
    assert.equal(result.totalDiscount, 0)
  })
})
