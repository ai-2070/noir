/**
 * Many screenshots from one build and one browser, taken one after another.
 *
 *   bun tools/tour.ts --out <dir> "shop" "shop:night@2,1" "shop:2014-bare#ladder_top" ...
 *
 * A stop is set[:variant][@x,z][#view]. --as ch10 picks the chapter whose people
 * are present, --measure streetDoor,courtyardDoor prints the ladder visibility.
 * --burst 8 takes eight frames of each stop, 150 ms apart, to look at movement.
 * --look anime draws them in the other look.
 * At most three tours run at once on a machine; the others wait their turn.
 */
import { mkdir, mkdtemp, rm, rmdir, stat, utimes } from "node:fs/promises";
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
    as: { type: "string", default: "ch01" },
    measure: { type: "string" },
    burst: { type: "string", default: "1" },
    look: { type: "string" },
    w: { type: "string", default: "1920" },
    h: { type: "string", default: "1080" },
  },
});

const SLOTS = 3;
const STALE = 60_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Waits for one of the browser slots; returns how to give it back. */
async function takeSlot() {
  for (;;) {
    for (let i = 0; i < SLOTS; i++) {
      const slot = join(tmpdir(), `noir-tour-slot-${i}`);
      try {
        await mkdir(slot);
        const beat = setInterval(() => void utimes(slot, new Date(), new Date()).catch(() => {}), 5000);
        return async () => {
          clearInterval(beat);
          await rmdir(slot).catch(() => {});
        };
      } catch {
        const age = await stat(slot)
          .then((s) => Date.now() - s.mtimeMs)
          .catch(() => 0);
        if (age > STALE) await rmdir(slot).catch(() => {});
      }
    }
    await sleep(500);
  }
}

const dir = await mkdtemp(join(tmpdir(), "noir-tour-"));
const problems: string[] = [];
try {
  const html = await build(dir);
  await mkdir(resolve(a.out!), { recursive: true });
  const release = await takeSlot();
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
    await page.goto(`${pathToFileURL(html).href}#dev=${a.as}`);
    await page.waitForFunction("window.__noir", { timeout: 30_000 });
    await sleep(800);
    for (const stop of stops) {
      const [, set, variant = "", at, view] =
        /^(\w+)(?::([\w-]+))?(?:@([-\d.]+,[-\d.]+))?(?:#(\w+))?$/.exec(stop) ?? [];
      if (!set) {
        problems.push(`cannot read the stop "${stop}"`);
        continue;
      }
      await page.evaluate(
        ({ set, variant }) => {
          const { game } = __noir;
          const g = () => game.getState();
          for (let i = 0; i < 80 && (g().card || g().dialogue); i++) g().card ? g().dismissCard() : g().advance();
          game.setState({ set, variant, view: null, spawn: "default", spawnSeq: g().spawnSeq + 1 });
        },
        { set, variant },
      );
      await sleep(500);
      await page.evaluate(
        ({ at, view }) => {
          if (at) {
            const [x, z] = at.split(",").map(Number);
            __noir.rig.warp = { x, y: 0, z };
          }
          if (view) __noir.game.setState({ view });
        },
        { at, view },
      );
      await sleep(1100);
      const name = stop.replace(/[^\w.-]+/g, "_");
      const frames = Number(a.burst);
      let path = "";
      for (let i = 0; i < frames; i++) {
        path = join(resolve(a.out!), `${name}${frames > 1 ? `_${i}` : ""}.png`);
        await page.screenshot({ path: path as `${string}.png` });
        if (frames > 1) await sleep(150);
      }
      const seen = a.measure
        ? await page.evaluate((m) => JSON.stringify(__noir.rig.measure(m.split(","))), a.measure)
        : "";
      console.log(path, seen);
    }
  } finally {
    await browser.close();
    await release();
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
console.log(problems.length ? problems.slice(0, 15).join("\n") : "no page errors");
if (problems.length) process.exitCode = 1;
