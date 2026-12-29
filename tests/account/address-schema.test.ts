import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  addressIdSchema,
  createAddressSchema,
  updateAddressSchema,
} from "../../src/features/account/schemas.ts";

const validAddress = {
  label: "Home",
  firstName: "Ada",
  lastName: "Lovelace",
  company: "",
  addressLine1: "12 Analytical Way",
  addressLine2: "",
  city: "London",
  state: "LDN",
  postalCode: "12345",
  country: "United Kingdom",
  phone: "",
  isDefault: true,
  isBilling: false,
};

describe("createAddressSchema", () => {
  it("accepts a complete address", () => {
    const parsed = createAddressSchema.parse(validAddress);
    assert.equal(parsed.city, "London");
    assert.equal(parsed.isDefault, true);
  });

  it("rejects missing required fields", () => {
    assert.throws(() => createAddressSchema.parse({ ...validAddress, addressLine1: " " }));
    assert.throws(() => createAddressSchema.parse({ ...validAddress, postalCode: "" }));
    assert.throws(() => createAddressSchema.parse({ ...validAddress, country: "" }));
  });

  it("rejects over-long fields", () => {
    assert.throws(() => createAddressSchema.parse({ ...validAddress, firstName: "x".repeat(51) }));
  });
});

describe("updateAddressSchema / addressIdSchema", () => {
  it("requires an id for updates", () => {
    assert.equal(updateAddressSchema.parse({ ...validAddress, id: "abc" }).id, "abc");
    assert.throws(() => updateAddressSchema.parse(validAddress));
    assert.throws(() => addressIdSchema.parse({ id: "" }));
  });
});
