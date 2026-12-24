/** `order` and `assemble`: the same hands, different paper. */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Doc, PuzzleDef } from "../../../core/types";
import { sfx } from "../../../engine/audio";
import { Check } from "../Actions";
import { useFrame, useKeys } from "../frame";
import { checkOrder, move, random, scrambled, seedOf } from "../logic";

export function Order({ def }: { def: Extract<PuzzleDef, { kind: "order" }> }) {
  return <Reorder items={def.items} wrong={def.fail} />;
}

export function Assemble({ def }: { def: Extract<PuzzleDef, { kind: "assemble" }> }) {
  return <Reorder items={def.rows} wrong={def.fail} torn={def.style} />;
}

/** A ragged tear along the top and bottom of one strip. Random per strip, so edges give nothing away. */
function tear(seed: number): CSSProperties {
  const r = random(seed);
  const points = [];
  for (let i = 0; i <= 14; i++) points.push(`${(i / 14) * 100}% ${Math.round(r() * 14)}%`);
  for (let i = 14; i >= 0; i--) points.push(`${(i / 14) * 100}% ${100 - Math.round(r() * 14)}%`);
  return { clipPath: `polygon(${points.join(",")})` };
}

function Reorder({ items, wrong, torn }: { items: string[]; wrong: string; torn?: Doc["style"] }) {
  const { id, u, fail, say, win, solved, given } = useFrame();
  const [own, setOrder] = useState(() => scrambled(items.length, seedOf(id), (o) => checkOrder(items, o)));
  const order = given ? items.map((_, i) => i) : own;
  const [held, setHeld] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const refocus = useRef<number | null>(null);
  const drag = useRef<{ item: number; y: number; moved: boolean } | null>(null);
  const dropped = useRef(false);

  // a moved DOM node loses focus; give it back
  useLayoutEffect(() => {
    if (refocus.current === null) return;
    list.current?.querySelector<HTMLElement>(`[data-item="${refocus.current}"]`)?.focus();
    refocus.current = null;
  }, [own]);

  const place = (item: number, slot: number) => {
    if (solved || given) return;
    const from = order.indexOf(item);
    const to = Math.max(0, Math.min(order.length - 1, slot));
    if (from === to) return;
    refocus.current = item;
    sfx("tick");
    say(null);
    setOrder(move(order, from, to));
  };

  const click = (item: number) => {
    if (given) return;
    if (dropped.current) {
      dropped.current = false;
      return;
    }
    if (held === null) {
      sfx("click");
      setHeld(item);
    } else {
      sfx("click");
      if (held !== item) place(held, order.indexOf(item));
      setHeld(null);
    }
  };

  useKeys((e, focused) => {
    const item = focused?.dataset.item;
    if (e.key === "Escape" && held !== null) {
      setHeld(null);
      return true;
    }
    if (item === undefined || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return false;
    if (held !== Number(item) && !e.shiftKey) return false;
    place(Number(item), order.indexOf(Number(item)) + (e.key === "ArrowUp" ? -1 : 1));
    return true;
  });

  useEffect(() => {
    const over = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || !list.current) return;
      if (!d.moved && Math.abs(e.clientY - d.y) < u * 3) return;
      d.moved = true;
      setHeld(d.item);
      // the slot whose middle the pointer has passed
      const rows = [...list.current.children] as HTMLElement[];
      let slot = 0;
      for (const [i, row] of rows.entries()) {
        const box = row.getBoundingClientRect();
        if (e.clientY > box.top + box.height / 2) slot = i + (order.indexOf(d.item) > i ? 1 : 0);
      }
      place(d.item, slot);
    };
    const up = () => {
      if (drag.current?.moved) {
        setHeld(null);
        dropped.current = true;
        // the click that may follow a drag belongs to it; a later one does not
        setTimeout(() => (dropped.current = false), 0);
      }
      drag.current = null;
    };
    window.addEventListener("pointermove", over);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", over);
      window.removeEventListener("pointerup", up);
    };
  });

  const check = () => {
    if (solved) return;
    setHeld(null);
    if (checkOrder(items, order)) win();
    else fail(wrong);
  };

  return (
    <div className="pz-reorder pz-scroll">
      <ol ref={list} className={torn ? `pz-strips pz-${torn}` : "pz-slips"}>
        {order.map((item, slot) => (
          <li key={item}>
            {!torn && <span className="pz-num">{slot + 1}</span>}
            <button
              className={`pz-slip${held === item ? " held" : ""}`}
              data-item={item}
              data-autofocus={slot === 0 || undefined}
              aria-pressed={held === item}
              onClick={() => click(item)}
              onPointerDown={(e) => {
                if (e.button === 0) drag.current = { item, y: e.clientY, moved: false };
              }}
            >
              <span className="pz-face" style={torn ? tear(seedOf(`${id}:${item}`)) : undefined}>
                {items[item]}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <Check onClick={check} />
    </div>
  );
}
