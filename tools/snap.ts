/**
 * Screenshots in a hurry: one build, and a page that goes from place to place.
 *
 *   bun tools/snap.ts --out <dir> [--look anime] [--tier high] [--ui] "shop" "ch10/shop:2014" "ch04/cairo_street@4,6" "ch01/shop#ladder_top" ...
 *
 * A stop is [chapter/]set[:variant][@x,z][#view]. The interface is hidden unless --ui.
 * --say marta has her speak a line, in every shot.
 * Errors in the page are reported. --pages is how many run at once (2).
 */
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import puppeteer from "puppeteer-core";
import { build } from "./build";
import { CHROME, GPU } from "./chrome";

/** The #dev handle, as seen from inside the page. */
declare const __noir: any; // eslint-disable-line @typescript-eslint/no-explicit-any

const { values: a, positionals: stops } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string", default: "shots" },
    look: { type: "string", default: "anime" },
    tier: { type: "string", default: "high" },
    pages: { type: "string", default: "2" },
    ui: { type: "boolean" },
    say: { type: "string" },
    w: { type: "string", default: "1920" },
    h: { type: "string", default: "1080" },
  },
});

/** Waits for frames that were really drawn: a slow start makes it wait longer, not miss. */
const frames = (page: import("puppeteer-core").Page, n: number) =>
  page.evaluate(
    (n) =>
      new Promise<void>((done) => {
        const count = (left: number) => (left ? requestAnimationFrame(() => count(left - 1)) : done());
        count(n);
      }),
    n,
  );
const problems = new Set<string>();
const dir = await mkdtemp(join(tmpdir(), "noir-snap-"));
try {
  const url = pathToFileURL(await build(dir)).href;
  const out = resolve(a.out!);
  await mkdir(out, { recursive: true });
  const queue = [...stops];
  /**
   * One page takes many stops: programs and textures once made are there for the next.
   * Each has a browser of its own, because a page behind another one is not drawn.
   */
  const shoot = async (browser: import("puppeteer-core").Browser) => {
    const page = await browser.newPage();
    let stop = "";
    await page.setViewport({ width: Number(a.w), height: Number(a.h) });
    page.on("pageerror", (e) => problems.add(`${stop}: ${e}`));
    page.on("console", (c) => {
      if (c.type() === "error") problems.add(`${stop}: ${c.text()}`);
    });
    await page.evaluateOnNewDocument(
      (look) => location.protocol === "file:" && localStorage.setItem("az-utolso-peldany:look", look),
      a.look!,
    );
    await page.goto(`${url}#dev`);
    await page.waitForFunction("window.__noir", { timeout: 30_000 });
    if (!a.ui)
      await page.addStyleTag({ content: "#root :not(:has(canvas)):not(canvas) { visibility: hidden !important; }" });
    while ((stop = queue.shift() ?? "")) {
      const m = /^(?:(ch\d\d)\/)?(\w+)(?::([\w-]+))?(?:@([-\d.]+),([-\d.]+))?(?:#(\w+))?$/.exec(stop);
      if (!m) {
        problems.add(`cannot read the stop "${stop}"`);
        continue;
      }
      const [, ch = "ch01", set, variant = "", x, z, view] = m;
      await page.evaluate(
        ({ ch, set, variant, tier }) => {
          const { game, quality, jump } = __noir;
          quality.setState({ choice: tier, tier });
          jump(ch);
          game.setState({ queue: [], dialogue: null, card: null, choice: null });
          game.setState({ set, variant, view: null, spawn: "default", spawnSeq: game.getState().spawnSeq + 1 });
        },
        { ch, set, variant, tier: a.tier },
      );
      await frames(page, 8);
      await page.evaluate(
        ({ x, z, view }) => {
          if (x && z) __noir.rig.warp = { x: Number(x), y: 0, z: Number(z) };
          if (view) __noir.game.setState({ view });
        },
        { x, z, view },
      );
      if (a.say)
        await page.evaluate((who) => {
          const text = "Azt hiszem, maga pontosan tudja, hol járt aznap este. Csak nem mondja ki.";
          __noir.game.setState({ dialogue: { who, text, key: 9999 } });
        }, a.say);
      // the curtain lifts after a quarter of a second, and figures need about as long to come in
      await frames(page, a.ui || a.say ? 45 : 20);
      await page.screenshot({ path: join(out, `${stop.replace(/[^\w.-]+/g, "_")}.png`) as `${string}.png` });
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(Number(a.pages), stops.length) }, async () => {
      const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: GPU });
      try {
        await shoot(browser);
      } finally {
        await browser.close();
      }
    }),
  );
} finally {
  await rm(dir, { recursive: true, force: true });
}
console.log(problems.size ? [...problems].slice(0, 15).join("\n") : `${stops.length} shots, no page errors`);
if (problems.size) process.exitCode = 1;
