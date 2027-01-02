/**
 * Plays the whole built game in Chrome, from "new game" to the end card, so that
 * every set, move and view is actually rendered. Puzzles are solved through the
 * store; this checks the story and the engine, not the puzzle screens.
 *
 *   bun tools/playthrough.ts [--shots <dir>] [--seed 1] [--from ch05] [--to ch08] [--tier low] [--look anime]
 *
 * `--from` and `--to` play a part of it: parts can run side by side, though the
 * frame rates they report are then too low.
 *
 * Reports page errors, network requests, soft locks and each new scene's frame
 * rate. Exits non-zero if the end card (or the end of `--to`) is not reached.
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

const { values: a } = parseArgs({
  options: {
    shots: { type: "string" },
    seed: { type: "string", default: "1" },
    from: { type: "string" },
    to: { type: "string" },
    tier: { type: "string" },
    look: { type: "string" },
  },
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let seed = Number(a.seed);
const random = (n: number) => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor((seed / 2147483648) * n);
};

const dir = await mkdtemp(join(tmpdir(), "noir-play-"));
const shots = a.shots ? resolve(a.shots) : null;
if (shots) await mkdir(shots, { recursive: true });

const problems: string[] = [];
let ok = false;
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
    await page.setViewport({ width: 1920, height: 1080 });
    page.on("pageerror", (e) => problems.push(`pageerror: ${e}`));
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(`console: ${m.text()}`);
    });
    page.on("request", (r) => {
      if (!/^(file|data|blob):/.test(r.url())) problems.push(`NETWORK REQUEST: ${r.url()}`);
    });
    await page.goto(`${pathToFileURL(html).href}#dev`);
    await page.waitForFunction("window.__noir", { timeout: 30_000 });
    await page.evaluate((from) => {
      localStorage.clear();
      if (from) __noir.jump(from);
      else __noir.game.getState().newGame();
    }, a.from);
    if (a.tier) await page.evaluate((tier) => __noir.quality.setState({ choice: tier, tier }), a.tier);

    const seen = new Set<string>();
    const tried = new Map<string, number>();
    let chapter = "";
    let actions = 0;
    let chapterActions = 0;
    let idle = 0;

    for (; actions < 60_000; actions++) {
      const s = await page.evaluate(() => {
        const g = __noir.game.getState();
        return {
          phase: g.phase as string,
          chapter: g.chapter as string,
          set: g.set as string,
          variant: g.variant as string,
          view: g.view as string | null,
          card: !!g.card,
          dialogue: !!g.dialogue,
          choices: (g.choice?.options.map((c: { label: string }) => c.label) ?? null) as string[] | null,
          puzzle: g.puzzle as string | null,
          hotspots: __noir.chapters[g.chapter].hotspots
            .filter((h: { set: string }) => h.set === g.set)
            .map((h: { id: string }) => h.id) as string[],
        };
      });
      if (s.phase === "end") {
        ok = true;
        break;
      }
      if (s.chapter !== chapter) {
        if (chapter) console.log(`  ${chapter} done after ${chapterActions} actions`);
        if (chapter && chapter === a.to) {
          ok = true;
          break;
        }
        chapter = s.chapter;
        chapterActions = 0;
      }
      if (++chapterActions > 6000) {
        problems.push(`soft lock or loop in ${s.chapter} (${s.set}:${s.variant})`);
        break;
      }

      const scene = [s.chapter, s.set, s.variant, s.view].filter(Boolean).join("-");
      if (!seen.has(scene) && !s.card) {
        seen.add(scene);
        await sleep(900);
        const fps = await page.evaluate(
          () =>
            new Promise<number>((done) => {
              let frames = 0;
              const start = performance.now();
              const tick = () => {
                if (++frames < 40) requestAnimationFrame(tick);
                else done(Math.round((frames * 1000) / (performance.now() - start)));
              };
              requestAnimationFrame(tick);
            }),
        );
        console.log(`  scene ${scene}: ${fps} fps`);
        if (shots) await page.screenshot({ path: join(shots, `${scene}.png`) as `${string}.png` });
      }

      if (s.card) await page.evaluate(() => __noir.game.getState().dismissCard());
      else if (s.dialogue) await page.evaluate(() => __noir.game.getState().advance());
      else if (s.choices) {
        const key = (label: string) => `${s.chapter}:${s.choices!.join("|")}:${label}`;
        const least = Math.min(...s.choices.map((c) => tried.get(key(c)) ?? 0));
        const open = s.choices.map((_, i) => i).filter((i) => (tried.get(key(s.choices![i]!)) ?? 0) === least);
        const pick = open[random(open.length)]!;
        tried.set(key(s.choices[pick]!), least + 1);
        await page.evaluate((i) => __noir.game.getState().choose(i), pick);
      } else if (s.puzzle) await page.evaluate((id) => __noir.game.getState().solve(id), s.puzzle);
      else if (s.view) {
        // a real player cannot move or examine while a view is up
        problems.push(`soft lock: stuck in view "${s.view}" in ${s.chapter}`);
        break;
      } else {
        // nothing on screen: walk up to something, preferring what has been touched least
        const least = Math.min(...s.hotspots.map((h) => tried.get(h) ?? 0));
        const open = s.hotspots.filter((h) => (tried.get(h) ?? 0) === least);
        const id = open[random(open.length)];
        if (!id || ++idle > 1500) {
          problems.push(`nothing left to do in ${s.chapter} (${s.set}:${s.variant})`);
          break;
        }
        tried.set(id, least + 1);
        const acted = await page.evaluate((id) => {
          __noir.game.getState().interact(id);
          const g = __noir.game.getState();
          return !!(g.card || g.dialogue || g.choice || g.puzzle);
        }, id);
        if (acted) idle = 0;
        continue;
      }
      idle = 0;
    }
    console.log(
      `${ok ? (chapter === a.to ? `reached the end of ${a.to}` : "reached the end card") : "DID NOT FINISH"} after ${actions} actions, ${seen.size} scenes`,
    );
    if (shots && ok) {
      await sleep(5000);
      await page.screenshot({ path: join(shots, "end.png") as `${string}.png` });
    }
  } finally {
    await browser.close();
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
console.log(problems.length ? [...new Set(problems)].slice(0, 20).join("\n") : "no page errors, no network requests");
process.exit(ok && !problems.length ? 0 : 1);
