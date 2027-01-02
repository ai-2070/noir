/** A picture, a crosshair and a magnifying glass. */
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useGame } from "../../../core/game";
import type { PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { C } from "../../../engine/palette";
import { DrawnLoupe, DrawnMarks } from "../../anime/Art";
import { useAnime } from "../../anime/look";
import { Actions } from "../Actions";
import { box, PixelCanvas } from "../art";
import { ARROWS, useFrame, useKeys } from "../frame";
import { hitTarget, patches, searchStep } from "../logic";

/** Side of the loupe's view, in picture texels, and its magnification. */
const LOUPE = 18;
const ZOOM = 3;
const NONE: number[] = [];

export function Search({ def }: { def: Extract<PuzzleDef, { kind: "search" }> }) {
  const { id, u, say, win, solved, given } = useFrame();
  const { width, height, targets } = def;
  const [cursor, setCursor] = useState(() => ({ x: width >> 1, y: height >> 1 }));
  // what has been found lives in the save; an older build may have had more targets
  const kept = useGame((s) => s.partial[id]) ?? NONE;
  const keep = useGame((s) => s.keepPart);
  const own = kept.filter((i) => i < targets.length);
  const found = given ? targets.map((_, i) => i) : own;
  const view = useRef<HTMLDivElement>(null);
  const loupe = useRef<HTMLCanvasElement>(null);
  const misses = useRef(0);
  const anime = useAnime();

  // the largest whole number of device pixels per texel that fits
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.max(1, Math.floor(Math.min((284 * u * dpr) / width, (136 * u * dpr) / height))) / dpr;
  const size = { width: width * scale, height: height * scale };
  const all = found.length === targets.length;

  const clamp = (x: number, y: number) => ({
    x: Math.max(0, Math.min(width - 1, Math.floor(x))),
    y: Math.max(0, Math.min(height - 1, Math.floor(y))),
  });

  const examine = (x: number, y: number) => {
    if (solved || all || given) return;
    const hit = hitTarget(targets, x, y, found);
    if (hit >= 0) {
      sfx("lock");
      keep(id, hit);
      say({ tone: "ok", text: targets[hit].found });
      if (found.length + 1 === targets.length) {
        requestAnimationFrame(() => document.querySelector<HTMLElement>(".pz-panel [data-next]")?.focus());
      }
      return;
    }
    const seen = hitTarget(targets, x, y);
    if (seen >= 0) return say({ tone: "ok", text: targets[seen].found });
    sfx("fail");
    const lines = ["Itt nincs semmi különös.", "Ez csak az, aminek látszik.", "Nézze meg jobban, de ne itt."];
    say({ tone: "info", text: lines[misses.current++ % lines.length] });
  };

  useKeys((e, focused) => {
    if (focused !== view.current) return false;
    const arrow = ARROWS[e.key];
    if (arrow) {
      const s = searchStep(targets) * (e.shiftKey ? 4 : 1);
      setCursor((c) => clamp(c.x + arrow[0] * s, c.y + arrow[1] * s));
      return true;
    }
    if (e.key === "Enter" || e.key === " " || e.code === "KeyE") {
      if (!e.repeat) examine(cursor.x, cursor.y);
      return true;
    }
    return false;
  });

  const at = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return clamp(((e.clientX - r.left) / r.width) * width, ((e.clientY - r.top) / r.height) * height);
  };

  // should the list ever have to scroll, keep what was just found in view
  useEffect(() => {
    if (own.length) document.querySelector(".pz-panel .pz-found li:last-child")?.scrollIntoView({ block: "nearest" });
  }, [own.length]);

  useEffect(() => {
    const ctx = loupe.current?.getContext("2d");
    const picture = view.current?.querySelector("canvas");
    if (!ctx || !picture) return;
    ctx.imageSmoothingEnabled = false;
    box(ctx, C.ink0, 0, 0, LOUPE * ZOOM, LOUPE * ZOOM);
    ctx.drawImage(picture, cursor.x - LOUPE / 2, cursor.y - LOUPE / 2, LOUPE, LOUPE, 0, 0, LOUPE * ZOOM, LOUPE * ZOOM);
  }, [cursor, all]);

  return (
    <div className="pz-search">
      <div
        ref={view}
        className="pz-view"
        style={size}
        tabIndex={0}
        role="application"
        aria-label="A kép"
        data-autofocus
        data-x={cursor.x}
        data-y={cursor.y}
        onPointerMove={(e) => setCursor(at(e))}
        onPointerDown={(e) => {
          const p = at(e);
          setCursor(p);
          examine(p.x, p.y);
        }}
      >
        <PixelCanvas
          w={width}
          h={height}
          style={size}
          paint={(ctx) => {
            try {
              def.paint(ctx);
            } catch (error) {
              console.error(error);
            }
          }}
        />
        {anime ? (
          <DrawnMarks
            w={width}
            h={height}
            style={size}
            spots={found.flatMap((i) => patches(targets[i]))}
            cursor={cursor}
          />
        ) : (
          <PixelCanvas
            w={width}
            h={height}
            style={size}
            className="pz-marks"
            paint={(ctx) => {
              for (const t of found.flatMap((i) => patches(targets[i]))) {
                for (const [color, o] of [
                  [C.ink0, 1],
                  [C.brass3, 0],
                ] as const) {
                  const x = t.x - 1 + o;
                  const y = t.y - 1 + o;
                  box(ctx, color, x, y, t.w + 2, 1);
                  box(ctx, color, x, y + t.h + 1, t.w + 2, 1);
                  box(ctx, color, x, y, 1, t.h + 2);
                  box(ctx, color, x + t.w + 1, y, 1, t.h + 2);
                }
              }
              const { x, y } = cursor;
              for (const [color, o] of [
                [C.ink0, 1],
                [C.light, 0],
              ] as const) {
                box(ctx, color, x - 5 + o, y + o, 4, 1);
                box(ctx, color, x + 2 + o, y + o, 4, 1);
                box(ctx, color, x + o, y - 5 + o, 1, 4);
                box(ctx, color, x + o, y + 2 + o, 1, 4);
              }
            }}
          />
        )}
      </div>
      <aside className="pz-side">
        {/* the glass takes what room the list leaves; with everything found it is put away */}
        {!all && (
          <div className="pz-glass">
            <div className="pz-loupe">
              {anime ? (
                <DrawnLoupe view={view} cursor={cursor} width={width} span={LOUPE} />
              ) : (
                <canvas ref={loupe} width={LOUPE * ZOOM} height={LOUPE * ZOOM} className="pz-pix" />
              )}
            </div>
          </div>
        )}
        <div className="pz-count">
          Megtalálva: {found.length} / {targets.length}
        </div>
        <ul className="pz-found pz-scroll">
          {found.map((i) => (
            <li key={i}>{targets[i].found}</li>
          ))}
        </ul>
      </aside>
      {all && (
        <Actions>
          <button className="pz-btn" data-next data-check onClick={win}>
            {given ? "Tovább" : "Megvan mind – tovább"}
          </button>
        </Actions>
      )}
    </div>
  );
}
