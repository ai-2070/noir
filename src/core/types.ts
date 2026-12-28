/**
 * THE CONTRACT. Every lane (sets, story content, UI, puzzles, models, audio)
 * compiles against this file. It has one owner (the lead); if you need it
 * changed, say so in your report instead of editing it.
 */
import type * as THREE from "three";
import type { AABB } from "../engine/kit";

// ---------------------------------------------------------------------------
// Ids
// ---------------------------------------------------------------------------

export const CHAPTER_IDS = [
  "ch01",
  "ch02",
  "ch03",
  "ch04",
  "ch05",
  "ch06",
  "ch07",
  "ch08",
  "ch09",
  "ch10",
  "ch11",
  "ch12",
] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

export const SET_IDS = [
  "shop",
  "square",
  "station",
  "bazaar",
  "hotel",
  "villa",
  "tokyo",
  "court",
  "office",
  "prison",
  "beerhall",
  // the cities out of doors
  "istanbul_street",
  "cairo_street",
  "buenos_street",
  "tokyo_street",
  "pecs_centre",
  "uranvaros",
] as const;
export type SetId = (typeof SET_IDS)[number];

/** Every person with a body. Display names live in content/cast.ts. */
export const CHARACTER_IDS = [
  "detective", // the lead, 2006: long tan coat, fedora
  "defender", // the same man in 2014: greyer, dark overcoat, no hat
  "chief", // the old boss, mentor
  "barath", // Weisz's business partner, 51
  "weisz", // the antiquarian, 64
  "marta", // fortyish, quiet, sad eyes
  "cleaner", // older woman who found the body
  "neighbor",
  "policeman",
  "sergeant",
  "coroner",
  "osman", // old Istanbul bookseller
  "binder", // bookbinder
  "officer", // Turkish border police
  "receptionist", // Hotel Windsor
  "oldclerk",
  "aldana", // Buenos Aires collector
  "bartender",
  "teaboy",
  "lawyer",
  "ito", // Tokyo buyer
  "liaison", // Interpol liaison
  "sato", // the Tokyo police contact
  // people in the street, so no passer-by wears a face from the case
  "cabbie",
  "florist",
  "oldman",
  "townman",
  "townwoman",
  "youth",
  "prosecutor",
  "judge",
  "juror",
  "guard",
  "caretaker", // közös képviselő, keeps the courtyard gate
  "pensioner", // runs the pension on the courtyard
  "barkeep", // Uránváros beer hall
  "keller", // tall European, the agent
] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export type AnomalyId = "a1" | "a2" | "a3" | "a4";
export type StampId = "ISZTAMBUL" | "KAIRÓ" | "B. AIRES" | "TOKIÓ";

export type AmbienceId =
  | "title"
  | "rain"
  | "night"
  | "station"
  | "bazaar"
  | "cairo"
  | "buenos"
  | "tokyo"
  | "court"
  | "office"
  | "prison"
  | "beerhall"
  | "square"
  | "istanbul_street"
  | "cairo_street"
  | "buenos_street"
  | "tokyo_street"
  | "pecs_centre"
  | "uranvaros"
  | "pecs_advent"
  | "silence";

export type SfxId =
  | "tick"
  | "stamp"
  | "guilty"
  | "acquittal"
  | "paper"
  | "door"
  | "click"
  | "lock"
  | "success"
  | "fail"
  | "page"
  | "camera"
  | "stopwatch"
  | "gavel"
  | "knock"
  | "phone"
  | "fax"
  | "footstep"
  /** Pigeons going up. */
  | "wings";

/** What a footstep lands on; the sound of it is in engine/audio-sfx.ts. */
export type Floor = "stone" | "wet" | "snow" | "grass" | "gravel" | "parquet" | "tile" | "carpet" | "tatami";

/** "climb" is standing on a ladder rung: the spot's height is the height of the feet. */
export type Pose = "stand" | "sit" | "lean" | "lie" | "desk" | "climb";

// ---------------------------------------------------------------------------
// Story scripting. Steps are pure data: they are queued, saved and restored.
// ---------------------------------------------------------------------------

export type Cond =
  | { flag: string }
  | { ev: string }
  | { an: AnomalyId }
  | { solved: string }
  | { all: Cond[] }
  | { any: Cond[] }
  | { not: Cond };

export interface Choice {
  label: string;
  /** Hidden unless true. */
  if?: Cond;
  /** Remove after it has been picked once. */
  once?: boolean;
  steps: Step[];
}

export type Step =
  /** A bare string is a narration line in the bottom bar. */
  | string
  /** A spoken line. `who` picks the name plate and portrait. */
  /** `name` overrides the cast name, for a passer-by who borrows a cast member's body. */
  | { say: string; who?: CharacterId; name?: string }
  | { choice: Choice[]; prompt?: string }
  | { flag: string }
  | { ev: string }
  | { an: AnomalyId }
  | { stamp: StampId }
  /** Opens a puzzle from the current chapter and blocks until it is solved. */
  | { puzzle: string }
  | { if: Cond; then: Step[]; else?: Step[] }
  /** Splice in another named script from the current chapter. */
  | { goto: string }
  | { move: { set: SetId; variant?: string; spawn?: string } }
  /** Full-screen title card; blocks until dismissed. */
  | { card: { title: string; sub?: string } }
  /** Switch to a named set view (e.g. the ladder eye-line). `null` returns to the play camera. */
  | { view: string | null }
  | { sfx: SfxId }
  /** Something happens in the scene: the set hears it through `sinceCue` (engine/weather.ts). */
  | { cue: string }
  /** Chapter complete: go to the next one. */
  | { end: true };

/** A patch of a search picture, in its own texels. */
export interface Patch {
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---------------------------------------------------------------------------
// Puzzles (implemented by ui/puzzles, one component per kind)
// ---------------------------------------------------------------------------

interface PuzzleBase {
  title: string;
  /** One or two lines framing the task. */
  intro: string;
  /** At least two, from gentle to nearly the answer. Spoken in the old chief's voice. */
  hints: string[];
  /**
   * The answer and why, in the old chief's voice. After the last hint the player
   * may have the puzzle done for him: the screen shows the answer and this says it.
   */
  solution: string;
}

export interface DocLine {
  id: string;
  text: string;
}
export interface Doc {
  title: string;
  style: "paper" | "fax" | "receipt" | "passport" | "ledger" | "photo" | "telegram";
  lines: DocLine[];
}

export type PuzzleDef = PuzzleBase &
  (
    | {
        kind: "quiz";
        question: string;
        /** Exactly one option is correct. Wrong options show `fail` and let the player retry. */
        options: { text: string; correct?: boolean; fail?: string }[];
      }
    | {
        /** Interrogation: catch each lie by picking the statement and the evidence that breaks it. */
        kind: "present";
        speaker: CharacterId;
        /** Overrides the cast name, for a passer-by. */
        name?: string;
        rounds: {
          statements: string[];
          /** Index into `statements`. */
          lie: number;
          /** Any one of these evidence ids breaks the lie. */
          evidence: string[];
          broken: string;
          fail: string;
        }[];
      }
    | {
        /** Put items in order. `items` is written in the correct order; the UI shuffles. */
        kind: "order";
        items: string[];
        fail: string;
      }
    | {
        /** Combination lock. `code` is digits or capital letters. */
        kind: "lock";
        code: string;
        clue: string;
        fail: string;
      }
    | {
        /** Mark the lines that do not fit, across one or two documents. */
        kind: "compare";
        docs: Doc[];
        /** Line ids that must be marked: all of them and nothing else. */
        wrong: string[];
        fail: string;
      }
    | {
        /** A torn document: rows written in correct order, shuffled by the UI. */
        kind: "assemble";
        style: Doc["style"];
        rows: string[];
        fail: string;
      }
    | {
        /** Join each left item with its right item. `pairs[i]` is the right index for left i. */
        kind: "connect";
        left: string[];
        right: string[];
        pairs: number[];
        fail: string;
      }
    | {
        /** Find details in a procedurally painted pixel picture. */
        kind: "search";
        width: number;
        height: number;
        /** Draw with whole texels on a width×height canvas, using palette inks only. */
        paint: (ctx: CanvasRenderingContext2D) => void;
        /** `also`: other places that are just as right an answer (the ladder under the gap). */
        targets: (Patch & { found: string; also?: Patch[] })[];
      }
    | {
        kind: "cipher";
        cipher: string;
        /** Compared case-insensitively, ignoring spaces; accents matter. */
        answer: string;
        clue: string;
        fail: string;
      }
    | {
        /** Walk a street map. Rows of equal length: '#' wall, '.' floor, 'S' start, 'G' goal, letters = landmarks. */
        kind: "route";
        grid: string[];
        landmarks: Record<string, string>;
        directions: string;
      }
    | {
        /** Set a clock to the right time (24h, "HH:MM"). A dial has twelve hours: either half of the day counts. */
        kind: "clock";
        question: string;
        answer: string;
        start: string;
        fail: string;
      }
  );
export type PuzzleKind = PuzzleDef["kind"];

// ---------------------------------------------------------------------------
// Chapters
// ---------------------------------------------------------------------------

export interface EvidenceDef {
  name: string;
  /** Full text shown in the case file. */
  text: string;
}

export interface Hotspot {
  /** Unique across the whole game: prefix with the chapter id. */
  id: string;
  set: SetId;
  /** A spot name the set defines. */
  at: string;
  label: string;
  when?: Cond;
  /** Disappears after first use. */
  once?: boolean;
  steps: Step[];
}

export interface ActorPlacement {
  who: CharacterId;
  set: SetId;
  /** A spot name the set defines; the actor stands there facing the spot's `face`. */
  at: string;
  pose?: Pose;
  when?: Cond;
}

export interface Objective {
  /** Shown in the case file while `done` is false and `when` is true. */
  text: string;
  when?: Cond;
  done: Cond;
}

export interface Chapter {
  id: ChapterId;
  title: string;
  dateline: string;
  set: SetId;
  variant?: string;
  spawn?: string;
  /** Which detective body the player wears. */
  player: "detective" | "defender";
  /** Runs on entering the chapter. */
  intro: Step[];
  hotspots: Hotspot[];
  actors: ActorPlacement[];
  scripts: Record<string, Step[]>;
  evidence: Record<string, EvidenceDef>;
  puzzles: Record<string, PuzzleDef>;
  objectives: Objective[];
}

// ---------------------------------------------------------------------------
// Sets (dioramas)
// ---------------------------------------------------------------------------

export interface Spot {
  pos: THREE.Vector3;
  /** Yaw an actor placed here faces (0 = toward the camera, +Z). */
  face: number;
  /** How close the player must be (XZ) to use a hotspot here. */
  reach: number;
}

export interface LightDef {
  kind: "point" | "spot";
  pos: THREE.Vector3;
  color: string;
  intensity: number;
  distance: number;
  decay?: number;
  /** Shadow-casting lights are expensive: at most two per set. */
  shadow?: boolean;
  flicker?: "bulb" | "neon" | "safelight";
  seed?: number;
  target?: THREE.Vector3;
  angle?: number;
  /** How much of a spot's cone is its soft edge: 0.05 is a hard disc, near 1 a pool brightest in the middle. */
  penumbra?: number;
  /** The one light the room is about. The fill is measured against it (AGENTS.md, "Low-key lighting"). */
  key?: boolean;
  /** A sun over a large place: how far its shadows reach (60) and the size of its shadow map (1024). */
  shadowFar?: number;
  shadowMap?: number;
  cookie?: "blinds";
  /** Its strength over time (a cloud before the sun, a train going by); asked once a frame. Multiplies `intensity`. */
  level?: (t: number) => number;
}

export interface WindowDef {
  center: THREE.Vector3;
  w: number;
  h: number;
  seed: number;
}

export interface ViewDef {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

/** A roof: nothing falls below `top` (default: at any height) inside it. */
export interface DryBox extends AABB {
  top?: number;
}

interface Box {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

/**
 * World effects (engine/effects.ts). Sizes are world units, colours are inks, `boost`
 * lifts a colour against the dark. Without a `box`, falling things fill the air round
 * the eye wherever it goes. Everything leans with the set's `wind`.
 */
export type FxDef = FxShape & FxLife;

interface FxLife {
  /** Its strength over time, 0 to 1 or a little more; asked once a frame with the clock in seconds. */
  level?: (t: number) => number;
  /** Goes along with a thing that moves: the places given are then measured from it, and smoke trails behind. */
  follow?: THREE.Object3D;
}

type FxShape =
  /** Streaks of rain. `count` is for the whole box (900). */
  | {
      kind: "rain";
      box?: Box;
      height?: number;
      count?: number;
      fall?: number;
      length?: number;
      color?: string;
      boost?: number;
      opacity?: number;
      dry?: DryBox[];
    }
  /** Anything light that comes down: snow, petals, leaves, ash, pollen. */
  | {
      kind: "drift";
      colors: string[];
      box?: Box;
      height?: number;
      count?: number;
      size?: number;
      fall?: number;
      sway?: number;
      /** How much of the wind it takes (1). */
      carry?: number;
      /** Turns over as it falls, like a leaf. */
      tumble?: boolean;
      boost?: number;
      opacity?: number;
      dry?: DryBox[];
      seed?: number;
    }
  /** Leaves and paper lying in `box` that gusts take along. Needs `wind`. */
  | { kind: "litter"; colors: string[]; box: Box; count?: number; size?: number; boost?: number; seed?: number }
  /** Rings spreading in puddles, basins, a harbour. */
  | {
      kind: "ripples";
      on: { x: number; z: number; rx: number; rz: number; y?: number }[];
      count?: number;
      rate?: number;
      size?: number;
      color?: string;
      boost?: number;
      opacity?: number;
      seed?: number;
    }
  /** Rain breaking on the ground, all round the eye. */
  | {
      kind: "spatter";
      count?: number;
      ground?: number;
      color?: string;
      boost?: number;
      opacity?: number;
      dry?: DryBox[];
    }
  /** Sparks of light on water or wet stone; the box is flat, at min.y. */
  | { kind: "glints"; box: Box; count?: number; pace?: number; color?: string; boost?: number; seed?: number }
  /** Smoke, steam, exhaust from one or more places. `pulse` comes and goes. */
  | {
      kind: "plume";
      at: THREE.Vector3[];
      count?: number;
      height?: number;
      width?: number;
      size?: number;
      pace?: number;
      lean?: number;
      pulse?: boolean;
      color?: string;
      boost?: number;
      opacity?: number;
      seed?: number;
    }
  /** Moths, flies, midges, sparks. */
  | {
      kind: "swarm";
      at: THREE.Vector3[];
      count?: number;
      radius?: number;
      pace?: number;
      color?: string;
      boost?: number;
      seed?: number;
    }
  /** A beam with dust in it, from the four corners of an opening `along` the light. */
  | {
      kind: "shaft";
      from: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
      along: THREE.Vector3;
      color?: string;
      strength?: number;
    }
  /** The bloom round lamps in damp or dusty air. */
  | {
      kind: "halo";
      at: THREE.Vector3[];
      radius?: number;
      color?: string;
      strength?: number;
      waver?: number;
      seed?: number;
    }
  /** Birds wheeling round `at`. `scattered: false` keeps them in one bunch. */
  | {
      kind: "flock";
      at: THREE.Vector3;
      reach?: number;
      count?: number;
      size?: number;
      pace?: number;
      scattered?: boolean;
      color?: string;
      seed?: number;
    }
  /** Pigeons on the ground that fly up when the detective walks among them. */
  | {
      kind: "pigeons";
      at: THREE.Vector3;
      radius?: number;
      count?: number;
      seed?: number;
      cue?: string;
      colors?: string[];
    };

/** What lies between the eye and far things: they fade toward `color`. */
export interface Haze {
  color: string;
  /** Distances from the eye at which it begins and is complete. */
  near: number;
  far: number;
  /** 0..1: how much of a far thing it takes. */
  amount: number;
  /** Anything further than this is left as it was painted: a backdrop that has its own air. */
  until?: number;
}

/**
 * The play camera of a place out of doors: further off and lower, so that the
 * place is bigger than the frame and its houses stand up in it.
 */
export interface PlayCamera {
  /** How much more of the world the frame takes in than in a room (1). The art pixels get smaller to match. */
  wide: number;
  /** Degrees above the horizon it looks down from; 56 in a room. */
  pitch: number;
  /** Vertical field of view in degrees; 20 in a room. More makes near and far differ more. */
  fov: number;
  /** How far beyond the player it looks, in world units; 4.5 in a room. The player is drawn at 16 art pixels per unit, what lies beyond smaller. */
  ahead: number;
}

export interface SetDef {
  /** Everything static (from Kit.build()) plus any animated objects. */
  group: THREE.Group;
  colliders: AABB[];
  spots: Record<string, Spot>;
  /** Named entry points. "default" is required. */
  spawns: Record<string, { x: number; z: number; yaw?: number }>;
  lights: LightDef[];
  windows: WindowDef[];
  /** Camera focus is clamped to this XZ box so the frame never drifts into void. */
  cameraBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** How the play camera stands. Left out, it is the close, steep one of the rooms. */
  camera?: PlayCamera;
  ambience: AmbienceId;
  /** Hemisphere fill. Defaults to the cool night fill of the prototype. */
  fill?: { sky: string; ground: string; intensity: number };
  views?: Record<string, ViewDef>;
  /** Invisible shadow casters that stop moonlight pouring over a back wall. */
  occluders?: { pos: THREE.Vector3; size: THREE.Vector3 }[];
  /** Volumes where one-pixel dust motes drift. */
  dust?: { min: THREE.Vector3; max: THREE.Vector3; count: number; color: string }[];
  /** Thin smoke columns (cigarettes, tea, coffee). */
  smoke?: THREE.Vector3[];
  /** What falls, rises, glitters and flies here. */
  fx?: FxDef[];
  /** The wind, in units a second when calm; `gusty` 0 steady, 1 (default) lively. */
  wind?: { x: number; z: number; gusty?: number };
  /** Air one can see. */
  haze?: Haze;
  /** Cold enough to see everyone's breath. */
  cold?: boolean;
  /** What the detective's steps throw up. A function where the ground differs. */
  tread?: "dust" | "wet" | "snow" | ((x: number, z: number) => "dust" | "wet" | "snow" | null);
  /** What his steps sound of. Left out, engine/audio-floors.ts knows it by the set's id. */
  floor?: Floor | ((x: number, z: number) => Floor);
  /** Per-frame animation (ceiling fan, sign, lantern sway). */
  animate?: (t: number, dt: number) => void;
  heightAt?: (x: number, z: number) => number;
  /** Named objects a test can measure on screen (M5: what the eye-line can see). */
  markers?: Record<string, THREE.Object3D>;
}

/** A set is built once per variant and cached. */
export type SetBuilder = (variant: string) => SetDef;
