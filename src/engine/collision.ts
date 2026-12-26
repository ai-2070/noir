import type { AABB } from "./kit";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Circle-vs-boxes push-out on XZ; a few passes handle corners. */
export function resolve(x: number, z: number, r: number, boxes: AABB[]) {
  for (let pass = 0; pass < 3; pass++) {
    for (const b of boxes) {
      const cx = clamp(x, b.minX, b.maxX);
      const cz = clamp(z, b.minZ, b.maxZ);
      const dx = x - cx;
      const dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        x = cx + (dx / d) * r;
        z = cz + (dz / d) * r;
      } else {
        // centre inside the box: leave by the shallowest side
        const pen = [x - b.minX, b.maxX - x, z - b.minZ, b.maxZ - z];
        const i = pen.indexOf(Math.min(...pen));
        if (i === 0) x = b.minX - r;
        else if (i === 1) x = b.maxX + r;
        else if (i === 2) z = b.minZ - r;
        else z = b.maxZ + r;
      }
    }
  }
  return [x, z] as const;
}
