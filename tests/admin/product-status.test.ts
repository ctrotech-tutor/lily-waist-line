import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { productStatusClassName } from '../../src/features/admin/product-status'

describe('productStatusClassName', () => {
  it('maps known statuses to their pill colors', () => {
    assert.ok(productStatusClassName('ACTIVE').includes('bg-emerald-100'))
    assert.ok(productStatusClassName('DRAFT').includes('bg-amber-100'))
    assert.ok(productStatusClassName('ARCHIVED').includes('bg-neutral-200'))
  })

  it('returns the base pill classes for unknown statuses', () => {
    const cls = productStatusClassName('SOMETHING_ELSE')
    assert.ok(cls.includes('inline-flex'))
    assert.ok(!cls.includes('bg-emerald-100'))
    assert.ok(!cls.includes('bg-amber-100'))
    assert.ok(!cls.includes('bg-neutral-200'))
  })
})
