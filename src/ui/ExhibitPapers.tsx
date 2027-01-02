/** What the defence lays before the court in the retrial, one piece at a time, while its line is up. */
import { C } from "../engine/palette";
import { drawPixelText } from "../engine/pixelFont";
import { paintPhotos } from "../sets/villa-photo";
import { DrawnBag, DrawnK, DrawnPlan } from "./anime/Art";
import { useAnime } from "./anime/look";
import { box, line, PixelCanvas } from "./puzzles/art";
import { Paper } from "./puzzles/Paper";
import { T } from "./text";
import { useRun } from "./useRun";

type Ctx = CanvasRenderingContext2D;

export function Receipt() {
  const t = T.proofs;
  return (
    <Paper style="receipt" title={t.pub}>
      <ul className="exhibit-till">
        {t.drinks.map((d) => (
          <li key={d}>{d}</li>
        ))}
        <li>
          2006. 04. 21. <b className="exhibit-ring">21:38</b>
        </li>
      </ul>
    </Paper>
  );
}

const STEPS = 6;

/** The guest room, the courtyard and the back door of the shop: six steps, and the gate shut behind them. */
function paintPlan(ctx: Ctx, walked: number) {
  const wall = (x: number, y: number, w: number, h: number) => box(ctx, C.ink2, x, y, w, h);
  box(ctx, C.grey6, 0, 0, 160, 92);
  for (let x = 8; x < 160; x += 8) box(ctx, C.blue5, x, 0, 1, 92);
  for (let y = 4; y < 92; y += 8) box(ctx, C.blue5, 0, y, 160, 1);
  box(ctx, C.grey5, 8, 34, 42, 26);
  box(ctx, C.grey5, 110, 8, 42, 72);
  // the pension with its guest room, the shop, the wall and the gate between
  wall(6, 6, 46, 2);
  wall(6, 6, 2, 76);
  wall(6, 80, 60, 2);
  wall(94, 80, 60, 2);
  wall(50, 6, 2, 36);
  wall(50, 52, 2, 30);
  wall(8, 32, 42, 2);
  wall(8, 60, 42, 2);
  wall(52, 6, 56, 2);
  wall(108, 6, 46, 2);
  wall(152, 6, 2, 76);
  wall(108, 6, 2, 36);
  wall(108, 52, 2, 30);
  box(ctx, C.red4, 66, 79, 28, 4);
  // both doors stand open
  line(ctx, C.ink2, 51, 42, 58, 37);
  line(ctx, C.ink2, 108, 42, 101, 37);
  const { plan } = T.proofs;
  drawPixelText(ctx, plan.pension, 12, 18, C.ink3);
  drawPixelText(ctx, plan.room, 15, 44, C.ink3);
  drawPixelText(ctx, plan.yard, 70, 18, C.ink3);
  drawPixelText(ctx, plan.shop, 122, 44, C.ink3);
  drawPixelText(ctx, plan.gate, 60, 70, C.red3);
  for (let i = 0; i < walked; i++) box(ctx, C.green3, 56 + i * 9, i % 2 ? 49 : 45, 5, 2);
  if (walked >= STEPS) drawPixelText(ctx, plan.steps, 66, 57, C.green2);
}

export function Plan() {
  const walked = Math.round(useRun(1500) * STEPS);
  const anime = useAnime();
  return (
    <div className="exhibit-sheet">
      {anime ? (
        <DrawnPlan walked={walked} steps={STEPS} />
      ) : (
        <PixelCanvas w={160} h={92} paint={(ctx) => paintPlan(ctx, walked)} />
      )}
    </div>
  );
}

export function Fax() {
  const t = T.proofs.fax;
  return (
    <div className="exhibit-fax">
      <Paper style="fax">
        <p className="exhibit-from">
          {t.from}
          <br />
          2006.04.21., {t.day}, <b className="exhibit-ring">19:42</b>
        </p>
        <p className="exhibit-written">
          {t.text}
          <br />— G.
        </p>
      </Paper>
    </div>
  );
}

/** His K, the stem crossed by a slanting stroke, a little different every time. */
function paintK(ctx: Ctx, n: number) {
  box(ctx, C.grey6, 0, 0, 46, 38);
  for (let y = 9; y < 38; y += 9) box(ctx, C.grey5, 0, y, 46, 1);
  // the revenue stamp under the Tokyo one
  if (n === 2) {
    box(ctx, C.red4, 17, 5, 18, 22);
    box(ctx, C.red2, 19, 7, 14, 18);
    box(ctx, C.red4, 22, 11, 8, 10);
  }
  const ink = n === 2 ? C.green4 : C.green3;
  const x = [8, 16, 15, 17][n]!;
  const y = [7, 6, 5, 8][n]!;
  const lean = [1, 2, 1, 2][n]!;
  line(ctx, ink, x + lean, y, x, y + 20, 2);
  line(ctx, ink, x + 12, y + 1, x + 2, y + 11, 2);
  line(ctx, ink, x + 3, y + 10, x + 13 + lean, y + 20, 2);
  line(ctx, ink, x - 5, y + 15, x + 7, y + 6);
  // in Pécs he wrote the whole name
  if (n === 0) for (let i = 0; i < 5; i++) line(ctx, ink, 22 + i * 4, 27, 25 + i * 4, i === 1 || i === 2 ? 12 : 21);
  else box(ctx, ink, x + 17, y + 20, 2, 2);
}

export function Hands() {
  const anime = useAnime();
  return (
    <div className="exhibit-hands">
      {T.proofs.hands.map((name, n) => (
        <figure key={name} style={{ animationDelay: `${n * 0.25}s` }}>
          {anime ? <DrawnK n={n} /> : <PixelCanvas w={46} h={38} paint={(ctx) => paintK(ctx, n)} />}
          <figcaption>{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function paintFuneral(ctx: Ctx) {
  // the left one of the two photographs of chapter 5
  paintPhotos(ctx);
  for (const [x, y, w, h] of [
    [66, 21, 19, 1],
    [66, 57, 19, 1],
    [65, 22, 1, 35],
    [85, 22, 1, 35],
  ] as const)
    box(ctx, C.red4, x, y, w, h);
}

export function Funeral() {
  return (
    <div className="exhibit-sheet">
      <PixelCanvas w={96} h={112} paint={paintFuneral} />
    </div>
  );
}

function paintBag(ctx: Ctx) {
  box(ctx, C.blue3, 0, 0, 120, 62);
  box(ctx, C.blue4, 1, 1, 118, 60);
  box(ctx, C.blue5, 3, 17, 114, 42);
  box(ctx, C.red3, 1, 1, 118, 3);
  // the light on the plastic
  line(ctx, C.grey6, 8, 54, 34, 22);
  line(ctx, C.grey6, 13, 55, 39, 23);
  // broken in two, the head never struck
  line(ctx, C.wood7, 28, 44, 58, 36, 3);
  line(ctx, C.wood5, 28, 47, 58, 39);
  line(ctx, C.wood7, 63, 39, 88, 47, 3);
  line(ctx, C.wood5, 63, 42, 88, 50);
  box(ctx, C.red3, 87, 45, 7, 6);
  box(ctx, C.red4, 88, 45, 5, 3);
}

export function Match() {
  const anime = useAnime();
  return (
    <div className="exhibit-sheet exhibit-bag">
      {anime ? <DrawnBag /> : <PixelCanvas w={120} h={62} paint={paintBag} />}
      <p>{T.proofs.bag}</p>
    </div>
  );
}
