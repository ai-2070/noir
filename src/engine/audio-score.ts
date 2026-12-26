/**
 * The score, as data: which theme each place plays, the themes themselves and a
 * composer that keeps varying them. No WebAudio here, so it can be tested.
 *
 * A theme is heard as a "tune" of a few phrases (opening, theme, variations, a
 * solo, a close) followed by a long silence. Each tune picks its own tempo, key,
 * motif and band, and no phrase is ever played twice.
 * OWNER: the audio lane.
 */
import { between, pick, type Rand } from "./audio-core";
import type { PlaceId } from "./audio-room";

export type ThemeId = "title" | "pecs" | "istanbul" | "cairo" | "buenos" | "tokyo" | "room" | "verdict" | "prison";
export type Voice = "piano" | "bass" | "swish" | "tap" | "reed" | "oud" | "koto" | "ney" | "vibes" | "pad";

export interface Note {
  /** Seconds after the start of the phrase. */
  at: number;
  voice: Voice;
  midi: number;
  /** 0..1 */
  vel: number;
  /** Seconds, for the voices that sustain. */
  dur: number;
  pan: number;
}

export type PhraseKind = "intro" | "theme" | "vary" | "solo" | "answer" | "coda";

export interface Phrase {
  kind: PhraseKind;
  /** Counts tunes from 0; phrases of one tune follow without a long silence. */
  tune: number;
  notes: Note[];
  /** Seconds from the start of this phrase to the start of the next. */
  span: number;
}

/** What each place plays, and how far forward. */
export const SCORE: Record<PlaceId | "silence", { theme: ThemeId; level: number } | null> = {
  title: { theme: "title", level: 0.9 },
  rain: { theme: "pecs", level: 0.85 },
  square: { theme: "pecs", level: 0.85 },
  office: { theme: "pecs", level: 0.85 },
  station: { theme: "pecs", level: 0.65 },
  beerhall: null, // the room is loud enough
  night: { theme: "room", level: 1.2 },
  court: { theme: "verdict", level: 1.15 },
  prison: { theme: "prison", level: 1 },
  bazaar: { theme: "istanbul", level: 1.15 },
  cairo: { theme: "cairo", level: 1.05 },
  buenos: { theme: "buenos", level: 1.05 },
  tokyo: { theme: "tokyo", level: 1.45 },
  istanbul_street: { theme: "istanbul", level: 0.85 },
  cairo_street: { theme: "cairo", level: 0.85 },
  buenos_street: { theme: "buenos", level: 0.85 },
  tokyo_street: { theme: "tokyo", level: 1.1 },
  pecs_centre: { theme: "pecs", level: 0.85 },
  uranvaros: { theme: "pecs", level: 0.65 },
  pecs_advent: { theme: "pecs", level: 0.7 },
  // the other rooms and hours of a set play on as that set does
  teahouse: { theme: "tokyo", level: 1.45 },
  square_night: { theme: "room", level: 1.2 },
  kitchen: { theme: "pecs", level: 0.85 },
  foyer: { theme: "verdict", level: 1.15 },
  party: { theme: "pecs", level: 0.65 },
  silence: null,
};

// ---------------------------------------------------------------------------
// Harmony. Every pitch is in semitones above the theme's tonic.
// ---------------------------------------------------------------------------

export interface Chord {
  bass: number;
  tones: number[];
}

const SHAPES = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  add9: [0, 3, 7, 14],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 10, 14],
  m6: [0, 3, 7, 9],
  maj7: [0, 4, 7, 11],
  dom7: [0, 4, 7, 10],
  flat9: [0, 4, 10, 13],
  half: [0, 3, 6, 10],
  sus: [0, 5, 7],
  open: [0, 7, 12],
} as const;

const c = (root: number, shape: keyof typeof SHAPES, bass = root): Chord => ({
  bass,
  tones: SHAPES[shape].map((i) => root + i),
});

/** [pitch, beats]; a null pitch is a rest. */
type Line = readonly (readonly [number | null, number])[];

/** A melody and the harmony under it, one chord to a bar of four beats. */
export interface Motif {
  line: Line;
  chords: Chord[];
}

type Comp = "ballad" | "tango" | "drone" | "still" | "pulse" | "lament" | "bare";

export interface Theme {
  /** MIDI note of the tonic in the lead's register. */
  tonic: number;
  scale: number[];
  motifs: Motif[];
  lead: Voice;
  /** Takes over for some variations and solos. */
  second: Voice;
  comp: Comp;
  /** Seconds per beat. */
  beat: [number, number];
  /** Chance that a tune has brushes. */
  brushes: number;
  /** Seconds before the first note, and of silence between tunes. */
  first: [number, number];
  rest: [number, number];
  /** Keys a tune may be moved to. */
  shifts: number[];
}

const PECS: Motif[] = [
  {
    // the theme of the game: a sigh from the fifth, then the way home
    line: [
      [7, 1.5],
      [8, 0.5],
      [7, 1],
      [3, 1],
      [2, 3],
      [null, 1],
      [5, 1.5],
      [3, 0.5],
      [2, 1],
      [-1, 1],
      [0, 3],
      [null, 1],
    ],
    chords: [c(0, "m9"), c(5, "m7"), c(7, "flat9", 7), c(0, "m6")],
  },
  {
    line: [
      [null, 1],
      [0, 1],
      [3, 1],
      [7, 1],
      [14, 2.5],
      [12, 0.5],
      [10, 1],
      [8, 1.5],
      [7, 2.5],
      [5, 1],
      [7, 1],
      [2, 2],
    ],
    chords: [c(0, "m9"), c(8, "maj7"), c(5, "m7"), c(7, "dom7")],
  },
];

export const THEMES: Record<ThemeId, Theme> = {
  /** A lone piano in a dark shop. */
  title: {
    tonic: 62,
    scale: [0, 2, 3, 5, 7, 8, 10, 11],
    motifs: PECS,
    lead: "piano",
    second: "piano",
    comp: "ballad",
    beat: [0.82, 0.95],
    brushes: 0,
    first: [1.2, 2],
    rest: [12, 22],
    shifts: [0],
  },
  /** Pécs: slow ballad, brushes some of the time. */
  pecs: {
    tonic: 62,
    scale: [0, 2, 3, 5, 7, 8, 10, 11],
    motifs: PECS,
    lead: "piano",
    second: "vibes",
    comp: "ballad",
    beat: [0.7, 0.9],
    brushes: 0.45,
    first: [4, 9],
    rest: [28, 65],
    shifts: [0, 0, 0, -2, 3, 5, -5],
  },
  /** Istanbul: hijaz on the oud over a held note. */
  istanbul: {
    tonic: 62,
    scale: [0, 1, 4, 5, 7, 8, 10],
    motifs: [
      {
        line: [
          [0, 1],
          [1, 0.5],
          [4, 0.5],
          [5, 1],
          [4, 1],
          [1, 1],
          [0, 2],
          [null, 1],
          [7, 1.5],
          [8, 0.5],
          [7, 0.5],
          [5, 0.5],
          [4, 1],
          [5, 0.5],
          [4, 0.5],
          [1, 1],
          [0, 2],
        ],
        chords: [c(0, "major"), c(1, "major", 0), c(0, "major"), c(10, "minor", 0)],
      },
      {
        line: [
          [7, 0.5],
          [8, 0.5],
          [10, 1],
          [8, 0.5],
          [7, 0.5],
          [8, 1],
          [7, 3],
          [null, 1],
          [5, 0.5],
          [7, 0.5],
          [5, 0.5],
          [4, 0.5],
          [1, 1],
          [4, 1],
          [0, 3],
          [null, 1],
        ],
        chords: [c(0, "major"), c(0, "major"), c(5, "minor"), c(0, "major")],
      },
    ],
    lead: "oud",
    second: "piano",
    comp: "drone",
    beat: [0.58, 0.72],
    brushes: 0.55,
    first: [3, 8],
    rest: [25, 55],
    shifts: [0, 0, -2, 2, -5],
  },
  /** Cairo: a reed flute, a long note from the street below. */
  cairo: {
    tonic: 64,
    scale: [0, 1, 4, 5, 7, 8, 11],
    motifs: [
      {
        line: [
          [7, 2],
          [8, 0.5],
          [7, 0.5],
          [5, 0.5],
          [4, 2.5],
          [null, 2],
          [4, 0.5],
          [5, 0.5],
          [4, 0.5],
          [1, 1.5],
          [0, 3],
          [null, 2],
        ],
        chords: [c(0, "major"), c(5, "minor", 0), c(1, "major", 0), c(0, "major")],
      },
      {
        line: [
          [-1, 0.5],
          [0, 1.5],
          [4, 1],
          [5, 1],
          [7, 3],
          [null, 1],
          [8, 1],
          [11, 1],
          [12, 2],
          [8, 1],
          [7, 3],
        ],
        chords: [c(0, "major"), c(0, "major"), c(8, "maj7", 0), c(0, "major")],
      },
    ],
    lead: "ney",
    second: "oud",
    comp: "drone",
    beat: [0.72, 0.9],
    brushes: 0.3,
    first: [5, 11],
    rest: [28, 62],
    shifts: [0, 0, -2, -5, 3],
  },
  /** Buenos Aires: a tango slowed to a walk, on the bandoneón. */
  buenos: {
    tonic: 67,
    scale: [0, 2, 3, 5, 7, 8, 11],
    motifs: [
      {
        line: [
          [7, 0.75],
          [7, 0.25],
          [8, 0.5],
          [7, 0.5],
          [3, 1],
          [0, 1],
          [2, 0.75],
          [3, 0.25],
          [5, 0.5],
          [3, 0.5],
          [2, 2],
          [5, 0.75],
          [5, 0.25],
          [7, 0.5],
          [5, 0.5],
          [2, 1],
          [-1, 1],
          [0, 3],
          [null, 1],
        ],
        chords: [c(0, "minor"), c(7, "dom7"), c(7, "flat9"), c(0, "m6")],
      },
      {
        line: [
          [null, 0.5],
          [0, 0.5],
          [3, 0.5],
          [7, 0.5],
          [12, 2],
          [11, 0.5],
          [12, 0.5],
          [8, 3],
          [7, 0.75],
          [5, 0.25],
          [3, 1],
          [2, 2],
          [-1, 1],
          [0, 3],
        ],
        chords: [c(0, "minor"), c(5, "minor"), c(2, "half"), c(0, "minor")],
      },
    ],
    lead: "reed",
    second: "piano",
    comp: "tango",
    beat: [0.56, 0.68],
    brushes: 0.25,
    first: [4, 9],
    rest: [28, 60],
    shifts: [0, 0, -5, -2, 2],
  },
  /** Tokyo: plucked strings and bells in the in scale, brushes like rain. */
  tokyo: {
    tonic: 62,
    scale: [0, 1, 5, 7, 8],
    motifs: [
      {
        line: [
          [7, 1],
          [8, 1],
          [12, 2],
          [8, 0.5],
          [7, 0.5],
          [5, 2],
          [null, 1],
          [1, 1],
          [5, 1],
          [7, 1.5],
          [5, 0.5],
          [1, 1],
          [0, 2],
          [null, 1],
        ],
        chords: [c(0, "sus"), c(1, "maj7"), c(5, "minor"), c(0, "sus")],
      },
      {
        line: [
          [12, 1.5],
          [13, 0.5],
          [12, 1],
          [8, 1],
          [7, 3],
          [null, 1],
          [8, 1],
          [5, 1],
          [1, 2],
          [5, 1],
          [0, 3],
        ],
        chords: [c(0, "sus"), c(0, "sus"), c(1, "maj7"), c(0, "sus")],
      },
    ],
    lead: "koto",
    second: "vibes",
    comp: "still",
    beat: [0.68, 0.86],
    brushes: 0.6,
    first: [4, 10],
    rest: [28, 62],
    shifts: [0, 0, -2, 2, -5],
  },
  /** The reconstruction: the Pécs theme stretched out over a slow pulse. */
  room: {
    tonic: 60,
    scale: [0, 2, 3, 5, 7, 8, 11],
    motifs: [
      {
        line: [
          [7, 4],
          [8, 2],
          [7, 2],
          [3, 4],
          [2, 3],
          [null, 1],
        ],
        chords: [c(0, "add9"), c(8, "maj7", 0), c(5, "m7", 0), c(7, "sus", 0)],
      },
      {
        line: [
          [12, 3],
          [14, 1],
          [15, 4],
          [null, 2],
          [11, 2],
          [12, 3],
          [null, 1],
        ],
        chords: [c(0, "add9"), c(8, "maj7", 0), c(7, "flat9", 0), c(0, "m6")],
      },
      {
        line: [
          [0, 2],
          [3, 2],
          [7, 4],
          [null, 1],
          [8, 1],
          [5, 2],
          [2, 4],
        ],
        chords: [c(0, "add9"), c(0, "minor"), c(5, "m6", 0), c(7, "sus", 0)],
      },
    ],
    lead: "vibes",
    second: "piano",
    comp: "pulse",
    beat: [0.85, 1],
    brushes: 0.2,
    first: [5, 9],
    rest: [14, 32],
    shifts: [0, 0, 0, 2, -2, 3],
  },
  /** The verdict: a bass that steps down under held strings. */
  verdict: {
    tonic: 62,
    scale: [0, 2, 3, 5, 7, 8, 10],
    motifs: [
      {
        line: [
          [null, 2],
          [12, 6],
          [null, 1],
          [10, 3],
          [null, 1],
          [8, 3],
        ],
        chords: [c(0, "minor"), c(0, "minor", -1), c(0, "minor", -2), c(5, "major", -3)],
      },
      {
        line: [
          [7, 3],
          [8, 1],
          [7, 4],
          [3, 3],
          [null, 1],
          [2, 4],
        ],
        chords: [c(8, "maj7", -4), c(5, "m7", -4), c(7, "sus", -5), c(7, "dom7", -5)],
      },
    ],
    lead: "piano",
    second: "piano",
    comp: "lament",
    beat: [1, 1.2],
    brushes: 0,
    first: [8, 16],
    rest: [25, 55],
    shifts: [0, 0, -2, 3],
  },
  /** Concrete: the bass alone. */
  prison: {
    tonic: 58,
    scale: [0, 1, 2, 3, 5, 7, 8, 10],
    motifs: [
      {
        line: [
          [0, 3],
          [3, 3],
          [2, 2],
          [null, 4],
          [-2, 4],
        ],
        chords: [c(0, "open"), c(0, "open"), c(10, "open"), c(10, "open")],
      },
      {
        line: [
          [null, 2],
          [0, 2],
          [-5, 4],
          [1, 2],
          [0, 2],
          [null, 4],
        ],
        chords: [c(0, "open"), c(7, "open"), c(1, "open"), c(0, "open")],
      },
    ],
    lead: "bass",
    second: "bass",
    comp: "bare",
    beat: [0.9, 1.15],
    brushes: 0,
    first: [15, 30],
    rest: [45, 95],
    shifts: [0, 0, 2, 3],
  },
};

// ---------------------------------------------------------------------------
// Variation
// ---------------------------------------------------------------------------

/** A melody note measured in beats. */
export interface Beat {
  at: number;
  pitch: number;
  len: number;
}

const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** Position of a pitch on the scale, counting through the octaves. */
export function degree(scale: number[], pitch: number) {
  let best = 0;
  let miss = Infinity;
  for (let i = -scale.length * 3; i <= scale.length * 4; i++) {
    const d = Math.abs(pitchAt(scale, i) - pitch);
    if (d < miss) {
      miss = d;
      best = i;
    }
  }
  return best;
}

export const pitchAt = (scale: number[], index: number) =>
  scale[wrap(index, scale.length)] + 12 * Math.floor(index / scale.length);

/** The chord tone nearest to a pitch, in any octave. */
function chordTone(chord: Chord, pitch: number) {
  let best = pitch;
  let miss = Infinity;
  for (const tone of chord.tones) {
    const near = tone + 12 * Math.round((pitch - tone) / 12);
    if (Math.abs(near - pitch) < miss) {
      miss = Math.abs(near - pitch);
      best = near;
    }
  }
  return best;
}

const chordAt = (chords: Chord[], beat: number) => chords[Math.min(chords.length - 1, Math.floor(beat / 4))];

export function read(line: Line) {
  let at = 0;
  const notes: Beat[] = [];
  for (const [pitch, len] of line) {
    if (pitch !== null) notes.push({ at, pitch, len });
    at += len;
  }
  return notes;
}

type Change = (notes: Beat[], theme: Theme, chords: Chord[], rand: Rand) => Beat[];

/** A neighbouring note slipped in before a long one. */
const ornament: Change = (notes, { scale }, _, rand) =>
  notes.flatMap((n) => {
    if (n.len < 1 || rand() > 0.45) return [n];
    const grace = pitchAt(scale, degree(scale, n.pitch) + pick(rand, [-1, 1]));
    return [
      { at: n.at, pitch: grace, len: 0.25 },
      { at: n.at + 0.25, pitch: n.pitch, len: n.len - 0.25 },
    ];
  });

/** The same shape a step or two away, leaning on the chord on strong beats. */
const sequence: Change = (notes, { scale }, chords, rand) => {
  const by = pick(rand, [-2, -1, 1, 2]);
  return notes.map((n) => {
    const moved = pitchAt(scale, degree(scale, n.pitch) + by);
    return { ...n, pitch: n.at % 2 === 0 ? chordTone(chordAt(chords, n.at), moved) : moved };
  });
};

/** Laid back: some notes arrive late and give up the time. */
const late: Change = (notes, _, __, rand) =>
  notes.map((n) => {
    if (n.len < 1 || rand() > 0.5) return n;
    return { ...n, at: n.at + 0.5, len: n.len - 0.5 };
  });

/** Passing notes dropped, the one before held through. */
const thin: Change = (notes, _, __, rand) => {
  const out: Beat[] = [];
  for (const n of notes) {
    const last = out[out.length - 1];
    if (last && n.len <= 0.5 && rand() < 0.7) last.len = n.at + n.len - last.at;
    else out.push({ ...n });
  }
  return out;
};

const RHYTHMS: number[][] = [
  [1, 1, 2],
  [1.5, 0.5, 2],
  [0.5, 0.5, 1, 2],
  [2, 2],
  [3, 1],
  [-1, 1, 2],
  [1, 0.5, 0.5, 2],
  [-2, 1, 1],
  [4],
  [-1.5, 0.5, 2],
  [2, 1, 1],
  [0.75, 0.25, 1, -2],
];

/** A new line over the chords: steps and the odd leap, chord tones on the beat. */
function improvise(theme: Theme, chords: Chord[], from: number, rand: Rand) {
  const { scale } = theme;
  const notes: Beat[] = [];
  let index = degree(scale, pick(rand, [3, 7, 7, 12]));
  const low = degree(scale, -3);
  const high = degree(scale, 17);
  for (let bar = from; bar < chords.length; bar++) {
    const rising = bar < (from + chords.length) / 2 ? 0.65 : 0.3;
    let at = bar * 4;
    for (const len of pick(rand, RHYTHMS)) {
      if (len > 0) {
        index += (rand() < rising ? 1 : -1) * pick(rand, [1, 1, 1, 2, 2, 3]);
        if (index < low) index = low + 2;
        if (index > high) index = high - 2;
        const free = pitchAt(scale, index);
        const pitch = at % 2 === 0 || len >= 2 ? chordTone(chords[bar], free) : free;
        notes.push({ at, pitch, len });
      }
      at += Math.abs(len);
    }
  }
  // come to rest
  const last = notes[notes.length - 1];
  if (last) {
    const chord = chords[chords.length - 1];
    last.pitch = chordTone(chord, last.pitch);
    last.len = Math.max(last.len, 2);
  }
  return notes;
}

// ---------------------------------------------------------------------------
// The band
// ---------------------------------------------------------------------------

interface Tune {
  index: number;
  beat: number;
  shift: number;
  motif: Motif;
  brushes: boolean;
}

interface Sheet {
  notes: Note[];
  add: (beat: number, voice: Voice, midi: number, vel: number, len?: number, pan?: number) => void;
}

function sheet(beatSeconds: number, rand: Rand): Sheet {
  const notes: Note[] = [];
  return {
    notes,
    add(beat, voice, midi, vel, len = 1, pan = 0) {
      // no two players land on exactly the same instant
      const at = Math.max(0, beat * beatSeconds + between(rand, -0.012, 0.012));
      const v = Math.min(1, vel * between(rand, 0.85, 1.1));
      notes.push({ at, voice, midi, vel: v, dur: len * beatSeconds, pan });
    },
  };
}

/** Put a pitch (relative to the tonic) into the two octaves from `floor`. */
function register(midi: number, floor: number) {
  return floor + wrap(midi - floor, 12);
}

function rolled(s: Sheet, at: number, voice: Voice, tonic: number, chord: Chord, vel: number, rand: Rand) {
  let t = at;
  for (const tone of chord.tones.slice(1)) {
    s.add(t, voice, register(tonic + tone, 52), vel, 3, -0.15);
    t += between(rand, 0.05, 0.13);
  }
}

function accompany(s: Sheet, theme: Theme, tune: Tune, chords: Chord[], rand: Rand) {
  const tonic = theme.tonic + tune.shift;
  const low = (pitch: number) => register(tonic + pitch, 34);
  for (const [bar, chord] of chords.entries()) {
    const at = bar * 4;
    switch (theme.comp) {
      case "ballad":
        s.add(at, "bass", low(chord.bass), 0.8, 2);
        if (rand() < 0.5) s.add(at + 2, "bass", low(chord.bass + 7), 0.55, 2);
        if (rand() < 0.65) rolled(s, at + pick(rand, [0, 1, 1.5, 2]), "piano", tonic, chord, 0.34, rand);
        break;
      case "tango": {
        const beats = [0, 1.5, 2, 3];
        for (const [i, beat] of beats.entries()) {
          s.add(at + beat, "bass", low(chord.bass + (i === 2 ? 7 : 0)), i ? 0.5 : 0.75, 1);
        }
        if (rand() < 0.6) rolled(s, at + pick(rand, [1, 2.5]), "piano", tonic, chord, 0.3, rand);
        break;
      }
      case "drone":
        if (bar % 2 === 0) s.add(at, "bass", low(chord.bass), 0.75, 8);
        s.add(at, "oud", register(tonic + chord.bass, 45), 0.34, 2, -0.3);
        if (rand() < 0.55) s.add(at + 2.5, "oud", register(tonic + chord.bass + 7, 45), 0.26, 1.5, -0.3);
        if (rand() < 0.2) rolled(s, at + 2, "piano", tonic, chord, 0.24, rand);
        break;
      case "still":
        if (bar % 2 === 0 || rand() < 0.3) s.add(at, "bass", low(chord.bass), 0.65, 4);
        if (rand() < 0.5) rolled(s, at + pick(rand, [0.5, 2]), "vibes", tonic, chord, 0.22, rand);
        break;
      case "pulse":
        // two soft heartbeats to the bar, and the harmony barely there
        for (const beat of [0, 2]) {
          s.add(at + beat, "bass", low(chord.bass), 0.6, 1);
          s.add(at + beat + 0.42, "bass", low(chord.bass), 0.32, 1);
        }
        for (const tone of chord.tones.slice(1, 3)) s.add(at, "pad", register(tonic + tone, 50), 0.3, 4);
        break;
      case "lament":
        s.add(at, "bass", low(chord.bass), 0.6, 4);
        for (const tone of chord.tones.slice(0, 3)) s.add(at, "pad", register(tonic + tone, 50), 0.4, 4.2);
        break;
      case "bare":
        break;
    }
    if (tune.brushes) {
      for (const beat of [0, 2]) s.add(at + beat, "swish", 0, 0.6, 1.6, beat ? 0.3 : 0.15);
      for (const beat of [1, 3]) s.add(at + beat, "tap", 0, 0.5, 0.2, 0.22);
      if (rand() < 0.4) s.add(at + pick(rand, [1.66, 3.66]), "tap", 0, 0.25, 0.2, 0.22);
    }
  }
}

function melody(s: Sheet, notes: Beat[], voice: Voice, tonic: number, vel: number) {
  const pan = voice === "vibes" || voice === "koto" ? 0.25 : voice === "bass" ? 0 : 0.1;
  for (const n of notes) {
    // the note that falls on the bar speaks a little louder
    const accent = n.at % 4 === 0 ? 1 : n.len < 0.5 ? 0.6 : 0.85;
    const floor = voice === "bass" ? -12 : 0;
    s.add(n.at, voice, tonic + n.pitch + floor, vel * accent, n.len * 0.95, pan);
  }
}

// ---------------------------------------------------------------------------
// The composer
// ---------------------------------------------------------------------------

/** Longest stretch of the past that a new phrase is compared with. */
const MEMORY = 600;

export interface Composer {
  /** Seconds to wait before the first phrase. */
  first: number;
  next(): Phrase;
}

export function composer(id: ThemeId, rand: Rand): Composer {
  const theme = THEMES[id];
  const played = new Set<string>();
  const plan: PhraseKind[] = [];
  let tune: Tune | null = null;
  let count = 0;
  let motifAt = Math.floor(rand() * theme.motifs.length);
  let shift = 0;

  function begin() {
    if (count > 0) shift = pick(rand, theme.shifts);
    // the motifs take turns, with the odd repeat so the order is not a pattern
    motifAt += rand() < 0.8 ? 1 : 0;
    const next: Tune = {
      index: count,
      beat: between(rand, ...theme.beat),
      shift,
      motif: theme.motifs[motifAt % theme.motifs.length],
      brushes: rand() < theme.brushes,
    };
    count++;
    const middle: PhraseKind[] = ["vary", "solo", "answer"];
    for (let i = middle.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [middle[i], middle[j]] = [middle[j], middle[i]];
    }
    if (rand() < 0.6) plan.push("intro");
    plan.push("theme", ...middle.slice(0, 1 + Math.floor(rand() * 2)));
    if (rand() < 0.5) plan.push("coda");
    return next;
  }

  function write(kind: PhraseKind, t: Tune): { notes: Note[]; beats: number; key: string | null } {
    const s = sheet(t.beat, rand);
    const tonic = theme.tonic + t.shift;
    let chords = t.motif.chords;
    const base = read(t.motif.line);
    let line: Beat[] = [];
    let voice = theme.lead;
    const vel = between(rand, 0.75, 0.95);
    const changes: Change[] = [ornament, late, thin];
    // the game's opening states the theme exactly as written
    const plain = t.index === 0 && kind === "theme";

    if (kind === "intro") {
      chords = chords.slice(0, 2);
    } else if (kind === "theme") {
      line = plain ? base : pick(rand, changes)(base, theme, chords, rand);
    } else if (kind === "vary") {
      line = pick(rand, [ornament, sequence])(base, theme, chords, rand);
      line = pick(rand, [late, thin, ornament])(line, theme, chords, rand);
      // up in the octave, softer
      if (rand() < 0.25 && theme.lead !== "bass") line = line.map((n) => ({ ...n, pitch: n.pitch + 12 }));
    } else if (kind === "answer") {
      // half remembered: the first two bars moved, the rest made up
      voice = theme.second;
      const head = sequence(
        base.filter((n) => n.at < 8),
        theme,
        chords,
        rand,
      );
      line = [...head, ...improvise(theme, chords, 2, rand)];
    } else if (kind === "solo") {
      voice = rand() < 0.3 ? theme.second : theme.lead;
      line = improvise(theme, chords, 0, rand);
    } else {
      // the last two bars, slower, and a chord to close on
      chords = chords.slice(2);
      line = base.filter((n) => n.at >= 8).map((n) => ({ at: (n.at - 8) * 1.5, pitch: n.pitch, len: n.len * 1.5 }));
      line = pick(rand, changes)(line, theme, chords, rand);
    }

    if (kind === "coda") {
      const home = chords[chords.length - 1];
      s.add(0, "bass", register(tonic + chords[0].bass, 34), 0.7, 6);
      s.add(6, "bass", register(tonic + home.bass, 34), 0.6, 6);
      if (theme.comp !== "bare") rolled(s, 6, theme.comp === "lament" ? "piano" : "vibes", tonic, home, 0.34, rand);
    } else {
      // some solos are left almost alone
      const bare = kind === "solo" && rand() < 0.35;
      accompany(
        s,
        theme,
        bare ? { ...t, brushes: false } : t,
        bare ? chords.filter((_, i) => i % 2 === 0) : chords,
        rand,
      );
    }
    melody(s, line, voice, tonic, kind === "solo" || kind === "answer" ? vel * 0.85 : vel);

    const beats = kind === "coda" ? 12 : chords.length * 4;
    const key = line.length ? line.map((n) => `${tonic + n.pitch}@${n.at}+${n.len}`).join(" ") : null;
    return { notes: s.notes.sort((a, b) => a.at - b.at), beats, key };
  }

  return {
    first: between(rand, ...theme.first),
    next() {
      if (!plan.length) tune = begin();
      const t = tune!;
      const kind = plan.shift()!;
      let phrase = write(kind, t);
      // never the same line twice
      for (let i = 0; i < 12 && phrase.key && played.has(phrase.key); i++) phrase = write(kind, t);
      if (phrase.key) {
        played.add(phrase.key);
        if (played.size > MEMORY) played.delete(played.values().next().value!);
      }
      const seconds = phrase.beats * t.beat;
      const breath = between(rand, 0.3, 2) * t.beat;
      const span = seconds + (plan.length ? breath : between(rand, ...theme.rest));
      return { kind, tune: t.index, notes: phrase.notes, span };
    },
  };
}
