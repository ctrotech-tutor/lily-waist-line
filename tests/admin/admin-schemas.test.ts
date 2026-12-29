import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  CLEAR_DATA_CONFIRM_PHRASE,
  clearAllDataSchema,
  createProductSchema,
  updatePaymentConfigsSchema,
  updateProductSchema,
} from '../../src/features/admin/schemas'

describe('createProductSchema', () => {
  it('accepts a minimal valid product', () => {
    const parsed = createProductSchema.parse({
      name: 'Everyday Comfort',
      basePrice: 44.99,
      sizes: ['S', 'M'],
      compressionLevels: ['LIGHT'],
    })
    assert.equal(parsed.status, 'DRAFT')
    assert.equal(parsed.stockQuantity, 0)
    assert.deepEqual(parsed.imageUrls, [])
  })

  it('rejects empty size/compression selections', () => {
    assert.throws(() =>
      createProductSchema.parse({
        name: 'X',
        basePrice: 10,
        sizes: [],
        compressionLevels: ['LIGHT'],
      }),
    )
    assert.throws(() =>
      createProductSchema.parse({
        name: 'X',
        basePrice: 10,
        sizes: ['S'],
        compressionLevels: [],
      }),
    )
  })

  it('rejects negative prices and stock', () => {
    assert.throws(() =>
      createProductSchema.parse({
        name: 'X',
        basePrice: -1,
        sizes: ['S'],
        compressionLevels: ['LIGHT'],
      }),
    )
    assert.throws(() =>
      createProductSchema.parse({
        name: 'X',
        basePrice: 10,
        sizes: ['S'],
        compressionLevels: ['LIGHT'],
        stockQuantity: -5,
      }),
    )
  })
})

describe('updateProductSchema', () => {
  it('requires sizes and compression levels together (legacy refine)', () => {
    assert.throws(() => updateProductSchema.parse({ productId: 'p1', sizes: ['S'] }))
    assert.throws(() =>
      updateProductSchema.parse({ productId: 'p1', compressionLevels: ['HIGH'] }),
    )
    const ok = updateProductSchema.parse({
      productId: 'p1',
      sizes: ['S'],
      compressionLevels: ['HIGH'],
    })
    assert.equal(ok.productId, 'p1')
  })
})

describe('updatePaymentConfigsSchema', () => {
  it('accepts valid handles and emails', () => {
    const parsed = updatePaymentConfigsSchema.parse({
      cashAppEnabled: true,
      cashAppHandle: '$LilyWaistLine',
      paypalEnabled: true,
      paypalEmail: 'payments@example.com',
      paypalHandle: 'LilyWaistLine',
    })
    assert.equal(parsed.cashAppEnabled, true)
  })

  it('rejects malformed Cash App handles and PayPal emails', () => {
    assert.throws(() =>
      updatePaymentConfigsSchema.parse({
        cashAppEnabled: true,
        cashAppHandle: 'LilyWaistLine',
        paypalEnabled: false,
      }),
    )
    assert.throws(() =>
      updatePaymentConfigsSchema.parse({
        cashAppEnabled: false,
        paypalEnabled: true,
        paypalEmail: 'not-an-email',
      }),
    )
  })
})

describe('clearAllDataSchema', () => {
  it('requires the exact confirmation phrase', () => {
    assert.equal(
      clearAllDataSchema.parse({ confirmPhrase: CLEAR_DATA_CONFIRM_PHRASE }).confirmPhrase,
      CLEAR_DATA_CONFIRM_PHRASE,
    )
    assert.throws(() => clearAllDataSchema.parse({ confirmPhrase: 'delete all data' }))
    assert.throws(() => clearAllDataSchema.parse({ confirmPhrase: '' }))
  })
})
