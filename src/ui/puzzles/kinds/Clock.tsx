/** A pocket watch to be set: drag the hands, or turn the two little drums. */
import { useRef, useState, type PointerEvent } from "react";
import type { PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { C } from "../../../engine/palette";
import { drawPixelText } from "../../../engine/pixelFont";
import { DrawnWatch } from "../../anime/Art";
import { useAnime } from "../../anime/look";
import { Check } from "../Actions";
import { box, line, oval, PixelCanvas } from "../art";
import { useFrame, useKeys } from "../frame";
import {
  checkClock,
  DIGIT_WAIT,
  dragHour,
  dragMinute,
  formatTime,
  handAngle,
  parseTime,
  turnHour,
  turnMinute,
  typeDigit,
} from "../logic";

const SIZE = 128;
const MID = 64;

export function Clock({ def }: { def: Extract<PuzzleDef, { kind: "clock" }> }) {
  const { fail, say, win, solved, given } = useFrame();
  const [own, setTime] = useState(() => parseTime(def.start));
  // once it is right, the drums read the answer as the story writes it (21:03, not 9:03)
  const time = given || solved ? parseTime(def.answer) : own;
  const grabbed = useRef<"hour" | "minute" | null>(null);
  const typed = useRef<{ field: string; digit: string; at: number }>({ field: "", digit: "", at: 0 });
  const drums = useRef<Partial<Record<"hour" | "minute", HTMLDivElement | null>>>({});
  const [hh, mm] = formatTime(time).split(":");
  const anime = useAnime();

  const change = (next: (t: number) => number) => {
    if (solved || given) return;
    say(null);
    setTime((t) => {
      const n = next(t);
      if (n !== t) sfx("tick");
      return n;
    });
  };
  const turn = (field: string, d: number) => change((t) => (field === "hour" ? turnHour(t, d) : turnMinute(t, d)));

  const attempt = () => {
    if (solved || given) return;
    if (checkClock(def.answer, time)) win();
    else fail(def.fail);
  };

  const type = (field: "hour" | "minute", digit: string) => {
    const prev = typed.current;
    const waiting = prev.field === field && performance.now() - prev.at < DIGIT_WAIT ? prev.digit : "";
    const { value, pending, done } = typeDigit(field, waiting, digit);
    typed.current = { field, digit: pending, at: performance.now() };
    change((t) => (field === "hour" ? turnHour(t, value - Math.floor(t / 60)) : turnMinute(t, value - (t % 60))));
    if (field === "hour" && done) drums.current.minute?.focus();
  };

  useKeys((e, focused) => {
    const field = focused?.dataset.field as "hour" | "minute" | undefined;
    if (/^\d$/.test(e.key)) {
      if (solved || given) return false;
      // with nothing chosen (after a click beside the drums) typing starts at the hour
      if (!field) drums.current.hour?.focus();
      type(field ?? "hour", e.key);
      return true;
    }
    if (!field) return false;
    typed.current.digit = "";
    if (e.key === ":" || e.key === ".") {
      drums.current.minute?.focus();
      return true;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "PageUp" || e.key === "PageDown") {
      const big = e.key.startsWith("Page") || e.shiftKey;
      turn(field, (e.key.endsWith("Up") ? 1 : -1) * (big && field === "minute" ? 10 : 1));
      return true;
    }
    if (e.key === "Enter" || e.key === " ") {
      attempt();
      return true;
    }
    return false;
  });

  const point = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - r.left) / r.width) * SIZE - MID;
    const dy = ((e.clientY - r.top) / r.height) * SIZE - MID;
    return { angle: handAngle(dx, dy), far: Math.hypot(dx, dy) };
  };
  const drag = (e: PointerEvent) => {
    const hand = grabbed.current;
    if (!hand) return;
    const { angle } = point(e);
    change((t) => (hand === "hour" ? dragHour(t, angle) : dragMinute(t, angle)));
  };

  return (
    <div className="pz-clock">
      <div
        className="pz-watch"
        onPointerDown={(e) => {
          e.preventDefault();
          typed.current.digit = "";
          e.currentTarget.setPointerCapture(e.pointerId);
          grabbed.current = point(e).far < 34 ? "hour" : "minute";
          drag(e);
        }}
        onPointerMove={drag}
        onPointerUp={() => (grabbed.current = null)}
        onPointerCancel={() => (grabbed.current = null)}
      >
        {anime ? <DrawnWatch time={time} /> : <PixelCanvas w={SIZE} h={SIZE} paint={(ctx) => paintWatch(ctx, time)} />}
      </div>
      <div className="pz-setting">
        <p className="pz-question pz-scroll">{def.question}</p>
        <div className="pz-wheels">
          {(["hour", "minute"] as const).map((field) => (
            <div key={field} className="pz-wheel">
              <button tabIndex={-1} className="pz-arrow" aria-label="fel" onClick={() => turn(field, 1)}>
                ▲
              </button>
              <div
                ref={(el) => {
                  drums.current[field] = el;
                }}
                className="pz-drum wide"
                onPointerDown={() => (typed.current.digit = "")}
                tabIndex={0}
                role="spinbutton"
                aria-label={field === "hour" ? "óra" : "perc"}
                aria-valuenow={Number(field === "hour" ? hh : mm)}
                data-field={field}
                data-autofocus={field === "hour" || undefined}
                onWheel={(e) => turn(field, e.deltaY < 0 ? 1 : -1)}
              >
                <b>{field === "hour" ? hh : mm}</b>
              </div>
              <button tabIndex={-1} className="pz-arrow" aria-label="le" onClick={() => turn(field, -1)}>
                ▼
              </button>
              <span>{field === "hour" ? "óra" : "perc"}</span>
            </div>
          ))}
        </div>
      </div>
      <Check onClick={attempt}>Beállítottam</Check>
    </div>
  );
}

function paintWatch(ctx: CanvasRenderingContext2D, time: number) {
  // crown and bow
  oval(ctx, C.brass1, MID, 7, 8, 6);
  oval(ctx, C.ink1, MID, 7, 4, 3);
  box(ctx, C.brass2, MID - 4, 9, 9, 6);
  oval(ctx, C.ink0, MID, MID + 2, 60, 60);
  oval(ctx, C.brass1, MID, MID, 59, 59);
  oval(ctx, C.brass3, MID - 2, MID - 2, 56, 56);
  oval(ctx, C.brass2, MID, MID, 55, 55);
  oval(ctx, C.brass0, MID, MID, 52, 52);
  oval(ctx, C.grey6, MID, MID, 50, 50);
  const polar = (deg: number, r: number): [number, number] => [
    MID + Math.sin((deg * Math.PI) / 180) * r,
    MID - Math.cos((deg * Math.PI) / 180) * r,
  ];
  for (let i = 0; i < 60; i++) {
    const [x0, y0] = polar(i * 6, 48);
    const [x1, y1] = polar(i * 6, i % 5 ? 47 : 44);
    line(ctx, i % 5 ? C.grey3 : C.ink2, x0, y0, x1, y1);
  }
  for (let n = 1; n <= 12; n++) {
    const [x, y] = polar(n * 30, 38);
    const s = String(n);
    drawPixelText(ctx, s, x - (s.length * 4 - 1) / 2, y - 2, C.ink2);
  }
  const hour = polar((time % 720) / 2, 25);
  const minute = polar((time % 60) * 6, 42);
  line(ctx, C.grey4, MID, MID + 1, hour[0], hour[1] + 2, 3);
  line(ctx, C.ink1, MID - 1, MID - 1, hour[0] - 1, hour[1] - 1, 3);
  line(ctx, C.grey4, MID + 1, MID + 2, minute[0] + 1, minute[1] + 2);
  line(ctx, C.red3, MID - 1, MID, minute[0] - 1, minute[1], 2);
  oval(ctx, C.ink1, MID, MID, 3, 3);
  oval(ctx, C.brass3, MID, MID, 1, 1);
}
