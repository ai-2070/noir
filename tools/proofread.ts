/**
 * Every Hungarian line of the game in one readable document, for the author's
 * proofread. Lines taken from the story draft are marked, so the new writing is
 * easy to find, and every altered draft sentence is listed with its reason.
 *
 *   bun run proofread        writes dist/szovegkonyv.md
 *
 * Text drawn into scenery and the fixed strings inside puzzle components are
 * not included.
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import * as canon from "../src/content/canon";
import { NAMES } from "../src/content/cast";
import { CHAPTER_IDS, type Chapter, type Step } from "../src/core/types";
import { T } from "../src/ui/text";
import { canonSentences, normalize } from "./canon";

interface Change {
  was: string;
  now: string;
  why: string;
}

/** Puzzle and UI fields that hold ids or data, not prose. */
const NOT_PROSE = new Set(["id", "kind", "style", "grid", "start", "speaker", "evidence"]);

const out: string[] = [];
const changes: (Change & { chapter: string })[] = [];
let words = 0;
let fromDraft: string[] = [];

function mark(line: string) {
  const text = normalize(line);
  const covered = fromDraft.filter((s) => text.includes(s)).reduce((n, s) => n + s.length, 0);
  if (!covered) return "";
  return covered >= text.length * 0.85 ? "◆ " : "◇ ";
}

function line(text: string, who = "") {
  words += text.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
  out.push(`${mark(text)}${who ? `**${who}:** ` : ""}${text.replaceAll("\n", " ")}  `);
}

function prose(value: unknown) {
  if (typeof value === "string") line(value);
  else if (Array.isArray(value)) for (const v of value) prose(v);
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) if (!NOT_PROSE.has(key)) prose(v);
  }
}

function steps(list: Step[]) {
  for (const step of list) {
    if (typeof step === "string") line(step);
    else if ("say" in step) line(step.say, step.who ? (step.name ?? NAMES[step.who]) : "");
    else if ("card" in step) line(`${step.card.title}${step.card.sub ? ` — ${step.card.sub}` : ""}`, "Cím");
    else if ("choice" in step) {
      if (step.prompt) line(step.prompt);
      for (const choice of step.choice) {
        out.push("");
        line(choice.label, "▸ válasz");
        steps(choice.steps);
      }
      out.push("");
    } else if ("if" in step) {
      steps(step.then);
      steps(step.else ?? []);
    }
  }
}

function section(title: string) {
  out.push("", `### ${title}`, "");
}

for (const id of CHAPTER_IDS) {
  const mod = await import(`../src/content/${id}`);
  const chapter: Chapter = mod[id];
  fromDraft = canonSentences(id);
  for (const c of (mod.canonChanges ?? []) as Change[]) changes.push({ ...c, chapter: id });

  out.push("", `## ${id} — ${chapter.title} (${chapter.dateline})`);
  section("Nyitás");
  steps(chapter.intro);
  for (const hotspot of chapter.hotspots) {
    section(`▣ ${hotspot.label}`);
    steps(hotspot.steps);
  }
  for (const [name, script] of Object.entries(chapter.scripts)) {
    section(`Jelenet: ${name}`);
    steps(script);
  }
  for (const [name, puzzle] of Object.entries(chapter.puzzles)) {
    section(`Fejtörő: ${puzzle.title} (${name})`);
    prose(puzzle);
  }
  section("Bizonyítékok");
  for (const e of Object.values(chapter.evidence)) line(e.text, e.name);
  section("Teendők");
  for (const o of chapter.objectives) line(o.text);
}

fromDraft = [];
out.push("", "## Közös szövegek");
section("Cím, akta, befejezés");
prose(canon);
section("Kezelőfelület");
prose(T);
section("Szereplők");
prose(Object.values(NAMES));

const head = [
  "# Az utolsó példány — szövegkönyv",
  "",
  "Lektorálásra. **◆** = a vázlatból vett szöveg · **◇** = részben vázlat · jelöletlen = új, ellenőrizendő.",
  "",
  `Összesen körülbelül ${Math.round(words / 100) * 100} szó.`,
  "",
  `## A vázlathoz képest megváltoztatott mondatok (${changes.length})`,
  "",
  ...changes.flatMap((c) => [`- **${c.chapter}** — ${c.why}`, `  - volt: ${c.was}`, `  - lett: ${c.now}`]),
];

const dist = join(import.meta.dir, "..", "dist");
await mkdir(dist, { recursive: true });
await Bun.write(join(dist, "szovegkonyv.md"), `${[...head, ...out].join("\n")}\n`);
console.log(`dist/szovegkonyv.md — ${words} words, ${changes.length} changed draft sentences`);
