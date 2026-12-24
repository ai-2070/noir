"""
Writes src/assets/models/characters.glb and props.glb.

  blender --background --factory-startup --python tools/blender/build.py
  ... build.py -- characters        (or: props)
"""

import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import lib  # noqa: E402

OUT = os.path.join(lib.ROOT, "src", "assets", "models")


def run(kind):
    lib.reset()
    if kind == "characters":
        import characters as module
    else:
        import props as module
    stats = module.build()
    if hasattr(module, "check"):
        module.check()
    path = os.path.join(OUT, f"{kind}.glb")
    lib.export(path)
    lib.shrink(path, byte_normals=kind == "characters")
    total = sum(stats.values())
    top = ", ".join(f"{k} {v}" for k, v in sorted(stats.items(), key=lambda kv: -kv[1])[:5])
    print(f"NOIR {kind}: {len(stats)} models, {total} triangles, {os.path.getsize(path)} bytes; heaviest: {top}")


wanted = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else ["characters", "props"]
for name in wanted:
    run(name)
