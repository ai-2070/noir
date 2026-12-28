/**
 * How much picture this machine can afford. The low tier is the game as it must always
 * work; anything dear belongs to the high one and nothing may depend on it.
 *
 * Left to itself (`auto`) the game starts low, tries the high tier once it runs
 * smoothly, and goes back for good the moment that costs it its pace.
 */
import { create } from "zustand";

export type Tier = "low" | "high";
export type Choice = "auto" | Tier;
export const CHOICES: readonly Choice[] = ["auto", "high", "low"];

/** What each tier turns on. */
export const TIERS: Record<Tier, { samples: 1 | 2 }> = {
  low: { samples: 1 },
  high: { samples: 2 },
};

interface Quality {
  choice: Choice;
  tier: Tier;
  /** The high tier was tried here and was too slow. */
  slow: boolean;
}

const KEY = "az-utolso-peldany:picture";

export function readQuality(raw: string | null): Quality {
  let x: { choice?: unknown; slow?: unknown } = {};
  try {
    const parsed: unknown = JSON.parse(raw ?? "{}");
    if (parsed && typeof parsed === "object") x = parsed;
  } catch {
    /* start from the defaults */
  }
  const choice = CHOICES.includes(x.choice as Choice) ? (x.choice as Choice) : "auto";
  return { choice, slow: x.slow === true, tier: choice === "high" ? "high" : "low" };
}

export const useQuality = create<Quality>()(() => {
  try {
    return readQuality(localStorage.getItem(KEY));
  } catch {
    return readQuality(null);
  }
});

useQuality.subscribe(({ choice, slow }) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ choice, slow }));
  } catch {
    /* storage can be blocked on file:// */
  }
});

/** Choosing `auto` again gives the machine another chance. */
export function chooseQuality(choice: Choice) {
  useQuality.setState({ choice, slow: false, tier: choice === "high" ? "high" : "low" });
}

/** Frames looked at together, and how long three in four of them may take: 60 a second with a little grace. */
const WINDOW = 90;
const TOO_LONG = 21.5;
/** A gap like this is a hidden tab or a set being built, not the pace of drawing. */
const GAP = 250;

/** Watches the pace, one frame time in milliseconds after another. */
export class Pace {
  private times: number[] = [];
  private good = 0;
  private bad = 0;

  /** After a change of scene: what was counted belongs to another picture. */
  reset() {
    this.times = [];
    this.good = this.bad = 0;
  }

  /** The tier to go on with, or null for no change. */
  frame(ms: number, tier: Tier): Tier | null {
    if (ms > GAP) {
      this.reset();
      return null;
    }
    this.times.push(ms);
    if (this.times.length < WINDOW) return null;
    const late = this.times.sort((a, b) => a - b)[Math.floor(WINDOW * 0.75)]! > TOO_LONG;
    this.times = [];
    this.good = late ? 0 : this.good + 1;
    this.bad = late ? this.bad + 1 : 0;
    if (tier === "low" && this.good >= 2) return this.turn("high");
    if (tier === "high" && this.bad >= 2) return this.turn("low");
    return null;
  }

  private turn(to: Tier) {
    this.reset();
    return to;
  }
}

const pace = new Pace();
export const newScene = () => pace.reset();

/** Once a frame, from the renderer. */
export function watchPace(ms: number) {
  const { choice, slow, tier } = useQuality.getState();
  if (choice !== "auto" || slow) return;
  const next = pace.frame(ms, tier);
  if (next) useQuality.setState({ tier: next, slow: next === "low" });
}
