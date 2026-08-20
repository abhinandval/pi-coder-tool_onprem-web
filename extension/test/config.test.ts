import test from "node:test";
import assert from "node:assert/strict";
import { parseSearxngUrl } from "../config.js";

test("accepts internal HTTP and HTTPS SearXNG endpoints", () => {
  assert.equal(parseSearxngUrl("http://192.168.70.200:9777").protocol, "http:");
  assert.equal(parseSearxngUrl("https://search.example.test").protocol, "https:");
});

test("rejects invalid SearXNG endpoint values", () => {
  for (const value of [undefined, "not-a-url", "ftp://example.test", "http://user:pass@example.test", "http://example.test/?q=x"]) {
    assert.throws(() => parseSearxngUrl(value), /PI_SEARXNG_URL/);
  }
});
