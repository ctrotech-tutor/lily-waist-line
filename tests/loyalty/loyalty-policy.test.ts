import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  computeLoyaltyRedemption,
  discountForPoints,
  generateReferralCode,
  maxRedeemablePoints,
  pointsForAmount,
  REFERRAL_BONUS_POINTS,
  WELCOME_BONUS_POINTS,
} from '../../src/features/loyalty/policy'

describe('pointsForAmount', () => {
  it('earns one point per whole dollar', () => {
    assert.equal(pointsForAmount(54.99), 54)
    assert.equal(pointsForAmount(10), 10)
    assert.equal(pointsForAmount(0.5), 0)
    assert.equal(pointsForAmount(-20), 0)
  })
})

describe('computeLoyaltyRedemption', () => {
  it('redeems 100 points per dollar', () => {
    const result = computeLoyaltyRedemption({ balance: 500, requestedPoints: 250, merchandiseAmount: 80 })
    assert.equal(result.pointsUsed, 250)
    assert.equal(result.discountAmount, 2.5)
  })

  it('caps by balance', () => {
    const result = computeLoyaltyRedemption({ balance: 120, requestedPoints: 9999, merchandiseAmount: 80 })
    assert.equal(result.pointsUsed, 120)
    assert.equal(result.discountAmount, 1.2)
  })

  it('caps by merchandise still due', () => {
    const result = computeLoyaltyRedemption({ balance: 99999, requestedPoints: 99999, merchandiseAmount: 12.34 })
    assert.equal(result.pointsUsed, 1234)
    assert.equal(result.discountAmount, 12.34)
  })

  it('redeems nothing at zero merchandise or balance', () => {
    assert.equal(computeLoyaltyRedemption({ balance: 100, requestedPoints: 100, merchandiseAmount: 0 }).pointsUsed, 0)
    assert.equal(computeLoyaltyRedemption({ balance: 0, requestedPoints: 100, merchandiseAmount: 50 }).pointsUsed, 0)
    assert.equal(maxRedeemablePoints(300, 2.5), 250)
    assert.equal(discountForPoints(199), 1.99)
  })
})

describe('referrals', () => {
  it('bonus constants are referrer 100 / welcome 50', () => {
    assert.equal(REFERRAL_BONUS_POINTS, 100)
    assert.equal(WELCOME_BONUS_POINTS, 50)
  })

  it('generates unambiguous 8-char codes', () => {
    const code = generateReferralCode(() => 0.5)
    assert.equal(code.length, 8)
    assert.match(code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/)
    assert.doesNotMatch(code, /[01IO]/)
  })
})
