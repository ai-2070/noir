# Az utolsó példány — a Hungarian noir detective game

A gift game: a 2006 Pécs murder chased across four cities, convicted wrong, and
overturned in 2014 when the detective, now a defence attorney, reconstructs the
scene. A real 3D scene (three.js / React Three Fiber) rendered as pixel art.
The game text is **Hungarian only**; code and comments are English.

Read `brief/BRIEF.md` (requirements), `brief/STORY/index.html` (story draft, the
spine), `docs/STORY-BIBLE.md` (the expanded 4–6 hour game) and `docs/LANES.md`
(who owns which file, and the authoring APIs).

## Stack and commands

Bun 1.5 is the runtime, bundler, test runner, linter, formatter and type checker.
React 19 (React Compiler), R3F 9, three 0.188, zustand 5. No Next.js.

```
bun dev            # dev server with HMR
bun run build      # dist/az-utolso-peldany.html — one offline file, runs from file://
bun check          # types        bun lint --no-script    bun fmt
bun test           # story integrity, playability, reachability, canonical text
bun tools/shot.ts --ch ch03 --out x.png [--at x,z] [--keys "d:800,e"]   # screenshot
bun tools/looks.ts --out dir --tier low shop cairo   # the fixed cameras of docs/look/before
bun tools/tour.ts --as ch05 --out dir "villa" "villa@-3,1" "shop:2014-bare#ladder_top"   # many at once
bun tools/snap.ts --out dir [--look pixel] [--ui --say marta] "ch06/tokyo" "ch01/shop#ladder_top"   # quickest, anime look by default
bun tools/entry.ts --look anime shop:2006 bazaar   # how long entering a place freezes, and the cost of a frame
```

`shot`, `looks`, `tour` and `playthrough` take `--look anime` too.

Open the build with `#explore` for the author's menu of all places (L); it has its own save.
Open the build with `#dev` for `window.__noir` (`#dev=ch05` starts a chapter).

## Layout

```
src/core/      contract types, game store + story runner
src/engine/    renderer, world, actors, kit, models, audio, textures
src/sets/      one file per diorama
src/content/   one file per chapter (Hungarian story, evidence, puzzles)
src/ui/        overlay; ui/puzzles/ puzzle components
tools/         build, screenshot, canon text, tools/blender/ model scripts
```

## Two looks

The game can be drawn as pixel art (everything below) or as an anime (`docs/ANIME.md`): cel
people, painted places, film grading, large talking figures. The player switches on the title
or in the help card. `isAnime()` in `src/engine/look.ts` is the one question to ask, sets and
textures are built once per look, and **with the pixel look on nothing may differ by a pixel**.
A change to a set, a sign or a character shows in both: look at both.

## Art direction

The reference is cosy cutaway pixel art: a lit interior floating in a dark void,
seen from a high 3/4 view, with dark outlines and chunky texels. This project is
the **mature take** on it:

- **Setting.** Pécs 2006 and 2014, and Istanbul, Cairo, Buenos Aires and Tokyo in 2006. A murder, a missing first edition, a wrong verdict. Adult and
  understated, no cartoon gags. Each city gets its own palette accent within the
  noir range.
- **Low-key lighting.** Light comes from practical sources: banker's lamp, floor
  lamp, sconces, neon through the windows, moonlight through venetian blinds and
  a red darkroom safelight. Pools of warm light sit against cool blue-violet
  shadow, and most of the frame should be in shade.
- **Realistic proportions.** Characters are adults with small heads and real
  clothes. Don't make them chibi.
- **A restrained, hue-shifted palette.** Shadows drift toward violet and blue,
  and highlights drift toward amber. Saturation is low, except for neon and the
  safelight, which are used sparingly as accents.
- **Restrained dithering.** Dithering is a soft ordered stipple in light falloff
  and gradients. It should never look like noise, and it never appears in the void.
- **Selective outlines.** A silhouette is a darker shade of the surface's own
  hue, never flat black. Convex creases get a one-pixel catch-light.
- **Out of doors** the camera stands back and low (`src/sets/outdoors.ts`) and places are
  much larger than rooms, each at the size the author chose, with no void in sight: `docs/OUTDOOR.md`.
- **Cutaway set.** The front edge of every room is cut open at z = 3 (`FRONT`).
  There are no ceilings. Wall tops get a dark cap, which reads as the cut section.
  Everything outside the set is one flat ink colour (`C.ink1`).

## Pixel-art invariants (don't break these)

1. **16 texels per world unit** (`TPU` in `textures.ts`). Every procedural texture
   is authored at this density, and the camera distance is solved so that one
   world unit equals 16 art pixels at the focus. Walls are `WALL_H = 4.6` units
   high, and wall textures are exactly `WALL_H * TPU` pixels tall.
2. **Nearest filtering everywhere.** Textures and render targets use
   `NearestFilter`, have no mipmaps and set `imageSmoothingEnabled = false` on
   their canvases. The Canvas is created with `antialias: false` and `flat`.
3. **The palette is law.** Author colours from `C` in `palette.ts` (about 60
   inks). The composite snaps every pixel to `PALETTE` through a 32³ OKLab
   lookup table with chroma weighted ×1.4. When you add a colour, add it to
   `PALETTE` too. If a lit surface snaps to the wrong hue family, the usual fix
   is to add an intermediate ink to that ramp, as the lamplit orange-browns were.
   Don't add more dither.
4. **Pixel-snapped camera.** The camera translates only in whole art pixels. The
   sub-pixel remainder (`rig.sub`) is applied as a UV offset in the composite,
   and the Bayer origin (`uDitherOrigin`) is anchored to the same snap, so
   texels and dither never swim. Anything projected to the DOM, such as the
   interaction prompt, must go through `worldToScreen` and snap to `--px`.
   The remainder is right only for what stands still near the focal plane. The player
   moves with the camera, so his figure is put on the texel grid and slid by itself
   (`uBodyOffset`); out of doors far things take a smaller share by depth (`uFocal`).
5. **Integer upscale only.** The scale is `max(2, round(bufferHeight / 270))`
   (`TARGET_LINES = 270`), or the value the user picks with `[` `]`. The low-res
   target has a 2-pixel margin so the sub-pixel slide never shows an edge.
6. **Lighting is stepped.** Lit surfaces use `toon()` from `materials.ts`
   (MeshToonMaterial with a 4-step gradient `[0, 34, 150, 255]`) and are cached
   by key. Bulbs and glowing glass use `glow(color, boost)`, which is unlit and
   pushed into HDR so the tonemap blooms them. Don't use MeshStandardMaterial.
7. **Shadows are hard and low resolution.** Use `shadows="basic"`
   (BasicShadowMap) and never PCF or soft shadows.

## Render pipeline (`engine/PixelRenderer.tsx`)

This file takes over R3F's loop with `useFrame(..., 1)`. Each frame it:

1. Renders the scene into a low-res HalfFloat target.
2. Renders the same view again with a `MeshNormalMaterial` override into a
   second target that has a `DepthTexture`.
3. Draws a full-screen GLSL3 composite at screen resolution. It must declare
   `layout(location = 0) out highp vec4 fragColor;`, because three r186 does not
   provide `gl_FragColor` under GLSL3. Per art texel, via `texelFetch`, it:
   - outputs flat `uVoid` wherever depth ≥ 0.99999;
   - draws depth-edge silhouettes as `col * 0.22` plus a violet bias;
   - multiplies normal-crease highlights by 1.55;
   - applies a vignette;
   - applies exposure (1.25) and the tonemap `1 - exp(-x)`. ACES crushed the
     low-key shadows into one ink, so don't go back to it;
   - adds 4×4 Bayer dither at amplitude 0.026 and looks the result up in the
     palette LUT.

With the help card open, keys 1–4 toggle pixelation, outlines, palette and dither (`fx` in the store),
which lets you compare against the raw render.

Layer `NO_OUTLINE` (1) is visible to the main camera but excluded from the
normal/depth pass. Use it for smoke, dust, blob shadows, the moon occluder and
anything else that shouldn't draw outlines.

### Tiers (`engine/quality.ts`)

Anything dear belongs to the high tier; the low tier is the game as it must always work,
so judge every change on it first. `auto` starts low, goes up when the pace allows and
comes down for good when it does not; the help card has the switch (Képminőség).

The high tier draws the colour pass at twice the art resolution and averages it before
the palette (`engine/samples.ts`). **Lettering is never averaged**: a canvas a font has
drawn on makes every material that shows it "crisp". New signs inherit this through
`drawPixelText` and the like; a new routine that draws letters its own way must call
`lettering(ctx)`. On both tiers a board far off keeps every stroke and dot.

## Lighting (`engine/World.tsx`, `sets/*.ts`)

- **Light the story, not the architecture.** One light per room is the `key`; all other
  light where the key falls adds up to 20-30 % of it. Lamps one can see get small pools of
  their own; no invisible lamps to lift a dark corner. So far only the 2006 shop is lit so.

- **Ambient.** A hemisphere light (`#46557a` sky, `#24182a` ground, 3.2) gives
  cool night fill. Everything else is a `LightDef` in the set file.
- **Practicals.** These are warm point lights (`#ffc27a` to `#ffd59a`) with a
  decay of about 1.6. Only a few cast shadows (the desk lamp and the safelight),
  because every shadow-casting point light costs six extra renders.
- **Flicker.** `flicker: "bulb" | "neon" | "safelight"` uses the curves in
  `rig.ts`. A neon light and the city-window shader share a `seed` so they
  stutter together.
- **Moonlight.** A cool `SpotLight` (`#9fbde0`) shines through the office window.
  A venetian-blind `cookie` projects the slat stripes (`blindsCookie()`, with an
  8 px period). The 3D blinds are drawn rolled up, because real slats read as a
  grey box. Spot cookies only work with `castShadow`.
- **Moon occluder.** Rooms have no ceilings, so an invisible box above the back
  wall stops moonlight from spilling over it. It is `colorWrite`/`depthWrite`
  false, on `NO_OUTLINE`, with `castShadow`. three culls shadow casters by the
  _view_ camera's layers, so a shadow-only layer doesn't work.
- **Player key light.** The detective carries a dim personal light so he never vanishes
  into shade.
- **Windows.** `CityWindow` is a shader with a skyline, lit windows, a neon blade
  sign and rain. `DustMotes` are one-art-pixel points; divide the size by the
  pixel ratio.

## Air and weather (`engine/effects.ts`, `engine/weather.ts`)

Sets list `fx`, `wind`, `haze`, `cold` and `tread`; the engine runs them on the graphics card
with one shared wind. See `docs/EFFECTS.md`. Don't write particles by hand in a set.

## Building the sets

- Static geometry goes through `Kit` (`push/pop`, `box` with its bottom at y,
  `cyl`, `sphere`, `panel`, `decal`, `prop` for Blender models, `collide`,
  `spot`, `light`). `build()` merges by material; don't add per-prop meshes for
  static things.
- `worldUV: [u, v]` projects textures in world space at 16 texels per unit.
- Textures are procedural (`engine/textures.ts` helpers, seeded `rng`). Text on
  signs uses the 3×5 bitmap font (`pixelFont.ts`, Hungarian accents included;
  accented capitals need two free rows above). No image assets.
- Walls are `T = 0.7` thick, `WALL_H = 4.6` high; rooms are open toward +Z and
  have no ceiling. The 56° pitch and FOV 20 show only a limited depth: keep
  important things toward the front of each room.

## Characters

Adults with realistic proportions (~3.1 units to the top of the head), modelled
in Blender by `tools/blender/` and posed joint by joint in `engine/Actors.tsx`.
The detective wears a long tan coat and a fedora tipped low; in 2014 he is
greyer, in a dark overcoat, hatless.

## Testing

Changes to look or lighting are checked at 1080p with `tools/shot.ts` from the
play camera. Target is 60 fps at 1080p: each extra shadow light (max two per
set) or unmerged static mesh multiplies across the colour, normal and shadow
passes. Ship nothing gray or placeholder-looking.
