/** A street plan and someone's directions. The goal is not marked: that is the puzzle. */
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { C } from "../../../engine/palette";
import { drawPixelText } from "../../../engine/pixelFont";
import { DrawnTown } from "../../anime/Art";
import { useAnime } from "../../anime/look";
import { Actions, Check } from "../Actions";
import { box, oval, PixelCanvas } from "../art";
import { useFrame, useKeys } from "../frame";
import { checkRoute, DIRS, parseTown, pathTo, random, step, type Cell, type Dir, type Town } from "../logic";
import { Paper } from "../Paper";

const KEYS: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};
const MARKS = [C.red3, C.green3, C.blue2, C.dusk0, C.brass1, C.wood5, C.red2, C.blue1];

export function Route({ def }: { def: Extract<PuzzleDef, { kind: "route" }> }) {
  const { fail, say, win, solved, given } = useFrame();
  const [town] = useState(() => parseTown(def.grid));
  const [own, setWalk] = useState<{ at: Cell; facing: Dir; trail: Cell[] }>(() => ({
    at: town.start,
    facing: "up",
    trail: [],
  }));
  // no trail for a given answer: the shortest way need not be the one described
  const walk = given ? { at: town.goal, facing: own.facing, trail: [] } : own;
  const [queue, setQueue] = useState<Cell[]>([]);
  const map = useRef<HTMLDivElement>(null);
  // as large as the map area allows; odd sizes keep the walker centred
  const fit = Math.floor(Math.min(256 / town.w, 128 / town.h));
  const cell = Math.max(5, Math.min(17, fit % 2 ? fit : fit - 1));
  const names = Object.entries(def.landmarks);
  const anime = useAnime();

  const to = (next: Cell) => {
    sfx("footstep");
    say(null);
    setWalk((w) => {
      const facing = next.x > w.at.x ? "right" : next.x < w.at.x ? "left" : next.y > w.at.y ? "down" : "up";
      return { at: next, facing, trail: [...w.trail, w.at].slice(-80) };
    });
  };

  // click-to-walk takes its steps one at a time
  useEffect(() => {
    if (!queue.length) return;
    const t = setTimeout(() => {
      to(queue[0]);
      setQueue((q) => q.slice(1));
    }, 70);
    return () => clearTimeout(t);
  });

  const restart = () => {
    if (given) return;
    sfx("page");
    setQueue([]);
    say(null);
    setWalk({ at: town.start, facing: "up", trail: [] });
    map.current?.focus();
  };

  const arrive = () => {
    if (solved || queue.length) return;
    if (checkRoute(town, walk.at)) win();
    else fail("Nem ez az a hely. Olvassa el újra az útbaigazítást, és induljon el még egyszer.");
  };

  useKeys((e, focused) => {
    if (e.key.toLowerCase() === "r") {
      restart();
      return true;
    }
    if (focused !== map.current || solved || given) return false;
    const dir = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
    if (dir) {
      setQueue([]);
      const next = step(town, walk.at, dir);
      if (next) to(next);
      else setWalk((w) => ({ ...w, facing: dir }));
      return true;
    }
    if (e.key === "Enter" || e.key === " " || e.code === "KeyE") {
      if (!e.repeat) arrive();
      return true;
    }
    return false;
  });

  const click = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const target = {
      x: Math.floor(((e.clientX - r.left) / r.width) * town.w),
      y: Math.floor(((e.clientY - r.top) / r.height) * town.h),
    };
    const path = given ? null : pathTo(town, walk.at, target);
    if (path) setQueue(path);
  };

  const here = def.landmarks[town.grid[walk.at.y]?.[walk.at.x] ?? ""];

  return (
    <div className="pz-route">
      <div className="pz-mapwrap">
        <div
          ref={map}
          className="pz-map"
          tabIndex={0}
          role="application"
          aria-label="Térkép"
          data-autofocus
          data-x={walk.at.x}
          data-y={walk.at.y}
          onClick={click}
        >
          {anime ? (
            <DrawnTown
              town={town}
              letters={Object.keys(def.landmarks)}
              cell={cell}
              at={walk.at}
              facing={walk.facing}
              trail={walk.trail}
              found={given}
            />
          ) : (
            <PixelCanvas
              w={town.w * cell}
              h={town.h * cell}
              paint={(ctx) => {
                paintTown(ctx, town, cell, def.landmarks);
                for (const t of walk.trail) box(ctx, C.wood6, t.x * cell + (cell >> 1), t.y * cell + (cell >> 1), 1, 1);
                if (given) paintAnswer(ctx, walk.at, cell);
                paintWalker(ctx, walk.at, walk.facing, cell);
              }}
            />
          )}
        </div>
        <div className="pz-compass">▲ É{here ? ` · Itt: ${here}` : ""}</div>
      </div>
      <aside className="pz-side">
        <div className="pz-scroll pz-directions">
          <Paper style="paper" title="Útbaigazítás">
            <p>{def.directions}</p>
          </Paper>
        </div>
        <ul className="pz-legend">
          {names.map(([letter, name], i) => (
            <li key={letter}>
              <span style={{ background: MARKS[i % MARKS.length] }}>{letter}</span>
              {name}
            </li>
          ))}
        </ul>
      </aside>
      {!given && (
        <Actions>
          <button className="pz-btn quiet" data-restart onClick={restart}>
            <kbd>R</kbd>Elölről
          </button>
        </Actions>
      )}
      <Check onClick={arrive}>Itt van</Check>
    </div>
  );
}

function paintTown(ctx: CanvasRenderingContext2D, town: Town, cell: number, landmarks: Record<string, string>) {
  const r = random(7);
  const letters = Object.keys(landmarks);
  for (let y = 0; y < town.h; y++) {
    for (let x = 0; x < town.w; x++) {
      const px = x * cell;
      const py = y * cell;
      const c = town.grid[y][x] ?? "#";
      if (c === "#") {
        // rooftops: ridge, two slopes, and a shadowed eave where a street runs below
        const roof = r();
        const [lit, dark] = roof < 0.55 ? [C.red2, C.red1] : roof < 0.8 ? [C.wood3, C.wood2] : [C.ink5, C.ink4];
        box(ctx, lit, px, py, cell, cell >> 1);
        box(ctx, dark, px, py + (cell >> 1), cell, cell - (cell >> 1));
        box(ctx, C.ink1, px + cell - 1, py, 1, cell);
        if (town.grid[y + 1]?.[x] !== undefined && town.grid[y + 1][x] !== "#")
          box(ctx, C.ink0, px, py + cell - 2, cell, 2);
        continue;
      }
      box(ctx, C.grey1, px, py, cell, cell);
      for (let i = 0; i < cell; i++)
        box(ctx, r() < 0.6 ? C.grey2 : C.grey0, px + r() * (cell - 1), py + r() * cell, 2, 1);
      const mark = letters.indexOf(c);
      if (mark >= 0) {
        box(ctx, C.ink0, px, py, cell, cell);
        box(ctx, MARKS[mark % MARKS.length], px + 1, py + 1, cell - 2, cell - 2);
        if (cell >= 7) drawPixelText(ctx, c, px + (cell >> 1) - 1, py + (cell >> 1) - 2, C.light);
      }
      if (c === "S") {
        box(ctx, C.brass2, px + 1, py + 1, cell - 2, 1);
        box(ctx, C.brass2, px + 1, py + cell - 2, cell - 2, 1);
        box(ctx, C.brass2, px + 1, py + 1, 1, cell - 2);
        box(ctx, C.brass2, px + cell - 2, py + 1, 1, cell - 2);
      }
    }
  }
}

/** A lit frame round the place the directions lead to. */
function paintAnswer(ctx: CanvasRenderingContext2D, at: Cell, cell: number) {
  const x = at.x * cell - 2;
  const y = at.y * cell - 2;
  const size = cell + 4;
  for (const [color, o] of [
    [C.ink0, 1],
    [C.brass3, 0],
  ] as const) {
    box(ctx, color, x + o, y + o, size, 1);
    box(ctx, color, x + o, y + size - 1 + o, size, 1);
    box(ctx, color, x + o, y + o, 1, size);
    box(ctx, color, x + size - 1 + o, y + o, 1, size);
  }
}

/** A hat seen from above, with a lit arrow for the way he faces. */
function paintWalker(ctx: CanvasRenderingContext2D, at: Cell, facing: Dir, cell: number) {
  const cx = at.x * cell + (cell >> 1);
  const cy = at.y * cell + (cell >> 1);
  const rad = Math.max(2, (cell >> 1) - 1);
  oval(ctx, C.ink0, cx, cy, rad, rad);
  oval(ctx, C.wood7, cx, cy, rad - 1, rad - 1);
  oval(ctx, C.wood2, cx, cy, Math.max(1, rad - 3), Math.max(1, rad - 3));
  const [dx, dy] = DIRS[facing];
  box(ctx, C.light, cx + dx * rad - (dy ? 1 : 0), cy + dy * rad - (dx ? 1 : 0), dy ? 3 : 1, dx ? 3 : 1);
  box(ctx, C.light, cx + dx * (rad + 1), cy + dy * (rad + 1), 1, 1);
}
