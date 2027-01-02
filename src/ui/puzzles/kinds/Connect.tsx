/** Index cards on a cork board, joined with red thread. */
import { useLayoutEffect, useRef, useState } from "react";
import type { PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { C } from "../../../engine/palette";
import { DrawnThreads } from "../../anime/Art";
import { useAnime } from "../../anime/look";
import { Check } from "../Actions";
import { box, line, PixelCanvas } from "../art";
import { useFrame, useKeys } from "../frame";
import { checkConnect, link, random, rightOrder, seedOf, unlink, type Links } from "../logic";

type Side = "l" | "r";
type Pin = [number, number];
interface Board {
  w: number;
  h: number;
  left: Pin[];
  right: Pin[];
}

export function Connect({ def }: { def: Extract<PuzzleDef, { kind: "connect" }> }) {
  const { id, u, fail, say, win, solved, given } = useFrame();
  const [own, setLinks] = useState<Links>({});
  const links: Links = given ? Object.fromEntries(def.pairs.map((r, l) => [l, r])) : own;
  const [picked, setPicked] = useState<{ side: Side; i: number } | null>(null);
  const [rights] = useState(() => rightOrder(def.right.length, def.pairs, seedOf(id)));
  const [board, setBoard] = useState<Board | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const anime = useAnime();

  // where each card's pin sits, in puzzle art pixels
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = Math.floor(el.clientWidth / u);
      const h = Math.floor(el.scrollHeight / u);
      // rects, not offsets: each column is its own offset parent
      const origin = el.getBoundingClientRect();
      const pins = (side: Side, count: number) =>
        Array.from({ length: count }, (_, i): Pin => {
          const card = el.querySelector<HTMLElement>(`[data-${side}="${i}"]`);
          if (!card) return [0, 0];
          const r = card.getBoundingClientRect();
          const x = (side === "l" ? r.right : r.left) - origin.left;
          return [Math.round(x / u), Math.round((r.top + r.height / 2 - origin.top) / u)];
        });
      setBoard({ w, h, left: pins("l", def.left.length), right: pins("r", def.right.length) });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    void document.fonts.ready.then(measure);
    return () => watch.disconnect();
  }, [u, def]);

  const partnerOfRight = (r: number) => Object.keys(links).find((l) => links[Number(l)] === r);

  const click = (side: Side, i: number) => {
    if (solved || given) return;
    say(null);
    if (picked && picked.side !== side) {
      const [l, r] = side === "r" ? [picked.i, i] : [i, picked.i];
      sfx("lock");
      const next = link(links, l, r);
      setLinks(next);
      setPicked(null);
      // carry on with the next loose card
      const loose = def.left.findIndex((_, k) => next[k] === undefined);
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(loose < 0 ? ".pz-panel [data-check]" : `.pz-panel [data-l="${loose}"]`)
          ?.focus(),
      );
      return;
    }
    sfx("click");
    if (picked?.i === i) {
      const l = side === "l" ? i : partnerOfRight(i);
      if (l !== undefined) setLinks(unlink(links, Number(l)));
      setPicked(null);
    } else {
      setPicked({ side, i });
      // jump across the board, so the keyboard needs one press fewer
      const other = side === "l" ? "r" : "l";
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>(`.pz-panel [data-${other}="${side === "l" ? rights[0] : 0}"]`)?.focus(),
      );
    }
  };

  useKeys((e, focused) => {
    if (e.key === "Escape" && picked) {
      setPicked(null);
      return true;
    }
    if (given || (e.key !== "Delete" && e.key !== "Backspace")) return false;
    const l = focused?.dataset.l ?? (focused?.dataset.r && partnerOfRight(Number(focused.dataset.r)));
    if (l === undefined || l === "") return false;
    sfx("click");
    setLinks(unlink(links, Number(l)));
    return true;
  });

  const card = (side: Side, i: number, text: string, first = false) => {
    const tied = side === "l" ? links[i] !== undefined : partnerOfRight(i) !== undefined;
    return (
      <button
        key={i}
        className={`pz-pinned${tied ? " tied" : ""}${picked?.side === side && picked.i === i ? " on" : ""}`}
        {...{ [`data-${side}`]: i }}
        data-autofocus={first || undefined}
        aria-pressed={picked?.side === side && picked.i === i}
        onClick={() => click(side, i)}
      >
        {text}
      </button>
    );
  };

  return (
    <div className="pz-cork pz-scroll">
      <div ref={ref} className="pz-board">
        {board && !anime && (
          <PixelCanvas
            w={board.w}
            h={board.h}
            className="pz-cork-art"
            paint={(ctx) => {
              const r = random(seedOf(id));
              box(ctx, C.wood3, 0, 0, board.w, board.h);
              for (let i = 0; i < (board.w * board.h) / 14; i++) {
                const tone = r();
                box(ctx, tone < 0.5 ? C.wood4 : C.wood2, r() * board.w, r() * board.h, tone < 0.1 ? 2 : 1, 1);
              }
            }}
          />
        )}
        <div className="pz-column">{def.left.map((t, i) => card("l", i, t, i === 0))}</div>
        <div className="pz-column">{rights.map((i) => card("r", i, def.right[i]))}</div>
        {board && anime && <DrawnThreads {...board} links={links} />}
        {board && !anime && (
          <PixelCanvas
            w={board.w}
            h={board.h}
            className="pz-threads"
            paint={(ctx) => {
              for (const [l, r] of Object.entries(links)) {
                const [x0, y0] = board.left[Number(l)];
                const [x1, y1] = board.right[r];
                const mx = (x0 + x1) / 2;
                const my = (y0 + y1) / 2 + 5;
                for (const [color, dy] of [
                  [C.wood1, 2],
                  [C.red4, 0],
                ] as const) {
                  line(ctx, color, x0, y0 + dy, mx, my + dy);
                  line(ctx, color, mx, my + dy, x1, y1 + dy);
                }
              }
              for (const [x, y] of [...board.left, ...board.right]) {
                box(ctx, C.ink0, x - 2, y - 1, 4, 4);
                box(ctx, C.brass2, x - 2, y - 2, 4, 4);
                box(ctx, C.brass3, x - 1, y - 2, 2, 1);
              }
            }}
          />
        )}
      </div>
      <Check
        disabled={Object.keys(links).length < def.left.length}
        onClick={() => !solved && (checkConnect(def.pairs, links) ? win() : fail(def.fail))}
      />
    </div>
  );
}
