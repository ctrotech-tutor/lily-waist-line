import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  displayStarCount,
  distributionPercent,
  summarizeRatings,
} from '../../src/features/reviews/rating'
import { submitReviewSchema } from '../../src/features/reviews/schemas'

describe('summarizeRatings', () => {
  it('returns a null average and zero count for no ratings', () => {
    const summary = summarizeRatings([])
    assert.equal(summary.average, null)
    assert.equal(summary.count, 0)
    assert.deepEqual(summary.distribution, { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 })
  })

  it('averages and rounds to one decimal', () => {
    const summary = summarizeRatings([5, 5, 4])
    assert.equal(summary.average, 4.7)
    assert.equal(summary.count, 3)
  })

  it('builds the full distribution', () => {
    const summary = summarizeRatings([5, 4, 5, 3, 5, 1])
    assert.deepEqual(summary.distribution, { 5: 3, 4: 1, 3: 1, 2: 0, 1: 1 })
    assert.equal(summary.average, 3.8)
  })

  it('displayStarCount rounds and clamps', () => {
    assert.equal(displayStarCount(null), 0)
    assert.equal(displayStarCount(4.4), 4)
    assert.equal(displayStarCount(4.5), 5)
    assert.equal(displayStarCount(9), 5)
  })

  it('distributionPercent is share of total', () => {
    const summary = summarizeRatings([5, 5, 4, 4])
    assert.equal(distributionPercent(summary, 5), 50)
    assert.equal(distributionPercent(summary, 3), 0)
    assert.equal(distributionPercent(summarizeRatings([]), 5), 0)
  })
})

describe('submitReviewSchema', () => {
  const valid = {
    productId: 'product-1',
    rating: 5,
    title: 'Great fit',
    body: 'Wore it all day at work and it stayed comfortable.',
  }

  it('accepts a complete review', () => {
    assert.equal(submitReviewSchema.safeParse(valid).success, true)
  })

  it('rejects zero stars and short bodies', () => {
    assert.equal(submitReviewSchema.safeParse({ ...valid, rating: 0 }).success, false)
    assert.equal(submitReviewSchema.safeParse({ ...valid, rating: 6 }).success, false)
    assert.equal(submitReviewSchema.safeParse({ ...valid, body: 'Too short' }).success, false)
  })
})
