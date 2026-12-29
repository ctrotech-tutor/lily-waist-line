import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  buildRecommendation,
  parseFitAnswers,
  recommendCompression,
  sizeForWaist,
} from '../../src/features/fit-finder/recommend'

describe('sizeForWaist', () => {
  it('maps size-guide ranges', () => {
    assert.equal(sizeForWaist(27), 'S')
    assert.equal(sizeForWaist(30), 'M')
    assert.equal(sizeForWaist(33), 'L')
    assert.equal(sizeForWaist(36), 'XL')
  })

  it('clamps outside the chart', () => {
    assert.equal(sizeForWaist(24), 'S')
    assert.equal(sizeForWaist(42), 'XL')
  })

  it('sizes up at the top of a range for High compression', () => {
    assert.equal(sizeForWaist(28, 'HIGH'), 'M')
    assert.equal(sizeForWaist(28, 'MEDIUM'), 'S')
    assert.equal(sizeForWaist(27, 'HIGH'), 'S')
    assert.equal(sizeForWaist(34, 'HIGH'), 'XL')
  })
})

describe('recommendCompression', () => {
  it('honors the picked feel', () => {
    assert.deepEqual(recommendCompression('experienced', 'light'), { level: 'LIGHT', adjusted: false })
    assert.deepEqual(recommendCompression('new', 'medium'), { level: 'MEDIUM', adjusted: false })
    assert.deepEqual(recommendCompression('experienced', 'high'), { level: 'HIGH', adjusted: false })
  })

  it('caps first-time High at Medium', () => {
    assert.deepEqual(recommendCompression('new', 'high'), { level: 'MEDIUM', adjusted: true })
  })
})

describe('buildRecommendation', () => {
  it('combines goal, compression, and measured size', () => {
    const rec = buildRecommendation({
      goal: 'sculpt',
      experience: 'experienced',
      feel: 'high',
      waistInches: 30,
      usualSize: null,
    })
    assert.equal(rec.collectionSlug, 'sculpt')
    assert.equal(rec.compressionLevel, 'HIGH')
    assert.equal(rec.size, 'M')
  })

  it('falls back to usual size and explains compression adjustments', () => {
    const rec = buildRecommendation({
      goal: 'postpartum',
      experience: 'new',
      feel: 'high',
      waistInches: null,
      usualSize: 'L',
    })
    assert.equal(rec.compressionLevel, 'MEDIUM')
    assert.equal(rec.compressionAdjusted, true)
    assert.equal(rec.size, 'L')
    assert.ok(rec.notes.some((note) => note.includes('healthcare provider')))
    assert.ok(rec.notes.some((note) => note.includes('Medium')))
  })
})

describe('parseFitAnswers', () => {
  it('parses a complete answer set', () => {
    const answers = parseFitAnswers({ goal: 'everyday', exp: 'new', feel: 'light', waist: '29.5' })
    assert.deepEqual(answers, {
      goal: 'everyday',
      experience: 'new',
      feel: 'light',
      waistInches: 29.5,
      usualSize: null,
    })
  })

  it('rejects missing or invalid core answers', () => {
    assert.equal(parseFitAnswers({ goal: 'everyday' }), null)
    assert.equal(parseFitAnswers({ goal: 'nope', exp: 'new', feel: 'light' }), null)
  })

  it('drops out-of-range waist values instead of failing', () => {
    const answers = parseFitAnswers({ goal: 'sculpt', exp: 'experienced', feel: 'high', waist: '999', size: 'xl' })
    assert.ok(answers)
    assert.equal(answers.waistInches, null)
    assert.equal(answers.usualSize, 'XL')
  })
})
