import test from "node:test";
import assert from "node:assert/strict";
import { rankResults, type SearchResult } from "../providers/searxng.js";

test("ranks results and applies result limit", () => {
  const results: SearchResult[] = [
    { url: "https://a.example", title: "A", snippet: "a", relevance: 1 },
    { url: "https://b.example", title: "B", snippet: "b", relevance: 0.5 },
  ];
  const ranked = rankResults(results, 0, 1);
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].url, "https://a.example");
});
