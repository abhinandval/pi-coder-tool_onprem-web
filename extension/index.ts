import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { registerWebSearch } from "./tools/web-search.js";
import { registerWebFetch } from "./tools/web-fetch.js";
import { registerResearch } from "./tools/research.js";

export default function registerOnPremWeb(pi: ExtensionAPI): void {
  registerWebSearch(pi);
  registerWebFetch(pi);
  registerResearch(pi);
}
