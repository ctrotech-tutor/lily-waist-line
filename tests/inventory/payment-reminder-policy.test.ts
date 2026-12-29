import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  decidePaymentReminder,
  PAYMENT_REMINDER_EARLY_MS,
  PAYMENT_REMINDER_FINAL_MS,
  type ReminderOrderLike,
} from '../../src/features/payments/reminder-policy'

const NOW = new Date('2026-12-29T12:00:00.000Z')

function order(overrides: Partial<ReminderOrderLike> = {}): ReminderOrderLike {
  return {
    createdAt: new Date(NOW.getTime() - PAYMENT_REMINDER_EARLY_MS - 1000),
    paymentStatus: 'PENDING',
    fulfillmentStatus: 'PENDING',
    hasProof: false,
    paymentReminderEarlyAt: null,
    paymentReminderFinalAt: null,
    ...overrides,
  }
}

describe('decidePaymentReminder', () => {
  it('sends EARLY at 6 hours', () => {
    assert.equal(decidePaymentReminder(order(), NOW), 'EARLY')
  })

  it('sends nothing before 6 hours', () => {
    const young = order({ createdAt: new Date(NOW.getTime() - 1000) })
    assert.equal(decidePaymentReminder(young, NOW), null)
  })

  it('does not resend EARLY once sent', () => {
    const sent = order({ paymentReminderEarlyAt: NOW })
    assert.equal(decidePaymentReminder(sent, NOW), null)
  })

  it('sends FINAL at 20 hours even if EARLY was never sent', () => {
    const old = order({
      createdAt: new Date(NOW.getTime() - PAYMENT_REMINDER_FINAL_MS - 1000),
    })
    assert.equal(decidePaymentReminder(old, NOW), 'FINAL')
  })

  it('sends FINAL after EARLY, then stops', () => {
    const oldEarlySent = order({
      createdAt: new Date(NOW.getTime() - PAYMENT_REMINDER_FINAL_MS - 1000),
      paymentReminderEarlyAt: new Date(NOW.getTime() - 60_000),
    })
    assert.equal(decidePaymentReminder(oldEarlySent, NOW), 'FINAL')

    const finalSent = order({
      createdAt: new Date(NOW.getTime() - PAYMENT_REMINDER_FINAL_MS - 1000),
      paymentReminderEarlyAt: new Date(NOW.getTime() - 60_000),
      paymentReminderFinalAt: NOW,
    })
    assert.equal(decidePaymentReminder(finalSent, NOW), null)
  })

  it('never reminds when proof exists, paid, or fulfilled', () => {
    assert.equal(decidePaymentReminder(order({ hasProof: true }), NOW), null)
    assert.equal(decidePaymentReminder(order({ paymentStatus: 'PAID' }), NOW), null)
    assert.equal(
      decidePaymentReminder(order({ fulfillmentStatus: 'PROCESSING' }), NOW),
      null,
    )
  })
})
