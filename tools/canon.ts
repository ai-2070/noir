/**
 * The story draft is canonical Hungarian. This pulls its sentences out by
 * scene so a test can prove they reached the game.
 *
 *   bun tools/canon.ts ch03      print what chapter 3 must contain
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CHAPTER_IDS, type ChapterId } from "../src/core/types";

export const SCENES: Record<ChapterId, string[]> = {
  ch01: ["start", "intro", "helyszin"],
  ch02: ["tars"],
  ch03: ["isztambul"],
  ch04: ["kairo"],
  ch05: ["buenosaires"],
  ch06: ["tokio"],
  ch07: ["targyalas1"],
  ch08: ["interludium", "akta"],
  ch09: [],
  ch10: ["rekon0", "rekon1", "rekon2", "rekon3", "igazsag"],
  ch11: ["targyalas2"],
  ch12: ["koda"],
};

/** Page furniture of the text draft that the game replaces with its own UI. */
const SKIP = [
  "PÉCS · ISZTAMBUL · KAIRÓ · BUENOS AIRES · TOKIÓ",
  "pecsét az útlevélben",
  "Újrajátszás elölről",
  "Rögzítve:",
];

export function normalize(s: string) {
  return s
    .replace(/<br\s*\/?>/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&middot;/g, "·")
    .replace(/&nbsp;/g, " ")
    .replace(/[„”“"«»]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function canonSentences(chapter: ChapterId): string[] {
  const html = readFileSync(join(import.meta.dir, "..", "brief", "STORY", "index.html"), "utf8");
  const script = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>"));
  const head = script.slice(0, script.indexOf("/* ---------- MOTOR"));
  // the draft is our own file of template strings; run it with everything "found"
  const { SC, S } = new Function("window", `${head}; return { SC, S };`)({}) as {
    SC: Record<string, () => string>;
    S: { visited: Record<string, boolean> };
  };
  for (const k of ["polc", "test", "pult", "i1", "k1", "b1", "t1", "t2"]) S.visited[k] = true;

  const blocks: string[] = [];
  for (const scene of SCENES[chapter]) {
    const out = SC[scene]();
    // prose blocks
    for (const m of out.matchAll(/<(p|h2|div class="(?:ev|note|quote)"[^>]*)[^>]*>([\s\S]*?)<\/(p|h2|div)>/g)) {
      blocks.push(m[2]);
    }
    // lines that only appear after a click: evidence, anomalies, wrong answers
    for (const m of out.matchAll(/(?:addEv|addAn)\('((?:[^'\\]|\\.)*)'\)/g)) blocks.push(m[1]);
    for (const m of out.matchAll(/S\.wrongMsg='((?:[^'\\]|\\.)*)'/g)) blocks.push(m[1]);
    // the reconstruction answers must be verbatim too
    if (scene.startsWith("rekon")) {
      for (const m of out.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)) blocks.push(m[1].replace("→", ""));
    }
  }
  const sentences = blocks
    .map(normalize)
    .flatMap((b) => b.split(/(?<=[.!?…])\s+(?=[A-ZÁÉÍÓÖŐÚÜŰ„])/))
    .map((s) => s.replace(/^• ?/, "").trim())
    .filter((s) => s.length >= 12 && !SKIP.some((k) => s.includes(k)));
  return [...new Set(sentences)];
}

if (import.meta.main) {
  const id = process.argv[2] as ChapterId;
  if (!CHAPTER_IDS.includes(id)) throw new Error("usage: bun tools/canon.ts ch01..ch12");
  console.log(canonSentences(id).join("\n"));
}
