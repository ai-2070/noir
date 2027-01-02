/** A brass combination lock with the clue on a luggage tag. */
import { useRef, useState } from "react";
import type { PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { C } from "../../../engine/palette";
import { DrawnLock } from "../../anime/Art";
import { useAnime } from "../../anime/look";
import { Check } from "../Actions";
import { box, oval, PixelCanvas } from "../art";
import { useFrame, useKeys } from "../frame";
import { alphabetFor, checkLock, startWheels, wheelStep } from "../logic";

export function Lock({ def }: { def: Extract<PuzzleDef, { kind: "lock" }> }) {
  const { fail, say, win, solved, given } = useFrame();
  const alphabet = alphabetFor(def.code);
  const [own, setWheels] = useState(() => startWheels(def.code));
  const wheels = given ? [...def.code] : own;
  const row = useRef<HTMLDivElement>(null);
  const anime = useAnime();

  const focusWheel = (i: number) =>
    row.current?.querySelector<HTMLElement>(`[data-wheel="${Math.max(0, Math.min(def.code.length - 1, i))}"]`)?.focus();

  const set = (i: number, char: string) => {
    if (solved || given) return;
    sfx("tick");
    say(null);
    setWheels((w) => w.map((c, j) => (j === i ? char : c)));
  };
  const turn = (i: number, d: number) => set(i, wheelStep(alphabet, wheels[i], d));

  const attempt = () => {
    if (solved || given) return;
    if (checkLock(def.code, wheels)) {
      sfx("lock");
      win();
    } else fail(def.fail);
  };

  useKeys((e, focused) => {
    const at = focused?.dataset.wheel === undefined ? null : Number(focused.dataset.wheel);
    const char = e.key.toUpperCase();
    if (e.key.length === 1 && alphabet.includes(char)) {
      const i = at ?? 0;
      set(i, char);
      focusWheel(i + 1);
      return true;
    }
    if (at === null) return false;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      turn(at, e.key === "ArrowUp" ? 1 : -1);
      return true;
    }
    if (e.key === "Backspace") {
      focusWheel(at - 1);
      return true;
    }
    if (e.key === "Enter" || e.key === " ") {
      attempt();
      return true;
    }
    return false;
  });

  return (
    <div className="pz-lock">
      <div className="pz-lockbody">
        {anime ? (
          <DrawnLock open={solved || given} />
        ) : (
          <PixelCanvas
            w={64}
            h={50}
            paint={(ctx) => {
              const lift = solved || given ? 8 : 0;
              oval(ctx, C.grey4, 32, 24 - lift, 17, 19);
              oval(ctx, C.grey2, 34, 25 - lift, 13, 15);
              ctx.clearRect(21, 14 - lift, 23, 30);
              box(ctx, C.grey4, 15, 24 - lift, 6, 12);
              box(ctx, C.grey2, 44, 24 - lift, 5, solved || given ? 6 : 12);
              box(ctx, C.ink0, 7, 27, 50, 23);
              box(ctx, C.brass1, 8, 28, 48, 21);
              box(ctx, C.brass3, 8, 28, 48, 2);
              box(ctx, C.brass2, 8, 30, 30, 17);
              box(ctx, C.brass0, 8, 47, 48, 2);
              oval(ctx, C.ink1, 32, 36, 3, 3);
              box(ctx, C.ink1, 31, 38, 3, 6);
              for (const [x, y] of [
                [11, 32],
                [51, 32],
                [11, 44],
                [51, 44],
              ])
                box(ctx, C.brass3, x, y, 2, 2);
            }}
          />
        )}
        <div ref={row} className="pz-wheels">
          {wheels.map((c, i) => (
            // the drums never reorder, so the position is the identity
            // eslint-disable-next-line react/no-array-index-key
            <div key={i} className="pz-wheel">
              <button tabIndex={-1} className="pz-arrow" aria-label="fel" onClick={() => turn(i, 1)}>
                ▲
              </button>
              <div
                className="pz-drum"
                tabIndex={0}
                role="spinbutton"
                aria-label={`${i + 1}. tárcsa`}
                aria-valuetext={c}
                aria-valuenow={alphabet.indexOf(c)}
                data-wheel={i}
                data-autofocus={i === 0 || undefined}
                onWheel={(e) => turn(i, e.deltaY < 0 ? 1 : -1)}
              >
                <small>{wheelStep(alphabet, c, 1)}</small>
                <b>{c}</b>
                <small>{wheelStep(alphabet, c, -1)}</small>
              </div>
              <button tabIndex={-1} className="pz-arrow" aria-label="le" onClick={() => turn(i, -1)}>
                ▼
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="pz-tag pz-scroll">
        <p>{def.clue}</p>
      </div>
      <Check onClick={attempt}>Kinyitom</Check>
    </div>
  );
}
