import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  canCustomerCancelOrder,
  canExpireUnpaidOrder,
  canTransitionFulfillment,
  getNextFulfillmentStatuses,
} from '../../src/features/orders/policy'
import { ORDER_PAYMENT_PROOF_WINDOW_MS } from '../../src/features/inventory/policy'

const NOW = new Date('2026-01-03T12:00:00.000Z')
const OLD = new Date(NOW.getTime() - ORDER_PAYMENT_PROOF_WINDOW_MS - 1000)
const RECENT = new Date(NOW.getTime() - 1000)

describe('fulfillment transitions', () => {
  it('allows the legacy happy path', () => {
    assert.equal(canTransitionFulfillment('PENDING', 'PROCESSING'), true)
    assert.equal(canTransitionFulfillment('PROCESSING', 'SHIPPED'), true)
    assert.equal(canTransitionFulfillment('SHIPPED', 'DELIVERED'), true)
  })

  it('allows cancellation before shipping only', () => {
    assert.equal(canTransitionFulfillment('PENDING', 'CANCELLED'), true)
    assert.equal(canTransitionFulfillment('PROCESSING', 'CANCELLED'), true)
    assert.equal(canTransitionFulfillment('SHIPPED', 'CANCELLED'), false)
  })

  it('rejects skips, backwards moves and terminal-state exits', () => {
    assert.equal(canTransitionFulfillment('PENDING', 'SHIPPED'), false)
    assert.equal(canTransitionFulfillment('PENDING', 'DELIVERED'), false)
    assert.equal(canTransitionFulfillment('PROCESSING', 'PENDING'), false)
    assert.equal(canTransitionFulfillment('DELIVERED', 'PROCESSING'), false)
    assert.equal(canTransitionFulfillment('CANCELLED', 'PROCESSING'), false)
  })

  it('describes terminal states with no next statuses', () => {
    assert.deepEqual(getNextFulfillmentStatuses('DELIVERED'), [])
    assert.deepEqual(getNextFulfillmentStatuses('CANCELLED'), [])
    assert.deepEqual(getNextFulfillmentStatuses('PENDING'), ['PROCESSING', 'CANCELLED'])
  })
})

describe('canCustomerCancelOrder', () => {
  it('allows unpaid pending/processing orders', () => {
    assert.equal(
      canCustomerCancelOrder({ paymentStatus: 'PENDING', fulfillmentStatus: 'PENDING', createdAt: RECENT }),
      true,
    )
    assert.equal(
      canCustomerCancelOrder({ paymentStatus: 'PENDING', fulfillmentStatus: 'PROCESSING', createdAt: RECENT }),
      true,
    )
  })

  it('blocks paid, shipped, delivered and cancelled orders', () => {
    assert.equal(
      canCustomerCancelOrder({ paymentStatus: 'PAID', fulfillmentStatus: 'PROCESSING', createdAt: RECENT }),
      false,
    )
    assert.equal(
      canCustomerCancelOrder({ paymentStatus: 'PENDING', fulfillmentStatus: 'SHIPPED', createdAt: RECENT }),
      false,
    )
    assert.equal(
      canCustomerCancelOrder({ paymentStatus: 'PAID', fulfillmentStatus: 'DELIVERED', createdAt: RECENT }),
      false,
    )
    assert.equal(
      canCustomerCancelOrder({ paymentStatus: 'PENDING', fulfillmentStatus: 'CANCELLED', createdAt: RECENT }),
      false,
    )
  })
})

describe('canExpireUnpaidOrder', () => {
  it('expires old pending orders with no live proofs', () => {
    assert.equal(
      canExpireUnpaidOrder({ paymentStatus: 'PENDING', fulfillmentStatus: 'PENDING', createdAt: OLD }, [], NOW),
      true,
    )
    assert.equal(
      canExpireUnpaidOrder(
        { paymentStatus: 'PENDING', fulfillmentStatus: 'PENDING', createdAt: OLD },
        ['REJECTED'],
        NOW,
      ),
      true,
    )
  })

  it('keeps recent orders alive', () => {
    assert.equal(
      canExpireUnpaidOrder({ paymentStatus: 'PENDING', fulfillmentStatus: 'PENDING', createdAt: RECENT }, [], NOW),
      false,
    )
  })

  it('keeps orders with pending/verified proofs alive for admin review', () => {
    assert.equal(
      canExpireUnpaidOrder(
        { paymentStatus: 'PENDING', fulfillmentStatus: 'PENDING', createdAt: OLD },
        ['PENDING'],
        NOW,
      ),
      false,
    )
    assert.equal(
      canExpireUnpaidOrder(
        { paymentStatus: 'PENDING', fulfillmentStatus: 'PENDING', createdAt: OLD },
        ['VERIFIED'],
        NOW,
      ),
      false,
    )
  })

  it('never expires paid or processing orders', () => {
    assert.equal(
      canExpireUnpaidOrder({ paymentStatus: 'PAID', fulfillmentStatus: 'PENDING', createdAt: OLD }, [], NOW),
      false,
    )
    assert.equal(
      canExpireUnpaidOrder({ paymentStatus: 'PENDING', fulfillmentStatus: 'PROCESSING', createdAt: OLD }, [], NOW),
      false,
    )
  })
})
