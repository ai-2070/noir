/**
 * The fixed cameras a change of look is judged from: same place, same people, same
 * eye, before and after. The interface is hidden, so that only the picture is compared.
 *
 *   bun tools/looks.ts --out <dir> [--tier low|high] [--look anime] [shop cairo ...]
 *
 * Without names it takes every group. Groups do not depend on each other: run a few
 * at once, each in its own process, to have them sooner.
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

interface Look {
  name: string;
  set: string;
  variant?: string;
  /** Whose people are there. */
  as: string;
  at?: [x: number, z: number];
  view?: string;
}

const shop = (name: string, rest: Partial<Look> = {}): Look => ({
  name: `shop-${name}`,
  set: "shop",
  variant: "2006",
  as: "ch01",
  ...rest,
});

export const LOOKS: Record<string, Look[]> = {
  shop: [
    shop("C1-door"),
    shop("C2-body", { at: [-0.4, -6.2] }),
    shop("C3-markers", { at: [0.4, -2.2] }),
    shop("C4-ladder-top", { view: "ladder_top" }),
    shop("C5-counter", { at: [-3.4, -4.2] }),
    shop("C6-store", { at: [6, -7.6] }),
  ],
  shop2014: [shop("2014", { variant: "2014", as: "ch10" }), shop("2014-bare", { variant: "2014-bare", as: "ch10" })],
  pecs: [
    { name: "szechenyi-ter", set: "pecs_centre", as: "ch02" },
    { name: "szechenyi-ter-arrival", set: "pecs_centre", as: "ch02", view: "arrival" },
  ],
  cairo: [
    { name: "cairo", set: "cairo_street", as: "ch04" },
    { name: "cairo-tailor-near", set: "cairo_street", as: "ch04", at: [-13, 1] },
    { name: "cairo-tailor-far", set: "cairo_street", as: "ch04", at: [4, 6] },
    { name: "cairo-arrival", set: "cairo_street", as: "ch04", view: "arrival" },
  ],
  tokyo: [{ name: "tokyo", set: "tokyo_street", as: "ch06" }],
  office: [{ name: "office", set: "office", as: "ch09" }],
};

const { values: a, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string", default: "looks" }, tier: { type: "string" }, look: { type: "string" } },
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const groups = positionals.length ? positionals : Object.keys(LOOKS);
const dir = await mkdtemp(join(tmpdir(), "noir-looks-"));
const problems: string[] = [];
try {
  const html = await build(dir);
  const out = resolve(a.out!);
  await mkdir(out, { recursive: true });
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
    await page.setViewport({ width: 1920, height: 1080 });
    page.on("pageerror", (e) => problems.push(`pageerror: ${e}`));
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(`console: ${m.text()}`);
    });
    for (const group of groups) {
      const looks = LOOKS[group];
      if (!looks) {
        problems.push(`no group "${group}"`);
        continue;
      }
      await page.goto("about:blank");
      await page.goto(`${pathToFileURL(html).href}#dev=${looks[0]!.as}`);
      await page.waitForFunction("window.__noir", { timeout: 30_000 });
      await page.addStyleTag({ content: "#root :not(:has(canvas)):not(canvas) { visibility: hidden !important; }" });
      await sleep(600);
      for (const look of looks) {
        await page.evaluate(
          ({ look, tier }) => {
            const { game } = __noir;
            const g = () => game.getState();
            if (tier) __noir.quality?.setState({ choice: tier, tier });
            // the scene as the chapter opens it, with nobody speaking
            game.setState({ queue: [], dialogue: null, card: null, choice: null });
            game.setState({
              set: look.set,
              variant: look.variant ?? "",
              view: null,
              spawn: "default",
              spawnSeq: g().spawnSeq + 1,
            });
          },
          { look, tier: a.tier },
        );
        await sleep(500);
        await page.evaluate((look) => {
          if (look.at) __noir.rig.warp = { x: look.at[0], y: 0, z: look.at[1] };
          if (look.view) __noir.game.setState({ view: look.view });
        }, look);
        await sleep(1100);
        await page.screenshot({ path: join(out, `${look.name}.png`) as `${string}.png` });
        console.log(look.name);
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
console.log(problems.length ? problems.slice(0, 15).join("\n") : "no page errors");
if (problems.length) process.exitCode = 1;
