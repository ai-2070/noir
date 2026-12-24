/** Things only the 2014 law office has. OWNER: lane C6. */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { cached, grainTexture, makeCanvas, photoTexture, rect, rng, toTexture } from "../engine/textures";
import { doorSignTexture, parcelLabelTexture, screenTexture } from "./office-textures";
import { plateTexture, signPlate } from "./signs";

const flat = (map: THREE.Texture) => toon("#ffffff", { map });

/** The play camera's elevation: a face tipped back this far is seen square on. */
const PITCH = (56 * Math.PI) / 180;

/**
 * A desk nameplate that can be read. Lettering is 5 texels tall, so a face seen
 * at a slant loses rows (an E turns into an F): this one faces the camera, a
 * shade over one art pixel to the texel.
 */
export function deskPlate(k: Kit, text: string) {
  const tex = plateTexture(text, C.brass3, C.ink2);
  const img = tex.image as { width: number; height: number };
  const w = (img.width / 16) * 1.04;
  const h = (img.height / 16) * 1.04;
  const y = 0.06 + (h / 2) * Math.cos(PITCH) + 0.02;
  const tilt: [number, number, number] = [-PITCH, 0, 0];
  k.box(w + 0.06, 0.06, 0.36, 0, 0, 0, toon(C.brass0));
  k.add(new THREE.PlaneGeometry(w, h), 0, y + 0.012, 0.018, new THREE.MeshBasicMaterial({ map: tex }), {
    rot: tilt,
    cast: false,
  });
  k.add(new THREE.BoxGeometry(w, h, 0.02), 0, y, 0, toon(C.ink1), { rot: tilt });
}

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

/** The file boxes that came out of storage. */
export function archiveBoxes(k: Kit) {
  const card = toon("#ffffff", { map: grainTexture("light") });
  k.box(1.2, 0.6, 0.8, 0, 0, 0, card);
  k.box(1.26, 0.1, 0.86, 0, 0.6, 0, toon(C.wood4));
  k.push(0, 0.02, 0.41, -k.yaw()); // square to the camera
  signPlate(k, plateTexture("114", C.red2, C.grey5));
  k.pop();
  k.box(1.05, 0.5, 0.72, 0.08, 0.7, -0.02, card, { rot: [0, 0.18, 0] });
  k.box(1.1, 0.08, 0.77, 0.08, 1.2, -0.02, toon(C.wood4), { rot: [0, 0.18, 0] });
  k.collide(0, 0, 1.3, 0.9);
}

/** The front door with the new lettering in its pane. */
export function frontDoor(k: Kit) {
  const wood = toon("#ffffff", { map: grainTexture("mid") });
  const dark = toon("#ffffff", { map: grainTexture("dark") });
  k.box(0.18, 3.75, 0.18, -1.1, 0, 0, dark);
  k.box(0.18, 3.75, 0.18, 1.1, 0, 0, dark);
  k.box(2.4, 0.2, 0.2, 0, 3.6, 0, dark);
  k.box(2.0, 3.6, 0.08, 0, 0, -0.02, wood, { worldUV: [1.5, 1.5] });
  const pane = toon("#ffffff", { map: doorSignTexture(), emissive: C.blue0, emissiveIntensity: 0.5 });
  k.box(1.88, 1.38, 0.06, 0, 1.95, 0.02, pane);
  k.box(1.5, 0.9, 0.04, 0, 0.6, 0.02, dark, { worldUV: [1.5, 1.5] });
  k.box(1.9, 0.3, 0.04, 0, 0.05, 0.03, toon(C.brass1));
  k.sphere(0.07, 0.75, 1.75, 0.1, toon(C.brass2));
  k.box(0.1, 0.28, 0.03, 0.75, 1.62, 0.05, toon(C.brass1));
}

// ---------------------------------------------------------------------------
// The front of the chambers: somewhere for a client to sit, and Advent
// ---------------------------------------------------------------------------

/** A tiled stove in the corner, lit. Front toward +Z. */
export function tileStove(k: Kit) {
  const tile = [toon(C.green2), toon(C.green3)];
  const ledge = toon(C.green4);
  k.box(1.5, 0.2, 1.2, 0, 0, 0, toon(C.ink3));
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 3; i++) {
      k.box(0.43, 0.43, 1.06, (i - 1) * 0.45, 0.2 + row * 0.45, -0.02, tile[(i + row) % 2]!);
    }
  }
  for (const y of [1.55, 2.45]) k.box(1.52, 0.11, 1.18, 0, y, 0, ledge);
  k.box(1.2, 0.3, 0.9, 0, 2.56, -0.05, tile[0]!);
  k.box(1.34, 0.08, 1.02, 0, 2.86, -0.05, ledge);
  // the brass door and the fire behind its bars
  k.box(0.78, 0.66, 0.06, 0, 0.36, 0.53, toon(C.brass1));
  k.box(0.56, 0.42, 0.03, 0, 0.48, 0.56, glow(C.red5, 1.7), { cast: false });
  k.box(0.3, 0.16, 0.02, -0.06, 0.48, 0.58, glow(C.brass3, 2.2), { cast: false });
  for (const x of [-0.18, 0, 0.18]) k.box(0.05, 0.44, 0.03, x, 0.47, 0.59, toon(C.ink2), { cast: false });
  // a brass tray for the ash
  k.box(1.0, 0.04, 0.4, 0, 0, 0.75, toon(C.brass0));
  k.collide(0, 0, 1.6, 1.3);
}

/** A two-seat settee in green cloth, back toward -Z. */
export function settee(k: Kit) {
  const cloth = toon(C.green3);
  const deep = toon(C.green2);
  k.box(2.8, 0.55, 1.2, 0, 0.18, 0, deep);
  for (const x of [-0.62, 0.62]) k.box(1.18, 0.22, 0.95, x, 0.73, 0.1, cloth);
  k.box(2.8, 1.0, 0.32, 0, 0.7, -0.48, deep);
  for (const x of [-0.62, 0.62]) k.box(1.16, 0.6, 0.14, x, 0.98, -0.28, cloth);
  for (const x of [-1.42, 1.42]) k.box(0.28, 0.62, 1.22, x, 0.62, 0, deep);
  for (const x of [-1.3, 1.3]) for (const z of [-0.45, 0.45]) k.box(0.12, 0.18, 0.12, x, 0, z, toon(C.wood1));
  k.box(0.6, 0.5, 0.18, -0.82, 0.95, -0.14, toon(C.wood7), { rot: [-0.2, 0.25, 0] });
  k.collide(0, 0, 3.1, 1.3);
}

/** A low table. Its top is at 0.72. */
export function lowTable(k: Kit, w: number, d: number) {
  const wood = toon("#ffffff", { map: grainTexture("mid") });
  k.box(w, 0.1, d, 0, 0.62, 0, wood, { worldUV: [1.5, 1.5] });
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) {
    for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) k.box(0.11, 0.62, 0.11, x, 0, z, toon(C.wood2));
  }
  k.collide(0, 0, w, d);
}

/** The wreath with its four candles, all lit: the last week before Christmas. */
export function adventWreath(k: Kit) {
  const needles = [C.green3, C.green4, C.green2];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    k.sphere(0.15, Math.cos(a) * 0.48, 0.09, Math.sin(a) * 0.48, toon(needles[i % 3]!), { squash: [1, 0.7, 1] });
    if (i % 3 === 1) k.sphere(0.055, Math.cos(a) * 0.56, 0.2, Math.sin(a) * 0.56, toon(C.red4), { cast: false });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const x = Math.cos(a) * 0.46;
    const z = Math.sin(a) * 0.46;
    const h = 0.34 + (i % 2) * 0.08 + (i === 3 ? 0.08 : 0);
    k.cyl(0.065, 0.065, h, x, 0.14, z, toon(C.red4, { emissive: C.red1 }), 7);
    k.sphere(0.065, x, h + 0.24, z, glow(C.brass3, 3), { squash: [0.8, 1.6, 0.8], cast: false });
  }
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

/** A long low bookcase along the cut front edge of the room. */
export function credenza(k: Kit, w: number) {
  const wood = toon("#ffffff", { map: grainTexture("dark") });
  k.box(w, 0.1, 0.7, 0, 0, 0, toon(C.wood1));
  k.box(w + 0.14, 0.1, 0.78, 0, 0.95, 0, toon(C.wood4));
  k.box(w, 0.86, 0.08, 0, 0.1, -0.3, wood, { worldUV: [1.5, 1.5] });
  for (const x of [-w / 2 + 0.05, 0, w / 2 - 0.05]) k.box(0.1, 0.86, 0.7, x, 0.1, 0, wood, { worldUV: [1.5, 1.5] });
  const r = rng(53);
  const spines = [C.red2, C.green3, C.blue1, C.wood5, C.brass1, C.dusk0, C.grey3];
  for (let x = -w / 2 + 0.2; x < w / 2 - 0.2; x += 0.15) {
    if (Math.abs(x) < 0.14) continue;
    k.box(0.13, 0.5 + r() * 0.24, 0.4, x, 0.1, 0.08, toon(spines[Math.floor(r() * spines.length)]!), { cast: false });
  }
  k.collide(0, 0, w + 0.14, 0.8);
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

/**
 * A snowy night outside a window of w x h units, with the flakes on their own
 * sheet in front. Returns the two meshes and the animation that lets it fall.
 */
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
  const flakes = cached(`office-snow-${W}x${H}-${seed}`, () => {
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed + 7);
    for (let i = 0; i < (W * H) / 36; i++) {
      const size = i % 7 ? 1 : 2;
      rect(ctx, Math.floor(r() * W), Math.floor(r() * H), size, size, C.grey6);
    }
    return toTexture(canvas, true);
  });
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: view, toneMapped: false, color: new THREE.Color(0.75, 0.75, 0.8) }),
  );
  back.position.copy(center);
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: flakes, alphaTest: 0.5, toneMapped: false }),
  );
  front.position.copy(center).z += 0.06;
  // no outlines round single flakes
  front.layers.set(1);
  const animate = (t: number) => {
    flakes.offset.set((Math.round(Math.sin(t * 0.5) * 2) || 0) / W, (Math.floor(t * 7) % H) / H);
  };
  return { meshes: [back, front], animate };
}

/**
 * The darkroom's middle table: contact sheets, finished prints, the trimmer and
 * a red-shaded lamp. Returns the lamp's bulb.
 */
export function darkroomTable(k: Kit) {
  const top = 1.3;
  k.box(3.2, 0.12, 1.7, 0, top - 0.12, 0, toon("#ffffff", { map: grainTexture("mid") }), { worldUV: [1, 1] });
  for (const x of [-1.45, 1.45]) for (const z of [-0.7, 0.7]) k.box(0.14, top - 0.12, 0.14, x, 0, z, toon(C.wood2));
  k.box(2.9, 0.08, 1.3, 0, 0.35, 0, toon(C.wood2));
  for (const [x, color] of [
    [-0.9, C.brass2],
    [-0.1, C.grey4],
    [0.8, C.brass1],
  ] as const)
    k.box(0.6, 0.3, 0.8, x, 0.43, 0, toon(color), { rot: [0, x * 0.2, 0] });
  // prints laid out in a row, a contact sheet and its magnifier
  for (const [i, subject] of (["street", "car", "clue"] as const).entries())
    k.add(
      new THREE.PlaneGeometry(0.52, 0.66),
      -1.05 + i * 0.62,
      top + 0.012 + i * 0.002,
      0.25,
      flat(photoTexture(subject)),
      {
        rot: [-Math.PI / 2, 0, (i - 1) * 0.16],
        cast: false,
      },
    );
  k.box(0.9, 0.012, 0.6, -0.55, top, -0.42, toon(C.grey6), { rot: [0, 0.1, 0] });
  for (let i = 0; i < 12; i++)
    k.box(0.15, 0.008, 0.19, -0.86 + (i % 4) * 0.2, top + 0.014, -0.62 + Math.floor(i / 4) * 0.2, toon(C.ink3), {
      cast: false,
    });
  k.cyl(0.12, 0.14, 0.16, 0.12, top, -0.4, toon(C.ink2), 8);
  // the trimmer: board, rule and raised blade
  k.box(0.85, 0.1, 0.85, 0.95, top, 0.12, toon(C.grey3));
  k.box(0.07, 0.07, 0.95, 1.38, top + 0.1, 0.12, toon(C.grey5));
  k.box(0.06, 0.06, 0.8, 1.42, top + 0.34, 0.02, toon(C.ink2), { rot: [-0.42, 0, 0] });
  // the lamp: a red glass shade on a bent arm
  k.cyl(0.18, 0.22, 0.07, 1.2, top, -0.55, toon(C.ink2), 10);
  k.box(0.06, 0.7, 0.06, 1.2, top, -0.55, toon(C.ink3));
  k.box(0.45, 0.05, 0.05, 1.0, top + 0.68, -0.55, toon(C.ink3));
  k.cyl(0.12, 0.28, 0.24, 0.76, top + 0.5, -0.55, toon(C.red3, { emissive: C.red1 }), 10);
  k.sphere(0.08, 0.76, top + 0.47, -0.55, glow(C.red5, 2.4), { cast: false });
  k.collide(0, 0, 3.2, 1.7);
  return new THREE.Vector3(0.76, top + 0.4, -0.45);
}
