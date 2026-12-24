/**
 * Comfort settings, remembered between sessions: volumes, narration speed, text
 * size, the mark on examinable things, and mute. No difficulty settings.
 */
import { create } from "zustand";
import { useGame } from "../core/game";
import { setMusicVolume, setSfxVolume } from "../engine/audio";

export type Speed = "slow" | "normal" | "fast" | "instant";
export const SPEEDS: readonly Speed[] = ["slow", "normal", "fast", "instant"];
/** Characters typed per second. */
export const CPS: Record<Speed, number> = { slow: 30, normal: 52, fast: 110, instant: Infinity };
/** Volume steps: 0 is silent, this is full (the default). */
export const LEVELS = 5;

export interface Settings {
  music: number;
  effects: number;
  speed: Speed;
  large: boolean;
  highlight: boolean;
  muted: boolean;
}

const KEY = "az-utolso-peldany:settings";
/** Below this window height (CSS px) the interface pixel is too small to read with ease. */
const SHORT = 700;
const DEFAULTS: Settings = {
  music: LEVELS,
  effects: LEVELS,
  speed: "normal",
  large: false,
  highlight: false,
  muted: false,
};

/**
 * Anything missing or nonsensical falls back to the default, one field at a time.
 * A text size nobody has chosen follows the window: large when it is `short`.
 */
export function readSettings(raw: string | null, short = false): Settings {
  let x: Partial<Record<keyof Settings, unknown>> = {};
  try {
    const parsed: unknown = JSON.parse(raw ?? "{}");
    if (parsed && typeof parsed === "object") x = parsed;
  } catch {
    /* start from the defaults */
  }
  const level = (v: unknown) => (typeof v === "number" && v >= 0 && v <= LEVELS ? Math.round(v) : LEVELS);
  return {
    music: level(x.music),
    effects: level(x.effects),
    speed: SPEEDS.includes(x.speed as Speed) ? (x.speed as Speed) : DEFAULTS.speed,
    large: typeof x.large === "boolean" ? x.large : short,
    highlight: x.highlight === true,
    muted: x.muted === true,
  };
}

const isShort = () => typeof window !== "undefined" && window.innerHeight > 0 && window.innerHeight < SHORT;

/** Whether the player has picked a text size; only then is it remembered. */
let picked = false;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    picked = /"large":(true|false)/.test(raw ?? "");
    return readSettings(raw, isShort());
  } catch {
    return { ...DEFAULTS, large: isShort() };
  }
}

export const useSettings = create<Settings>()(load);

export function chooseLarge(large: boolean) {
  picked = true;
  useSettings.setState({ large });
}

if (typeof window !== "undefined") {
  window.addEventListener?.("resize", () => {
    if (!picked) useSettings.setState({ large: isShort() });
  });
}

function apply(s: Settings) {
  // no root element under the test runner
  document.documentElement?.style.setProperty("--text", s.large ? "1.25" : "1");
  setMusicVolume(s.music / LEVELS);
  setSfxVolume(s.effects / LEVELS);
}

apply(useSettings.getState());
useSettings.subscribe((s) => {
  apply(s);
  try {
    localStorage.setItem(KEY, JSON.stringify(picked ? s : { ...s, large: undefined }));
  } catch {
    /* storage can be blocked on file:// */
  }
});

// mute lives in the game store (the M key is the engine's), and is remembered here
useGame.setState({ muted: useSettings.getState().muted });
useGame.subscribe((s, prev) => {
  if (s.muted !== prev.muted) useSettings.setState({ muted: s.muted });
});
