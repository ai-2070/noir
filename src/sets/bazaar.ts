/**
 * ch03 — the Kapalı Çarşı and the booksellers' court beside it, laid out after
 * photographs of May 2006 and the map (docs/reference/istanbul.md). East is to
 * the right: the goldsmiths' street runs down from the Nuruosmaniye gate under
 * its painted vault to the marble fountain; there the carpet sellers' street
 * crosses it, shops on both sides, and leads left past the lamp seller and the
 * bookbinder to Osman. Beyond him the western gate opens on the Sahaflar court.
 *
 * Everything is cut level at WALL_H, but for the first arch of the vault and the
 * end wall over the gate, which stand whole and show what the roof was.
 */
import * as THREE from "three";
import type { FxDef, SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { NO_OUTLINE } from "../engine/layers";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { wind } from "../engine/weather";
import { booksTexture, plankTexture, rugTexture, WALL_H } from "../engine/textures";
import * as B from "./bazaar-parts";
import * as X from "./bazaar-textures";
import { extra } from "./court-people";
import { turkishSign } from "./istanbul-street-textures";
import * as P from "./props";
import { shell } from "./shell";
import { signPlate } from "./signs";
import { pigeon } from "./square-parts";

const FRONT = 3;
/** Back walls of the shops and of the court. */
const BACK = -9.2;
/** The shop fronts, and the kerb of the stalls across the street. */
const SHOP = -4.35;
const STALL = 0.1;
/** The goldsmiths' street, wall to wall, and the wall with the gate. */
const S0 = 4.3;
const S1 = 11.3;
const SX = (S0 + S1) / 2;
const GATE = -11.2;
const H = WALL_H;
const G: [number, number] = [1.5, 1.5];
const ONE_TO_ONE = 1 / 1.04;
/** The play camera looks down this steeply, and at 1080 lines stands this far off. */
const PITCH = (56 * Math.PI) / 180;
const EYE = 47.85;
const WHITE = "#ffffff";

/** The sky over the vaults and the court: the same thin clouds dim the shafts and the sun. */
const sky = (t: number) => 0.86 + 0.14 * Math.sin(t * 0.11) + 0.08 * Math.sin(t * 0.29);

export const buildBazaar: SetBuilder = () => {
  const k = new Kit();
  const { cap, floor, frontRail } = shell(k);
  const flat = (map: THREE.Texture, emissive?: string) => toon(WHITE, { map, emissive });
  const plaster = flat(X.bazaarWallTexture());
  const ashlar = flat(X.courtyardWallTexture());
  /** A block of wall with its cut top; the bazaar's textures repeat every 4 units. */
  const block = (x0: number, x1: number, z0: number, z1: number, mat: THREE.Material, y1 = H, solid = true) => {
    const [w, d, cx, cz] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2];
    k.box(w, y1, d, cx, 0, cz, mat, { worldUV: [4, H] });
    cap(x0, x1, z0, z1, y1);
    if (solid) k.collide(cx, cz, w, d);
  };
  /**
   * A board tipped square to the lens and sized for how near it hangs, so that a
   * texel is one art pixel and no stroke of a letter is doubled or dropped.
   */
  const sign = (text: string, x: number, y: number, z: number, fg: string, bg: string, lit = false, arrow = false) => {
    const nearer = (y + 0.24) * Math.sin(PITCH) + (z + 5.7) * Math.cos(PITCH);
    k.push(x, y, z);
    signPlate(k, turkishSign(text, fg, bg, arrow), { lit, scale: ((EYE - nearer) / EYE) * ONE_TO_ONE, tilt: PITCH });
    k.pop();
  };
  type Who = Parameters<typeof extra>[1]["who"];
  const stand = (who: Who, x: number, z: number, yaw: number, look: B.Look = {}, head = 0, scale = 1) => {
    B.passer(k, { who, x, z, yaw, head, scale }, look);
    k.collide(x, z, 0.7, 0.7);
  };

  // ======================================================================
  // Floors and walls
  // ======================================================================
  floor(-21.7, -10, BACK - 0.7, FRONT, flat(X.cobbleTexture()), 4);
  floor(-10, 21, BACK - 0.7, FRONT, flat(X.bazaarFloorTexture()), 8);
  floor(S0 - 0.6, S1 + 0.6, GATE - 0.7, BACK - 0.7, flat(X.bazaarFloorTexture()), 8);
  k.decal(5.8, BACK * -1 - 4.6, -6.8, 0.008, (BACK - 4.6) / 2, flat(plankTexture()), { worldUV: [4, 4] });
  k.decal(4.0, BACK * -1 - 4.6, -1.5, 0.008, (BACK - 4.6) / 2, flat(plankTexture()), { worldUV: [4, 4] });
  frontRail(-21.7, 21, FRONT);

  // the court's own walls
  block(-21.7, -10.4, BACK - 0.7, BACK, ashlar);
  block(-21.7, -21, BACK, FRONT, ashlar, 1.3);
  // the thick old wall between court and bazaar, and the gate through it
  block(-10.4, -9.7, BACK - 0.7, -4.1, ashlar);
  block(-10.4, -9.7, -0.7, FRONT, ashlar, 3.2);
  k.box(0.7, H - 3.35, 3.4, -10.05, 3.35, -2.4, ashlar, { worldUV: [4, H] });
  cap(-10.4, -9.7, -4.1, -0.7, H);
  for (const z of [-4.1, -0.7]) {
    k.box(0.96, 0.3, 0.3, -10.05, 0, z, toon(C.grey2));
    k.box(0.92, 0.2, 0.36, -10.05, 3.15, z, toon(C.grey5));
    // iron-bound door leaves standing open against the wall, on the court's side
    k.box(0.1, 3.0, 1.5, -10.56, 0, z + (z < -2 ? -0.75 : 0.75), B.wood("dark"), { worldUV: G });
    for (const y of [0.5, 1.5, 2.5])
      k.box(0.14, 0.1, 1.5, -10.57, y, z + (z < -2 ? -0.75 : 0.75), toon(C.ink4), { cast: false });
  }

  // shops along the back: party walls, back walls, colonnettes at the street
  block(-9.7, S0 - 0.6, BACK - 0.7, BACK, plaster);
  block(S1 + 0.6, 21, BACK - 0.7, BACK, plaster);
  for (const [x0, x1] of [
    [-3.9, -3.5],
    [0.5, 0.9],
    [16.1, 16.5],
    [20.3, 21],
  ] as const) {
    block(x0, x1, BACK, SHOP, plaster);
    B.colonnette(k, (x0 + x1) / 2, SHOP + 0.12);
  }
  B.colonnette(k, -9.45, SHOP + 0.12);
  // the vault's springers, sliced off with the walls
  const springer = (x: number, r: number, side: 1 | -1) =>
    B.vaultRib(k, x + side * r, SHOP + 0.1, {
      r,
      spring: 2.9,
      rise: r * 0.92,
      band: 0.42,
      depth: 0.36,
      ...(side > 0 ? { to: 0.72 } : { from: Math.PI - 0.72 }),
    });
  springer(-9.5, 2.9, 1);
  for (const x of [-3.7, 0.7, 16.3]) for (const side of [-1, 1] as const) springer(x, 2.1, side);
  springer(20.5, 2.1, -1);

  // ======================================================================
  // The goldsmiths' street, from the Nuruosmaniye gate to the crossing
  // ======================================================================
  block(S0 - 0.6, S0, GATE - 0.7, SHOP - 0.05, plaster);
  block(S1, S1 + 0.6, GATE - 0.7, SHOP - 0.05, plaster);
  k.box(S1 - S0, H, 0.7, SX, 0, GATE - 0.35, plaster, { worldUV: [4, H] });
  k.collide(SX, GATE - 0.35, S1 - S0, 0.7);
  // the end wall of the vault, whole, inside the last arch
  k.box(S1 - S0 - 0.2, 0.5, 0.4, SX, 2.85, GATE - 0.3, toon(C.grey5));
  B.lunette(k, SX, 3.3, GATE + 0.06, S1 - S0, 3.1);
  B.vaultRib(k, SX, GATE - 0.2, { r: 3.5, spring: 3.3, rise: 3.1, band: 0.36, depth: 0.6 });
  // the arch nearest to us, complete, with its iron tie
  B.vaultRib(k, SX, SHOP + 0.1, { r: 3.4, spring: 2.95, rise: 3.0, band: 0.72, depth: 0.55 });
  // the one between lost its crown when the set was opened
  for (const part of [{ to: 0.85 }, { from: Math.PI - 0.85 }])
    B.vaultRib(k, SX, -7.8, { r: 3.4, spring: 2.95, rise: 3.0, band: 0.6, depth: 0.4, ...part });
  for (const x of [S0 + 0.1, S1 - 0.1]) for (const z of [SHOP + 0.1, -7.8, GATE + 0.4]) B.colonnette(k, x, z, 2.95);
  const tie = toon(C.ink3);
  k.box(S1 - S0, 0.08, 0.08, SX, 3.5, SHOP + 0.1, tie);
  // the season's flags hang from it: Galatasaray took the league in the middle of May
  const cloths = (
    [
      [5.7, X.championsTexture()],
      [9.9, X.flagTexture()],
    ] as const
  ).map(([x, map]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.35).translate(0, -0.675, 0),
      toon(WHITE, { map, emissive: C.ink3, side: THREE.DoubleSide }),
    );
    m.position.set(x, 3.53, SHOP + 0.2);
    return m;
  });

  // the gate: a marble arch, iron leaves folded back, daylight and the mosque beyond
  B.archPanel(k, SX, 0, GATE + 0.1, 3.3, 3.3, litGate());
  for (const s of [-1, 1]) {
    k.box(0.42, 1.95, 0.34, SX + s * 1.86, 0, GATE + 0.12, toon(C.grey5));
    k.box(0.56, 0.18, 0.44, SX + s * 1.86, 1.9, GATE + 0.12, toon(C.grey6));
    k.push(SX + s * 2.05, 0, GATE + 0.8, -s * 1.25);
    for (let i = 0; i < 6; i++) k.box(0.05, 3.0, 0.05, -0.5 + i * 0.2, 0, 0, toon(C.ink4));
    for (const y of [0.1, 1.0, 2.0, 2.95]) k.box(1.1, 0.07, 0.07, 0, y, 0, toon(C.ink3));
    k.pop();
    k.collide(SX + s * 2.4, GATE + 0.7, 1.4, 1.2);
  }
  B.voussoirs(k, SX, 1.95, GATE + 0.14, 1.65, 1.38, C.grey5, C.grey6);
  sign("NURUOSMANİYE", SX, 3.45, GATE + 0.12, C.brass3, C.green1, true);
  k.decal(3.6, 0.5, SX, 0.012, GATE + 0.75, toon(C.ink3));
  for (let i = 0; i < 17; i++) k.box(0.08, 0.02, 0.46, SX - 1.68 + i * 0.21, 0.01, GATE + 0.75, toon(C.grey2));
  k.spot("exit", SX, 1.8, -10.2, { reach: 3.0 });

  // stone sills with the jewellers' lit cases on both sides, a ramp up to each door
  for (const [x, side, seed] of [
    [S0 + 0.42, 1, 3],
    [S1 - 0.42, -1, 11],
  ] as const) {
    k.box(0.98, 0.16, 5.3, x, 0, -7.2, toon(C.grey4));
    B.goldCase(k, x - side * 0.02, -9.15, 1.35, side, seed);
    B.goldCase(k, x - side * 0.02, -6.05, 2.5, side, seed + 4);
    k.collide(x, -7.2, 0.95, 5.3);
    // necklaces on dark busts along the wall
    for (let z = -9.6; z < -5; z += 0.62) {
      if (Math.abs(z + 7.8) < 0.5) continue;
      k.cyl(0.08, 0.16, 0.34, x - side * 0.2, 1.32, z, toon(C.ink4), 7);
      k.add(new THREE.TorusGeometry(0.12, 0.025, 4, 8), x - side * 0.17, 1.52, z + 0.08, toon(C.brass3), {
        rot: [-0.6, 0, 0],
        cast: false,
      });
    }
  }
  // the owner on his stool by the door, as they all sit
  k.box(0.6, 0.06, 0.6, 5.5, 0.66, -7.75, B.wood("mid"));
  for (const s of [-0.22, 0.22]) k.box(0.08, 0.66, 0.5, 5.5 + s, 0, -7.75, B.wood("dark"));
  extra(k, { who: "townman", x: 5.55, z: -7.75, yaw: 1.0, pose: "sit", y: -0.45, head: 0.5 });
  k.collide(5.55, -7.75, 0.9, 0.9);
  stand(
    "townwoman",
    9.75,
    -7.5,
    1.2,
    {
      recolor: [
        [C.red2, C.blue2],
        [C.red1, C.blue1],
      ],
      scarf: C.grey6,
    },
    0.2,
    0.96,
  );
  stand(
    "townman",
    9.5,
    -6.3,
    2.0,
    {
      recolor: [
        [C.blue1, C.grey5],
        [C.blue0, C.grey4],
      ],
    },
    -0.4,
  );

  // the fountain where the streets cross
  k.push(9.75, 0, -2.35);
  B.pillarFountain(k);
  k.pop();
  // the stones about it never dry
  for (const [x, z, r] of [
    [8.35, -1.75, 0.42],
    [8.1, -2.2, 0.28],
    [8.6, -1.25, 0.24],
    [11.1, -1.6, 0.34],
  ] as const)
    k.cyl(r, r, 0.012, x, 0, z, toon(C.grey1), 9, { cast: false });
  k.spot("fountain", 9.75, 2.0, -2.35, { reach: 2.7 });
  // a yellow board at the corner, telling which way the booksellers are
  sign("SAHAFLAR", 2.9, 3.4, SHOP + 0.4, C.ink1, C.brass3, true, true);

  // ======================================================================
  // The carpet sellers' street, back side, from the court to the police post
  // ======================================================================
  // --- Osman ---------------------------------------------------------------
  B.stallShelves(k, -7.6, BACK + 0.42, 3.5, 3.45, 3);
  B.stallShelves(k, -4.95, BACK + 0.42, 1.6, 3.45, 11);
  // the side walls are books too, seen from above as a ledge of piles
  for (const [x, ry] of [
    [-9.35, Math.PI / 2],
    [-4.2, -Math.PI / 2],
  ] as const) {
    k.push(x, 0, -7.0, ry);
    B.stallShelves(k, 0, 0, 2.6, 2.6, 19);
    k.pop();
    for (let i = 0; i < 4; i++) B.bookPile(k, x, 2.74, -8.0 + i * 0.62, 1 + (i % 3), 70 + i);
  }
  sign("HŰSÉGKÖNYV", -6.7, 2.95, BACK + 0.55, C.grey6, C.red2, true);
  sign("OSMAN KİTAP", -6.7, H + 0.08, BACK - 0.2, C.brass3, C.green1, true);
  // the price book, chained to the end of the shelf
  k.box(0.62, 0.18, 0.44, -4.95, 1.66, BACK + 0.8, toon(C.red3), { rot: [0.1, 0.15, 0] });
  k.box(0.54, 0.1, 0.05, -4.95, 1.7, BACK + 1.02, toon(C.grey5), { rot: [0.1, 0.15, 0] });
  k.box(0.7, 0.1, 0.5, -4.95, 1.54, BACK + 0.78, B.wood("mid"));
  k.spot("pricebook", -4.95, 2.2, BACK + 0.9, { reach: 2.6 });
  // where he keeps the tea: he turns his back on the counter to pour
  k.box(0.9, 1.1, 0.7, -8.7, 0, -5.95, B.wood("mid"), { worldUV: G });
  B.caydanlik(k, -8.7, 1.1, -5.95);
  k.collide(-8.8, -5.95, 0.9, 0.7);
  k.decal(3.4, 2.0, -6.6, 0.014, -6.7, flat(X.kilimTexture(3.4, 2.0, "red")));
  for (const [x, z, n, seed] of [
    [-8.4, -8.0, 8, 41],
    [-7.7, -8.2, 5, 43],
    [-6.0, -8.15, 7, 45],
    [-5.35, -5.0, 4, 47],
  ] as const)
    B.bookPile(k, x, 0, z, n, seed);
  k.collide(-7.2, -8.2, 3.3, 0.6);
  // the counter, open at its right end
  k.box(3.7, 0.14, 1.1, -7.75, 1.4, -4.75, B.wood("light"), { worldUV: G });
  k.box(3.5, 1.4, 0.85, -7.75, 0, -4.8, B.wood("dark"), { worldUV: G });
  for (let i = 0; i < 4; i++) {
    k.box(0.7, 0.9, 0.05, -9.1 + i * 0.9, 0.26, -4.36, B.wood("mid"), { worldUV: G });
    k.box(0.16, 0.16, 0.04, -9.1 + i * 0.9, 0.64, -4.33, toon(C.brass2), { rot: [0, 0, 0.78] });
  }
  k.collide(-7.75, -4.75, 3.7, 1.1);
  // open notebook, spike with receipts, the matchbook
  B.propOr(k, "openBook", -6.75, 1.54, -4.7, 0.12, () => {
    k.box(0.92, 0.04, 0.62, 0, 0, 0, toon(C.red2));
    for (const s of [-1, 1])
      k.box(0.42, 0.05, 0.56, s * 0.22, 0.03, 0, toon(s > 0 ? C.grey5 : C.grey6), { rot: [0, 0, -s * 0.06] });
  });
  k.cyl(0.1, 0.12, 0.05, -7.5, 1.54, -4.55, toon(C.brass1), 8);
  k.box(0.025, 0.42, 0.025, -7.5, 1.58, -4.55, toon(C.grey4));
  k.box(0.28, 0.015, 0.34, -7.5, 1.8, -4.55, toon(C.grey6), { rot: [0, 0.4, 0] });
  k.push(-6.12, 1.54, -4.55, 0.5);
  P.matchbook(k);
  k.pop();
  B.teaGlass(k, -7.95, 1.54, -4.5);
  B.teaGlass(k, -8.3, 1.54, -4.95);
  k.box(0.22, 0.03, 0.22, -7.2, 1.55, -5.0, toon(C.brass2), { rot: [0, 0.4, 0] });
  B.bookPile(k, -8.6, 1.54, -4.6, 3, 47);
  // his lamp
  k.cyl(0.2, 0.26, 0.1, -9.15, 1.54, -4.6, toon(C.brass1), 10);
  k.cyl(0.04, 0.04, 0.62, -9.15, 1.62, -4.6, toon(C.brass2), 6);
  k.cyl(0.16, 0.34, 0.3, -9.15, 2.2, -4.6, toon(C.green3, { emissive: C.green1, side: THREE.DoubleSide }), 10);
  k.sphere(0.07, -9.15, 2.16, -4.6, glow(C.light, 2.4), { cast: false });
  k.spot("counter", -6.4, 2.0, -4.5, { reach: 2.1 });
  k.spot("papers", -7.9, 2.0, -4.4, { reach: 2.2 });
  B.stool(k, -7.0, -6.4, C.green3);
  k.spot("osman", -7.0, 0, -6.2, { reach: 3.2 });

  // --- the binder ------------------------------------------------------------
  B.stallShelves(k, -1.5, BACK + 0.42, 3.6, 2.5, 29);
  // hides and marbled papers hung to dry over it
  k.box(3.7, 0.06, 0.06, -1.5, 4.25, BACK + 0.2, toon(C.wood4));
  [C.red3, C.wood5, C.green3, C.blue2, C.wood6, C.red4].forEach((hue, i) => {
    k.box(0.5, 0.95 + (i % 2) * 0.24, 0.04, -3.0 + i * 0.6, 3.2 - (i % 2) * 0.24, BACK + 0.24, toon(hue), {
      rot: [0, 0, (i - 2) * 0.03],
    });
  });
  // a narrow bench right across the mouth of the shop
  k.box(3.8, 0.14, 1.2, -1.5, 1.3, -5.0, B.wood("light"), { worldUV: G });
  for (const sx of [-1.75, 1.75])
    for (const sz of [-0.45, 0.45]) k.box(0.16, 1.3, 0.16, -1.5 + sx, 0, -5.0 + sz, B.wood("mid"));
  k.box(3.4, 0.08, 0.9, -1.5, 0.4, -5.0, B.wood("mid"), { worldUV: G });
  for (const [x, n] of [
    [-2.7, 3],
    [-1.9, 4],
    [-0.6, 3],
  ] as const)
    B.bookPile(k, x, 0.48, -4.9, n, 60 + n);
  k.collide(-1.5, -5.0, 4.0, 1.2);
  // the screw press with something red in it
  k.push(-2.55, 1.44, -5.0);
  k.box(0.9, 0.14, 0.7, 0, 0, 0, toon(C.wood4));
  k.box(0.7, 0.16, 0.5, 0, 0.14, 0, toon(C.red4));
  k.box(0.9, 0.14, 0.7, 0, 0.3, 0, toon(C.wood4));
  for (const sx of [-0.38, 0.38]) k.cyl(0.04, 0.04, 0.8, sx, 0, 0, toon(C.grey2), 6);
  k.box(0.96, 0.1, 0.14, 0, 0.76, 0, toon(C.ink4));
  k.cyl(0.05, 0.05, 0.5, 0, 0.46, 0, toon(C.grey4), 6);
  k.cyl(0.26, 0.26, 0.05, 0, 0.96, 0, toon(C.ink3), 10);
  k.pop();
  // sewing frame, glue pot, tools, loose sheets
  k.push(-0.55, 1.44, -5.05);
  k.box(1.0, 0.06, 0.5, 0, 0, 0, B.wood("mid"));
  for (const sx of [-0.46, 0.46]) k.box(0.07, 0.8, 0.07, sx, 0.06, -0.15, B.wood("dark"));
  k.box(1.0, 0.07, 0.07, 0, 0.84, -0.15, B.wood("dark"));
  for (let i = 0; i < 5; i++) k.box(0.02, 0.78, 0.02, -0.28 + i * 0.14, 0.06, -0.15, toon(C.grey6), { cast: false });
  k.box(0.5, 0.12, 0.34, 0, 0.06, 0.05, toon(C.grey5));
  k.pop();
  k.cyl(0.14, 0.16, 0.22, 0.2, 1.44, -4.7, toon(C.ink3), 8);
  k.cyl(0.02, 0.02, 0.4, 0.25, 1.6, -4.7, toon(C.wood6), 4, { rot: [0, 0, -0.5] });
  for (let i = 0; i < 4; i++)
    k.box(0.04, 0.03, 0.4, -1.75 + i * 0.1, 1.44, -4.65, toon(i % 2 ? C.grey4 : C.wood7), { rot: [0, 0.2 * i, 0] });
  k.box(0.5, 0.02, 0.36, -1.35, 1.44, -4.95, toon(C.grey6), { rot: [0, -0.3, 0] });
  B.bookPile(k, -3.1, 0, -7.6, 9, 57);
  B.bookPile(k, -2.4, 0, -7.9, 6, 58);
  B.bookPile(k, 0.1, 0, -7.7, 10, 59);
  k.collide(-1.5, -7.8, 4.0, 0.7);
  sign("CİLTÇİ", -0.5, H + 0.08, BACK - 0.2, C.grey6, C.wood3, true);
  k.spot("binder", -1.5, 0, -6.25, { reach: 3.6 });

  // --- the lamp seller ---------------------------------------------------------
  for (const x of [1.15, 3.5]) k.box(0.08, 3.6, 0.08, x, 0, -5.0, toon(C.ink4));
  for (const z of [-5.0, -6.6]) k.box(2.8, 0.07, 0.07, 2.32, 3.6 + (z < -6 ? 0.5 : 0), z, toon(C.ink4));
  // a counter of globes and brass at the front
  k.box(2.7, 0.8, 0.8, 2.3, 0, -4.75, B.wood("dark"), { worldUV: G });
  B.brassware(k, 2.4, 0.8, -4.75, 3);
  // a stick of incense in a brass cup, at the corner nearest the street
  k.cyl(0.1, 0.07, 0.14, 1.12, 0.8, -4.5, toon(C.brass3), 8);
  k.box(0.03, 0.34, 0.03, 1.12, 0.9, -4.5, toon(C.wood5), { rot: [0, 0, -0.25], cast: false });
  k.sphere(0.04, 1.17, 1.24, -4.5, glow(C.red5, 1.6), { cast: false });
  k.collide(2.3, -6.8, 2.8, 4.9);
  extra(k, { who: "cabbie", x: 2.9, z: -6.0, yaw: 0.1, pose: "stand" });
  k.spot("lantern", 2.3, 1.7, -4.4, { reach: 2.4 });

  // --- the carpet dealer -------------------------------------------------------
  for (const [x, y, w, h, hue] of [
    [12.75, 2.75, 1.5, 2.9, "red"],
    [14.2, 2.95, 1.2, 2.5, "teal"],
    [15.45, 2.75, 1.1, 2.9, "red"],
  ] as const)
    k.panel(w, h, x, y, BACK + 0.08, flat(X.kilimTexture(w, h, hue)));
  k.box(4.0, 0.07, 0.1, 14.0, 4.3, BACK + 0.12, toon(C.brass1));
  B.rugStack(k, 12.7, -7.9, 9, 1, 1.4, 1.2);
  B.rugStack(k, 14.3, -8.0, 6, 2, 1.5, 1.2);
  B.rugStack(k, 12.65, -5.6, 5, 4, 1.3, 1.4);
  B.rugStack(k, 15.45, -7.5, 7, 3, 1.1, 1.6);
  for (const [x, z, hue, h] of [
    [15.8, -5.9, C.red3, 2.0],
    [15.45, -5.7, C.blue2, 1.8],
    [15.8, -5.35, C.green3, 1.6],
    [12.0, -4.6, C.red3, 1.9],
  ] as const)
    B.rugRoll(k, x, z, hue, h, 0.05);
  k.collide(14.0, -7.2, 4.2, 4.1);
  k.collide(12.4, -4.8, 1.2, 1.0);
  k.collide(15.7, -5.0, 0.9, 1.2);
  // the blue kilim he has just thrown open at your feet
  k.decal(2.5, 1.5, 13.9, 0.014, -3.75, flat(rugTexture(2.5, 1.5, "navy")));
  extra(k, { who: "townman", x: 13.9, z: -4.95, yaw: -0.15, pose: "stand", recolor: [[C.blue1, C.wood4]] });
  k.spot("carpet", 14.0, 2.2, -4.6, { reach: 2.7 });
  sign("HALI KİLİM", 14.0, H + 0.08, BACK - 0.2, C.grey6, C.red2, true);
  // the shop cat, on the softest pile
  const cat = new Kit();
  cat.sphere(0.32, 0, 0.2, 0, toon(C.brass1), { squash: [1.35, 0.7, 1] });
  for (const x of [-0.16, 0.02, 0.2]) cat.box(0.05, 0.02, 0.4, x, 0.41, 0, toon(C.wood4), { cast: false });
  cat.sphere(0.18, -0.28, 0.32, 0.22, toon(C.brass2));
  for (const s of [-1, 1]) cat.box(0.07, 0.12, 0.05, -0.28 + s * 0.1, 0.44, 0.22, toon(C.brass1));
  const tail = new Kit();
  tail.box(0.42, 0.09, 0.1, -0.2, 0, 0, toon(C.brass2));
  tail.box(0.12, 0.09, 0.11, -0.42, 0, 0, toon(C.wood4));

  // --- the police post ---------------------------------------------------------
  sign("POLİS", 18.3, 3.95, BACK + 0.2, C.grey6, C.blue1, true);
  k.panel(1.2, 0.8, 19.4, 2.75, BACK + 0.06, flat(X.flagTexture(), C.red1));
  k.panel(0.66, 0.84, 18.35, 2.8, BACK + 0.06, toon(C.ink3));
  k.panel(0.54, 0.7, 18.35, 2.8, BACK + 0.08, toon(C.grey5));
  k.box(0.22, 0.3, 0.02, 18.35, 2.6, BACK + 0.09, toon(C.ink4));
  k.box(1.5, 0.9, 0.05, 17.4, 2.2, BACK + 0.05, toon(C.wood5));
  for (let i = 0; i < 6; i++)
    k.box(
      0.3,
      0.32,
      0.02,
      16.95 + (i % 3) * 0.44,
      2.32 + Math.floor(i / 3) * 0.38,
      BACK + 0.09,
      toon(i % 2 ? C.grey6 : C.grey5),
    );
  k.push(17.15, 0, BACK + 0.65);
  P.filingCabinet(k);
  k.pop();
  k.collide(17.15, BACK + 0.65, 1.2, 1.2);
  k.box(2.8, 0.12, 1.2, 18.35, 1.34, -5.25, B.wood("dark"), { worldUV: G });
  k.box(2.7, 1.34, 0.1, 18.35, 0, -4.73, B.wood("mid"), { worldUV: G });
  for (const sx of [-1.28, 1.28]) k.box(0.14, 1.34, 1.1, 18.35 + sx, 0, -5.25, B.wood("mid"), { worldUV: G });
  k.box(0.9, 0.3, 0.02, 18.35, 0.7, -4.66, toon(C.brass1));
  k.collide(18.35, -5.25, 3.7, 1.2);
  B.propOr(k, "computerCRT", 19.2, 1.46, -5.35, -0.5, () => {
    k.box(0.9, 0.1, 0.6, 0, 0, 0, toon(C.grey4));
    k.box(0.86, 0.68, 0.66, 0, 0.1, -0.05, toon(C.grey4));
    k.panel(0.66, 0.48, 0, 0.46, 0.29, glow(C.blue3, 0.9));
  });
  B.propOr(k, "deskFan", 17.25, 1.46, -5.45, 0.4, () => {
    k.cyl(0.2, 0.24, 0.06, 0, 0, 0, toon(C.ink3), 10);
    k.box(0.05, 0.5, 0.05, 0, 0.06, 0, toon(C.grey3));
    k.cyl(0.32, 0.32, 0.1, 0, 0.45, 0.08, toon(C.grey5), 12, { rot: [Math.PI / 2, 0, 0] });
  });
  // rubber stamps, the pad, the form and his third glass
  for (let i = 0; i < 3; i++) {
    k.cyl(0.07, 0.09, 0.12, 17.7 + i * 0.22, 1.46, -4.95, toon(C.wood4), 8);
    k.sphere(0.07, 17.7 + i * 0.22, 1.64, -4.95, toon(C.ink2));
  }
  k.box(0.4, 0.04, 0.28, 18.4, 1.46, -4.9, toon(C.blue1));
  k.box(0.5, 0.03, 0.36, 18.4, 1.46, -5.4, toon(C.grey5), { rot: [0, 0.2, 0] });
  for (const x of [17.7, 17.95, 18.2]) B.teaGlass(k, x, 1.46, -5.5);
  k.spot("officer", 18.3, 0, -6.3, { reach: 3.4 });
  k.push(18.3, 0, -6.5, 0);
  P.clientChair(k);
  k.pop();
  k.collide(19.7, -7.6, 1.2, 2.4);

  // ======================================================================
  // The other side of the street: stalls seen from behind their counters
  // ======================================================================
  k.collide(5.3, (STALL + FRONT) / 2 + 0.05, 30.1, FRONT - STALL);
  k.box(30, 0.14, 0.26, 5.3, 0, STALL + 0.13, toon(C.grey4));
  for (const x of [-4.4, 0.3, 4.8, 9.0, 13.2, 17.2]) {
    k.box(0.34, 1.15, 2.6, x, 0, 1.7, plaster, { worldUV: [4, H] });
    cap(x - 0.17, x + 0.17, 0.4, FRONT, 1.15);
  }
  block(20.3, 21, SHOP, FRONT, plaster);
  /** A counter along the street's edge, `y` high. */
  const counter = (x: number, w: number, y: number, tone: "dark" | "mid" | "light" = "mid") => {
    k.box(w, y, 0.95, x, 0, 0.85, B.wood("dark"), { worldUV: G });
    k.box(w + 0.1, 0.1, 1.05, x, y, 0.85, B.wood(tone), { worldUV: G });
  };
  /** A clip lamp on a pole, the stalls' own light. */
  const poleLamp = (x: number, z: number, h: number) => {
    k.box(0.06, h, 0.06, x, 0, z, toon(C.ink4));
    k.cyl(0.1, 0.24, 0.18, x, h, z - 0.1, toon(C.grey3, { side: THREE.DoubleSide }), 8, { rot: [0.5, 0, 0] });
    k.sphere(0.08, x, h + 0.02, z - 0.16, glow(C.light, 2.2), { cast: false });
  };
  // second-hand books, overflow of the row
  k.push(-7.1, 0, 0.95);
  B.flatTable(k, 4.3, 1.3, 81, C.green2);
  k.pop();
  B.crate(k, -8.8, 2.3, 0, 0.2);
  B.bookPile(k, -8.8, 0.8, 2.3, 4, 83);
  B.crate(k, -7.6, 2.4, 0, -0.15);
  B.bookPile(k, -6.4, 0, 2.3, 7, 85);
  B.bookPile(k, -5.7, 0, 2.5, 5, 86);
  // leather
  counter(-2.05, 4.1, 0.95);
  B.bags(k, -2.05, 1.05, 0.65, 3.9, 21);
  B.bags(k, -2.05, 1.05, 1.1, 3.9, 22);
  for (const [x, c] of [
    [-3.4, C.wood5],
    [-2.5, C.red3],
    [-1.0, C.wood6],
  ] as const) {
    k.cyl(0.42, 0.42, 0.42, x, 0, 2.25, toon(c), 10);
    k.cyl(0.3, 0.42, 0.08, x, 0.42, 2.25, toon(c === C.red3 ? C.brass2 : C.wood7), 10);
  }
  // copper and brass
  counter(2.55, 4.0, 0.75, "dark");
  B.brassware(k, 1.8, 0.85, 0.9, 31);
  B.brassware(k, 3.8, 0.85, 0.85, 33);
  B.brassware(k, 2.4, 0.0, 2.2, 35);
  // the tea hearth: a niche of a kitchen, two pots always on
  counter(6.9, 3.7, 1.05, "light");
  k.box(3.8, 0.03, 1.0, 6.9, 1.15, 0.85, toon(C.grey4));
  B.caydanlik(k, 6.0, 1.18, 0.75);
  B.caydanlik(k, 6.75, 1.18, 0.85);
  for (let i = 0; i < 8; i++) B.teaGlass(k, 7.4 + (i % 4) * 0.27, 1.18, 0.62 + Math.floor(i / 4) * 0.32);
  k.box(0.34, 0.24, 0.24, 8.5, 1.18, 1.1, toon(C.grey6));
  k.cyl(0.3, 0.26, 0.5, 5.6, 0, 2.2, toon(C.blue2), 10);
  k.cyl(0.36, 0.36, 0.9, 7.9, 0, 2.3, toon(C.grey3), 10);
  k.cyl(0.38, 0.38, 0.05, 7.9, 0.9, 2.3, toon(C.grey5), 10);
  // shawls in stacks
  counter(11.1, 3.7, 0.9);
  for (let i = 0; i < 14; i++) {
    const c = [C.red4, C.dusk1, C.neonTeal, C.brass3, C.blue2, C.red2, C.green4][i % 7]!;
    const x = 9.55 + (i % 7) * 0.52;
    for (let j = 0; j < 2 + ((i * 3) % 3); j++)
      k.box(0.44, 0.09, 0.4, x, 1.0 + j * 0.09, 0.62 + Math.floor(i / 7) * 0.46, toon(j % 2 ? c : C.grey5));
  }
  // painted plates tipped toward the street, and the ones waiting flat behind
  counter(15.2, 3.6, 0.8);
  k.box(3.5, 0.06, 1.0, 15.2, 0.92, 0.85, toon(C.red1));
  k.decal(3.5, 1.0, 15.2, 0.99, 0.85, flat(X.platesTexture(), C.ink3), { worldUV: [2, 2] });
  k.decal(3.0, 1.0, 15.2, 0.02, 2.3, flat(X.platesTexture(), C.ink3), { worldUV: [2, 2] });
  // a stack of crates and a hand cart past the last stall
  B.crate(k, 18.2, 1.0, 0, 0.1);
  B.crate(k, 18.3, 1.05, 0.8, -0.2);
  B.crate(k, 19.4, 1.4, 0, 0.3);
  k.box(1.6, 0.1, 1.0, 18.8, 0.5, 2.45, B.wood("light"));
  for (const s of [-0.6, 0.6])
    k.cyl(0.26, 0.26, 0.1, 18.8 + s, 0, 2.98, toon(C.ink3), 10, { rot: [Math.PI / 2, 0, 0] });
  for (const [x, h] of [
    [-4.4, 2.5],
    [4.8, 2.5],
    [13.2, 2.4],
  ] as const)
    poleLamp(x, 1.3, h);

  // the stallkeepers, sitting with their backs to us
  for (const [who, x, z, yaw] of [
    ["youth", -1.75, 2.25, 2.9],
    ["oldman", 11.0, 2.3, 3.4],
  ] as const) {
    k.box(0.6, 0.6, 0.6, x, 0, z, B.wood("dark"));
    extra(k, { who, x, z, yaw, pose: "sit", y: -0.5 });
  }

  // the tea man, his tray on its three chains
  k.spot("teaman", 6.55, 0, -1.15, { face: 0.3 });
  k.cyl(0.36, 0.36, 0.04, 7.2, 1.35, -1.05, toon(C.brass2), 12);
  for (const a of [0, 2.1, 4.2])
    k.box(0.02, 0.75, 0.02, 7.2 + Math.sin(a) * 0.18, 1.38, -1.05 + Math.cos(a) * 0.18, toon(C.brass1), {
      rot: [Math.cos(a) * 0.24, 0, -Math.sin(a) * 0.24],
    });
  for (const dx of [-0.14, 0.1]) B.teaGlass(k, 7.2 + dx, 1.37, -1.05 + dx * 0.6);

  // where Osman's customer sits: two stools and a brass tray against the stalls
  B.stool(k, -8.7, -0.62);
  k.collide(-8.7, -0.62, 0.85, 0.85);
  B.teaTable(k, -7.65, -0.6);
  B.stool(k, -6.55, -0.6, C.blue2);
  k.collide(-6.55, -0.6, 0.85, 0.85);
  k.spot("stool", -6.55, 1.4, -0.9, { reach: 2.4 });
  B.propOr(k, "samovar", -5.55, 0, -0.45, 0, () => {
    k.cyl(0.24, 0.3, 0.16, 0, 0, 0, toon(C.brass1), 10);
    k.cyl(0.3, 0.22, 0.62, 0, 0.16, 0, toon(C.brass2), 12);
    k.cyl(0.12, 0.3, 0.26, 0, 0.78, 0, toon(C.brass3), 12);
  });
  k.collide(-5.55, -0.45, 0.7, 0.7);

  // people in the street, kept to the sides
  stand("oldman", 0.0, -0.75, 2.8, { cap: C.grey2 }, 0.3, 0.97);
  // a tourist, two shoppers, a porter with a carpet on his shoulder
  stand(
    "youth",
    3.1,
    -0.75,
    0.9,
    {
      recolor: [
        [C.green3, C.red5],
        [C.green2, C.red4],
      ],
      pack: C.blue2,
    },
    -0.3,
  );
  stand("townwoman", 12.3, -0.7, 2.6, {
    recolor: [
      [C.red2, C.dusk0],
      [C.red1, C.ink5],
    ],
    bag: C.grey6,
  });
  stand(
    "florist",
    13.2,
    -0.8,
    -2.2,
    {
      recolor: [
        [C.green3, C.grey4],
        [C.wood5, C.ink4],
      ],
      scarf: C.dusk1,
    },
    0,
    0.94,
  );
  stand("cabbie", 17.0, -1.0, -1.7, { rug: C.red3 });

  // ======================================================================
  // Sahaflar: the booksellers' court
  // ======================================================================
  for (const [x, name] of [
    [-19.0, 0],
    [-15.7, 1],
    [-12.4, 2],
  ] as const) {
    // a shop front all books, a lamp inside, its sheet awning rolled out over the tables
    k.box(3.1, 2.6, 0.16, x, 0.9, BACK + 0.04, toon(C.wood2));
    for (const y of [1.5, 2.3, 3.05])
      k.panel(2.9, 0.68, x, y, BACK + 0.14, flat(booksTexture(2.9, 0.68, name * 9 + Math.round(y * 3)), C.wood2));
    for (const y of [1.9, 2.68]) k.box(2.9, 0.07, 0.2, x, y, BACK + 0.14, toon(C.wood4));
    B.coverTable(k, x, BACK + 1.0, 3.05, 5 + name * 3);
    k.add(
      new THREE.PlaneGeometry(3.2, 0.9),
      x,
      3.72,
      BACK + 0.42,
      toon([C.grey5, C.green3, C.grey5][name]!, { side: THREE.DoubleSide }),
      {
        rot: [-0.95, 0, 0],
      },
    );
    k.box(3.2, 0.2, 0.04, x, 3.28, BACK + 0.78, toon([C.red3, C.grey5, C.red3][name]!));
  }
  // hung to the right, clear of the case file in the corner of the screen
  sign("SAHAFLAR ÇARŞISI", -13.1, H + 0.08, BACK - 0.2, C.ink1, C.grey4, true);
  // the row along the western wall, seen from above: tables, chairs, sellers' stools
  for (const [z, seed] of [
    [-5.6, 91],
    [-1.9, 93],
  ] as const) {
    k.push(-20.35, 0, z, Math.PI / 2);
    B.flatTable(k, 3.0, 1.2, seed, seed % 4 ? C.blue1 : C.red2);
    k.pop();
  }
  // trees in their stone bed, and people sitting on its edge
  B.treeBed(k, -18.1, -14.7, -5.4, -2.4);
  B.planeTree(k, -17.1, -4.2, 0.7, -0.25, 13);
  B.planeTree(k, -15.6, -3.9, 0.7, 0.35, 29);
  for (const [who, x, yaw] of [
    ["youth", -17.4, 0.5],
    ["oldman", -15.4, -0.35],
  ] as const)
    extra(k, { who, x, z: -2.25, yaw, pose: "sit", y: -0.42 });
  k.collide(-16.6, -2.1, 2.2, 0.8);
  // the first printer, before the trees
  B.bust(k, -13.6, -3.4);
  k.spot("bust", -13.6, 2.6, -3.4, { reach: 3.0 });
  // more tables along the open side
  for (const [x, z, w, seed, ry] of [
    [-18.0, 2.0, 3.2, 95, 0.06],
    [-13.9, 2.1, 3.0, 97, -0.05],
  ] as const) {
    k.push(x, 0, z, ry);
    B.flatTable(k, w, 1.3, seed, C.green2);
    k.pop();
  }
  k.push(-11.3, 0, 1.7, -Math.PI / 2);
  P.bench(k, 2.2);
  k.pop();
  stand("townman", -14.1, 0.9, 0.2, {
    recolor: [
      [C.blue1, C.wood5],
      [C.blue0, C.wood3],
    ],
    bag: C.brass3,
  });
  stand("youth", -11.6, -6.2, 2.9, {
    recolor: [
      [C.green3, C.blue3],
      [C.green2, C.blue2],
    ],
    pack: C.wood3,
  });
  for (const [x, z, turn] of [
    [-12.1, -1.6, 0.4],
    [-11.7, -2.4, 2.2],
    [-13.0, -0.7, 4.0],
    [-19.0, 0.4, 1.1],
  ]) {
    k.push(x!, 0, z!);
    pigeon(k, turn!);
    k.pop();
  }

  // ======================================================================
  // Lights
  // ======================================================================
  const animated = new THREE.Group();
  const swings: { g: THREE.Group; phase: number; amp: number }[] = [];
  /** A mosaic lantern swinging from (x, y, z). */
  const hang = (x: number, y: number, z: number, hue: "teal" | "amber" | "red" | "blue", drop: number, size = 1) => {
    const lk = new Kit();
    B.lantern(lk, hue, drop, size);
    const g = lk.build();
    g.position.set(x, y, z);
    animated.add(g);
    swings.push({ g, phase: x * 1.7 + z, amp: 0.025 });
  };
  hang(SX, 3.5, SHOP + 0.1, "amber", 0.35, 1.3);
  hang(1.45, 3.6, -4.95, "teal", 0.1, 1.1);
  hang(3.2, 3.6, -4.95, "amber", 0.35, 1.1);

  const lamp = (
    pos: [number, number, number],
    color: string,
    intensity: number,
    distance: number,
    more: { shadow?: boolean; flicker?: "bulb"; decay?: number } = {},
  ) => k.light({ kind: "point", pos, color, intensity, distance, decay: 1.5, ...more });
  // Osman's counter lamp: the warm heart of the set
  lamp([-9.0, 2.6, -4.2], "#ffd59a", 13, 11, { shadow: true, decay: 1.6 });
  lamp([-6.2, 3.7, -7.4], "#ffcf8a", 7, 6);
  // the binder's work lamp, hung over the bench
  k.cyl(0.18, 0.3, 0.22, -1.5, 3.2, -5.4, toon(C.green3, { emissive: C.green1, side: THREE.DoubleSide }), 10);
  k.box(0.03, 1.2, 0.03, -1.5, 3.4, -5.4, toon(C.ink4), { cast: false });
  k.sphere(0.07, -1.5, 3.17, -5.4, glow(C.light, 2.4), { cast: false });
  lamp([-1.5, 3.0, -4.9], "#ffd59a", 10, 8, { flicker: "bulb", decay: 1.6 });
  // the lamp shop throws colour on the stones before it
  lamp([2.9, 2.6, -4.0], "#ffb066", 9, 8, { flicker: "bulb" });
  lamp([1.2, 2.2, -3.4], "#39d0c8", 5, 6);
  // gold under white bulbs
  lamp([5.6, 2.3, -6.4], "#ffe6b8", 6, 6);
  lamp([10.0, 2.3, -6.4], "#ffe6b8", 6, 6);
  lamp([13.9, 3.6, -6.4], "#ffc27a", 11, 9);
  lamp([18.3, 3.4, -5.0], "#c9dbe6", 7, 7);
  lamp([6.4, 1.9, 0.0], "#ff8a5a", 4, 5);
  // the stalls' clip lamps
  lamp([-3.4, 2.6, 0.7], "#ffc27a", 5, 7);
  lamp([13.6, 2.6, 0.7], "#ffc27a", 6, 8);
  // daylight: through the gate, and down through the lantern of the crossing
  lamp([SX, 2.4, -9.6], "#dfe8ff", 9, 8);
  lamp([8.6, 5.4, -2.2], "#c9dbf0", 7, 8);
  // late sun on the open court, through the planes
  k.light({
    kind: "spot",
    pos: [-27, 20, 9],
    target: new THREE.Vector3(-15.6, 0, -3.6),
    color: "#ffd59a",
    intensity: 3.0,
    distance: 0,
    decay: 0,
    angle: 0.24,
    level: sky,
    shadow: true,
  });
  lamp([-17.4, 2.6, BACK + 1.6], "#ffcf8a", 4, 6);
  lamp([-13.6, 2.6, BACK + 1.6], "#ffcf8a", 4, 6);

  const group = k.build();
  group.add(animated);
  for (const m of cloths) group.add(m);
  for (const [y, z, seed] of [
    [3.6, -5.0, 5],
    [4.1, -6.6, 6],
    [4.4, -8.4, 7],
  ] as const) {
    const g = B.lampCluster(seed === 5 ? 2.4 : 2.5, 9, seed);
    g.position.set(2.32, y, z);
    group.add(g);
    swings.push({ g, phase: seed * 2.1, amp: 0.014 });
  }
  const catGroup = cat.build();
  catGroup.position.set(12.6, 0.78, -5.4);
  const tailGroup = tail.build();
  tailGroup.position.set(0.36, 0.1, 0.3);
  catGroup.add(tailGroup);
  group.add(catGroup);

  // shafts from the skylights in the vault's flank, and the bright patches they end in
  const beams = new Kit();
  for (const [a, b, w] of [
    [[S1 - 0.2, 5.6, -8.6], [6.7, 0.05, -8.2], 1.1],
    [[S1 - 0.2, 5.6, -5.9], [6.9, 0.05, -5.3], 1.1],
    [[0.7, 6.2, -2.6], [-3.3, 0.05, -2.3], 1.0],
    [[-3.6, 6.2, -2.6], [-7.2, 0.05, -2.3], 1.0],
    [[17.4, 6.2, -2.6], [13.6, 0.05, -2.2], 1.0],
  ] as [[number, number, number], [number, number, number], number][])
    B.shaft(beams, a, b, w);
  const beamGroup = beams.build();
  beamGroup.traverse((o) => o.layers.set(NO_OUTLINE));
  group.add(beamGroup);
  // lamps and lit windows doubled in the polished stone
  const shine = new Kit();
  for (const [x, z, w, d] of [
    [5.9, -5.6, 0.7, 2.2],
    [9.6, -9.2, 0.7, 2.0],
    [SX, -9.4, 2.6, 2.0],
    [-1.5, -3.2, 1.8, 1.6],
    [2.3, -3.2, 2.0, 1.8],
    [-6.6, -3.2, 2.2, 1.6],
    [16.4, -3.2, 1.0, 1.6],
    [18.3, -3.4, 1.6, 1.6],
  ] as const)
    B.gloss(shine, x, z, w, d);
  const shineGroup = shine.build();
  shineGroup.traverse((o) => o.layers.set(NO_OUTLINE));
  group.add(shineGroup);

  const shade = B.leafShade(-20.5, -11.5, -8, 2.4, 7.5, 85);
  shade.traverse((o) => o.layers.set(NO_OUTLINE));
  group.add(shade);

  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    // just inside the gate, clear of the arch that hangs in front of it
    spawns: { default: { x: 6.8, z: -5.3, yaw: 0 } },
    cameraBounds: { minX: -8.4, maxX: 7.6, minZ: -6.2, maxZ: -5.2 },
    ambience: "bazaar",
    fill: { sky: "#59608a", ground: "#2c1b22", intensity: 2.15 },
    // only what comes in by the gate; over the court it is felt more
    wind: { x: -0.22, z: 0.1, gusty: 0.7 },
    fx: [
      // dust: where the shafts fall, over Osman's books, in the sun of the court
      ...(
        [
          [6, 10.8, -9.4, -4.6, 5, 26, C.blue5],
          [-3, 2, -3.6, -1.2, 4.6, 10, C.blue5],
          [-7.6, -3.4, -3.6, -1.2, 4.6, 10, C.blue5],
          [13, 17.6, -3.6, -1.2, 4.6, 10, C.blue5],
          [-9, -4.2, -8, -4.4, 3.4, 14, C.brass3],
          [-20, -11, -8, 2.4, 4, 18, C.brass3],
        ] as const
      ).map(([x0, x1, z0, z1, h, count, color], i): FxDef => ({
        kind: "drift",
        box: { min: v(x0, 0.3, z0), max: v(x1, h, z1) },
        colors: [color],
        count,
        size: 0.05,
        fall: 0.05,
        sway: 0.7,
        carry: 0.5,
        opacity: 0.65,
        seed: 30 + i,
      })),
      // steam: the two hearth pots, the tray, Osman's own pot, his guest's glass, the samovar
      {
        kind: "plume",
        at: [v(6, 2.1, 0.75), v(6.75, 2.1, 0.85), v(-8.7, 2.05, -5.95), v(-5.55, 1.15, -0.45)],
        count: 9,
        height: 1.3,
        width: 0.3,
        size: 0.2,
        pace: 0.24,
        color: C.grey6,
        opacity: 0.34,
      },
      {
        kind: "plume",
        at: [v(7.1, 1.62, -1.1), v(7.3, 1.62, -1), v(-7.95, 1.78, -4.5), v(-7.85, 1.1, -0.6)],
        count: 5,
        height: 0.6,
        width: 0.12,
        size: 0.09,
        pace: 0.3,
        color: C.grey6,
        opacity: 0.4,
      },
      // incense, a thread that breaks up under the arch
      {
        kind: "plume",
        at: [v(1.18, 1.26, -4.5)],
        count: 26,
        height: 2.7,
        width: 0.34,
        size: 0.1,
        pace: 0.07,
        lean: 2,
        color: C.blue4,
        opacity: 0.45,
      },
      // the coloured glass, the two mosaic lanterns, the working lamps
      {
        kind: "halo",
        at: [v(3.2, 2.72, -4.95), v(SX, 2.5, SHOP + 0.1)],
        radius: 0.85,
        color: C.brass3,
        strength: 0.15,
      },
      { kind: "halo", at: [v(1.45, 2.95, -4.95)], radius: 0.8, color: C.neonTeal, strength: 0.14 },
      {
        kind: "halo",
        at: [v(1.6, 3.2, -6.6), v(2.9, 3.4, -6.6), v(2.2, 3.5, -8.4)],
        radius: 0.8,
        color: C.wood7,
        strength: 0.09,
      },
      {
        kind: "halo",
        at: [v(-9.15, 2.18, -4.6), v(-1.5, 3.17, -5.4)],
        radius: 1,
        color: C.brass3,
        strength: 0.14,
        waver: 0.05,
      },
      // light catching the beaten copper and the gold under glass
      {
        kind: "glints",
        box: { min: v(0.9, 1.12, 0.5), max: v(4.4, 1.12, 1.3) },
        count: 16,
        pace: 0.9,
        color: C.brass3,
      },
      { kind: "glints", box: { min: v(4.45, 1.34, -9.8), max: v(5, 1.34, -4.9) }, count: 14, pace: 1.1 },
      { kind: "glints", box: { min: v(10.6, 1.34, -9.8), max: v(11.15, 1.34, -4.9) }, count: 14, pace: 1.1, seed: 9 },
      // water running into the basin of the fountain
      {
        kind: "ripples",
        on: [{ x: 9.75, z: -1.62, rx: 0.5, rz: 0.12, y: 0.06 }],
        count: 5,
        rate: 1.1,
        size: 0.4,
        opacity: 0.6,
      },
      // the birds that live up in the vaults, as one does in a photograph of that May
      { kind: "flock", at: v(SX, 5.2, -7.4), reach: 2.3, count: 2, size: 0.42, color: C.ink3, pace: 0.55 },
      // plane leaves and down over the court
      {
        kind: "drift",
        box: { min: v(-20.4, 0, -8), max: v(-11.2, 6, 2.6) },
        colors: [C.green5, C.brass2, C.green4, C.grey6],
        count: 12,
        size: 0.13,
        fall: 0.5,
        sway: 0.9,
        carry: 1.5,
        tumble: true,
      },
    ],
    animate: (t) => {
      for (const s of swings) {
        s.g.rotation.z = Math.sin(t * 0.9 + s.phase) * s.amp;
        s.g.rotation.x = Math.sin(t * 0.6 + s.phase * 2) * s.amp * 0.5;
      }
      // the shafts wander as clouds and hours do, too slowly to be caught at it
      beamGroup.position.set(Math.sin(t * 0.07) * 0.32, 0, Math.sin(t * 0.05 + 1) * 0.2);
      B.breatheShafts(sky(t));
      // the planes over the court stir, and their shade with them
      const stir = 0.06 + 0.3 * wind.gust;
      shade.position.set(Math.sin(t * 0.8) * stir - wind.gust * 0.3, 0, Math.cos(t * 0.63) * stir);
      shade.rotation.y = Math.sin(t * 0.37) * 0.02 * (1 + wind.gust);
      for (const [i, m] of cloths.entries()) {
        m.rotation.x = Math.sin(t * 1.2 + i * 2) * 0.05 + 0.16 * wind.gust;
        m.rotation.y = Math.sin(t * 0.7 + i) * 0.08;
      }
      // the cat breathes; now and then the tip of its tail has an opinion
      catGroup.scale.y = 1 + 0.035 * Math.sin(t * 2.1);
      const mood = Math.max(0, Math.sin(t * 0.31) - 0.7) * 3;
      tailGroup.rotation.y = 0.25 + mood * 0.5 * Math.sin(t * 6);
    },
  };
};

/** The bright gateway is unlit so it reads as day outside. */
function litGate() {
  gate ??= new THREE.MeshBasicMaterial({
    map: X.gateViewTexture(),
    toneMapped: false,
    color: new THREE.Color(1.1, 1.1, 1.1),
  });
  return gate;
}
let gate: THREE.MeshBasicMaterial | undefined;
