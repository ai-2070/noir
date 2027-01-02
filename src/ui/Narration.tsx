/** The bottom bar: spoken and narrated lines, and the choices that answer them. */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { NAMES } from "../content/cast";
import { CHAPTERS } from "../content/registry";
import { useGame } from "../core/game";
import { askedKey, walkSteps } from "../core/store";
import type { CharacterId, Choice } from "../core/types";
import { sfx } from "../engine/audio";
import { isAnime } from "../engine/look";
import { rig } from "../engine/rig";
import { useAnime } from "./anime/look";
import { digit, isConfirm, LAYER, reducedMotion, useKeys, vertical } from "./keys";
import { portrait, PORTRAIT_H, PORTRAIT_W } from "./portrait";
import { CPS, useSettings } from "./settings";
import { addLine, useFacts, useUi } from "./state";
import { T } from "./text";
import { advanceThrough } from "./transition";

/**
 * One click, one step: the second half of a double click must not carry off the
 * line the first half brought up.
 */
const CLICK_MS = 300;
const DOUBLE_MS = 500;
let clickedAt = -Infinity;

/** Tells the camera what the box and the case card cover, so it can keep people clear of them. */
function useCovers() {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // in the anime look the case card steps aside while there is talk
    const card = isAnime() ? undefined : document.querySelector(".hud-card")?.getBoundingClientRect();
    rig.covered = {
      text: box.current?.getBoundingClientRect().top ?? Infinity,
      cardRight: card?.right ?? 0,
      cardBottom: card?.bottom ?? 0,
    };
  }, []);
  return box;
}

function Line({ who, name, text }: { who?: CharacterId; name?: string; text: string }) {
  const cps = CPS[useSettings((s) => s.speed)];
  const [typed, setShown] = useState(() => (reducedMotion() ? text.length : 0));
  const box = useCovers();
  // the anime look has the speaker standing behind the box: left for the player's own figure, else right
  const anime = useAnime();
  const mine = useGame((s) => who === CHAPTERS[s.chapter].player);
  const side = who ? (mine ? "left" : "right") : "none";
  const [face] = useState(() => (who && !anime ? portrait(who) : null));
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
      <div
        ref={box}
        className="dialogue"
        data-side={anime ? side : undefined}
        role="dialog"
        aria-live="polite"
        onClick={click}
      >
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
  // a line in the other look is another box: made anew, and measured anew for the camera
  const anime = useAnime();
  return d && !recap ? <Line key={anime ? `a${d.key}` : d.key} who={d.who} name={d.name} text={d.text} /> : null;
}

/** Leads back to the question it was asked from. */
const returns = (c: Choice) => [...walkSteps(c.steps)].some((s) => typeof s === "object" && "goto" in s);

function ChoiceList({ options, prompt }: { options: Choice[]; prompt?: string }) {
  const box = useCovers();
  const anime = useAnime();
  const [sel, setSel] = useState(0);
  const chapter = useGame((s) => CHAPTERS[s.chapter]);
  const facts = useFacts();
  // a way out is never ticked: an answer that does nothing, or the one in a round of
  // questions that does not come back to it
  const round = options.some(returns);
  const asked = (c: Choice) =>
    c.steps.length > 0 && (!round || returns(c)) && facts.used.includes(askedKey(chapter, c, facts));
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
    <div ref={box} className="dialogue choices" role="dialog">
      {prompt && <p className="choice-prompt">{prompt}</p>}
      <ul>
        {options.map((o, i) => (
          <li key={o.label} style={anime ? ({ "--i": i } as CSSProperties) : undefined}>
            <button
              tabIndex={-1}
              className={`choice${i === sel ? " sel" : ""}${asked(o) ? " asked" : ""}`}
              onMouseDown={(e) => e.preventDefault()}
              onPointerMove={() => setSel(i)}
              // longer than a slow double click on the line before
              onClick={() => pick(i, 600)}
            >
              <kbd>{i + 1}</kbd>
              {o.label}
              {asked(o) && <i className="tick" role="img" aria-label={T.asked} />}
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
  const anime = useAnime();
  if (!c || recap) return null;
  return (
    <ChoiceList
      key={`${c.options.map((o) => o.label).join("|")}${anime ? "|a" : ""}`}
      options={c.options}
      prompt={c.prompt}
    />
  );
}
