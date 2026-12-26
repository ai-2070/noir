/** The one live game store, wired to the chapter registry, audio and localStorage. */
import { CHAPTERS } from "../content/registry";
import { sfx } from "../engine/audio";
import { cue } from "../engine/weather";
import { decodeCode, encodeCode, fingerprint, readSave } from "./save";
import { createGameStore, type Slot } from "./store";

// looking round with #explore or #dev has a save of its own: it never touches a real game
const KEY = `az-utolso-peldany:${/^#(explore|dev)\b/.test(globalThis.location?.hash ?? "") ? "explore" : "save"}`;

/** Whether the browser will keep anything at all: private windows and some file:// setups will not. */
let writable = (() => {
  try {
    localStorage.setItem(`${KEY}:probe`, "1");
    localStorage.removeItem(`${KEY}:probe`);
    return true;
  } catch {
    return false;
  }
})();

export const storageWorks = () => writable;

/** One stored string. It is also held in memory, so a blocked browser still plays through. */
function slot(key: string): Slot {
  let memory: string | null = null;
  return {
    get: () => {
      if (memory !== null) return memory;
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set: (v) => {
      memory = v;
      try {
        localStorage.setItem(key, v);
      } catch {
        writable = false; // play on, and say so
      }
    },
  };
}

const main = slot(KEY);
const chapterStart = slot(`${KEY}:chapter`);
const aside = slot(`${KEY}:aside`);
const done = slot(`${KEY}:done`);

let build: string | undefined;
const chapter = (id: keyof typeof CHAPTERS) => CHAPTERS[id];

export const useGame = createGameStore({
  chapter,
  sfx,
  cue,
  logged: (name) => `Az aktába került: ${name}`,
  storage: main,
  backup: chapterStart,
  rescue: aside.set,
  build: () => (build ??= fingerprint(CHAPTERS)),
});

// kept apart from the save, so a second playthrough does not forget the first
useGame.subscribe((s, prev) => {
  if (s.phase === "end" && prev.phase !== "end") done.set("1");
});

/** Has the game ever been finished here? (An emptied save is how a finish used to be told.) */
export const hasFinished = () => done.get() === "1" || main.get() === "";

/** What the title screen can offer: nothing, a game to continue, or a save it cannot read. */
export function saveStatus(): "none" | "ok" | "broken" {
  const raw = main.get();
  if (raw === "") return "none"; // finished
  if (readSave(raw, chapter) || readSave(chapterStart.get(), chapter)) return "ok";
  return raw ? "broken" : "none";
}

export const hasSave = () => saveStatus() === "ok";

/** The current save as a code to copy elsewhere, or null when there is none. */
export async function saveCode() {
  const text = useGame.getState().saveText();
  return text ? await encodeCode(text) : null;
}

/** The save inside a code, or null. Loading it is a separate step, so the player can be asked first. */
export async function readCode(code: string) {
  const text = await decodeCode(code);
  return text && readSave(text, chapter) ? text : null;
}
