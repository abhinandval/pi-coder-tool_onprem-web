import test from "node:test";
import assert from "node:assert/strict";
import { rankResults, type SearchResult } from "../providers/searxng.js";

test("research source candidates remain citation-ready", () => {
  const sources: SearchResult[] = [{ url: "https://example.com", title: "Example", snippet: "source", relevance: 0.8, publishedDate: "2026-01-01" }];
  const selected = rankResults(sources, 0.15, 3);
  assert.equal(selected[0].url, "https://example.com");
  assert.equal(selected[0].title, "Example");
});
