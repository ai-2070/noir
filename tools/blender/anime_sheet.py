"""
Looks at the anime cast the way the game will: reads characters-anime.glb back, poses its
joints like engine/animate.ts, inks it in two tones with a drawn outline and writes PNGs.

  blender --background --factory-startup --python tools/blender/anime_sheet.py -- \\
      --out DIR [--glb FILE] [--size 900] detective:bust marta:front+talk all:bust ...

A shot is who:view[+pose…][@light]. views: bust, close, front, side, back, body, play.
who may be "all", or several ids joined by commas; those come on one sheet.
"""

import math
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Euler, Matrix, Vector  # noqa: E402

import lib  # noqa: E402
from anime_mesh import linear  # noqa: E402

SWAP = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # three's axes to Blender's
VIEWS = {  # yaw of the camera round the person, pitch, aim above the head joint, height seen
    "bust": (32, 4, 0.20, 1.20), "front": (0, 3, 0.24, 1.10), "side": (90, 2, 0.24, 1.10), "back": (205, 8, 0.20, 1.20),
    "close": (24, 2, 0.36, 0.68), "left": (-38, 4, 0.20, 1.20), "high": (20, 42, 0.18, 1.30), "face": (0, 1, 0.33, 0.62),
    "body": (28, 10, None, 3.9), "bodyfront": (0, 6, None, 3.9), "bodyside": (90, 6, None, 3.9), "bodyback": (200, 12, None, 3.9),
    "play": (20, 50, None, 4.4),
}
S = 0.3 + 0.04
POSES = {
    "stand": {"foreArmL": (-0.16, 0, 0), "foreArmR": (-0.16, 0, 0), "thighL": (0, -0.16, 0), "thighR": (0, 0.16, 0)},
    "sit": {"lift": -S, "thighL": (-1.28, 0, -0.17), "thighR": (-1.28, 0, 0.17), "shinL": (1.24, 0, 0.11), "shinR": (1.24, 0, -0.11),
            "tail": (-0.92, 0, 0), "hang": 0.52, "swell": 1.12, "torso": (0.13, 0, 0), "head": (-0.07, 0, 0), "upperArmL": (-0.42, 0, 0),
            "upperArmR": (-0.42, 0, 0), "foreArmL": (-0.72, 0, 0.2), "foreArmR": (-0.72, 0, -0.2)},
    "robed": {"tail": (-1.3, 0, 0), "hang": 0.46, "thighL": (-1.28, 0, -0.04), "thighR": (-1.28, 0, 0.04), "shinL": (1.24, 0, 0), "shinR": (1.24, 0, 0)},
    "walk": {"thighL": (-0.5, 0, 0), "thighR": (0.5, 0, 0), "shinL": (0.12, 0, 0), "shinR": (0.1, 0, 0), "upperArmL": (0.42, 0, 0),
             "upperArmR": (-0.34, 0, 0), "foreArmL": (-0.3, 0, 0), "foreArmR": (-0.8, 0, 0), "torso": (0.08, 0.17, 0), "hips": (0, -0.1, 0),
             "tail": (0.05, 0, 0), "swell": 1.2, "lift": -0.08},
    "pass": {"thighR": (0.0, 0, 0), "shinR": (0.95, 0, 0), "foreArmL": (-0.3, 0, 0), "foreArmR": (-0.3, 0, 0), "lift": 0.05},
    "hand": {"upperArmR": (-0.65, 0, -0.2), "foreArmR": (-2.2, 0, -0.3), "head": (0.1, 0, 0)},
    "brim": {"upperArmR": (-1.0, 0, 0.45), "foreArmR": (-1.85, 0, -0.55), "head": (0.14, 0, 0)},
    "gesture": {"upperArmR": (-0.28, 0, 0.14), "foreArmR": (-1.4, 0, -0.1)},
    "reach": {"upperArmR": (-2.55, 0, 0), "foreArmR": (-0.3, 0, 0), "upperArmL": (-1.45, 0, 0), "foreArmL": (-0.75, 0, 0)},
    "turn": {"head": (-0.1, 0.5, 0)}, "down": {"head": (0.3, -0.2, 0.05)},
    "shut": {"eyes": "eyesShut"}, "half": {"mouth": "mouthHalf"}, "talk": {"mouth": "mouthOpen"},
}
SHADOWS = "--shadows" in sys.argv
TINT = (0.34, 0.27, 0.46)  # what the shadow does to a colour


def args():
    av = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    opt, shots = {"out": ".", "glb": os.path.join(lib.ROOT, "src", "assets", "models", "characters-anime.glb"), "size": "900"}, []
    while av:
        a = av.pop(0)
        if a == "--shadows":
            continue
        if a.startswith("--"):
            opt[a[2:]] = av.pop(0)
        else:
            shots.append(a)
    return opt, shots


def toon(name):
    """Two tones and a hard edge; eyes and lines give their own light."""
    bare = name.split(".")[0].removeprefix("ds:")
    key = bare.split(":")[-1]
    rgb = linear(lib.PALETTE[key])
    mat = bpy.data.materials.new("toon " + name)
    mat.use_backface_culling = not name.startswith("ds:")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(emit.outputs[0], out.inputs[0])
    if bare.startswith(("eye:", "line:")):
        emit.inputs[0].default_value = (*rgb, 1)
        return mat
    diffuse = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diffuse.inputs[0].default_value = (1, 1, 1, 1)
    to_rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].color = (*(c * t for c, t in zip(rgb, TINT)), 1)
    ramp.color_ramp.elements[1].position = 0.30
    ramp.color_ramp.elements[1].color = (*rgb, 1)
    nt.links.new(diffuse.outputs[0], to_rgb.inputs[0])
    nt.links.new(to_rgb.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], emit.inputs[0])
    return mat


def hull(obj, width):
    """The outline: the same skin a little larger, seen only from inside."""
    ink = bpy.data.materials.get("hull")
    if not ink:
        ink = bpy.data.materials.new("hull")
        ink.use_backface_culling = True
        nt = ink.node_tree
        nt.nodes.clear()
        out, emit = nt.nodes.new("ShaderNodeOutputMaterial"), nt.nodes.new("ShaderNodeEmission")
        emit.inputs[0].default_value = (0.008, 0.005, 0.012, 1)
        nt.links.new(emit.outputs[0], out.inputs[0])
    dup = obj.copy()
    mesh = obj.data
    me = bpy.data.meshes.new("hull")
    verts = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", verts)
    verts = verts.reshape(-1, 3)
    # push out along the real shape, welded where the shading is not
    faces = [tuple(reversed(p.vertices)) for p in mesh.polygons]
    weld = {}
    total = {}
    for p in mesh.polygons:
        for v in p.vertices:
            k = tuple(np.round(verts[v], 4))
            weld[v] = k
            total[k] = total.get(k, Vector()) + p.normal * p.area
    moved = [Vector(verts[v]) + (total[weld[v]].normalized() * width if v in weld else Vector()) for v in range(len(verts))]
    me.from_pydata(moved, [], faces)
    me.materials.append(ink)
    dup.data = me
    dup.name = obj.name + " hull"
    dup.visible_shadow = False
    bpy.context.scene.collection.objects.link(dup)
    return dup


def split(obj):
    """Ink and eyes apart from flesh and cloth: only these last get an outline."""
    me = obj.data
    drawn = [m.name.removeprefix("ds:").startswith(("eye:", "line:")) for m in me.materials]
    faces = [p for p in me.polygons if not drawn[p.material_index]]
    if not faces:
        return None
    verts = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", verts)
    solid = bpy.data.meshes.new("solid")
    solid.from_pydata([tuple(v) for v in verts.reshape(-1, 3)], [], [tuple(p.vertices) for p in faces])
    solid.update()
    dup = obj.copy()
    dup.data = solid
    return dup


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    cast = {}
    for obj in list(bpy.data.objects):
        if "__" not in obj.name and obj.type == "EMPTY" and obj.parent is None:
            cast[obj.name] = {"": obj}
    for obj in list(bpy.data.objects):
        if "__" in obj.name:
            who, part = obj.name.split("__", 1)
            cast[who][part] = obj
    made = {}
    for obj in list(bpy.data.objects):
        if obj.type != "MESH":
            continue
        solid = split(obj)
        obj.visible_shadow = obj.name.endswith("_mesh")
        for slot in obj.material_slots:
            name = slot.material.name
            slot.material = made.setdefault(name, None) or made.__setitem__(name, toon(name)) or made[name]
        if solid and not obj.name.split("__")[1].startswith(("eyes", "mouth", "brows")):
            solid.name = obj.name
            who, part = obj.name.split("__", 1)[0], obj.name.split("__", 1)[1]
            dup = hull(solid, 0.0055)
            bpy.data.objects.remove(solid)
            cast[who.split(".")[0]].setdefault("hulls", []).append(dup)
    for who, nodes in cast.items():
        for part, obj in nodes.items():
            if part != "hulls":
                obj["rest"] = obj.location[:]
    return cast


def pose(nodes, names):
    f = {"lift": 0, "hang": 1, "swell": 1, "eyes": "eyesOpen", "mouth": "mouthShut"}
    for n in ["stand", *names]:
        f.update(POSES[n])
    for part, obj in nodes.items():
        if part in ("hulls", "") or obj.type != "EMPTY":
            continue
        rot = Euler(f.get(part, (0, 0, 0)), "XYZ").to_quaternion().to_matrix()
        # three turns about x first as written, Blender the other way about
        x, y, z = f.get(part, (0, 0, 0))
        rot = Matrix.Rotation(x, 3, "X") @ Matrix.Rotation(y, 3, "Y") @ Matrix.Rotation(z, 3, "Z")
        m = (SWAP @ rot @ SWAP.transposed()).to_4x4()
        if part == "tail":
            m = m @ Matrix.Diagonal((1, f["swell"], f["hang"], 1))
        loc = Vector(obj["rest"])
        if part == "hips":
            loc.z += f["lift"]
        obj.matrix_local = Matrix.Translation(loc) @ m
    for part in ("eyesOpen", "eyesShut", "mouthShut", "mouthHalf", "mouthOpen"):
        if part in nodes:
            nodes[part].hide_render = part not in (f["eyes"], f["mouth"])


def light(kind):
    yaw, pitch = {"key": (-38, 34), "right": (55, 30), "top": (-10, 62), "low": (-70, 10)}[kind]
    sun = bpy.data.objects.get("key")
    if not sun:
        sun = bpy.data.objects.new("key", bpy.data.lights.new("key", "SUN"))
        bpy.context.scene.collection.objects.link(sun)
        sun.data.energy = 3.1416
        sun.data.angle = 0.0
    sun.data.use_shadow = SHADOWS
    a, p = math.radians(yaw), math.radians(pitch)
    d = Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p)))
    sun.rotation_euler = d.to_track_quat("Z", "Y").to_euler()


def shoot(cast, who, view, poses, kind, px, path):
    scene = bpy.context.scene
    nodes = cast[who]
    for other, parts in cast.items():
        for part, obj in parts.items():
            for o in obj if part == "hulls" else [obj]:
                o.hide_render = other != who
    pose(nodes, poses)
    light(kind)
    bpy.context.view_layer.update()
    yaw, pitch, above, tall = VIEWS[view]
    aim = nodes["head"].matrix_world.translation + Vector((0, 0, above)) if above is not None else Vector((0, 0, 1.68))
    if above is not None and who == "child":
        tall *= 0.9
    cam = scene.camera
    lens = math.radians(14)
    dist = tall / 2 / math.tan(lens / 2)
    a, p = math.radians(yaw), math.radians(pitch)
    d = Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p)))
    cam.data.sensor_fit = "VERTICAL"
    cam.data.angle = lens
    cam.location = aim + d * dist
    cam.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    scene.render.resolution_x = px if above is not None else int(px * 0.62)
    scene.render.resolution_y = px
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def tile(paths, out, cols):
    shots = []
    for p in paths:
        img = bpy.data.images.load(p)
        w, h = img.size
        shots.append(np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4))
        bpy.data.images.remove(img)
    h, w = shots[0].shape[:2]
    rows = math.ceil(len(shots) / cols)
    sheet = np.ones((rows * h, cols * w, 4), dtype=np.float32) * 0.1
    for i, s in enumerate(shots):
        r, c = rows - 1 - i // cols, i % cols
        sheet[r * h:(r + 1) * h, c * w:(c + 1) * w] = s
    img = bpy.data.images.new("sheet", cols * w, rows * h)
    img.pixels = sheet.ravel().tolist()
    img.filepath_raw = out
    img.file_format = "PNG"
    img.save()


def main():
    opt, shots = args()
    os.makedirs(opt["out"], exist_ok=True)
    cast = load(opt["glb"])
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 12
    scene.view_settings.view_transform = "Standard"
    scene.world = bpy.data.worlds.new("void")
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.085, 0.066, 0.115, 1)
    # the world must not light them
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 1.0
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    px = int(opt["size"])
    for n, shot in enumerate(shots):
        who, rest = shot.split(":")
        rest, _, kind = rest.partition("@")
        view, *poses = rest.split("+")
        ids = sorted(cast) if who == "all" else who.split(",")
        paths = []
        for one in ids:
            for v in view.split("/"):
                path = os.path.join(opt["out"], f"{one}-{'-'.join([v, *poses])}{'-' + kind if kind else ''}.png")
                shoot(cast, one, v, poses, kind or "key", px, path)
                paths.append(path)
        if len(paths) > 1:
            cols = int(opt.get("cols", min(len(paths), 7 if len(paths) > 12 else 4)))
            tile(paths, os.path.join(opt["out"], f"{opt.get('name', 'sheet')}{n}.png"), cols)
    print("SHEET done")


main()
