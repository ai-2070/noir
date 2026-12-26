/**
 * The printed "case card" for the physical gift (brief C3): one A4 page in a
 * self-contained HTML file, with a marked box where the QR code gets glued or
 * pasted in. Usage: bun tools/casecard.ts [outDir]
 */
import { join } from "node:path";
import { CASE_NO, CHERCHEZ_FEMME, DEDIKACIO, SUBTITLE, TITLE, TITLE_LINES } from "../src/content/canon";
import { T } from "../src/ui/text";

export const CARD_FILE = "ugyirat-kartya.html";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The @fontsource rules with their files inlined, so the card prints right offline. */
async function fonts() {
  const modules = join(import.meta.dir, "..", "node_modules", "@fontsource");
  const rules: string[] = [];
  for (const family of ["tiny5", "vt323"]) {
    for (const subset of ["latin", "latin-ext"]) {
      const css = await Bun.file(join(modules, family, `${subset}-400.css`)).text();
      const file = join(modules, family, "files", `${family}-${subset}-400-normal.woff2`);
      const data = Buffer.from(await Bun.file(file).arrayBuffer()).toString("base64");
      rules.push(css.replace(/src:[^;]+;/, `src: url(data:font/woff2;base64,${data}) format("woff2");`));
    }
  }
  return rules.join("\n");
}

/** A closed book in the game's own chunky pixels. */
const BOOK = [
  "..##########",
  ".#........##",
  "#........#.#",
  "##########.#",
  "#...oo...#.#",
  "#..o..o..#.#",
  "#...oo...#.#",
  "#........#.#",
  "#........##.",
  "##########..",
];

function book() {
  const cells = BOOK.flatMap((row, y) =>
    [...row].map((c, x) =>
      c === "." ? "" : `<rect x="${x}" y="${y}" width="1" height="1" fill="${c === "o" ? "#8e2a2e" : "#1b1620"}"/>`,
    ),
  );
  return `<svg class="book" viewBox="0 0 12 10" shape-rendering="crispEdges" aria-hidden="true">${cells.join("")}</svg>`;
}

export async function caseCard() {
  const s = T.cardSheet;
  return `<!doctype html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(TITLE)} · ${escape(s.kicker)}</title>
<style>
${await fonts()}
@page { size: A4 portrait; margin: 0; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "VT323", monospace; color: #1b1620; background: #55505c; }
.sheet { width: 210mm; height: 296mm; margin: 8mm auto; padding: 12mm; background: #fff; overflow: hidden; }
.frame { display: flex; flex-direction: column; align-items: center; height: 100%; padding: 12mm 12mm 9mm; border: 1.2mm solid #1b1620; outline: 0.5mm solid #1b1620; outline-offset: 1.6mm; text-align: center; }
.kicker { font: 4.6mm "Tiny5", monospace; letter-spacing: 0.18em; text-transform: uppercase; color: #8e2a2e; }
h1 { margin-top: 5mm; font: 400 19mm/1.12 "Tiny5", monospace; text-transform: uppercase; text-wrap: balance; }
.subtitle { margin-top: 3mm; font-size: 6.6mm; }
.book { flex: none; width: 24mm; height: 20mm; margin-top: 6mm; }
.lines { margin-top: 5mm; font-size: 7.6mm; line-height: 1.12; }
.femme { margin: 3mm 0 6mm; font-size: 7mm; color: #8e2a2e; }
.qr { display: grid; flex: none; place-items: center; width: 52mm; height: 52mm; margin-top: auto; border: 0.8mm dashed #8e2a2e; font: 5mm "Tiny5", monospace; color: #8e2a2e; }
.scan { text-wrap: balance; max-width: 140mm; margin-top: 4mm; font-size: 6mm; line-height: 1.1; }
.how { text-wrap: balance; max-width: 150mm; margin-top: 3mm; font-size: 4.8mm; line-height: 1.15; color: #55505c; }
.dedication { max-width: 140mm; margin-top: 6mm; padding-top: 5mm; border-top: 0.5mm solid #8e2a2e; font-size: 6.6mm; line-height: 1.15; text-wrap: balance; }
.hint { padding: 0 0 8mm; text-align: center; font-size: 6mm; color: #fff; }
@media print { body { background: none; } .sheet { margin: 0; } .hint { display: none; } }
</style>
</head>
<body>
<div class="sheet">
<div class="frame">
<div class="kicker">${escape(CASE_NO)}</div>
<h1>${escape(TITLE)}</h1>
<div class="subtitle">${escape(SUBTITLE)}</div>
${book()}
<div class="lines">${TITLE_LINES.map((line) => `<p>${escape(line)}</p>`).join("")}</div>
<div class="femme">„${escape(CHERCHEZ_FEMME)}”</div>
<div class="qr" data-placeholder="qr">${escape(s.qr)}</div>
<div class="scan">${escape(s.scan)}</div>
<div class="how">${[s.how, s.sittings, s.keys].map(escape).join("<br>")}</div>
<div class="dedication">${escape(DEDIKACIO)}</div>
</div>
</div>
<div class="hint">${escape(s.print)}</div>
</body>
</html>
`;
}

export async function writeCard(outdir: string) {
  const out = join(outdir, CARD_FILE);
  await Bun.write(out, await caseCard());
  return out;
}

if (import.meta.main) {
  console.log(await writeCard(process.argv[2] ?? join(import.meta.dir, "..", "dist")));
}
