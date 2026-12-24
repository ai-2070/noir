/**
 * Procedural WebAudio: per-set ambience and UI effects. No audio files.
 * OWNER: the audio lane. Keep these four exports.
 *
 * audio-engine (lifecycle, crossfade), audio-ambience (places), audio-music
 * (phrases), audio-sfx (effects), audio-core (synth and output chain).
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

/** Cross-fade to a loop. Calling with the current id does nothing. */
export function setAmbience(id: AmbienceId) {
  quietly(() => audio.setAmbience(id));
}

export function sfx(id: SfxId) {
  quietly(() => audio.sfx(id));
}

export function setMuted(muted: boolean) {
  quietly(() => audio.setMuted(muted));
}
