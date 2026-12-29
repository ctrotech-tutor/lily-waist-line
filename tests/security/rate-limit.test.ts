import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  checkLoginRateLimit,
  checkRateLimit,
  clearInMemoryRateLimits,
  RATE_LIMIT_CONFIGS,
} from "../../src/lib/security/rate-limit.ts";

// Runs against the in-memory fallback (no UPSTASH_* env in test).
describe("rate-limit (in-memory fallback)", () => {
  it("allows up to maxAttempts then blocks", async () => {
    clearInMemoryRateLimits();
    const identifier = "victim@example.com";
    const { maxAttempts, blockDurationMs } = RATE_LIMIT_CONFIGS.login;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const result = await checkLoginRateLimit(identifier);
      assert.equal(result.allowed, true, `attempt ${attempt} should be allowed`);
      assert.equal(result.remaining, maxAttempts - attempt);
    }

    const blocked = await checkLoginRateLimit(identifier);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.resetTime !== undefined);
    assert.ok(blocked.resetTime > Date.now());
    assert.ok(blocked.resetTime <= Date.now() + blockDurationMs + 1000);
  });

  it("keys are isolated per identifier and per action", async () => {
    clearInMemoryRateLimits();

    // Exhaust login for one email.
    for (let i = 0; i <= RATE_LIMIT_CONFIGS.login.maxAttempts; i++) {
      await checkLoginRateLimit("a@example.com");
    }
    assert.equal((await checkLoginRateLimit("a@example.com")).allowed, false);

    // Different email / different action unaffected.
    assert.equal((await checkLoginRateLimit("b@example.com")).allowed, true);
    assert.equal((await checkRateLimit("a@example.com", "passwordReset")).allowed, true);
  });

  it("normalizes identifiers case-insensitively", async () => {
    clearInMemoryRateLimits();
    await checkLoginRateLimit("MixedCase@Example.com");
    const second = await checkLoginRateLimit("mixedcase@example.com");
    assert.equal(second.remaining, RATE_LIMIT_CONFIGS.login.maxAttempts - 2);
  });
});
