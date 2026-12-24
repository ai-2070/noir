/**
 * Every sentence of the story draft reaches the game verbatim. A sentence that
 * had to change is listed by its chapter module:
 *
 *   export const canonChanges = [{ was: "…", now: "…", why: "…" }];
 */
import { describe, expect, test } from "bun:test";
import * as canon from "../src/content/canon";
import { canonSentences, normalize } from "../tools/canon";
import { chapters, tested } from "./load";

function strings(value: unknown, out: string[] = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) strings(v, out);
  return out;
}

const corpus = normalize(strings([canon, chapters]).join(" "));

for (const id of tested) {
  describe(`${id} canonical text`, () => {
    test("is in the game", async () => {
      const mod = await import(`../src/content/${id}`);
      const changed = new Set<string>((mod.canonChanges ?? []).map((c: { was: string }) => normalize(c.was)));
      const missing = canonSentences(id).filter((s) => !corpus.includes(s) && !changed.has(s));
      expect(missing).toEqual([]);
    });
  });
}
