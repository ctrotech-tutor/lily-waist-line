import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCatalogSearchParams,
  PAGE_SIZE,
  parseCatalogFilters,
} from "../../src/features/catalog/filters.ts";

describe("parseCatalogFilters", () => {
  it("defaults to featured sort, page 1, standard page size", () => {
    const filters = parseCatalogFilters({});
    assert.equal(filters.sort, "featured");
    assert.equal(filters.page, 1);
    assert.equal(filters.pageSize, PAGE_SIZE);
    assert.equal(filters.q, undefined);
  });

  it("normalizes size/compression to uppercase and trims search", () => {
    const filters = parseCatalogFilters({
      q: "  bodysuit ",
      size: "xl",
      compression: "high",
      availability: "in-stock",
      sort: "price_asc",
      page: "3",
    });
    assert.equal(filters.q, "bodysuit");
    assert.equal(filters.size, "XL");
    assert.equal(filters.compression, "HIGH");
    assert.equal(filters.availability, "in-stock");
    assert.equal(filters.sort, "price_asc");
    assert.equal(filters.page, 3);
  });

  it("never breaks on invalid params and falls back safely", () => {
    const filters = parseCatalogFilters({
      sort: "bogus",
      availability: "sometimes",
      page: "abc",
      size: "m",
    });
    assert.equal(filters.sort, "featured");
    assert.equal(filters.availability, undefined);
    assert.equal(filters.page, 1);
    assert.equal(filters.size, "M");
  });

  it("clamps absurd page numbers", () => {
    assert.equal(parseCatalogFilters({ page: "999999" }).page, 1000);
    assert.equal(parseCatalogFilters({ page: "-4" }).page, 1);
    assert.equal(parseCatalogFilters({ page: "0" }).page, 1);
  });

  it("takes the first value for repeated params", () => {
    assert.equal(parseCatalogFilters({ size: ["S", "L"] }).size, "S");
  });
});

describe("buildCatalogSearchParams", () => {
  it("omits defaults (featured sort, page 1, empty filters)", () => {
    const params = buildCatalogSearchParams({ sort: "featured", page: 1 });
    assert.equal(params.toString(), "");
  });

  it("serializes active filters for pagination links", () => {
    const params = buildCatalogSearchParams({
      q: "trainer",
      size: "M",
      sort: "price_desc",
      page: 2,
    });
    assert.equal(params.get("q"), "trainer");
    assert.equal(params.get("size"), "M");
    assert.equal(params.get("sort"), "price_desc");
    assert.equal(params.get("page"), "2");
  });
});
