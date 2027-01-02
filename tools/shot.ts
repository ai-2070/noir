/**
 * Screenshot a running build from the real play camera.
 *
 *   bun tools/shot.ts --ch ch03 --out <file.png> [--at x,z] [--view name]
 *                     [--set bazaar] [--variant 2014] [--keys "e,Space,wait:500,a:800"]
 *                     [--measure doorA,doorB] [--title] [--look anime]
 *
 * Builds into a private temp directory, so parallel runs never collide. Page
 * errors, console errors and any network request are reported.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import puppeteer from "puppeteer-core";
import { build } from "./build";
import { CHROME, GPU } from "./chrome";

/** The #dev handle, as seen from inside the page. */
declare const __noir: any; // eslint-disable-line @typescript-eslint/no-explicit-any

const { values: a } = parseArgs({
  options: {
    ch: { type: "string", default: "ch01" },
    out: { type: "string", default: "shot.png" },
    at: { type: "string" },
    set: { type: "string" },
    variant: { type: "string" },
    view: { type: "string" },
    keys: { type: "string" },
    measure: { type: "string" },
    title: { type: "boolean" },
    look: { type: "string" },
    w: { type: "string", default: "1920" },
    h: { type: "string", default: "1080" },
  },
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const dir = await mkdtemp(join(tmpdir(), "noir-shot-"));
const problems: string[] = [];
try {
  const html = await build(dir);
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: GPU,
  });
  try {
    const page = await browser.newPage();
    if (a.look)
      await page.evaluateOnNewDocument(
        (l) => location.protocol === "file:" && localStorage.setItem("az-utolso-peldany:look", l),
        a.look,
      );
    await page.setViewport({ width: Number(a.w), height: Number(a.h) });
    page.on("pageerror", (e) => problems.push(`pageerror: ${e}`));
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(`console: ${m.text()}`);
    });
    page.on("request", (r) => {
      const url = r.url();
      if (!url.startsWith("file:") && !url.startsWith("data:") && !url.startsWith("blob:")) {
        problems.push(`NETWORK REQUEST (M8 violation): ${url}`);
      }
    });
    await page.goto(`${pathToFileURL(html).href}#dev${a.title ? "" : `=${a.ch}`}`);
    await page.waitForFunction("window.__noir", { timeout: 30_000 }).catch(async (e) => {
      console.log(problems.slice(0, 15).join("\n") || "no page errors captured");
      console.log(await page.evaluate(() => document.body.innerText.slice(0, 500)));
      throw e;
    });
    await sleep(800);
    if (!a.title) {
      // dismiss the chapter card and any intro lines, then place the camera
      await page.evaluate(
        ({ at, set, variant, view }) => {
          const n = __noir;
          const g = () => n.game.getState();
          for (let i = 0; i < 80 && (g().card || g().dialogue); i++) g().card ? g().dismissCard() : g().advance();
          if (set) n.game.setState({ set, variant: variant ?? "", spawn: "default", spawnSeq: g().spawnSeq + 1 });
          else if (variant !== undefined) n.game.setState({ variant, spawnSeq: g().spawnSeq + 1 });
          if (at) {
            const [x, z] = at.split(",").map(Number);
            setTimeout(() => (n.rig.warp = { x, y: 0, z }), 100);
          }
          if (view) n.game.setState({ view });
        },
        { at: a.at, set: a.set, variant: a.variant, view: a.view },
      );
    }
    for (const step of (a.keys ?? "").split(",").filter(Boolean)) {
      const [key, ms] = step.split(":");
      if (key === "wait") await sleep(Number(ms));
      else if (ms) {
        await page.keyboard.down(key as never);
        await sleep(Number(ms));
        await page.keyboard.up(key as never);
      } else {
        await page.keyboard.press(key as never);
        await sleep(200);
      }
    }
    await sleep(1200);
    await page.screenshot({ path: resolve(a.out!) as `${string}.png` });
    const info = await page.evaluate((measure) => {
      const n = __noir;
      const s = n.game.getState();
      return {
        state: { chapter: s.chapter, set: s.set, variant: s.variant, phase: s.phase, nearby: s.nearby },
        measure: measure ? n.rig.measure(measure.split(",")) : undefined,
      };
    }, a.measure);
    console.log(JSON.stringify(info));
    console.log(problems.length ? problems.slice(0, 15).join("\n") : "no page errors, no network requests");
    console.log(resolve(a.out!));
  } finally {
    await browser.close();
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
