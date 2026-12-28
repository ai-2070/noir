/** What the high tier must leave alone, and when a machine is taken off it. */
import { describe, expect, test } from "bun:test";
import { Glob } from "bun";
import * as THREE from "three";
import { toon } from "../src/engine/materials";
import { drawPixelText } from "../src/engine/pixelFont";
import { Pace, readQuality, TIERS } from "../src/engine/quality";
import { isCrisp, lettering } from "../src/engine/samples";
import { makeCanvas, signTexture, toTexture } from "../src/engine/textures";
import { boardTexture } from "../src/sets/bazaar-textures";
import { arabicSign, latinSign } from "../src/sets/cairo-street-textures";
import { turkishSign } from "../src/sets/istanbul-street-textures";
import { getSet } from "../src/sets/registry";
import { bigPlateTexture, plateTexture } from "../src/sets/signs";
import { fasciaTexture } from "../src/sets/square-textures";
import { board, numberBoard } from "../src/sets/tokyo-street-textures";
import { yardSignTexture } from "../src/sets/shop-textures";

const materials = (root: THREE.Object3D) => {
  const all = new Set<THREE.Material>();
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    for (const one of Array.isArray(m) ? m : m ? [m] : []) all.add(one);
  });
  return [...all];
};

describe("crisp lettering", () => {
  test("every kind of sign is crisp without being told", () => {
    const signs = {
      plate: plateTexture("114", "#fff", "#000"),
      big: bigPlateTexture("NÁDOR", "#fff", "#000"),
      small: signTexture("UDVAR", "#fff", "#000"),
      yard: yardSignTexture(),
      arabic: arabicSign("خياط", 36, 18, "#fff", "#000", "#888"),
      latin: latinSign("CAFE", "#fff", "#000", "#888"),
      turkish: turkishSign("SİMİT", "#fff", "#000"),
      bazaar: boardTexture("SAHAFLAR"),
      fascia: fasciaTexture("KÁVÉZÓ", "#fff", "#000"),
      japanese: board("古本", "#fff", "#000"),
      numerals: numberBoard(true),
    };
    for (const [name, map] of Object.entries(signs)) {
      expect(isCrisp(toon("#ffffff", { map })), name).toBe(true);
      expect(isCrisp(new THREE.MeshBasicMaterial({ map: map.clone() })), `${name}, copied and unlit`).toBe(true);
    }
  });

  test("a sign made tomorrow inherits it, even lettered after its texture was made", () => {
    const { canvas, ctx } = makeCanvas(20, 9);
    const m = toon("#ffffff", { map: toTexture(canvas, false) });
    expect(isCrisp(m)).toBe(false);
    drawPixelText(ctx, "ÚJ", 2, 3, "#fff");
    expect(isCrisp(m)).toBe(true);
  });

  test("the crisp mark reaches the shader, and only there", () => {
    const { canvas, ctx } = makeCanvas(8, 8);
    lettering(ctx);
    const compile = (m: THREE.Material) => {
      const shader = { uniforms: {}, vertexShader: "void main() {}", fragmentShader: "#include <dithering_fragment>" };
      m.onBeforeCompile(shader as never, null as never);
      return shader.fragmentShader;
    };
    const sign = new THREE.MeshBasicMaterial({ map: toTexture(canvas, false) });
    expect(compile(sign)).toContain("gl_FragColor.a = -1000.0");
    expect(sign.customProgramCacheKey()).not.toBe(new THREE.MeshBasicMaterial().customProgramCacheKey());
    expect(compile(new THREE.MeshBasicMaterial())).toBe("#include <dithering_fragment>");
  });

  test("no routine reads letters off a type or a glyph table without saying so", async () => {
    for await (const file of new Glob("src/{sets,engine}/*.ts").scan(".")) {
      const source = await Bun.file(file).text();
      if (
        /\.fillText\(|: Record<string, string\[\]> = \{\n\s+"?[A-Z]"?: \[|G1[26]\[/.test(source) &&
        !/_GLYPHS/.test(source)
      )
        expect(source, `${file} draws letters: call lettering(ctx)`).toContain("lettering(ctx)");
    }
  });

  test("what cannot carry the mark is only ever a reflection: light added to a wet road", () => {
    for (const [set, variant] of [
      ["shop", "2006"],
      ["office", ""],
      ["cairo_street", ""],
      ["tokyo_street", ""],
      ["square", ""],
      ["station", ""],
    ] as const)
      for (const m of materials(getSet(set, variant).group))
        if (isCrisp(m) && m.transparent) expect(m.blending, set).toBe(THREE.AdditiveBlending);
  });
});

describe("tiers", () => {
  const run = (pace: Pace, ms: number, tier: "low" | "high", frames = 400) => {
    for (let i = 0; i < frames; i++) {
      const next = pace.frame(ms, tier);
      if (next) return next;
    }
    return null;
  };

  test("the low tier is the plain picture", () => expect(TIERS.low).toEqual({ samples: 1 }));
  test("a smooth machine goes up, a slow one never does", () => {
    expect(run(new Pace(), 16.7, "low")).toBe("high");
    expect(run(new Pace(), 30, "low")).toBeNull();
  });
  test("a machine that cannot hold it comes down; one that can stays", () => {
    expect(run(new Pace(), 33, "high")).toBe("low");
    expect(run(new Pace(), 16.7, "high")).toBeNull();
  });
  test("a hidden tab or a set being built is not slowness", () => {
    const pace = new Pace();
    for (let i = 0; i < 2000; i++) expect(pace.frame(i % 50 ? 16.7 : 900, "high")).toBeNull();
  });
  test("what is stored nonsensically starts low and automatic", () => {
    for (const raw of [null, "", "{", "[]", '{"choice":"ultra"}'])
      expect(readQuality(raw)).toEqual({ choice: "auto", slow: false, tier: "low" });
    expect(readQuality('{"choice":"high"}').tier).toBe("high");
  });
});

test("in the shop of 2006 the light is on the dead man: all the rest is 20 to 30 % of the key", () => {
  const def = getSet("shop", "2006");
  const bright = (hex: string) => {
    const c = new THREE.Color(hex);
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  };
  const { x, z } = def.spots.body!.pos;
  const at = new THREE.Vector3(x, 0, z);
  let key = 0;
  let rest = bright(def.fill!.sky) * def.fill!.intensity;
  for (const l of def.lights) {
    const to = l.pos.clone().sub(at);
    const far = to.length();
    const lit = 0.5 + 0.5 * (to.y / far) < 0.75 ? 150 / 255 : 1;
    let e = l.intensity * bright(l.color) * lit;
    if (l.distance > 0) e *= far ** -(l.decay ?? 2) * Math.max(0, 1 - (far / l.distance) ** 4) ** 2;
    if (l.kind === "spot") {
      const off = l.pos.clone().sub(l.target!).angleTo(to);
      const angle = l.angle ?? 0.3;
      e *= THREE.MathUtils.smoothstep(Math.cos(off), Math.cos(angle), Math.cos(angle * (1 - (l.penumbra ?? 0.05))));
    }
    if (l.key) key += e;
    else rest += e;
  }
  expect(def.lights.filter((l) => l.key)).toHaveLength(1);
  expect(def.lights.filter((l) => l.shadow).length).toBeLessThanOrEqual(2);
  expect(rest / key).toBeGreaterThan(0.2);
  expect(rest / key).toBeLessThan(0.3);
});
