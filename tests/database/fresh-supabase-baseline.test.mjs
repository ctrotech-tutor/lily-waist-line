import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const migrationDir = path.join(root, 'supabase/migrations')
const migrationFiles = fs.readdirSync(migrationDir).filter((file) => file.endsWith('.sql')).sort()
const baseline = fs.readFileSync(path.join(migrationDir, migrationFiles[0]), 'utf8')
const security = fs.readFileSync(path.join(migrationDir, migrationFiles[1]), 'utf8')
const defaults = fs.readFileSync(path.join(migrationDir, migrationFiles[2]), 'utf8')
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const config = fs.readFileSync(path.join(root, 'supabase/config.toml'), 'utf8')

describe('fresh Supabase project baseline safeguards', () => {
  it('keeps exactly three ordered active migrations and preserves old SQL in the archive', () => {
    assert.deepEqual(migrationFiles, [
      '20261003150000_initial_application_schema.sql',
      '20261003151000_storage_and_rls_security.sql',
      '20261003152000_seed_disabled_payment_methods.sql',
    ])
    assert.equal(fs.readdirSync(path.join(root, 'supabase/archive/migrations')).filter((file) => file.endsWith('.sql')).length, 8)
    assert.equal(fs.readdirSync(path.join(root, 'prisma/legacy-sql')).filter((file) => file.endsWith('.sql')).length, 2)
  })

  it('creates current order/payment/inventory columns from the Prisma schema without destructive statements', () => {
    for (const column of [
      'inventoryReservedAt', 'reservationExpiresAt', 'paymentRecipient',
      'paymentUrl', 'shippingFirstName', 'productNameSnapshot',
      'variantSizeSnapshot', 'variantCompressionLevelSnapshot', 'variantSkuSnapshot',
      'rejectionReason',
    ]) {
      assert.ok(baseline.includes(`"${column}"`), `baseline is missing ${column}`)
    }
    assert.doesNotMatch(baseline, /\bDROP\s+(?:TABLE|SCHEMA)\b|\bTRUNCATE\b/i)
  })

  it('enables RLS on every application table and blocks direct anon/authenticated reads', () => {
    const tables = [
      'User', 'Product', 'ProductVariant', 'ProductImage', 'WishlistItem',
      'CartItem', 'Address', 'Order', 'OrderItem', 'PaymentProof',
      'Shipment', 'PaymentConfiguration',
    ]
    for (const table of tables) {
      assert.ok(
        security.includes(`ALTER TABLE public."${table}" ENABLE ROW LEVEL SECURITY`),
        `RLS is not enabled for ${table}`,
      )
    }
    assert.match(security, /REVOKE ALL ON TABLE[\s\S]*FROM anon, authenticated/)
    assert.match(security, /ALTER DEFAULT PRIVILEGES[\s\S]*REVOKE ALL ON TABLES FROM anon, authenticated/)
  })

  it('keeps proof storage private and protects uploads with owner/admin checks', () => {
    assert.match(security, /'payment-proofs', 'payment-proofs', false, 10485760/)
    assert.match(security, /CREATE OR REPLACE FUNCTION public\.can_access_payment_proof_storage/)
    assert.match(security, /storage_order\."userId"::text = auth\.uid\(\)::text/)
    assert.match(security, /fresh_payment_proofs_insert_guard/)
    assert.match(security, /fresh_payment_proofs_update_guard/)
    assert.match(security, /fresh_payment_proofs_admin_delete/)
    assert.match(security, /'product-images', 'product-images', true, 5242880/)
    assert.match(security, /'user-avatars', 'user-avatars', true, 2097152/)
  })

  it('starts payment methods disabled and keeps Prisma mutation commands fail-closed', () => {
    assert.match(defaults, /'CASH_APP', false/)
    assert.match(defaults, /'PAYPAL', false/)
    assert.match(defaults, /ON CONFLICT \("paymentMethod"\) DO NOTHING/)
    for (const script of ['db:migrate', 'db:migrate:deploy', 'db:push', 'db:reset']) {
      assert.match(packageJson.scripts[script], /check-prisma-migration-history\.mjs/)
    }
    assert.match(config, /project_id = "lily-waist-line"/)
    assert.match(config, /enabled = false\nsql_paths = \[\]/)
  })
})
