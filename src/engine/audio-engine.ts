/**
 * Context lifecycle, crossfades, volumes. Takes the context factory as an
 * argument so tests and offline renders can drive it.
 *
 * Two buses feed the output chain: effects (places and UI sounds) and music.
 * The score is kept apart from the places, so it plays on undisturbed while the
 * player moves between sets that share a theme.
 *
 * Five times a second the engine asks the game for the wind, the lights at the
 * crossing and whether somebody is talking (World), and leans the place on it.
 * OWNER: the audio lane.
 */
import type { SfxId } from "../core/types";
import { createScene, type Scene } from "./audio-ambience";
import { createOutput, reverb, type Rand } from "./audio-core";
import { createPlayer } from "./audio-music";
import type { PlaceId, World } from "./audio-room";
import { composer, SCORE, type Composer, type ThemeId } from "./audio-score";
import { playSfx, SFX_GAP, type Manner } from "./audio-sfx";
import { gustAt } from "./weather";

export const FADE_SECONDS = 2.5;
export const MUSIC_FADE_SECONDS = 3.5;
/** How far ahead events are queued. Background tabs run timers once a second. */
const AHEAD_SECONDS = 1.6;
const TICK_MS = 200;
/** How far a place steps back while someone talks, and while there is only a line to read. */
const TALK_LEVEL = { voice: 0.6, text: 0.8 };
/** It gives way at once, waits out the gap between two lines, and comes back slowly. Seconds. */
const TALK = { down: 0.3, hold: 1.4, up: 1.3 };
/** What blows where the game says nothing of the wind: behind windows, and in offline renders. */
const breeze = (t: number) => gustAt(t, 0.6);

/**
 * Move a gain to `to` along two straight lines through the equal-power point,
 * so that two places do not dip in the middle of a crossfade.
 */
function fade(param: AudioParam, to: number, at: number, seconds: number) {
  const from = param.value;
  const middle = Math.sqrt((from * from + to * to) / 2);
  param.cancelScheduledValues(at);
  param.setValueAtTime(from, at);
  param.linearRampToValueAtTime(middle, at + seconds / 2);
  param.linearRampToValueAtTime(to, at + seconds);
}

function ramp(param: AudioParam, to: number, at: number, seconds: number) {
  const from = param.value;
  param.cancelScheduledValues(at);
  param.setValueAtTime(from, at);
  param.linearRampToValueAtTime(to, at + seconds);
}

/** A 0..1 setting as a gain: squared, which the ear hears as roughly even steps. */
const taper = (value: number) => value * value;

interface Music {
  theme: ThemeId;
  player: ReturnType<typeof createPlayer>;
  level: GainNode;
  send: GainNode;
}

export type Heard = PlaceId | "silence";

export function createAudio(
  makeContext: () => BaseAudioContext | null,
  rand: Rand = Math.random,
  ask: () => World = () => ({}),
) {
  let ctx: BaseAudioContext | null = null;
  let output: ReturnType<typeof createOutput> | null = null;
  /** `place` lies on top of `sfx`: the ambiences only, so that they can step back. */
  let buses: { sfx: GainNode; place: GainNode; music: GainNode; hall: AudioNode } | null = null;
  let effects: { dry: GainNode; wet: GainNode } | null = null;
  let scene: Scene | null = null;
  let music: Music | null = null;
  let playing: Heard | null = null;
  let wanted: Heard = "silence";
  let level = 1;
  let spoken = -Infinity;
  let muted = false;
  const volume = { music: 1, sfx: 1 };
  let timer: ReturnType<typeof setInterval> | null = null;
  const last: Partial<Record<SfxId, number>> = {};
  // kept for the whole session, so that a theme never starts over
  const composers: Partial<Record<ThemeId, Composer>> = {};

  /** The place makes room for talk. */
  function giveWay(talk: World["talk"], now: number) {
    if (!buses) return;
    if (talk) spoken = now;
    else if (now - spoken < TALK.hold) return;
    const to = talk ? TALK_LEVEL[talk] : 1;
    if (to === level) return;
    buses.place.gain.setTargetAtTime(to, now, to < level ? TALK.down : TALK.up);
    level = to;
  }

  const pump = () => {
    if (!ctx) return;
    const world = ask();
    const now = ctx.currentTime;
    giveWay(world.talk, now);
    scene?.blow({ ...world, gust: Math.min(1, world.gust ?? breeze(now)) }, now);
    const until = ctx.currentTime + AHEAD_SECONDS;
    scene?.schedule(until);
    if (volume.music > 0) music?.player.schedule(until);
  };

  function stopMusic(now: number) {
    if (!ctx || !music) return;
    const { level, send } = music;
    fade(level.gain, 0, now, MUSIC_FADE_SECONDS);
    fade(send.gain, 0, now, MUSIC_FADE_SECONDS);
    // a silent source, only there to say when the fade is over
    const end = ctx.createOscillator();
    end.onended = () => {
      level.disconnect();
      send.disconnect();
    };
    end.start(now);
    end.stop(now + MUSIC_FADE_SECONDS + 0.1);
    music = null;
  }

  function changeMusic(now: number) {
    if (!ctx || !buses) return;
    const next = SCORE[wanted];
    if (music && music.theme === next?.theme) {
      ramp(music.level.gain, next.level, now, FADE_SECONDS);
      ramp(music.send.gain, next.level, now, FADE_SECONDS);
      return;
    }
    stopMusic(now);
    if (!next) return;
    const level = ctx.createGain();
    const send = ctx.createGain();
    level.gain.value = next.level;
    send.gain.value = next.level;
    level.connect(buses.music);
    send.connect(buses.hall);
    const score = (composers[next.theme] ??= composer(next.theme, rand));
    music = { theme: next.theme, player: createPlayer(ctx, score, [level, send], now, rand), level, send };
  }

  function crossfade() {
    if (!ctx || !buses || wanted === playing) return;
    const now = ctx.currentTime;
    if (scene) {
      fade(scene.out.gain, 0, now, FADE_SECONDS);
      scene.stop(now + FADE_SECONDS + 0.05);
    }
    playing = wanted;
    scene = createScene(ctx, wanted, buses.place, now, rand);
    scene.out.gain.value = 0;
    fade(scene.out.gain, 1, now, FADE_SECONDS);
    changeMusic(now);
    pump();
  }

  function start() {
    ctx = makeContext();
    if (!ctx) return;
    output = createOutput(ctx);
    output.mute.gain.value = muted ? 0 : 1;
    const bus = (value: number) => {
      const node = ctx!.createGain();
      node.gain.value = taper(value);
      node.connect(output!.input);
      return node;
    };
    const sfxBus = bus(volume.sfx);
    const musicBus = bus(volume.music);
    const place = ctx.createGain();
    place.connect(sfxBus);
    buses = { sfx: sfxBus, place, music: musicBus, hall: reverb(ctx, musicBus, 2.8, 0.55).send };
    const dry = ctx.createGain();
    dry.connect(sfxBus);
    effects = { dry, wet: reverb(ctx, sfxBus, 1.6, 0.55).send };
    crossfade();
    timer = setInterval(pump, TICK_MS);
  }

  function setVolume(kind: "music" | "sfx", value: number) {
    if (!Number.isFinite(value)) return;
    volume[kind] = Math.min(1, Math.max(0, value));
    if (ctx && buses) ramp(buses[kind].gain, taper(volume[kind]), ctx.currentTime, 0.1);
  }

  return {
    pump,
    /** The theme now playing, if any. */
    get theme() {
      return music?.theme ?? null;
    },
    /** Creates the context on the first call, resumes it on later ones. */
    unlock() {
      if (!ctx) start();
      const live = ctx as Partial<AudioContext> | null;
      if (live && live.state !== "running" && live.state !== "closed") void live.resume?.()?.catch(() => {});
    },
    setAmbience(id: Heard) {
      wanted = id;
      crossfade();
    },
    sfx(id: SfxId, manner: Manner = {}) {
      if (!ctx || !effects || muted || volume.sfx === 0) return;
      const now = ctx.currentTime;
      // a suspended context would save these up and play them all at once
      if (ctx.state !== "running" && now > 0) return;
      const before = last[id];
      if (before !== undefined && now - before < (SFX_GAP[id] ?? 0.06)) return;
      last[id] = now;
      playSfx(ctx, id, effects.dry, effects.wet, now + 0.01, rand, manner);
    },
    setMuted(value: boolean) {
      muted = value;
      if (ctx && output) ramp(output.mute.gain, value ? 0 : 1, ctx.currentTime, 0.08);
    },
    setMusicVolume: (value: number) => setVolume("music", value),
    setSfxVolume: (value: number) => setVolume("sfx", value),
    dispose() {
      if (timer) clearInterval(timer);
      timer = null;
      scene?.stop(ctx?.currentTime ?? 0);
      scene = null;
      music = null;
      playing = null;
      const live = ctx as Partial<AudioContext> | null;
      void live?.close?.()?.catch(() => {});
      ctx = null;
    },
  };
}
