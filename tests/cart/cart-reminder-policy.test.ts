import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  CART_REMINDER_AGE_MS,
  decideCartReminder,
} from '../../src/features/cart/reminder-policy'

const NOW = new Date('2026-12-29T12:00:00.000Z')
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 60 * 60 * 1000)

describe('decideCartReminder', () => {
  it('reminds for a cart untouched for 24 hours', () => {
    assert.equal(
      decideCartReminder(
        { latestItemActivityAt: hoursAgo(25), lastCartReminderAt: null, itemCount: 2 },
        NOW,
      ),
      true,
    )
  })

  it('does not remind for fresh carts or empty carts', () => {
    assert.equal(
      decideCartReminder(
        { latestItemActivityAt: hoursAgo(2), lastCartReminderAt: null, itemCount: 1 },
        NOW,
      ),
      false,
    )
    assert.equal(
      decideCartReminder(
        { latestItemActivityAt: hoursAgo(48), lastCartReminderAt: null, itemCount: 0 },
        NOW,
      ),
      false,
    )
  })

  it('does not resend until the cart changes again', () => {
    const reminded = hoursAgo(30)
    assert.equal(
      decideCartReminder(
        { latestItemActivityAt: hoursAgo(40), lastCartReminderAt: reminded, itemCount: 1 },
        NOW,
      ),
      false,
    )
    // Customer touched the cart after the reminder, then went idle again.
    assert.equal(
      decideCartReminder(
        { latestItemActivityAt: hoursAgo(26), lastCartReminderAt: hoursAgo(30), itemCount: 1 },
        NOW,
      ),
      true,
    )
  })

  it('threshold constant is 24 hours', () => {
    assert.equal(CART_REMINDER_AGE_MS, 24 * 60 * 60 * 1000)
  })
})
