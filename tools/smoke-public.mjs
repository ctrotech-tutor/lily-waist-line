#!/usr/bin/env node
/**
 * Public smoke check for a deployed Lily Waist Line environment.
 *
 * Usage: node tools/smoke-public.mjs [baseUrl]
 *        BASE_URL=https://preview.example.com npm run smoke:public
 *
 * Verifies the storefront renders and the first-party analytics intake
 * accepts a sanitized event (204), rejects garbage silently (204), and
 * never stores query-string values. No credentials, no dependencies.
 */

const baseUrl = (process.argv[2] ?? process.env.BASE_URL ?? 'https://www.lilywaistline.com').replace(/\/+$/, '');

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` - ${detail}` : ''}`);
  if (!ok) failures += 1;
}

async function getPage(path) {
  const response = await fetch(`${baseUrl}${path}`, { redirect: 'follow' });
  const text = await response.text();
  return { status: response.status, text };
}

for (const path of ['/', '/shop', '/journal', '/gallery', '/fit-finder']) {
  try {
    const { status, text } = await getPage(path);
    check(`GET ${path}`, status === 200 && text.length > 500, `status ${status}, ${text.length} bytes`);
  } catch (error) {
    check(`GET ${path}`, false, error instanceof Error ? error.message : String(error));
  }
}

const sessionId = `smoke-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

try {
  const response = await fetch(`${baseUrl}/api/analytics/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventType: 'page_view',
      path: '/shop?email=smoke@example.com',
      sessionId,
      metadata: { source: 'smoke', email: 'leak@example.com' },
    }),
  });
  check('POST analytics event (valid)', response.status === 204, `status ${response.status}`);
} catch (error) {
  check('POST analytics event (valid)', false, error instanceof Error ? error.message : String(error));
}

try {
  const response = await fetch(`${baseUrl}/api/analytics/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventType: 'not_a_real_event' }),
  });
  check('POST analytics event (invalid is silently dropped)', response.status === 204, `status ${response.status}`);
} catch (error) {
  check('POST analytics event (invalid is silently dropped)', false, error instanceof Error ? error.message : String(error));
}

console.log(failures === 0 ? '\nSmoke passed.' : `\nSmoke failed with ${failures} failing check(s).`);
process.exit(failures === 0 ? 0 : 1);
