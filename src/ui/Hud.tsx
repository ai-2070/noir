/** In-world prompts and markers, notices, the key hints and the help card. */
import { useEffect, useRef, useState } from "react";
import { ANOMALIES } from "../content/canon";
import { CHAPTERS } from "../content/registry";
import { activeHotspots } from "../core/conditions";
import { useGame } from "../core/game";
import { isBusy, type Fx } from "../core/store";
import { rig, worldToScreen } from "../engine/rig";
import { LAYER, useKeys } from "./keys";
import { useUi } from "./state";
import { T } from "./text";
import { advanceThrough } from "./transition";

/** How far away a hotspot starts to glint. */
const GLINT = 8.5;

/** Snap a CSS length to the art-pixel grid so UI and scene share pixels. */
function snapper() {
  const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--px")) || 1;
  return (v: number) => Math.round(v / px) * px;
}

/** The key cap over the hotspot in reach, and a faint pixel over the others nearby. */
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
  const dom = useRef(new Map<string, HTMLDivElement>());

  const list =
    phase === "play" && !quiet
      ? activeHotspots(CHAPTERS[chapter], set, { flags, evidence, anomalies, solved, used })
      : [];

  useEffect(() => {
    let raf = 0;
    const p = { x: 0, y: 0 };
    const tick = () => {
      const snap = snapper();
      const near = list.find((h) => h.id === nearby);
      for (const h of list) {
        const el = dom.current.get(h.id);
        if (!el) continue;
        const spot = rig.set?.spots[h.at];
        const d = spot ? Math.hypot(spot.pos.x - rig.target.x, spot.pos.z - rig.target.z) : Infinity;
        const prompt = h.id === nearby;
        const show = !!spot && (prompt || (d < GLINT && h.at !== near?.at)) && worldToScreen(spot.pos, p);
        el.style.visibility = show ? "visible" : "hidden";
        if (!show) continue;
        el.style.transform = `translate(${snap(p.x)}px, ${snap(p.y)}px)`;
        el.style.opacity = prompt || d < GLINT * 0.6 ? "1" : "0.55";
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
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
          className={h.id === nearby ? "prompt" : "glint"}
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
  if (phase === "title") return null;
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

/** Says what an effect or zoom key just did, then gets out of the way. */
function useFxNote() {
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const say = (text: string) => {
      setNote(text);
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), 2000);
    };
    const stop = useGame.subscribe((s, prev) => {
      for (const [k] of FX) if (s.fx[k] !== prev.fx[k]) say(`${T.fx[k]}: ${s.fx[k] ? T.on : T.off}`);
      if (s.pixelScale !== prev.pixelScale && s.pixelScale !== null) say(`${T.zoom}: ${s.pixelScale}×`);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, []);
  return note;
}

export function Corner() {
  const phase = useGame((s) => s.phase);
  const muted = useGame((s) => s.muted);
  const busy = useGame((s) => !!(s.puzzle || s.card));
  const note = useFxNote();
  if (phase === "end") return null;
  return (
    <div className={busy ? "corner busy" : "corner"}>
      {note && <div className="corner-note">{note}</div>}
      {muted && (
        <div className="corner-muted">
          <span className="speaker-icon" aria-hidden />
          {T.muted}
        </div>
      )}
      <div className="corner-keys">
        {phase === "play" && (
          <span>
            <kbd>J</kbd>
            {T.file}
          </span>
        )}
        <span>
          <kbd>H</kbd>
          {T.help}
        </span>
      </div>
    </div>
  );
}

function HelpCard() {
  const fx = useGame((s) => s.fx);
  const scale = useGame((s) => s.activeScale);
  const close = () => useUi.setState({ help: false });

  useKeys(LAYER.help, (e) => {
    // the picture keys stay live, so their effect can be tried from here
    if (/^(Digit[1-4]|Bracket(Left|Right)|KeyM)$/.test(e.code)) return false;
    if (!e.repeat && ["KeyH", "Escape", "Enter", "Space", "KeyE"].includes(e.code)) close();
    return true;
  });

  return (
    <div className="journal-veil help-veil" onClick={close}>
      <div className="help pixel-frame" role="dialog" aria-label={T.controls}>
        <div className="journal-title">{T.controls}</div>
        <dl>
          {T.keys.map(([key, what]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
        <div className="hud-label">{T.picture}</div>
        <dl>
          {FX.map(([k, key]) => (
            <div key={k}>
              <dt>{key}</dt>
              <dd>
                {T.fx[k]}: {fx[k] ? T.on : T.off}
              </dd>
            </div>
          ))}
          <div>
            <dt>+ −</dt>
            <dd>
              {T.zoom}: {scale}×
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export function Help() {
  const help = useUi((s) => s.help);
  useKeys(LAYER.world, (e) => {
    // a puzzle may want the letter for itself
    if (e.code !== "KeyH" || useGame.getState().puzzle) return false;
    if (!e.repeat) useUi.setState({ help: true });
    return true;
  });
  return help ? <HelpCard /> : null;
}
