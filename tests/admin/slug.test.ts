import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildSku,
  nextAvailableSku,
  nextAvailableSlug,
  slugify,
} from '../../src/features/admin/slug'

describe('slugify', () => {
  it('lowercases, strips punctuation and hyphenates whitespace/underscores', () => {
    assert.equal(slugify('Sculpting Classic Waist Trainer!'), 'sculpting-classic-waist-trainer')
    assert.equal(slugify('Everyday_Comfort  Trainer'), 'everyday-comfort-trainer')
    assert.equal(slugify('  Trim  Me  '), 'trim-me')
  })

  it('caps length at 100 characters', () => {
    assert.equal(slugify('a'.repeat(150)).length, 100)
  })

  it('returns empty string for symbol-only names', () => {
    assert.equal(slugify('!!!'), '')
  })
})

describe('nextAvailableSlug', () => {
  it('uses the base slug when free', () => {
    assert.equal(nextAvailableSlug('My Product', new Set()), 'my-product')
  })

  it('falls back to "product" for symbol-only names', () => {
    assert.equal(nextAvailableSlug('!!!', new Set()), 'product')
    assert.equal(nextAvailableSlug('!!!', new Set(['product'])), 'product-1')
  })

  it('suffixes counters until free (legacy behavior)', () => {
    const taken = new Set(['my-product', 'my-product-1'])
    assert.equal(nextAvailableSlug('My Product', taken), 'my-product-2')
  })
})

describe('SKU helpers', () => {
  it('builds slug-size-compression SKUs', () => {
    assert.equal(buildSku('waist-trainer', 'M', 'HIGH'), 'WAIST-TRAINER-M-HIGH')
  })

  it('suffixes colliding SKUs', () => {
    const taken = new Set(['WAIST-TRAINER-M-HIGH'])
    assert.equal(nextAvailableSku('waist-trainer', 'M', 'HIGH', taken), 'WAIST-TRAINER-M-HIGH-1')
  })
})
