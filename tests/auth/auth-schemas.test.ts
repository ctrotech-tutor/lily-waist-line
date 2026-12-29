import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "../../src/features/auth/schemas.ts";

describe("loginSchema", () => {
  it("accepts a valid login and trims/lowercases email", () => {
    const parsed = loginSchema.parse({ email: "  Ada@Example.COM ", password: "secret123" });
    assert.equal(parsed.email, "ada@example.com");
  });

  it("rejects malformed email and empty password", () => {
    assert.throws(() => loginSchema.parse({ email: "nope", password: "x" }));
    assert.throws(() => loginSchema.parse({ email: "a@b.co", password: "" }));
  });
});

describe("signupSchema", () => {
  const valid = {
    firstName: "Ada",
    lastName: "Lovelace",
    email: "ada@example.com",
    password: "password123",
    confirmPassword: "password123",
    agreeToTerms: true as const,
  };

  it("accepts a valid signup", () => {
    assert.equal(signupSchema.parse(valid).email, "ada@example.com");
  });

  it("rejects password mismatch", () => {
    assert.throws(() => signupSchema.parse({ ...valid, confirmPassword: "different1" }));
  });

  it("rejects short passwords and unchecked terms", () => {
    assert.throws(() =>
      signupSchema.parse({ ...valid, password: "short", confirmPassword: "short" }),
    );
    assert.throws(() => signupSchema.parse({ ...valid, agreeToTerms: false }));
  });
});

describe("resetPasswordSchema", () => {
  it("accepts matching passwords, rejects mismatch", () => {
    assert.ok(
      resetPasswordSchema.parse({ password: "newpassword1", confirmPassword: "newpassword1" }),
    );
    assert.throws(() =>
      resetPasswordSchema.parse({ password: "newpassword1", confirmPassword: "nope12345" }),
    );
  });
});

describe("forgotPasswordSchema", () => {
  it("normalizes email case", () => {
    assert.equal(forgotPasswordSchema.parse({ email: "ADA@EXAMPLE.COM" }).email, "ada@example.com");
  });
});
