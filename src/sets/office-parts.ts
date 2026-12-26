/** Things only the 2014 law office has. OWNER: lane C6. */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { cached, grainTexture, makeCanvas, rect, rng, toTexture } from "../engine/textures";
import { doorSignTexture, dossierSpines, parcelLabelTexture, screenTexture } from "./office-textures";
import { plateTexture, signPlate } from "./signs";

const flat = (map: THREE.Texture) => toon("#ffffff", { map });

/** A grey tabby asleep in the armchair; only its breathing moves. */
export function officeCat() {
  const k = new Kit();
  const fur = toon(C.grey3);
  const stripe = toon(C.grey1);
  k.sphere(0.36, 0, 0.19, 0, fur, { squash: [1.3, 0.6, 1.05] });
  for (const x of [-0.24, -0.06, 0.12]) k.box(0.07, 0.05, 0.56, x, 0.37, -0.02, stripe);
  k.sphere(0.2, 0.34, 0.27, 0.22, fur);
  for (const x of [0.24, 0.46]) k.box(0.09, 0.14, 0.05, x, 0.4, 0.2, stripe, { rot: [0, 0, (0.35 - x) * 1.6] });
  k.sphere(0.07, 0.4, 0.21, 0.4, toon(C.grey5));
  for (const x of [0.33, 0.46]) k.box(0.07, 0.015, 0.02, x, 0.3, 0.41, toon(C.ink2), { cast: false });
  k.add(new THREE.TorusGeometry(0.34, 0.07, 5, 12, Math.PI), 0.02, 0.09, 0.14, stripe, { rot: [Math.PI / 2, 0, 0] });
  k.sphere(0.11, 0.24, 0.1, 0.42, fur, { squash: [1.4, 0.7, 1] });
  const group = k.build();
  // the kit freezes its meshes; the whole animal is scaled by its group
  const animate = (t: number) => {
    group.scale.y = 1 + Math.sin(t * 1.7) * 0.035;
  };
  return { group, animate };
}

/** Laptop, coffee and the old case box. Returns where the coffee steams. */
export function desktopThings(k: Kit, top: number, closed: boolean) {
  k.push(11.35, top, -6.35, -1.05);
  k.box(0.9, 0.06, 0.62, 0, 0, 0, toon(C.grey2));
  k.box(0.74, 0.01, 0.36, 0, 0.06, 0.06, toon(C.ink3), { cast: false });
  k.box(0.9, 0.6, 0.05, 0, 0.05, -0.36, toon(C.grey1), { rot: [-0.2, 0, 0] });
  k.panel(0.8, 0.5, 0, 0.35, -0.32, glow("#ffffff", 0.8), { rot: [-0.2, 0, 0] });
  k.panel(0.8, 0.5, 0, 0.35, -0.315, flat(screenTexture()), { rot: [-0.2, 0, 0] });
  k.pop();

  // once the case is closed, the box is no longer on the desk
  if (!closed) {
    k.push(9.85, top, -5.4, 0.12);
    k.box(1.1, 0.36, 0.66, 0, 0, 0, toon(C.wood5));
    k.box(1.14, 0.07, 0.7, 0, 0.36, 0, toon(C.wood4));
    k.push(0, 0.43, 0.2, -k.yaw()); // square to the camera
    signPlate(k, plateTexture("114", C.red2, C.grey5));
    k.pop();
    k.pop();
  }

  k.push(12.75, top, -5.3);
  k.cyl(0.13, 0.11, 0.24, 0, 0, 0, toon(C.grey5), 8);
  k.cyl(0.11, 0.11, 0.01, 0, 0.24, 0, toon(C.wood2), 8);
  k.box(0.1, 0.12, 0.04, 0.16, 0.06, 0, toon(C.grey5));
  const steam = k.here(0, 0.3, 0);
  k.pop();
  return steam;
}

/** Brown paper, string, a great many stamps. */
export function parcel(k: Kit, x: number, y: number, z: number) {
  k.push(x, y, z, -0.14);
  const paper = toon(C.wood6);
  const string = toon(C.red3);
  k.box(1.6, 0.04, 1.15, 0.1, 0, 0.02, toon(C.wood7), { rot: [0, 0.3, 0] }); // opened outer wrapping
  k.box(1.15, 0.42, 0.82, 0, 0, 0, paper);
  k.box(0.05, 0.45, 0.84, -0.18, 0, 0, string);
  k.box(1.17, 0.45, 0.05, 0, 0, 0.08, string);
  for (const s of [-1, 1]) k.box(0.16, 0.05, 0.07, -0.18 + s * 0.08, 0.45, 0.08, string, { rot: [0, s * 0.6, 0] });
  k.decal(0.5, 0.3, 0.24, 0.43, -0.2, flat(parcelLabelTexture()));
  k.panel(0.44, 0.26, 0.26, 0.22, 0.415, flat(parcelLabelTexture()));
  k.pop();
}

/** A candle and three fir sprigs: it is the week before Christmas. */
export function christmas(k: Kit, top: number) {
  k.push(9.8, top, -5.3);
  k.cyl(0.16, 0.19, 0.06, 0, 0, 0, toon(C.brass2), 8);
  k.cyl(0.07, 0.07, 0.34, 0, 0.06, 0, toon(C.grey6), 7);
  k.sphere(0.06, 0, 0.5, 0, glow(C.brass3, 2.6), { squash: [0.8, 1.4, 0.8], cast: false });
  k.pop();
  k.push(13.25, top, -5.6);
  k.cyl(0.13, 0.16, 0.4, 0, 0, 0, toon(C.blue2), 8);
  const needles = [C.green3, C.green4, C.green2];
  [
    [0, 0, 0],
    [-0.24, 0.5, -0.1],
    [0.22, -0.55, 0.05],
  ].forEach(([dx, tilt, dz], i) => {
    for (let j = 0; j < 3; j++) {
      k.cyl(0.02, 0.2 - j * 0.045, 0.24, dx * (0.6 + j * 0.3), 0.38 + j * 0.18, dz, toon(needles[i]), 6, {
        rot: [0, 0, tilt],
      });
    }
  });
  k.sphere(0.06, -0.06, 0.6, 0.18, toon(C.red4));
  k.pop();
}

/** File boxes out of storage; `ours` puts the case's number on them. */
export function archiveBoxes(k: Kit, ours = true) {
  const card = toon("#ffffff", { map: grainTexture("light") });
  k.box(1.2, 0.6, 0.8, 0, 0, 0, card);
  k.box(1.26, 0.1, 0.86, 0, 0.6, 0, toon(C.wood4));
  if (ours) {
    k.push(0, 0.02, 0.41, -k.yaw()); // square to the camera
    signPlate(k, plateTexture("114", C.red2, C.grey5));
    k.pop();
  } else k.box(0.5, 0.26, 0.02, 0, 0.18, 0.41, toon(C.grey5));
  k.box(1.05, 0.5, 0.72, 0.08, 0.7, -0.02, card, { rot: [0, 0.18, 0] });
  k.box(1.1, 0.08, 0.77, 0.08, 1.2, -0.02, toon(C.wood4), { rot: [0, 0.18, 0] });
  k.collide(0, 0, 1.3, 0.9);
}

// ---------------------------------------------------------------------------
// The front of the chambers: somewhere for a client to sit, and Advent
// ---------------------------------------------------------------------------

/** The wreath with its four candles, all lit: the last week before Christmas. Returns the flames. */
export function adventWreath(k: Kit) {
  const needles = [C.green3, C.green4, C.green2];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    k.sphere(0.15, Math.cos(a) * 0.48, 0.09, Math.sin(a) * 0.48, toon(needles[i % 3]!), { squash: [1, 0.7, 1] });
    if (i % 3 === 1) k.sphere(0.055, Math.cos(a) * 0.56, 0.2, Math.sin(a) * 0.56, toon(C.red4), { cast: false });
  }
  const flames: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const x = Math.cos(a) * 0.46;
    const z = Math.sin(a) * 0.46;
    const h = 0.34 + (i % 2) * 0.08 + (i === 3 ? 0.08 : 0);
    k.cyl(0.065, 0.065, h, x, 0.14, z, toon(C.red4, { emissive: C.red1 }), 7);
    k.sphere(0.065, x, h + 0.24, z, glow(C.brass3, 3), { squash: [0.8, 1.6, 0.8], cast: false });
    flames.push(k.here(x, h + 0.24, z));
  }
  return flames;
}

/** A dish of poppy-seed and walnut rolls, two mugs and a few oranges. */
export function festiveTray(k: Kit) {
  k.cyl(0.42, 0.42, 0.04, 0, 0, 0, toon(C.grey6), 12);
  for (let i = 0; i < 4; i++) {
    k.box(0.14, 0.1, 0.42, -0.24 + i * 0.16, 0.04, 0, toon(C.wood6), { rot: [0, 0.12, 0] });
    k.box(0.08, 0.02, 0.12, -0.24 + i * 0.16, 0.14, 0, toon(i % 2 ? C.wood1 : C.ink4), { cast: false });
  }
  for (const [x, z] of [
    [0.62, -0.2],
    [0.66, 0.22],
  ] as const) {
    k.cyl(0.11, 0.1, 0.22, x, 0, z, toon(C.blue4), 8);
    k.cyl(0.09, 0.09, 0.01, x, 0.22, z, toon(C.red2), 8);
  }
  for (const [x, z] of [
    [-0.66, 0.12],
    [-0.62, -0.2],
    [-0.82, -0.04],
  ] as const)
    k.sphere(0.12, x, 0.11, z, toon(C.red5));
}

/** A tall jug of fir branches with a few red balls among them. */
export function firJug(k: Kit) {
  k.cyl(0.24, 0.34, 0.8, 0, 0, 0, toon(C.blue2), 10);
  const needles = [C.green3, C.green4, C.green2];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const lean = i === 0 ? 0 : 0.5;
    for (let j = 0; j < 4; j++) {
      const out = lean * (0.18 + j * 0.17);
      k.cyl(
        0.03,
        0.24 - j * 0.045,
        0.3,
        Math.cos(a) * out,
        0.66 + j * 0.24,
        Math.sin(a) * out,
        toon(needles[i % 3]!),
        6,
      );
    }
    if (i % 2) k.sphere(0.09, Math.cos(a) * 0.46, 1.1 + (i % 3) * 0.12, Math.sin(a) * 0.46, toon(C.red4));
  }
  k.collide(0, 0, 0.9, 0.9);
}

/** A fir garland along a sill, local x centred. */
export function garland(k: Kit, w: number) {
  const needles = [C.green3, C.green4, C.green2];
  for (let i = 0; i * 0.16 <= w; i++) {
    const x = -w / 2 + i * 0.16;
    const sag = Math.abs(Math.sin((i * 0.16 * Math.PI) / 1.4)) * 0.1;
    k.sphere(0.13, x, -sag, (i % 2) * 0.06, toon(needles[i % 3]!), { squash: [1.2, 0.8, 1], cast: false });
    if (i % 5 === 2) k.sphere(0.06, x, -sag, 0.17, glow(C.brass3, 2.2), { cast: false });
    if (i % 7 === 4) k.sphere(0.075, x, -sag - 0.06, 0.15, toon(C.red4), { cast: false });
  }
}

/** A wreath to hang on a door, facing +Z. */
export function doorWreath(k: Kit) {
  const needles = [C.green3, C.green4, C.green2];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    k.sphere(0.13, Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0, toon(needles[i % 3]!), { squash: [1, 1, 0.6] });
  }
  k.box(0.26, 0.14, 0.08, 0, -0.48, 0.08, toon(C.red4));
  for (const s of [-1, 1]) k.box(0.08, 0.3, 0.06, s * 0.08, -0.76, 0.08, toon(C.red3), { rot: [0, 0, s * 0.25] });
}

/** Snowed-in roofs at night outside a window of w x h units. The flakes are an effect of the set. */
export function snowyWindow(w: number, h: number, center: THREE.Vector3, seed: number) {
  const W = Math.round(w * 16);
  const H = Math.round(h * 16);
  const view = cached(`office-snow-view-${W}x${H}-${seed}`, () => {
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.blue0);
    rect(ctx, 0, 0, W, Math.floor(H * 0.55), C.blue1);
    let x = 0;
    while (x < W) {
      const bw = 10 + Math.floor(r() * 10);
      // the camera looks down through the reveal: only the foot of the view shows
      const top = Math.floor(H * (0.62 + r() * 0.18));
      rect(ctx, x, top, bw, H - top, C.ink2);
      // snow on the roofs
      rect(ctx, x, top, bw - 1, 3, C.blue4);
      rect(ctx, x + 2, top - 1, bw - 5, 1, C.blue5);
      for (let y = top + 6; y < H - 3; y += 7) {
        for (let dx = 2; dx < bw - 3; dx += 5) if (r() < 0.4) rect(ctx, x + dx, y, 2, 3, C.brass2);
      }
      x += bw;
    }
    return toTexture(canvas, false);
  });
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: view, toneMapped: false, color: new THREE.Color(0.75, 0.75, 0.8) }),
  );
  back.position.copy(center);
  return back;
}

// ---------------------------------------------------------------------------
// The flat it used to be, and the furniture of a provincial practice
// ---------------------------------------------------------------------------

/** The entrance: a tall two-leaf door, glazed above, painted too many times. */
export function frontDoor(k: Kit) {
  const paint = toon(C.wood4);
  const deep = toon(C.wood2);
  const frame = toon(C.grey4);
  for (const s of [-1, 1]) k.box(0.2, 4.2, 0.2, s * 1.28, 0, 0, frame);
  k.box(2.76, 0.18, 0.24, 0, 4.1, 0, frame);
  k.box(2.4, 0.12, 0.16, 0, 3.42, 0, frame);
  const pane = toon("#ffffff", { map: doorSignTexture(), emissive: C.blue0, emissiveIntensity: 0.6 });
  k.box(2.36, 0.56, 0.05, 0, 3.54, 0, pane);
  k.box(0.06, 0.56, 0.08, 0, 3.54, 0.02, frame);
  for (const s of [-1, 1]) {
    k.box(1.16, 3.42, 0.08, s * 0.6, 0, -0.02, paint);
    k.box(0.8, 1.9, 0.05, s * 0.6, 1.35, 0.03, pane);
    k.box(0.05, 1.9, 0.05, s * 0.6, 1.35, 0.06, paint);
    k.box(0.8, 0.8, 0.04, s * 0.6, 0.3, 0.03, deep);
    k.box(0.6, 0.6, 0.04, s * 0.6, 0.4, 0.05, paint);
  }
  k.box(0.08, 3.42, 0.06, 0, 0, 0.05, deep);
  k.box(0.09, 0.34, 0.04, 0.16, 1.05, 0.08, toon(C.brass1));
  k.box(0.26, 0.06, 0.08, 0.24, 1.3, 0.13, toon(C.brass2));
}

/** One white leaf of a double door, panelled both sides, hung at local x = 0. */
export function doorLeaf(k: Kit, w: number, h: number) {
  const cx = w / 2;
  const a = Math.abs(w);
  k.box(a, h, 0.09, cx, 0.03, 0, toon(C.grey5));
  for (const s of [-1, 1])
    for (const [y, ph] of [
      [0.25, 0.75],
      [1.2, 0.95],
      [2.35, 0.85],
    ] as const) {
      k.box(a - 0.34, ph, 0.02, cx, y, s * 0.05, toon(C.grey3));
      k.box(a - 0.44, ph - 0.1, 0.025, cx, y + 0.05, s * 0.055, toon(C.grey5));
    }
  for (const s of [-1, 1]) k.box(0.2, 0.05, 0.07, w * 0.86, 1.55, s * 0.09, toon(C.brass2));
}

/** A tall casement in a deep white reveal; `z` is the room face of the wall, `t` its thickness. */
export function casement(k: Kit, cx: number, z: number, t: number, w: number, y0: number, y1: number) {
  const white = toon(C.grey5);
  const shade = toon(C.grey3);
  const h = y1 - y0;
  for (const s of [-1, 1]) {
    k.box(0.05, h, t, cx + s * (w / 2 - 0.02), y0, z - t / 2, shade);
    k.box(0.16, h + 0.2, 0.1, cx + s * (w / 2 + 0.06), y0, z + 0.03, white);
    k.box(0.09, h, 0.08, cx + s * (w / 2 - 0.09), y0, z - t + 0.12, white);
  }
  k.box(w + 0.3, 0.18, 0.14, cx, y1, z + 0.04, white);
  k.box(w + 0.4, 0.09, t + 0.34, cx, y0 - 0.06, z - t / 2 + 0.17, white);
  // two leaves and the light above them
  k.box(0.12, h, 0.09, cx, y0, z - t + 0.13, white);
  k.box(w, 0.12, 0.09, cx, y0 + h * 0.68, z - t + 0.13, white);
  for (const y of [y0 + 0.02, y1 - 0.09]) k.box(w, 0.08, 0.08, cx, y, z - t + 0.12, white);
  k.box(0.05, 0.16, 0.08, cx, y0 + h * 0.34, z - t + 0.2, toon(C.brass2));
}

/** The tiled stove, taller than a man, narrower above its shoulder. Front toward +Z. */
export function tileStove(k: Kit) {
  const tile = [toon(C.green2), toon(C.green3)];
  const ledge = toon(C.green4);
  k.box(1.62, 0.22, 1.3, 0, 0, 0, toon(C.ink3));
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 3; i++) k.box(0.47, 0.41, 1.16, (i - 1) * 0.49, 0.22 + row * 0.43, 0, tile[(i + row) % 2]!);
  k.box(1.66, 0.13, 1.36, 0, 1.94, 0, ledge);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 2; i++) k.box(0.58, 0.4, 0.86, (i - 0.5) * 0.6, 2.07 + row * 0.42, -0.12, tile[(i + row) % 2]!);
  k.box(1.38, 0.12, 1.06, 0, 3.75, -0.12, ledge);
  k.box(1.1, 0.16, 0.8, 0, 3.87, -0.12, tile[1]!);
  // a niche for warming a plate, the brass doors, the gas flame behind the bars
  k.box(0.6, 0.5, 0.03, 0, 2.55, 0.32, toon(C.ink2));
  k.cyl(0.13, 0.11, 0.18, 0, 2.57, 0.3, toon(C.blue3), 8);
  k.box(0.72, 0.74, 0.06, 0, 0.3, 0.6, toon(C.brass1));
  k.box(0.5, 0.42, 0.03, 0, 0.44, 0.63, glow(C.red5, 1.6), { cast: false });
  k.box(0.28, 0.14, 0.02, -0.04, 0.44, 0.65, glow(C.brass3, 2.1), { cast: false });
  for (const x of [-0.16, 0, 0.16]) k.box(0.05, 0.44, 0.03, x, 0.43, 0.66, toon(C.ink2), { cast: false });
  k.box(0.05, 0.05, 0.9, 0.86, 0.12, -0.1, toon(C.brass3));
  k.collide(0, 0, 1.7, 1.4);
}

/** The leg of the T: laminate top on a steel frame, 1.4 high. */
export function meetingTable(k: Kit, w: number, d: number) {
  k.box(w, 0.1, d, 0, 1.3, 0, toon("#ffffff", { map: grainTexture("mid") }), { worldUV: [2, 2] });
  k.box(w + 0.03, 0.05, d + 0.03, 0, 1.27, 0, toon(C.wood2));
  for (const x of [-w / 2 + 0.14, w / 2 - 0.14])
    for (const z of [-d / 2 + 0.16, d / 2 - 0.16]) k.box(0.1, 1.28, 0.1, x, 0, z, toon(C.ink4));
  k.collide(0, 0, w, d);
}

/** An upholstered chair with a high back, front toward +Z. */
export function plainChair(k: Kit, ink: string) {
  const leg = toon(C.wood3);
  k.box(0.9, 0.18, 0.86, 0, 0.82, 0, toon(ink));
  k.box(0.94, 0.08, 0.9, 0, 0.76, 0, leg);
  for (const x of [-0.38, 0.38]) {
    k.box(0.1, 0.78, 0.1, x, 0, 0.36, leg);
    k.box(0.1, 2.05, 0.1, x, 0, -0.42, leg);
  }
  k.box(0.7, 0.8, 0.09, 0, 1.18, -0.42, toon(ink));
  k.box(0.86, 0.12, 0.1, 0, 1.98, -0.42, leg);
  k.collide(0, 0, 0.9, 0.95);
}

/**
 * Shelves of dossiers from floor to cornice: lever files, tied bundles, and more
 * laid flat on top. With `books`, one row holds the lawyer's own library.
 */
export function dossierShelf(k: Kit, w: number, h: number, d: number, seed: number, books: boolean) {
  const m = toon("#ffffff", { map: grainTexture("mid") });
  const rows = 5;
  const gap = (h - 0.16) / rows;
  k.box(w, h, 0.06, 0, 0, -d / 2 + 0.03, toon(C.wood1));
  const bays = Math.max(1, Math.round(w / 1.4));
  for (let i = 0; i <= bays; i++)
    k.box(0.08, h, d, -w / 2 + 0.04 + (i * (w - 0.08)) / bays, 0, 0, m, { worldUV: [2, 2] });
  k.box(w + 0.06, 0.08, d + 0.04, 0, h, 0, toon(C.wood4));
  const r = rng(seed * 31 + 5);
  for (let row = 0; row < rows; row++) {
    const y = 0.1 + row * gap;
    k.box(w - 0.06, 0.07, d - 0.04, 0, y, 0, toon(C.wood4));
    for (let i = 0; i < bays; i++) {
      const bw = (w - 0.08) / bays - 0.14;
      const x = -w / 2 + 0.04 + ((i + 0.5) * (w - 0.08)) / bays;
      const bh = gap - 0.17;
      const mine = books && row === 2 && i === 0;
      const full = r() < 0.7 ? 1 : 0.6;
      k.box(bw * full, bh, d * 0.7, x - (bw * (1 - full)) / 2, y + 0.07, -0.02, toon(mine ? C.wood2 : C.grey4));
      k.panel(
        bw * full,
        bh,
        x - (bw * (1 - full)) / 2,
        y + 0.07 + bh / 2,
        d * 0.33 + 0.01,
        toon("#ffffff", {
          map: dossierSpines(Math.round(bw * full * 16), Math.round(bh * 16), seed * 7 + row * 5 + i, mine),
        }),
      );
      if (full < 1)
        for (let j = 0; j < 3; j++)
          k.box(bw * 0.34, 0.09, d * 0.6, x + bw * 0.31, y + 0.07 + j * 0.09, 0, toon(j % 2 ? C.grey5 : C.wood7), {
            rot: [0, 0.06 * j, 0],
          });
    }
  }
  for (let x = -w / 2 + 0.45; x < w / 2 - 0.3; x += 0.85) {
    const n = 1 + Math.floor(r() * 4);
    for (let j = 0; j < n; j++)
      k.box(
        0.6,
        0.1,
        0.5,
        x,
        h + 0.08 + j * 0.1,
        0,
        toon([C.wood7, C.grey5, C.wood6, C.green3][Math.floor(r() * 4)]!),
        {
          rot: [0, r() * 0.3 - 0.15, 0],
        },
      );
  }
  k.collide(0, 0, w, d);
}

/** The blindfolded lady with the scales, bronze resin, a present from a client. */
export function justitia(k: Kit) {
  const b = toon(C.brass1);
  k.cyl(0.14, 0.16, 0.08, 0, 0, 0, toon(C.ink2), 8);
  k.cyl(0.06, 0.13, 0.5, 0, 0.08, 0, b, 7);
  k.sphere(0.07, 0, 0.66, 0, toon(C.brass2));
  k.box(0.32, 0.04, 0.04, 0.13, 0.56, 0, b, { rot: [0, 0, 0.5] });
  k.box(0.3, 0.02, 0.02, 0.28, 0.68, 0, toon(C.brass2), { cast: false });
  for (const x of [0.15, 0.41]) k.cyl(0.06, 0.03, 0.03, x, 0.5, 0, toon(C.brass2), 6);
  k.box(0.04, 0.42, 0.03, -0.12, 0.12, 0.04, toon(C.grey4), { rot: [0, 0, 0.12] });
}

/** The all-in-one printer that decides when a deadline is met. */
export function printer(k: Kit) {
  k.box(0.95, 0.45, 0.62, 0, 0, 0, toon(C.grey3));
  k.box(0.97, 0.12, 0.64, 0, 0.45, 0, toon(C.grey1));
  k.box(0.7, 0.05, 0.3, 0, 0.12, 0.36, toon(C.grey5));
  k.box(0.6, 0.02, 0.42, 0, 0.17, 0.4, toon(C.grey6), { cast: false });
  k.box(0.12, 0.04, 0.02, 0.32, 0.38, 0.32, glow(C.green5, 1.8), { cast: false });
}

/** A high-backed office chair in black leather, front toward +Z like the desk's visitor sees it. */
export function deskChair(k: Kit) {
  const hide = toon(C.ink3);
  const seam = toon(C.ink4);
  k.cyl(0.07, 0.07, 0.6, 0, 0.2, 0, toon(C.grey2), 6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    k.box(0.09, 0.08, 0.62, Math.sin(a) * 0.28, 0.12, Math.cos(a) * 0.28, toon(C.wood3), { rot: [0, a, 0] });
  }
  k.box(1.15, 0.26, 1.05, 0, 0.8, 0, hide);
  k.box(1.1, 1.5, 0.26, 0, 1.0, -0.52, hide, { rot: [-0.05, 0, 0] });
  for (const y of [1.35, 1.75, 2.15]) k.box(1.0, 0.05, 0.03, 0, y, -0.37, seam, { cast: false });
  k.box(0.8, 0.3, 0.24, 0, 2.45, -0.57, seam);
  for (const s of [-1, 1]) {
    k.box(0.1, 0.42, 0.1, s * 0.62, 0.95, 0.1, toon(C.wood4));
    k.box(0.14, 0.09, 0.8, s * 0.62, 1.34, -0.05, toon(C.wood4));
  }
  k.collide(0, 0, 1.3, 1.2);
}

/** Fog coming down off the hill past a window: a stipple that creeps, a texel at a time. */
export function fogBank(w: number, h: number, center: THREE.Vector3, seed: number) {
  const W = Math.round(w * 16);
  const H = Math.round(h * 16);
  const map = cached(`office-fog-${W}x${H}-${seed}`, () => {
    const { canvas, ctx } = makeCanvas(W, H);
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const a = (x / W) * Math.PI * 2;
        const thick = 0.13 + 0.16 * Math.sin(a + y * 0.16 + seed) + 0.1 * Math.sin(a * 2 - y * 0.27);
        const low = Math.min(1, Math.max(0, (y / H - 0.12) * 1.8));
        if (thick * low > (BAYER[(y % 4) * 4 + (x % 4)]! + 1) / 17) rect(ctx, x, y, 1, 1, C.blue3);
      }
    return toTexture(canvas, true);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5 }));
  mesh.position.copy(center);
  mesh.layers.set(1);
  return { mesh, animate: (t: number) => void map.offset.set((Math.floor(t * 0.9) % W) / W, 0) };
}
