/**
 * Audio without a sound card: a fake context that keeps the books on nodes and
 * rejects the values real WebAudio throws on. How it sounds is not tested here.
 */
import { describe, expect, test } from "bun:test";
import type { AmbienceId, SfxId } from "../src/core/types";
import * as api from "../src/engine/audio";
import { loopNoise, seeded } from "../src/engine/audio-core";
import { createAudio } from "../src/engine/audio-engine";

// `satisfies Record` makes a new id in types.ts a type error here until it is listed
const AMBIENCES = Object.keys({
  title: 1,
  rain: 1,
  night: 1,
  station: 1,
  bazaar: 1,
  cairo: 1,
  buenos: 1,
  tokyo: 1,
  court: 1,
  office: 1,
  prison: 1,
  beerhall: 1,
  square: 1,
  silence: 1,
} satisfies Record<AmbienceId, 1>) as AmbienceId[];
const EFFECTS = Object.keys({
  tick: 1,
  stamp: 1,
  paper: 1,
  door: 1,
  click: 1,
  lock: 1,
  success: 1,
  fail: 1,
  page: 1,
  camera: 1,
  stopwatch: 1,
  gavel: 1,
  knock: 1,
  phone: 1,
  fax: 1,
  footstep: 1,
} satisfies Record<SfxId, 1>) as SfxId[];

const finite = (...values: number[]) => {
  for (const v of values) if (!Number.isFinite(v)) throw new Error(`non-finite audio value ${v}`);
};

class Param {
  value = 0;
  setValueAtTime(v: number, t: number) {
    finite(v, t);
    this.value = v;
    return this;
  }
  linearRampToValueAtTime(v: number, t: number) {
    return this.setValueAtTime(v, t);
  }
  exponentialRampToValueAtTime(v: number, t: number) {
    if (v <= 0) throw new Error(`exponential ramp to ${v}`);
    return this.setValueAtTime(v, t);
  }
  setTargetAtTime(v: number, t: number, constant: number) {
    finite(constant);
    return this.setValueAtTime(v, t);
  }
  cancelScheduledValues() {
    return this;
  }
}

class Node {
  gain = new Param();
  frequency = new Param();
  Q = new Param();
  pan = new Param();
  threshold = new Param();
  knee = new Param();
  ratio = new Param();
  attack = new Param();
  release = new Param();
  outputs = 0;
  stopAt = Infinity;
  started = false;
  onended: (() => void) | null = null;
  constructor(readonly kind: string) {}
  connect(to: Node) {
    this.outputs++;
    return to;
  }
  disconnect() {
    this.outputs = 0;
  }
  start(t = 0) {
    finite(t);
    this.started = true;
  }
  stop(t = 0) {
    finite(t);
    this.stopAt = t;
  }
}

class Context {
  currentTime = 0;
  sampleRate = 8000;
  state = "running";
  destination = new Node("destination");
  nodes: Node[] = [];
  private make(kind: string) {
    const node = new Node(kind);
    this.nodes.push(node);
    return node;
  }
  createGain = () => this.make("gain");
  createOscillator = () => this.make("oscillator");
  createBufferSource = () => this.make("source");
  createBiquadFilter = () => this.make("filter");
  createStereoPanner = () => this.make("panner");
  createConvolver = () => this.make("convolver");
  createDynamicsCompressor = () => this.make("compressor");
  createWaveShaper = () => this.make("shaper");
  createBuffer = (channels: number, length: number) => {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { length, getChannelData: (c: number) => data[c] };
  };
  resume = async () => {};
  close = async () => {};

  /** Move the clock on and end every source that is due, as the browser would. */
  advance(seconds: number) {
    this.currentTime += seconds;
    for (const n of this.nodes) {
      if (n.started && n.stopAt <= this.currentTime) {
        n.started = false;
        n.onended?.();
      }
    }
  }
  /** Nodes still wired into the graph. */
  wired = () => this.nodes.filter((n) => n.outputs > 0);
}

function rig() {
  const ctx = new Context();
  let made = 0;
  const audio = createAudio(() => {
    made++;
    return ctx as unknown as BaseAudioContext;
  }, seeded(11));
  /** Run the scheduler the way its timer would. */
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t++) {
      ctx.advance(1);
      audio.pump();
    }
  };
  return { ctx, audio, run, made: () => made };
}

describe("audio", () => {
  test("the public exports are harmless without WebAudio", () => {
    expect((globalThis as { AudioContext?: unknown }).AudioContext).toBeUndefined();
    const warn = console.warn;
    const warnings: unknown[] = [];
    console.warn = (...args) => warnings.push(args);
    try {
      api.sfx("stamp");
      api.setAmbience("rain");
      api.setMuted(true);
      api.unlockAudio();
      api.unlockAudio();
      api.setAmbience("tokyo");
      api.sfx("fax");
      api.setMuted(false);
    } finally {
      console.warn = warn;
    }
    expect(warnings).toEqual([]);
    expect(Object.keys(api).sort()).toEqual(["setAmbience", "setMuted", "sfx", "unlockAudio"]);
  });

  test("nothing exists before the first gesture", () => {
    const { ctx, audio, made } = rig();
    audio.setAmbience("rain");
    audio.sfx("stamp");
    audio.setMuted(false);
    expect(made()).toBe(0);
    audio.unlock();
    audio.unlock();
    expect(made()).toBe(1);
    expect(ctx.nodes.some((n) => n.started)).toBe(true);
    audio.dispose();
  });

  test("every ambience builds, schedules and is torn down completely", () => {
    const { ctx, audio, run } = rig();
    audio.unlock();
    run(20);
    const idle = ctx.wired().length;
    for (const id of AMBIENCES) {
      audio.setAmbience(id);
      run(200);
      if (id !== "silence") expect(ctx.wired().length, id).toBeGreaterThan(idle);
    }
    audio.setAmbience("silence");
    run(30);
    expect(ctx.wired().length).toBe(idle);
    audio.dispose();
  });

  test("switching faster than the fade leaves nothing behind", () => {
    const { ctx, audio, run } = rig();
    audio.unlock();
    const idle = ctx.wired().length;
    for (let i = 0; i < 40; i++) {
      audio.setAmbience(AMBIENCES[i % AMBIENCES.length]);
      ctx.advance(0.1);
    }
    audio.setAmbience("silence");
    run(30);
    expect(ctx.wired().length).toBe(idle);
    audio.dispose();
  });

  test("asking for the current ambience again does nothing", () => {
    const { ctx, audio } = rig();
    audio.unlock();
    audio.setAmbience("rain");
    const count = ctx.nodes.length;
    audio.setAmbience("rain");
    expect(ctx.nodes.length).toBe(count);
    audio.dispose();
  });

  test("every effect plays and disconnects its own nodes", () => {
    const { ctx, audio } = rig();
    audio.unlock();
    const idle = ctx.wired().length;
    for (const id of EFFECTS) {
      const count = ctx.nodes.length;
      audio.sfx(id);
      expect(ctx.nodes.length, id).toBeGreaterThan(count);
      ctx.advance(10);
      expect(ctx.wired().length, id).toBe(idle);
    }
    audio.dispose();
  });

  test("effects are dropped while muted, suspended or repeated too fast", () => {
    const { ctx, audio } = rig();
    audio.unlock();
    ctx.advance(1);
    const plays = (id: SfxId) => {
      const count = ctx.nodes.length;
      audio.sfx(id);
      return ctx.nodes.length > count;
    };
    expect(plays("footstep")).toBe(true);
    expect(plays("footstep")).toBe(false);
    audio.setMuted(true);
    ctx.advance(1);
    expect(plays("stamp")).toBe(false);
    audio.setMuted(false);
    ctx.state = "suspended";
    expect(plays("stamp")).toBe(false);
    ctx.state = "running";
    expect(plays("stamp")).toBe(true);
    audio.dispose();
  });

  test("noise loops without a step at the seam", () => {
    for (const kind of ["white", "pink", "brown"] as const) {
      const data = loopNoise(kind, 40_000, 2000, seeded(5));
      let largest = 0;
      for (let i = 1; i < data.length; i++) largest = Math.max(largest, Math.abs(data[i] - data[i - 1]));
      expect(Math.abs(data[0] - data[data.length - 1]), kind).toBeLessThanOrEqual(largest);
    }
  });
});
