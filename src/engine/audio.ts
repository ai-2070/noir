/**
 * Procedural WebAudio: per-set ambience, a generated score and UI effects. No
 * audio files. OWNER: the audio lane. Keep these exports.
 *
 * audio-engine (lifecycle, crossfade, volumes), audio-ambience (indoor places),
 * audio-outdoor (streets), audio-room (what places are built from), audio-score
 * (themes and composer), audio-music (instruments), audio-sfx (effects),
 * audio-floors (what he walks on), audio-core (synth and output chain).
 * This file reads the wind and where things stand on the screen, and hands them down.
 * It must not import the store, the chapters or the sets: they import it. What it has
 * to know of the story, Game.tsx tells it.
 * `bun tools/audio-render.ts` renders and measures all of it.
 */
import type { Vector3 } from "three";
import type { AmbienceId, Floor, SfxId } from "../core/types";
import { createAudio, type Heard } from "./audio-engine";
import type { World } from "./audio-room";
import type { Manner } from "./audio-sfx";
import { rig } from "./rig";
import { wind } from "./weather";

/** Rooms and hours that share an AmbienceId with another but sound different, by "set:variant". */
const ROOMS: Record<string, Heard> = {
  "square:night": "square_night",
  "station:party": "party",
  "tokyo:tea": "teahouse",
  "court:hall": "foyer",
  "court:hall2014": "foyer",
  "court:kitchen": "kitchen",
};

let talk: World["talk"] = null;

function world(): World {
  return {
    // a set without a wind of its own has one behind its windows, which the engine makes up
    gust: rig.set?.wind ? wind.gust : undefined,
    // the scene's clock is the one the lamps run by, a hundred seconds ahead (sets/tokyo-street.ts)
    lights: wind.time + 100,
    talk,
  };
}

const audio = createAudio(
  () => {
    const Context =
      globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    return Context ? new Context({ latencyHint: "interactive" }) : null;
  },
  Math.random,
  world,
);

/** -1 at the left edge of the picture, 1 at the right. */
const across = (at: Vector3) => {
  const x = at.clone().project(rig.camera).x;
  return Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0;
};

/** How this one should sound: on what floor, from which side, how many birds. */
function manner(id: SfxId, floor?: Floor): Manner {
  if (id === "footstep") return { floor, pan: across(rig.target) * 0.35 };
  if (id !== "wings") return {};
  // the flock he has just walked into
  let nearest = Infinity;
  const found: Manner = {};
  for (const fx of rig.set?.fx ?? []) {
    if (fx.kind !== "pigeons" || fx.at.distanceTo(rig.target) > nearest) continue;
    nearest = fx.at.distanceTo(rig.target);
    found.pan = across(fx.at) * 0.8;
    found.birds = fx.count;
  }
  return found;
}

/** Sound is never worth breaking the game over. */
function quietly(run: () => void) {
  try {
    run();
  } catch (error) {
    console.warn("audio:", error);
  }
}

/** Call from a user gesture; browsers block audio until then. */
export function unlockAudio() {
  quietly(() => audio.unlock());
}

/**
 * Cross-fade to a place and its theme. Calling with the current id does nothing;
 * places that share a theme leave the music playing. `room` ("set:variant") tells
 * apart those that share an id.
 */
export function setAmbience(id: AmbienceId, room = "") {
  quietly(() => audio.setAmbience(ROOMS[room] ?? id));
}

/** Somebody speaks, or there is a line to read: the place steps back until this is null again. */
export function setTalking(what: World["talk"]) {
  talk = what;
}

/** `floor` is for footsteps. */
export function sfx(id: SfxId, floor?: Floor) {
  quietly(() => audio.sfx(id, manner(id, floor)));
}

export function setMuted(muted: boolean) {
  quietly(() => audio.setMuted(muted));
}

/** 0..1, default 1. The score only. Remembered if set before the first gesture. */
export function setMusicVolume(volume: number) {
  quietly(() => audio.setMusicVolume(volume));
}

/** 0..1, default 1. Everything that is not music: places and effects. */
export function setSfxVolume(volume: number) {
  quietly(() => audio.setSfxVolume(volume));
}
