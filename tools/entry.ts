/**
 * How long it takes to enter places, first time and again: the longest gap between two
 * frames after the switch.   bun tools/entry.ts [--look anime] [--tier high] shop:2006 bazaar ...
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import puppeteer from "puppeteer-core";
import { build } from "./build";
import { CHROME, GPU } from "./chrome";

declare const __noir: any; // eslint-disable-line @typescript-eslint/no-explicit-any

const { values: a, positionals: places } = parseArgs({
  allowPositionals: true,
  options: { look: { type: "string", default: "anime" }, tier: { type: "string", default: "high" } },
});
const dir = await mkdtemp(join(tmpdir(), "noir-entry-"));
try {
  const url = pathToFileURL(await build(dir)).href;
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    // without a limit, so that the pace tells what a frame costs
    args: [...GPU, "--disable-gpu-vsync", "--disable-frame-rate-limit"],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    await page.evaluateOnNewDocument(
      (look) => location.protocol === "file:" && localStorage.setItem("az-utolso-peldany:look", look),
      a.look!,
    );
    const began = performance.now();
    await page.goto(`${url}#dev`);
    await page.waitForFunction("window.__noir");
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    console.log(`first picture ${Math.round(performance.now() - began)} ms`);
    for (const place of places) {
      const [set, variant = ""] = place.split(":");
      const r = await page.evaluate(
        async ({ set, variant, tier }) => {
          const { game, quality } = __noir;
          quality.setState({ choice: tier, tier });
          let last = performance.now();
          const gaps: number[] = [];
          game.setState({ queue: [], dialogue: null, card: null, choice: null, phase: "play" });
          game.setState({ set, variant, view: null, spawn: "default", spawnSeq: game.getState().spawnSeq + 1 });
          for (let i = 0; i < 160; i++) {
            await new Promise((r) => requestAnimationFrame(r));
            const now = performance.now();
            gaps.push(now - last);
            last = now;
          }
          const info = __noir.rig.renderer.info;
          return {
            longest: Math.max(...gaps),
            sum: gaps.slice(0, 12).reduce((x, y) => x + y, 0),
            pace: gaps.slice(40).sort((x, y) => x - y)[60],
            programs: info.programs.length,
          };
        },
        { set, variant, tier: a.tier },
      );
      console.log(
        `${place.padEnd(18)} longest ${Math.round(r.longest)} ms, first 12 frames ${Math.round(r.sum)} ms, then ${r.pace!.toFixed(1)} ms a frame, ${r.programs} programs`,
      );
    }
  } finally {
    await browser.close();
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
