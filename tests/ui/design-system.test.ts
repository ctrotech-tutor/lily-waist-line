import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

const root = process.cwd()

function palette(): Record<string, string> {
  const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8')
  const tokens: Record<string, string> = {}
  for (const match of css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens[match[1]] = match[2].toLowerCase()
  }
  return tokens
}

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((start) => {
    const value = parseInt(hex.slice(start + 1, start + 3), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(fg: string, bg: string): number {
  const a = luminance(fg)
  const b = luminance(bg)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return path.endsWith('.tsx') ? [path] : []
  })
}

describe('Tier 6 palette contrast', () => {
  const tokens = palette()
  const darkSurfaces = ['porcelain', 'cream', 'neutral-100', 'neutral-50']

  it('parses the core brand tokens', () => {
    for (const name of ['porcelain', 'cream', 'blush', 'rose-700', 'neutral-500', 'gold-soft']) {
      assert.ok(tokens[name], `missing --color-${name}`)
    }
    assert.equal(tokens.white, undefined) // Tailwind default, handled below
  })

  it('keeps neutral-500 readable on every dark surface (WCAG AA normal text)', () => {
    const fg = tokens['neutral-500']
    for (const surface of darkSurfaces) {
      assert.ok(
        contrast(fg, tokens[surface]) >= 4.5,
        `neutral-500 on ${surface}: ${contrast(fg, tokens[surface]).toFixed(2)}`,
      )
    }
  })

  it('keeps neutral-400 at icon level contrast on porcelain', () => {
    assert.ok(contrast(tokens['neutral-400'], tokens.porcelain) >= 3)
  })

  it('keeps light bronze text steps readable on dark surfaces', () => {
    for (const surface of ['porcelain', 'cream']) {
      assert.ok(
        contrast(tokens['rose-400'], tokens[surface]) >= 4.5,
        `rose-400 on ${surface}: ${contrast(tokens['rose-400'], tokens[surface]).toFixed(2)}`,
      )
      assert.ok(
        contrast(tokens['rose-300'], tokens[surface]) >= 4.5,
        `rose-300 on ${surface}: ${contrast(tokens['rose-300'], tokens[surface]).toFixed(2)}`,
      )
    }
  })

  it('keeps white button text readable on rose-600 and rose-700', () => {
    assert.ok(contrast('#ffffff', tokens['rose-600']) >= 4.5)
    assert.ok(contrast('#ffffff', tokens['rose-700']) >= 4.5)
  })

  it('keeps rose-400 readable as accent text on porcelain', () => {
    assert.ok(contrast(tokens['rose-400'], tokens.porcelain) >= 4.5)
  })

  it('keeps heading neutrals readable on dark panels', () => {
    assert.ok(contrast(tokens['neutral-950'], tokens['neutral-100']) >= 4.5)
    assert.ok(contrast(tokens['neutral-900'], tokens.porcelain) >= 4.5)
  })

  it('keeps gold-soft readable on the dark bronze ground', () => {
    assert.ok(contrast(tokens['gold-soft'], tokens['rose-950']) >= 7)
  })
})

describe('Phase 5 accessibility and image guardrails', () => {
  it('ships a global focus treatment and reduced-motion guard', () => {
    const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8')
    assert.ok(css.includes(':focus-visible'))
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
    assert.ok(css.includes('scroll-padding-top'))
  })

  it('uses next/image everywhere with sized fill images', () => {
    const files = sourceFiles(join(root, 'src'))
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      assert.ok(!/<img[\s>]/.test(text), `${file} uses a raw img tag`)
      for (const match of text.matchAll(/<Image(?=[\s>])[\s\S]*?\/>/g)) {
        const block = match[0]
        if (/\bfill\b/.test(block)) {
          assert.ok(/sizes=/.test(block), `${file}: fill Image without sizes`)
        } else {
          assert.ok(/width=/.test(block) && /height=/.test(block), `${file}: Image without dimensions`)
        }
      }
    }
  })
})
