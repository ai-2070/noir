/**
 * Aldana's bar: a café of the 1900s bought whole and fitted into the last room
 * of the house. The carved arch with its green and amber glass is the kind that
 * stands over the counter of El Federal; mirror and bottles between columns as
 * at Las Violetas (docs/reference/buenosaires.md, "Reference pass").
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import * as V from "./villa-kit";
import { rod, tex } from "./villa-house";
import * as X from "./villa-textures";

const G: [number, number] = [1.5, 1.5];
const LIQUOR = [C.brass1, C.green3, C.red3, C.wood5, C.blue2, C.brass2, C.green2];

/** A piece of a flat ring in the XY plane, `depth` thick, from angle a to b, squashed to an ellipse. */
function ring(r0: number, r1: number, a: number, b: number, depth: number, flat: number, seg = 14) {
  const s = new THREE.Shape();
  for (let i = 0; i <= seg; i++) {
    const t = a + ((b - a) * i) / seg;
    const [x, y] = [Math.cos(t) * r1, Math.sin(t) * r1 * flat];
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  for (let i = seg; i >= 0; i--) {
    const t = a + ((b - a) * i) / seg;
    s.lineTo(Math.cos(t) * r0, Math.sin(t) * r0 * flat);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
}

/** The glazed arch: two carved hoops with leaded panes between, a scroll at each foot. */
function arch(k: Kit, r: number, flat: number) {
  const m = V.wood.mid();
  k.add(ring(r - 0.16, r + 0.1, 0, Math.PI, 0.34, flat, 22), 0, 0, 0, m);
  k.add(ring(r - 1.14, r - 0.96, 0, Math.PI, 0.3, flat, 22), 0, 0, 0, m);
  const panes = [C.green5, C.brass3, C.green4, C.skin1, C.green5, C.wood7];
  const N = 15;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI + 0.02;
    const b = ((i + 1) / N) * Math.PI - 0.02;
    const c = panes[(i * 5) % panes.length];
    k.add(ring(r - 0.96, r - 0.58, a, b, 0.04, flat, 2), 0, 0, 0.12, glow(c, 0.75), { cast: false });
    k.add(ring(r - 0.54, r - 0.16, a, b, 0.04, flat, 2), 0, 0, 0.12, glow(panes[(i * 7 + 2) % 6], 0.55), {
      cast: false,
    });
  }
  for (const s of [-1, 1]) {
    const x = s * (r - 0.5);
    k.add(new THREE.TorusGeometry(0.44, 0.13, 6, 14), x, -0.08, 0.3, V.wood.light());
    k.sphere(0.17, x, -0.08, 0.38, toon(C.brass2));
  }
  // the keystone, carved and gilt
  k.box(0.5, 0.62, 0.42, 0, r * flat - 0.6, 0.02, V.wood.light());
  k.sphere(0.2, 0, r * flat - 0.1, 0.45, toon(C.brass2), { squash: [1, 1.2, 0.5] });
}

/** The whole back bar, `w` wide; origin on the floor at the middle of the wall's face. */
export function backBar(k: Kit, w: number) {
  const dark = V.wood.dark();
  const mid = V.wood.mid();
  // the base with its cold-drawers, and the marble on it
  k.box(w, 1.4, 0.75, 0, 0, 0.4, dark, { worldUV: G });
  k.box(w + 0.1, 0.1, 0.85, 0, 1.4, 0.42, tex(X.marble("white")), { worldUV: [2, 2] });
  k.box(w, 3.1, 0.08, 0, 1.45, 0.04, toon(C.wood1));
  for (const s of [-1, 1]) {
    // the cornice breaks for the arch
    k.box(w / 2 - 2.7, 0.22, 0.6, s * (w / 4 + 1.45), 4.5, 0.26, mid, { worldUV: G });
    k.box(w / 2 - 2.7, 0.08, 0.7, s * (w / 4 + 1.45), 4.72, 0.3, toon(C.brass1));
  }
  // the mirror stands in the arch
  k.box(5.3, 2.9, 0.06, 0, 1.5, 0.08, toon(C.brass1));
  k.panel(5.1, 2.4, 0, 2.72, 0.13, tex(X.barMirror()));
  for (const x of [-w / 2 + 0.16, -2.95, 2.95, w / 2 - 0.16]) {
    k.box(0.4, 0.5, 0.4, x, 1.5, 0.4, dark);
    k.cyl(0.12, 0.15, 2.0, x, 2.0, 0.4, mid, 9);
    k.box(0.38, 0.2, 0.38, x, 4.0, 0.4, toon(C.brass2));
    k.box(0.44, 0.3, 0.44, x, 4.2, 0.36, dark);
  }
  const shelf = (x0: number, x1: number, y: number, z: number, seed: number) => {
    const r = rng(seed);
    k.box(x1 - x0, 0.06, 0.32, (x0 + x1) / 2, y, z, V.wood.light());
    for (let x = x0 + 0.16; x < x1 - 0.08; x += 0.27)
      if (r() > 0.12)
        V.bottle(k, x, y + 0.06, z, LIQUOR[Math.floor(r() * LIQUOR.length)], 0.26 + Math.floor(r() * 3) * 0.06);
  };
  const side = w / 2 - 0.4;
  for (const [i, y] of [1.95, 2.7, 3.45].entries()) {
    shelf(-side, -3.15, y, 0.28, 11 + i);
    shelf(3.15, side, y, 0.28, 21 + i);
  }
  shelf(-2.4, 2.4, 1.5, 0.45, 31);
  shelf(-2.0, 2.0, 2.35, 0.3, 32);
  k.push(0, 2.95, 0.42);
  arch(k, 2.85, 0.68);
  k.pop();
  // siphons and glasses along the marble
  for (const x of [-3.7, -3.35]) V.siphon(k, x, 1.5, 0.6);
  // the lamps on the columns: opal globes on brass arms
  for (const x of [-2.95, 2.95]) {
    k.box(0.06, 0.06, 0.4, x, 3.62, 0.62, toon(C.brass2));
    k.sphere(0.21, x, 3.78, 0.86, glow(C.skin1, 1.25), { cast: false });
  }
  k.collide(0, 0.4, w, 0.85);
}

/**
 * The counter: panelled wood under grey marble with a wooden lip, a brass foot
 * rail, and everything a barman keeps in reach. Origin on the floor, middle.
 */
export function counter(k: Kit, w: number) {
  const mid = V.wood.mid();
  const dark = V.wood.dark();
  k.box(w, 1.5, 0.9, 0, 0, 0, dark, { worldUV: G });
  k.box(w + 0.3, 0.12, 1.2, 0, 1.5, 0, tex(X.marble("white")), { worldUV: [2, 2] });
  k.box(w + 0.36, 0.15, 0.1, 0, 1.49, 0.61, V.wood.light(), { worldUV: G });
  const n = Math.round(w / 1.15);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n;
    k.box(w / n - 0.22, 0.95, 0.06, x, 0.32, 0.46, mid, { worldUV: G });
    k.box(w / n - 0.5, 0.65, 0.05, x, 0.47, 0.5, dark, { worldUV: G });
    k.box(0.14, 1.35, 0.12, x - w / n / 2 + 0.07, 0.1, 0.47, V.wood.light(), { worldUV: G });
  }
  k.box(w, 0.07, 0.07, 0, 0.22, 0.76, toon(C.brass2));
  for (let x = -w / 2 + 0.1; x <= w / 2; x += (w - 0.2) / 4) k.box(0.06, 0.06, 0.32, x, 0.22, 0.6, toon(C.brass1));
  k.collide(0, 0, w + 0.3, 1.25);
}

/** The beer engine: a brass column with two taps. */
export function chopera(k: Kit) {
  k.cyl(0.18, 0.22, 0.1, 0, 0, 0, toon(C.brass1), 10);
  k.cyl(0.11, 0.13, 0.75, 0, 0.1, 0, toon(C.brass2), 10);
  k.box(0.62, 0.16, 0.18, 0, 0.8, 0, toon(C.brass2));
  k.sphere(0.13, 0, 1.05, 0, toon(C.brass3));
  for (const x of [-0.22, 0.22]) {
    k.cyl(0.03, 0.03, 0.16, x, 0.66, 0.14, toon(C.brass3), 6);
    k.box(0.05, 0.24, 0.05, x, 0.92, 0.1, toon(C.ink2), { rot: [0.3, 0, 0] });
  }
}

/** A little upright coffee machine of the thirties: brass boiler, domed lid, two spouts. */
export function coffeeMachine(k: Kit) {
  k.box(0.5, 0.1, 0.42, 0, 0, 0, toon(C.ink3));
  k.cyl(0.2, 0.22, 0.62, 0, 0.1, -0.02, toon(C.brass2), 12);
  for (const y of [0.16, 0.42, 0.68]) k.cyl(0.235, 0.235, 0.05, 0, y, -0.02, toon(C.brass3), 12);
  k.sphere(0.21, 0, 0.74, -0.02, toon(C.brass2), { squash: [1, 0.75, 1] });
  k.sphere(0.06, 0, 0.94, -0.02, toon(C.brass3));
  for (const s of [-1, 1]) {
    k.box(0.05, 0.05, 0.16, s * 0.12, 0.44, 0.26, toon(C.grey5));
    k.box(0.05, 0.1, 0.05, s * 0.12, 0.36, 0.32, toon(C.grey5));
    k.box(0.05, 0.05, 0.2, s * 0.27, 0.5, 0.06, toon(C.ink2));
  }
  k.cyl(0.07, 0.05, 0.1, 0.12, 0.1, 0.3, toon(C.grey6), 7);
}

/** Clean glasses upside down in rows, as every bar keeps them. */
export function glasses(k: Kit, cols: number, rows: number) {
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      k.cyl(0.055, 0.08, 0.2, (i - (cols - 1) / 2) * 0.2, 0.02, (j - (rows - 1) / 2) * 0.2, toon(C.blue4), 7);
}

/** A round marble table on a cast-iron foot, laid as the last guest left it. */
export function marbleTable(k: Kit, laid: number) {
  const iron = toon(C.ink4);
  k.cyl(0.6, 0.6, 0.08, 0, 1.28, 0, tex(X.marble("white")), 16, { worldUV: [2, 2] });
  k.cyl(0.62, 0.62, 0.04, 0, 1.25, 0, toon(C.brass1), 16);
  k.cyl(0.07, 0.1, 1.2, 0, 0.06, 0, iron, 7);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    rod(k, [0, 0.36, 0], [Math.cos(a) * 0.46, 0.05, Math.sin(a) * 0.46], 0.05, iron);
  }
  k.collide(0, 0, 1.2, 1.2);
  const top = 1.36;
  if (laid === 1) {
    V.glass(k, -0.3, top, 0.1, C.wood5);
    k.cyl(0.14, 0.14, 0.02, 0.24, top, -0.1, toon(C.grey6), 10);
    k.cyl(0.09, 0.07, 0.11, 0.24, top + 0.02, -0.1, toon(C.grey6), 8);
    k.box(0.46, 0.02, 0.32, -0.1, top, -0.3, toon(C.grey4), { rot: [0, 0.5, 0] });
  } else if (laid === 2) {
    V.siphon(k, 0.05, top, -0.22);
    V.glass(k, 0.3, top, 0.12, C.red4);
    V.glass(k, -0.32, top, 0.05, C.blue5);
  } else {
    // one glass of water, still full
    V.glass(k, 0.02, top, 0.05, C.blue5);
    k.box(0.24, 0.012, 0.24, -0.26, top, 0.12, toon(C.grey6), { rot: [0, 0.4, 0], cast: false });
  }
  // a candle in a saucer
  if (laid !== 3) {
    k.cyl(0.05, 0.05, 0.16, -0.02, top, 0.3, toon(C.grey6), 6);
    k.box(0.06, 0.1, 0.06, -0.02, top + 0.16, 0.3, glow(C.brass3, 2.2), { cast: false });
  }
}

export function gramophone(k: Kit) {
  k.box(0.7, 0.24, 0.7, 0, 0, 0, V.wood.light());
  k.cyl(0.28, 0.28, 0.03, 0, 0.24, 0, toon(C.ink1), 14);
  k.cyl(0.07, 0.07, 0.035, 0, 0.25, 0, toon(C.red4), 8);
  k.add(
    new THREE.ConeGeometry(0.34, 0.75, 10, 1, true),
    0.14,
    0.72,
    -0.14,
    toon(C.brass2, { side: THREE.DoubleSide }),
    { rot: [Math.PI * 0.8, 0, -0.4] },
  );
}

/** The jar of matchbooks from forty-one countries. */
export function matchJar(k: Kit) {
  k.cyl(0.28, 0.28, 0.5, 0, 0, 0, toon(C.blue4, { opacity: 0.5, transparent: true }), 12, { cast: false });
  k.cyl(0.29, 0.29, 0.05, 0, 0.5, 0, toon(C.grey3), 12);
  const books = [C.red4, C.blue3, C.grey6, C.green4, C.brass3, C.red3];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    k.box(0.17, 0.1, 0.12, Math.cos(a) * 0.12, 0.02 + i * 0.033, Math.sin(a) * 0.12, toon(books[i % books.length]), {
      rot: [0.3 * (i % 2), a, 0.2],
      cast: false,
    });
  }
}

/** Shelves of old bottles, tins and siphons on a side wall that faces -X. */
export function wallShelf(k: Kit, len: number, seed: number) {
  const r = rng(seed);
  k.box(0.42, 0.08, len, 0, 0, 0, V.wood.dark());
  for (const z of [-len / 2 + 0.2, len / 2 - 0.2]) k.box(0.3, 0.3, 0.08, 0.04, -0.28, z, V.wood.dark());
  for (let z = -len / 2 + 0.2; z < len / 2 - 0.1; z += 0.3) {
    if (r() < 0.12) continue;
    if (r() < 0.25) V.siphon(k, 0, 0.08, z);
    else V.bottle(k, 0, 0.08, z, LIQUOR[Math.floor(r() * LIQUOR.length)], 0.28 + r() * 0.12);
  }
}
