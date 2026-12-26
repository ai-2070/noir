/**
 * Browser half of tools/audio-render.ts: drives the real engine inside an
 * OfflineAudioContext and hands the samples back.
 * OWNER: the audio lane.
 */
import { seeded } from "../src/engine/audio-core";
import { createAudio } from "../src/engine/audio-engine";
import type { World } from "../src/engine/audio-room";

export interface Action {
  at: number;
  /** "gust" and "talk" are what the game would report; the rest are the engine's own calls. */
  call: "setAmbience" | "sfx" | "setMuted" | "setMusicVolume" | "setSfxVolume" | "gust" | "talk";
  arg: string | number | boolean;
  /** Second argument of the call. */
  how?: object;
}

export interface Scenario {
  seconds: number;
  seed: number;
  actions: Action[];
}

const RATE = 48_000;
/** How often the engine's scheduler is run while rendering, seconds: as often as its own timer does. */
const STEP = 0.2;

export type RenderAudio = (scenario: Scenario) => Promise<{ ms: number; channels: string[] }>;

const render: RenderAudio = async ({ seconds, seed, actions }) => {
  const ctx = new OfflineAudioContext(2, Math.round(seconds * RATE), RATE);
  // the engine drops effects on a context that is not running
  Object.defineProperty(ctx, "state", { get: () => "running" });
  // without a "gust" action the engine blows by its own curve
  const world: World = {};
  const audio = createAudio(
    () => ctx,
    seeded(seed),
    () => world,
  );
  const engine = audio as unknown as Record<string, (arg: unknown, how?: object) => void>;
  const grid = (t: number) => Math.round(t * 20) / 20;
  const times = new Map<number, Action[]>();
  for (let t = STEP; grid(t) < seconds; t += STEP) times.set(grid(t), []);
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
    for (const a of list) {
      if (a.call === "gust") world.gust = Number(a.arg);
      else if (a.call === "talk") world.talk = (a.arg || null) as World["talk"];
      else engine[a.call]?.(a.arg, a.how);
    }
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
  const began = performance.now();
  const buffer = await ctx.startRendering();
  const ms = performance.now() - began;
  audio.dispose();
  return { ms, channels: [encode(buffer.getChannelData(0)), encode(buffer.getChannelData(1))] };
};

function encode(data: Float32Array) {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

(globalThis as unknown as { renderAudio: RenderAudio }).renderAudio = render;
