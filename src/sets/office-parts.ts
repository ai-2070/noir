/** Things only the 2014 law office has. OWNER: lane C6. */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { grainTexture } from "../engine/textures";
import {
  caseLabelTexture,
  deskPlateTexture,
  doorSignTexture,
  parcelLabelTexture,
  screenTexture,
} from "./office-textures";

const flat = (map: THREE.Texture) => toon("#ffffff", { map });

/** The play camera's elevation: a face tipped back this far is seen square on. */
const PITCH = (56 * Math.PI) / 180;

/**
 * A desk nameplate that can be read. Lettering is 5 texels tall, so a face seen
 * at a slant loses rows (an E turns into an F): this one faces the camera, a
 * shade over one art pixel to the texel.
 */
export function deskPlate(k: Kit, text: string) {
  const tex = deskPlateTexture(text);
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
    k.decal(1.0, 0.5, 0, 0.44, 0, flat(caseLabelTexture()));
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
  k.panel(0.9, 0.24, 0, 0.32, 0.41, flat(caseLabelTexture()));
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
