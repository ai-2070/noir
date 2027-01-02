"""
Writes src/assets/models/characters-anime.glb: the whole cast for the anime look.

  blender --background --factory-startup --python tools/blender/anime_characters.py
  ... anime_characters.py -- detective marta --out FILE     (some of them, elsewhere)

Who everyone is comes from PEOPLE in characters.py; how their faces are drawn is in
anime_cast.py. docs/ANIME.md has the contract for the names of nodes and materials.
"""

import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import anime_mesh as mesh  # noqa: E402
import lib  # noqa: E402
from anime_bodies import Body, dress  # noqa: E402
from anime_cast import look_of  # noqa: E402
from anime_hair import dress_head  # noqa: E402
from anime_heads import Head, face  # noqa: E402
from characters import PEOPLE, Rig, joint_origins  # noqa: E402

OUT = os.path.join(lib.ROOT, "src", "assets", "models", "characters-anime.glb")
ORDER = ["hips", "torso", "head", "tail", "upperArmL", "foreArmL", "upperArmR", "foreArmR", "thighL", "shinL", "thighR", "shinR"]


def person(cid):
    r = Rig(PEOPLE[cid])
    look = look_of(cid)
    mesh.fine = look["fine"]
    h = Head(r, look)
    face(h, r)
    dress_head(h)
    body = Body(r, mesh.Sculpt, look)
    dress(body)
    return r, h, body


def smaller(r, h, body, origins):
    """A child: the same rig, shorter in the limb than it is in the head (see characters.shrink)."""
    w, tall, k = r.s["small"]
    neck, st = r.neck, r.s["stoop"]
    squash = lambda v: (v[0] * w, v[1] * tall, v[2] * w)
    at = squash((0, neck, st))
    lift = lambda v: (v[0] * k, at[1] + (v[1] - neck) * k, at[2] + (v[2] - st) * k)
    for part in body.parts.values():
        part.remap(squash, (w, tall, w))
    for part in (h.b, *h.nodes.values()):
        part.remap(lift)
    return {joint: (parent, squash(origin)) for joint, (parent, origin) in origins.items()}


def build(ids):
    stats = {}
    for cid in ids:
        r, h, body = person(cid)
        root = lib.empty(cid)
        origins = joint_origins(r)
        if r.s["small"]:
            origins = smaller(r, h, body, origins)
        nodes, count = {}, 0
        for joint in ORDER:
            parent, origin = origins[joint]
            base = origins[parent][1] if parent else (0, 0, 0)
            nodes[joint] = lib.empty(f"{cid}__{joint}", nodes[parent] if parent else root, tuple(origin[i] - base[i] for i in range(3)))
            part = h.b if joint == "head" else body.parts[joint]
            if part.parts:
                mesh.emit(f"{cid}__{joint}_mesh", part, nodes[joint], origin)
                count += part.triangles()
            if joint == "head":
                for name, sculpt in h.nodes.items():
                    mesh.emit(f"{cid}__{name}", sculpt, nodes[joint], origin)
                    count += sculpt.triangles()
        stats[cid] = count
    return stats


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    path = OUT
    if "--out" in args:
        i = args.index("--out")
        path = args[i + 1]
        del args[i:i + 2]
    mesh.reset()
    stats = build(args or list(PEOPLE))
    # written beside it first, so that whoever reads the file never meets half of one
    rough = path.removesuffix(".glb") + ".tmp.glb"
    lib.export(rough)
    lib.shrink(rough, quantize=True)
    os.replace(rough, path)
    for cid, n in sorted(stats.items(), key=lambda kv: -kv[1]):
        print(f"  {cid:14} {n:6} triangles")
    print(f"ANIME cast: {len(stats)} people, {sum(stats.values())} triangles, {os.path.getsize(path)} bytes")


main()
