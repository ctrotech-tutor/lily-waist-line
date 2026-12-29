import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { adminHostRewritePath, isAdminHost } from '../../src/lib/config/admin-host'

const ADMIN = 'admin.lilywaistline.com'

describe('admin subdomain rewrite', () => {
  it('recognizes only the admin hostnames (port-insensitive)', () => {
    assert.equal(isAdminHost(ADMIN), true)
    assert.equal(isAdminHost('admin.lilywaistline.com:443'), true)
    assert.equal(isAdminHost('Admin.LilyWaistLine.com'), true)
    assert.equal(isAdminHost('www.lilywaistline.com'), false)
    assert.equal(isAdminHost('lilywaistline.com'), false)
    assert.equal(isAdminHost(null), false)
    assert.equal(isAdminHost(undefined), false)
  })

  it('rewrites bare admin paths to their /admin equivalents', () => {
    assert.equal(adminHostRewritePath(ADMIN, '/'), '/admin')
    assert.equal(adminHostRewritePath(ADMIN, '/products'), '/admin/products')
    assert.equal(adminHostRewritePath(ADMIN, '/orders/abc-123'), '/admin/orders/abc-123')
    assert.equal(adminHostRewritePath(ADMIN, '/analytics'), '/admin/analytics')
  })

  it('leaves already-prefixed paths and other hosts untouched', () => {
    assert.equal(adminHostRewritePath(ADMIN, '/admin'), null)
    assert.equal(adminHostRewritePath(ADMIN, '/admin/products'), null)
    assert.equal(adminHostRewritePath('www.lilywaistline.com', '/'), null)
    assert.equal(adminHostRewritePath('www.lilywaistline.com', '/products'), null)
    assert.equal(adminHostRewritePath(null, '/products'), null)
  })

  it('keeps the auth flow, APIs, and static files unprefixed', () => {
    for (const path of [
      '/login',
      '/signup',
      '/forgot-password',
      '/reset-password',
      '/verify-email',
      '/access-denied',
      '/auth/callback',
      '/api/analytics/events',
      '/_next/static/chunk.js',
      '/robots.txt',
      '/favicon.ico',
      '/images/brand/hero.jpg',
    ]) {
      assert.equal(adminHostRewritePath(ADMIN, path), null, path)
    }
  })
})
