/**
 * One place per AmbienceId: a continuous bed (looped noise, hums, babble) plus
 * events scheduled a little ahead of the clock, so nothing audibly repeats.
 * No music here: that is audio-score.ts.
 *
 * Indoors it is quiet. A room has its own air, one or two things of its own that
 * sound now and then, and the city outside, muffled, on the side where the window is
 * (`outside`): the same cars and bells as in audio-outdoor.ts, through glass.
 * OWNER: the audio lane.
 */
import { between, burst, tone, type Rand } from "./audio-core";
import { air, call, drift, drops, horn, motor, OUTDOOR, passing, peal, sparrows } from "./audio-outdoor";
import {
  babble,
  ping,
  room,
  rustle,
  through,
  thud,
  type Place,
  type PlaceId,
  type Room,
  type World,
} from "./audio-room";

export interface Scene {
  /** Crossfade handle. Connected to the destination given to createScene. */
  out: GainNode;
  /** Queue every event that starts before `until` (context time). */
  schedule(until: number): void;
  /** The wind and the lights now: what follows them in real time does so from here. */
  blow(world: World, now: number): void;
  /** Stop all sources at `at` and disconnect once they have ended. */
  stop(at: number): void;
}

// ---------------------------------------------------------------------------
// Shared furniture
// ---------------------------------------------------------------------------

function rain(r: Room, level: number, brightness: number, drops: number) {
  const hiss = r.bed({ type: "lowpass", f: brightness, g: 0.085 * level, wide: 0.8 });
  r.lfo(0.071, 0.022 * level, hiss.gain.gain);
  r.lfo(0.043, brightness * 0.2, hiss.filter.frequency);
  r.bed({ kind: "pink", type: "bandpass", f: 900, q: 0.5, g: 0.09 * level, pan: -0.3 });
  r.bed({ kind: "brown", type: "lowpass", f: 260, g: 0.14 * level, wide: 0.9 });
  // individual drops on the sill and the cobbles
  r.every(0.05, (t) => {
    const f = r.between(900, 2600);
    tone(r.ctx, r.both, {
      t,
      f,
      to: f * r.between(1.15, 1.5),
      g: r.between(0.004, 0.016) * level,
      d: 0.045,
      pan: r.between(-0.8, 0.8),
    });
    return r.between(0.3, 1.7) / drops;
  });
}

/** A pendulum clock: alternating tick and tock. It is heard for hours: keep it low. */
function clock(r: Room, pitch: number, level: number, period = 1) {
  let tock = false;
  r.every(0.2, (t) => {
    tock = !tock;
    const f = tock ? pitch * 0.8 : pitch;
    const g = level * r.between(0.8, 1.1);
    burst(r.ctx, r.both, { t, f: f * r.between(0.99, 1.01), q: 7, g, a: 0.003, d: 0.035 }, r.rand);
    tone(r.ctx, r.dry, { t, f: f * 0.22, g: g * 0.16, a: 0.004, d: 0.06 });
    return period;
  });
}

function creak(r: Room, t: number, level: number) {
  const f = r.between(280, 620);
  burst(
    r.ctx,
    r.both,
    { t, f, to: f * r.between(1.2, 1.7), q: 22, g: level, a: 0.09, d: r.between(0.2, 0.55), pan: r.between(-0.6, 0.6) },
    r.rand,
  );
}

/** Cars beyond the window: `seldom` 1 is a side street by day. */
function traffic(r: Room, street: AudioNode, g: number, seldom: number) {
  r.sometimes(r.between(4, 18), (t) => {
    passing(r, t, g * r.between(0.6, 1), r.between(5, 9), street);
    return r.between(14, 45) * seldom;
  });
}

/** A steel bar struck once in another part of the house: water hammer, a radiator warming. */
function pipes(r: Room, level: number, pan: number) {
  r.sometimes(r.between(12, 30), (t) => {
    const f = r.between(380, 520);
    for (let i = 1 + Math.floor(r.rand() * 3); i > 0; i--) ping(r, t + i * r.between(0.3, 0.9), f, level, 0.4, pan);
    return r.between(35, 100);
  });
}

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

function station(r: Room, party: boolean) {
  // fluorescent tubes on 50 Hz mains
  r.hum("sawtooth", 100, 0.005, 500);
  const buzz = r.hum("triangle", 300, 0.0011);
  drift(r, buzz.gain.gain, 0.0011, 0.0006, 6);
  r.bed({ kind: "pink", type: "bandpass", f: 500, q: 0.6, g: 0.036, wide: 0.7 });
  const street = r.outside(700, 0.8, 0.5);
  traffic(r, street, 0.06, party ? 2 : 1);
  if (party) {
    babble(r, 6, 0.07, 1400, 1.6);
    r.sometimes(r.between(2, 6), (t) => {
      // thick office tumblers, and a bottle after them
      const f = r.between(1500, 2300);
      const pan = r.between(-0.6, 0.6);
      ping(r, t, f, 0.018, 0.16, pan);
      ping(r, t + 0.05, f * 1.09, 0.012, 0.13, pan);
      if (r.rand() < 0.3) thud(r, t + r.between(0.6, 1.4), 0.03, 150, pan);
      return r.between(6, 20);
    });
    return;
  }
  babble(r, 2, 0.04, 620, 0.5);
  r.sometimes(r.between(2, 6), (t) => {
    // someone two doors down typing a report
    let at = t;
    for (let i = 3 + Math.floor(r.rand() * 14); i > 0; i--) {
      burst(r.ctx, r.wet, { t: at, f: r.between(1500, 2200), q: 3, g: 0.075, d: 0.025, pan: -0.5 }, r.rand);
      at += r.between(0.09, 0.24);
    }
    return at - t + r.between(6, 24);
  });
  r.sometimes(r.between(25, 60), (t) => {
    for (let i = 0; i < 2; i++) {
      for (let k = 0; k < 16; k++) ping(r, t + i * 1.6 + k * 0.05, 850, 0.0035, 0.1, -0.7);
    }
    return r.between(110, 260);
  });
  peal(r, street, { first: r.between(40, 80), rest: [240, 420], strikes: [6, 10], bells: [330, 440], g: 0.007 });
}

/** A train over its joints, two axles at a time, some way off. No two at one speed. */
function train(r: Room, to: AudioNode, g: number) {
  r.sometimes(r.between(12, 30), (t) => {
    const seconds = r.between(8, 12);
    const gap = r.between(0.4, 0.62);
    const roll = { noise: "brown", filter: "lowpass", f: 420, g, a: seconds * 0.35, h: seconds * 0.2 } as const;
    burst(r.ctx, to, { ...roll, t, d: seconds * 0.45 }, r.rand);
    for (let i = 0; i < 8; i++) {
      const at = t + 1.5 + i * gap * (1.7 + r.between(-0.05, 0.05));
      const level = g * 0.6 * Math.sin((Math.PI * (i + 0.7)) / 8.4);
      for (const pair of [0, gap * 0.45]) {
        burst(r.ctx, to, { t: at + pair, noise: "brown", filter: "lowpass", f: 700, g: level, d: 0.07 }, r.rand);
      }
    }
    return r.between(55, 140);
  });
}

const PLACES = {
  title: {
    level: 1.3,
    space: [3.2, 0.9],
    build(r) {
      rain(r, 0.4, 3000, 2);
      r.bed({ kind: "brown", type: "lowpass", f: 120, g: 0.05, wide: 0.9 });
    },
  },

  /**
   * The bookshop on the morning after: the rain is over (the square is still wet,
   * says the text), the gutter drips, and one blackbird has begun on a roof.
   */
  rain: {
    level: 1.5,
    space: [1.7, 0.6],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 180, g: 0.075, wide: 0.9 });
      r.bed({ kind: "pink", type: "bandpass", f: 520, q: 0.6, g: 0.026, wide: 0.7 });
      const street = r.outside(1500, 0.8, -0.5);
      const square = through(r, street);
      const wet = r.bed({ type: "bandpass", f: 1500, q: 0.5, g: 0.012, pan: -0.5 });
      drift(r, wet.gain.gain, 0.012, 0.005, 9);
      // the downpipe beside the door, slower and slower
      drops(square, 0.05, 2.2, 650, 1300, 0);
      traffic(r, street, 0.07, 1.6);
      r.sometimes(r.between(6, 14), (t) => {
        // the blackbird: a few round, unhurried notes and a scratchy end, never the same
        let at = t;
        for (let i = 3 + Math.floor(r.rand() * 4); i > 0; i--) {
          const f = r.between(1500, 2300);
          const d = r.between(0.09, 0.22);
          tone(r.ctx, street, { t: at, f, to: f * r.between(0.82, 1.22), g: 0.015, a: 0.02, h: d * 0.5, d });
          at += d + r.between(0.05, 0.16);
        }
        for (let i = 0; i < 4; i++) {
          const f = r.between(3000, 4200);
          tone(r.ctx, street, { t: at + i * 0.045, f, to: f * 1.2, g: 0.008, a: 0.004, d: 0.03 });
        }
        return r.between(12, 40);
      });
      r.sometimes(r.between(20, 45), (t) => {
        creak(r, t, r.between(0.03, 0.06));
        return r.between(30, 90);
      });
      peal(r, street, { first: r.between(50, 90), rest: [240, 420], strikes: [5, 8], bells: [330], g: 0.012 });
    },
  },

  /** The bookshop sealed for eight years, at night: old wood, and the wind at the door. */
  night: {
    level: 1.3,
    space: [2.4, 0.7],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 160, g: 0.085, wide: 0.9 });
      r.bed({ kind: "pink", type: "bandpass", f: 700, q: 0.6, g: 0.018, wide: 0.6 });
      const street = r.outside(900, 0.9, -0.5);
      air(r, { f: 380, q: 1.4, g: 0.16, calm: 0.3, to: street });
      // it finds the gap under the courtyard door
      const gap = r.bed({ kind: "pink", type: "bandpass", f: 420, q: 7, g: 0.012, pan: 0.4 });
      r.gust((gust, t) => {
        gap.gain.gain.setTargetAtTime(0.012 + 0.055 * gust, t, 0.7);
        gap.filter.frequency.setTargetAtTime(390 + 170 * gust, t, 0.9);
      });
      r.sometimes(r.between(6, 14), (t) => {
        creak(r, t, r.between(0.04, 0.1));
        return r.between(16, 50);
      });
      // the clock of the town hall, over the roofs
      peal(r, street, { first: r.between(20, 40), rest: [90, 210], strikes: [1, 2], bells: [294], g: 0.035 });
      traffic(r, street, 0.04, 3.5);
    },
  },

  /** The police station by day: tubes, talk behind doors, and Saturday in the town outside. */
  station: { level: 2.4, space: [1.4, 0.6], build: (r) => station(r, false) },

  /** The same rooms on the evening of the verdict: glasses, and louder than they need to be. */
  party: { level: 1.5, space: [1.2, 0.6], build: (r) => station(r, true) },

  /** Istanbul: a covered market, coppersmiths at work. */
  bazaar: {
    level: 0.82,
    space: [2.6, 0.9],
    build(r) {
      r.bed({ kind: "pink", type: "bandpass", f: 550, q: 0.5, g: 0.068, wide: 0.8 });
      const vault = r.bed({ kind: "brown", type: "lowpass", f: 320, g: 0.076, wide: 0.9 });
      drift(r, vault.gain.gain, 0.076, 0.022, 9);
      // near, across the way, and all the streets behind those
      babble(r, 2, 0.06, 1700, 1);
      babble(r, 4, 0.075, 1000, 2);
      const outside = r.outside(420, 1, 0.6);
      r.sometimes(r.between(40, 90), (t) => {
        // a ferry's horn comes even as far as this
        for (const [f, g] of [
          [110, 0.1],
          [165, 0.05],
        ]) {
          tone(r.ctx, outside, { t, f, type: "sawtooth", lp: 300, g, a: 0.4, h: 1.8, d: 1.6 });
        }
        return r.between(150, 320);
      });
      for (const [f, pan] of [
        [1180, -0.6],
        [1720, 0.55],
      ]) {
        r.sometimes(r.between(0.5, 4), (t) => {
          // a run of small hammer taps, then the smith turns the piece over
          let at = t;
          const gap = r.between(0.24, 0.36);
          for (let i = 3 + Math.floor(r.rand() * 7); i > 0; i--) {
            ping(r, at, f * r.between(0.97, 1.03), r.between(0.012, 0.028), 0.32, pan);
            at += gap * r.between(0.92, 1.1);
          }
          return at - t + r.between(4, 16);
        });
      }
      r.sometimes(r.between(3, 8), (t) => {
        // tea glasses
        ping(r, t, r.between(2900, 3600), 0.01, 0.25, r.between(-0.5, 0.5));
        ping(r, t + 0.11, r.between(2900, 3600), 0.006, 0.2);
        return r.between(6, 18);
      });
    },
  },

  /** Cairo: a slow ceiling fan, dust in the light, and the city beyond the shutters. */
  cairo: {
    level: 0.95,
    space: [1.6, 0.5],
    build(r) {
      const fan = r.bed({ kind: "pink", type: "lowpass", f: 520, g: 0.1, wide: 0.5 });
      r.lfo(3.1, 0.013, fan.gain.gain); // blade passes
      r.lfo(3.1, 40, fan.filter.frequency);
      r.hum("sine", 58, 0.008);
      const street = r.outside(800, 0.8, -0.5);
      const traffic = r.bed({ kind: "brown", type: "bandpass", f: 260, q: 0.6, g: 0.1, pan: -0.4, wide: 0.5 });
      r.every(2, (t) => {
        // the street swells and falls as it pleases
        traffic.gain.gain.setTargetAtTime(r.between(0.05, 0.16), t, 2.5);
        return r.between(4, 13);
      });
      r.every(0.4, (t) => {
        // the loose pull chain, once a turn
        if (r.rand() < 0.7) {
          const f = r.between(2600, 3200);
          burst(r.ctx, r.both, { t, f, q: 6, g: r.between(0.006, 0.014), d: 0.02, pan: 0.25 }, r.rand);
        }
        return r.between(1.2, 1.42);
      });
      r.sometimes(r.between(3, 9), (t) => {
        // car horns, far down the street
        const f = r.between(340, 500);
        for (let i = 0, n = 1 + Math.floor(r.rand() * 2); i < n; i++) {
          horn(r, t + i * 0.24, f, r.between(0.08, 0.2), 0.014, r.between(-0.5, 0.5), street);
        }
        return r.between(9, 32);
      });
      // "from somewhere the call to prayer drifts in": once in a visit, hardly more than its outline
      call(r, r.far(700, 3, 0.6), { first: r.between(70, 130), rest: [600, 900], g: 0.03 });
    },
  },

  /** Buenos Aires: a collector's library, a clock, the avenue behind shutters. */
  buenos: {
    level: 1.45,
    space: [2, 0.7],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 140, g: 0.068, wide: 0.9 });
      r.bed({ kind: "pink", type: "bandpass", f: 460, q: 0.6, g: 0.036, wide: 0.7 });
      const street = r.outside(520, 0.9, -0.5);
      const avenue = r.bed({ kind: "brown", type: "bandpass", f: 330, q: 0.7, g: 0.04, pan: -0.6 });
      drift(r, avenue.gain.gain, 0.04, 0.02, 12);
      clock(r, 1500, 0.04);
      r.sometimes(r.between(15, 30), (t) => {
        creak(r, t, 0.05);
        return r.between(30, 100);
      });
      r.sometimes(r.between(12, 28), (t) => {
        rustle(r, t, 0.009); // a page turned at the far table
        return r.between(25, 80);
      });
      r.sometimes(r.between(20, 45), (t) => {
        // the number 60 pulls away from its stop, felt rather than heard
        motor(r, {
          t,
          rate: [
            [0, 22],
            [3, 44],
            [3.4, 31],
            [8, 54],
          ],
          level: [
            [0, 0],
            [1, 0.03],
            [3, 0.055],
            [8, 0],
          ],
          to: street,
        });
        return r.between(80, 190);
      });
      // Nuestra Señora del Pilar, through the shutters
      peal(r, street, { first: r.between(60, 110), rest: [280, 480], strikes: [6, 10], bells: [392], g: 0.011 });
    },
  },

  /** Marunouchi after hours: ventilation, a tube that will not stay lit, rain on the glass, a train line far below. */
  tokyo: {
    level: 1.25,
    space: [1.3, 0.55],
    build(r) {
      rain(r, 0.22, 3600, 3);
      r.bed({ kind: "pink", type: "bandpass", f: 340, q: 0.6, g: 0.05, wide: 0.8 }); // the vents
      const city = r.outside(480, 1, 0.4);
      const streets = r.bed({ kind: "pink", type: "lowpass", f: 400, g: 0.05, to: city });
      drift(r, streets.gain.gain, 0.05, 0.02, 14);
      const neon = r.hum("sawtooth", 100, 0.006, 900);
      r.sometimes(r.between(5, 12), (t) => {
        // the tube stutters
        for (let i = 0; i < 3; i++) {
          const at = t + i * r.between(0.05, 0.12);
          neon.gain.gain.setTargetAtTime(0.001, at, 0.004);
          neon.gain.gain.setTargetAtTime(0.006, at + 0.035, 0.006);
          burst(r.ctx, r.dry, { t: at, f: 2400, q: 2, g: 0.008, d: 0.02, pan: 0.5 }, r.rand);
        }
        return r.between(14, 50);
      });
      train(r, city, 0.08);
    },
  },

  /**
   * The tea room in its garden: the kettle, "like wind in the pines", drops from
   * the eaves on moss and pebbles, and of Shibuya beyond the lane only the rumble.
   */
  teahouse: {
    level: 1.15,
    space: [0.9, 0.35],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 130, g: 0.05, wide: 0.9 });
      const city = r.outside(260, 1, -0.6);
      const rumble = r.bed({ kind: "brown", type: "lowpass", f: 240, g: 0.09, to: city });
      drift(r, rumble.gain.gain, 0.09, 0.03, 17);
      const kettle = r.bed({ kind: "pink", type: "bandpass", f: 880, q: 1.6, g: 0.035, pan: 0.2 });
      const steam = r.bed({ type: "bandpass", f: 3300, q: 0.8, g: 0.003, pan: 0.2 });
      r.every(3, (t) => {
        // it sighs, rises, and now and then all but falls silent
        const share = r.rand() < 0.18 ? 0.25 : r.between(0.6, 1.1);
        kettle.gain.gain.setTargetAtTime(0.035 * share, t, 1.8);
        kettle.filter.frequency.setTargetAtTime(700 + 320 * share, t, 2.2);
        steam.gain.gain.setTargetAtTime(0.003 * share, t, 1.8);
        return r.between(4, 10);
      });
      // the last of the rain, off the edge of the roof
      drops(r, 0.009, 1.1, 700, 1500, 0.5);
      drops(r, 0.006, 0.6, 380, 620, -0.4);
      r.sometimes(r.between(20, 45), (t) => {
        rustle(r, t, 0.006); // a sleeve; somebody on the other side of the paper
        return r.between(35, 100);
      });
      train(r, city, 0.05);
    },
  },

  /** The courtroom, which waits: a high room, and people being quiet in it. */
  court: {
    level: 1.25,
    space: [3, 1],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 200, g: 0.08, wide: 0.9 });
      r.bed({ kind: "pink", type: "bandpass", f: 380, q: 0.8, g: 0.036, wide: 0.7 });
      babble(r, 1, 0.014, 700, 0.15);
      const street = r.outside(420, 0.8, 0.5);
      traffic(r, street, 0.06, 2.5);
      r.sometimes(r.between(4, 12), (t) => {
        const what = r.rand();
        const pan = r.between(-0.7, 0.7);
        if (what < 0.35) creak(r, t, 0.06);
        else if (what < 0.7) rustle(r, t, 0.015);
        else if (what < 0.82) {
          // a cough from the gallery
          for (const at of [t, t + 0.22]) {
            burst(
              r.ctx,
              r.wet,
              { t: at, noise: "pink", f: 700, to: 350, q: 2.5, g: 0.13, a: 0.012, d: 0.13, pan },
              r.rand,
            );
          }
        } else thud(r, t, 0.035, 110, pan);
        return r.between(12, 42);
      });
    },
  },

  /** The foyer of the courthouse: stone, somebody else's steps, a door, typing behind the doors. */
  foyer: {
    level: 1.3,
    space: [2.6, 1],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 210, g: 0.078, wide: 0.9 });
      r.bed({ kind: "pink", type: "bandpass", f: 430, q: 0.7, g: 0.036, wide: 0.8 });
      const behind = r.outside(650, 1, 0.5);
      babble(through(r, behind), 1, 0.05, 700, 0.5);
      r.sometimes(r.between(4, 9), (t) => {
        // "a dull sound from within: the clerk is typing"
        let at = t;
        for (let i = 6 + Math.floor(r.rand() * 16); i > 0; i--) {
          burst(r.ctx, behind, { t: at, noise: "pink", f: r.between(600, 900), q: 1.5, g: 0.16, d: 0.03 }, r.rand);
          at += r.between(0.08, 0.2);
        }
        return at - t + r.between(8, 30);
      });
      r.sometimes(r.between(10, 25), (t) => {
        // heels along another corridor
        const n = 6 + Math.floor(r.rand() * 6);
        const pan = r.between(-0.8, -0.2);
        const gap = r.between(0.48, 0.58);
        for (let i = 0; i < n; i++) {
          const g = 0.06 * Math.sin((Math.PI * (i + 0.6)) / (n + 0.2));
          burst(r.ctx, r.wet, { t: t + i * gap, noise: "pink", f: 1500, q: 1.4, g, d: 0.025, pan }, r.rand);
        }
        return r.between(28, 80);
      });
      r.sometimes(r.between(25, 55), (t) => {
        thud(r, t, 0.05, 85, -0.5); // the street door
        return r.between(50, 130);
      });
    },
  },

  /** The law office: a wall clock, the radiator, the street far below. */
  office: {
    level: 1.3,
    space: [1.3, 0.6],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 160, g: 0.075, wide: 0.9 });
      const street = r.outside(620, 0.9, -0.5);
      const town = r.bed({ kind: "pink", type: "lowpass", f: 700, g: 0.04, pan: -0.5, wide: 0.4 });
      drift(r, town.gain.gain, 0.04, 0.015, 13);
      traffic(r, street, 0.075, 1.3);
      peal(r, street, { first: r.between(45, 90), rest: [240, 440], strikes: [5, 9], bells: [330], g: 0.011 });
      r.bed({ kind: "pink", type: "bandpass", f: 2900, q: 2, g: 0.006, pan: 0.6 }); // radiator
      clock(r, 1200, 0.04, 1.02);
      r.sometimes(r.between(8, 20), (t) => {
        ping(r, t, r.between(620, 700), 0.007, 0.5, 0.6);
        return r.between(24, 75);
      });
    },
  },

  /** A kitchen in a block of flats at a quarter past two: the refrigerator, and nobody else awake. */
  kitchen: {
    level: 1.35,
    space: [0.7, 0.35],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 150, g: 0.05, wide: 0.9 });
      r.bed({ kind: "pink", type: "bandpass", f: 420, q: 0.6, g: 0.016, wide: 0.6 });
      const compressor = r.hum("triangle", 50, 0.02);
      const casing = r.hum("sawtooth", 100, 0.005, 420);
      let on = true;
      r.every(r.between(35, 60), (t) => {
        // it shudders and stops, and the room is suddenly larger; after a while it starts again
        on = !on;
        compressor.gain.gain.setTargetAtTime(on ? 0.02 : 0, t, on ? 0.25 : 0.12);
        casing.gain.gain.setTargetAtTime(on ? 0.005 : 0, t, on ? 0.25 : 0.12);
        thud(r, t, on ? 0.02 : 0.03, 120, -0.5);
        if (!on) ping(r, t + 0.12, 1900, 0.005, 0.2, -0.5);
        return on ? r.between(60, 120) : r.between(40, 90);
      });
      r.every(r.between(4, 9), (t) => {
        // the tap
        const f = r.between(900, 1250);
        tone(r.ctx, r.both, { t, f, to: f * 1.5, g: 0.012, a: 0.003, d: 0.05, pan: 0.35 });
        return r.between(7, 16);
      });
      pipes(r, 0.004, 0.7);
      const street = r.outside(420, 1, -0.4);
      traffic(r, street, 0.055, 3);
    },
  },

  /** Concrete, a vent, a drip, a steel door somewhere. */
  prison: {
    level: 1.1,
    space: [3.8, 1.3],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 120, g: 0.095, wide: 0.9 });
      r.bed({ kind: "pink", type: "bandpass", f: 560, q: 0.7, g: 0.03, wide: 0.7 });
      const vent = r.bed({ kind: "pink", type: "bandpass", f: 190, q: 7, g: 0.085, pan: -0.3 });
      drift(r, vent.gain.gain, 0.085, 0.03, 14);
      r.hum("sine", 49, 0.012);
      r.hum("sawtooth", 100, 0.0035, 500); // the tube over the counter
      pipes(r, 0.007, 0.6); // the radiator
      // over the wall: sparrows, and the town going about its business
      const yard = r.outside(1300, 0.6, 0.6);
      sparrows(through(r, yard), 0.02, 2.6);
      peal(r, yard, { first: r.between(50, 100), rest: [260, 460], strikes: [4, 8], bells: [294], g: 0.01 });
      r.every(r.between(1, 3), (t) => {
        const f = r.between(1050, 1400);
        tone(r.ctx, r.wet, { t, f, to: f * r.between(1.35, 1.6), g: r.between(0.014, 0.032), d: 0.05, pan: 0.3 });
        return r.rand() < 0.35 ? r.between(8, 20) : r.between(2.4, 5.6);
      });
      r.sometimes(r.between(7, 16), (t) => {
        // a gate, two corridors off
        thud(r, t, 0.09, 75, -0.6);
        ping(r, t + 0.01, 240, 0.028, 1.6, -0.6);
        return r.between(35, 100);
      });
      r.sometimes(r.between(18, 35), (t) => {
        for (let i = 0; i < 7; i++) thud(r, t + i * 0.62, 0.02 + 0.006 * (3 - Math.abs(i - 3)), 130, -0.7 + i * 0.2);
        return r.between(40, 110);
      });
    },
  },

  /** Uránváros beer hall: warm talk and glass. */
  beerhall: {
    level: 0.8,
    space: [1.3, 0.6],
    build(r) {
      r.bed({ kind: "brown", type: "lowpass", f: 300, g: 0.08, wide: 0.9 });
      r.bed({ kind: "pink", type: "bandpass", f: 700, q: 0.7, g: 0.034, wide: 0.7 });
      r.hum("sine", 100, 0.006); // the tap cooler
      // the next table, and the rest of the room
      babble(r, 2, 0.075, 2000, 1);
      babble(r, 5, 0.088, 1200, 2.4);
      const street = r.outside(480, 1, -0.5);
      traffic(r, street, 0.1, 1);
      r.sometimes(r.between(1, 4), (t) => {
        const f = r.between(1900, 2800);
        const pan = r.between(-0.7, 0.7);
        ping(r, t, f, 0.014, 0.22, pan);
        ping(r, t + 0.045, f * 1.12, 0.01, 0.18, pan);
        return r.between(5, 19);
      });
      r.sometimes(r.between(3, 9), (t) => {
        thud(r, t, 0.05, 140, r.between(-0.6, 0.6)); // a mug set down
        return r.between(8, 26);
      });
    },
  },
  ...OUTDOOR,
} satisfies Record<PlaceId, Place>;

export function createScene(
  ctx: BaseAudioContext,
  id: PlaceId | "silence",
  to: AudioNode,
  t0: number,
  rand: Rand,
): Scene {
  const out = ctx.createGain();
  out.connect(to);
  if (id === "silence") return { out, schedule() {}, blow() {}, stop: () => out.disconnect() };

  const place: Place = PLACES[id];
  const trim = ctx.createGain();
  trim.gain.value = place.level;
  trim.connect(out);
  const r = room(ctx, trim, t0, rand, ...place.space);
  place.build(r);

  return {
    out,
    blow: r.blow,
    schedule(until) {
      for (const e of r.emitters) {
        // after a stalled timer, carry on from now: no backlog, and not all at once
        if (e.next < ctx.currentTime) e.next = ctx.currentTime + between(rand, 0.05, 6);
        while (e.next < until) e.next += Math.max(0.01, e.fire(e.next));
      }
    },
    stop(at) {
      r.emitters.length = 0;
      r.gusts.length = 0;
      for (const source of r.sources) source.stop(at);
      r.sources[0].onended = () => {
        for (const n of r.nodes) n.disconnect();
        out.disconnect();
      };
    },
  };
}
