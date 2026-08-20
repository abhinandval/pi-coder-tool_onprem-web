import test from "node:test";
import assert from "node:assert/strict";
import { extractHtml } from "../fetch/html-extract.js";

test("extracts readable content and excludes scripts", () => {
  const result = extractHtml("<!doctype html><html><head><title>Article</title><style>.nav{}</style></head><body><nav>Navigation noise</nav><main><h1>Article heading</h1><p>This is the main article content with enough words to pass extraction.</p></main><script>alert('noise')</script></body></html>");
  assert.ok(result);
  assert.match(result.text, /main article content/);
  assert.doesNotMatch(result.text, /Navigation noise|alert/);
});

test("returns null for empty pages", () => {
  assert.equal(extractHtml("<html><body><main>tiny</main></body></html>"), null);
});
