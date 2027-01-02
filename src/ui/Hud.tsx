/** In-world prompts and markers, notices and the key hints. */
import { useEffect, useRef, useState } from "react";
import { Vector3 } from "three";
import { ANOMALIES } from "../content/canon";
import { CHAPTERS } from "../content/registry";
import { activeActors, activeHotspots } from "../core/conditions";
import { useGame } from "../core/game";
import { clickTargets, type Target } from "../core/select";
import { isBusy, type Fx } from "../core/store";
import { rig, worldToScreen } from "../engine/rig";
import { useAnime } from "./anime/look";
import { LookSwitch } from "./anime/LookSwitch";
import { AnimeNotices } from "./anime/Notices";
import { LAYER, useKeys } from "./keys";
import { placePrompt } from "./place";
import { useSettings } from "./settings";
import { useUi } from "./state";
import { T } from "./text";
import { advanceThrough } from "./transition";
import { around, veil, type Box } from "./veil";
import { askWhatNow } from "./WhatNow";

/** How far away a hotspot starts to glint. */
const GLINT = 8.5;
/** This long without anything new, and the "what now?" hint begins to pulse. */
const STUCK_MS = 120_000;

/** Snap a CSS length to the art-pixel grid so UI and scene share pixels. */
function snapper() {
  const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--px")) || 1;
  return (v: number) => Math.round(v / px) * px;
}

const corner = new Vector3();
const projected = { x: 0, y: 0 };

/** The screen rectangle of an upright box in the world. */
function screenBox(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (let i = 0; i < 8; i++) {
    worldToScreen(corner.set(i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0), projected);
    box.left = Math.min(box.left, projected.x);
    box.right = Math.max(box.right, projected.x);
    box.top = Math.min(box.top, projected.y);
    box.bottom = Math.max(box.bottom, projected.y);
  }
  return box;
}

/** What a click target covers on screen: the person from feet to hat, or the thing. */
function targetBox({ a, b, radius: r, feet }: Target) {
  return screenBox(
    Math.min(a[0], b[0]) - r,
    Math.max(a[0], b[0]) + r,
    feet ? feet[1] : a[1] - 0.3,
    b[1] + 0.45,
    Math.min(a[2], b[2]) - r * 0.4,
    Math.max(a[2], b[2]) + r * 0.4,
  );
}

const person = (x: number, y: number, z: number) => screenBox(x - 0.75, x + 0.75, y, y + 3.5, z - 0.3, z + 0.3);

const rects = (selector: string) => [...document.querySelectorAll(selector)].map((el) => el.getBoundingClientRect());

/**
 * Move the E prompt off the detective and off what it names, and point it at the
 * latter. Returns where it went, to be remembered for the next frame.
 */
function placeBeside(inner: HTMLElement, id: string, anchor: { x: number; y: number }, previous?: string) {
  const g = useGame.getState();
  const def = rig.set;
  if (!def) return;
  const actors = activeActors(CHAPTERS[g.chapter], g.set, g);
  const spots = activeHotspots(CHAPTERS[g.chapter], g.set, g);
  const [target, ...more] = clickTargets(spots, def.spots, actors).filter((t) => t.id === id);
  if (!target) return;
  const snap = snapper();
  const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ui")) || 3;
  const { x, y, z } = rig.target;
  const at = placePrompt(
    {
      size: { w: inner.offsetWidth, h: inner.offsetHeight },
      gap: ui * 4,
      target: targetBox(target),
      player: person(x, y, z),
      others: [
        ...more.map(targetBox),
        ...actors.flatMap((a) => {
          const p = def.spots[a.at]?.pos;
          return p && p.distanceTo(corner.set(target.a[0], p.y, target.a[2])) > 0.5 ? [person(p.x, p.y, p.z)] : [];
        }),
      ],
      cards: rects(".hud-card, .whatnow, .corner-keys, .notices > *"),
      view: { w: window.innerWidth, h: window.innerHeight },
    },
    previous,
  );
  inner.classList.add("placed");
  inner.dataset.side = at.side;
  inner.style.left = `${snap(at.left) - snap(anchor.x)}px`;
  inner.style.top = `${snap(at.top) - snap(anchor.y)}px`;
  inner.style.setProperty("--tail", `${snap(at.tail)}px`);
  return at.key;
}

/** The key cap beside the hotspot in reach, and a faint pixel over the others nearby. */
export function Hotspots() {
  const phase = useGame((s) => s.phase);
  const chapter = useGame((s) => s.chapter);
  const set = useGame((s) => s.set);
  const nearby = useGame((s) => s.nearby);
  const quiet = useGame((s) => !!(s.dialogue || s.choice || s.puzzle || s.card || s.journalOpen || s.view));
  const flags = useGame((s) => s.flags);
  const evidence = useGame((s) => s.evidence);
  const anomalies = useGame((s) => s.anomalies);
  const solved = useGame((s) => s.solved);
  const used = useGame((s) => s.used);
  // marked: every examinable thing shows, however far
  const marked = useSettings((s) => s.highlight);
  const stamped = useUi((s) => !!s.stamp);
  const dom = useRef(new Map<string, HTMLDivElement>());
  const placed = useRef<{ id: string; key?: string }>({ id: "" });

  const list =
    phase === "play" && !quiet && !stamped
      ? activeHotspots(CHAPTERS[chapter], set, { flags, evidence, anomalies, solved, used })
      : [];

  useEffect(() => {
    let raf = 0;
    const p = { x: 0, y: 0 };
    const tick = () => {
      const snap = snapper();
      const near = list.find((h) => h.id === nearby);
      const marks: Box[] = [];
      for (const h of list) {
        const el = dom.current.get(h.id);
        if (!el) continue;
        const spot = rig.set?.spots[h.at];
        const d = spot ? Math.hypot(spot.pos.x - rig.target.x, spot.pos.z - rig.target.z) : Infinity;
        const prompt = h.id === nearby;
        const show = !!spot && (prompt || ((marked || d < GLINT) && h.at !== near?.at)) && worldToScreen(spot.pos, p);
        el.style.visibility = show ? "visible" : "hidden";
        if (!show) continue;
        el.style.transform = `translate(${snap(p.x)}px, ${snap(p.y)}px)`;
        el.style.opacity = prompt || marked || d < GLINT * 0.6 ? "1" : "0.55";
        marks.push(around(p.x, p.y));
        const inner = prompt ? (el.firstElementChild as HTMLElement | null) : null;
        if (!inner) continue;
        const previous = placed.current.id === h.id ? placed.current.key : undefined;
        placed.current = { id: h.id, key: placeBeside(inner, h.id, p, previous) };
        marks.push(inner.getBoundingClientRect());
      }
      veil("mark", marks);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      veil("mark", []);
    };
  });

  // an exit that leaves at once still gets its fade
  useKeys(LAYER.world, (e) => {
    const g = useGame.getState();
    if (e.code !== "KeyE" || e.repeat || g.phase !== "play" || isBusy(g) || g.journalOpen || !g.nearby) return false;
    const id = g.nearby;
    const h = activeHotspots(CHAPTERS[g.chapter], g.set, g).find((x) => x.id === id);
    if (!h) return false;
    advanceThrough(h.steps, () => useGame.getState().interact(id));
    return true;
  });

  return (
    <>
      {list.map((h) => (
        <div
          key={h.id}
          className={h.id === nearby ? "prompt" : marked ? "glint marked" : "glint"}
          ref={(el) => {
            if (!el) return;
            dom.current.set(h.id, el);
            return () => {
              dom.current.delete(h.id);
            };
          }}
        >
          {h.id === nearby ? (
            <div className="prompt-inner">
              <kbd>E</kbd>
              {h.label}
            </div>
          ) : (
            <i />
          )}
        </div>
      ))}
    </>
  );
}

export function Notices() {
  const phase = useGame((s) => s.phase);
  const toasts = useUi((s) => s.toasts);
  const puzzle = useGame((s) => s.puzzle);
  const banner = useUi((s) => s.banner);
  const anime = useAnime();
  if (phase === "title") return null;
  if (anime) return <AnimeNotices toasts={toasts} banner={banner} puzzle={!!puzzle} />;
  return (
    <div className={puzzle ? "notices aside" : "notices"} role="status">
      {banner && (
        <div className="banner" key={banner.key}>
          <div className="banner-label">{T.mismatch}</div>
          {ANOMALIES[banner.id]}
        </div>
      )}
      {toasts.map((t) => (
        <div key={t.key} className="toast">
          {t.text}
        </div>
      ))}
    </div>
  );
}

const FX: [keyof Fx, string][] = [
  ["pixel", "1"],
  ["outline", "2"],
  ["palette", "3"],
  ["dither", "4"],
];

/** Says what an effect or zoom key just did and how to take it back, then gets out of the way. */
function useFxNote() {
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const say = (text: string, ms = 2000) => {
      setNote(text);
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), ms);
    };
    const stop = useGame.subscribe((s, prev) => {
      for (const [k, key] of FX) {
        if (s.fx[k] === prev.fx[k]) continue;
        if (s.fx[k]) say(`${T.fx[k]}: ${T.on}`);
        else say(`${T.fx[k]}: ${T.off}. ${T.fxUndo} (${key}).`, 6000);
      }
      if (s.pixelScale !== prev.pixelScale && s.pixelScale !== null) say(`${T.zoom}: ${s.pixelScale}×`);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, []);
  return note;
}

/** True once nothing new has happened for a long while. */
function useStuck() {
  const progress = useGame((s) => `${s.chapter}:${s.set}:${s.flags.length}:${s.evidence.length}:${s.solved.length}`);
  const [stuckAt, setStuckAt] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setStuckAt(progress), STUCK_MS);
    return () => clearTimeout(t);
  }, [progress]);
  return stuckAt === progress;
}

export function Corner() {
  const phase = useGame((s) => s.phase);
  const muted = useGame((s) => s.muted);
  // the hints would sit on top of a wide dialogue box
  const busy = useGame((s) => !!(s.puzzle || s.card || s.dialogue || s.choice));
  // the pixel look's switches and zoom have nothing to say in the other one
  const pixels = !useAnime();
  const note = useFxNote();
  const stuck = useStuck();
  const endCard = useUi((s) => s.endCard);
  if (phase === "end" || endCard) return null;
  // the hints are buttons too, for a hand that is on the mouse
  const hint = (key: string, label: string, run: () => void, extra = "") => (
    <button className={extra} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={run}>
      <kbd>{key}</kbd>
      {label}
    </button>
  );
  return (
    <div className={busy ? "corner busy" : "corner"}>
      {note && pixels && <div className="corner-note">{note}</div>}
      {muted && (
        <div className="corner-muted">
          <span className="speaker-icon" aria-hidden />
          {T.muted}
        </div>
      )}
      {phase === "title" && <LookSwitch />}
      <div className="corner-keys">
        {phase === "play" && hint("T", T.askKey, askWhatNow, stuck ? "nudge" : "")}
        {phase === "play" && hint("J", T.file, () => useGame.getState().toggleJournal(true))}
        {hint("H", T.help, () => useUi.setState({ help: true }))}
      </div>
    </div>
  );
}
