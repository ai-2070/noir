/**
 * The author's menu of places (L), there only when the address ends in #explore or
 * #dev. It keeps its own save, so looking round never touches a real game.
 */
import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "../content/registry";
import { useGame } from "../core/game";
import { getSet } from "../sets/registry";
import { arriveAt, exploring, PLACES, VIEW_NAMES, type Place } from "./places";
import { isConfirm, LAYER, useKeys, vertical } from "./keys";
import { T } from "./text";

const ALL = PLACES.flatMap((g) => g.places);
const isAt = (p: Place, s: { chapter: string; set: string; variant: string }) =>
  p.chapter === s.chapter && p.set === s.set && (p.variant ?? "") === s.variant;

function visit(p: Place) {
  const there = arriveAt(
    p,
    (id) => CHAPTERS[id],
    (set, variant) => getSet(set, variant).spots,
  ) ?? { chapter: p.chapter, set: p.set, variant: p.variant ?? "", spawn: "default" };
  const g = useGame.getState();
  g.jump(p.chapter);
  useGame.setState({
    ...there,
    view: null,
    current: null,
    queue: [],
    dialogue: null,
    choice: null,
    puzzle: null,
    card: null,
    nearby: null,
    spawnSeq: useGame.getState().spawnSeq + 1,
  });
}

function Menu({ close }: { close: () => void }) {
  const chapter = useGame((s) => s.chapter);
  const set = useGame((s) => s.set);
  const variant = useGame((s) => s.variant);
  const playing = useGame((s) => s.phase === "play");
  const here = playing ? ALL.findIndex((p) => isAt(p, { chapter, set, variant })) : -1;
  const [at, setAt] = useState(Math.max(0, here));
  const chosen = useRef<HTMLButtonElement>(null);
  // braces: newer browsers return a promise here, which React would take for a cleanup
  useEffect(() => {
    chosen.current?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const go = (p: Place) => {
    close();
    visit(p);
  };
  useKeys(LAYER.help + 5, (e) => {
    const step = vertical(e);
    if (step) setAt((i) => (i + step + ALL.length) % ALL.length);
    else if (isConfirm(e)) go(ALL[at]!);
    else if (e.code === "Escape" || e.code === "KeyL") close();
    return true;
  });
  const views = playing ? Object.keys(getSet(set, variant).views ?? {}) : [];
  return (
    <div className="journal-veil help-veil" onClick={close}>
      <div
        className="help pixel-frame explore"
        role="dialog"
        aria-label={T.places}
        onClick={(e) => e.stopPropagation()}
      >
        {views.length > 0 && (
          <div className="explore-views">
            <span className="hud-label">{T.lookFrom}</span>
            {views.map((v) => (
              <button
                key={v}
                onClick={() => {
                  close();
                  useGame.setState({ view: v });
                }}
              >
                {VIEW_NAMES[v] ?? v}
              </button>
            ))}
          </div>
        )}
        <div className="explore-groups">
          {PLACES.map((g) => (
            <div key={g.group}>
              <div className="hud-label">{g.group}</div>
              <div className="rows">
                {g.places.map((p) => {
                  const i = ALL.indexOf(p);
                  return (
                    <button
                      key={i}
                      ref={i === at ? chosen : undefined}
                      className={i === at ? "row sel" : "row"}
                      onMouseEnter={() => setAt(i)}
                      onClick={() => go(p)}
                    >
                      <span className="row-label">
                        {p.name} <small>{i === here ? T.youAreHere : p.when}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Explorer() {
  const [open, setOpen] = useState(() => location.hash.startsWith("#explore"));
  const view = useGame((s) => (s.phase === "play" && !s.dialogue && !s.choice && !s.queue.length ? s.view : null));
  useKeys(LAYER.world + 5, (e) => {
    if (view && (e.code === "Escape" || isConfirm(e))) {
      useGame.setState({ view: null });
      return true;
    }
    if (e.code !== "KeyL" || useGame.getState().puzzle) return false;
    if (!e.repeat) setOpen(true);
    return true;
  });
  return (
    <>
      {open ? (
        <Menu close={() => setOpen(false)} />
      ) : (
        <button
          className="explore-open pixel-frame"
          onClick={() => (view ? useGame.setState({ view: null }) : setOpen(true))}
        >
          <kbd>{view ? "Esc" : "L"}</kbd>
          {view ? T.backDown : T.places}
        </button>
      )}
    </>
  );
}

export function Explore() {
  // the test robots open #dev too, and must see the game as it is
  return exploring() && !(navigator.webdriver && location.hash.startsWith("#dev")) ? <Explorer /> : null;
}
