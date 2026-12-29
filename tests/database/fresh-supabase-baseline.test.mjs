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
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const config = fs.readFileSync(path.join(root, 'supabase/config.toml'), 'utf8')

describe('fresh Supabase project baseline safeguards (new schema)', () => {
  it('keeps exactly the ordered active migrations and archives legacy SQL', () => {
    assert.deepEqual(migrationFiles, [
      '0001_init.sql',
      '0002_security_storage_seed.sql',
      '0003_reviews_and_payment_reminders.sql',
      '0004_stock_notifications_and_cart_reminders.sql',
      '0005_bundles_journal_photos_loyalty.sql',
      '0006_lifecycle_activation.sql',
      '0007_observability_health.sql',
    ])
    // 8 legacy Supabase migrations + 3 legacy baseline generations.
    assert.equal(
      fs.readdirSync(path.join(root, 'supabase/archive/migrations')).filter((file) => file.endsWith('.sql')).length,
      11,
    )
    assert.equal(fs.readdirSync(path.join(root, 'prisma/legacy-sql')).filter((file) => file.endsWith('.sql')).length, 2)
  })

  it('creates current order/payment/inventory columns from the Prisma schema without destructive statements', () => {
    for (const column of [
      'paymentRecipient',
      'paymentUrl',
      'shippingFirstName',
      'productNameSnapshot',
      'variantSizeSnapshot',
      'variantCompressionLevelSnapshot',
      'variantSkuSnapshot',
      'rejectionReason',
      // New reservation-model fields (replace legacy inventoryReservedAt columns):
      'checkoutSessionId',
      'storagePath',
    ]) {
      assert.ok(baseline.includes(`"${column}"`), `baseline is missing ${column}`)
    }
    assert.match(baseline, /CREATE TABLE "InventoryReservation"/)
    assert.doesNotMatch(baseline, /\bDROP\s+(?:TABLE|SCHEMA)\b|\bTRUNCATE\b/i)
  })

  it('enables RLS on every application table and blocks direct anon/authenticated reads', () => {
    const tables = [
      'User', 'Product', 'ProductVariant', 'ProductImage', 'InventoryReservation',
      'WishlistItem', 'CartItem', 'Address', 'Order', 'OrderItem', 'PaymentProof',
      'Shipment', 'PaymentConfiguration', 'Coupon', 'NewsletterSubscription', 'AuditLog',
    ]
    for (const table of tables) {
      assert.ok(
        security.includes(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY`),
        `RLS is not enabled for ${table}`,
      )
    }
    assert.match(security, /REVOKE ALL ON TABLE[\s\S]*FROM anon, authenticated/)
    assert.match(security, /ALTER DEFAULT PRIVILEGES[\s\S]*REVOKE ALL ON TABLES FROM anon, authenticated/)
  })

  it('keeps proof storage private and protects uploads with owner/admin checks', () => {
    assert.match(security, /'payment-proofs', 'payment-proofs', false, 10485760/)
    assert.match(security, /CREATE OR REPLACE FUNCTION public\.can_access_payment_proof_storage/)
    assert.match(security, /CREATE OR REPLACE FUNCTION public\.is_current_storage_admin/)
    assert.match(security, /payment_proofs_owner_or_admin_insert/)
    assert.match(security, /payment_proofs_update_guard/)
    assert.match(security, /payment_proofs_admin_delete/)
    assert.match(security, /'product-images', 'product-images', true, 5242880/)
    assert.match(security, /'user-avatars', 'user-avatars', true, 2097152/)
  })

  it('adds the reviews table and order reminder timestamps without destructive statements', () => {
    const reviewsMigration = fs.readFileSync(path.join(migrationDir, migrationFiles[2]), 'utf8')
    assert.match(reviewsMigration, /CREATE TABLE IF NOT EXISTS "Review"/)
    assert.match(reviewsMigration, /"Review_rating_check"/)
    assert.match(reviewsMigration, /paymentReminderEarlyAt/)
    assert.match(reviewsMigration, /paymentReminderFinalAt/)
    assert.match(reviewsMigration, /Review_userId_productId_key/)
    assert.doesNotMatch(reviewsMigration, /\bDROP\s+(?:TABLE|SCHEMA)\b|\bTRUNCATE\b/i)
  })

  it('adds stock notification signups and the cart reminder timestamp', () => {
    const stockMigration = fs.readFileSync(path.join(migrationDir, migrationFiles[3]), 'utf8')
    assert.match(stockMigration, /CREATE TABLE IF NOT EXISTS "StockNotification"/)
    assert.match(stockMigration, /StockNotification_email_variant_key/)
    assert.match(stockMigration, /StockNotification_email_product_key/)
    assert.match(stockMigration, /lastCartReminderAt/)
    assert.doesNotMatch(stockMigration, /\bDROP\s+(?:TABLE|SCHEMA)\b|\bTRUNCATE\b/i)
  })

  it('adds bundles, journal, customer photos, and loyalty tables with starter posts', () => {
    const tier3 = fs.readFileSync(path.join(migrationDir, migrationFiles[4]), 'utf8')
    assert.match(tier3, /CREATE TABLE IF NOT EXISTS "Bundle"/)
    assert.match(tier3, /CREATE TABLE IF NOT EXISTS "Post"/)
    assert.match(tier3, /CREATE TABLE IF NOT EXISTS "CustomerPhoto"/)
    assert.match(tier3, /CREATE TABLE IF NOT EXISTS "LoyaltyTransaction"/)
    assert.match(tier3, /loyaltyPoints/)
    assert.match(tier3, /how-to-measure-your-waist/)
    assert.match(tier3, /ON CONFLICT \("slug"\) DO NOTHING/)
    assert.doesNotMatch(tier3, /\bDROP\s+(?:TABLE|SCHEMA)\b|\bTRUNCATE\b/i)
  })

  it('adds lifecycle email markers and activates the first bundle when the demo catalog exists', () => {
    const tier4 = fs.readFileSync(path.join(migrationDir, migrationFiles[5]), 'utf8')
    assert.match(tier4, /lastLoyaltyReminderAt/)
    assert.match(tier4, /lastReferralInviteAt/)
    assert.match(tier4, /postDeliveryPromptSentAt/)
    assert.match(tier4, /receiptEmailSentAt/)
    assert.match(tier4, /complete-the-set/)
    assert.match(tier4, /ON CONFLICT \("bundleId", "productId"\) DO NOTHING/)
    assert.doesNotMatch(tier4, /\bDROP\s+(?:TABLE|SCHEMA)\b|\bTRUNCATE\b/i)
  })

  it('adds observability events, automation runs, and email delivery logs without customer identifiers', () => {
    const tier5 = fs.readFileSync(path.join(migrationDir, migrationFiles[6]), 'utf8')
    assert.match(tier5, /CREATE TABLE IF NOT EXISTS "StorefrontEvent"/)
    assert.match(tier5, /CREATE TABLE IF NOT EXISTS "AutomationRun"/)
    assert.match(tier5, /CREATE TABLE IF NOT EXISTS "EmailDeliveryLog"/)
    assert.match(tier5, /ALTER TABLE "StorefrontEvent" ENABLE ROW LEVEL SECURITY/)
    assert.match(tier5, /ALTER TABLE "AutomationRun" ENABLE ROW LEVEL SECURITY/)
    assert.match(tier5, /ALTER TABLE "EmailDeliveryLog" ENABLE ROW LEVEL SECURITY/)
    assert.doesNotMatch(tier5, /"ip"|"userAgent"|"recipient"|"email"\s+text/i)
    assert.doesNotMatch(tier5, /\bDROP\s+(?:TABLE|SCHEMA)\b|\bTRUNCATE\b/i)
  })

  it('seeds both payment methods idempotently and keeps Prisma mutation commands fail-closed', () => {
    assert.match(security, /'CASH_APP', true/)
    assert.match(security, /'PAYPAL', true/)
    assert.match(security, /ON CONFLICT \("paymentMethod"\) DO NOTHING/)
    for (const script of ['db:migrate', 'db:migrate:deploy', 'db:push', 'db:reset']) {
      assert.match(packageJson.scripts[script], /check-prisma-migration-history\.mjs/)
    }
    assert.match(config, /project_id = "lily-waist-line"/)
    assert.match(config, /enabled = false\nsql_paths = \[\]/)
  })
})
