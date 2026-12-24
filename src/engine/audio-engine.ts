/**
 * Context lifecycle, crossfades, mute. Takes the context factory as an argument
 * so tests and offline renders can drive it.
 * OWNER: the audio lane.
 */
import type { AmbienceId, SfxId } from "../core/types";
import { createScene, type Scene } from "./audio-ambience";
import { createOutput, reverb, type Rand } from "./audio-core";
import { playSfx, SFX_GAP } from "./audio-sfx";

export const FADE_SECONDS = 2.5;
/** How far ahead events are queued. Background tabs run timers once a second. */
const AHEAD_SECONDS = 1.6;
const TICK_MS = 200;

function ramp(param: AudioParam, from: number, to: number, at: number, seconds: number) {
  param.cancelScheduledValues(at);
  param.setValueAtTime(from, at);
  param.linearRampToValueAtTime(to, at + seconds);
}

export function createAudio(makeContext: () => BaseAudioContext | null, rand: Rand = Math.random) {
  let ctx: BaseAudioContext | null = null;
  let output: ReturnType<typeof createOutput> | null = null;
  let effects: { dry: GainNode; wet: GainNode } | null = null;
  let scene: Scene | null = null;
  let playing: AmbienceId | null = null;
  let wanted: AmbienceId = "silence";
  let muted = false;
  let timer: ReturnType<typeof setInterval> | null = null;
  const last: Partial<Record<SfxId, number>> = {};

  const pump = () => {
    if (ctx) scene?.schedule(ctx.currentTime + AHEAD_SECONDS);
  };

  function crossfade() {
    if (!ctx || !output || wanted === playing) return;
    const now = ctx.currentTime;
    if (scene) {
      ramp(scene.out.gain, scene.out.gain.value, 0, now, FADE_SECONDS);
      scene.stop(now + FADE_SECONDS + 0.05);
    }
    playing = wanted;
    scene = createScene(ctx, wanted, output.input, now, rand);
    scene.out.gain.value = 0;
    ramp(scene.out.gain, 0, 1, now, FADE_SECONDS);
    pump();
  }

  function start() {
    ctx = makeContext();
    if (!ctx) return;
    output = createOutput(ctx);
    output.mute.gain.value = muted ? 0 : 1;
    const dry = ctx.createGain();
    dry.connect(output.input);
    effects = { dry, wet: reverb(ctx, output.input, 1.6, 0.55).send };
    crossfade();
    timer = setInterval(pump, TICK_MS);
  }

  return {
    pump,
    /** Creates the context on the first call, resumes it on later ones. */
    unlock() {
      if (!ctx) start();
      const live = ctx as Partial<AudioContext> | null;
      if (live && live.state !== "running" && live.state !== "closed") void live.resume?.()?.catch(() => {});
    },
    setAmbience(id: AmbienceId) {
      wanted = id;
      crossfade();
    },
    sfx(id: SfxId) {
      if (!ctx || !effects || muted) return;
      const now = ctx.currentTime;
      // a suspended context would save these up and play them all at once
      if (ctx.state !== "running" && now > 0) return;
      const before = last[id];
      if (before !== undefined && now - before < (SFX_GAP[id] ?? 0.06)) return;
      last[id] = now;
      playSfx(ctx, id, effects.dry, effects.wet, now + 0.01, rand);
    },
    setMuted(value: boolean) {
      muted = value;
      if (ctx && output) ramp(output.mute.gain, output.mute.gain.value, value ? 0 : 1, ctx.currentTime, 0.08);
    },
    dispose() {
      if (timer) clearInterval(timer);
      timer = null;
      scene?.stop(ctx?.currentTime ?? 0);
      scene = null;
      playing = null;
      const live = ctx as Partial<AudioContext> | null;
      void live?.close?.()?.catch(() => {});
      ctx = null;
    },
  };
}
