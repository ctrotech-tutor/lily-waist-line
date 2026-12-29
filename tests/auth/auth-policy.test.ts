import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  deriveFullName,
  isAuthEmailVerified,
  sanitizeNextPath,
} from "../../src/lib/auth/policy.ts";

describe("deriveFullName", () => {
  it("prefers full_name (Google OAuth)", () => {
    assert.equal(
      deriveFullName({ email: "ada@example.com", user_metadata: { full_name: "Ada Lovelace" } }),
      "Ada Lovelace",
    );
  });

  it("falls back to name, then first+last", () => {
    assert.equal(deriveFullName({ user_metadata: { name: "Grace Hopper" } }), "Grace Hopper");
    assert.equal(
      deriveFullName({ user_metadata: { first_name: "Alan", last_name: "Turing" } }),
      "Alan Turing",
    );
  });

  it("falls back to the prettified email local-part", () => {
    assert.equal(deriveFullName({ email: "ada.lovelace@example.com" }), "ada lovelace");
  });

  it("defaults to User when nothing is available", () => {
    assert.equal(deriveFullName({}), "User");
    assert.equal(deriveFullName({ user_metadata: { full_name: 42 } }), "User");
  });
});

describe("isAuthEmailVerified", () => {
  it("is true only with email_confirmed_at", () => {
    assert.equal(isAuthEmailVerified({ email_confirmed_at: "2026-01-01T00:00:00Z" }), true);
    assert.equal(isAuthEmailVerified({}), false);
    assert.equal(isAuthEmailVerified({ email_confirmed_at: null }), false);
  });
});

describe("sanitizeNextPath", () => {
  it("allows same-site absolute paths", () => {
    assert.equal(sanitizeNextPath("/orders/123"), "/orders/123");
    assert.equal(sanitizeNextPath("/account?tab=addresses"), "/account?tab=addresses");
  });

  it("blocks open-redirect attempts", () => {
    assert.equal(sanitizeNextPath("https://evil.example/phish"), "/account");
    assert.equal(sanitizeNextPath("//evil.example/phish"), "/account");
    assert.equal(sanitizeNextPath("/\\evil.example"), "/account");
    assert.equal(sanitizeNextPath("/https://evil.example"), "/account");
    assert.equal(sanitizeNextPath("orders"), "/account");
  });

  it("uses fallback for empty values", () => {
    assert.equal(sanitizeNextPath(null), "/account");
    assert.equal(sanitizeNextPath(undefined, "/"), "/");
    assert.equal(sanitizeNextPath(""), "/account");
  });
});
