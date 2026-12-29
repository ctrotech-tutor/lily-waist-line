import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  deviceFromUserAgent,
  escapeHtml,
  firstNameOf,
} from '../../src/features/notifications/escape'

describe('escapeHtml', () => {
  it('escapes markup-significant characters', () => {
    assert.equal(
      escapeHtml(`<script>alert("x")</script> & 'y'`),
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;',
    )
  })

  it('leaves plain text untouched', () => {
    assert.equal(escapeHtml('Amina Okafor'), 'Amina Okafor')
  })
})

describe('firstNameOf', () => {
  it('takes the first token', () => {
    assert.equal(firstNameOf('Amina Okafor'), 'Amina')
    assert.equal(firstNameOf('  Zuri  Bello '), 'Zuri')
  })

  it('falls back to "there" for blanks', () => {
    assert.equal(firstNameOf(''), 'there')
    assert.equal(firstNameOf(null), 'there')
    assert.equal(firstNameOf(undefined), 'there')
  })
})

describe('deviceFromUserAgent', () => {
  it('labels common desktop browsers', () => {
    assert.equal(
      deviceFromUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
      ),
      'Chrome on Windows',
    )
    assert.equal(
      deviceFromUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Safari/605.1'),
      'Safari on macOS',
    )
  })

  it('labels mobile browsers', () => {
    assert.equal(
      deviceFromUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/605.1'),
      'Safari on iOS',
    )
  })

  it('returns undefined for missing/unknown agents', () => {
    assert.equal(deviceFromUserAgent(null), undefined)
    assert.equal(deviceFromUserAgent(''), undefined)
    assert.equal(deviceFromUserAgent('some-random-bot'), undefined)
  })
})
