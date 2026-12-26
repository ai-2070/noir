/**
 * One short, tactile effect per SfxId.
 * OWNER: the audio lane.
 */
import type { Floor, SfxId } from "../core/types";
import { between, burst, tone, type Burst, type Rand, type Tone } from "./audio-core";
import { piano } from "./audio-music";
import { flush } from "./audio-room";

/** How this one differs from others of its kind. */
export interface Manner {
  /** What the foot comes down on. */
  floor?: Floor;
  /** -1 left .. 1 right. */
  pan?: number;
  /** How many pigeons. */
  birds?: number;
}

interface Kit extends Manner {
  t: number;
  rand: Rand;
  /** `at` is relative to the start of the effect. `wet` adds the room. */
  tone: (at: number, o: Omit<Tone, "t">, wet?: boolean) => void;
  burst: (at: number, o: Omit<Burst, "t">, wet?: boolean) => void;
  piano: (at: number, midi: number, vel: number) => void;
  between: (a: number, b: number) => number;
}

/** A sharp mechanical contact. */
function clack(k: Kit, at: number, f: number, g: number, wet = false) {
  k.burst(at, { f, q: 4, g, d: 0.02 }, wet);
  k.tone(at, { f: f * 0.28, g: g * 0.22, d: 0.035 }, wet);
}

/** Knuckle or mallet on wood. */
function wood(k: Kit, at: number, f: number, g: number) {
  k.tone(at, { f: f * 1.25, to: f, glide: 0.03, g, d: 0.11 }, true);
  k.tone(at, { f: f * 2.7, g: g * 0.25, d: 0.05 }, true);
  k.burst(at, { noise: "pink", f: f * 4, q: 1.2, g: g * 1.2, d: 0.035 }, true);
}

/**
 * One footfall by what it lands on. Heard thousands of times: soft, short, and
 * never twice the same. Hard floors have a heel, soft ones only weight.
 */
const weight = (k: Kit, g: number, f: number, d: number, room = false) => {
  const pan = (k.pan ?? 0) + k.between(-0.06, 0.06);
  k.burst(0, { noise: "brown", filter: "lowpass", f: f * k.between(0.85, 1.15), g, a: 0.004, d, pan }, room);
};
const heel = (k: Kit, g: number, f: number, room = false) => {
  k.burst(0, { noise: "pink", f: f * k.between(0.85, 1.2), q: 1.6, g, a: 0.002, d: 0.022, pan: k.pan }, room);
};
/** The sole following the heel, or grains giving way under it. */
const grains = (k: Kit, n: number, seconds: number, o: { f: [number, number]; q: number; g: number; d: number }) => {
  for (let i = 0; i < n; i++) {
    k.burst((seconds * (i + k.rand())) / n, {
      noise: "pink",
      f: k.between(...o.f),
      q: o.q,
      g: o.g * k.between(0.4, 1),
      a: 0.004,
      d: o.d,
      pan: (k.pan ?? 0) + k.between(-0.12, 0.12),
    });
  }
};

const STEPS: Record<Floor, (k: Kit) => void> = {
  stone(k) {
    weight(k, 0.3, 480, 0.06);
    heel(k, 0.13, 1500);
    k.tone(0, { f: k.between(95, 125), to: 60, g: 0.06, d: 0.07, pan: k.pan });
    grains(k, 1, 0.09, { f: [1800, 2800], q: 1.4, g: 0.04, d: 0.035 });
  },
  wet(k) {
    weight(k, 0.26, 420, 0.06);
    heel(k, 0.08, 1300);
    // a film of water pressed out, and let go again
    k.burst(0.008, { f: k.between(2300, 3300), to: 4200, q: 0.8, g: k.between(0.03, 0.05), a: 0.014, d: 0.075 });
    if (k.rand() < 0.7) {
      const f = k.between(650, 1000);
      k.tone(k.between(0.07, 0.11), { f, to: f * 1.7, g: 0.012, a: 0.004, d: 0.03, pan: k.pan });
    }
  },
  snow(k) {
    // it packs, squeaking, and gives a little more as the weight comes on
    weight(k, 0.22, 300, 0.09);
    grains(k, 6, 0.13, { f: [900, 1900], q: 1.5, g: 0.13, d: 0.04 });
    const f = k.between(1000, 1500);
    k.burst(0.05, { noise: "pink", f, to: f * 1.5, q: 3, g: 0.1, a: 0.05, d: 0.09, pan: k.pan });
  },
  grass(k) {
    weight(k, 0.3, 260, 0.08);
    k.burst(0, { noise: "pink", f: k.between(1500, 2400), q: 0.7, g: 0.08, a: 0.03, d: 0.08, pan: k.pan });
  },
  gravel(k) {
    weight(k, 0.2, 380, 0.07);
    grains(k, 8, 0.15, { f: [1700, 4200], q: 3, g: 0.13, d: 0.02 });
  },
  parquet(k) {
    // boards over a hollow
    const f = k.between(130, 165);
    k.tone(0, { f, to: f * 0.68, g: 0.12, a: 0.003, d: 0.09, pan: k.pan }, true);
    k.tone(0, { f: f * 2.4, g: 0.028, d: 0.05, pan: k.pan }, true);
    weight(k, 0.28, 620, 0.05, true);
    heel(k, 0.07, 1200);
    if (k.rand() < 0.06) {
      const creak = k.between(320, 480);
      k.burst(0.06, { f: creak, to: creak * 1.4, q: 18, g: 0.12, a: 0.05, d: 0.14, pan: k.pan }, true);
    }
  },
  tile(k) {
    weight(k, 0.24, 520, 0.045, true);
    heel(k, 0.17, 2300, true);
    k.tone(0, { f: k.between(125, 155), to: 85, g: 0.05, d: 0.05, pan: k.pan });
    grains(k, 1, 0.09, { f: [2200, 3200], q: 1.4, g: 0.04, d: 0.03 });
  },
  carpet(k) {
    weight(k, 0.42, 240, 0.08);
    k.burst(0.02, { noise: "pink", f: k.between(900, 1300), q: 0.8, g: 0.022, a: 0.025, d: 0.05, pan: k.pan });
  },
  tatami(k) {
    // in his socks, on straw
    weight(k, 0.3, 300, 0.07);
    k.burst(0.01, { noise: "pink", f: k.between(1700, 2300), q: 1, g: 0.035, a: 0.02, d: 0.055, pan: k.pan });
  },
};

/** Evens the floors out to the ear: hard ones a little forward, soft ones a little back. */
const FLOOR_LEVEL: Record<Floor, number> = {
  stone: 1,
  wet: 1.5,
  snow: 1.4,
  grass: 1,
  gravel: 1.8,
  parquet: 0.62,
  tile: 1.25,
  carpet: 0.7,
  tatami: 0.9,
};

const EFFECTS: Record<SfxId, (k: Kit) => void> = {
  tick(k) {
    // heard thousands of times: a dull, felted key, never the same twice
    const f = k.between(1300, 2100);
    k.burst(0, { noise: "pink", f, q: 1.6, g: k.between(0.1, 0.16), a: 0.003, d: 0.018 });
    k.tone(0, { f: k.between(160, 220), g: k.between(0.018, 0.028), a: 0.003, d: 0.028 });
  },
  stamp(k) {
    k.tone(0, { f: 135, to: 48, glide: 0.14, g: 0.55, a: 0.003, d: 0.24 }, true);
    k.burst(0, { noise: "brown", filter: "lowpass", f: 1100, g: 0.6, d: 0.09 }, true);
    k.burst(0.004, { f: 2100, q: 1, g: 0.14, d: 0.03 });
    // the rubber lifting off the paper
    k.burst(0.29, { f: 3200, to: 1700, q: 1.5, g: 0.075, a: 0.015, d: 0.07 });
  },
  paper(k) {
    for (let i = 0; i < 6; i++) {
      k.burst(i * k.between(0.03, 0.06), {
        f: k.between(1600, 4500),
        q: 0.9,
        g: k.between(0.07, 0.15),
        a: 0.012,
        d: 0.07,
      });
    }
  },
  door(k) {
    clack(k, 0, 1500, 0.35, true);
    k.burst(0.08, { f: 420, to: 760, q: 24, g: 0.55, a: 0.12, d: 0.4 }, true);
    k.tone(0.62, { f: 95, to: 55, g: 0.3, d: 0.2 }, true);
    k.burst(0.62, { noise: "brown", filter: "lowpass", f: 600, g: 0.4, d: 0.09 }, true);
    clack(k, 0.7, 2100, 0.2, true);
  },
  click(k) {
    k.tone(0, { f: 1500, to: 1100, g: 0.075, d: 0.035 });
    k.burst(0, { f: 3000, q: 2, g: 0.08, d: 0.012 });
  },
  lock(k) {
    clack(k, 0, 2600, 0.24, true);
    clack(k, 0.13, 2100, 0.2, true);
    clack(k, 0.3, 1400, 0.36, true);
    k.tone(0.3, { f: 190, to: 110, g: 0.22, d: 0.12 }, true);
    k.tone(0.31, { f: 1870, g: 0.025, d: 0.3 }, true);
  },
  success(k) {
    k.piano(0, 62, 0.11);
    k.piano(0.16, 69, 0.1);
    k.piano(0.36, 76, 0.11);
  },
  fail(k) {
    k.piano(0, 44, 0.16);
    k.piano(0.02, 45, 0.09);
    k.piano(0.3, 38, 0.17);
  },
  page(k) {
    k.burst(0, { f: 1300, to: 5200, q: 1.1, g: 0.15, a: 0.14, d: 0.16 });
    k.burst(0.26, { noise: "pink", filter: "lowpass", f: 1600, g: 0.2, d: 0.07 });
    k.burst(0.29, { f: 4200, q: 1.4, g: 0.07, d: 0.05 });
  },
  camera(k) {
    clack(k, 0, 3400, 0.3);
    k.burst(0.02, { f: 900, q: 2, g: 0.11, a: 0.005, d: 0.05 });
    clack(k, 0.085, 2500, 0.24);
    // winding on
    for (let i = 0; i < 9; i++) k.burst(0.22 + i * 0.028, { f: 2000 + i * 90, q: 6, g: 0.07, d: 0.016 });
  },
  stopwatch(k) {
    clack(k, 0, 2900, 0.25);
    k.tone(0, { f: 1760, g: 0.025, d: 0.22 });
    for (let i = 1; i <= 8; i++) clack(k, i * 0.2, i % 2 ? 2700 : 2200, 0.09);
  },
  // the two verdicts: a minor chord that sags a half step, and a major one that opens upward
  guilty(k) {
    wood(k, 0, 190, 0.5);
    for (const [i, midi] of [38, 45, 50, 53].entries()) k.piano(0.4 + i * 0.025, midi, 0.13);
    k.piano(1.7, 37, 0.15);
  },
  acquittal(k) {
    for (const [i, midi] of [50, 57, 62, 66, 69].entries()) k.piano(0.2 + i * 0.24, midi, 0.1);
    k.piano(1.7, 74, 0.09);
  },
  gavel(k) {
    wood(k, 0, 210, 0.5);
    wood(k, 0.32, 205, 0.6);
  },
  knock(k) {
    for (const [at, g] of [
      [0, 0.34],
      [0.23, 0.27],
      [0.45, 0.38],
    ]) {
      wood(k, at, k.between(135, 150), g);
    }
  },
  phone(k) {
    for (const ring of [0, 1.5]) {
      for (let i = 0; i < 18; i++) {
        const f = i % 2 ? 1180 : 1420;
        k.tone(ring + i * 0.048, { f, g: 0.045, a: 0.001, d: 0.13 }, true);
        k.tone(ring + i * 0.048, { f: f * 2.74, g: 0.012, a: 0.001, d: 0.06 }, true);
      }
    }
  },
  fax(k) {
    k.tone(0, { f: 1100, g: 0.055, a: 0.01, h: 0.3, d: 0.05 });
    k.tone(0.55, { f: 2100, g: 0.04, a: 0.01, h: 0.32, d: 0.05 });
    // the handshake: two data tones hopping, then carrier noise
    for (let i = 0; i < 26; i++) {
      const at = 1.05 + i * 0.032;
      k.tone(at, { f: k.rand() < 0.5 ? 1650 : 1850, type: "triangle", a: 0.004, g: 0.026, h: 0.022, d: 0.02 });
      k.tone(at, { f: k.between(900, 1300), g: 0.02, h: 0.022, d: 0.02 });
    }
    k.burst(1.9, { noise: "pink", f: 1500, q: 0.9, g: 0.13, a: 0.04, h: 0.55, d: 0.25 });
    k.tone(1.9, { f: 2000, to: 1100, type: "triangle", g: 0.012, a: 0.04, h: 0.5, d: 0.3 });
  },
  wings(k) {
    const birds = Math.max(5, Math.min(9, Math.round((k.birds ?? 12) * 0.6)));
    flush(k.rand, (at, o) => k.burst(0.02 + at, o), { g: k.between(0.42, 0.55), birds, pan: k.pan ?? 0 });
  },
  footstep(k) {
    const floor = k.floor ?? "stone";
    const by = FLOOR_LEVEL[floor];
    STEPS[floor]({
      ...k,
      tone: (at, o, room) => k.tone(at, { ...o, g: o.g * by }, room),
      burst: (at, o, room) => k.burst(at, { ...o, g: o.g * by }, room),
    });
  },
};

/** Balances the effects against each other and against the ambiences. */
const LEVEL: Record<SfxId, number> = {
  tick: 2.6,
  stamp: 0.8,
  guilty: 1,
  acquittal: 1,
  paper: 3.4,
  door: 0.75,
  click: 2.2,
  lock: 0.95,
  success: 0.48,
  fail: 0.4,
  page: 2,
  camera: 3.4,
  stopwatch: 2.6,
  gavel: 0.75,
  knock: 0.8,
  phone: 1.9,
  fax: 1.1,
  footstep: 1.2,
  wings: 1.6,
};

/** Shortest time between two of the same effect; anything closer is dropped. */
export const SFX_GAP: Partial<Record<SfxId, number>> = { wings: 1.5, tick: 0.09, footstep: 0.18, fax: 2, phone: 2 };

export function playSfx(
  ctx: BaseAudioContext,
  id: SfxId,
  dry: AudioNode,
  wet: AudioNode,
  t: number,
  rand: Rand,
  manner: Manner = {},
) {
  const out = (room?: boolean) => (room ? [dry, wet] : dry);
  const level = LEVEL[id];
  EFFECTS[id]({
    ...manner,
    t,
    rand,
    tone: (at, o, room) => tone(ctx, out(room), { ...o, t: t + at, g: o.g * level }),
    burst: (at, o, room) => burst(ctx, out(room), { ...o, t: t + at, g: o.g * level }, rand),
    piano: (at, midi, vel) => piano(ctx, [dry, wet], t + at, midi, vel * level, rand),
    between: (a, b) => between(rand, a, b),
  });
}
