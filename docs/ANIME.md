# The anime look

A second way to draw the whole game, beside the pixel art and never instead of it. The
player switches between them; the story, the rooms, the collisions and the saves are the
same. Code asks `isAnime()` from `src/engine/look.ts`. **With the pixel look on, nothing
may change**: every anime branch is behind that question.

## Direction

Seinen noir of the cel era, for adults: a hard key light, deep violet-black shadow, one
accent colour to a place. Think of a feature film's night scene, not of a children's
programme. The lead stands for a real, respected man of about sixty: dignified always,
never a joke, never a pin-up. No chibi, no sweat drops, no Japanese lettering outside
Tokyo (the game text is Hungarian only). Nothing may copy an existing film's characters.

- **People are cels.** Two tones and a highlight with a hard edge between them, shadow
  shifted toward violet, a rim of light from behind, dark tapering ink lines.
- **Places are paintings.** Soft gouache masses, few lines, detail where the light falls.
- **The camera department adds the air.** Bloom round lamps, a colour gradient over the
  frame, grain, a light vignette. Black is allowed to be black.

## Contract: characters (`src/assets/models/characters-anime.glb`)

Written by `tools/blender/anime_characters.py`. Same ids, same joint empties
(`<id>__hips`, `__torso`, `__head`, `__upperArmL` …), same rest pose, same proportions of
the joints as `characters.glb`, because `engine/Actors.tsx` and `engine/animate.ts` pose
both. Under `<id>__head`, six nodes that the engine shows and hides:

| node                                                    | when                                                    |
| ------------------------------------------------------- | ------------------------------------------------------- |
| `<id>__eyesOpen`, `<id>__eyesShut`                      | blinking; exactly one is visible                        |
| `<id>__mouthShut`, `<id>__mouthHalf`, `<id>__mouthOpen` | speaking; exactly one is visible                        |
| `<id>__brows`                                           | always; the engine may raise, lower or tilt it a little |

Material names choose the ink, as before, with an optional kind in front:
`skin:<key>`, `hair:<key>`, `eye:<key>` (unlit, catches no shadow), `line:<key>` (unlit
ink: lashes, creases, seams), or the bare `<key>` for cloth and everything else. `ds:` may
precede any of them. Keys are those of `C` in `engine/palette.ts`.

Normals are smooth where the thing is round, and the face is shaded as one simple form
(normals taken from an egg round the head), so that no nose or cheek breaks the shadow.

## Contract: props (`src/assets/models/props-anime.glb`)

Same ids, origins and sizes as `PROP_SIZES`. Finer: round things are round, edges have a
small bevel, nothing is a facet. Materials as in `props.glb`.

## How a frame is made (`src/engine/anime/`)

`AnimeRenderer.tsx` takes the place of `PixelRenderer.tsx`. Both are seen through the same
camera (`follow.ts`); rooms are seen from 49° here and not from 56°, so that faces show.

1. **Light.** The scene at window size, in HDR. `surface.ts` changes the materials through the
   hook in `samples.ts`: places get soft tones and uneven washes, people one hard edge, a shade
   toward violet and a rim. Alpha tells later passes what a texel is: people, lettering, the rest.
2. **Lines.** Normals, depth and a number for every part of a person (`geo.ts`), twice as fine
   on the high tier. A line is the share of a small disc that lies across an edge.
3. **Brush** (high tier). An anisotropic Kuwahara filter over places; it leaves people and
   lettering alone and does not let them bleed.
4. **Camera stand.** Lines, haze, glow, the colour script (`mood.ts`, one card to a place,
   also the source of the interface's `--accent`), grain; then the steps are smoothed.

**Textures** are still painted at 16 texels to the unit. `redraw.ts` turns each into one four
times finer, once, in one program. It must never move into the materials: compiled into every
one of them it froze the game for six to eight seconds at each new place. Large unlit
pictures (skies, far shores) have their dither blended instead.

**Lettering** is set in League Gothic on a finer sheet over the board (`letters.ts`). A new
routine that draws letters its own way asks `write(...)` first and draws dots only if it says no.
Japanese stays as drawn.

**People** come from the file in a piece for every ink, some seventy a person. `limbs.ts` makes
one mesh to a limb of them, or a crowd is more draw calls than a machine can take. To dress
somebody differently use `recolor(rig, pairs)`; to bake people into a set ask
`makeCharacter(id, { pieces: true })`, go through them with `traverseVisible` (the closed eyes
and open mouths are there too, hidden) and swap inks with `inkSwaps(pairs)`. Both looks obey.

**The models** are packed in the build and unpacked at the start (`tools/build.ts`).

**Talking figures** (`busts.ts`) stand before the scene in the first hundredth of the depth
range. **The cut to the eyes** (`eyes.ts`) is drawn into `#cutin-eyes` while the interface's
band is up. **Movement** is on twos: poses change twelve times a second, a run is on ones.

Weak machines: the low tier has no brush and no multisampling, and if that is still too slow
the picture is drawn smaller, in steps (`THRIFT`).

A set needs no knowledge of this look. If one place looks wrong, try
its card in `mood.ts` first, then the texture, and only then the set.

## Who owns what

| lane   | owns                                                                                    |
| ------ | --------------------------------------------------------------------------------------- |
| lead   | `src/engine/**`, `src/sets/**`, this file                                               |
| people | `tools/blender/anime_characters.py`, `tools/blender/anime_*.py`, `characters-anime.glb` |
| props  | `tools/blender/fine_props.py`, `props-anime.glb`                                        |
| ui     | `src/styles/anime.css`, `src/ui/anime/**`, and small hooks in `src/ui/*.tsx`            |

Lanes: no git commands that change anything, temporary files in the scratchpad.
