/**
 * Render the game's sound to WAV and measure it, for people who cannot listen.
 *
 *   bun tools/audio-render.ts --out <dir> [--only ambience,music,sfx,mix]
 *                             [--match tokyo] [--seconds 60] [--pictures] [--jobs 4]
 *
 * Every file goes through the real engine (audio-engine.ts) in headless Chrome.
 * Writes <name>.wav, metrics.json, and with --pictures a spectrogram and a
 * waveform per file (needs ffmpeg).
 * OWNER: the audio lane.
 */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import puppeteer from "puppeteer-core";
import { analyse, wav, type Metrics } from "./audio-measure";
import type { Action, Scenario } from "./audio-render-page";

const AMBIENCES = [
  "title",
  "rain",
  "night",
  "station",
  "bazaar",
  "cairo",
  "buenos",
  "tokyo",
  "court",
  "office",
  "prison",
  "square",
  "beerhall",
  "istanbul_street",
  "cairo_street",
  "buenos_street",
  "tokyo_street",
  "pecs_centre",
  "pecs_advent",
  "uranvaros",
];
const SFX = [
  "tick",
  "stamp",
  "guilty",
  "acquittal",
  "paper",
  "door",
  "click",
  "lock",
  "success",
  "fail",
  "page",
  "camera",
  "stopwatch",
  "gavel",
  "knock",
  "phone",
  "fax",
  "footstep",
  "wings",
];
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const { values: a } = parseArgs({
  options: {
    out: { type: "string", default: "audio-out" },
    only: { type: "string", default: "ambience,music,sfx,mix" },
    match: { type: "string", default: "" },
    seconds: { type: "string", default: "60" },
    seed: { type: "string", default: "7" },
    pictures: { type: "boolean" },
    jobs: { type: "string", default: "4" },
  },
});

interface Job extends Scenario {
  name: string;
  group: string;
  /** Leave the fade-in out of the loudness figures. */
  skip: number;
}

const length = Number(a.seconds);
const seed = Number(a.seed);
const at = (time: number, call: Action["call"], arg: Action["arg"]): Action => ({ at: time, call, arg });

function jobs(): Job[] {
  const list: Job[] = [];
  const add = (group: string, name: string, seconds: number, skip: number, actions: Action[]) =>
    list.push({ group, name: `${group}-${name}`, seconds, seed, skip, actions });
  for (const id of AMBIENCES) {
    // the place alone, then its score alone
    add("ambience", id, length, 4, [at(0, "setMusicVolume", 0), at(0, "setAmbience", id)]);
    add("music", id, length * 2, 4, [at(0, "setSfxVolume", 0), at(0, "setAmbience", id)]);
    add("mix", id, length, 4, [at(0, "setAmbience", id)]);
  }
  for (const id of SFX) add("sfx", id, 5, 0, [at(0.5, "sfx", id)]);
  add(
    "sfx",
    "typing",
    6,
    0,
    [...Array(90)].map((_, i) => at(0.3 + i * 0.05, "sfx", "tick")),
  );
  add(
    "sfx",
    "walking",
    6,
    0,
    [...Array(14)].map((_, i) => at(0.3 + i * 0.35, "sfx", "footstep")),
  );
  add("sfx", "pileup", 8, 0, [at(0, "setAmbience", "beerhall"), ...SFX.map((id) => at(4, "sfx", id))]);
  add("mix", "crossfade", 30, 0, [
    at(0, "setAmbience", "rain"),
    at(10, "setAmbience", "tokyo"),
    at(20, "setAmbience", "station"),
  ]);
  add("mix", "rush", 30, 0, [
    at(0, "setAmbience", "rain"),
    ...["court", "office", "bazaar", "cairo", "buenos", "tokyo", "night"].map((id, i) =>
      at(8 + i * 0.3, "setAmbience", id),
    ),
    at(18, "setAmbience", "silence"),
  ]);
  add("mix", "mute", 20, 0, [
    at(0, "setAmbience", "tokyo"),
    at(8, "setMuted", true),
    at(9, "setMuted", false),
    at(12, "setMusicVolume", 0),
    at(14, "setMusicVolume", 1),
    at(16, "setSfxVolume", 0),
    at(18, "setSfxVolume", 1),
  ]);
  const groups = a.only!.split(",");
  return list.filter((j) => groups.includes(j.group) && j.name.includes(a.match!));
}

const decode = (text: string) => {
  const bytes = Buffer.from(text, "base64");
  return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
};

function pictures(file: string) {
  for (const [suffix, filter] of [
    ["spec", "showspectrumpic=s=1200x500:legend=1:fscale=log:stop=16000:drange=90"],
    ["wave", "showwavespic=s=1200x240:split_channels=1:scale=lin"],
  ]) {
    Bun.spawnSync([
      "ffmpeg",
      "-y",
      "-loglevel",
      "error",
      "-i",
      `${file}.wav`,
      "-lavfi",
      filter,
      `${file}.${suffix}.png`,
    ]);
  }
}

const out = resolve(a.out!);
await mkdir(out, { recursive: true });
const built = await Bun.build({ entrypoints: [join(import.meta.dir, "audio-render-page.ts")], target: "browser" });
if (!built.success) throw new AggregateError(built.logs, "page build failed");
const script = await built.outputs[0].text();
const results: (Metrics & { name: string })[] = [];
const problems = new Set<string>();
const queue = jobs();

/** One browser working through the queue; several run at once. */
async function worker() {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 0 });
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => problems.add(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warn") problems.add(m.text());
    });
    await page.addScriptTag({ content: script });
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [left, right] = (await page.evaluate(
        (scenario) =>
          (globalThis as unknown as { renderAudio: (s: typeof scenario) => Promise<string[]> }).renderAudio(scenario),
        { seconds: job.seconds, seed: job.seed, actions: job.actions },
      )) as string[];
      const channels = [decode(left), decode(right)];
      const file = join(out, job.name);
      await Bun.write(`${file}.wav`, wav(channels, 48_000));
      if (a.pictures) pictures(file);
      const metrics = { name: job.name, ...analyse(channels, 48_000, job.skip) };
      results.push(metrics);
      console.log(JSON.stringify(metrics));
    }
  } finally {
    await browser.close();
  }
}

await Promise.all(Array.from({ length: Math.max(1, Number(a.jobs)) }, worker));
results.sort((x, y) => x.name.localeCompare(y.name));
await Bun.write(join(out, "metrics.json"), JSON.stringify(results, null, 1));
console.log(problems.size ? [...problems].slice(0, 20).join("\n") : "no page errors or warnings");
console.log(out);
