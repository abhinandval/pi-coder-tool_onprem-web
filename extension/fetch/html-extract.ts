import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

export interface ExtractedHtml { title: string; text: string }

function normalizeText(value: string): string {
  return value.replace(/\r\n?/g, "\n").split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line, index, lines) => line !== "" || lines[index - 1] !== "")
    .join("\n").trim();
}

export function extractHtml(html: string): ExtractedHtml | null {
  const { document } = parseHTML(html);
  let article: ReturnType<Readability["parse"]> = null;
  try {
    article = new Readability(document, { charThreshold: 20 }).parse();
  } catch {
    article = null;
  }
  const fallback = document.querySelector("article, main")?.textContent ?? document.body?.textContent ?? "";
  const text = normalizeText(article?.textContent ?? fallback);
  if (text.length < 20) return null;
  return {
    title: (article?.title ?? document.title ?? document.querySelector("h1")?.textContent ?? "").trim(),
    text,
  };
}
