/**
 * "What now?" (T): the current objective, what to walk to, and an arrow over it
 * or at the edge of the screen pointing the way. It never blocks the game.
 */
import { useEffect, useRef } from "react";
import { CHAPTERS } from "../content/registry";
import { useGame } from "../core/game";
import { sfx } from "../engine/audio";
import { rig, worldToScreen } from "../engine/rig";
import { advise } from "./guide";
import { LAYER, useKeys } from "./keys";
import { useUi } from "./state";
import { T } from "./text";

const SHOWN_MS = 14_000;
let asks = 0;

export function askWhatNow() {
  const g = useGame.getState();
  if (g.phase !== "play" || g.puzzle || g.card || g.journalOpen) return;
  sfx("page");
  useUi.setState((u) => ({ asked: u.asked === null ? ++asks : null }));
}

/** Where the arrow goes: over the target, or pinned to the edge on the way to it. */
function Arrow({ id, at, hidden }: { id: string; at: string; hidden: boolean }) {
  const dom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const p = { x: 0, y: 0 };
    const above = rig.set?.spots[at]?.pos.clone();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = dom.current;
      if (!el) return;
      const spot = rig.set?.spots[at];
      if (!spot || !above) return void (el.style.visibility = "hidden");
      above.copy(spot.pos);
      above.y += 1.2;
      const front = worldToScreen(above, p);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const margin = Math.min(w, h) * 0.08;
      let x = front ? p.x : w - p.x;
      let y = front ? p.y : h;
      const cx = Math.min(w - margin, Math.max(margin, x));
      const cy = Math.min(h - margin, Math.max(margin, y));
      const off = !front || cx !== x || cy !== y;
      const turn = off ? Math.atan2(y - h / 2, x - w / 2) - Math.PI / 2 : 0;
      x = cx;
      y = cy;
      el.style.visibility = "visible";
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) rotate(${turn}rad)`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [at]);
  return (
    <div className={hidden ? "way gone" : "way"} ref={dom} data-hotspot={id} aria-hidden>
      <i />
    </div>
  );
}

function Answer() {
  const chapter = useGame((s) => s.chapter);
  const set = useGame((s) => s.set);
  const variant = useGame((s) => s.variant);
  const flags = useGame((s) => s.flags);
  const evidence = useGame((s) => s.evidence);
  const anomalies = useGame((s) => s.anomalies);
  const solved = useGame((s) => s.solved);
  const used = useGame((s) => s.used);
  const nearby = useGame((s) => s.nearby);
  const talking = useGame((s) => !!(s.dialogue || s.choice));

  useEffect(() => {
    const t = setTimeout(() => useUi.setState({ asked: null }), SHOWN_MS);
    return () => clearTimeout(t);
  }, []);

  useKeys(LAYER.screen, (e) => {
    if (e.code !== "Escape") return false;
    useUi.setState({ asked: null });
    return true;
  });

  const { objective, hotspot } = advise(CHAPTERS[chapter], set, { flags, evidence, anomalies, solved, used }, variant);
  return (
    <>
      <div className="whatnow pixel-frame" role="status">
        <div className="hud-label">{T.whatNow}</div>
        {objective && <p>{objective}</p>}
        {hotspot ? (
          // a label may be a name or half a sentence: quoted, it reads as either
          <p className="whatnow-where">
            {T.where}: {nearby === hotspot.id ? T.here : T.follow} <b>„{hotspot.label}”</b>
          </p>
        ) : (
          <p className="whatnow-where">{T.nowhere}</p>
        )}
        <small>
          <kbd>T</kbd>
          {T.whatNowClose}
        </small>
      </div>
      {/* in reach, the E prompt says it better */}
      {hotspot && !talking && <Arrow key={hotspot.id} id={hotspot.id} at={hotspot.at} hidden={nearby === hotspot.id} />}
    </>
  );
}

export function WhatNow() {
  const asked = useUi((s) => s.asked);
  const shown = useGame((s) => s.phase === "play" && !(s.puzzle || s.card || s.journalOpen || s.view));

  useKeys(LAYER.world, (e) => {
    if (e.code !== "KeyT" || useGame.getState().phase !== "play" || useGame.getState().puzzle) return false;
    if (!e.repeat) askWhatNow();
    return true;
  });

  return asked !== null && shown ? <Answer key={asked} /> : null;
}
