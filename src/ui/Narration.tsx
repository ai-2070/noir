/** The bottom bar: spoken and narrated lines, and the choices that answer them. */
import { useEffect, useRef, useState } from "react";
import { NAMES } from "../content/cast";
import { CHAPTERS } from "../content/registry";
import { useGame } from "../core/game";
import type { CharacterId, Choice } from "../core/types";
import { sfx } from "../engine/audio";
import { digit, isConfirm, LAYER, reducedMotion, useKeys, vertical } from "./keys";
import { portrait, PORTRAIT_H, PORTRAIT_W } from "./portrait";
import { CPS, useSettings } from "./settings";
import { addLine, useUi } from "./state";
import { advanceThrough } from "./transition";

/**
 * One click, one step: the second half of a double click must not carry off the
 * line the first half brought up.
 */
const CLICK_MS = 300;
const DOUBLE_MS = 500;
let clickedAt = -Infinity;

function Line({ who, name, text }: { who?: CharacterId; name?: string; text: string }) {
  const cps = CPS[useSettings((s) => s.speed)];
  const [typed, setShown] = useState(() => (reducedMotion() ? text.length : 0));
  const [face] = useState(() => (who ? portrait(who) : null));
  const shown = cps === Infinity ? text.length : typed;
  const done = shown >= text.length;

  useEffect(() => {
    if (done) return;
    const start = performance.now();
    let last = 0;
    const id = setInterval(() => {
      const n = Math.min(text.length, Math.floor(((performance.now() - start) * cps) / 1000));
      // one soft key stroke for every few letters
      if (n - last >= 4 && text[n - 1] !== " " && !useGame.getState().journalOpen) {
        last = n;
        sfx("tick");
      }
      setShown((s) => Math.max(s, n));
    }, 1000 / cps);
    return () => clearInterval(id);
  }, [done, text, cps]);

  const next = () => {
    if (!done) return setShown(text.length);
    const g = useGame.getState();
    advanceThrough(g.queue, g.advance);
  };

  useKeys(LAYER.story, (e) => {
    if (!isConfirm(e)) return false;
    if (!e.repeat) next();
    return true;
  });

  const click = (e: React.MouseEvent) => {
    if (e.timeStamp - clickedAt < (e.detail > 1 ? DOUBLE_MS : CLICK_MS)) return;
    clickedAt = e.timeStamp;
    next();
  };

  return (
    <>
      {/* anywhere will do: a room that ignores the click looks frozen */}
      <div className="dialogue-catch" onClick={click} />
      <div className="dialogue" role="dialog" aria-live="polite" onClick={click}>
        {face && (
          <img
            className="portrait"
            src={face}
            alt=""
            style={{ width: `calc(var(--ui) * ${PORTRAIT_W})`, height: `calc(var(--ui) * ${PORTRAIT_H})` }}
          />
        )}
        <div className="dialogue-body">
          {who && <div className="speaker">{name ?? NAMES[who]}</div>}
          <p className={who ? "spoken" : "narration"}>
            {text.slice(0, shown)}
            <span className="ghost">{text.slice(shown)}</span>
          </p>
        </div>
        <span className={done ? "more on" : "more"} aria-hidden />
      </div>
    </>
  );
}

export function Dialogue() {
  const d = useGame((s) => s.dialogue);
  // the line waits until the recap over it is closed
  const recap = useUi((s) => s.recap);
  return d && !recap ? <Line key={d.key} who={d.who} name={d.name} text={d.text} /> : null;
}

function ChoiceList({ options, prompt }: { options: Choice[]; prompt?: string }) {
  const [sel, setSel] = useState(0);
  // a key mashed to get through the last line must not pick an answer
  const since = useRef(0);
  useEffect(() => {
    since.current = performance.now();
  }, []);

  const pick = (i: number, settle = 450) => {
    const c = options[i];
    if (!c || performance.now() - since.current < settle) return;
    const g = useGame.getState();
    addLine({ who: CHAPTERS[g.chapter].player, text: c.label, picked: true });
    advanceThrough([...c.steps, ...g.queue], () => g.choose(i));
  };

  useKeys(LAYER.story, (e) => {
    const n = digit(e);
    const v = vertical(e);
    if (v) setSel((s) => (s + v + options.length) % options.length);
    else if (n >= 0) {
      if (!e.repeat) pick(n);
    } else if (isConfirm(e)) {
      if (!e.repeat) pick(sel);
    } else return false;
    return true;
  });

  return (
    <div className="dialogue choices" role="dialog">
      {prompt && <p className="choice-prompt">{prompt}</p>}
      <ul>
        {options.map((o, i) => (
          <li key={o.label}>
            <button
              tabIndex={-1}
              className={i === sel ? "choice sel" : "choice"}
              onMouseDown={(e) => e.preventDefault()}
              onPointerMove={() => setSel(i)}
              // longer than a slow double click on the line before
              onClick={() => pick(i, 600)}
            >
              <kbd>{i + 1}</kbd>
              {o.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Choices() {
  const c = useGame((s) => s.choice);
  const recap = useUi((s) => s.recap);
  if (!c || recap) return null;
  return <ChoiceList key={c.options.map((o) => o.label).join("|")} options={c.options} prompt={c.prompt} />;
}
