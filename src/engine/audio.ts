/**
 * Procedural WebAudio: per-set ambience, a generated score and UI effects. No
 * audio files. OWNER: the audio lane. Keep these exports.
 *
 * audio-engine (lifecycle, crossfade, volumes), audio-ambience (indoor places),
 * audio-outdoor (streets), audio-room (what places are built from), audio-score
 * (themes and composer), audio-music (instruments), audio-sfx (effects),
 * audio-core (synth and output chain).
 * `bun tools/audio-render.ts` renders and measures all of it.
 */
import type { AmbienceId, SfxId } from "../core/types";
import { createAudio } from "./audio-engine";

const audio = createAudio(() => {
  const Context =
    globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Context ? new Context({ latencyHint: "interactive" }) : null;
});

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
 * places that share a theme leave the music playing.
 */
export function setAmbience(id: AmbienceId) {
  quietly(() => audio.setAmbience(id));
}

export function sfx(id: SfxId) {
  quietly(() => audio.sfx(id));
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
