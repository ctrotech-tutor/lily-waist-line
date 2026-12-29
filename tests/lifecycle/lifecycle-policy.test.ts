import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  isLoyaltyReminderDue,
  isPostDeliveryPromptDue,
} from '../../src/features/lifecycle/policy'

const now = new Date('2026-01-20T12:00:00.000Z')

describe('post-delivery prompt policy', () => {
  it('is due three days after delivery when not sent or engaged', () => {
    assert.equal(
      isPostDeliveryPromptDue({
        deliveredAt: new Date('2026-01-17T12:00:00.000Z'),
        promptSentAt: null,
        now,
      }),
      true,
    )
  })

  it('waits before day three and respects sent or engaged states', () => {
    assert.equal(
      isPostDeliveryPromptDue({
        deliveredAt: new Date('2026-01-18T12:00:00.000Z'),
        promptSentAt: null,
        now,
      }),
      false,
    )
    assert.equal(
      isPostDeliveryPromptDue({
        deliveredAt: new Date('2026-01-10T12:00:00.000Z'),
        promptSentAt: new Date('2026-01-13T12:00:00.000Z'),
        now,
      }),
      false,
    )
    assert.equal(
      isPostDeliveryPromptDue({
        deliveredAt: new Date('2026-01-10T12:00:00.000Z'),
        promptSentAt: null,
        alreadyEngaged: true,
        now,
      }),
      false,
    )
  })
})

describe('loyalty reminder policy', () => {
  it('is due for a dormant customer with at least $1 of points', () => {
    assert.equal(
      isLoyaltyReminderDue({
        pointsBalance: 250,
        lastPaidAt: new Date('2025-12-01T12:00:00.000Z'),
        lastReminderAt: null,
        now,
      }),
      true,
    )
  })

  it('waits for recent buyers, low balances, and the 30 day cooldown', () => {
    assert.equal(
      isLoyaltyReminderDue({
        pointsBalance: 250,
        lastPaidAt: new Date('2026-01-10T12:00:00.000Z'),
        lastReminderAt: null,
        now,
      }),
      false,
    )
    assert.equal(
      isLoyaltyReminderDue({
        pointsBalance: 99,
        lastPaidAt: new Date('2025-12-01T12:00:00.000Z'),
        lastReminderAt: null,
        now,
      }),
      false,
    )
    assert.equal(
      isLoyaltyReminderDue({
        pointsBalance: 250,
        lastPaidAt: new Date('2025-12-01T12:00:00.000Z'),
        lastReminderAt: new Date('2026-01-10T12:00:00.000Z'),
        now,
      }),
      false,
    )
  })
})
