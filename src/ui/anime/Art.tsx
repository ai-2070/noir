/**
 * The objects of the puzzles and exhibits as ink drawings. Each keeps the proportions of its
 * pixel twin, in the same units (--u), so the pointer arithmetic round it stays true.
 * Colours are classes of anime.css: paper, ink, the two shadows and the accent of the place.
 */
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { T } from "../text";
import type { Cell, Dir, Town } from "../puzzles/logic";

function Drawing({
  w,
  h,
  className = "",
  style,
  children,
}: {
  w: number;
  h: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <svg
      className={`drawn ${className}`}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      style={{ width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})`, ...style }}
    >
      {children}
    </svg>
  );
}

const around = (deg: number, r: number, cx: number, cy: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
};
const spoke = (deg: number, r0: number, r1: number, cx: number, cy: number) =>
  `M${around(deg, r0, cx, cy).map((v) => v.toFixed(1))}L${around(deg, r1, cx, cy).map((v) => v.toFixed(1))}`;

/** A hand of a clock: a long leaf with a short tail. */
function hand(deg: number, r: number, wide: number, cx: number, cy: number) {
  const p = (a: number, len: number) => around(deg + a, len, cx, cy).map((v) => v.toFixed(1));
  return `M${p(180, r * 0.18)}L${p(-90, wide)}L${p(0, r)}L${p(90, wide)}z`;
}

export function DrawnLock({ open }: { open: boolean }) {
  return (
    <Drawing w={64} h={50}>
      <g transform={open ? "translate(0 -7) rotate(-9 46 26)" : undefined}>
        <path className="d-line" strokeWidth="9" d="M18 32V20a14 14 0 0 1 28 0v12" />
        <path className="d-metal" strokeWidth="6" d="M18 32V20a14 14 0 0 1 28 0v12" />
        <path className="d-shine" strokeWidth="1.4" d="M17 29V20a15 15 0 0 1 9-13" />
      </g>
      <path className="d-ink" d="M6 27h52v22H6z" />
      <path className="d-paper" d="M7.5 28.5h49v19h-49z" />
      <path className="d-shade" d="M38 28.5h18.5v19H30z" />
      <path className="d-accent" d="M7.5 28.5h49v2.6h-49z" />
      <circle className="d-ink" cx="32" cy="37" r="3.4" />
      <path className="d-ink" d="M30.6 38h2.8l1.4 7h-5.6z" />
    </Drawing>
  );
}

/** `time` in minutes. The face is 128 units wide with its middle at 64, 64, as Clock.tsx counts. */
export function DrawnWatch({ time }: { time: number }) {
  const c = 64;
  return (
    <Drawing w={128} h={128}>
      <circle className="d-line" strokeWidth="4" cx={c} cy="7" r="6" />
      <circle className="d-metal" strokeWidth="2" cx={c} cy="7" r="6" />
      <path className="d-ink" d="M58 10h12v8H58z" />
      <circle className="d-ink" cx={c} cy="65" r="61" />
      <circle className="d-case" cx={c} cy={c} r="59" />
      <path className="d-case-shade" d="M105.7 22.3a59 59 0 0 1-83.4 83.4 62 62 0 0 0 83.4-83.4z" />
      <circle className="d-ink" cx={c} cy={c} r="52.5" />
      <circle className="d-paper" cx={c} cy={c} r="51" />
      <path className="d-shade" d="M28 28a51 51 0 0 1 72 0 54 54 0 0 0-72 72 51 51 0 0 1 0-72z" />
      <path
        className="d-line"
        strokeWidth=".7"
        d={Array.from({ length: 60 }, (_, i) => (i % 5 ? spoke(i * 6, 46.5, 48.5, c, c) : "")).join("")}
      />
      <path
        className="d-line"
        strokeWidth="1.8"
        d={Array.from({ length: 12 }, (_, i) => spoke(i * 30, 44, 48.5, c, c)).join("")}
      />
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = around((i + 1) * 30, 36.5, c, c);
        return (
          <text key={i} className="d-type" x={x} y={y + 4.2} fontSize="12">
            {i + 1}
          </text>
        );
      })}
      <path className="d-ink" d={hand((time % 720) / 2, 27, 2.6, c, c)} />
      <path className="d-accent" d={hand((time % 60) * 6, 43, 1.9, c, c)} />
      <circle className="d-ink" cx={c} cy={c} r="3.4" />
      <circle className="d-paper" cx={c} cy={c} r="1.2" />
    </Drawing>
  );
}

/** The pocket stopwatch of the night trials; `turn` is the hand, 0 to 1 round the dial. */
export function DrawnStopwatch({ turn }: { turn: number }) {
  const [cx, cy] = [16.5, 22];
  const end = around(turn * 360, 10.5, cx, cy).map((v) => v.toFixed(2));
  return (
    <svg className="drawn drawn-stopwatch" viewBox="0 0 33 39" aria-hidden="true">
      <path className="d-ink" d="M12 0h9v3.2h-2.5V7h-4V3.2H12zM24 7.5l2.2-2.2 2.3 2.3-2.2 2.2z" />
      <circle className="d-ink" cx={cx} cy={cy} r="16.5" />
      <circle className="d-case" cx={cx} cy={cy} r="15.6" />
      <circle className="d-ink" cx={cx} cy={cy} r="13.4" />
      <circle className="d-paper" cx={cx} cy={cy} r="12.8" />
      {/* the time gone by, as a slice of the dial */}
      {turn > 0.01 && (
        <path
          className="d-accent"
          opacity=".3"
          d={`M${cx} ${cy}V${cy - 10.5}A10.5 10.5 0 ${turn > 0.5 ? 1 : 0} 1 ${end.join(" ")}z`}
        />
      )}
      <path
        className="d-line"
        strokeWidth=".7"
        d={Array.from({ length: 12 }, (_, i) => spoke(i * 30, 10.6, 12.2, cx, cy)).join("")}
      />
      <path className="d-accent" d={hand(turn * 360, 11.4, 0.8, cx, cy)} />
      <circle className="d-ink" cx={cx} cy={cy} r="1.3" />
    </svg>
  );
}

/** A street plan in ink: houses as hatched blocks, the streets left white. */
export function DrawnTown({
  town,
  letters,
  cell,
  at,
  facing,
  trail,
  found,
}: {
  town: Town;
  /** The landmarks of the legend; anything else on the grid is not to be given away. */
  letters: readonly string[];
  cell: number;
  at: Cell;
  facing: Dir;
  trail: readonly Cell[];
  found: boolean;
}) {
  const mid = (v: number) => (v + 0.5) * cell;
  let houses = "";
  let eaves = "";
  const marks: { x: number; y: number; c: string }[] = [];
  town.grid.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === "#") {
        houses += `M${x * cell} ${y * cell}h${cell}v${cell}h-${cell}z`;
        // the side a street runs along is drawn heavier, like the shadow of an eave
        if (town.grid[y + 1]?.[x] !== undefined && town.grid[y + 1]![x] !== "#")
          eaves += `M${x * cell} ${(y + 1) * cell}h${cell}`;
      } else if (letters.includes(c)) marks.push({ x, y, c });
    }),
  );
  const turn = { up: 0, right: 90, down: 180, left: 270 }[facing];
  return (
    <Drawing w={town.w * cell} h={town.h * cell} className="drawn-town">
      <defs>
        <pattern id="roofs" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <path className="d-roof-line" d="M0 0h1v3H0z" />
        </pattern>
      </defs>
      <path className="d-paper" d={`M0 0h${town.w * cell}v${town.h * cell}H0z`} />
      <path className="d-roof" d={houses} />
      <path fill="url(#roofs)" d={houses} />
      <path className="d-line" strokeWidth="1.4" d={eaves} />
      <circle className="d-start" cx={mid(town.start.x)} cy={mid(town.start.y)} r={cell * 0.42} />
      {trail.map((t, i) => (
        // the same corner may be passed twice
        // eslint-disable-next-line react/no-array-index-key
        <circle key={i} className="d-trail" cx={mid(t.x)} cy={mid(t.y)} r={cell * 0.1} />
      ))}
      {marks.map(({ x, y, c }) => (
        <g key={c}>
          <rect
            className="d-mark"
            x={x * cell + 0.5}
            y={y * cell + 0.5}
            width={cell - 1}
            height={cell - 1}
            rx={cell * 0.16}
          />
          <text className="d-mark-type" x={mid(x)} y={mid(y) + cell * 0.31} fontSize={cell * 0.86}>
            {c}
          </text>
        </g>
      ))}
      {found && <circle className="d-goal" cx={mid(at.x)} cy={mid(at.y)} r={cell * 0.85} />}
      <g transform={`translate(${mid(at.x)} ${mid(at.y)}) rotate(${turn})`}>
        <path
          className="d-accent d-edged"
          d={`M0-${cell * 0.62}L${cell * 0.42} ${cell * 0.42}L0 ${cell * 0.2}L-${cell * 0.42} ${cell * 0.42}z`}
        />
      </g>
    </Drawing>
  );
}

type Pin = readonly [number, number];

/** Red thread from pin to pin, hanging a little. */
export function DrawnThreads({
  w,
  h,
  left,
  right,
  links,
}: {
  w: number;
  h: number;
  left: readonly Pin[];
  right: readonly Pin[];
  links: Readonly<Record<number, number>>;
}) {
  const thread = (dy: number) =>
    Object.entries(links)
      .map(([l, r]) => {
        const [x0, y0] = left[Number(l)]!;
        const [x1, y1] = right[r]!;
        return `M${x0} ${y0 + dy}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + 9 + dy} ${x1} ${y1 + dy}`;
      })
      .join("");
  return (
    <Drawing w={w} h={h} className="pz-threads">
      <path className="d-thread-shade" d={thread(2)} />
      <path className="d-thread" d={thread(0)} />
      {[...left, ...right].map(([x, y]) => (
        <g key={`${x} ${y}`}>
          <circle className="d-ink" cx={x} cy={y + 0.4} r="2.7" />
          <circle className="d-pin" cx={x} cy={y} r="2" />
          <circle className="d-glint" cx={x - 0.6} cy={y - 0.7} r=".6" />
        </g>
      ))}
    </Drawing>
  );
}

interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What has been found is ringed by hand; the reticle is four strokes. In texels of the picture. */
export function DrawnMarks({
  w,
  h,
  style,
  spots,
  cursor,
}: {
  w: number;
  h: number;
  style: CSSProperties;
  spots: readonly Spot[];
  cursor: { x: number; y: number };
}) {
  const [x, y] = [cursor.x + 0.5, cursor.y + 0.5];
  const reticle = `M${x - 7} ${y}h4.5M${x + 2.5} ${y}h4.5M${x} ${y - 7}v4.5M${x} ${y + 2.5}v4.5`;
  return (
    <Drawing w={w} h={h} className="pz-marks" style={style}>
      {spots.map((s) => {
        const [cx, cy, rx, ry] = [s.x + s.w / 2, s.y + s.h / 2, s.w / 2 + 3, s.h / 2 + 3];
        // once round and a little past where it began
        const ring = `M${cx - rx} ${cy + ry * 0.2}C${cx - rx} ${cy - ry * 1.3} ${cx + rx} ${cy - ry * 1.25} ${cx + rx} ${cy}S${cx - rx * 0.9} ${cy + ry * 1.45} ${cx - rx * 1.04} ${cy - ry * 0.3}`;
        return (
          <g key={`${s.x} ${s.y}`}>
            <path className="d-ring-edge" d={ring} />
            <path className="d-ring" d={ring} />
          </g>
        );
      })}
      <path className="d-reticle-edge" d={reticle} />
      <path className="d-reticle" d={reticle} />
    </Drawing>
  );
}

/** The glass over the picture: smooth, where the pixel one shows texels. */
export function DrawnLoupe({
  view,
  cursor,
  width,
  span,
}: {
  view: React.RefObject<HTMLElement | null>;
  cursor: { x: number; y: number };
  /** Of the picture, in texels. */
  width: number;
  /** Texels across the glass. */
  span: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = 324;
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    const picture = view.current?.querySelector("canvas");
    if (!ctx || !picture) return;
    const scale = picture.width / width;
    ctx.fillStyle = "#0d0a12";
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingQuality = "high";
    const [x, y] = [cursor.x + 0.5 - span / 2, cursor.y + 0.5 - span / 2];
    ctx.drawImage(picture, x * scale, y * scale, span * scale, span * scale, 0, 0, size, size);
  }, [view, cursor, width, span]);
  return <canvas ref={ref} width={size} height={size} />;
}

/** The pension, the yard and the shop from above; six steps lead from door to door. */
export function DrawnPlan({ walked, steps }: { walked: number; steps: number }) {
  const { plan } = T.proofs;
  return (
    <Drawing w={160} h={92} className="drawn-plan">
      <path
        className="d-grid"
        d={`${Array.from({ length: 19 }, (_, i) => `M${(i + 1) * 8} 0v92`).join("")}${Array.from({ length: 11 }, (_, i) => `M0 ${(i + 1) * 8}h160`).join("")}`}
      />
      <path className="d-shade" d="M8 34h42v26H8zM110 8h42v72h-42z" />
      <path
        className="d-line"
        strokeWidth="2.2"
        d="M66 81H7V7h146v74H94M51 7v35M51 52v29M8 33h43M8 61h43M109 7v35M109 52v29"
      />
      <path className="d-line" strokeWidth="1" d="M51 42l8-6M109 42l-8-6" />
      <path className="d-line d-dashed" strokeWidth=".5" d="M59 36a10 10 0 0 1 2 11M101 36a10 10 0 0 0-2 11" />
      <path className="d-accent" d="M66 79.5h28v3.2H66z" />
      <text className="d-type" x="29" y="23" fontSize="9">
        {plan.pension}
      </text>
      <text className="d-type" x="29" y="50" fontSize="9">
        {plan.room}
      </text>
      <text className="d-type" x="80" y="23" fontSize="9">
        {plan.yard}
      </text>
      <text className="d-type" x="131" y="50" fontSize="9">
        {plan.shop}
      </text>
      <text className="d-type d-type-accent" x="80" y="76" fontSize="8">
        {plan.gate}
      </text>
      {Array.from({ length: walked }, (_, i) => (
        <ellipse
          key={i}
          className="d-ink"
          cx={58.5 + i * 8.7}
          cy={i % 2 ? 49.5 : 45.5}
          rx="2.6"
          ry="1.1"
          transform={`rotate(${i % 2 ? 8 : -8} ${58.5 + i * 8.7} ${i % 2 ? 49.5 : 45.5})`}
        />
      ))}
      {walked >= steps && (
        <text className="d-type" x="80" y="62" fontSize="8">
          {plan.steps}
        </text>
      )}
    </Drawing>
  );
}

/** His K, the stem crossed by a slanting stroke: the same hand in four places. */
export function DrawnK({ n }: { n: number }) {
  const [x, y, lean] = (
    [
      [8, 7, 1],
      [16, 6, 2],
      [15, 5, 1],
      [17, 8, 2],
    ] as const
  )[n]!;
  return (
    <Drawing w={46} h={38} className="drawn-hand">
      <path className="d-grid" d="M0 9.5h46M0 18.5h46M0 27.5h46" />
      {n === 2 && (
        <g>
          <path className="d-accent" d="M17 4h19v23H17z" />
          <path className="d-stamp" d="M19 6h15v19H19z" />
        </g>
      )}
      <path
        className="d-pen"
        d={`M${x + lean + 0.5} ${y - 0.5}Q${x + 1.5} ${y + 9} ${x} ${y + 20.5}M${x + 13} ${y}Q${x + 7} ${y + 8} ${x + 2} ${y + 11}Q${x + 8} ${y + 13} ${x + 14 + lean} ${y + 20.5}`}
      />
      <path className="d-pen d-pen-thin" d={`M${x - 5} ${y + 15.5}L${x + 8} ${y + 5.5}`} />
      {n === 0 ? (
        <path
          className="d-pen d-pen-thin"
          d="M23 27c2-5 5-5 3.5-1s3 1 4-5 3-12 3.5-10-3 16-.5 16 3.5-16 4.5-15-3 15-.5 15 2.5-4 5-5"
        />
      ) : (
        <circle className="d-pen-dot" cx={x + 18} cy={y + 20.5} r="1" />
      )}
    </Drawing>
  );
}

/** A match broken in two and never struck, in a police bag. */
export function DrawnBag() {
  return (
    <Drawing w={120} h={62} className="drawn-bag">
      <path className="d-plastic" d="M0 0h120v62H0z" />
      <path className="d-plastic-lit" d="M3 17h114v42H3z" />
      <path className="d-accent" d="M0 0h120v3.5H0z" />
      <path className="d-plastic-shine" d="M8 57l30-38h7L15 57zM20 57l30-38h2L22 57z" />
      <g className="d-edged">
        <path className="d-wood" d="M27 45.5l30-8.5 2.5-1.5.5 2 1 1.5-2.5.5L28 48.5z" />
        <path className="d-wood" d="M63 38l2.5 0 23 7-1 3L64 41.5l1-1.5z" />
        <path className="d-accent" d="M87 44c3-.5 7 1 7.5 3s-3 3.5-6 2.5l-2.3-1z" />
      </g>
    </Drawing>
  );
}
