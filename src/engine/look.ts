/**
 * Which way the game is drawn: as pixel art, or as an anime (docs/ANIME.md). The story,
 * the rooms and the saves know nothing of it. Everything that differs asks `isAnime()`.
 */
import { create } from "zustand";

export type Look = "pixel" | "anime";
export const LOOKS: readonly Look[] = ["pixel", "anime"];

const KEY = "az-utolso-peldany:look";

/** Anything but a known look is the pixel art, which is the game as it has always been. */
export const readLook = (raw: string | null): Look => (raw === "anime" ? "anime" : "pixel");

function load(): { look: Look } {
  try {
    return { look: readLook(localStorage.getItem(KEY)) };
  } catch {
    return { look: "pixel" };
  }
}

export const useLook = create<{ look: Look }>()(load);

let making: Look | null = null;
/** The look things are being made for. For code outside React; inside, read `useLook` so that a switch is noticed. */
export const currentLook = () => making ?? useLook.getState().look;
export const isAnime = () => currentLook() === "anime";

/** Makes something for a look that need not be the one on screen. */
export function makeFor<T>(look: Look, make: () => T): T {
  const was = making;
  making = look;
  try {
    return make();
  } finally {
    making = was;
  }
}

/** Textures and sets are made once for each look and kept under a key of their own. */
export const perLook = (key: string) => (isAnime() ? `anime|${key}` : key);

const show = (look: Look) => {
  // no root element under the test runner
  if (typeof document !== "undefined") document.documentElement?.setAttribute("data-look", look);
};
show(useLook.getState().look);

useLook.subscribe(({ look }) => {
  show(look);
  try {
    localStorage.setItem(KEY, look);
  } catch {
    /* storage can be blocked on file:// */
  }
});

export const chooseLook = (look: Look) => useLook.setState({ look });
