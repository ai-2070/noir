/** The one live game store, wired to the chapter registry, audio and localStorage. */
import { CHAPTERS } from "../content/registry";
import { sfx } from "../engine/audio";
import { createGameStore } from "./store";

const KEY = "az-utolso-peldany:save";

export const useGame = createGameStore({
  chapter: (id) => CHAPTERS[id],
  sfx,
  logged: (name) => `Az aktába került: ${name}`,
  storage: {
    get: () => {
      try {
        return localStorage.getItem(KEY);
      } catch {
        return null; // storage can be blocked on file://
      }
    },
    set: (v) => {
      try {
        localStorage.setItem(KEY, v);
      } catch {
        /* play on without saving */
      }
    },
  },
});

export const hasSave = () => {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
};
