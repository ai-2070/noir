/**
 * The colour script: how each place is graded in the anime look. A feature film is
 * planned this way, one small card of colour to a scene, and the accent of the card is
 * also the accent of the interface.
 */
import type { SetId } from "../../core/types";

export interface Mood {
  /** What black leans to, and what white leans to. */
  shadow: string;
  light: string;
  /** How strongly it does (0 to 1). */
  tint: number;
  exposure: number;
  /** 1 is straight; more is harder. */
  contrast: number;
  saturation: number;
  /** Glow round lamps. */
  bloom: number;
  /** A sheet of coloured light over the frame, from one corner: colour and strength. */
  wash: string;
  washed: number;
  /** Light from behind people. */
  rim: string;
  /** Interface accent. */
  accent: string;
  /** The dark round a room: at the top, and at the bottom. */
  dark: [string, string];
}

const NIGHT: Mood = {
  shadow: "#1a1440",
  light: "#ffd9a0",
  tint: 0.3,
  exposure: 1.1,
  contrast: 1.16,
  saturation: 1.08,
  bloom: 0.5,
  wash: "#ff9a4a",
  washed: 0.05,
  rim: "#8fa8ff",
  accent: "#d8402f",
  dark: ["#0d0a1c", "#050409"],
};

const mood = (m: Partial<Mood>): Mood => ({ ...NIGHT, ...m });

export const MOODS: Partial<Record<SetId | `${SetId}:${string}`, Mood>> = {
  shop: mood({}),
  "shop:2014": mood({
    shadow: "#0c1a4a",
    light: "#cfe0ff",
    wash: "#4a7dff",
    washed: 0.07,
    rim: "#a8c8ff",
    accent: "#4f8de0",
  }),
  "shop:2014-bare": mood({
    shadow: "#0c1a4a",
    light: "#cfe0ff",
    wash: "#4a7dff",
    washed: 0.07,
    rim: "#a8c8ff",
    accent: "#4f8de0",
  }),
  station: mood({
    shadow: "#0d2a2c",
    light: "#f0f2c8",
    wash: "#8fe0b0",
    washed: 0.05,
    rim: "#b8f0d8",
    accent: "#5fae8a",
    contrast: 1.2,
  }),
  bazaar: mood({
    shadow: "#0c2440",
    light: "#ffcf80",
    wash: "#ffb040",
    washed: 0.07,
    rim: "#5fd8d8",
    accent: "#1fa79c",
    saturation: 1.16,
  }),
  hotel: mood({
    shadow: "#33163a",
    light: "#ffd890",
    wash: "#ffb84a",
    washed: 0.08,
    rim: "#ffd8a0",
    accent: "#d99a2b",
  }),
  villa: mood({
    shadow: "#1c1030",
    light: "#ffd090",
    wash: "#d84a5a",
    washed: 0.05,
    rim: "#8fd0b0",
    accent: "#b3263e",
  }),
  tokyo: mood({
    shadow: "#1a0f50",
    light: "#e0e8ff",
    wash: "#ff3f8a",
    washed: 0.08,
    rim: "#58e8ff",
    accent: "#ff3f78",
    saturation: 1.15,
  }),
  court: mood({
    shadow: "#1b2038",
    light: "#f4ecd8",
    wash: "#a8c0e0",
    washed: 0.05,
    rim: "#d8e4ff",
    accent: "#9c2f2a",
    saturation: 0.95,
  }),
  office: mood({
    shadow: "#141a48",
    light: "#ffdca8",
    wash: "#6a8fff",
    washed: 0.05,
    rim: "#a0bcff",
    accent: "#c8472f",
  }),
  prison: mood({
    shadow: "#0f2420",
    light: "#e0f0d0",
    wash: "#8fd0a0",
    washed: 0.05,
    rim: "#b0e0c8",
    accent: "#7f9f5a",
    saturation: 0.85,
    contrast: 1.24,
    bloom: 0.28,
    exposure: 0.98,
  }),
  beerhall: mood({
    shadow: "#2a1030",
    light: "#ffcf80",
    wash: "#ff9a30",
    washed: 0.07,
    rim: "#88b8ff",
    accent: "#d98a1f",
  }),
  tokyo_street: mood({
    shadow: "#10105a",
    light: "#ffe0f0",
    wash: "#ff3f9a",
    washed: 0.04,
    rim: "#60e8ff",
    accent: "#ff3f78",
    saturation: 1.18,
    bloom: 0.65,
    contrast: 1.3,
    exposure: 0.95,
  }),
  cairo_street: mood({
    shadow: "#3a1a50",
    light: "#ffe4a8",
    wash: "#ffb040",
    washed: 0.1,
    rim: "#ffe8b8",
    accent: "#d98a1f",
    bloom: 0.35,
  }),
  istanbul_street: mood({
    shadow: "#16305a",
    light: "#fff0d0",
    wash: "#80d8e0",
    washed: 0.06,
    rim: "#fff0d0",
    accent: "#1f9aa0",
    bloom: 0.32,
  }),
  buenos_street: mood({
    shadow: "#241048",
    light: "#ffd8a0",
    wash: "#ff6a5a",
    washed: 0.08,
    rim: "#ffc890",
    accent: "#b3263e",
  }),
  pecs_centre: mood({
    shadow: "#221a50",
    light: "#fff0d0",
    wash: "#ffb870",
    washed: 0.06,
    rim: "#ffe8c8",
    accent: "#c8472f",
    bloom: 0.35,
  }),
  square: mood({
    shadow: "#1a1a50",
    light: "#ffe4b8",
    wash: "#8fa0ff",
    washed: 0.05,
    rim: "#c8d8ff",
    accent: "#c8472f",
    bloom: 0.4,
  }),
  uranvaros: mood({
    shadow: "#1c2448",
    light: "#f0ece0",
    wash: "#a0b0d8",
    washed: 0.06,
    rim: "#dce6ff",
    accent: "#c8472f",
    saturation: 0.92,
    bloom: 0.32,
  }),
};

export const moodOf = (set: SetId, variant = ""): Mood => MOODS[`${set}:${variant}`] ?? MOODS[set] ?? NIGHT;
