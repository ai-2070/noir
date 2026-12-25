/**
 * Audio without a sound card: a fake context that keeps the books on nodes and
 * rejects the values real WebAudio throws on, and the score as pure data. How it
 * sounds is measured by `bun tools/audio-render.ts`, which needs Chrome.
 */
import { describe, expect, test } from "bun:test";
import { SET_IDS, type Floor, type SfxId } from "../src/core/types";
import * as api from "../src/engine/audio";
import { hz, loopNoise, seeded } from "../src/engine/audio-core";
import { createAudio, type Heard } from "../src/engine/audio-engine";
import { floorAt } from "../src/engine/audio-floors";
import { stringBuffer, stringRate } from "../src/engine/audio-music";
import { CROSSING, type World } from "../src/engine/audio-room";
import { composer, degree, pitchAt, read, SCORE, THEMES, type Phrase, type ThemeId } from "../src/engine/audio-score";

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
  istanbul_street: 1,
  cairo_street: 1,
  buenos_street: 1,
  tokyo_street: 1,
  pecs_centre: 1,
  pecs_advent: 1,
  uranvaros: 1,
  teahouse: 1,
  square_night: 1,
  kitchen: 1,
  foyer: 1,
  party: 1,
  silence: 1,
} satisfies Record<Heard, 1>) as Heard[];
const EFFECTS = Object.keys({
  tick: 1,
  stamp: 1,
  guilty: 1,
  acquittal: 1,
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
  wings: 1,
} satisfies Record<SfxId, 1>) as SfxId[];
const FLOORS = Object.keys({
  stone: 1,
  wet: 1,
  snow: 1,
  grass: 1,
  gravel: 1,
  parquet: 1,
  tile: 1,
  carpet: 1,
  tatami: 1,
} satisfies Record<Floor, 1>) as Floor[];

const finite = (...values: number[]) => {
  for (const v of values) if (!Number.isFinite(v)) throw new Error(`non-finite audio value ${v}`);
};

class Param {
  value = 0;
  automationRate = "a-rate";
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
  playbackRate = new Param();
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
  /** Sources that have not ended: all that the clock has to look at. */
  private live: Node[] = [];
  private make(kind: string) {
    const node = new Node(kind);
    this.nodes.push(node);
    if (kind === "oscillator" || kind === "source") this.live.push(node);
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
    const due = this.live.filter((n) => n.started && n.stopAt <= this.currentTime);
    this.live = this.live.filter((n) => !(n.started && n.stopAt <= this.currentTime));
    for (const n of due) {
      n.started = false;
      n.onended?.();
    }
  }
  /** Nodes still wired into the graph. */
  wired = () => this.nodes.filter((n) => n.outputs > 0);
}

function rig(ask?: () => World) {
  const ctx = new Context();
  let made = 0;
  const audio = createAudio(
    () => {
      made++;
      return ctx as unknown as BaseAudioContext;
    },
    seeded(11),
    ask,
  );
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
      api.setMusicVolume(0.4);
      api.setSfxVolume(2);
      api.unlockAudio();
      api.unlockAudio();
      api.setAmbience("tokyo");
      api.sfx("fax");
      api.setMuted(false);
    } finally {
      console.warn = warn;
    }
    expect(warnings).toEqual([]);
    expect(Object.keys(api).sort()).toEqual([
      "setAmbience",
      "setMusicVolume",
      "setMuted",
      "setSfxVolume",
      "setTalking",
      "sfx",
      "unlockAudio",
    ]);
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

  test("places that share a theme leave the music playing", () => {
    const { audio, run } = rig();
    audio.unlock();
    const heard = (id: Heard) => {
      audio.setAmbience(id);
      run(5);
      return audio.theme;
    };
    expect(heard("rain")).toBe("pecs");
    expect(heard("station")).toBe("pecs");
    expect(heard("office")).toBe("pecs");
    expect(heard("night")).toBe("room");
    expect(heard("court")).toBe("verdict");
    expect(heard("tokyo")).toBe("tokyo");
    expect(heard("beerhall")).toBeNull();
    audio.dispose();
  });

  test("ten minutes in a street piles nothing up, under the city's own theme", () => {
    const streets = {
      istanbul_street: "istanbul",
      cairo_street: "cairo",
      buenos_street: "buenos",
      tokyo_street: "tokyo",
      pecs_centre: "pecs",
      pecs_advent: "pecs",
      uranvaros: "pecs",
      square: "pecs",
      square_night: "room",
    } as const;
    for (const [id, theme] of Object.entries(streets)) {
      const { ctx, audio, run } = rig();
      audio.unlock();
      // no score, so that only the place is counted
      audio.setMusicVolume(0);
      audio.setAmbience(id as Heard);
      let most = 0;
      for (let minute = 0; minute < 10; minute++) {
        run(60);
        most = Math.max(most, ctx.wired().length);
      }
      expect(audio.theme, id).toBe(theme);
      // one-off voices take themselves down: what is wired is what is sounding.
      // A leak would be in the thousands by now.
      expect(most, id).toBeLessThan(900);
      audio.dispose();
    }
  });

  test("the wind outside is the wind on the screen: louder, brighter and busier in a gust", () => {
    const world: World = { gust: 0 };
    const loudness = (id: Heard, gust: number) => {
      const { ctx, audio, run } = rig(() => world);
      world.gust = 0;
      audio.unlock();
      audio.setMusicVolume(0);
      audio.setAmbience(id);
      const beds = ctx.nodes.slice();
      run(3);
      const before = beds.map((n) => [n.gain.value, n.frequency.value]);
      world.gust = gust;
      run(1);
      const louder = beds.filter(
        (n, i) => n.kind === "gain" && n.gain.value > before[i][0] * 1.5 && n.gain.value > 0.01,
      );
      const brighter = beds.filter((n, i) => n.kind === "filter" && n.frequency.value > before[i][1] * 1.4);
      const made = ctx.nodes.length;
      run(60);
      audio.dispose();
      return { louder: louder.length, brighter: brighter.length, busy: ctx.nodes.length - made };
    };
    for (const id of [
      "istanbul_street",
      "cairo_street",
      "buenos_street",
      "uranvaros",
      "pecs_centre",
      "square",
    ] as const) {
      const still = loudness(id, 0);
      const gale = loudness(id, 1);
      expect(gale.louder, id).toBeGreaterThanOrEqual(2);
      expect(gale.brighter, id).toBeGreaterThanOrEqual(2);
      expect(gale.busy, id).toBeGreaterThan(still.busy);
    }
  });

  test("people cross at Shibuya while the lamps are green, wherever in the turn one arrives", () => {
    for (const arrival of [1, 15, 30, 47]) {
      const world: World = {};
      const { ctx, audio } = rig(() => {
        world.lights = arrival + ctx.currentTime;
        return world;
      });
      audio.unlock();
      audio.setMusicVolume(0);
      audio.setAmbience("tokyo_street");
      const seen = { green: 0, red: 0 };
      for (let t = 0; t < 2 * CROSSING.cycle; t += 0.5) {
        ctx.advance(0.5);
        audio.pump();
        const at = (arrival + ctx.currentTime) % CROSSING.cycle;
        // the bed of footsteps at its full level
        const loud = ctx.nodes.slice(0, 400).some((n) => n.kind === "gain" && n.gain.value === 0.05);
        if (at > 7 && at < CROSSING.walk - 5 && loud) seen.green++;
        if (at > CROSSING.walk + 6 && at < CROSSING.cycle - 1 && loud) seen.red++;
      }
      expect(seen.green, `from ${arrival}`).toBeGreaterThan(30);
      expect(seen.red, `from ${arrival}`).toBe(0);
      audio.dispose();
    }
  });

  test("the place steps back for talk, further for a voice, and returns only when it is over", () => {
    const world: World = {};
    const { ctx, audio, run } = rig(() => world);
    audio.unlock();
    // no other gain is ever at these two values
    const levels = () => ctx.nodes.slice(0, 40).map((n) => n.gain.value);
    world.talk = "voice";
    run(1);
    expect(levels()).toContain(0.6);
    world.talk = null;
    ctx.advance(0.5);
    audio.pump();
    expect(levels()).toContain(0.6); // between two lines
    world.talk = "text";
    ctx.advance(0.2);
    audio.pump();
    expect(levels()).toContain(0.8);
    world.talk = null;
    run(3);
    expect(levels()).not.toContain(0.6);
    expect(levels()).not.toContain(0.8);
    audio.dispose();
  });

  test("every floor has its own step, and every set a floor", () => {
    const { ctx, audio } = rig();
    audio.unlock();
    const idle = ctx.wired().length;
    for (const floor of FLOORS) {
      const count = ctx.nodes.length;
      audio.sfx("footstep", { floor });
      expect(ctx.nodes.length, floor).toBeGreaterThan(count);
      ctx.advance(3);
      expect(ctx.wired().length, floor).toBe(idle);
    }
    audio.dispose();
    for (const set of SET_IDS) expect(FLOORS, set).toContain(floorAt({}, set, "", 0, 0));
    expect(floorAt({}, "pecs_centre", "advent", 0, 0)).toBe("snow");
    expect(floorAt({}, "square", "night", 0, 0)).toBe("wet");
    expect(floorAt({}, "tokyo", "tea", 3, -3)).toBe("tatami");
    expect(floorAt({}, "tokyo", "tea", 9, 0)).toBe("gravel");
    expect(floorAt({}, "buenos_street", "evening", -34.5, -0.6)).toBe("grass");
    // the set knows better, and what splashes under his feet is wet
    expect(floorAt({ floor: "gravel" }, "shop", "", 0, 0)).toBe("gravel");
    expect(floorAt({ tread: "wet" }, "pecs_centre", "", 0, 0)).toBe("wet");
    expect(floorAt({ tread: "dust" }, "shop", "", 0, 0)).toBe("parquet");
  });

  test("volumes are remembered, clamped and silence what they name", () => {
    const { ctx, audio, run } = rig();
    audio.setMusicVolume(0);
    audio.setSfxVolume(0.5);
    audio.unlock();
    audio.setAmbience("title");
    ctx.advance(1);
    // busses are the only gains at these values: the settings squared
    const gains = () => ctx.nodes.map((n) => n.gain.value);
    expect(gains()).toContain(0.25);
    const quiet = ctx.nodes.length;
    run(60);
    const withoutMusic = ctx.nodes.length - quiet;
    audio.setMusicVolume(7);
    audio.setMusicVolume(Number.NaN);
    run(60);
    expect(ctx.nodes.length - quiet - withoutMusic).toBeGreaterThan(withoutMusic + 50);
    const count = ctx.nodes.length;
    audio.setSfxVolume(-1);
    audio.sfx("stamp");
    expect(ctx.nodes.length).toBe(count);
    audio.dispose();
  });

  test("a stalled timer does not release a backlog", () => {
    const { ctx, audio, run } = rig();
    audio.unlock();
    audio.setAmbience("title");
    run(10);
    ctx.advance(3600);
    const before = ctx.nodes.length;
    audio.pump();
    // a phrase of the score may well begin just then, a chord of ninety nodes; the hour missed
    // would be thousands
    expect(ctx.nodes.length - before).toBeLessThan(200);
    audio.dispose();
  });

  test("the plucked strings are in tune", () => {
    const ctx = new Context();
    ctx.sampleRate = 48_000;
    for (const midi of [45, 57, 62, 71, 79]) {
      const data = stringBuffer(ctx as unknown as BaseAudioContext, midi, "koto").getChannelData(0);
      // the pitch of the loop: the lag at which it best matches itself
      const match = (lag: number) => {
        let sum = 0;
        for (let i = 4800; i < 24_000; i++) sum += data[i] * data[i + lag];
        return sum;
      };
      const rough = Math.round(48_000 / hz(midi));
      let best = rough - 3;
      for (let lag = rough - 3; lag <= rough + 3; lag++) if (match(lag) > match(best)) best = lag;
      const [a, b, c] = [match(best - 1), match(best), match(best + 1)];
      const period = best + (a - c) / (2 * (a - 2 * b + c));
      const cents = 1200 * Math.log2(((48_000 / period) * stringRate(48_000, midi)) / hz(midi));
      expect(Math.abs(cents), `midi ${midi}`).toBeLessThan(6);
    }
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

describe("score", () => {
  const themes = Object.keys(THEMES) as ThemeId[];

  /** Phrases until `minutes` of music have gone by. */
  function listen(id: ThemeId, minutes: number, seed = 3) {
    const score = composer(id, seeded(seed));
    const phrases: (Phrase & { start: number })[] = [];
    let at = score.first;
    while (at < minutes * 60) {
      const phrase = score.next();
      phrases.push({ ...phrase, start: at });
      at += phrase.span;
    }
    return phrases;
  }

  /** What the ear follows: the line on the instrument that carries it. */
  const tuneOf = (id: ThemeId, p: Phrase) => {
    const lead = new Set([THEMES[id].lead, THEMES[id].second]);
    const notes = p.notes.filter((n) => lead.has(n.voice));
    return notes.map((n) => `${n.midi}:${Math.round((n.at - notes[0].at) * 4)}`).join(" ");
  };

  test("every theme is used somewhere and every motif fills its bars", () => {
    const used = new Set(Object.values(SCORE).map((s) => s?.theme));
    for (const id of themes) {
      expect(used.has(id), id).toBe(true);
      for (const motif of THEMES[id].motifs) {
        const beats = motif.line.reduce((sum, [, len]) => sum + len, 0);
        expect(beats, id).toBe(motif.chords.length * 4);
        // written in the theme's own scale
        for (const note of read(motif.line)) {
          expect(pitchAt(THEMES[id].scale, degree(THEMES[id].scale, note.pitch)), `${id} ${note.pitch}`).toBe(
            note.pitch,
          );
        }
      }
    }
  });

  test("half an hour never plays the same line twice", () => {
    for (const id of themes) {
      // openings are accompaniment only; very short lines may well come round
      const lines = listen(id, 30)
        .filter((p) => p.kind !== "intro")
        .map((p) => tuneOf(id, p))
        .filter((line) => line.split(" ").length > (id === "prison" || id === "verdict" ? 5 : 3));
      expect(lines.length, id).toBeGreaterThan(10);
      expect(new Set(lines).size, id).toBe(lines.length);
    }
  });

  test("it is sparse, playable and different for every theme", () => {
    const openings = new Set<string>();
    for (const id of themes) {
      const phrases = listen(id, 30);
      let sounding = 0;
      let longestRest = 0;
      for (const [i, p] of phrases.entries()) {
        expect(p.span, id).toBeGreaterThan(1);
        const next = phrases[i + 1];
        const notes = p.notes.length ? Math.max(...p.notes.map((n) => n.at)) : 0;
        sounding += Math.min(p.span, notes + 2);
        if (next && next.tune !== p.tune) longestRest = Math.max(longestRest, p.span - notes);
        for (const n of p.notes) {
          expect(n.at).toBeGreaterThanOrEqual(0);
          expect(n.at).toBeLessThan(p.span);
          expect(n.vel).toBeGreaterThan(0);
          expect(n.vel).toBeLessThanOrEqual(1);
          // nothing shrill and nothing below what a small speaker can do
          if (n.voice !== "swish" && n.voice !== "tap") {
            expect(n.midi, `${id} ${n.voice}`).toBeGreaterThanOrEqual(28);
            expect(n.midi, `${id} ${n.voice}`).toBeLessThanOrEqual(96);
          }
        }
        expect(p.notes.length, `${id} notes in one phrase`).toBeLessThan(120);
      }
      expect(sounding / (30 * 60), id).toBeLessThan(0.75);
      expect(longestRest, id).toBeGreaterThan(8);
      const theme = phrases.find((p) => p.kind === "theme")!;
      openings.add(tuneOf(id, theme));
    }
    // title and Pécs share their theme; every other place has its own
    expect(openings.size).toBeGreaterThanOrEqual(themes.length - 1);
  });
});
