import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  collectionsForProduct,
  filterByCollection,
  getGoalCollection,
  productMatchesCollection,
} from '../../src/features/catalog/collections'

const postpartum = {
  name: 'Postpartum Recovery Trainer',
  slug: 'postpartum-recovery-trainer',
  shortDescription: 'Supportive recovery trainer designed for new mothers.',
}
const everyday = {
  name: 'Everyday Comfort Waist Trainer',
  slug: 'everyday-comfort-waist-trainer',
  shortDescription: 'Light, breathable everyday shaping with gentle support.',
}
const sculpt = {
  name: 'Sculpting Classic Waist Trainer',
  slug: 'sculpting-classic-waist-trainer',
  shortDescription: 'Our signature firm-control trainer for an instantly sculpted silhouette.',
}
const thermal = {
  name: 'Thermal Workout Waist Trainer',
  slug: 'thermal-workout-waist-trainer',
  shortDescription: 'A flexible workout trainer built for training days.',
}
const underbust = {
  name: 'Underbust Support Trainer',
  slug: 'underbust-support-trainer',
  shortDescription: 'Structured longline support that leaves room to breathe.',
}
const plain = {
  name: 'Core Trainer',
  slug: 'core-trainer',
  shortDescription: 'A waist trainer.',
}

describe('goal collections', () => {
  it('matches each demo product to its goal', () => {
    assert.deepEqual(
      collectionsForProduct(postpartum).map((c) => c.slug),
      ['postpartum'],
    )
    assert.deepEqual(
      collectionsForProduct(everyday).map((c) => c.slug),
      ['everyday'],
    )
    assert.deepEqual(
      collectionsForProduct(sculpt).map((c) => c.slug),
      ['sculpt'],
    )
    assert.deepEqual(
      collectionsForProduct(thermal).map((c) => c.slug),
      ['sculpt'],
    )
    assert.deepEqual(
      collectionsForProduct(underbust).map((c) => c.slug),
      ['everyday'],
    )
    assert.deepEqual(collectionsForProduct(plain), [])
  })

  it('matches case-insensitively on name, slug, or description', () => {
    const collection = getGoalCollection('postpartum')
    assert.ok(collection)
    assert.equal(productMatchesCollection(plain, collection), false)
    assert.equal(
      productMatchesCollection({ ...plain, shortDescription: 'Great after baby comfort.' }, collection),
      true,
    )
  })

  it('filters a catalog list preserving order', () => {
    const collection = getGoalCollection('everyday')
    assert.ok(collection)
    const filtered = filterByCollection([postpartum, everyday, sculpt, thermal, underbust, plain], collection)
    assert.deepEqual(
      filtered.map((p) => p.slug),
      ['everyday-comfort-waist-trainer', 'underbust-support-trainer'],
    )
  })

  it('returns null for unknown slugs', () => {
    assert.equal(getGoalCollection('nope'), null)
  })
})
