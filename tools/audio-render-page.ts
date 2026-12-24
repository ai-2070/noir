/**
 * Browser half of tools/audio-render.ts: drives the real engine inside an
 * OfflineAudioContext and hands the samples back.
 * OWNER: the audio lane.
 */
import { seeded } from "../src/engine/audio-core";
import { createAudio } from "../src/engine/audio-engine";

export interface Action {
  at: number;
  call: "setAmbience" | "sfx" | "setMuted" | "setMusicVolume" | "setSfxVolume";
  arg: string | number | boolean;
}

export interface Scenario {
  seconds: number;
  seed: number;
  actions: Action[];
}

const RATE = 48_000;
/** How often the engine's scheduler is run while rendering, seconds. */
const STEP = 0.5;

async function render({ seconds, seed, actions }: Scenario) {
  const ctx = new OfflineAudioContext(2, Math.round(seconds * RATE), RATE);
  // the engine drops effects on a context that is not running
  Object.defineProperty(ctx, "state", { get: () => "running" });
  const audio = createAudio(() => ctx, seeded(seed));
  const engine = audio as unknown as Record<string, (arg: unknown) => void>;
  const grid = (t: number) => Math.round(t * 20) / 20;
  const times = new Map<number, Action[]>();
  for (let t = STEP; t < seconds; t += STEP) times.set(grid(t), []);
  const first: Action[] = [];
  for (const a of actions) {
    const at = grid(a.at);
    if (at <= 0) first.push(a);
    else if (at < seconds) {
      if (!times.has(at)) times.set(at, []);
      times.get(at)!.push(a);
    }
  }
  const run = (list: Action[]) => {
    for (const a of list) engine[a.call]?.(a.arg);
    audio.pump();
  };
  for (const [at, list] of times) {
    void ctx.suspend(at).then(() => {
      run(list);
      void ctx.resume();
    });
  }
  // volumes set before the gesture must survive it
  run(first);
  audio.unlock();
  audio.pump();
  const buffer = await ctx.startRendering();
  audio.dispose();
  return [encode(buffer.getChannelData(0)), encode(buffer.getChannelData(1))];
}

function encode(data: Float32Array) {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

(globalThis as unknown as { renderAudio: typeof render }).renderAudio = render;
