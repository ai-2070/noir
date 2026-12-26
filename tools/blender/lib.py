"""
A tiny flat-shaded mesh builder for the game's Blender models.

Everything is authored in THREE.JS coordinates (x right, y up, z toward the
camera) and converted to Blender's Z-up on output, so the numbers here match
PROP_SIZES and engine/Actors.tsx directly. Material names are palette keys from
src/engine/palette.ts, optionally "glow:<key>:<boost>" or "ds:<key>".
"""

import json
import math
import os
import re
import struct

import bpy

TAU = math.tau
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def _palette():
    src = open(os.path.join(ROOT, "src", "engine", "palette.ts"), encoding="utf-8").read()
    block = src[src.index("export const C = {") : src.index("} as const;", src.index("export const C = {"))]
    return dict(re.findall(r'(\w+):\s*"(#[0-9a-fA-F]{6})"', block))


PALETTE = _palette()


def _mul(a, b):
    return tuple(tuple(sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)) for i in range(3))


def _apply(m, v):
    return tuple(m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2] for i in range(3))


def euler(rx=0.0, ry=0.0, rz=0.0):
    """Same convention as THREE.Euler 'XYZ'."""
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    mx = ((1, 0, 0), (0, cx, -sx), (0, sx, cx))
    my = ((cy, 0, sy), (0, 1, 0), (-sy, 0, cy))
    mz = ((cz, -sz, 0), (sz, cz, 0), (0, 0, 1))
    return _mul(_mul(mx, my), mz)


IDENTITY = euler()


def add3(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def sub3(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def scale3(a, s):
    return (a[0] * s, a[1] * s, a[2] * s)


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def norm(a):
    length = math.sqrt(sum(c * c for c in a)) or 1.0
    return (a[0] / length, a[1] / length, a[2] / length)


class Builder:
    """Collects primitives (each with its own vertices) for one node."""

    def __init__(self):
        self.parts = []  # (material, verts, faces, smooth)
        self.stack = [(IDENTITY, (0.0, 0.0, 0.0))]

    # -- transform stack -----------------------------------------------------
    def push(self, x=0.0, y=0.0, z=0.0, ry=0.0, rx=0.0, rz=0.0):
        r, t = self.stack[-1]
        self.stack.append((_mul(r, euler(rx, ry, rz)), add3(_apply(r, (x, y, z)), t)))
        return self

    def pop(self):
        self.stack.pop()
        return self

    def mesh(self, mat, verts, faces, smooth=False):
        """mat: one ink, or a list with an ink for each face."""
        r, t = self.stack[-1]
        self.parts.append((mat, [add3(_apply(r, v), t) for v in verts], faces, smooth))

    # -- primitives ----------------------------------------------------------
    def hexa(self, mat, b, t, omit=""):
        """
        Eight corners: bottom then top, each ordered
        front-left, front-right, back-right, back-left.
        omit: any of "D"own "U"p "F"ront "R"ight "B"ack "L"eft.
        """
        verts = list(b) + list(t)
        sides = {
            "D": (3, 2, 1, 0),
            "U": (4, 5, 6, 7),
            "F": (0, 1, 5, 4),
            "R": (1, 2, 6, 5),
            "B": (2, 3, 7, 6),
            "L": (3, 0, 4, 7),
        }
        faces = [f for k, f in sides.items() if k not in omit]
        used = sorted({i for f in faces for i in f})
        remap = {old: new for new, old in enumerate(used)}
        self.mesh(mat, [verts[i] for i in used], [tuple(remap[i] for i in f) for f in faces])

    def box(self, mat, c, s, rot=(0, 0, 0), omit=""):
        """Box by centre and size, rotated about its centre."""
        w, h, d = s[0] / 2, s[1] / 2, s[2] / 2
        m = euler(*rot)
        ring = [(-w, d), (w, d), (w, -d), (-w, -d)]
        b = [add3(_apply(m, (x, -h, z)), c) for x, z in ring]
        t = [add3(_apply(m, (x, h, z)), c) for x, z in ring]
        self.hexa(mat, b, t, omit)

    def cube(self, mat, w, h, d, x=0.0, y=0.0, z=0.0, rot=(0, 0, 0), omit=""):
        """Box whose BOTTOM sits at y, like Kit.box."""
        self.box(mat, (x, y + h / 2, z), (w, h, d), rot, omit)

    def taper(self, mat, y0, y1, w0, d0, w1, d1, x0=0.0, z0=0.0, x1=None, z1=None, omit=""):
        x1 = x0 if x1 is None else x1
        z1 = z0 if z1 is None else z1

        def ring(y, w, d, x, z):
            return [
                (x - w / 2, y, z + d / 2),
                (x + w / 2, y, z + d / 2),
                (x + w / 2, y, z - d / 2),
                (x - w / 2, y, z - d / 2),
            ]

        self.hexa(mat, ring(y0, w0, d0, x0, z0), ring(y1, w1, d1, x1, z1), omit)

    def loft(self, mat, rings, n=8, phase=None, caps=(True, True), smooth=False, sq=1.0):
        """
        rings: (y, rx, rz[, x[, z]]) from bottom to top. A ring of zero radius
        closes to a point.
        """
        phase = math.pi / n if phase is None else phase
        if rings[0][0] > rings[-1][0]:
            rings = rings[::-1]
            caps = (caps[1], caps[0])
        verts = []
        idx = []
        for ring in rings:
            y, rx, rz = ring[0], ring[1], ring[2]
            ox = ring[3] if len(ring) > 3 else 0.0
            oz = ring[4] if len(ring) > 4 else 0.0
            if rx == 0 and rz == 0:
                verts.append((ox, y, oz))
                idx.append([len(verts) - 1] * n)
                continue
            row = []
            for i in range(n):
                a = phase + TAU * i / n
                s, c = math.sin(a), math.cos(a)
                if sq != 1.0:
                    s = math.copysign(abs(s) ** sq, s)
                    c = math.copysign(abs(c) ** sq, c)
                verts.append((ox + rx * s, y, oz + rz * c))
                row.append(len(verts) - 1)
            idx.append(row)
        faces = []
        for k in range(len(rings) - 1):
            lo, hi = idx[k], idx[k + 1]
            for i in range(n):
                j = (i + 1) % n
                face = [lo[i], lo[j], hi[j], hi[i]]
                face = [v for p, v in enumerate(face) if v != face[p - 1]]
                if len(face) >= 3:
                    faces.append(tuple(face))
        if caps[0] and len(set(idx[0])) > 2:
            faces.append(tuple(reversed(idx[0])))
        if caps[1] and len(set(idx[-1])) > 2:
            faces.append(tuple(idx[-1]))
        self.mesh(mat, verts, faces, smooth)

    def cyl(self, mat, r_top, r_bot, h, x=0.0, y=0.0, z=0.0, n=8, caps=(True, True)):
        """Vertical cylinder whose bottom sits at y, like Kit.cyl."""
        self.loft(mat, [(y, r_bot, r_bot, x, z), (y + h, r_top, r_top, x, z)], n=n, caps=caps)

    def tube(self, mat, p0, p1, r0, r1=None, n=6, caps=(True, True)):
        """Cylinder between two arbitrary points."""
        r1 = r0 if r1 is None else r1
        axis = norm(sub3(p1, p0))
        ref = (0.0, 0.0, 1.0) if abs(axis[1]) > 0.9 else (0.0, 1.0, 0.0)
        u = norm(cross(ref, axis))
        v = cross(axis, u)
        verts = []
        for p, r in ((p0, r0), (p1, r1)):
            for i in range(n):
                a = math.pi / n + TAU * i / n
                verts.append(add3(p, add3(scale3(u, r * math.cos(a)), scale3(v, r * math.sin(a)))))
        faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        if caps[0]:
            faces.append(tuple(reversed(range(n))))
        if caps[1]:
            faces.append(tuple(range(n, 2 * n)))
        self.mesh(mat, verts, faces)

    def path(self, mat, points, r, n=4):
        for a, b in zip(points, points[1:]):
            self.tube(mat, a, b, r, r, n=n)

    def ring(self, mat, c, radius, r, n=12, axis="z", a0=0.0, a1=TAU, sides=4):
        """A hoop (wheel, frame, handle) in the plane normal to `axis`."""
        pts = []
        steps = max(3, round(n * (a1 - a0) / TAU))
        for i in range(steps + 1):
            a = a0 + (a1 - a0) * i / steps
            u, v = radius * math.cos(a), radius * math.sin(a)
            d = {"z": (u, v, 0), "y": (u, 0, -v), "x": (0, v, u)}[axis]
            pts.append(add3(c, d))
        self.path(mat, pts, r, n=sides)

    def ball(self, mat, c, r, n=8, m=4, smooth=False):
        rx, ry, rz = (r, r, r) if isinstance(r, (int, float)) else r
        rings = []
        for k in range(m + 1):
            a = -math.pi / 2 + math.pi * k / m
            f = 0.0 if k in (0, m) else math.cos(a)
            rings.append((c[1] + ry * math.sin(a), rx * f, rz * f, c[0], c[2]))
        self.loft(mat, rings, n=n, smooth=smooth)

    def prism(self, mat, pts, z0, z1, omit_back=True):
        """Extrude a counter-clockwise XY polygon from z0 (back) to z1 (front)."""
        n = len(pts)
        verts = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]
        faces = [tuple(range(n, 2 * n))]
        if not omit_back:
            faces.append(tuple(reversed(range(n))))
        faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        self.mesh(mat, verts, faces)

    def prism_y(self, mat, pts, y0, y1, bottom=False):
        """Extrude an (x, z) polygon, listed counter-clockwise seen from above."""
        n = len(pts)
        verts = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
        faces = [tuple(range(n, 2 * n))]
        if bottom:
            faces.append(tuple(reversed(range(n))))
        faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        self.mesh(mat, verts, faces)

    def arc(self, mat, rings, a0, a1, n=8, th=0.025, inner=None, sq=1.0, paint=None, bump=None, lip=True):
        """
        Open shell spanning angles a0..a1 (0 = front, +pi/2 = +x), given
        thickness so it reads from both sides. rings: (y, rx, rz[, x[, z[, a0, a1]]]).
        paint(angle, k) inks the outside of row k there; bump(angle, k) pushes ring k out.
        lip=False leaves the top edge open, where it runs on into something else.
        """
        inner = inner or mat
        if rings[0][0] > rings[-1][0]:
            rings = rings[::-1]
        outer_v, inner_v = [], []
        at = lambda ring, u: ring[5] + (ring[6] - ring[5]) * u if len(ring) > 6 else a0 + (a1 - a0) * u
        for k, ring in enumerate(rings):
            y, rx, rz = ring[0], ring[1], ring[2]
            ox = ring[3] if len(ring) > 3 else 0.0
            oz = ring[4] if len(ring) > 4 else 0.0
            for i in range(n + 1):
                a = at(ring, i / n)
                s, c = math.sin(a), math.cos(a)
                if sq != 1.0:
                    s = math.copysign(abs(s) ** sq, s)
                    c = math.copysign(abs(c) ** sq, c)
                out = bump(a, k) if bump else 0.0
                outer_v.append((ox + (rx + out) * s, y, oz + (rz + out) * c))
                inner_v.append((ox + (rx + out - th) * s, y, oz + (rz + out - th) * c))
        w = n + 1
        k_max = len(rings) - 1
        outer_f, inner_f, inks = [], [], []
        for k in range(k_max):
            for i in range(n):
                a, b, c, d = k * w + i, k * w + i + 1, (k + 1) * w + i + 1, (k + 1) * w + i
                outer_f.append((a, b, c, d))
                inks.append(paint(at(rings[k], (i + 0.5) / n), k) if paint else mat)
                inner_f.append((d, c, b, a))
        self.mesh(inks, outer_v, outer_f)
        self.mesh(inner, inner_v, inner_f)
        # rim strips: top, bottom and the two cut edges
        for k, flip in ((0, True), (k_max, False))[: 2 if lip else 1]:
            for i in range(n):
                q = [outer_v[k * w + i], outer_v[k * w + i + 1], inner_v[k * w + i + 1], inner_v[k * w + i]]
                self.mesh(mat, q[::-1] if flip else q, [(0, 1, 2, 3)])
        for i, flip in ((0, False), (n, True)):
            for k in range(k_max):
                q = [inner_v[k * w + i], outer_v[k * w + i], outer_v[(k + 1) * w + i], inner_v[(k + 1) * w + i]]
                self.mesh(mat, q[::-1] if flip else q, [(0, 1, 2, 3)])

    def stretch(self, sx=1.0, sy=1.0, sz=1.0):
        """Scale everything built so far about the origin."""
        self.parts = [(m, [(x * sx, y * sy, z * sz) for x, y, z in v], f, s) for m, v, f, s in self.parts]

    # -- output --------------------------------------------------------------
    def bounds(self):
        pts = [v for _, verts, _, _ in self.parts for v in verts]
        lo = tuple(min(p[i] for p in pts) for i in range(3))
        hi = tuple(max(p[i] for p in pts) for i in range(3))
        return lo, hi

    def triangles(self):
        return sum(len(f) - 2 for _, _, faces, _ in self.parts for f in faces)


_materials = {}
_mesh_count = 0


def reset():
    global _mesh_count
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _materials.clear()
    _mesh_count = 0


def material(name):
    if name in _materials:
        return _materials[name]
    key = name[3:] if name.startswith("ds:") else name
    if key.startswith("glow:"):
        key = key.split(":")[1]
    if key not in PALETTE:
        raise ValueError(f"unknown palette key in material {name!r}")
    mat = bpy.data.materials.new(name)
    hexa = PALETTE[key]
    rgb = [(int(hexa[i : i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
    mat.diffuse_color = (*rgb, 1.0)
    mat.use_backface_culling = not name.startswith("ds:")
    _materials[name] = mat
    return mat


def empty(name, parent=None, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    x, y, z = location
    obj.location = (x, -z, y)
    return obj


def shrink(path, quantize):
    """
    Rewrite an exported GLB: bare named materials, and optionally normals as
    normalised bytes and positions as normalised shorts, scaled back up by their
    node (KHR_mesh_quantization). Props stay in floats because Kit merges them
    with three's own float geometry.
    """
    data = open(path, "rb").read()
    n = struct.unpack("<I", data[12:16])[0]
    doc = json.loads(data[20 : 20 + n])
    blob = data[20 + n + 8 :]
    doc["materials"] = [
        {"name": m["name"], **({"doubleSided": True} if m.get("doubleSided") else {})} for m in doc["materials"]
    ]
    for mesh in doc["meshes"]:
        mesh.pop("name", None)
    normals, positions = set(), {}
    if quantize:
        for node in doc["nodes"]:
            if "mesh" not in node:
                continue
            prims = [p["attributes"] for p in doc["meshes"][node["mesh"]]["primitives"]]
            reach = max(abs(v) for a in prims for end in ("min", "max") for v in doc["accessors"][a["POSITION"]][end])
            assert not {"scale", "rotation", "matrix"} & node.keys(), "mesh nodes are plain"
            node["scale"] = [reach] * 3
            normals |= {a["NORMAL"] for a in prims}
            positions |= {a["POSITION"]: reach for a in prims}
    out = bytearray()
    views = []
    for i, acc in enumerate(doc["accessors"]):
        view = doc["bufferViews"][acc["bufferView"]]
        start = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
        comp = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[acc["componentType"]]
        size = comp * {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        assert view.get("byteStride", size) == size, "unexpected interleaved export"
        raw = blob[start : start + size * acc["count"]]
        new = {"buffer": 0, "target": view.get("target", 34962)}
        if i in normals:
            floats = struct.unpack(f"<{acc['count'] * 3}f", raw)
            packed = bytearray()
            for k in range(acc["count"]):
                packed += struct.pack("<bbbx", *(max(-127, min(127, round(c * 127))) for c in floats[k * 3 : k * 3 + 3]))
            raw = bytes(packed)
            acc["componentType"] = 5120
            acc["normalized"] = True
            new["byteStride"] = 4
        elif i in positions:
            floats = struct.unpack(f"<{acc['count'] * 3}f", raw)
            shorts = [max(-32767, min(32767, round(c / positions[i] * 32767))) for c in floats]
            raw = b"".join(struct.pack("<hhhxx", *shorts[k : k + 3]) for k in range(0, len(shorts), 3))
            acc["componentType"] = 5122
            acc["normalized"] = True
            acc["min"] = [min(shorts[e::3]) for e in range(3)]
            acc["max"] = [max(shorts[e::3]) for e in range(3)]
            new["byteStride"] = 8
        out += bytes(-len(out) % 4)
        new["byteOffset"] = len(out)
        new["byteLength"] = len(raw)
        out += raw
        acc["bufferView"] = len(views)
        acc.pop("byteOffset", None)
        views.append(new)
    out += bytes(-len(out) % 4)
    doc["bufferViews"] = views
    doc["buffers"] = [{"byteLength": len(out)}]
    if normals:
        for key in ("extensionsUsed", "extensionsRequired"):
            doc[key] = sorted({*doc.get(key, []), "KHR_mesh_quantization"})
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    total = 12 + 8 + len(text) + 8 + len(out)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        f.write(struct.pack("<II", len(out), 0x004E4942) + bytes(out))


def emit(name, builder, parent=None, origin=(0, 0, 0)):
    """Turn a builder into one mesh object; `origin` becomes its local zero."""
    global _mesh_count
    verts, faces, mat_index, smooth, slots = [], [], [], [], []
    for mat, pverts, pfaces, psmooth in builder.parts:
        inks = mat if isinstance(mat, list) else [mat] * len(pfaces)
        for ink in inks:
            if ink not in slots:
                slots.append(ink)
        base = len(verts)
        for v in pverts:
            x, y, z = sub3(v, origin)
            verts.append((x, -z, y))
        for f, ink in zip(pfaces, inks):
            faces.append(tuple(base + i for i in f))
            mat_index.append(slots.index(ink))
            smooth.append(psmooth)
    mesh = bpy.data.meshes.new(f"g{_mesh_count}")
    _mesh_count += 1
    mesh.from_pydata(verts, [], faces)
    for slot in slots:
        mesh.materials.append(material(slot))
    mesh.polygons.foreach_set("material_index", mat_index)
    mesh.polygons.foreach_set("use_smooth", smooth)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def export(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_texcoords=False,
        export_normals=True,
        export_materials="EXPORT",
        export_vertex_color="NONE",
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
    )
