"""
Writes src/assets/models/props-anime.glb: the props of props.py once more, for the
anime look (docs/ANIME.md), where they are drawn at full resolution.

  blender --background --factory-startup --python tools/blender/fine_props.py
  ... fine_props.py -- teapot car     (only builds and measures these, writes nothing)

`Fine` is a second Builder with the same calls. Round things get as many sides as
their radius needs, flat things a small bevel, and every vertex a normal: a flat face
keeps its own and the bevel blends between its neighbours, so a bevelled box costs no
more vertices than a razor-edged one. What the old numbers cannot carry is modelled
again below, in `REMADE`; the other props run their props.py function through `Fine`.

Coordinates are three.js ones, as in lib.py. Heights that other things stand on
(desk tops, shelves, seats) are those of props.py to the thousandth.
"""

import json
import math
import os
import random
import re
import struct
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import lib
import props
from lib import TAU, add3, cross, euler, norm, scale3, sub3

OUT = os.path.join(lib.ROOT, "src", "assets", "models", "props-anime.glb")
CREASE = 50.0  # the engine inks creases sharper than this
BEVEL = 0.014
PI = math.pi


# -- small geometry ----------------------------------------------------------


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def length(a):
    return math.sqrt(dot(a, a))


def lerp3(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def newell(pts):
    """Area-weighted normal of a polygon (twice its area long)."""
    n = [0.0, 0.0, 0.0]
    for p, q in zip(pts, pts[1:] + pts[:1]):
        n[0] += (p[1] - q[1]) * (p[2] + q[2])
        n[1] += (p[2] - q[2]) * (p[0] + q[0])
        n[2] += (p[0] - q[0]) * (p[1] + q[1])
    return tuple(n)


def sides(r, slack=0.003):
    """How many sides a circle needs before its corners stop showing."""
    n = PI / math.acos(max(-0.5, 1 - slack / max(r, 0.004)))
    return max(6 if r < 0.02 else 8, min(48, math.ceil(n / 4) * 4 if r > 0.04 else math.ceil(n / 2) * 2))


def thin_out(pts, eps, keep=()):
    """Douglas-Peucker over points of any dimension; indices in `keep` stay."""
    marks = {0, len(pts) - 1, *keep}

    def far(a, b):
        if b - a < 2:
            return
        pa, pb = pts[a], pts[b]
        ab = [q - p for p, q in zip(pa, pb)]
        ll = sum(c * c for c in ab) or 1e-12
        worst, at = eps, -1
        for i in range(a + 1, b):
            ap = [q - p for p, q in zip(pa, pts[i])]
            t = max(0.0, min(1.0, sum(x * y for x, y in zip(ap, ab)) / ll))
            d = math.sqrt(sum((x - y * t) ** 2 for x, y in zip(ap, ab)))
            if d > worst:
                worst, at = d, i
        if at >= 0:
            marks.add(at)
            far(a, at)
            far(at, b)

    fixed = sorted(marks)
    for a, b in zip(fixed, fixed[1:]):
        far(a, b)
    return [pts[i] for i in sorted(marks)]


def spline(pts, per=8, closed=False):
    """Centripetal Catmull-Rom through points of any dimension."""
    if len(pts) < 3 and not closed:
        return [tuple(p) for p in pts]
    pts = [tuple(p) for p in pts]
    if closed:
        src = [pts[-1], *pts, pts[0], pts[1]]
    else:
        src = [tuple(2 * a - b for a, b in zip(pts[0], pts[1])), *pts,
               tuple(2 * a - b for a, b in zip(pts[-1], pts[-2]))]
    out = []
    for p0, p1, p2, p3 in zip(src, src[1:], src[2:], src[3:]):
        d = [max(1e-5, math.dist(a, b)) ** 0.5 for a, b in ((p0, p1), (p1, p2), (p2, p3))]
        t0, t1, t2, t3 = 0.0, d[0], d[0] + d[1], d[0] + d[1] + d[2]
        for k in range(per):
            t = t1 + (t2 - t1) * k / per

            def mix(a, b, ta, tb):
                return [(x * (tb - t) + y * (t - ta)) / (tb - ta) for x, y in zip(a, b)]

            a1, a2, a3 = mix(p0, p1, t0, t1), mix(p1, p2, t1, t2), mix(p2, p3, t2, t3)
            b1, b2 = mix(a1, a2, t0, t2), mix(a2, a3, t1, t3)
            out.append(tuple(mix(b1, b2, t1, t2)))
    if not closed:
        out.append(pts[-1])
    return out


def fillet(pts, r, steps=4, closed=False):
    """Round the corners of a polyline: straight runs stay straight."""
    n = len(pts)
    out = []
    for i, p in enumerate(pts):
        if not closed and i in (0, n - 1):
            out.append(tuple(p))
            continue
        a, b = pts[i - 1], pts[(i + 1) % n]
        la, lb = math.dist(p, a), math.dist(p, b)
        k = min(r, la * 0.48, lb * 0.48)
        pa = [x + (y - x) * k / la for x, y in zip(p, a)]
        pb = [x + (y - x) * k / lb for x, y in zip(p, b)]
        for s in range(steps + 1):
            t = s / steps
            out.append(tuple((1 - t) ** 2 * x + 2 * t * (1 - t) * y + t * t * z for x, y, z in zip(pa, p, pb)))
    return out


def arc2(cx, cy, r, a0, a1, n):
    """Points on a circle in a plane, angle 0 along +x, ends included."""
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n),
            cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


# -- the finer builder -------------------------------------------------------


class Fine(lib.Builder):
    """
    parts: (material, verts, faces, shade), where shade is the angle in degrees up to
    which neighbouring faces share their normal, or a normal for each vertex.
    """

    bevel = BEVEL
    grain = 1.0  # how loosely curves are followed: under 1 for things held in the hand

    def mesh(self, mat, verts, faces, smooth=None):
        if isinstance(mat, str) and mat.startswith("two:"):
            # paper and cloth: seen from both sides, without a double-sided material of its own
            mat = mat[4:]
            back = [tuple(-c for c in n) for n in smooth] if isinstance(smooth, list) else smooth
            self.mesh(mat, verts, [f[::-1] for f in faces], back)
        r, t = self.stack[-1]
        if isinstance(smooth, list):
            shade = [lib._apply(r, n) for n in smooth]
        else:
            shade = CREASE if smooth in (None, False, True) else smooth
        self.parts.append((mat, [add3(lib._apply(r, v), t) for v in verts], faces, shade))

    # -- flat things ---------------------------------------------------------
    def hexa(self, mat, b, t, omit="", bevel=None):
        c = [tuple(p) for p in (*b, *t)]
        quads = {"D": (3, 2, 1, 0), "U": (4, 5, 6, 7), "F": (0, 1, 5, 4), "R": (1, 2, 6, 5), "B": (2, 3, 7, 6),
                 "L": (3, 0, 4, 7)}
        faces = [q for k, q in quads.items() if k not in omit]
        shortest = min(math.dist(c[q[i]], c[q[i - 1]]) for q in quads.values() for i in range(4))
        bev = min(self.bevel if bevel is None else bevel, shortest * 0.24)
        if bev < 0.003:
            verts, out = [], []
            for q in faces:
                out.append(tuple(range(len(verts), len(verts) + 4)))
                verts += [c[i] for i in q]
            self.mesh(mat, verts, out, 1.0)
            return
        beside = {}
        for f, q in enumerate(faces):
            for i in range(4):
                beside.setdefault(frozenset((q[i], q[(i + 1) % 4])), []).append(f)
        verts, normals, at, out = [], [], {}, []
        for f, q in enumerate(faces):
            n = norm(newell([c[i] for i in q]))
            for i in range(4):
                p, nxt, prv = c[q[i]], c[q[(i + 1) % 4]], c[q[i - 1]]
                en, ep = norm(sub3(nxt, p)), norm(sub3(prv, p))
                k = bev / max(0.3, length(cross(en, ep)))
                if len(beside[frozenset((q[i], q[(i + 1) % 4]))]) > 1:
                    p = add3(p, scale3(ep, k))
                if len(beside[frozenset((q[i], q[i - 1]))]) > 1:
                    p = add3(p, scale3(en, k))
                at[f, q[i]] = len(verts)
                verts.append(p)
                normals.append(n)
            out.append(tuple(at[f, i] for i in q))
        for f, q in enumerate(faces):
            for i in range(4):
                u, v = q[i], q[(i + 1) % 4]
                for g in beside[frozenset((u, v))]:
                    if g > f:
                        out.append((at[f, v], at[f, u], at[g, u], at[g, v]))
        middle = scale3(tuple(sum(p[i] for p in c) for i in range(3)), 1 / 8)
        for i in range(8):
            three = [at[f, i] for f, q in enumerate(faces) if i in q]
            if len(three) == 3:
                n = newell([verts[k] for k in three])
                out.append(tuple(three if dot(n, sub3(c[i], middle)) > 0 else three[::-1]))
        self.mesh(mat, verts, out, normals)

    def box(self, mat, c, s, rot=(0, 0, 0), omit="", bevel=None):
        w, h, d = s[0] / 2, s[1] / 2, s[2] / 2
        m = euler(*rot)
        ring = [(-w, d), (w, d), (w, -d), (-w, -d)]
        self.hexa(mat, [add3(lib._apply(m, (x, -h, z)), c) for x, z in ring],
                  [add3(lib._apply(m, (x, h, z)), c) for x, z in ring], omit, bevel)

    def cube(self, mat, w, h, d, x=0.0, y=0.0, z=0.0, rot=(0, 0, 0), omit="", bevel=None):
        self.box(mat, (x, y + h / 2, z), (w, h, d), rot, omit, bevel)

    def span(self, mat, x0, x1, y0, y1, z0, z1, omit="", bevel=None):
        """Box from its two ends along each axis."""
        self.box(mat, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), (0, 0, 0), omit,
                bevel)

    def quad(self, mat, a, b, c, d):
        """One flat face, for ink on paper."""
        self.mesh(mat, [a, b, c, d], [(0, 1, 2, 3)])

    def pillow(self, mat, c, s, r, puff=(0, 0, 0), seg=3, grid=5, rot=(0, 0, 0), omit=""):
        """
        A box with edges rounded to radius r, its faces swollen by puff (x, y, z) in
        the middle: cushions, rolled arms, soft leather.
        """
        h = (s[0] / 2, s[1] / 2, s[2] / 2)
        r = min(r, *h)
        m = euler(*rot)
        ticks = []
        for half in h:
            flat = half - r
            edge = [flat + r * math.tan(PI / 4 * k / seg) for k in range(1, seg + 1)]
            mid = [flat * (2 * k / grid - 1) for k in range(grid + 1)] if flat > 1e-4 else [0.0]
            ticks.append([-e for e in reversed(edge)] + mid + edge)
        for axis, sign, key in ((0, 1, "R"), (0, -1, "L"), (1, 1, "U"), (1, -1, "D"), (2, 1, "F"), (2, -1, "B")):
            if key in omit:
                continue
            u, v = ((1, 2), (2, 0), (0, 1))[axis]
            tu, tv = ticks[u], ticks[v]
            verts, normals, faces = [], [], []
            for b in tv:
                for a in tu:
                    p = [0.0, 0.0, 0.0]
                    p[axis], p[u], p[v] = sign * h[axis], a, b
                    core = [max(-(h[i] - r), min(h[i] - r, p[i])) for i in range(3)]
                    n = norm(sub3(p, core))
                    q = add3(core, scale3(n, r))
                    bulge = [puff[i] * max(0.0, 1 - (p[(i + 1) % 3] / h[(i + 1) % 3]) ** 2)
                             * max(0.0, 1 - (p[(i + 2) % 3] / h[(i + 2) % 3]) ** 2) * (p[i] / h[i]) for i in range(3)]
                    slope = [0.0, 0.0, 0.0]
                    for i in range(3):
                        for o, other in (((i + 1) % 3, (i + 2) % 3), ((i + 2) % 3, (i + 1) % 3)):
                            slope[o] += (puff[i] * 2 * p[o] / h[o] ** 2 * max(0.0, 1 - (p[other] / h[other]) ** 2)
                                         * abs(n[i]))
                    verts.append(add3(lib._apply(m, add3(q, bulge)), c))
                    normals.append(lib._apply(m, norm(add3(n, slope))))
            w = len(tu)
            for j in range(len(tv) - 1):
                for i in range(w - 1):
                    f = (j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i)
                    faces.append(f if sign > 0 else f[::-1])
            self.mesh(mat, verts, faces, normals)

    def extrude(self, mat, pts, z0, z1, bevel=None, back=True, seg=1):
        """
        An XY outline, counter-clockwise, pulled from z0 (back) to z1 (front), with a
        bevel round both faces, in `seg` steps when it should read as round.
        """
        pts = [tuple(p) for p in pts]
        n = len(pts)
        bev = self.bevel if bevel is None else bevel
        bev = min(bev, (z1 - z0) * 0.3)
        inward = []
        for i, p in enumerate(pts):
            a, b = pts[i - 1], pts[(i + 1) % n]
            da, db = (p[0] - a[0], p[1] - a[1]), (b[0] - p[0], b[1] - p[1])
            la, lb = math.hypot(*da) or 1e-9, math.hypot(*db) or 1e-9
            na, nb = (-da[1] / la, da[0] / la), (-db[1] / lb, db[0] / lb)
            k = 1 / max(0.35, 1 + na[0] * nb[0] + na[1] * nb[1])
            inward.append(((na[0] + nb[0]) * k, (na[1] + nb[1]) * k))
        if bev < 0.003:
            steps = [(0.0, 0.0)]
        else:
            steps = [(bev * (1 - math.sin(PI / 2 * k / seg)), bev * (1 - math.cos(PI / 2 * k / seg)))
                     for k in range(seg + 1)]
        level = lambda d, z: [(p[0] + q[0] * d, p[1] + q[1] * d, z) for p, q in zip(pts, inward)]
        rows = [level(d, z0 + h) for d, h in (steps if back else steps[-1:])]
        rows += [level(d, z1 - h) for d, h in reversed(steps)]
        verts = [p for row in rows for p in row]
        faces = []
        for k in range(len(rows) - 1):
            faces += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
        faces.append(tuple(range((len(rows) - 1) * n, len(rows) * n)))
        if back:
            faces.append(tuple(reversed(range(n))))
        self.mesh(mat, verts, faces)

    def prism(self, mat, pts, z0, z1, omit_back=True, bevel=None):
        self.extrude(mat, pts, z0, z1, bevel, back=not omit_back)

    def prism_y(self, mat, pts, y0, y1, bottom=False, bevel=None):
        """An (x, z) outline, counter-clockwise seen from above, pulled up from y0 to y1."""
        self.push(0, 0, 0, rx=-PI / 2)
        self.extrude(mat, [(x, -z) for x, z in pts], y0, y1, bevel, back=bottom)
        self.pop()

    # -- round things --------------------------------------------------------
    def loft(self, mat, rings, n=8, phase=None, caps=(True, True), smooth=False, sq=1.0, bevel=None, curve=False):
        rows = [tuple(float(v) for v in (*r, 0.0, 0.0)[:5]) for r in rings]
        if rows[0][0] > rows[-1][0]:
            rows = rows[::-1]
            caps = (caps[1], caps[0])
        bev = self.bevel if bevel is None else bevel
        widest = max(max(r[1], r[2]) for r in rows)
        if curve:
            rows = thin_out(spline(rows), 0.0012)
        rows = self._soften(rows, bev, caps)
        if n == 4 and sq == 1.0:
            # a square post: its four edges are bevelled too
            k = min(0.3, bev / widest)
            s = math.sqrt(0.5)
            section = []
            for i in range(4):
                a = PI / 4 + TAU * i / 4
                x, z = math.copysign(s, math.sin(a)), math.copysign(s, math.cos(a))
                flip = x * z > 0
                near = [(x - math.copysign(k, x), z), (x, z - math.copysign(k, z))]
                section += near if flip else near[::-1]
        else:
            n = sides(widest)
            section = [(math.sin(TAU * i / n), math.cos(TAU * i / n)) for i in range(n)]
        self._skin(mat, [[(x + rx * s, y, z + rz * c) for s, c in section] if rx or rz else [(x, y, z)]
                         for y, rx, rz, x, z in rows], caps)

    def shell(self, mat, rings, corner=0.05, k=4, caps=(True, True), bevel=None, curve=False):
        """
        A tapering box with rounded upright edges: telephones, machines, pots.
        rings: (y, half width, half depth[, x[, z[, corner]]]) from the bottom up.
        """
        rows = [tuple(float(v) for v in (*r, *(0.0, 0.0, corner)[len(r) - 3 :])) for r in rings]
        if curve:
            rows = thin_out(spline(rows), 0.0012)
        bev = self.bevel if bevel is None else bevel
        extra = {r[0]: r[5] for r in rows}
        keys = sorted(extra)
        cut = self._soften([r[:5] for r in rows], bev, caps)
        skin = []
        for y, hx, hz, ox, oz in cut:
            c = min(extra[min(keys, key=lambda q: abs(q - y))], hx, hz)
            row = []
            for q, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
                for i in range(k + 1):
                    a = PI / 2 * (q + i / k)
                    row.append((ox + sx * (hx - c) + c * math.sin(a), y, oz + sz * (hz - c) + c * math.cos(a)))
            skin.append(row)
        self._skin(mat, skin, caps)

    def _soften(self, rows, bev, caps):
        """Cut the hard corners of a profile of (y, rx, rz, x, z) rings."""
        if bev <= 0:
            return rows
        out = []
        last = len(rows) - 1
        for k, row in enumerate(rows):
            if row[1] == 0 and row[2] == 0:
                out.append(row)
                continue
            a = rows[k - 1] if k else ((row[0], 0, 0, row[3], row[4]) if caps[0] else None)
            b = rows[k + 1] if k < last else ((row[0], 0, 0, row[3], row[4]) if caps[1] else None)
            if a is None or b is None:
                out.append(row)
                continue
            da, db = (row[1] - a[1], row[0] - a[0]), (b[1] - row[1], b[0] - row[0])
            la, lb = math.hypot(*da), math.hypot(*db)
            if la < 1e-6 or lb < 1e-6:
                out.append(row)
                continue
            turn = math.acos(max(-1, min(1, (da[0] * db[0] + da[1] * db[1]) / la / lb)))
            if turn < math.radians(38):
                out.append(row)
                continue
            r = min(bev, la * 0.3, lb * 0.3)
            for other, l in ((a, la), (b, lb)):
                t = r / l
                new = [p + (q - p) * t for p, q in zip(row, other)]
                if other[1] == 0 and other[2] == 0 and other[0] == row[0]:
                    # toward the middle of a cap: the same step on both radii
                    new[2] = row[2] - r
                out.append(tuple(new))
        return out

    def _skin(self, mat, rows, caps=(False, False), closed=False, shade=CREASE):
        """Faces between rings of points. A ring of one point is a tip."""
        verts, idx = [], []
        n = max(len(r) for r in rows)
        for row in rows:
            base = len(verts)
            verts += row
            idx.append([base] * n if len(row) == 1 else list(range(base, base + n)))
        faces = []
        for lo, hi in zip(idx, idx[1:] + (idx[:1] if closed else [])):
            for i in range(n):
                j = (i + 1) % n
                f = [lo[i], lo[j], hi[j], hi[i]]
                f = [v for p, v in enumerate(f) if v != f[p - 1]]
                if len(f) >= 3:
                    faces.append(tuple(f))
        if not closed:
            if caps[0] and len(rows[0]) > 1:
                faces.append(tuple(reversed(idx[0])))
            if caps[1] and len(rows[-1]) > 1:
                faces.append(tuple(idx[-1]))
        self.mesh(mat, verts, faces, shade)

    def turn(self, mat, profile, x=0.0, z=0.0, n=None, caps=(True, True), bevel=None, sz=1.0, eps=None):
        """
        A piece off the lathe. profile: (radius, height) from the bottom up, smooth
        through every point but the ones marked with a third value, which are corners.
        """
        if eps is None:
            eps = max(0.0016, min(0.003, 0.014 * max(p[0] for p in profile))) * self.grain
        runs, run = [], []
        for p in profile:
            run.append((p[0], p[1]))
            if len(p) > 2 and len(run) > 1:
                runs.append(run)
                run = [(p[0], p[1])]
        if len(run) > 1:
            runs.append(run)
        pts = []
        for run in runs:
            pts += thin_out(spline(run), eps)[1 if pts else 0 :]
        rows = [(y, max(0.0, r), max(0.0, r) * sz, x, z) for r, y in pts]
        bev = self.bevel if bevel is None else bevel
        rows = self._soften(rows, bev, caps)
        n = n or sides(max(r[1] for r in rows))
        section = [(math.sin(TAU * i / n), math.cos(TAU * i / n)) for i in range(n)]
        self._skin(mat, [[(ox + rx * s, y, oz + rz * c) for s, c in section] if rx > 1e-6 else [(ox, y, oz)]
                         for y, rx, rz, ox, oz in rows], caps)

    def lathe(self, mat, p0, p1, profile, n=None, caps=(True, True), bevel=None, eps=None):
        """`turn` along the line from p0 to p1; heights in the profile are measured along it."""
        axis = norm(sub3(p1, p0))
        ref = (0.0, 0.0, 1.0) if abs(axis[1]) > 0.9 else (0.0, 1.0, 0.0)
        u = norm(cross(axis, ref))
        v = cross(u, axis)
        r, t = self.stack[-1]
        m = tuple((u[i], axis[i], v[i]) for i in range(3))
        self.stack.append((lib._mul(r, m), add3(lib._apply(r, p0), t)))
        self.turn(mat, profile, n=n, caps=caps, bevel=bevel, eps=eps)
        self.stack.pop()

    def cyl(self, mat, r_top, r_bot, h, x=0.0, y=0.0, z=0.0, n=8, caps=(True, True), bevel=None):
        self.loft(mat, [(y, r_bot, r_bot, x, z), (y + h, r_top, r_top, x, z)], n=n, caps=caps, bevel=bevel)

    def tube(self, mat, p0, p1, r0, r1=None, n=6, caps=(True, True), bevel=None):
        r1 = r0 if r1 is None else r1
        if n == 4 and r0 > 0.035:
            self.bar(mat, p0, p1, r0 * 1.42, r0 * 1.42, r1 * 1.42, r1 * 1.42, bevel)
            return
        long = math.dist(p0, p1)
        self.lathe(mat, p0, p1, [(r0, 0, 1), (r1, long, 1)], caps=caps, bevel=bevel,
                   n=sides(max(r0, r1)))

    def bar(self, mat, p0, p1, w0, d0, w1=None, d1=None, bevel=None, omit=""):
        """A squared timber between two points: w across, d in depth."""
        w1, d1 = w0 if w1 is None else w1, d0 if d1 is None else d1
        axis = norm(sub3(p1, p0))
        ref = (0.0, 0.0, 1.0) if abs(axis[2]) < 0.9 else (0.0, 1.0, 0.0)
        u = norm(cross(axis, ref))
        v = cross(u, axis)

        def ring(p, w, d):
            return [add3(p, add3(scale3(u, sx * w / 2), scale3(v, sz * d / 2)))
                    for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))]

        self.hexa(mat, ring(p0, w0, d0), ring(p1, w1, d1), omit, bevel)

    def sweep(self, mat, pts, r, n=None, closed=False, caps=(True, True), flat=1.0, up=None, ends=0.0):
        """
        A round section led along points as they are. r: a radius or one for each
        point; flat: thickness across `up` as a share of the width; ends: how round
        the two ends are, as a share of the radius.
        """
        pts = [tuple(p) for p in pts]
        radii = list(r) if isinstance(r, (list, tuple)) else [r] * len(pts)
        n = n or sides(max(radii))
        count = len(pts)
        rows = []
        u = None
        for i, p in enumerate(pts):
            a = pts[i - 1] if i or closed else p
            b = pts[(i + 1) % count] if i < count - 1 or closed else p
            t = norm(add3(norm(sub3(p, a)) if a != p else (0, 0, 0), norm(sub3(b, p)) if b != p else (0, 0, 0)))
            if up is not None:
                u = norm(cross(up, t))
            elif u is None:
                u = norm(cross((0.0, 0.0, 1.0) if abs(t[2]) < 0.9 else (0.0, 1.0, 0.0), t))
            else:
                u = norm(sub3(u, scale3(t, dot(u, t))))
            v = cross(t, u)
            half = 1.0
            if i and i < count - 1 or closed:
                # keep the width through a bend
                c = dot(norm(sub3(p, a)), norm(sub3(b, p)))
                half = 1 / max(0.6, math.sqrt((1 + c) / 2))
            k = radii[i]
            rows.append([add3(p, add3(scale3(u, k * half * math.cos(TAU * j / n)),
                                      scale3(v, k * flat * math.sin(TAU * j / n)))) for j in range(n)])
            if ends and not closed and i in (0, count - 1):
                out = scale3(t, -1 if i == 0 else 1)
                mid = [add3(lerp3(p, q, 0.72), scale3(out, k * ends * 0.7)) for q in rows[-1]]
                tip = [add3(p, scale3(out, k * ends))]
                rows = [tip, mid, rows[-1]] if i == 0 else [*rows, mid, tip]
        self._skin(mat, rows, caps, closed)

    def curve(self, mat, pts, r, closed=False, per=8, eps=None, **kw):
        """A sweep along the smooth curve through a few points."""
        eps = eps or 0.0025 * self.grain
        if isinstance(r, (list, tuple)):
            long = spline([(*p, k) for p, k in zip(pts, r)], per, closed)
            long = thin_out(long, eps)
            self.sweep(mat, [p[:3] for p in long], [p[3] for p in long], closed=closed, **kw)
        else:
            self.sweep(mat, thin_out(spline(pts, per, closed), eps), r, closed=closed, **kw)

    def path(self, mat, points, r, n=4):
        if math.dist(points[0], points[-1]) < 1e-6:
            self.sweep(mat, fillet(points[:-1], r * 2.5, closed=True), r, closed=True)
        elif len(points) == 2:
            self.tube(mat, *points, r, n=6)
        else:
            self.curve(mat, points, r)

    def ring(self, mat, c, radius, r, n=12, axis="z", a0=0.0, a1=TAU, sides=4):
        whole = abs(a1 - a0 - TAU) < 1e-6
        steps = max(4, round(globals()["sides"](radius) * (a1 - a0) / TAU))
        pts = []
        for i in range(steps + (0 if whole else 1)):
            a = a0 + (a1 - a0) * i / steps
            u, v = radius * math.cos(a), radius * math.sin(a)
            pts.append(add3(c, {"z": (u, v, 0), "y": (u, 0, -v), "x": (0, v, u)}[axis]))
        self.sweep(mat, pts, r, closed=whole)

    def ball(self, mat, c, r, n=8, m=4, smooth=False, fine=None):
        rx, ry, rz = (r, r, r) if isinstance(r, (int, float)) else r
        n = fine or sides(max(rx, ry, rz))
        m = max(6, n // 2)
        rows = []
        for k in range(m + 1):
            a = -PI / 2 + PI * k / m
            if k in (0, m):
                rows.append([(c[0], c[1] + math.copysign(ry, a), c[2])])
                continue
            f = math.cos(a)
            rows.append([(c[0] + rx * f * math.sin(TAU * i / n), c[1] + ry * math.sin(a),
                          c[2] + rz * f * math.cos(TAU * i / n)) for i in range(n)])
        self._skin(mat, rows, shade=180.0)

    def dome(self, mat, c, r, n=12):
        """The upper half of a ball, for what sits on a surface."""
        rx, ry, rz = r
        rows = [[(c[0] + rx * math.cos(a) * math.sin(TAU * i / n), c[1] + ry * math.sin(a),
                c[2] + rz * math.cos(a) * math.cos(TAU * i / n)) for i in range(n)]
                for a in (0.0, 0.45, 0.95)]
        self._skin(mat, [*rows, [(c[0], c[1] + ry, c[2])]], shade=89.0)

    def capsule(self, mat, p0, p1, r, n=None):
        """A rod with round ends at p0 and p1."""
        long = math.dist(p0, p1)
        cap = [(r * math.cos(a), r * math.sin(a)) for a in (PI / 2 * k / 4 for k in range(5))]
        profile = [*((q, -h) for q, h in reversed(cap)), *((q, long + h) for q, h in cap)]
        profile[0], profile[-1] = (0, -r), (0, long + r)
        self.lathe(mat, p0, p1, [(q, h, 1) for q, h in profile], n=n, bevel=0)

    def octa(self, mat, c, r):
        """A bead too small to be round."""
        x, y, z = c
        v = [(x, y - r, z), (x + r, y, z), (x, y, z + r), (x - r, y, z), (x, y, z - r), (x, y + r, z)]
        self.mesh(mat, v, [f for i in range(4) for f in ((0, 1 + (i + 1) % 4, 1 + i), (5, 1 + i, 1 + (i + 1) % 4))],
                180.0)

    def turn_between(self, mat, p0, p1, r, belly):
        """A turned stretcher: slim at the ends, fuller in the middle."""
        long = math.dist(p0, p1)
        self.lathe(mat, p0, p1, [(r, 0), (r, long * 0.1), (belly, long * 0.5), (r, long * 0.9), (r, long)], n=8,
                caps=(False, False))

    def plank(self, mat, pts, w, t, up=(0, 1, 0), bevel=None, caps=(True, True)):
        """
        A flat section led along points: w wide along `up`, t thick across it, each one
        number or one for each point.
        """
        pts = [tuple(p) for p in pts]
        count = len(pts)
        ws = list(w) if isinstance(w, (list, tuple)) else [w] * count
        ts = list(t) if isinstance(t, (list, tuple)) else [t] * count
        bev = self.bevel if bevel is None else bevel
        rows = []
        for i, p in enumerate(pts):
            a, c = pts[max(0, i - 1)], pts[min(count - 1, i + 1)]
            d = norm(sub3(c, a))
            u = norm(cross(up, d))
            v = cross(d, u)
            hx, hy = ts[i] / 2, ws[i] / 2
            k = min(bev, hx * 0.7, hy * 0.7)
            section = ((hx, k - hy), (hx, hy - k), (hx - k, hy), (k - hx, hy), (-hx, hy - k), (-hx, k - hy),
                    (k - hx, -hy), (hx - k, -hy))
            rows.append([add3(p, add3(scale3(u, x), scale3(v, y))) for x, y in section])
        self._skin(mat, rows, caps)

    def turn_face(self, mat, x, y, z, r, n=20):
        """A flat disc facing +Z."""
        self.mesh(mat, [(x + r * math.cos(TAU * i / n), y + r * math.sin(TAU * i / n), z) for i in range(n)],
                [tuple(range(n))])

    def sheet(self, mat, grid, shade=CREASE):
        """A surface through a grid of points, rows of equal length, seen from the right-hand side."""
        w = len(grid[0])
        faces = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i)
                 for j in range(len(grid) - 1) for i in range(w - 1)]
        self.mesh(mat, [p for row in grid for p in row], faces, shade)

    def ink_above(self, mat, y):
        """Give the faces of the last part whose middle is above y another ink."""
        was, verts, faces, shade = self.parts[-1]
        mid = lambda f: sum(verts[i][1] for i in f) / len(f)
        self.parts[-1] = ([mat if mid(f) > y else was for f in faces], verts, faces, shade)

    def stretch(self, sx=1.0, sy=1.0, sz=1.0):
        k = (sx, sy, sz)
        self.parts = [(m, [tuple(c * s for c, s in zip(p, k)) for p in v], f,
                       [norm(tuple(c / s for c, s in zip(n, k))) for n in sh] if isinstance(sh, list) else sh)
                      for m, v, f, sh in self.parts]


def corner_normals(part):
    """One normal for each corner of each face of a part, in order."""
    _, verts, faces, shade = part
    if isinstance(shade, list):
        return [norm(shade[i]) for f in faces for i in f]
    flat = [newell([verts[i] for i in f]) for f in faces]
    unit = [norm(n) for n in flat]
    touching = {}
    for k, f in enumerate(faces):
        for p, i in enumerate(f):
            a, b = sub3(verts[f[p - 1]], verts[i]), sub3(verts[f[(p + 1) % len(f)]], verts[i])
            la, lb = length(a), length(b)
            if la < 1e-9 or lb < 1e-9 or length(flat[k]) < 1e-12:
                continue
            angle = math.acos(max(-1, min(1, dot(a, b) / la / lb)))
            touching.setdefault(i, []).append((k, angle * length(flat[k])))
    limit = math.cos(math.radians(min(shade, 179.9)))
    out = []
    for k, f in enumerate(faces):
        for i in f:
            total = (0.0, 0.0, 0.0)
            for g, w in touching.get(i, ()):
                if dot(unit[g], unit[k]) >= limit - 1e-6:
                    total = add3(total, scale3(unit[g], w))
            out.append(norm(total) if length(total) > 1e-12 else unit[k])
    return out


def emit(name, b):
    plain = lib.Builder()
    plain.parts = [(m, v, f, True) for m, v, f, _ in b.parts]
    obj = lib.emit(name, plain)
    normals = [(x, -z, y) for part in b.parts for x, y, z in corner_normals(part)]
    obj.data.normals_split_custom_set(normals)
    return obj


REMADE = {}


def remade(fn):
    REMADE[fn.__name__] = fn
    return fn


# -- shared pieces -----------------------------------------------------------


def volume(b, ink, x, y, z, w, h, d, trim=None):
    """One bound book, spine toward +Z at z: a rounded back, and the page block seen from above."""
    half = w / 2
    bulge = min(0.016, w * 0.16)
    spine = [(-half, -bulge), (-half * 0.52, -bulge * 0.2), (half * 0.52, -bulge * 0.2), (half, -bulge)]
    ring = [(x + px, z + pz) for px, pz in spine] + [(x + half, z - d), (x - half, z - d)]
    n = len(ring)
    verts = [(px, y, pz) for px, pz in ring] + [(px, y + h, pz) for px, pz in ring]
    faces = [(i, i + 1, n + i + 1, n + i) for i in (0, 1, 2, 3)] + [(5, 0, n, n + 5), tuple(range(n, 2 * n))]
    b.mesh(ink, verts, faces)
    top, edge = y + h + 0.004, min(0.016, w * 0.18)
    b.quad("grey5", (x - half + edge, top, z - 0.05), (x + half - edge, top, z - 0.05), (x + half - edge, top, z - d),
           (x - half + edge, top, z - d))

    def band(mat, y0, y1, out=0.004):
        pts = [(x + px, z + pz + out) for px, pz in spine]
        b.mesh(mat, [(px, y0, pz) for px, pz in pts] + [(px, y1, pz) for px, pz in pts],
               [(i, i + 1, 5 + i, 4 + i) for i in range(3)])

    if trim:
        ink2, at, style = trim
        band(ink2, y + h * at - 0.028, y + h * at + 0.028)
        if style:
            for f in (0.1, 0.9) if style > 1 else (0.14,):
                band(ink2, y + h * f - 0.011, y + h * f + 0.011)


def books(b, x0, x1, y, z_front, h_max, d, seed, gaps=True):
    """The same run of spines as props.books: same seed, same books."""
    rnd = random.Random(seed)
    own = random.Random(seed + 1)
    x = x0
    while x < x1 - 0.07:
        w = min(rnd.choice((0.08, 0.09, 0.11, 0.13)), x1 - x)
        if gaps and rnd.random() < 0.05:
            x += w * 1.6
            continue
        h = h_max * rnd.uniform(0.66, 1.0)
        ink = rnd.choice(props.INKS)
        z = z_front - rnd.choice((0.0, 0.0, 0.035, 0.06))
        if gaps and rnd.random() < 0.06 and x + h * 0.45 < x1:
            b.push(x + h * 0.17, y + h * 0.47, 0, rz=-0.3)
            volume(b, ink, 0, -h * 0.48, z, w, h * 0.96, d)
            b.pop()
            x += h * 0.34 + w
            continue
        trim = None
        if rnd.random() < 0.5 and h > 0.3:
            trim = (rnd.choice(("brass2", "brass3", "grey5", "wood7")), rnd.uniform(0.6, 0.78), own.choice((0, 1, 2)))
        volume(b, ink, x + w / 2, y, z, w - 0.006, h, d, trim)
        x += w


def moulding(b, mat, x0, x1, y, z, h, out, omit="LRB"):
    """A bead along X standing out of a face at z."""
    b.span(mat, x0, x1, y, y + h, z - 0.01, z + out, omit=omit, bevel=min(h, out) * 0.45)


def raised_panel(b, frame, fill, x, y, z, w, h, rail=0.1):
    """Stiles and rails round a fielded panel; stands out of the face as far as in props.py."""
    back, face = z - 0.02, z + 0.036
    for s in (-1, 1):
        b.span(frame, x + s * w / 2 - (rail if s > 0 else 0), x + s * w / 2 + (rail if s < 0 else 0), y, y + h, back,
                face,
               omit="B", bevel=0.012)
        y0 = y if s < 0 else y + h - rail
        b.span(frame, x - w / 2 + rail, x + w / 2 - rail, y0, y0 + rail, back, face - 0.003, omit="BLR", bevel=0.012)
    iw, ih = w / 2 - rail, h / 2 - rail
    slope = min(0.07, iw * 0.45, ih * 0.45)
    cx, cy = x, y + h / 2
    low, high = z - 0.008, z + 0.03

    def rect(a, c, q):
        return [(cx - a, cy - c, q), (cx + a, cy - c, q), (cx + a, cy + c, q), (cx - a, cy + c, q)]

    verts = rect(iw, ih, low) + rect(iw - slope, ih - slope, high - 0.012) + rect(iw - slope, ih - slope, high)
    faces = [(k * 4 + i, k * 4 + (i + 1) % 4, k * 4 + 4 + (i + 1) % 4, k * 4 + 4 + i) for k in (0, 1) for i in range(4)]
    b.mesh(fill, verts, [*faces, (8, 9, 10, 11)], 30.0)


def knob(b, mat, x, y, z, r=0.035, out=0.06):
    """A turned pull standing out toward +Z."""
    b.lathe(mat, (x, y, z), (x, y, z + out), [(r * 0.8, 0), (r * 0.42, out * 0.25), (r * 0.5, out * 0.45),
                                              (r, out * 0.75), (r * 0.6, out), (0, out * 1.02)], n=12, eps=0.002)


def bail(b, mat, x, y, z, w, drop=0.05, r=0.013):
    """A swinging drawer handle between two round plates."""
    for s in (-1, 1):
        b.lathe(mat, (x + s * w / 2, y, z), (x + s * w / 2, y, z + 0.03), [(0.036, 0, 1), (0.028, 0.014, 1),
                (0.014, 0.03, 1)],
                n=10, caps=(False, True), bevel=0)
    b.curve(mat, [(x - w / 2, y, z + 0.024), (x - w * 0.46, y - drop * 0.8, z + 0.038), (x, y - drop, z + 0.044),
                  (x + w * 0.46, y - drop * 0.8, z + 0.038), (x + w / 2, y, z + 0.024)], r, n=6)


def drawer(b, face, pull, x, y, z, w, h):
    """A drawer front with a cocked bead and a brass bail."""
    b.cube(face, w, h, 0.05, x, y, z, omit="B", bevel=0.01)
    lip = 0.035
    b.hexa(face, [(x - w / 2 + lip, y + lip, z + 0.04), (x + w / 2 - lip, y + lip, z + 0.04),
                  (x + w / 2 - lip, y + lip, z + 0.02), (x - w / 2 + lip, y + lip, z + 0.02)],
           [(x - w / 2 + lip, y + h - lip, z + 0.04), (x + w / 2 - lip, y + h - lip, z + 0.04),
            (x + w / 2 - lip, y + h - lip, z + 0.02), (x - w / 2 + lip, y + h - lip, z + 0.02)], omit="B", bevel=0.012)
    bail(b, pull, x, y + h / 2 + 0.02, z + 0.038, min(0.3, w * 0.4))


def key(b, mat, at, up, r, h, n=10):
    """A round key cap: a short drum with a softened rim, `up` its direction."""
    b.lathe(mat, at, add3(at, scale3(up, h)), [(r * 0.94, 0, 1), (r, h * 0.45, 1), (r * 0.8, h, 1)], n=n,
            caps=(False, True), bevel=0)


def legs4(b, mat, w, d, h, t, taper=False):
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (w / 2 - t / 2), sz * (d / 2 - t / 2)
            k = 0.65 if taper else 1
            b.taper(mat, 0, h, t * k, t * k, t, t, x0=x, z0=z, omit="D")


def worktop(b, mat, w, d, y0, y1, x=0.0, z=0.0, lip=0.022):
    """A table top: a rounded edge over a cove."""
    mid = y0 + (y1 - y0) * 0.38
    b.shell(mat, [(y0, w / 2 - lip, d / 2 - lip, x, z), (mid, w / 2 - lip * 0.9, d / 2 - lip * 0.9, x, z),
                  (mid + 0.004, w / 2, d / 2, x, z), (y1, w / 2, d / 2, x, z)], corner=0.03, k=3,
            bevel=min(0.02, (y1 - mid) * 0.3))


def on_drum(r, n, a0, a1):
    """(x, z) points from angle a0 to a1 on an n-sided drum, breaking where its faces do."""
    step = TAU / n
    cuts = [a0, *[k * step for k in range(math.ceil(a0 / step + 0.01), math.floor(a1 / step - 0.01) + 1)], a1]
    out = []
    for a in cuts:
        k = r * math.cos(step / 2) / math.cos(a % step - step / 2)
        out.append((k * math.sin(a), k * math.cos(a)))
    return out


def rounded_rect(x, y, w, h, r, k=4):
    """Outline of a rectangle about (x, y) with rounded corners, counter-clockwise."""
    out = []
    for q, (sx, sy) in enumerate(((1, -1), (1, 1), (-1, 1), (-1, -1))):
        cx, cy = x + sx * (w / 2 - r), y + sy * (h / 2 - r)
        out += arc2(cx, cy, r, PI / 2 * (q - 1), PI / 2 * q, k)
    return out


def handset(b, mat, long, r):
    """A telephone receiver lying along X over the origin, its two cups facing down."""
    half = long / 2
    b.curve(mat, [(-half * 0.8, -0.005, 0), (-half * 0.55, 0.022, 0), (0, 0.034, 0), (half * 0.55, 0.022, 0),
            (half * 0.8, -0.005, 0)],
            [r * 1.05, r * 0.86, r * 0.8, r * 0.86, r * 1.05], n=14, flat=0.85, up=(0, 0, 1))
    for s in (-1, 1):
        x = s * (half - r * 1.35)
        b.lathe(mat, (x - s * 0.004, 0.04, 0), (x + s * 0.006, -0.055, 0), [(0, 0), (r * 0.8, 0.006), (r * 1.3, 0.03),
                (r * 1.48, 0.056), (r * 1.62, 0.062, 1), (r * 1.62, 0.082, 1), (r * 1.3, 0.09, 1)], n=16, bevel=0.003)


def coil(b, mat, pts, radius, r, turns):
    """A coiled cord hung along a curve."""
    line = spline(pts, 12)
    lengths = [0.0]
    for p, q in zip(line, line[1:]):
        lengths.append(lengths[-1] + math.dist(p, q))
    out = []
    steps = turns * 6
    k = 0
    for i in range(steps + 1):
        want = lengths[-1] * i / steps
        while k < len(line) - 2 and lengths[k + 1] < want:
            k += 1
        t = (want - lengths[k]) / max(1e-9, lengths[k + 1] - lengths[k])
        p, d = lerp3(line[k], line[k + 1], t), norm(sub3(line[k + 1], line[k]))
        u = norm(cross(d, (0.3, 0.2, 0.93)))
        v = cross(d, u)
        a = TAU * i / 6
        ease = min(1, i / 5, (steps - i) / 5)
        out.append(add3(p, scale3(add3(scale3(u, math.cos(a)), scale3(v, math.sin(a))), radius * ease)))
    b.sweep(mat, out, r, n=4, caps=(False, False))


def fedora(b, felt, ribbon, r):
    """A hat on its brim at the origin, front toward +Z: pinched crown, brim dipped in front."""
    n = 32

    def ring(radius, y, sway, sides_up, oval=1.14):
        return [(radius * math.sin(a), y + sway * max(0, math.cos(a)) ** 2 + sides_up * math.sin(a) ** 2,
                radius * oval * math.cos(a) - 0.004)
                for a in (TAU * i / n for i in range(n))]

    k = r / 0.27
    brim = [ring(0.15 * k, 0.012, 0, 0), ring(0.2 * k, 0.004, -0.004, 0.006), ring(0.235 * k, 0.004, -0.012, 0.022),
            ring(0.245 * k, 0.014, -0.014, 0.03), ring(0.235 * k, 0.018, -0.012, 0.026),
            ring(0.2 * k, 0.018, -0.004, 0.01), ring(0.155 * k, 0.026, 0, 0)]
    b._skin(felt, [row for row in brim], (False, False))
    crown = []
    for y, q in ((0.02, 0.156), (0.06, 0.152), (0.11, 0.142), (0.15, 0.13), (0.172, 0.112), (0.172, 0.085),
            (0.155, 0.055), (0.14, 0.025)):
        row = []
        for i in range(n):
            a = TAU * i / n
            s, c = math.sin(a), math.cos(a)
            front = max(0, c)
            pinch = 1 - 0.3 * front ** 3 * min(1, y / 0.15) * abs(s) ** 0.6
            high = y + (0.018 * (1 - c) if q < 0.14 and y > 0.1 else 0) - (0.02 * front if y > 0.14 else 0)
            row.append((q * k * s * pinch, high, q * k * 1.16 * c * (1 - 0.1 * front * min(1, y / 0.15)) - 0.004))
        crown.append(row)
    b._skin(felt, crown, (False, True), shade=70.0)
    b._skin(ribbon, [[(q * k * math.sin(TAU * i / n), y,
            q * k * 1.16 * math.cos(TAU * i / n) - 0.004) for i in range(n)] for y,
            q in ((0.022, 0.159), (0.028, 0.162), (0.06, 0.158), (0.064, 0.154))])


SHARED = {f.__name__: f for f in (books, raised_panel, drawer, legs4)}


# -- library and shop --------------------------------------------------------


@remade
def ladder(b):
    top = 4.12
    for sx in (-1, 1):
        b.bar("wood5", (sx * 0.535, 0.03, 0.645), (sx * 0.43, top, -0.02), 0.085, 0.135, 0.08, 0.12, bevel=0.018)
        b.bar("wood3", (sx * 0.545, 0.03, -0.645), (sx * 0.43, top - 0.05, -0.14), 0.075, 0.09, 0.07, 0.08, bevel=0.016)
        # the hinge: a strap on each rail and its pin
        b.box("brass1", (sx * 0.487, 3.86, -0.015), (0.02, 0.3, 0.075), rot=(-0.16, 0, 0))
        b.box("brass1", (sx * 0.487, 3.84, -0.17), (0.02, 0.26, 0.06), rot=(0.12, 0, 0))
        b.lathe("brass1", (sx * 0.475, 3.97, -0.085), (sx * 0.52, 3.97, -0.085),
                [(0.05, 0, 1), (0.05, 0.03, 1), (0.02, 0.045)])
        for z in (0.645, -0.645):
            b.shell("ink2", [(0, 0.064, 0.078, sx * 0.546, z), (0.075, 0.062, 0.076, sx * 0.544, z)], corner=0.022, k=2)
        # folding stay, with its elbow in the middle
        for z0, z1, y1 in ((0.4, -0.02, 1.5), (-0.45, -0.02, 1.5)):
            b.bar("brass0", (sx * 0.5, 1.56, z0), (sx * 0.5, y1, z1), 0.016, 0.04, bevel=0.005)
        b.lathe("brass0", (sx * 0.488, 1.5, -0.02), (sx * 0.518, 1.5, -0.02), [(0.032, 0, 1), (0.032, 0.03, 1)], n=12)
    for i in range(9):
        y = 0.38 + i * 0.41
        t = y / top
        w, z = 2 * (0.545 - 0.115 * t), 0.645 - 0.665 * t
        b.box("wood7", (0, y, z + 0.01), (w, 0.06, 0.15), bevel=0.02)
    for i in (1, 4, 7):
        # a brace under every third tread
        y = 0.38 + i * 0.41
        t = y / top
        w, z = 2 * (0.545 - 0.115 * t), 0.645 - 0.665 * t
        b.bar("wood5", (-w / 2 + 0.06, y - 0.055, z), (w / 2 - 0.06, y - 0.055, z), 0.05, 0.05)
    for y in (0.9, 2.4):
        t = y / top
        b.box("wood3", (0, y, -0.645 + 0.505 * t), (2 * (0.545 - 0.115 * t), 0.1, 0.05))
    worktop(b, "wood5", 1.02, 0.36, top - 0.01, top + 0.08, 0, -0.08, lip=0.02)


@remade
def shelfUnit(b):
    w, h, d = 3.0, 4.2, 0.9
    b.cube("wood1", w - 0.1, h - 0.1, 0.08, 0, 0, -d / 2 + 0.04, omit="DBULR")
    for sx in (-1, 1):
        x = sx * (w / 2 - 0.085)
        b.cube("wood3", 0.13, h - 0.14, d - 0.06, x, 0, -0.03, omit="DB")
        # a pilaster on a plinth, with a cap
        b.cube("wood4", 0.11, h - 0.62, 0.05, x, 0.36, d / 2 - 0.055, omit="BD")
        b.cube("wood4", 0.14, 0.1, 0.07, x, 0.3, d / 2 - 0.045, omit="B")
        b.cube("wood4", 0.14, 0.07, 0.07, x, h - 0.3, d / 2 - 0.045, omit="B")
    b.cube("wood2", w - 0.04, 0.3, d - 0.02, 0, 0, 0, omit="DB")
    moulding(b, "wood4", -w / 2 + 0.02, w / 2 - 0.02, 0.235, d / 2 - 0.02, 0.05, 0.02, omit="B")
    b.cube("wood3", w - 0.04, 0.12, d - 0.02, 0, h - 0.2, 0, omit="DB")
    b.cube("wood4", w - 0.02, 0.035, d - 0.01, 0, h - 0.11, 0, omit="DB")
    b.cube("wood4", w, 0.075, d, 0, h - 0.075, 0, bevel=0.02)
    levels = [0.3, 1.07, 1.84, 2.61, 3.36]
    for i, y in enumerate(levels):
        if i:
            b.cube("wood3", w - 0.3, 0.07, d - 0.12, 0, y - 0.07, -0.02, omit="BLR", bevel=0.018)
        top = levels[i + 1] - 0.07 if i + 1 < len(levels) else h - 0.2
        books(b, -w / 2 + 0.17, w / 2 - 0.17, y, d / 2 - 0.1, (top - y) * 0.93, 0.5, 101 + i)
        if i in (1, 3):
            b.cube("grey5", 0.3, 0.055, 0.016, -0.7 if i == 1 else 0.55, y - 0.063, d / 2 - 0.076, omit="B",
                    bevel=0.005)


@remade
def bookcaseGlass(b):
    w, h, d = 2.4, 3.8, 0.8
    b.cube("ink3", w - 0.1, h - 0.1, 0.06, 0, 0, -d / 2 + 0.03, omit="DBULR")
    for sx in (-1, 1):
        b.cube("wood2", 0.12, h - 0.14, d - 0.04, sx * (w / 2 - 0.08), 0, -0.02, omit="D")
    b.cube("wood2", w - 0.04, 0.9, d - 0.04, 0, 0, -0.02, omit="DB")
    b.cube("wood2", w, 0.11, d, 0, 0, 0, omit="DB", bevel=0.02)
    for sx in (-1, 1):
        raised_panel(b, "wood3", "wood2", sx * 0.56, 0.14, d / 2 - 0.04, 1.0, 0.7)
        knob(b, "brass2", sx * 0.11, 0.49, d / 2 - 0.006, 0.034, 0.05)
    worktop(b, "wood3", w, d, 0.9, 0.99)
    b.cube("wood3", w - 0.04, 0.14, d - 0.04, 0, h - 0.22, -0.02)
    # cornice: three steps
    b.cube("wood3", w - 0.06, 0.03, d - 0.03, 0, h - 0.115, -0.01, omit="B", bevel=0.01)
    b.cube("wood4", w, 0.085, d, 0, h - 0.085, 0, bevel=0.026)
    levels = [0.99, 1.83, 2.67]
    for i, y in enumerate(levels):
        if i:
            b.cube("wood2", w - 0.26, 0.06, d - 0.16, 0, y - 0.06, -0.03, omit="BLR")
        books(b, -w / 2 + 0.16, w / 2 - 0.16, y, d / 2 - 0.18, 0.68, 0.42, 211 + i)
    for sx in (-1, 1):
        cx, z = sx * 0.555, d / 2 - 0.035
        for dx in (-0.525, 0.525):
            b.cube("wood4", 0.075, h - 1.22, 0.05, cx + dx, 0.99, z, omit="B")
        for y, t in ((0.99, 0.09), (h - 0.32, 0.09), (1.83, 0.035), (2.67, 0.035)):
            b.cube("wood4", 0.98, t, 0.05 if t > 0.05 else 0.036, cx, y, z, omit="BLR", bevel=0.01)
        b.cube("wood4", 0.035, h - 1.4, 0.036, cx, 1.06, z, omit="BUD", bevel=0.01)
        # a glint across each upper pane
        for dx, long, wide in ((-0.32, 0.5, 0.036), (-0.24, 0.34, 0.022)):
            b.push(cx + dx, 3.12, z, rz=-0.6)
            b.quad("blue4", (-wide / 2, -long / 2, 0), (wide / 2, -long / 2, 0), (wide / 2, long / 2, 0),
                    (-wide / 2, long / 2, 0))
            b.pop()
    # one escutcheon to a door, its key in the right one
    for sx in (-1, 1):
        b.lathe("brass3", (sx * 0.035, 2.12, d / 2 - 0.012), (sx * 0.035, 2.12, d / 2 + 0.004),
                [(0.026, 0, 1), (0.024, 0.016, 1)], n=12)
        b.cube("brass3", 0.03, 0.15, 0.012, sx * 0.035, 1.98, d / 2 - 0.01, omit="B", bevel=0.004)
    b.ring("brass3", (0.035, 2.04, d / 2 + 0.006), 0.022, 0.006, axis="x")


@remade
def bookRow(b):
    k = 0.9
    books(b, -0.62, 0.62, 0.0, 0.2 * k, 0.55, 0.4 * k, 7, gaps=False)
    for sx in (-1, 1):
        # cast bookends: an upright with a rounded head on a thin foot
        pts = [(0.18 * k * s, 0) for s in (-1, 1)]
        arch = [(0.18 * k * math.cos(a), 0.27 + 0.13 * math.sin(a)) for a in (PI * i / 10 for i in range(11))]
        b.push(sx * 0.67, 0, 0, ry=PI / 2)
        b.extrude("brass1", [*pts, *arch], -0.028, 0.028, bevel=0.01)
        b.pop()
        b.cube("brass1", 0.16, 0.022, 0.34 * k, sx * 0.615, 0, 0, bevel=0.006)
    volume(b, "red3", 0.0, 0, 0.2 * k, 0.11, 0.55, 0.38 * k, ("brass2", 0.7, 2))


@remade
def bookStack(b):
    stack = [("red2", 0.68, 0.12, 0.48, 0.03), ("green3", 0.6, 0.1, 0.44, -0.12), ("wood5", 0.64, 0.09, 0.42, 0.1),
             ("blue2", 0.52, 0.11, 0.38, -0.04), ("brass1", 0.46, 0.08, 0.34, 0.24)]
    y = 0.0
    for i, (ink, w, h, d, turn) in enumerate(stack):
        b.push(0, y, 0, ry=turn)
        board = 0.018
        # one cover bent round a hollow spine on the left
        r = h / 2
        outer = [(-w / 2 + r * 0.55 - r * 0.55 * math.sin(a),
                r - r * math.cos(a)) for a in (PI * k / 8 for k in range(9))]
        inner = [(-w / 2 + r * 0.55 - (r * 0.55 - 0.012) * math.sin(a), r - (r - board) * math.cos(a))
                 for a in (PI * k / 8 for k in range(9))]
        outline = [(w / 2, 0), (w / 2, board), *inner, (w / 2, h - board), (w / 2, h), *reversed(outer)]
        b.extrude(ink, outline, -d / 2, d / 2, bevel=0.004)
        b.span("grey5", -w / 2 + r * 0.5, w / 2 - 0.022, board * 0.9, h - board * 0.9, -d / 2 + 0.022, d / 2 - 0.022,
               omit="UDL", bevel=0.006)
        for z in (-d * 0.28, d * 0.28) if i != 2 else ():
            # raised bands over the spine
            arc = [(-w / 2 + r * 0.55 - (r * 0.55 + 0.004) * math.sin(a), r - (r + 0.002) * math.cos(a), z)
                   for a in (PI * k / 8 for k in range(1, 8))]
            b.mesh("brass2" if i != 4 else "grey5", [(p[0], p[1], z + s * 0.011) for s in (1, -1) for p in arc],
                   [(k, k + 1, 8 + k, 7 + k) for k in range(6)])
        b.pop()
        y += h


@remade
def openBook(b):
    hd = 0.3
    b.cube("wood3", 0.9, 0.022, 0.6, 0, 0, 0, bevel=0.007)

    def leaf(u):
        """Height of the open pages from the gutter (0) to the fore edge (1)."""
        return 0.03 + 0.066 * (math.sin(min(1, u / 0.16) * PI / 2) ** 0.8 if u > 0 else 0) * (1 - 0.55 * max(0,
                u - 0.16) ** 1.1)

    us = [0, 0.03, 0.07, 0.12, 0.18, 0.28, 0.4, 0.52, 0.64, 0.76, 0.88, 1.0]
    for sx in (-1, 1):
        xs = [sx * 0.425 * u for u in us]
        top = [(x, leaf(u)) for x, u in zip(xs, us)]
        front = [(x, y, hd - 0.03) for x, y in top]
        back = [(x, y, -hd + 0.03) for x, y in top]
        grid = [front, back] if sx > 0 else [front[::-1], back[::-1]]
        b.sheet("grey6", grid)
        # the page block below: fore edge, head and tail
        base = [(x, 0.022, hd - 0.03) for x, _ in top]
        rear = [(x, 0.022, -hd + 0.03) for x, _ in top]
        b.sheet("grey5", [base, front] if sx > 0 else [base[::-1], front[::-1]])
        b.sheet("grey5", [back, rear] if sx > 0 else [back[::-1], rear[::-1]])
        edge = [base[-1], rear[-1], back[-1], front[-1]]
        b.mesh("grey5", edge, [(0, 1, 2, 3) if sx > 0 else (3, 2, 1, 0)])

        def ink(mat, u0, u1, z, tall):
            pts = [(sx * 0.425 * u, leaf(u) + 0.0022) for u in (u0, (u0 + u1) / 2, u1)]
            rows = [[(x, y, z + tall) for x, y in pts], [(x, y, z) for x, y in pts]]
            b.sheet(mat, rows if sx > 0 else [r[::-1] for r in rows])

        if sx < 0:
            ink("grey3", 0.34, 0.74, -0.2, 0.022)
        for i in range(9):
            z = -0.2 + i * 0.045 if sx > 0 else -0.13 + i * 0.042
            if z < 0.2:
                ink("grey3", 0.2, 0.9 if (i + (sx > 0)) % 4 else 0.62, z, 0.016)
    # ribbon out of the gutter and over the lower edge
    u = [(0.05, 0.1, -0.27), (0.075, 0.1, 0.0), (0.1, 0.1, 0.255), (0.102, 0.085, 0.28), (0.104, 0.03, 0.296)]
    b.sheet("two:red3", [[(x, y, z), (x + 0.026, y + 0.004, z)] for x, y, z in reversed(u)])


@remade
def ledger(b):
    b.cube("red2", 0.8, 0.028, 0.6, 0, 0, 0, bevel=0.009)

    def leaf(u):
        return 0.118 + 0.034 * math.exp(-(((u - 0.14) / 0.2) ** 2)) if u > 0.08 else 0.09 + 0.06 * (u / 0.08) ** 0.6

    us = [0.0, 0.03, 0.08, 0.14, 0.22, 0.34, 0.5, 0.75, 1.0]
    zf = 0.27
    for sx in (-1, 1):
        at = lambda u: 0.01 * sx + sx * 0.37 * u
        front = [(at(u), leaf(u), zf) for u in us]
        back = [(at(u), leaf(u), -zf) for u in us]
        base = [(at(u), 0.028, zf) for u in us]
        rear = [(at(u), 0.028, -zf) for u in us]
        turn = (lambda g: g) if sx > 0 else (lambda g: [r[::-1] for r in g])
        b.sheet("grey6", turn([front, back]))
        b.sheet("wood7", turn([base, front]))
        b.sheet("wood7", turn([back, rear]))
        b.mesh("wood7", [base[-1], rear[-1], back[-1], front[-1]], [(0, 1, 2, 3) if sx > 0 else (3, 2, 1, 0)])

        def ink(mat, u0, u1, z0, z1):
            cut = [u0, *[u for u in us if u0 < u < u1], u1]
            b.sheet(mat, turn([[(at(u), leaf(u) + 0.0022, z1) for u in cut], [(at(u), leaf(u) + 0.0022,
                    z0) for u in cut]]))

        for i in range(8):
            ink("blue1" if i else "red3", 0.12, 0.93, -0.2 + i * 0.058, -0.19 + i * 0.058)
        for u in (0.66, 0.8):
            ink("red3", u, u + 0.022, -0.235, 0.245)
        for sz in (-1, 1):
            b.shell("brass2", [(-0.001, 0.046, 0.046, sx * 0.357, sz * 0.257),
                    (0.036, 0.044, 0.044, sx * 0.357, sz * 0.257)],
                    corner=0.014, k=2, bevel=0.007)
    ribbon = [(0.035, 0.156, -0.24), (0.05, 0.158, 0.0), (0.065, 0.158, 0.25), (0.068, 0.14, 0.283),
            (0.07, 0.05, 0.296)]
    b.sheet("two:green3", [[(x, y, z), (x + 0.03, y + 0.004, z)] for x, y, z in reversed(ribbon)])


@remade
def antiqueDesk(b):
    b.grain = 1.6
    w, d = 3.0, 1.4
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 1.37, sz * 0.57
            b.turn("wood2", [(0.036, 0, 1), (0.05, 0.02), (0.056, 0.05), (0.036, 0.09), (0.05, 0.115, 1),
                    (0.05, 0.135, 1), (0.036, 0.15, 1),
                             (0.05, 0.34), (0.076, 0.62), (0.085, 0.7), (0.07, 0.76), (0.042, 0.785, 1),
                             (0.08, 0.8, 1), (0.084, 0.83), (0.07, 0.855, 1),
                             (0.05, 0.87, 1), (0.062, 0.905, 1)], x, z, n=12, eps=0.003, bevel=0.005)
            b.cube("wood3", 0.18, 0.42, 0.18, x, 0.9, z, omit="U")
            # a turned boss on each block
            b.lathe("wood4", (x, 1.12, z + sz * 0.085), (x, 1.12, z + sz * 0.115),
                    [(0.055, 0, 1), (0.046, 0.016, 1), (0.02, 0.02, 1), (0, 0.03)],
                    n=12, caps=(False, False), bevel=0)
    b.cube("wood3", 2.7, 0.42, 1.14, 0, 0.9, -0.02, omit="DU")
    moulding(b, "wood4", -1.29, 1.29, 0.905, 0.55, 0.03, 0.022, omit="BLR")
    for x, wd in ((-0.82, 0.86), (0.0, 0.66), (0.82, 0.86)):
        drawer(b, "wood4", "brass3", x, 0.955, 0.56, wd, 0.315)
        b.lathe("brass3", (x, 1.215, 0.596), (x, 1.215, 0.606), [(0.016, 0, 1), (0.014, 0.01, 1)], n=8,
                caps=(False, True))
    b.cube("wood2", 2.9, 0.05, 1.31, 0, 1.302, 0, bevel=0.018)
    worktop(b, "wood4", w, d, 1.35, 1.42, lip=0.03)
    # leather skiver with a tooled gold line
    b.cube("green2", 1.5, 0.01, 0.8, 0.0, 1.42, 0.08, omit="D", bevel=0)
    for s in (-1, 1):
        b.cube("brass3", 1.4, 0.002, 0.02, 0, 1.43, 0.08 + s * 0.35, omit="D", bevel=0)
        b.cube("brass3", 0.02, 0.002, 0.72, s * 0.69, 1.43, 0.08, omit="D", bevel=0)
    # the low gallery along the back
    b.cube("wood3", 2.6, 0.02, 0.22, 0, 1.42, -0.55, omit="D", bevel=0.006)
    for x in (-1.285, -0.62, 0.62, 1.285):
        b.cube("wood3", 0.05, 0.07, 0.22, x, 1.425, -0.55, omit="DU", bevel=0.01)
    b.cube("wood3", 2.56, 0.07, 0.02, 0, 1.425, -0.65, omit="DU")
    b.cube("wood5", 2.64, 0.032, 0.25, 0, 1.468, -0.55, bevel=0.011)
    for x, ink, turn in ((-0.98, "grey5", 0.05), (-0.9, "grey4", -0.08), (0.95, "grey4", 0.04), (0.2, "grey5", 0.02)):
        b.box(ink, (x, 1.447, -0.54), (0.3, 0.014, 0.17), rot=(0, turn, 0), bevel=0)


@remade
def shopCounter(b):
    w, d = 4.0, 1.2
    b.cube("wood2", 3.9, 0.15, 1.06, 0, 0, -0.03, omit="D", bevel=0.018)
    b.cube("wood3", 3.86, 1.34, 1.02, 0, 0.14, -0.05, omit="DU")
    for i in range(4):
        raised_panel(b, "wood4", "wood3", -1.41 + i * 0.94, 0.27, 0.49, 0.84, 1.09)
    for x in (-1.89, -0.94, 0.0, 0.94, 1.89):
        # pilaster: plinth, shaft, capital
        b.cube("wood5", 0.1, 1.33, 0.07, x, 0.14, 0.5, omit="BDU")
        b.cube("wood5", 0.13, 0.12, 0.1, x, 0.14, 0.505, omit="B")
        b.cube("wood5", 0.13, 0.07, 0.1, x, 1.4, 0.505, omit="B")
    # brass rail for the customers' feet
    b.tube("brass1", (-1.95, 0.215, 0.575), (1.95, 0.215, 0.575), 0.022, n=8)
    for x in (-1.89, -0.94, 0.0, 0.94, 1.89):
        b.lathe("brass1", (x, 0.215, 0.53), (x, 0.215, 0.6), [(0.034, 0, 1), (0.034, 0.03, 1), (0.03, 0.06),
                (0.012, 0.07)], n=10)
    b.cube("wood5", w - 0.08, 0.055, d - 0.08, 0, 1.465, 0, bevel=0.018)
    worktop(b, "wood6", w, d, 1.515, 1.6, lip=0.028)
    b.cube("green2", 1.2, 0.007, 0.7, -0.9, 1.6, 0.08, omit="D", bevel=0)


@remade
def cashRegister(b):
    """A brass register of the old kind: curved front, a crank, four flags in the window."""
    b.cube("wood2", 0.8, 0.045, 0.6, 0, 0, 0, bevel=0.014)
    b.cube("wood2", 0.75, 0.1, 0.55, 0, 0.04, 0, omit="D")
    b.cube("wood2", 0.66, 0.072, 0.02, 0, 0.055, 0.28, omit="B", bevel=0.007)
    bail(b, "brass1", 0, 0.1, 0.27, 0.13, drop=0.022, r=0.008)
    # side profile of the case, pulled across
    low, high = [(0.27, 0.14), (0.262, 0.2)], [(-0.06, 0.45), (-0.1, 0.46)]
    curve = spline([low[-1], (0.19, 0.27), (0.08, 0.345), (-0.02, 0.41), high[0]], 5)
    side = [low[0], *curve, high[1], (-0.26, 0.46), (-0.27, 0.14)]
    b.push(0, 0, 0, ry=-PI / 2)
    b.extrude("brass2", side, -0.35, 0.35, bevel=0.016)
    for s in (-1, 1):
        # a raised border on each cheek
        inset = [(x * 0.84 - 0.005, 0.305 + (y - 0.305) * 0.8 - 0.006) for x, y in side]
        b.extrude("brass1", inset, s * 0.354 - 0.006, s * 0.354 + 0.006, bevel=0.004)
    b.pop()

    def on(t):
        """A point on the sloping keyboard and its tilt."""
        k = t * (len(curve) - 1)
        i = min(len(curve) - 2, int(k))
        p, q = curve[i], curve[i + 1]
        z, y = p[0] + (q[0] - p[0]) * (k - i), p[1] + (q[1] - p[1]) * (k - i)
        return y, z, math.atan2(q[1] - p[1], p[0] - q[0])

    for r in range(3):
        y, z, tilt = on(0.2 + r * 0.27)
        for i in range(5):
            x = -0.24 + i * 0.12
            ink = "grey6" if (i + r) % 4 else "red3"
            n = norm((0, math.cos(tilt), math.sin(tilt) * 0.7))
            base = (x, y - 0.01, z)
            head = add3(base, scale3(n, 0.05))
            b.lathe("brass1", base, head, [(0.011, 0), (0.011, 0.05)], n=6, caps=(False, False))
            key(b, ink, head, n, 0.034, 0.02)
    # the window on top
    b.shell("brass1", [(0.45, 0.3, 0.085, 0, -0.18), (0.48, 0.28, 0.075, 0, -0.18), (0.62, 0.28, 0.075, 0, -0.18),
                       (0.645, 0.3, 0.09, 0, -0.18)], corner=0.03, k=3, bevel=0.008)
    b.cube("ink2", 0.44, 0.12, 0.01, 0, 0.49, -0.105, omit="B", bevel=0)
    for i in range(4):
        x = -0.15 + i * 0.1
        b.cube("grey6", 0.085, 0.085, 0.01, x, 0.505 + (i == 2) * 0.006, -0.096, omit="B", bevel=0)
        b.cube("ink2", 0.03, 0.052, 0.004, x, 0.522 + (i == 2) * 0.006, -0.09, omit="B", bevel=0)
    b.shell("brass3", [(0.64, 0.29, 0.085, 0, -0.18), (0.665, 0.31, 0.1, 0, -0.18), (0.68, 0.28, 0.08, 0, -0.18),
            (0.7, 0.2, 0.045, 0, -0.18)],
            corner=0.03, k=3, bevel=0.008)
    # crank
    b.lathe("brass0", (0.35, 0.3, -0.02), (0.385, 0.3, -0.02), [(0.045, 0, 1), (0.045, 0.02, 1), (0.02, 0.035, 1)],
            n=16)
    b.curve("brass0", [(0.378, 0.3, -0.02), (0.384, 0.38, 0.02), (0.384, 0.47, 0.06), (0.384, 0.53, 0.07)], 0.014)
    b.lathe("wood5", (0.37, 0.53, 0.03), (0.37, 0.53, 0.15), [(0.018, 0), (0.03, 0.03), (0.032, 0.07), (0.022, 0.11),
            (0, 0.12)], n=12)


# -- seating and office ------------------------------------------------------


@remade
def woodChair(b):
    for sx in (-1, 1):
        b.taper("wood3", 0, 0.92, 0.062, 0.062, 0.095, 0.095, x0=sx * 0.385, z0=0.39, x1=sx * 0.375, z1=0.375, omit="U")
        # back leg and post in one, leaning back above the seat
        b.plank("wood3", fillet([(sx * 0.385, 0, -0.405), (sx * 0.38, 0.9, -0.36), (sx * 0.38, 2.04, -0.415)], 0.2, 3),
                [0.06, 0.085, 0.085, 0.082, 0.08, 0.06], [0.06, 0.085, 0.085, 0.082, 0.08, 0.055], up=(1, 0, 0),
                bevel=0.016)
        b.turn_between("wood2", (sx * 0.38, 0.35, -0.37), (sx * 0.38, 0.35, 0.37), 0.024, 0.033)
        b.bar("wood2", (sx * 0.37, 0.84, -0.34), (sx * 0.37, 0.84, 0.34), 0.05, 0.1, omit="DU")
    b.turn_between("wood2", (-0.38, 0.35, 0.02), (0.38, 0.35, 0.02), 0.024, 0.033)
    b.turn_between("wood2", (-0.36, 0.55, 0.385), (0.36, 0.55, 0.385), 0.024, 0.033)
    b.bar("wood2", (-0.34, 0.84, 0.375), (0.34, 0.84, 0.375), 0.05, 0.1, omit="DU")
    b.shell("wood4", [(0.9, 0.405, 0.405), (0.93, 0.45, 0.45), (1.0, 0.45, 0.45)], corner=0.05, k=3, bevel=0.022)
    bow = [(x, -0.395 - 0.03 * (1 - (x / 0.43) ** 2)) for x in (-0.43, -0.3, -0.15, 0, 0.15, 0.3, 0.43)]
    b.plank("wood4", [(x, 1.95, z) for x, z in bow], [0.2, 0.27, 0.295, 0.3, 0.295, 0.27, 0.2], 0.06, up=(0, 1, 0),
            bevel=0.02)
    b.plank("wood5", [(x * 0.87, 1.4, z + 0.02) for x, z in bow], 0.1, 0.045, up=(0, 1, 0), bevel=0.014)
    for x in (-0.2, 0.0, 0.2):
        b.lathe("wood4", (x, 0.985, -0.37), (x, 1.84, -0.42), [(0.02, 0), (0.033, 0.25), (0.024, 0.55),
                (0.019, 0.856)], n=8, caps=(False, False))


@remade
def armchair(b):
    """A club chair: rolled arms, a buttoned back, nails down the fronts of the arms."""
    b.grain = 1.6
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.turn("wood2", [(0.034, 0, 1), (0.05, 0.03), (0.04, 0.06), (0.066, 0.16), (0.07, 0.25, 1)], sx * 0.76,
                    sz * 0.66, n=12, eps=0.005,
                   caps=(True, False))
    b.pillow("red1", (0, 0.49, 0.0), (1.7, 0.54, 1.5), 0.045, puff=(0, 0, 0.012), seg=2, grid=2)
    b.pillow("red2", (0, 0.865, 0.16), (1.17, 0.3, 1.22), 0.08, puff=(0.0, 0.055, 0.03), seg=2, grid=4, omit="DB")
    # the back: a slab behind, and in front of it the buttoned leather
    b.pillow("red2", (0, 1.3, -0.665), (1.66, 1.16, 0.26), 0.08, seg=2, grid=2, omit="D")
    buttons = [(x, 1.22) for x in (-0.33, 0.0, 0.33)] + [(x, 1.45) for x in (-0.5, -0.17, 0.17, 0.5)] + [(x,
            1.68) for x in (-0.33, 0.0, 0.33)]

    def leather(x, y):
        u, v = x / 0.8, (y - 1.32) / 0.56
        swell = 0.13 * max(0.0, 1 - u ** 4) ** 0.5 * max(0.0, 1 - v ** 4) ** 0.5
        for bx, by in buttons:
            swell -= 0.05 * math.exp(-((x - bx) ** 2 + (y - by) ** 2) / 0.0045)
        # shallow pleats run from button to button
        for bx, by in buttons:
            for tx, ty in buttons:
                if 0.18 < math.dist((bx, by), (tx, ty)) < 0.37 and bx < tx:
                    ex, ey = tx - bx, ty - by
                    t = max(0, min(1, ((x - bx) * ex + (y - by) * ey) / (ex * ex + ey * ey)))
                    swell -= 0.012 * math.exp(-((x - bx - ex * t) ** 2 + (y - by - ey * t) ** 2) / 0.0009)
        return -0.545 + swell

    xs = [0.8 * (2 * i / 28 - 1) for i in range(29)]
    ys = [0.94 + 0.94 * i / 15 for i in range(16)]
    b.sheet("red2", [[(x, y, leather(x, y)) for x in xs] for y in ys], 75.0)
    for x, y in buttons:
        b.ball("red1", (x, y, leather(x, y) + 0.008), (0.032, 0.032, 0.02))
    b.capsule("red2", (-0.66, 1.87, -0.655), (0.66, 1.87, -0.655), 0.14)
    for sx in (-1, 1):
        # arm: an upright and its roll, pulled from back to front with a soft edge
        roll = [(0.74 + 0.15 * math.cos(a),
                1.345 + 0.155 * math.sin(a)) for a in (math.radians(-50 + 280 * i / 18) for i in range(19))]
        outline = [(0.6, 0.66), (0.862, 0.66), (0.862, 1.14), *roll, (0.6, 1.14)]
        if sx < 0:
            outline = [(-x, y) for x, y in reversed(outline)]
        b.extrude("red2", outline, -0.56, 0.72, bevel=0.045, seg=2)
        b.ink_above("red3", 1.215)
        # the facing: a leather panel let into the front, nailed round its edge
        inner = [(0.735 + (x - 0.735) * 0.74, 1.1 + (y - 1.1) * 0.86 + 0.03) for x,
                y in (outline if sx > 0 else [(-x, y) for x, y in reversed(outline)])]
        face = inner if sx > 0 else [(-x, y) for x, y in reversed(inner)]
        b.extrude("red2", face, 0.70, 0.738, bevel=0.01, back=False)
        nails = [(0.82, 0.86 + i * 0.085) for i in range(4)] + [(0.655, 0.86 + i * 0.085) for i in range(4)]
        nails += [(0.737 + 0.11 * math.cos(a),
                1.35 + 0.115 * math.sin(a)) for a in (math.radians(-28 + 236 * i / 8) for i in range(9))]
        for x, y in nails:
            b.lathe("brass2", (sx * x, y, 0.735), (sx * x, y, 0.757), [(0.022, 0, 1), (0.014, 0.018, 1)], n=6,
                    caps=(False, True), bevel=0)


@remade
def officeDesk(b):
    w, d = 4.0, 1.9
    for sx in (-1, 1):
        x = sx * 1.36
        b.cube("wood2", 1.2, 0.13, 1.68, x, 0, 0, omit="D", bevel=0.02)
        b.cube("wood3", 1.14, 1.26, 1.62, x, 0.12, 0, omit="DU")
        for i in range(3):
            drawer(b, "wood4", "brass2", x, 0.19 + i * 0.395, 0.815, 0.96, 0.355)
        for dx in (-0.535, 0.535):
            b.cube("wood3", 0.07, 1.22, 0.06, x + dx, 0.13, 0.81, omit="BDU")
    b.cube("wood3", 1.6, 0.92, 0.08, 0, 0.44, 0.55, omit="U")
    raised_panel(b, "wood4", "wood3", 0, 0.5, 0.6, 1.44, 0.82, rail=0.12)
    b.cube("wood2", w - 0.14, 0.07, d - 0.14, 0, 1.365, 0, bevel=0.02)
    worktop(b, "wood4", w, d, 1.43, 1.55, lip=0.035)
    # blotter in a leather holder
    b.cube("red2", 1.7, 0.012, 0.95, 0.0, 1.545, -0.2, omit="D", bevel=0.004)
    for sx in (-1, 1):
        b.quad("brass2", *[(sx * x, 1.5585, z - 0.2) for x, z in ((0.845, 0.47), (0.845, 0.32), (0.695, 0.47),
                (0.845, 0.47))][:: sx])
        b.quad("brass2", *[(sx * x, 1.5585, z - 0.2) for x, z in ((0.845, -0.47), (0.695, -0.47), (0.845, -0.32),
                (0.845, -0.47))][:: sx])


@remade
def filingCabinet(b):
    w, h, d = 1.15, 2.7, 1.2
    b.cube("grey1", w - 0.04, h - 0.12, d - 0.09, 0, 0.08, -0.04, omit="DU", bevel=0.022)
    b.cube("ink3", w - 0.12, 0.09, d - 0.14, 0, 0, -0.03, omit="DU")
    b.cube("grey2", w, 0.055, d, 0, h - 0.055, 0, bevel=0.02)
    for i in range(4):
        y = 0.14 + i * 0.63
        b.cube("grey2", w - 0.13, 0.585, 0.06, 0, y, d / 2 - 0.08, omit="B", bevel=0.018)
        b.cube("grey1", 0.4, 0.13, 0.008, 0, y + 0.16, d / 2 - 0.052, omit="B", bevel=0)
        # hooded pull
        b.push(0, y + 0.235, d / 2 - 0.05, ry=PI / 2)
        arch = [(-0.06 + 0.06 * (1 - math.sin(a)) ** 0.9,
                -0.07 * (1 - math.cos(a)) + 0.035) for a in (PI / 2 * k / 6 for k in range(7))]
        b.extrude("brass2", [(0.0, 0.035), *[(x - 0.0, y2) for x, y2 in arch[::-1]], (-0.05, -0.035), (-0.032, 0.01),
                (0.0, 0.022)][::1], -0.18, 0.18, bevel=0.004)
        b.pop()
        # card holder
        b.cube("brass1", 0.34, 0.17, 0.02, 0, y + 0.345, d / 2 - 0.05, omit="B", bevel=0.007)
        b.cube("grey6", 0.27, 0.1, 0.006, 0, y + 0.38, d / 2 - 0.038, omit="B", bevel=0)
        b.cube("grey2", 0.17, 0.02, 0.003, 0, y + 0.44, d / 2 - 0.034, omit="B", bevel=0)
        b.cube("grey2", 0.11, 0.02, 0.003, -0.03, y + 0.4, d / 2 - 0.034, omit="B", bevel=0)
    b.lathe("brass1", (0.42, 2.58, d / 2 - 0.05), (0.42, 2.58, d / 2 - 0.025),
            [(0.035, 0, 1), (0.032, 0.02, 1), (0.012, 0.025)], n=12, caps=(False, True))


@remade
def safe(b):
    b.grain = 1.6
    w, h, d = 1.5, 1.8, 1.3
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.turn("ink1", [(0.11, 0, 1), (0.12, 0.05), (0.09, 0.1), (0.1, 0.16, 1)], sx * 0.6, sz * 0.48, n=16)
    b.shell("ink3", [(0.13, w / 2, (d - 0.12) / 2, 0, -0.06), (h, w / 2, (d - 0.12) / 2, 0, -0.06)], corner=0.07, k=4,
            bevel=0.045)
    face = d / 2 - 0.12
    # frame round the door, and the door standing out of it
    b.extrude("ink4", rounded_rect(0, 0.97, w - 0.16, h - 0.3, 0.05), face - 0.02, face + 0.022, bevel=0.012,
            back=False)
    b.extrude("ink3", rounded_rect(0, 0.97, w - 0.3, h - 0.44, 0.04), face - 0.02, face + 0.06, bevel=0.018, back=False)
    z = face + 0.06
    for outer, t in ((rounded_rect(0, 0.97, w - 0.46, h - 0.6, 0.06), 0.011),):
        b.sweep("brass1", [(x, y, z) for x, y in outer], t, n=6, closed=True)
    # maker's plate
    b.extrude("brass2", rounded_rect(0, 1.52, 0.5, 0.13, 0.03, 3), z - 0.01, z + 0.012, bevel=0.005, back=False)
    b.cube("brass1", 0.36, 0.022, 0.004, 0, 1.52, z + 0.012, omit="B", bevel=0)
    # dial
    b.lathe("brass2", (-0.2, 1.1, z - 0.01), (-0.2, 1.1, z + 0.05), [(0.19, 0, 1), (0.19, 0.02, 1), (0.165, 0.032, 1),
            (0.165, 0.036, 1)])
    b.lathe("ink1", (-0.2, 1.1, z + 0.02), (-0.2, 1.1, z + 0.08), [(0.15, 0, 1), (0.145, 0.018, 1), (0.07, 0.02, 1),
            (0.062, 0.06, 1), (0.05, 0.066)], n=24)
    for i in range(12):
        a = TAU * i / 12
        r0 = 0.105 if i % 3 else 0.09
        s, c = math.sin(a), math.cos(a)
        t = 0.009
        b.quad("grey5", *[(-0.2 + r * s + q * t * c, 1.1 + r * c - q * t * s, z + 0.0405) for r,
                q in ((r0, 1), (0.135, 1), (0.135, -1), (r0, -1))])
    b.cube("grey5", 0.022, 0.05, 0.006, -0.2, 1.105, z + 0.086, omit="B", bevel=0)
    # three-spoked wheel
    hub = (0.33, 0.96)
    b.lathe("grey3", (*hub, z - 0.01), (*hub, z + 0.07), [(0.1, 0, 1), (0.095, 0.02, 1), (0.05, 0.03),
            (0.05, 0.06, 1), (0.03, 0.075, 1)], n=20)
    for a in (0.0, TAU / 3, 2 * TAU / 3):
        s, c = math.sin(a), math.cos(a)
        b.lathe("grey4", (*hub, z + 0.045), (hub[0] + 0.25 * s, hub[1] + 0.25 * c, z + 0.05),
                [(0.018, 0), (0.016, 0.1), (0.02, 0.17), (0.033, 0.21), (0.028, 0.24), (0, 0.255)], n=10)
    for y in (0.5, 1.44):
        b.turn("grey1", [(0.026, y - 0.14, 1), (0.032, y - 0.13, 1), (0.032, y - 0.005, 1), (0.026, y, 1),
                (0.032, y + 0.005, 1), (0.032, y + 0.13, 1), (0.026, y + 0.14, 1)],
               w / 2 - 0.1, z - 0.005, n=12, bevel=0.003)


@remade
def coatStand(b):
    b.grain = 1.8
    # bentwood feet sweeping out of the post
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        s, c = math.sin(a), math.cos(a)
        b.curve("wood2", [(0.05 * s, 0.72, 0.05 * c), (0.1 * s, 0.5, 0.1 * c), (0.24 * s, 0.34, 0.24 * c),
                (0.44 * s, 0.2, 0.44 * c), (0.535 * s, 0.05, 0.535 * c), (0.6 * s, 0.035, 0.6 * c)],
                [0.03, 0.04, 0.042, 0.04, 0.035, 0.03], n=8, ends=0.7)
    b.ring("wood2", (0, 0.36, 0), 0.225, 0.024, axis="y")
    b.turn("wood3", [(0.03, 0.2, 1), (0.062, 0.24), (0.07, 0.45), (0.06, 0.74, 1), (0.085, 0.76), (0.085, 0.8),
            (0.056, 0.83, 1), (0.06, 1.1), (0.05, 2.0),
                     (0.046, 2.84, 1), (0.072, 2.87), (0.072, 2.92), (0.05, 2.95, 1), (0.05, 3.16, 1), (0.075, 3.18),
                     (0.04, 3.23, 1)], n=12, eps=0.004)
    b.turn("wood4", [(0.03, 3.22, 1), (0.075, 3.275), (0.085, 3.32), (0.06, 3.375), (0, 3.4)], n=14)
    for i in range(6):
        a = TAU * i / 6 + 0.3
        s, c = math.sin(a), math.cos(a)
        low = [(0.05, 2.88), (0.12, 2.8), (0.19, 2.79), (0.215, 2.86)]
        b.curve("brass1", [(r * s, y, r * c) for r, y in low], 0.014, n=6, ends=0.8)
        if not i:
            continue  # the hat hangs there
        hook = [(0.05, 2.93), (0.15, 2.9), (0.27, 2.97), (0.33, 3.12), (0.372, 3.24)]
        b.curve("brass1", [(r * s, y, r * c) for r, y in hook], [0.02, 0.02, 0.02, 0.018, 0.016], n=8)
        b.ball("brass3", (0.376 * s, 3.25, 0.376 * c), 0.036)
    # a fedora on the front hook
    b.push(0.07, 3.2, 0.22, rx=0.5)
    fedora(b, "ink3", "ink1", 0.27)
    b.pop()
    # a long coat on the one beside it, falling in folds
    levels = [(1.25, 0.285, 0.165, -0.15, 0.13, 0.16), (1.32, 0.29, 0.165, -0.15, 0.13, 0.15),
            (1.7, 0.265, 0.15, -0.15, 0.125, 0.12), (2.1, 0.235, 0.135, -0.145, 0.12, 0.07),
              (2.35, 0.225, 0.13, -0.14, 0.12, 0.04), (2.62, 0.245, 0.13, -0.125, 0.11, 0.02),
              (2.78, 0.245, 0.115, -0.115, 0.1, 0.0), (2.9, 0.17, 0.09, -0.1, 0.09, 0.0),
              (3.0, 0.085, 0.07, -0.08, 0.08, 0.0)]
    rows = []
    for y, rx, rz, x, z, fold in levels:
        row = []
        for k in range(32):
            a = TAU * k / 32
            q = 1 + fold * math.cos(7 * a + 0.6 * math.sin(2 * a) + y)
            row.append((x + rx * q * math.sin(a), y, z + rz * q * math.cos(a)))
        rows.append(row)
    b._skin("grey0", rows, (True, True))
    for sx, xs in ((-1, (-0.3, -0.385, -0.4, -0.385)), (1, (0.06, 0.13, 0.14, 0.13))):
        pts = [(xs[0], 2.76, 0.11), (xs[1], 2.5, 0.14), (xs[2], 2.1, 0.17), (xs[3], 1.84, 0.2)]
        b.curve("grey0", pts, [0.06, 0.085, 0.078, 0.082], n=12)
        b.lathe("grey1", (pts[3][0] - 0.002, 1.93, 0.187), (xs[3], 1.83, 0.202), [(0.088, 0, 1), (0.09, 0.08, 1)], n=12)
    # lapels and collar
    for sx in (-1, 1):
        cx = -0.1
        f = [(cx + sx * 0.02, 2.36, 0.258), (cx + sx * 0.13, 2.62, 0.24), (cx + sx * 0.105, 2.72, 0.222),
                (cx + sx * 0.14, 2.76, 0.205), (cx + sx * 0.05, 2.93, 0.165), (cx + sx * 0.03, 2.7, 0.23)]
        b.mesh("two:grey1", f, [tuple(range(6)) if sx > 0 else tuple(reversed(range(6)))], 5.0)
    for y in (1.75, 2.0, 2.25):
        b.lathe("grey1", (-0.1, y, 0.255), (-0.1, y, 0.285), [(0.024, 0, 1), (0.022, 0.02, 1)], n=8, caps=(False, True))
    # the red scarf over it all
    b.plank("red3", [(-0.03, 2.98, 0.13), (-0.01, 2.9, 0.2), (0.01, 2.72, 0.27), (0.03, 2.4, 0.285),
            (0.045, 2.05, 0.3), (0.05, 1.98, 0.302)], [0.07, 0.1, 0.12, 0.125, 0.13, 0.13], 0.032,
            up=(1, 0, 0), bevel=0.012)
    b.plank("red3", [(-0.05, 3.0, 0.1), (-0.11, 2.97, 0.14), (-0.16, 2.86, 0.215), (-0.18, 2.68, 0.265),
            (-0.19, 2.48, 0.275)], [0.08, 0.1, 0.11, 0.11, 0.12], 0.03, up=(0.9, 0.2, 0.1), bevel=0.012)
    for k in range(4):
        b.tube("red3", (0.003 + k * 0.032, 1.985, 0.302), (0.001 + k * 0.033, 1.91, 0.305), 0.01, n=3,
                caps=(False, False))


@remade
def radiator(b):
    """Cast-iron columns, each with a rounded head, a hollow between."""
    for i in range(12):
        x = -1.1 + i * 0.2
        outline = [(-0.17, 0.2), (-0.16, 0.14), (-0.1, 0.12), (0.1, 0.12), (0.16, 0.14), (0.17, 0.2), (0.17, 0.96),
                (0.155, 1.03), (0.11, 1.075), (0.05, 1.095),
                   (-0.05, 1.095), (-0.11, 1.075), (-0.155, 1.03), (-0.17, 0.96)]
        b.push(x, 0, 0, ry=-PI / 2)
        b.extrude("grey3", outline, -0.066, 0.066, bevel=0.034, seg=2)
        b.pop()
        b.cube("grey4", 0.045, 0.66, 0.05, x, 0.28, 0.163, omit="B", bevel=0.018)
    for y in (0.24, 0.92):
        b.tube("grey2", (-1.16, y, 0), (1.16, y, 0), 0.055)
    for x in (-1.1, 1.1):
        for z in (-0.13, 0.13):
            b.turn("grey2", [(0.05, 0, 1), (0.036, 0.05), (0.045, 0.15, 1)], x, z, n=12)
    b.lathe("brass1", (1.15, 0.24, 0), (1.2, 0.24, 0), [(0.05, 0, 1), (0.05, 0.03, 1), (0.03, 0.05)], n=12)
    b.turn("brass1", [(0.028, 0.0, 1), (0.028, 0.3, 1)], 1.18, 0, n=10)
    b.turn("brass1", [(0.03, 0.3), (0.045, 0.32), (0.045, 0.37), (0.025, 0.39)], 1.155, 0, n=12)


# -- lamps, fans, machines ---------------------------------------------------


@remade
def bankerLamp(b):
    # stepped oval foot
    b.turn("brass1", [(0.262, 0, 1), (0.265, 0.012), (0.255, 0.026, 1), (0.235, 0.03, 1), (0.222, 0.046),
            (0.16, 0.064, 1), (0.145, 0.07, 1), (0.09, 0.085), (0.05, 0.1, 1)], 0, 0.02, sz=0.66, n=32)
    b.turn("brass2", [(0.055, 0.075, 1), (0.05, 0.1), (0.026, 0.13), (0.022, 0.16, 1), (0.042, 0.175), (0.042, 0.19),
            (0.022, 0.205, 1), (0.02, 0.45), (0.022, 0.62, 1),
                     (0.036, 0.635), (0.036, 0.655), (0.022, 0.67, 1), (0.018, 0.7, 1)], 0, -0.1, n=16)
    b.curve("brass2", [(0, 0.66, -0.1), (0, 0.74, -0.098), (0, 0.79, -0.07), (0, 0.8, -0.02), (0, 0.78, 0.02)], 0.016)
    # the shade: a trough of green glass with closed, rounded ends
    cross_section = [(0.19 * math.cos(a),
            0.655 + 0.235 * math.sin(a) ** 0.92) for a in (PI * i / 16 for i in range(17))]
    stations = [(-0.438, 0.55), (-0.434, 0.72), (-0.42, 0.85), (-0.39, 0.95), (-0.34, 0.995), (-0.2, 1.0), (0.2, 1.0),
            (0.34, 0.995), (0.39, 0.95), (0.42, 0.85), (0.434, 0.72), (0.438, 0.55)]
    grid = [[(x, 0.655 + (y - 0.655) * k, z * (0.45 + 0.55 * k)) for z, y in cross_section] for x, k in stations]
    b.sheet("ds:green4", grid, 60.0)
    for x, k in (stations[0], stations[-1]):
        end = [(x, 0.655 + (y - 0.655) * k, z * (0.45 + 0.55 * k)) for z, y in cross_section]
        b.mesh("ds:green4", end, [tuple(range(len(end))) if x > 0 else tuple(reversed(range(len(end))))])
    # brass lip round its mouth
    k = 0.45 + 0.55 * 0.55
    lip = fillet([(-0.438, 0.655, 0.19), (0.438, 0.655, 0.19), (0.438, 0.655, -0.19), (-0.438, 0.655, -0.19)], 0.07,
            4, closed=True)
    b.sweep("brass2", lip, 0.012, n=6, closed=True)
    for s in (-1, 1):
        b.lathe("brass2", (s * 0.43, 0.74, 0), (s * 0.452, 0.74, 0), [(0.05, 0, 1), (0.046, 0.01, 1), (0.02, 0.02),
                (0, 0.022)], n=16)
    b.turn("brass2", [(0.045, 0.875, 1), (0.04, 0.888), (0.012, 0.9), (0, 0.902)], n=16, caps=(False, False))
    b.capsule("glow:light:2.6", (-0.25, 0.73, 0.0), (0.25, 0.73, 0.0), 0.034)
    for s in (-1, 1):
        b.tube("brass3", (s * 0.25, 0.73, 0), (s * 0.34, 0.73, 0), 0.03)
    # pull chain
    for i in range(9):
        b.octa("brass3", (0.2, 0.655 - i * 0.022, 0.15), 0.0125)
    b.turn("brass3", [(0.006, 0.455), (0.026, 0.43), (0.03, 0.41), (0.02, 0.39), (0, 0.384)], 0.2, 0.15, n=12)


@remade
def floorLamp(b):
    b.grain = 1.8
    b.turn("brass1", [(0.4, 0, 1), (0.405, 0.018), (0.385, 0.04, 1), (0.34, 0.052), (0.24, 0.075), (0.15, 0.11),
            (0.09, 0.17), (0.06, 0.22, 1)], n=40)
    b.turn("brass2", [(0.07, 0.2, 1), (0.075, 0.225), (0.05, 0.25, 1), (0.036, 0.28), (0.033, 0.7), (0.03, 1.42, 1),
            (0.05, 1.44), (0.03, 1.47, 1)], n=16)
    b.turn("brass3", [(0.03, 1.46, 1), (0.07, 1.5), (0.086, 1.55), (0.07, 1.6), (0.03, 1.64, 1)], n=20)
    b.turn("brass2", [(0.05, 1.64, 1), (0.03, 1.67), (0.028, 2.2), (0.027, 2.78, 1), (0.05, 2.8), (0.05, 2.83, 1),
            (0.02, 2.86, 1), (0.018, 3.5, 1)], n=14)
    # silk shade: a soft bell, lit through; its lining behind it
    bell = [(0.495, 2.87), (0.47, 2.93), (0.4, 3.1), (0.335, 3.3), (0.29, 3.49)]
    b.turn("glow:skin0:1.1", bell, n=40, caps=(False, False))
    b.turn("ds:wood7", [(r - 0.012, y) for r, y in bell], n=40, caps=(False, False))
    b.ring("brass1", (0, 2.865, 0), 0.492, 0.016, axis="y")
    b.ring("brass1", (0, 3.492, 0), 0.288, 0.014, axis="y")
    b.turn("brass1", [(0.282, 3.485, 1), (0.282, 3.49, 1)], n=40, bevel=0)
    line = spline(bell, 3)
    for i in range(10):
        # the ribs of the frame show through the silk
        a = TAU * (i + 0.5) / 10
        s, c = math.sin(a), math.cos(a)
        b.sheet("brass1", [[((r + 0.0085) * s + e * c, y, (r + 0.0085) * c - e * s) for e in (-0.01, 0.01)] for r,
                y in line])
    b.turn("brass3", [(0.06, 3.488, 1), (0.05, 3.5), (0.02, 3.515), (0.038, 3.545), (0.036, 3.57), (0, 3.6)], n=14,
            caps=(False, False))
    b.turn("glow:light:2.4", [(0.03, 2.9, 1), (0.04, 2.95), (0.085, 3.03), (0.09, 3.08), (0.055, 3.15), (0, 3.17)],
            n=16)
    for i in range(12):
        b.octa("brass3", (0.1, 2.83 - i * 0.026, 0.1), 0.014)
    b.turn("brass3", [(0.008, 2.52), (0.022, 2.49), (0.018, 2.46), (0, 2.45)], 0.1, 0.1, n=10)
    b.curve("brass3", [(0.02, 2.85, 0.02), (0.07, 2.87, 0.07), (0.1, 2.84, 0.1)], 0.01, n=6)


@remade
def deskLampModern(b):
    b.turn("ink3", [(0.19, 0, 1), (0.192, 0.018), (0.18, 0.04, 1), (0.06, 0.055), (0.04, 0.075, 1)], -0.1, -0.04)
    joint = [(-0.1, 0.07, -0.04), (-0.27, 0.48, -0.18), (-0.04, 0.8, -0.02)]
    for p, q in zip(joint, joint[1:]):
        axis = norm(sub3(q, p))
        side = scale3(norm(cross(axis, (0.55, 0, -0.84))), 0.022)
        for s in (-1, 1):
            b.tube("ink4", add3(p, scale3(side, s)), add3(q, scale3(side, s)), 0.0095, caps=(False, False))
    for p, r in zip(joint, (0.034, 0.042, 0.034)):
        b.lathe("grey3", add3(p, (-0.026, 0, 0.04)), add3(p, (0.026, 0, -0.04)),
                [(r * 0.6, 0, 1), (r, 0.012), (r, 0.083), (r * 0.6, 0.095, 1)], n=14)
    # shade: a spun bell with a rolled lip, white inside
    tip, mouth = (-0.055, 0.86, -0.035), (0.17, 0.68, 0.11)
    long = math.dist(tip, mouth)
    bell = [(0.0, -0.035), (0.045, -0.03), (0.06, 0.0), (0.066, 0.05, 1), (0.08, 0.075), (0.12, 0.14), (0.155, 0.22),
            (0.172, long, 1)]
    b.lathe("ink3", tip, mouth, bell, caps=(False, False))
    b.lathe("grey3", tip, mouth, [(0.168, long, 1), (0.15, 0.22), (0.11, 0.14), (0.0, 0.08)], caps=(False, False))
    b.lathe("glow:light:2.2", tip, mouth, [(0.03, 0.1), (0.05, 0.16), (0.074, 0.22), (0.06, 0.275), (0, 0.292)], n=20)


@remade
def deskFan(b):
    b.grain = 1.6
    cy = 0.56
    b.turn("grey1", [(0.24, 0, 1), (0.242, 0.02), (0.22, 0.05), (0.12, 0.085), (0.06, 0.12, 1)], 0, -0.02, sz=0.76,
            n=32)
    b.turn("grey2", [(0.05, 0.1, 1), (0.036, 0.16), (0.034, 0.36), (0.045, 0.46, 1)], 0, -0.07, n=16)
    b.lathe("grey1", (0, cy, -0.2), (0, cy, 0.03), [(0.0, 0), (0.07, 0.008), (0.1, 0.045), (0.108, 0.12), (0.1, 0.19),
            (0.06, 0.22, 1)])
    b.lathe("brass2", (0, cy, -0.215), (0, cy, -0.19), [(0.02, 0), (0.016, 0.03)], n=10)
    for i in range(3):
        # broad, pitched petals
        a = TAU * i / 3 + 0.4
        rows = []
        for r, half, lead in ((0.05, 0.25, 0.0), (0.1, 0.42, 0.06), (0.17, 0.5, 0.12), (0.235, 0.46, 0.2),
                (0.272, 0.3, 0.26), (0.282, 0.12, 0.3)):
            row = []
            for k in range(7):
                u = k / 3 - 1
                t = a + lead + u * half
                row.append((r * math.cos(t), cy + r * math.sin(t), 0.062 + 0.02 * u))
            rows.append(row)
        b.sheet("two:blue3", rows, 80.0)
    b.lathe("grey2", (0, cy, 0.03), (0, cy, 0.095), [(0.055, 0, 1), (0.055, 0.035), (0.03, 0.06), (0, 0.065)], n=18)
    rim = [(0.1, 0.0), (0.28, -0.005), (0.325, 0.035), (0.333, 0.07), (0.318, 0.11), (0.24, 0.155), (0.14, 0.182),
            (0.05, 0.19)]
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        s, c = math.sin(a), math.cos(a)
        b.sweep("grey4", [(r * s, cy + r * c, z) for r, z in rim], 0.0085, n=4, caps=(False, False))
    for r, z, t in ((0.334, 0.07, 0.015), (0.2, 0.17, 0.009)):
        pts = [(r * math.cos(TAU * k / 32), cy + r * math.sin(TAU * k / 32), z) for k in range(32)]
        b.sweep("grey4", pts, t, n=6, closed=True)
    b.lathe("brass2", (0, cy, 0.19), (0, cy, 0.214), [(0.058, 0, 1), (0.055, 0.012), (0.03, 0.02), (0, 0.022)], n=20)
    b.turn("red4", [(0.026, 0.05, 1), (0.026, 0.072), (0.018, 0.08, 1)], 0.09, 0.105, n=12)
    b.turn("grey4", [(0.022, 0.05, 1), (0.02, 0.068, 1)], -0.02, 0.118, n=10)


@remade
def ceilingFan(b):
    b.turn("brass0", [(0.05, 0.5, 1), (0.08, 0.52), (0.135, 0.575), (0.14, 0.6, 1)])
    b.turn("brass1", [(0.03, 0.26, 1), (0.03, 0.55, 1)], n=12, caps=(False, False))
    b.turn("brass1", [(0.17, 0.08, 1), (0.22, 0.1), (0.29, 0.13), (0.31, 0.17), (0.31, 0.215), (0.28, 0.255),
            (0.17, 0.29), (0.07, 0.31), (0.05, 0.34, 1)])
    b.ring("brass2", (0, 0.192, 0), 0.31, 0.014, axis="y")
    for i in range(4):
        b.push(0, 0.19, 0, ry=TAU * i / 4)
        b.push(0, 0, 0, rx=0.12)
        # a cast bracket, spread where it takes the blade
        fork = [(0.26, -0.032), (0.46, -0.032), (0.56, -0.1), (0.66, -0.1), (0.685, 0.0), (0.66, 0.1), (0.56, 0.1),
                (0.46, 0.032), (0.26, 0.032)]
        b.prism_y("brass0", [(x, -z) for x, z in fork], 0.016, 0.034, bottom=True, bevel=0.006)
        blade = [(0.5, 0.12), (0.56, 0.145), (1.4, 0.185), (1.51, 0.16), (1.58, 0.09), (1.6, 0.0)]
        outline = [*[(x, z) for x, z in blade], *[(x, -z) for x, z in reversed(blade[:-1])]]
        b.prism_y("wood4", outline, -0.014, 0.014, bottom=True, bevel=0.007)
        for x, z in ((0.6, 0.085), (0.6, -0.085), (0.63, 0.0)):
            b.turn("brass2", [(0.014, 0.03, 1), (0.01, 0.042, 1)], x, z, n=8, caps=(False, True))
        b.pop()
        b.pop()
    b.ring("brass2", (0, 0.095, 0), 0.19, 0.012, axis="y")
    b.turn("glow:skin1:1.3", [(0, 0.0), (0.06, 0.006), (0.13, 0.032), (0.175, 0.07), (0.185, 0.1, 1)],
            caps=(False, True))


@remade
def faxMachine(b):
    b.shell("grey4", [(0, 0.48, 0.33), (0.02, 0.5, 0.35), (0.095, 0.5, 0.35)], corner=0.05, bevel=0.01)
    side = fillet([(0.34, 0.09), (0.338, 0.165), (-0.1, 0.262), (-0.17, 0.315), (-0.32, 0.315), (-0.34, 0.27),
            (-0.34, 0.09)], 0.03, 3)
    b.push(0, 0, 0, ry=-PI / 2)
    b.extrude("grey5", side, -0.49, 0.49, bevel=0.016, seg=2)
    b.pop()
    tilt = 0.217
    deck = lambda z: 0.165 + (0.338 - z) * 0.2215
    # the handset in its cradle on the left
    b.push(-0.345, deck(0.03) + 0.005, 0.03, rx=tilt)
    b.cube("grey4", 0.19, 0.014, 0.5, 0, 0, 0, bevel=0.006, omit="D")
    b.push(0, 0.078, 0, ry=PI / 2)
    handset(b, "ink3", 0.42, 0.036)
    b.pop()
    b.pop()
    coil(b, "ink2", [(-0.43, 0.25, 0.235), (-0.47, 0.2, 0.3), (-0.485, 0.11, 0.335), (-0.47, 0.03, 0.34)], 0.016,
            0.007, 11)
    # keypad
    b.push(0, 0, 0)
    for r in range(4):
        for i in range(3):
            z = 0.245 - r * 0.08
            b.push(0.1 + i * 0.088, deck(z), z, rx=tilt)
            b.cube("ink4", 0.062, 0.02, 0.05, 0, 0, 0, omit="D", bevel=0.009)
            b.cube("grey5", 0.022, 0.002, 0.022, 0, 0.019, 0, omit="DFRBL", bevel=0)
            b.pop()
    b.push(-0.03, deck(-0.072), -0.072, rx=tilt)
    b.cube("grey3", 0.3, 0.014, 0.076, 0, -0.008, 0, omit="D", bevel=0.005)
    b.cube("glow:green5:1.1", 0.25, 0.004, 0.045, 0, 0.005, 0, omit="D", bevel=0)
    b.pop()
    for ink, z in (("red4", 0.19), ("green4", 0.07)):
        b.push(0.41, deck(z), z, rx=tilt)
        b.turn(ink, [(0.036, 0, 1), (0.036, 0.016), (0.026, 0.026, 1)], n=16)
        b.pop()
    for i in range(3):
        b.push(0.41, deck(-0.04 - i * 0.035), -0.04 - i * 0.035, rx=tilt)
        b.cube("grey3", 0.08, 0.01, 0.018, 0, 0, 0, omit="D", bevel=0.004)
        b.pop()
    b.pop()
    # feed tray with a sheet in it, a second one creeping out in front
    tray = [(-0.235, 0.3), (-0.28, 0.36), (-0.33, 0.42), (-0.345, 0.45)]
    b.plank("grey3", [(0.05, y, z - 0.008) for z, y in tray], 0.62, 0.016, up=(1, 0, 0), bevel=0.006)
    sheet = spline([(-0.16, 0.3), (-0.2, 0.33), (-0.25, 0.385), (-0.285, 0.45)], 3)
    b.sheet("two:light", [[(x, y, z) for x in (-0.19, 0.29)] for z, y in sheet])
    out = spline([(0.33, 0.125), (0.35, 0.128), (0.362, 0.114)], 3)
    b.cube("ink4", 0.52, 0.02, 0.01, 0.04, 0.112, 0.335, omit="B", bevel=0)
    b.sheet("two:grey6", [[(x, y, z) for x in (-0.19, 0.27)] for z, y in reversed(out)])


@remade
def typewriter(b):
    """A portable of the forties: a low curved case, glass-topped keys on levers, paper in the roller."""
    b.shell("ink3", [(0, 0.44, 0.36), (0.015, 0.45, 0.375), (0.07, 0.45, 0.375), (0.085, 0.43, 0.355)], corner=0.06,
            bevel=0.008)
    # cheeks either side of the keys
    cheek = spline([(0.345, 0.08), (0.34, 0.115), (0.24, 0.15), (0.1, 0.19), (-0.02, 0.255), (-0.14, 0.285),
            (-0.3, 0.285)], 3)
    for s in (-1, 1):
        b.push(s * 0.405, 0, 0, ry=-PI / 2)
        b.extrude("ink4", [*cheek, (-0.33, 0.26), (-0.33, 0.08)], -0.03, 0.03, bevel=0.014)
        b.pop()
    # the hood over the type basket, scooped in the middle
    hood = spline([(-0.005, 0.1), (-0.012, 0.2), (-0.05, 0.262), (-0.12, 0.288), (-0.2, 0.29)], 4)
    b.push(0, 0, 0, ry=-PI / 2)
    b.extrude("ink4", [*hood, (-0.3, 0.27), (-0.3, 0.08), (-0.005, 0.08)], -0.385, 0.385, bevel=0.006)
    b.pop()
    b.cube("ink2", 0.77, 0.045, 0.36, 0, 0.08, 0.165, omit="DB", bevel=0.008)
    b.turn("ink2", [(0.15, 0.284, 1), (0.15, 0.294, 1), (0.125, 0.298, 1), (0.05, 0.29, 1)], 0, -0.13, sz=0.62, n=24,
            bevel=0)
    for i in range(9):
        # type bars fanned in the basket
        a = PI * (0.1 + 0.8 * i / 8)
        b.tube("grey4", (0.03 * math.cos(a), 0.293, -0.17 + 0.03 * math.sin(a)),
                (0.125 * math.cos(a), 0.303, -0.15 + 0.1 * math.sin(a)), 0.0075, n=3, caps=(False, False))
    for s in (-1, 1):
        b.turn("ink3", [(0.085, 0.28, 1), (0.085, 0.305, 1), (0.07, 0.312, 1), (0.0, 0.312)], s * 0.28, -0.13, n=18,
                caps=(False, False), bevel=0)
        b.turn("grey4", [(0.018, 0.31, 1), (0.014, 0.325, 1)], s * 0.28, -0.13, n=10, caps=(False, True))
    b.cube("grey4", 0.16, 0.016, 0.004, 0, 0.235, 0.0, rot=(-0.35, 0, 0), omit="B", bevel=0)
    for r in range(4):
        count = 9 if r == 0 else 10
        for i in range(count):
            x = -0.315 + i * 0.07 + (r % 2) * 0.018 + (r == 0) * 0.035
            y, z = 0.132 + r * 0.036, 0.265 - r * 0.077
            b.lathe("ink1", (x, 0.11, z - 0.02), (x, y, z), [(0.006, 0), (0.006,
                    math.dist((0.11, z - 0.02), (y, z)))], n=3, caps=(False, False))
            b.lathe("grey5", (x, y, z), (x, y + 0.013, z + 0.002), [(0.026, 0, 1), (0.028, 0.006, 1),
                    (0.021, 0.013, 1)], n=8, caps=(False, True), bevel=0)
            red = (i, r) in ((0, 1), (9, 2))
            b.lathe("red4" if red else "ink4", (x, y + 0.0138, z + 0.002), (x, y + 1, z + 0.15),
                    [(0.0165, 0, 1), (0.016, 0.0004, 1)], n=8, caps=(False, True), bevel=0)
    b.pillow("grey5", (0, 0.118, 0.335), (0.4, 0.022, 0.036), 0.01, seg=2, grid=1)
    # carriage: rail, platen with its knobs, paper bail
    b.cube("ink3", 0.84, 0.05, 0.09, 0, 0.275, -0.29, bevel=0.012)
    b.lathe("ink1", (-0.41, 0.335, -0.265), (0.41, 0.335, -0.265), [(0.05, 0, 1), (0.056, 0.005, 1),
            (0.056, 0.815, 1), (0.05, 0.82, 1)], n=18, bevel=0)
    for s in (-1, 1):
        b.shell("grey4", [(0.28, 0.012, 0.055, s * 0.42, -0.275), (0.385, 0.012, 0.045, s * 0.42, -0.275)],
                corner=0.01, k=2, bevel=0.008)
        b.lathe("ink3", (s * 0.43, 0.335, -0.265), (s * 0.475, 0.335, -0.265),
                [(0.02, 0, 1), (0.02, 0.008, 1), (0.044, 0.012, 1), (0.046, 0.034, 1), (0.034, 0.045, 1)], n=14,
                bevel=0)
    b.tube("grey4", (-0.4, 0.4, -0.235), (0.4, 0.4, -0.235), 0.01, caps=(False, False))
    for s in (-1, 1):
        b.tube("grey4", (s * 0.4, 0.34, -0.25), (s * 0.4, 0.4, -0.235), 0.01)
        b.tube("ink1", (s * 0.13 - 0.02, 0.4, -0.235), (s * 0.13 + 0.02, 0.4, -0.235), 0.014)
    b.curve("grey4", [(-0.425, 0.37, -0.25), (-0.44, 0.4, -0.2), (-0.45, 0.415, -0.14), (-0.452, 0.42, -0.08)],
            [0.011, 0.01, 0.011, 0.015], n=8, flat=0.6, ends=0.6)
    # the sheet curls up over the roller and back
    page = spline([(-0.205, 0.345), (-0.212, 0.375), (-0.245, 0.405), (-0.28, 0.44), (-0.315, 0.475), (-0.36, 0.5)], 4)
    b.sheet("two:grey6", [[(x, y, z) for x in (-0.23, 0.23)] for z, y in page], 70.0)
    for i, (u, w) in enumerate(((7, 0.26), (9, 0.34), (11, 0.3), (13, 0.34), (15, 0.2))):
        (z0, y0), (z1, y1) = page[u], page[u + 1]
        n = norm((0, z0 - z1, y1 - y0))
        off = lambda z, y, t: (y + n[1] * 0.003 + (y1 - y0) * t, z + n[2] * 0.003 + (z1 - z0) * t)
        (ya, za), (yb, zb) = off(z0, y0, 0.1), off(z0, y0, 0.75)
        b.quad("grey3", (-0.18, ya, za), (-0.18 + w, ya, za), (-0.18 + w, yb, zb), (-0.18, yb, zb))


@remade
def rotaryPhone(b):
    b.grain = 1.4
    k = 0.92
    b.shell("ink3", [(0, 0.255, 0.235 * k, 0, 0, 0.07), (0.012, 0.27, 0.25 * k, 0, 0, 0.08),
            (0.04, 0.268, 0.246 * k, 0, 0, 0.08), (0.075, 0.245, 0.215 * k, 0, -0.012, 0.08),
                     (0.13, 0.212, 0.16 * k, 0, -0.035, 0.07), (0.18, 0.188, 0.125 * k, 0, -0.05, 0.06),
                     (0.215, 0.175, 0.11 * k, 0, -0.055, 0.05), (0.228, 0.15, 0.09 * k, 0, -0.055, 0.04)],
            k=4, curve=True, bevel=0.006)
    # dial on the slope: plate, white ring of figures, finger wheel
    c, n = (0, 0.103, 0.13), norm((0, 0.74, 0.67))
    at = lambda h: add3(c, scale3(n, h))
    b.lathe("brass2", at(-0.02), at(0.05), [(0.13, 0, 1), (0.13, 0.042), (0.122, 0.05, 1)], n=32)
    b.lathe("grey5", at(0.03), at(0.05), [(0.117, 0, 1), (0.117, 0.0225, 1)], n=32, bevel=0, caps=(False, True))
    b.lathe("brass2", at(0.0525), at(0.066), [(0.112, 0, 1), (0.112, 0.006), (0.104, 0.01, 1), (0.048, 0.0125, 1)],
            n=32, bevel=0.002)
    u, v = (1, 0, 0), cross(n, (1, 0, 0))
    for i in range(10):
        a = TAU * (i + 1.2) / 12
        p = add3(at(0.0642), add3(scale3(u, 0.079 * math.cos(a)), scale3(v, 0.079 * math.sin(a))))
        b.lathe("ink1", p, add3(p, n), [(0.0165, 0, 1), (0.016, 0.0006, 1)], n=12, caps=(False, True), bevel=0)
    b.lathe("grey5", at(0.06), at(0.07), [(0.046, 0, 1), (0.044, 0.01, 1)], n=20, bevel=0.003)
    b.lathe("brass2", at(0.0702), at(0.071), [(0.014, 0, 1), (0.013, 0.0006, 1)], n=10, caps=(False, True), bevel=0)
    a = TAU * 0.35 / 12
    p = add3(at(0.066), add3(scale3(u, 0.1 * math.cos(-a)), scale3(v, 0.1 * math.sin(-a))))
    b.curve("brass2", [add3(p, scale3(u, 0.03)), add3(p, scale3(n, 0.01)), add3(p, scale3(u, -0.035))], 0.006, n=6)
    # cradle and handset
    for s in (-1, 1):
        b.shell("ink3", [(0.205, 0.035, 0.05, s * 0.125, -0.055), (0.245, 0.028, 0.045, s * 0.13, -0.055)],
                corner=0.02, k=3, bevel=0.01)
        for z in (-0.035, 0.035):
            b.curve("ink3", [(s * 0.13, 0.235, -0.055 + z), (s * 0.13, 0.262, -0.055 + z * 1.15),
                    (s * 0.13, 0.285, -0.055 + z * 1.5)], 0.011, n=8, ends=0.7)
    b.push(0, 0.288, -0.055)
    handset(b, "ink2", 0.43, 0.029)
    b.pop()
    coil(b, "ink1", [(-0.235, 0.24, -0.055), (-0.262, 0.17, -0.03), (-0.272, 0.08, 0.01), (-0.262, 0.022, 0.06),
            (-0.235, 0.02, 0.12), (-0.19, 0.02, 0.15)], 0.0115, 0.0055, 13)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.turn("ink1", [(0.018, -0.006, 1), (0.02, 0.006, 1)], sx * 0.2, sz * 0.17, n=10, caps=(True, False))


@remade
def deskPhone(b):
    side = fillet([(0.25, 0.0), (0.246, 0.055), (0.19, 0.07), (-0.16, 0.148), (-0.235, 0.15), (-0.25, 0.1),
            (-0.25, 0.0)], 0.03, 3)
    b.push(0, 0, 0, ry=-PI / 2)
    b.extrude("ink4", side, -0.3, 0.3, bevel=0.016, seg=2)
    b.pop()
    tilt = 0.219
    deck = lambda z: 0.07 + (0.19 - z) * 0.2229
    b.push(-0.19, deck(0) + 0.002, 0, rx=tilt)
    b.cube("ink2", 0.17, 0.012, 0.42, 0, 0, -0.01, omit="D", bevel=0.006)
    b.push(0, 0.078, -0.005, ry=PI / 2)
    handset(b, "ink2", 0.42, 0.032)
    b.pop()
    b.pop()
    for r in range(4):
        for i in range(3):
            z = 0.145 - r * 0.07
            b.push(0.02 + i * 0.075, deck(z), z, rx=tilt)
            b.cube("grey5", 0.056, 0.017, 0.044, 0, 0, 0, omit="D", bevel=0.008)
            b.cube("ink4", 0.02, 0.001, 0.02, 0, 0.0175, 0, omit="DFRBL", bevel=0)
            b.pop()
    for i in range(3):
        z = 0.145 - i * 0.07
        b.push(0.248, deck(z), z, rx=tilt)
        b.cube("grey5" if i else "red4", 0.04, 0.012, 0.03, 0, 0, 0, omit="D", bevel=0.006)
        b.pop()
    b.push(0.11, deck(-0.155) + 0.002, -0.155, rx=tilt)
    b.cube("ink2", 0.3, 0.012, 0.085, 0, -0.004, 0, omit="D", bevel=0.005)
    b.cube("glow:blue4:1.0", 0.24, 0.004, 0.055, 0, 0.0075, 0, omit="D", bevel=0)
    b.pop()
    coil(b, "ink2", [(-0.21, 0.1, 0.22), (-0.25, 0.06, 0.262), (-0.3, 0.018, 0.25), (-0.312, 0.016, 0.15),
            (-0.312, 0.016, 0.06)], 0.01, 0.0055, 11)


@remade
def computerCRT(b):
    b.turn("grey4", [(0.235, 0, 1), (0.24, 0.014), (0.2, 0.045, 1)], 0, -0.1, sz=0.86)
    b.turn("grey3", [(0.12, 0.04, 1), (0.1, 0.08), (0.12, 0.14, 1)], 0, -0.1, caps=(False, False))
    # bezel, and the tube tapering away behind it
    b.extrude("grey5", rounded_rect(0, 0.54, 1.0, 0.82, 0.045, 4), -0.13, 0.17, bevel=0.025, seg=3)
    back = []
    for z, hw, y0, y1, r in ((-0.12, 0.455, 0.165, 0.915, 0.05), (-0.2, 0.44, 0.18, 0.89, 0.07),
            (-0.38, 0.33, 0.23, 0.77, 0.08), (-0.45, 0.3, 0.25, 0.73, 0.07)):
        back.append([(x, y, z) for x, y in rounded_rect(0, (y0 + y1) / 2, hw * 2, y1 - y0, r, 4)])
    b._skin("grey4", back[::-1], (True, False))
    for i in range(4):
        b.cube("grey3", 0.44, 0.02, 0.014, 0, 0.83 - i * 0.045, -0.22 - i * 0.034, omit="F", bevel=0)
    # a sunken mask, then the bulging glass
    b.extrude("ink2", rounded_rect(0, 0.575, 0.84, 0.62, 0.05, 4), 0.14, 0.18, bevel=0.008, back=False)
    glass = []
    for j in range(7):
        v = j / 3 - 1
        row = []
        for i in range(9):
            u = i / 4 - 1
            soft = 1 - 0.018 * (u * u * v * v)
            row.append((0.375 * u * soft * (1 - 0.01 * v * v), 0.575 + 0.265 * v * soft * (1 - 0.015 * u * u),
                    0.1825 + 0.014 * (1 - u * u) * (1 - v * v)))
        glass.append(row)
    b.sheet("glow:blue1:1.4", glass)
    for i in range(7):
        wide = (0.46, 0.3, 0.52, 0.22, 0.38, 0.5, 0.12)[i]
        y = 0.755 - i * 0.055
        bulge = 0.014 * (1 - ((y - 0.575) / 0.265) ** 2)
        xs = [-0.3, *(x for x in (-0.15, 0.0, 0.15) if x < -0.3 + wide - 0.02), -0.3 + wide]
        b.sheet("glow:blue4:1.0", [[(x, yy, 0.1845 + bulge * (1 - (x / 0.375) ** 2)) for x in xs] for yy in (y,
                y + 0.018)])
    b.cube("ink2", 0.3, 0.03, 0.006, -0.28, 0.195, 0.168, omit="B", bevel=0)
    b.lathe("glow:green5:1.6", (0.41, 0.205, 0.165), (0.41, 0.205, 0.176), [(0.013, 0, 1), (0.01, 0.01, 1)], n=10,
            caps=(False, True), bevel=0)
    for x in (0.28, 0.34):
        b.lathe("grey4", (x, 0.205, 0.165), (x, 0.205, 0.18), [(0.018, 0, 1), (0.016, 0.014, 1)], n=12,
                caps=(False, True))
    # keyboard
    b.push(0, 0, 0.34, rx=0.06)
    b.shell("grey4", [(0.004, 0.4, 0.095), (0.014, 0.41, 0.105), (0.036, 0.41, 0.105), (0.042, 0.4, 0.096)],
            corner=0.02, k=3, bevel=0.005)
    for r in range(4):
        keys = [0.05] * 13 if r < 3 else [0.06, 0.05, 0.05, 0.29, 0.05, 0.05, 0.1]
        x = -0.375 + (r % 2) * 0.008
        for w in keys:
            b.taper("grey5", 0.04, 0.056, w - 0.006, 0.041, w - 0.014, 0.033, x0=x + w / 2, z0=-0.068 + r * 0.045,
                    omit="D")
            x += w + 0.005
    b.pop()
    b.curve("grey3", [(0.3, 0.03, 0.25), (0.34, 0.012, 0.18), (0.3, 0.01, 0.05), (0.2, 0.01, -0.1)], 0.009, n=6)


# -- tea and the bazaar ------------------------------------------------------


@remade
def teapot(b):
    b.grain = 0.5
    b.turn("brass2", [(0.07, 0, 1), (0.092, 0.004), (0.09, 0.014), (0.074, 0.024, 1), (0.116, 0.04), (0.152, 0.078),
            (0.163, 0.12), (0.15, 0.168), (0.115, 0.212), (0.084, 0.236), (0.082, 0.25, 1)], n=32, bevel=0.004)
    b.turn("brass1", [(0.088, 0.246, 1), (0.09, 0.256, 1), (0.076, 0.268), (0.05, 0.281), (0.026, 0.29, 1),
            (0.014, 0.294, 1)], n=28, caps=(False, False), bevel=0.003)
    b.turn("brass3", [(0.012, 0.29), (0.012, 0.3), (0.026, 0.314), (0.029, 0.328), (0.018, 0.345), (0, 0.35)], n=14)
    b.curve("brass2", [(0.11, 0.07, 0), (0.165, 0.092, 0), (0.198, 0.145, 0), (0.212, 0.2, 0), (0.25, 0.243, 0)],
            [0.046, 0.036, 0.024, 0.019, 0.014], n=14)
    b.ball("brass0", (0.2515, 0.2445, 0), (0.008, 0.008, 0.009), fine=8)
    b.curve("brass1", [(-0.12, 0.205, 0), (-0.158, 0.236, 0), (-0.205, 0.226, 0), (-0.226, 0.17, 0), (-0.21, 0.11, 0),
            (-0.17, 0.075, 0), (-0.138, 0.072, 0)], [0.012, 0.013, 0.015, 0.017, 0.015, 0.012, 0.012], n=10)
    for y, r in ((0.103, 0.1625), (0.139, 0.1635)):
        b.ring("brass0", (0, y, 0), r - 0.002, 0.007, axis="y")


@remade
def teaGlass(b):
    b.grain = 0.5
    b.turn("brass2", [(0.04, 0, 1), (0.046, 0.003), (0.066, 0.012), (0.07, 0.018, 1), (0.064, 0.017), (0.045, 0.009),
            (0, 0.008)], n=28, caps=(True, False), bevel=0.002)
    b.turn("red4", [(0.026, 0.01, 1), (0.034, 0.018), (0.0445, 0.05), (0.04, 0.077), (0.032, 0.098), (0.036, 0.13),
            (0.046, 0.172, 1)], n=20, bevel=0.002, caps=(False, False))
    b.turn("red3", [(0.044, 0.171, 1), (0.043, 0.172, 1)], n=20, bevel=0)
    b.turn("blue5", [(0.046, 0.17, 1), (0.053, 0.2), (0.057, 0.219, 1), (0.054, 0.22, 1), (0.05, 0.2),
            (0.043, 0.172, 1)], n=20, bevel=0, caps=(False, False))
    b.turn("blue5", [(0.024, 0.008, 1), (0.03, 0.012), (0.028, 0.018, 1)], n=16, bevel=0, caps=(False, False))
    # light down one side of the glass
    b.sheet("blue5", [[(r * math.sin(a), y, r * math.cos(a)) for a in (-0.62 - w, -0.62 + w)] for y, r,
            w in ((0.03, 0.0412, 0.02), (0.05, 0.0455, 0.07), (0.072, 0.0424, 0.02))])
    b.plank("brass2", [(0.05, 0.02, 0.035), (0.03, 0.021, 0.05), (-0.01, 0.021, 0.058)], 0.008, 0.003, bevel=0)


@remade
def teaCup(b):
    b.grain = 0.5
    b.turn("grey5", [(0.05, 0, 1), (0.054, 0.005), (0.09, 0.016), (0.1, 0.022, 1), (0.092, 0.021), (0.055, 0.011),
            (0, 0.01)], n=32, caps=(True, False), bevel=0.002)
    b.turn("grey6", [(0.03, 0.01, 1), (0.034, 0.02, 1), (0.05, 0.035), (0.063, 0.065), (0.068, 0.1),
            (0.073, 0.139, 1), (0.069, 0.14, 1), (0.064, 0.105), (0.06, 0.08, 1)], n=28, bevel=0, caps=(False, False))
    b.turn("wood3", [(0.064, 0.112, 1), (0.063, 0.1125, 1)], n=28, bevel=0, caps=(False, True))
    b.curve("grey6", [(0.066, 0.118, 0), (0.088, 0.122, 0), (0.1, 0.1, 0), (0.088, 0.072, 0), (0.063, 0.062, 0)],
            [0.008, 0.007, 0.0075, 0.007, 0.008], n=8, flat=0.8)


@remade
def samovar(b):
    b.grain = 1.6
    b.shell("brass0", [(0.02, 0.2, 0.2), (0.032, 0.21, 0.21), (0.06, 0.21, 0.21), (0.075, 0.18, 0.18)], corner=0.03,
            k=3, bevel=0.006)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.ball("brass0", (sx * 0.165, 0.018, sz * 0.165), (0.03, 0.02, 0.03), fine=12)
    b.turn("brass1", [(0.172, 0.07, 1), (0.165, 0.084), (0.11, 0.115), (0.095, 0.15), (0.125, 0.185), (0.14, 0.2, 1)],
            n=28, caps=(False, False))
    # a fluted bowl under the urn
    n = 48
    rows = []
    for y, r, depth in ((0.19, 0.13, 0.0), (0.205, 0.165, 0.005), (0.235, 0.208, 0.009), (0.27, 0.233, 0.01),
            (0.3, 0.243, 0.006), (0.312, 0.246, 0.0)):
        rows.append([((r - depth * (1 + math.cos(16 * TAU * i / n))) * math.sin(TAU * i / n), y,
                (r - depth * (1 + math.cos(16 * TAU * i / n))) * math.cos(TAU * i / n)) for i in range(n)])
    b._skin("brass2", rows, (True, False), shade=60.0)
    b.turn("brass2", [(0.246, 0.31), (0.252, 0.36), (0.253, 0.44), (0.248, 0.53), (0.232, 0.58), (0.195, 0.628),
            (0.168, 0.655), (0.17, 0.672, 1), (0.192, 0.684), (0.192, 0.7, 1)], n=36, caps=(False, True))
    for y in (0.325, 0.535):
        b.turn("brass3", [(0.25, y - 0.012, 1), (0.259, y - 0.006), (0.259, y + 0.01), (0.248, y + 0.016, 1)], n=36,
                caps=(False, False), bevel=0)
    b.turn("brass1", [(0.115, 0.695, 1), (0.11, 0.72), (0.082, 0.76), (0.072, 0.8), (0.08, 0.825, 1)], n=24,
            caps=(False, False))
    b.turn("brass3", [(0.07, 0.82, 1), (0.105, 0.835), (0.13, 0.87), (0.132, 0.9, 1), (0.115, 0.905, 1), (0.06, 0.93),
            (0.022, 0.94, 1)], n=28, bevel=0.004)
    b.turn("wood2", [(0.014, 0.935), (0.03, 0.955), (0.034, 0.972), (0.022, 0.994), (0, 1.0)], n=14)
    for sx in (-1, 1):
        b.curve("brass1", [(sx * 0.225, 0.585, 0), (sx * 0.262, 0.6, 0), (sx * 0.29, 0.555, 0), (sx * 0.29, 0.4, 0),
                (sx * 0.268, 0.35, 0), (sx * 0.235, 0.36, 0)], 0.0125, n=8)
        b.lathe("wood2", (sx * 0.29, 0.4, 0), (sx * 0.29, 0.55, 0), [(0.014, 0, 1), (0.022, 0.03), (0.024, 0.075),
                (0.022, 0.12), (0.014, 0.15, 1)], n=12)
        b.lathe("brass1", (sx * 0.22, 0.59, 0), (sx * 0.24, 0.59, 0), [(0.032, 0, 1), (0.03, 0.02, 1)], n=12)
    # tap with its key
    b.lathe("brass1", (0, 0.335, 0.225), (0, 0.335, 0.268), [(0.045, 0, 1), (0.042, 0.02, 1), (0.024, 0.03),
            (0.022, 0.043, 1)], n=16)
    b.curve("brass1", [(0, 0.335, 0.25), (0, 0.335, 0.285), (0, 0.325, 0.303), (0, 0.285, 0.305)],
            [0.018, 0.021, 0.019, 0.016], n=10)
    b.turn("brass1", [(0.018, 0.34, 1), (0.02, 0.362, 1), (0.01, 0.372)], 0, 0.277, n=12)
    b.capsule("wood2", (-0.042, 0.378, 0.277), (0.042, 0.378, 0.277), 0.0125, n=10)
    # the maker's medals
    for x, y in ((-0.055, 0.475), (0.0, 0.485), (0.055, 0.475)):
        a = math.asin(x / 0.25)
        p = (0.25 * math.sin(a), y, 0.25 * math.cos(a))
        b.lathe("brass3", p, add3(p, (math.sin(a), 0, math.cos(a))), [(0.024, 0, 1), (0.022, 0.006, 1),
                (0.016, 0.004, 1)], n=14, caps=(False, True), bevel=0)


@remade
def hangingLantern(b):
    b.grain = 1.8
    for i in range(4):
        # links, turn and turn about
        c = (0, 1.158 - i * 0.068, 0)
        pts = []
        for k in range(14):
            a = TAU * k / 14
            u, v = 0.026 * math.cos(a), 0.042 * math.sin(a)
            pts.append((u, c[1] + v, 0) if i % 2 else (0, c[1] + v, u))
        b.sweep("brass0", pts, 0.0085, n=6, closed=True)
    b.turn("brass1", [(0.296, 0.715, 1), (0.306, 0.722), (0.306, 0.742, 1), (0.276, 0.76), (0.235, 0.795),
            (0.19, 0.83), (0.12, 0.855), (0.07, 0.885), (0.045, 0.925, 1), (0.05, 0.932), (0.02, 0.945),
            (0.018, 0.955, 1)], n=36, bevel=0.005)
    bowl = [(0.15, 0.235), (0.222, 0.3), (0.268, 0.38), (0.283, 0.46), (0.276, 0.55), (0.258, 0.65), (0.248, 0.725)]
    b.turn("glow:wood7:1.9", bowl, n=32, caps=(False, False))
    ribs = 8
    fine = thin_out(spline(bowl, 5), 0.004)
    for i in range(ribs):
        a = PI / ribs + TAU * i / ribs
        s, c = math.sin(a), math.cos(a)
        b.sweep("brass0", [((r + 0.005) * s, y, (r + 0.005) * c) for r, y in fine], 0.014, n=5, caps=(False, False))
        # a pointed arch in each bay, and a star over it
        mid = a + PI / ribs
        arch = [(-0.24, 0.5), (-0.24, 0.585), (-0.15, 0.645), (0, 0.69), (0.15, 0.645), (0.24, 0.585), (0.24, 0.5)]
        pts = []
        for u, y in spline(arch, 2):
            k = max(0, min(len(fine) - 2, sum(q[1] < y for q in fine) - 1))
            (r0, y0), (r1, y1) = fine[k], fine[k + 1]
            r = r0 + (r1 - r0) * (y - y0) / (y1 - y0) + 0.006
            pts.append((r * math.sin(mid + u), y, r * math.cos(mid + u)))
        b.sweep("brass0", pts, 0.0085, n=4, caps=(False, False))
    for y, r, t in ((0.475, 0.285, 0.017), (0.505, 0.286, 0.007)):
        b.ring("brass1", (0, y, 0), r, t, axis="y")
    b.turn("brass1", [(0.02, 0.085, 1), (0.05, 0.1), (0.07, 0.14), (0.1, 0.18), (0.16, 0.215), (0.18, 0.235),
            (0.176, 0.25, 1)], n=32, bevel=0.004)
    b.turn("red4", [(0.0, 0), (0.03, 0.012), (0.056, 0.045), (0.05, 0.08), (0.02, 0.1)], n=18)


def lump(b, mat, c, r, rnd):
    """An uneven coal or stone."""
    rows = []
    n = 7
    for k, (h, q) in enumerate(((-1, 0), (-0.5, 0.85), (0.35, 0.92), (0.85, 0.45), (1, 0))):
        if q == 0:
            rows.append([(c[0], c[1] + h * r[1], c[2])])
            continue
        off = rnd.uniform(0, 1)
        rows.append([(c[0] + r[0] * q * rnd.uniform(0.8, 1.1) * math.sin(TAU * (i + off) / n),
                c[1] + h * r[1] * rnd.uniform(0.85, 1.05),
                      c[2] + r[2] * q * rnd.uniform(0.8, 1.1) * math.cos(TAU * (i + off) / n)) for i in range(n)])
    b._skin(mat, rows, shade=42.0)


@remade
def brazier(b):
    for i in range(3):
        a = TAU * i / 3
        s, c = math.sin(a), math.cos(a)
        b.curve("wood4", [(0.25 * s, 0.4, 0.25 * c), (0.3 * s, 0.3, 0.3 * c), (0.27 * s, 0.16, 0.27 * c),
                (0.32 * s, 0.05, 0.32 * c), (0.4 * s, 0.022, 0.4 * c)],
                [0.045, 0.045, 0.03, 0.028, 0.03], n=10, ends=0.7)
    b.ring("wood4", (0, 0.17, 0), 0.262, 0.016, axis="y")
    b.turn("wood5", [(0.1, 0.285, 1), (0.18, 0.3), (0.28, 0.35), (0.35, 0.43), (0.395, 0.53), (0.42, 0.59, 1)], n=40,
            caps=(True, False))
    b.turn("wood6", [(0.405, 0.578, 1), (0.44, 0.585), (0.452, 0.605), (0.445, 0.622), (0.415, 0.625, 1),
            (0.4, 0.58, 1)], n=40, caps=(False, False), bevel=0.004)
    b.ring("wood6", (0, 0.455, 0), 0.366, 0.012, axis="y")
    b.turn("ink2", [(0.41, 0.58, 1), (0.25, 0.598), (0, 0.605)], n=28, caps=(False, False))
    rnd, own = random.Random(5), random.Random(6)
    for _ in range(16):
        x, z = rnd.uniform(-0.27, 0.27), rnd.uniform(-0.27, 0.27)
        hot = rnd.random()
        mat = "glow:red5:2.4" if hot > 0.6 else ("glow:red4:1.6" if hot > 0.35 else "ink3")
        rnd.uniform(0, 3)
        lump(b, mat, (x, 0.612 + hot * 0.02, z), (0.066, 0.04 + hot * 0.022, 0.06), own)
    for sx in (-1, 1):
        b.curve("wood6", [(sx * 0.438, 0.61, -0.085), (sx * 0.446, 0.665, -0.075), (sx * 0.448, 0.69, 0),
                (sx * 0.446, 0.665, 0.075), (sx * 0.438, 0.61, 0.085)], 0.013, n=8)


@remade
def rugRoll(b):
    bands = [(0.0, "red2"), (0.2, "brass1"), (0.3, "red3"), (0.55, "blue1"), (0.66, "grey5"), (0.74, "red3"),
             (1.25, "blue1"), (1.36, "brass1"), (1.46, "red2"), (1.72, "brass2"), (1.82, "red3"), (1.96, None)]
    n = 36
    # the free edge of the rug stands a little proud all the way down
    wrap = lambda a: 0.235 - 0.02 * ((a / TAU + 0.62) % 1.0)
    rows, inks = [], []
    for y, ink in bands:
        rows.append([(wrap(TAU * i / n) * math.sin(TAU * i / n), y,
                wrap(TAU * i / n) * math.cos(TAU * i / n)) for i in range(n)])
        inks += [ink] * n
    b._skin(inks[: n * (len(bands) - 1)], rows)
    # small lozenges woven into the plain field
    for k in range(9):
        a = TAU * k / 9 + 0.2
        for y, ink, h in ((0.995, "brass2", 0.085), (0.995, "blue1", 0.05)):
            r = 0.237 if h > 0.06 else 0.2385
            w = h * 2.1
            b.mesh(ink, [((r + 0.001) * math.sin(a + u * w), y + v * h, (r + 0.001) * math.cos(a + u * w)) for u,
                    v in ((0, -1), (1, 0), (0, 1), (-1, 0))], [(0, 1, 2, 3)])
    b.turn("red1", [(0.222, 1.952, 1), (0.22, 1.953, 1)], n=28, bevel=0, caps=(False, True))
    # the coil seen on end
    turns, steps = 4, 72
    inner, outer = [], []
    for i in range(steps + 1):
        a = TAU * turns * i / steps
        r = 0.035 + 0.19 * i / steps
        inner.append((r * math.sin(a), 1.975, r * math.cos(a)))
        outer.append(((r + 0.027) * math.sin(a), 1.975, (r + 0.027) * math.cos(a)))
    faces = [(i, steps + 1 + i, steps + 2 + i, i + 1) for i in range(steps)]
    b.mesh(["brass1" if (i // 18) % 2 else "red2" for i in range(steps)], inner + outer, faces)
    low = [(x, 1.93, z) for x, _, z in outer]
    b.mesh("red2", outer + low, [(i, steps + 1 + i, steps + 2 + i, i + 1) for i in range(steps)])
    for i in range(30):
        a = TAU * i / 30
        s, c = math.sin(a), math.cos(a)
        t = (0.012 * c, 0, -0.012 * s)
        p, q = (0.226 * s, 1.93, 0.226 * c), (0.24 * s, 2.0, 0.24 * c)
        b.mesh("two:grey5", [sub3(p, t), add3(p, t), add3(q, scale3(t, 0.5)), sub3(q, scale3(t, 0.5))], [(0, 1, 2, 3)])
    for y in (0.45, 1.55):
        b.sweep("grey5", [((wrap(a) + 0.005) * math.sin(a), y,
                (wrap(a) + 0.005) * math.cos(a)) for a in (TAU * i / n for i in range(n))], 0.011, n=6, closed=True)
    b.curve("grey5", [(0.02, 0.45, 0.235), (0.05, 0.36, 0.24), (0.03, 0.27, 0.236)], 0.01, n=6)


@remade
def crate(b):
    b.cube("wood3", 0.86, 0.69, 0.86, 0, 0.05, 0, omit="D", bevel=0)
    for s in (-1, 1):
        for i in range(5):
            # boards with a shadow gap between them
            y = 0.1 + i * 0.123
            b.cube("wood3", 0.8, 0.113, 0.03, 0, y, s * 0.437, omit="FLR" if s < 0 else "BLR", bevel=0.01)
            b.cube("wood3", 0.03, 0.113, 0.8, s * 0.437, y, 0, omit=("R" if s < 0 else "L") + "FB", bevel=0.01)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.cube("wood5", 0.11, 0.8, 0.11, sx * 0.445, 0, sz * 0.445, bevel=0.014)
    for y in (0.04, 0.655):
        for s in (-1, 1):
            b.cube("wood4", 0.79, 0.12, 0.055, 0, y, s * 0.465, omit="LR", bevel=0.012)
            b.cube("wood4", 0.055, 0.12, 0.79, s * 0.465, y, 0, omit="FB", bevel=0.012)
    b.bar("wood4", (-0.37, 0.16, 0.463), (0.37, 0.66, 0.463), 0.095, 0.034, bevel=0.009)
    for i in range(5):
        b.cube("wood4", 0.158, 0.03, 0.87, -0.332 + i * 0.166, 0.752, 0, omit="D", bevel=0.01)
    for sx in (-1, 1):
        for y in (0.1, 0.715):
            b.lathe("wood3", (sx * 0.445, y, 0.498), (sx * 0.445, y, 0.506), [(0.014, 0, 1), (0.01, 0.006, 1)], n=8,
                    caps=(False, True), bevel=0)
    # a shipping label, one corner lifting
    b.sheet("two:grey5", [[(x, y, 0.492 + (0.018 if x > 0.25 and y > 0.3 else 0)) for x in (0.02, 0.1, 0.2,
            0.28)] for y in (0.17, 0.25, 0.33)])
    for i in range(3):
        b.quad("wood3", (0.05, 0.285 - i * 0.035, 0.496), (0.2 - (i == 2) * 0.05, 0.285 - i * 0.035, 0.496),
                (0.2 - (i == 2) * 0.05, 0.302 - i * 0.035, 0.496), (0.05, 0.302 - i * 0.035, 0.496))


@remade
def suitcase(b):
    b.extrude("wood4", rounded_rect(0, 0.36, 1.07, 0.68, 0.07), -0.18, 0.18, bevel=0.026, seg=2)
    b.extrude("wood3", rounded_rect(0, 0.36, 1.085, 0.694, 0.075), -0.012, 0.012, bevel=0.005)
    for s in (-1, 1):
        b.sweep("wood3", [(x, y, s * 0.1805) for x, y in rounded_rect(0, 0.36, 0.94, 0.55, 0.05, 3)], 0.009, n=4,
                closed=True)
    for x in (-0.32, 0.32):
        # strap all the way round
        loop = fillet([(0.362, 0.19), (0.362 - 0.69, 0.19), (0.362 - 0.69, -0.19), (0.362, -0.19)], 0.03, 3,
                closed=True)
        ring = [(z, y) for y, z in loop]
        outer = [[(x + side, 0.345 + 0.0 + y, z) for side in (-0.048, 0.048)] for z, y in ring]
        outer.append(outer[0])
        b.sheet("wood2", outer[::-1], 50.0)
        b.cube("brass2", 0.13, 0.1, 0.014, x, 0.43, 0.196, omit="B", bevel=0.006)
        b.cube("wood2", 0.085, 0.056, 0.006, x, 0.452, 0.209, omit="B", bevel=0)
        b.tube("brass2", (x, 0.44, 0.214), (x, 0.52, 0.214), 0.006, n=6)
        b.cube("wood2", 0.085, 0.022, 0.014, x, 0.35, 0.196, omit="B", bevel=0.005)
    for sx in (-1, 1):
        for sy in (-1, 1):
            # a leather cap moulded over each corner
            b.pillow("wood6", (sx * 0.476, 0.36 + sy * 0.285, 0), (0.135, 0.125, 0.385), 0.045, seg=2, grid=1)
    b.curve("wood2", [(-0.15, 0.705, 0), (-0.13, 0.755, 0), (-0.07, 0.775, 0), (0.07, 0.775, 0), (0.13, 0.755, 0),
            (0.15, 0.705, 0)], [0.016, 0.018, 0.024, 0.024, 0.018, 0.016], n=10)
    for s in (-1, 1):
        b.lathe("brass2", (s * 0.15 - 0.03, 0.707, 0), (s * 0.15 + 0.03, 0.707, 0), [(0.022, 0, 1), (0.022, 0.06, 1)],
                n=10)
    b.push(0.06, 0.25, 0.1835, rz=0.16)
    b.extrude("red3", rounded_rect(0, 0, 0.2, 0.14, 0.012, 2), 0, 0.003, bevel=0, back=False)
    b.quad("blue4", (-0.085, -0.02, 0.0045), (0.085, -0.02, 0.0045), (0.085, 0.015, 0.0045), (-0.085, 0.015, 0.0045))
    b.pop()
    b.push(-0.14, 0.33, 0.1825, rz=-0.2)
    b.turn_face("blue4", 0, 0, 0.003, 0.07)
    b.turn_face("wood2", 0, 0, 0.0045, 0.055)
    b.turn_face("blue4", 0, 0, 0.006, 0.043)
    b.pop()


@remade
def briefcase(b):
    """A lawyer's satchel: soft gusseted body, a flap with two straps."""
    b.extrude("wood2", rounded_rect(0, 0.262, 0.88, 0.524, 0.055), -0.1, 0.1, bevel=0.024, seg=2)
    for z in (-0.045, 0.0, 0.045):
        b.sweep("wood1", [(x, y, z) for x, y in rounded_rect(0, 0.262, 0.884, 0.528, 0.058)], 0.0085, n=4, closed=True)
    flap = [*[(x, y) for x, y in arc2(-0.35, 0.25, 0.07, PI, PI * 1.5, 4)], *arc2(0.35, 0.25, 0.07, PI * 1.5, TAU, 4),
            (0.42, 0.52), (-0.42, 0.52)]
    b.extrude("wood3", flap, 0.095, 0.118, bevel=0.008, back=False)
    b.sweep("wood2", [(x * 0.94, 0.5 if y > 0.5 else 0.2 + (y - 0.18) * 0.9, 0.118) for x, y in flap], 0.008, n=4,
            closed=True)
    b.plank("wood3", [(0, 0.5, 0.108), (0, 0.535, 0.085), (0, 0.545, 0.04), (0, 0.545, -0.06), (0, 0.53, -0.095),
            (0, 0.44, -0.105)], 0.84, 0.018, up=(1, 0, 0), bevel=0.006)
    for x in (-0.26, 0.26):
        b.plank("wood2", [(x, 0.5, 0.122), (x, 0.3, 0.125), (x, 0.12, 0.118)], 0.06, 0.014, up=(1, 0, 0), bevel=0.005)
        b.cube("brass2", 0.1, 0.1, 0.016, x, 0.19, 0.122, omit="B", bevel=0.006)
        b.cube("wood2", 0.06, 0.05, 0.005, x, 0.215, 0.1365, omit="B", bevel=0)
        b.cube("brass2", 0.014, 0.065, 0.008, x, 0.21, 0.138, omit="B", bevel=0.003)
    b.curve("wood1", [(-0.13, 0.545, 0), (-0.115, 0.6, 0), (-0.06, 0.622, 0), (0.06, 0.622, 0), (0.115, 0.6, 0),
            (0.13, 0.545, 0)], [0.013, 0.016, 0.022, 0.022, 0.016, 0.013], n=10)
    for s in (-1, 1):
        b.cube("brass1", 0.06, 0.022, 0.07, s * 0.13, 0.54, 0, omit="D", bevel=0.007)
    for sx in (-1, 1):
        arc = arc2(-0.385, 0.055, 0.0585, PI, PI * 1.5, 4)
        pts = [*arc, (-0.34, 0.0), (-0.36, 0.05), (-0.443, 0.1)]
        if sx > 0:
            pts = [(-x, y) for x, y in reversed(pts)]
        b.extrude("brass1", pts, -0.108, 0.108, bevel=0.012)


# -- bar, beer hall, cafe ----------------------------------------------------


@remade
def barCounter(b):
    w, d = 5.0, 1.1
    b.cube("wood1", 4.88, 0.17, 0.92, 0, 0, -0.04, omit="D", bevel=0.02)
    b.cube("wood2", 4.84, 1.62, 0.88, 0, 0.16, -0.06, omit="DU")
    for i in range(5):
        raised_panel(b, "wood3", "wood2", -1.92 + i * 0.96, 0.27, 0.38, 0.83, 1.36, rail=0.11)
    for i in range(6):
        x = -2.4 + i * 0.96
        # a brass-capped pilaster between the panels
        b.cube("wood3", 0.11, 1.56, 0.06, x, 0.17, 0.4, omit="BDU")
        for y, h in ((0.17, 0.11), (1.63, 0.09)):
            b.cube("brass1", 0.13, h, 0.085, x, y, 0.4, omit="B", bevel=0.014)
        b.lathe("brass1", (x, 1.5, 0.42), (x, 1.5, 0.45), [(0.034, 0, 1), (0.03, 0.014), (0, 0.022)], n=14,
                caps=(False, False))
    # foot rail on curved brackets, a ball on each end
    b.tube("brass2", (-2.43, 0.34, 0.505), (2.43, 0.34, 0.505), 0.034, caps=(False, False))
    for s in (-1, 1):
        b.ball("brass2", (s * 2.44, 0.34, 0.505), 0.045, fine=14)
    for i in range(6):
        x = -2.4 + i * 0.96 + (0.07 if i == 0 else -0.07 if i == 5 else 0)
        b.curve("brass0", [(x, 0.235, 0.41), (x, 0.24, 0.46), (x, 0.29, 0.5), (x, 0.335, 0.505)],
                [0.026, 0.022, 0.02, 0.02], n=8)
        b.lathe("brass0", (x - 0.028, 0.34, 0.505), (x + 0.028, 0.34, 0.505), [(0.042, 0, 1), (0.042, 0.056, 1)],
                n=14, bevel=0.008)
    b.cube("wood3", 4.94, 0.06, 1.02, 0, 1.755, -0.03, omit="U", bevel=0.02)
    worktop(b, "wood5", w, d, 1.81, 1.9, lip=0.03)
    # padded elbow rest
    b.capsule("red2", (-2.43, 1.805, 0.52), (2.43, 1.805, 0.52), 0.032, n=12)


@remade
def barStool(b):
    b.grain = 1.6
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        s, c = math.sin(a), math.cos(a)
        p, q = (0.445 * s, 0.0, 0.445 * c), (0.225 * s, 1.14, 0.225 * c)
        b.lathe("wood2", p, q, [(0.03, 0, 1), (0.036, 0.05), (0.03, 0.09, 1), (0.042, 0.11), (0.044, 0.36),
                (0.046, 0.5, 1), (0.034, 0.53), (0.042, 0.7), (0.046, 0.95), (0.036, 1.16, 1)], n=10, eps=0.004)
    b.ring("brass2", (0, 0.42, 0), 0.342, 0.021, axis="y")
    b.ring("wood2", (0, 0.78, 0), 0.265, 0.02, axis="y")
    b.turn("wood3", [(0.27, 1.11, 1), (0.3, 1.125), (0.31, 1.155), (0.3, 1.185, 1)], n=36)
    b.turn("red2", [(0.31, 1.18, 1), (0.338, 1.2), (0.342, 1.235), (0.325, 1.27), (0.26, 1.292), (0.14, 1.3),
            (0, 1.302)], n=36, caps=(False, False))
    b.turn("red2", [(0.05, 1.298, 1), (0.035, 1.304), (0, 1.306)], n=12, caps=(False, False))
    for i in range(20):
        a = TAU * i / 20
        b.lathe("brass2", (0.322 * math.sin(a), 1.187, 0.322 * math.cos(a)), (0.35 * math.sin(a), 1.187,
                0.35 * math.cos(a)), [(0.013, 0, 1), (0.009, 0.014, 1)], n=6, caps=(False, True), bevel=0)


@remade
def bottle(b):
    b.grain = 0.5
    b.turn("green2", [(0.0, 0.012), (0.07, 0.006), (0.094, 0, 1), (0.108, 0.012), (0.112, 0.04, 1), (0.112, 0.37, 1),
            (0.108, 0.41), (0.09, 0.45), (0.058, 0.485), (0.045, 0.52), (0.04, 0.58), (0.04, 0.64, 1)], n=32,
            caps=(False, False))
    b.turn("red3", [(0.043, 0.55, 1), (0.0445, 0.64), (0.044, 0.655, 1), (0.05, 0.659), (0.05, 0.682),
            (0.044, 0.688, 1), (0.044, 0.696), (0.036, 0.7, 1)], n=20, bevel=0.002, caps=(False, True))

    def label(ink, y0, y1, r, half, turn=0.0):
        b.sheet(ink, [[(x, y, z) for x, z in on_drum(r, 32, turn - half, turn + half)] for y in (y0, y1)])

    for turn in (0.0, PI):
        label("grey5", 0.105, 0.3, 0.1134, 1.25, turn)
        label("brass2", 0.118, 0.126, 0.1142, 1.15, turn)
        label("brass2", 0.279, 0.287, 0.1142, 1.15, turn)
        label("brass2", 0.2, 0.25, 0.1142, 0.62, turn)
        label("green2", 0.165, 0.175, 0.1142, 0.55, turn)
        label("green2", 0.145, 0.153, 0.1142, 0.4, turn)
    label("red3", 0.35, 0.385, 0.1132, 0.5)
    # a long light down the shoulder
    profile = [(0.1125, 0.31), (0.1125, 0.37), (0.1085, 0.411), (0.0905, 0.451), (0.0585, 0.486), (0.0455, 0.521),
            (0.0405, 0.55)]
    b.sheet("green4", [[((r + 0.0012) * math.sin(a), y, (r + 0.0012) * math.cos(a)) for a in (-0.78, -0.62)] for r,
            y in profile])
    b.sheet("green4", [[(0.1132 * math.sin(a), y, 0.1132 * math.cos(a)) for a in (-0.78, -0.62)] for y in (0.03,
            0.098)])


@remade
def whiskyGlass(b):
    b.grain = 0.5
    b.turn("blue4", [(0.066, 0, 1), (0.072, 0.004), (0.074, 0.034, 1)], n=28, bevel=0.002, caps=(True, False))
    b.turn("brass2", [(0.0742, 0.034, 1), (0.0785, 0.092, 1)], n=28, bevel=0, caps=(False, False))
    b.turn("brass2", [(0.0745, 0.094, 1), (0.074, 0.095, 1)], n=28, bevel=0, caps=(False, True))
    b.turn("blue5", [(0.0785, 0.092, 1), (0.0865, 0.177), (0.085, 0.18), (0.0815, 0.178), (0.0745, 0.094, 1)], n=28,
            bevel=0, caps=(False, False))
    for i in range(8):
        # cuts round the foot catch the light
        a = TAU * i / 8 + 0.2
        cut = [(0.0745, 0.006, 0.08), (0.076, 0.03, 0.17), (0.078, 0.06, 0.03)]
        b.sheet("blue5", [[(r * math.sin(a + u), y, r * math.cos(a + u)) for u in (-w, 0, w)] for r, y, w in cut])
    b.box("light", (0.02, 0.099, 0.004), (0.054, 0.046, 0.054), rot=(0.3, 0.5, 0.2), bevel=0.01)
    b.box("blue5", (-0.03, 0.092, -0.016), (0.044, 0.04, 0.044), rot=(-0.2, 1.1, 0.3), bevel=0.01)


@remade
def beerMug(b):
    b.grain = 0.5
    x = -0.04
    n = 40
    rows = []
    for y, r, cut in ((0.0, 0.092, 0), (0.006, 0.1, 0), (0.03, 0.1, 0), (0.045, 0.097, 1), (0.13, 0.096, 1),
            (0.215, 0.097, 1), (0.232, 0.099, 0), (0.245, 0.0985, 0)):
        rows.append([(x + (r - 0.006 * cut * abs(math.cos(5 * TAU * i / n))) * math.sin(TAU * i / n), y,
                (r - 0.006 * cut * abs(math.cos(5 * TAU * i / n))) * math.cos(TAU * i / n)) for i in range(n)])
    inks = ["blue5"] * n + ["brass1"] * n + ["brass2"] * n * (len(rows) - 3) + ["brass2"]
    b._skin([*inks[: n * (len(rows) - 1)], "blue5"], rows, (True, False), shade=35.0)
    b.turn("blue5", [(0.0985, 0.243, 1), (0.1, 0.262), (0.098, 0.268), (0.094, 0.264, 1)], x, 0, n=32, bevel=0,
            caps=(False, False))
    for i in range(5):
        a = TAU * (i + 0.5) / 5 + 0.31
        b.sheet("brass3", [[(x + 0.0985 * math.sin(a + u), y, 0.0985 * math.cos(a + u)) for u in (-0.07,
                0.05)] for y in (0.06, 0.2)])
    # foam, heaped and running over on one side
    b.turn("light", [(0.092, 0.258, 1), (0.104, 0.268), (0.108, 0.285), (0.096, 0.303), (0.06, 0.314), (0, 0.317)], x,
            0, n=28, caps=(False, False))
    for dx, dz, y, r in ((0.03, 0.03, 0.298, 0.045), (-0.045, 0.01, 0.296, 0.04), (0.0, -0.045, 0.297, 0.042)):
        b.ball("light", (x + dx, y, dz), (r, 0.0225, r), fine=12)
    b.curve("light", [(x - 0.04, 0.275, 0.092), (x - 0.042, 0.25, 0.1), (x - 0.042, 0.215, 0.099)],
            [0.02, 0.018, 0.012], n=8, ends=0.8)
    b.plank("blue5", spline([(x + 0.09, 0.222, 0), (x + 0.14, 0.222, 0), (x + 0.168, 0.19, 0), (x + 0.168, 0.11, 0),
            (x + 0.14, 0.066, 0), (x + 0.09, 0.062, 0)], 3), 0.03, 0.019, up=(0, 0, 1), bevel=0.007)


@remade
def cafeTable(b):
    b.grain = 1.6
    for i in range(3):
        a = TAU * i / 3
        s, c = math.sin(a), math.cos(a)
        b.curve("ink3", [(0.05 * s, 0.5, 0.05 * c), (0.1 * s, 0.36, 0.1 * c), (0.2 * s, 0.2, 0.2 * c),
                (0.36 * s, 0.13, 0.36 * c), (0.46 * s, 0.045, 0.46 * c), (0.51 * s, 0.032, 0.51 * c)],
                [0.032, 0.036, 0.036, 0.032, 0.03, 0.034], n=10, ends=0.8)
        # a scroll in the crook of each foot
        b.curve("ink3", [(0.07 * s, 0.62, 0.07 * c), (0.17 * s, 0.6, 0.17 * c), (0.21 * s, 0.5, 0.21 * c),
                (0.16 * s, 0.43, 0.16 * c), (0.125 * s, 0.48, 0.125 * c)], 0.014, n=6)
    b.turn("ink3", [(0.05, 0.3, 1), (0.07, 0.34), (0.07, 0.4, 1), (0.05, 0.42), (0.045, 0.64, 1)], n=16)
    b.turn("brass1", [(0.05, 0.625, 1), (0.085, 0.66), (0.1, 0.72), (0.085, 0.78), (0.05, 0.815, 1)], n=20)
    b.turn("ink3", [(0.045, 0.8, 1), (0.05, 1.0), (0.046, 1.14, 1), (0.07, 1.16), (0.075, 1.2), (0.2, 1.275),
            (0.26, 1.295, 1)], n=20)
    b.turn("brass1", [(0.575, 1.285, 1), (0.592, 1.292), (0.592, 1.34, 1)], n=48)
    b.turn("grey5", [(0.585, 1.335, 1), (0.6, 1.347), (0.6, 1.385), (0.585, 1.4, 1)], n=48, bevel=0.005)
    # veins in the marble
    for line in ([(-0.5, 0.1), (-0.3, 0.02), (-0.12, 0.08), (0.1, -0.05), (0.2, -0.2), (0.3, -0.42)],
            [(-0.12, 0.08), (-0.05, 0.25), (0.06, 0.36), (0.08, 0.52)], [(0.1, -0.05), (0.3, 0.02), (0.5, -0.06)]):
        pts = spline(line, 3)
        rows = []
        for i, (px, pz) in enumerate(pts):
            k = 0.006 * (1 - abs(2 * i / (len(pts) - 1) - 1)) + 0.005
            rows.append([(px - k, 1.4012, pz + k), (px + k, 1.4012, pz - k)])
        b.mesh("two:grey4", [p for r in rows for p in r], [(2 * i, 2 * i + 1, 2 * i + 3,
                2 * i + 2) for i in range(len(rows) - 1)])


@remade
def cafeChair(b):
    """The bentwood chair of every Viennese coffee house."""
    for sx in (-1, 1):
        b.curve("wood2", [(sx * 0.3, 0.0, 0.295), (sx * 0.28, 0.5, 0.272), (sx * 0.25, 0.93, 0.24)],
                [0.026, 0.034, 0.036], n=10)
    side = [(0.305, 0.0, -0.315), (0.29, 0.5, -0.28), (0.275, 0.94, -0.265), (0.268, 1.3, -0.29),
            (0.225, 1.6, -0.318), (0.11, 1.745, -0.33), (0.0, 1.765, -0.332)]
    hoop = [*side, *[(-x, y, z) for x, y, z in reversed(side[:-1])]]
    b.curve("wood2", hoop, [0.026, 0.034, 0.036, 0.035, 0.034, 0.033, 0.033, 0.033, 0.034, 0.035, 0.036, 0.034,
            0.026], n=10)
    inner = [(0.15, 0.97, -0.262), (0.165, 1.2, -0.28), (0.15, 1.42, -0.298), (0.085, 1.54, -0.308),
            (0.0, 1.57, -0.311)]
    b.curve("wood3", [*inner, *[(-x, y, z) for x, y, z in reversed(inner[:-1])]], 0.022, n=8)
    b.ring("wood2", (0, 0.5, 0), 0.362, 0.017, axis="y")
    for sx in (-1, 1):
        b.curve("wood2", [(sx * 0.262, 0.75, 0.25), (sx * 0.24, 0.85, 0.17), (sx * 0.2, 0.905, 0.06)], 0.015, n=6)
    b.turn("wood4", [(0.31, 0.9, 1), (0.34, 0.912), (0.348, 0.95), (0.338, 0.985), (0.31, 0.994, 1)], n=36)
    # pressed plywood seat with a ring of pinholes read as one line
    b.turn("wood5", [(0.29, 0.99, 1), (0.285, 0.998, 1), (0.2, 0.9975), (0, 0.997)], n=36, caps=(False, False), bevel=0)
    b.ring("wood4", (0, 0.997, 0), 0.19, 0.009, axis="y")


@remade
def piano(b):
    """An upright of about 1900: turned legs, candle brackets, three panels over the keys."""
    b.cube("ink2", 2.88, 2.06, 0.64, 0, 0, -0.275, omit="D", bevel=0.02)
    for sx in (-1, 1):
        # ends of the case, framed
        b.cube("ink3", 0.06, 1.94, 0.1, sx * 1.44, 0.1, 0.01, bevel=0.014)
        b.cube("ink3", 0.1, 1.12, 0.05, sx * 1.37, 0.94, 0.065, omit="B")
    b.cube("ink3", 2.94, 0.05, 0.72, 0, 2.04, -0.235, bevel=0.016)
    b.shell("ink3", [(2.085, 1.5, 0.38, 0, -0.22), (2.15, 1.5, 0.38, 0, -0.22)], corner=0.03, k=3, bevel=0.022)
    # upper panels
    raised_panel(b, "ink3", "ink2", 0, 1.34, 0.055, 1.02, 0.66, rail=0.08)
    for sx in (-1, 1):
        raised_panel(b, "ink3", "ink2", sx * 0.915, 1.34, 0.055, 0.8, 0.66, rail=0.08)
    b.cube("brass2", 2.5, 0.014, 0.008, 0, 1.325, 0.07, omit="B", bevel=0)
    # lower panel and plinth
    raised_panel(b, "ink3", "ink2", 0, 0.17, 0.05, 2.46, 0.74, rail=0.11)
    b.cube("ink2", 2.7, 0.13, 0.5, 0, 0.0, -0.13, bevel=0.018)
    b.cube("ink2", 2.6, 0.12, 0.4, 0, 0.0, 0.0, omit="D", bevel=0.018)
    for sx in (-1, 1):
        b.cube("ink2", 0.2, 0.1, 0.58, sx * 1.36, 0.0, 0.31, omit="D", bevel=0.022)
        b.turn("ink3", [(0.05, 0.09, 1), (0.085, 0.12), (0.085, 0.17, 1), (0.055, 0.19, 1), (0.05, 0.25),
                (0.066, 0.45), (0.09, 0.62), (0.095, 0.7), (0.07, 0.76), (0.05, 0.785, 1), (0.085, 0.8, 1),
                (0.09, 0.83), (0.085, 0.87, 1), (0.065, 0.88, 1), (0.08, 0.945, 1)],
               sx * 1.36, 0.47, n=16, eps=0.005, bevel=0.005)
    # key bed, slip, and the scrolled arms
    b.cube("ink3", 2.9, 0.12, 0.56, 0, 0.94, 0.3, bevel=0.024)
    b.cube("ink3", 2.68, 0.05, 0.03, 0, 1.055, 0.553, omit="DLR", bevel=0.01)
    arm = [(0.575, 0.96), (0.585, 1.04), (0.57, 1.12), (0.52, 1.165), (0.42, 1.175), (0.3, 1.19), (0.2, 1.25),
            (0.14, 1.34), (0.1, 1.42), (0.06, 1.44), (0.05, 0.96)]
    arm = [*spline(arm[:9], 3), *arm[9:]]
    for sx in (-1, 1):
        b.push(sx * 1.395, 0, 0, ry=-PI / 2)
        b.extrude("ink3", arm, -0.06, 0.06, bevel=0.016)
        b.pop()
    # keyboard: each white key its own, the blacks in twos and threes
    pitch = 2.66 / 30
    b.cube("ink1", 2.66, 0.02, 0.34, 0, 1.06, 0.375, omit="DLRB", bevel=0)
    for i in range(30):
        x = -1.33 + (i + 0.5) * pitch
        b.cube("grey6", pitch - 0.006, 0.05, 0.325, x, 1.075, 0.377, omit="DB", bevel=0.008)
        if i % 7 not in (2, 6) and i < 29:
            b.taper("ink1", 1.12, 1.165, 0.05, 0.205, 0.038, 0.19, x0=x + pitch / 2, z0=0.31, z1=0.303, omit="DB")
    # fallboard, folded back, with the maker's name in brass
    fall = spline([(0.215, 1.125), (0.19, 1.15), (0.165, 1.22), (0.12, 1.3)], 3)
    b.push(0, 0, 0, ry=-PI / 2)
    b.extrude("ink3", [*fall, (0.05, 1.31), (0.05, 1.11)], -1.335, 1.335, bevel=0.01)
    b.pop()
    for dx, w in ((-0.17, 0.05), (-0.1, 0.06), (-0.02, 0.07), (0.07, 0.06), (0.15, 0.06)):
        b.quad("brass2", (dx, 1.2, 0.1775), (dx + w - 0.012, 1.2, 0.1775), (dx + w - 0.012, 1.222, 0.1695),
                (dx, 1.222, 0.1695))
    # music desk and two open sheets
    b.cube("ink3", 0.86, 0.035, 0.08, 0.05, 1.43, 0.13, bevel=0.01)
    b.push(0.05, 1.47, 0.165, rx=-0.16)
    for s in (-1, 1):
        page = [(0.0, 0.006), (0.06, 0.02), (0.14, 0.018), (0.285, 0.0)]
        row = lambda y: [(s * x, y, z) for x, z in page]
        grid = [row(0.0), row(0.4)]
        b.sheet("two:grey6", grid if s > 0 else [r[::-1] for r in grid])
        for k in range(6):
            y = 0.05 + k * 0.057
            pts = [[(s * x, y + e, z + 0.0025) for x, z in ((0.05, 0.0185), (0.14, 0.018),
                    (0.25, 0.0045))] for e in (0, 0.02)]
            b.sheet("grey3", pts if s > 0 else [r[::-1] for r in pts])
    b.pop()
    # candle brackets
    for sx in (-1, 1):
        x = sx * 1.2
        b.lathe("brass2", (x, 1.62, 0.09), (x, 1.62, 0.125), [(0.05, 0, 1), (0.046, 0.012, 1), (0.02, 0.022),
                (0.016, 0.035)], n=18)
        b.curve("brass2", [(x, 1.62, 0.11), (x, 1.58, 0.15), (x, 1.575, 0.2), (x, 1.62, 0.235), (x, 1.66, 0.235)],
                0.0115, n=8)
        b.turn("brass2", [(0.014, 1.645, 1), (0.05, 1.665), (0.056, 1.68, 1), (0.028, 1.678, 1), (0.03, 1.71, 1)], x,
                0.235, n=18, bevel=0.003)
        b.turn("grey6", [(0.02, 1.7, 1), (0.02, 1.8), (0.016, 1.806, 1)], x, 0.235, n=12, bevel=0.004)
        b.turn("glow:skin1:2.0", [(0, 1.806), (0.016, 1.825), (0.013, 1.85), (0, 1.895)], x, 0.235, n=10)
    for x in (-0.13, 0.0, 0.13):
        b.plank("brass2", [(x, 0.09, 0.14), (x, 0.085, 0.27), (x, 0.07, 0.33), (x, 0.06, 0.38)],
                [0.03, 0.035, 0.065, 0.06], 0.022, up=(1, 0, 0), bevel=0.009)


@remade
def palmPot(b):
    b.turn("wood5", [(0.24, 0, 1), (0.28, 0.012), (0.33, 0.2), (0.385, 0.48), (0.4, 0.6, 1)], n=40, caps=(True, False))
    b.turn("wood6", [(0.395, 0.57, 1), (0.43, 0.58), (0.437, 0.6), (0.437, 0.655), (0.425, 0.68, 1), (0.392, 0.68, 1),
            (0.385, 0.62, 1)], n=40, caps=(False, False), bevel=0.006)
    b.ring("wood6", (0, 0.3, 0), 0.352, 0.012, axis="y")
    b.turn("wood1", [(0.39, 0.64, 1), (0.25, 0.672), (0, 0.69)], n=28, caps=(False, False))
    # trunk: old leaf scars, one ring over another
    rows, inks, n = [], [], 14
    for i in range(10):
        y = 0.66 + i * 0.117
        lean = 0.012 * i + 0.006 * math.sin(i)
        r = 0.1 - i * 0.0035
        for dy, k in ((0.0, 0.88), (0.085, 1.08)):
            rows.append([(lean + r * k * math.sin(TAU * j / n), y + dy,
                    r * k * math.cos(TAU * j / n)) for j in range(n)])
        inks += ["wood4" if i % 2 else "wood3"] * n + ["wood3"] * n
    b._skin(inks[: n * (len(rows) - 1)], rows, shade=46.0)
    top = (0.11, 1.78, 0.0)
    rnd = random.Random(12)

    def frond(a, reach, crown, tip_y, ink, leaves=11, tilt=0.0):
        s, c = math.sin(a), math.cos(a)
        p0, p1, p2, p3 = (0.02, top[1]), (reach * 0.16, crown + 0.02), (reach * 0.62, crown + 0.12), (reach, tip_y)

        def at(t):
            """(out from the trunk, height) along the stem, a cubic from p0 to p3."""
            share = ((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3)
            return tuple(sum(k * p[axis] for k, p in zip(share, (p0, p1, p2, p3))) for axis in (0, 1))

        world = lambda r, y, side: (top[0] * max(0, 1 - 0.9 * abs(r) / 0.7) + r * s + side * c, y,
                r * c - side * s)
        line = [at(i / 9) for i in range(10)]
        b.sweep("green2", [world(r, y, 0) for r, y in line], [0.024 - 0.0021 * i for i in range(10)], n=5,
                caps=(False, False))
        for i in range(leaves):
            t = 0.24 + 0.76 * (i / (leaves - 1)) ** 0.92
            r, y = at(t)
            r2, y2 = at(min(1, t + 0.02)) if t < 0.98 else (r + (r - at(0.98)[0]), y + (y - at(0.98)[1]))
            d = math.hypot(r2 - r, y2 - y) or 1
            dr, dy = (r2 - r) / d, (y2 - y) / d
            long = 0.31 * math.sin(PI * (0.2 + 0.68 * t)) * reach / 0.68
            wide = 0.033
            for side in (-1, 1) if i < leaves - 1 else (0,):
                # each leaflet: out to the side, swept forward, and bending down
                fwd = 0.45 + 0.5 * t if side else 1.0
                pts = []
                for u, w in ((0.0, 0.35), (0.35, 1.0), (0.72, 0.75), (1.0, 0.0)):
                    out = long * u * (1 - fwd * 0.35) * side
                    along = long * u * fwd
                    fall = long * (0.5 * u * u) + tilt * out
                    cr, cy = r + dr * along, y + dy * along - fall + 0.03 * u * (1 - u)
                    pts.append((world(cr, cy, out), w))
                axis = (dr, dy)
                rows = []
                for q, w in pts:
                    # width runs along the stem, so the blades overlap like slats
                    e = wide * w
                    if side:
                        g = (axis[0] * s * e, axis[1] * e, axis[0] * c * e)
                    else:
                        g = (c * e, 0, -s * e)
                    rows.append((sub3(q, g), add3(q, g)))
                v = [rows[0][0], rows[0][1], rows[1][0], rows[1][1], rows[2][0], rows[2][1], rows[3][0]]
                b.mesh("ds:" + ink, v, [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 6)], 60.0)

    for i in range(11):
        a = TAU * i / 11 + rnd.uniform(-0.18, 0.18)
        tier = i % 3
        frond(a, 0.67 - tier * 0.1, 2.3 + tier * 0.16, 2.0 + tier * 0.2, ("green3", "green4", "green5")[tier])
    # the spear in the middle, still folded
    b.curve("green4", [(0.1, 1.74, 0), (0.1, 2.2, 0.01), (0.12, 2.55, 0.0), (0.15, 2.8, -0.02)],
            [0.035, 0.026, 0.02, 0.003], n=8)
    b.curve("green4", [(0.1, 1.74, 0.02), (0.07, 2.1, 0.05), (0.03, 2.42, 0.08), (-0.03, 2.66, 0.1)],
            [0.03, 0.022, 0.016, 0.003], n=8)
    for k in range(4):
        # fibrous sheaths where the stems leave the trunk
        a = TAU * k / 4 + 0.5
        b.curve("wood4", [(0.1 + 0.05 * math.sin(a), 1.68, 0.05 * math.cos(a)),
                (0.1 + 0.075 * math.sin(a), 1.8, 0.075 * math.cos(a)), (0.1 + 0.09 * math.sin(a), 1.93,
                0.09 * math.cos(a))], [0.04, 0.03, 0.006], n=6)


# -- Tokyo -------------------------------------------------------------------


@remade
def bonsai(b):
    b.shell("blue1", [(0.035, 0.36, 0.21), (0.05, 0.385, 0.235), (0.12, 0.405, 0.255), (0.195, 0.425, 0.275)],
            corner=0.07, k=5, bevel=0.008)
    b.shell("blue2", [(0.18, 0.435, 0.285), (0.19, 0.45, 0.3), (0.215, 0.45, 0.3), (0.225, 0.43, 0.28)], corner=0.08,
            k=5, bevel=0.007)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.shell("blue0", [(0, 0.06, 0.035, sx * 0.27, sz * 0.17), (0.045, 0.075, 0.045, sx * 0.27, sz * 0.17)],
                    corner=0.02, k=3)
    b.shell("wood1", [(0.215, 0.41, 0.26), (0.228, 0.4, 0.25)], corner=0.06, k=4, bevel=0.005)
    # moss in low cushions
    for x, z, rx, rz, ink in ((0.1, 0.02, 0.2, 0.13, "green2"), (-0.2, -0.08, 0.15, 0.1, "green2"),
            (0.28, 0.1, 0.1, 0.08, "green3"), (-0.05, 0.14, 0.13, 0.07, "green3")):
        b.dome(ink, (x, 0.226, z), (rx, 0.026, rz), n=18)
    trunk = [(0.17, 0.22, 0.0), (0.145, 0.3, 0.01), (0.06, 0.37, 0.02), (-0.06, 0.42, 0.01), (-0.12, 0.49, -0.005),
            (-0.07, 0.57, -0.02), (0.03, 0.63, -0.01), (0.09, 0.69, 0.0)]
    b.curve("wood4", trunk, [0.085, 0.066, 0.056, 0.05, 0.042, 0.036, 0.028, 0.018], n=12)
    for dx, dz, r in ((0.13, 0.03, 0.026), (0.07, 0.11, 0.024), (-0.1, 0.07, 0.024), (-0.06, -0.09, 0.022)):
        b.curve("wood4", [(0.16, 0.29, 0.0), (0.165 + dx * 0.55, 0.25, dz * 0.55), (0.17 + dx, 0.222, dz)],
                [0.03, r, 0.008], n=7)
    b.curve("wood3", [(-0.1, 0.46, 0.0), (-0.2, 0.47, 0.03), (-0.3, 0.5, 0.05)], [0.028, 0.022, 0.012], n=8)
    b.curve("wood3", [(0.09, 0.355, 0.02), (0.2, 0.42, 0.0), (0.3, 0.49, -0.04)], [0.026, 0.02, 0.012], n=8)
    b.curve("wood3", [(-0.06, 0.58, -0.02), (-0.08, 0.65, -0.05), (-0.05, 0.7, -0.07)], [0.022, 0.018, 0.01], n=7)
    rnd = random.Random(31)
    b.grain = 1.6

    def pad(cx, cy, cz, rx, rz, lit, top=0.8):
        """A cloud of needles: dark below, lit tufts on top."""
        b.ball("green2", (cx, cy - 0.012, cz), (rx * 0.9, 0.035, rz * 0.9), fine=12)
        count = 7
        for i in range(count):
            a = TAU * i / count + rnd.uniform(-0.2, 0.2)
            k = rnd.uniform(0.52, 0.64)
            r = rnd.uniform(0.36, 0.46) * (rx + rz) / 2
            y = cy + rnd.uniform(-0.004, 0.012)
            b.ball(lit if i % 3 else "green2", (cx + rx * k * math.sin(a), y, cz + rz * k * math.cos(a)),
                    (r, min(r * 0.62, top - y), r), fine=9)
        h = min(0.055, top - cy - 0.02)
        b.ball(lit if lit == "green4" else "green3", (cx, cy + 0.02, cz), (rx * 0.5, h, rz * 0.5), fine=12)

    pad(-0.285, 0.545, 0.05, 0.16, 0.14, "green3")
    pad(0.12, 0.725, 0.0, 0.2, 0.17, "green3")
    pad(0.3, 0.53, -0.04, 0.14, 0.13, "green3")
    pad(-0.06, 0.735, -0.08, 0.13, 0.12, "green4")
    lump(b, "grey3", (-0.25, 0.245, 0.13), (0.085, 0.055, 0.065), random.Random(4))
    lump(b, "grey3", (-0.15, 0.235, 0.17), (0.04, 0.026, 0.035), random.Random(9))


@remade
def shojiScreen(b):
    for i in range(3):
        b.push(-1.0 + i, 0, 0)
        b.cube("grey5", 0.9, 2.62, 0.012, 0, 0.92, 0, omit="DULR", bevel=0)
        for x in (-0.465, 0.465):
            b.cube("wood2", 0.065, 3.6, 0.09, x, 0, 0, bevel=0.012)
        for y, h in ((0.1, 0.1), (0.84, 0.08), (3.52, 0.08)):
            b.cube("wood2", 0.87, h, 0.08, 0, y, 0, omit="LR", bevel=0.012)
        # boarded foot with two battens
        b.cube("wood4", 0.87, 0.66, 0.03, 0, 0.19, 0, omit="DULR", bevel=0)
        for x in (-0.145, 0.145):
            b.cube("wood4", 0.03, 0.64, 0.05, x, 0.2, 0, omit="DU", bevel=0.008)
        # lattice
        for x in (-0.217, 0.0, 0.217):
            b.cube("wood3", 0.026, 2.6, 0.044, x, 0.92, 0, omit="DU", bevel=0.006)
        for k in range(1, 7):
            b.cube("wood3", 0.87, 0.026, 0.036, 0, 0.92 + k * 0.3715 - 0.013, 0, omit="LR", bevel=0.006)
        b.pop()
    for x in (-1.0, 1.0):
        b.cube("wood2", 0.24, 0.05, 0.2, x * 1.34, 0, 0, bevel=0.014)
    for x in (-0.5, 0.5):
        for y in (0.6, 1.8, 3.0):
            b.cube("wood3", 0.05, 0.12, 0.1, x, y, 0, bevel=0.008)


@remade
def lowTable(b):
    for sx in (-1, 1):
        for sz in (-1, 1):
            # legs that swell at the knee and turn in at the foot
            x, z = sx * 0.84, sz * 0.46
            b.shell("ink2", [(0, 0.06, 0.06, x - sx * 0.03, z - sz * 0.03), (0.04, 0.065, 0.065, x - sx * 0.025,
                    z - sz * 0.025), (0.14, 0.05, 0.05, x, z), (0.3, 0.062, 0.062, x + sx * 0.005, z + sz * 0.005),
                    (0.45, 0.09, 0.09, x - sx * 0.01, z - sz * 0.01)], corner=0.022, k=3, curve=True)
    b.cube("wood1", 1.8, 0.1, 1.0, 0, 0.42, 0, bevel=0.02)
    for s in (-1, 1):
        b.cube("wood1", 1.5, 0.05, 0.02, 0, 0.4, s * 0.5, bevel=0.008)
    worktop(b, "wood2", 2.0, 1.2, 0.51, 0.6, lip=0.03)
    b.cube("red2", 0.5, 0.005, 1.2, 0.0, 0.6, 0, omit="D", bevel=0)
    for s in (-1, 1):
        b.cube("red2", 0.5, 0.09, 0.006, 0.0, 0.515, s * 0.602, bevel=0)


@remade
def floorCushion(b):
    """A zabuton: thin at the edge, full in the middle, tied at the centre and the corners."""
    n = 18
    half = 0.45
    top, bottom = [], []
    for j in range(n + 1):
        v = 2 * j / n - 1
        row_t, row_b = [], []
        for i in range(n + 1):
            u = 2 * i / n - 1
            # sides drawn in a little between the corners
            x = half * u * (1 - 0.05 * (1 - v * v))
            z = half * v * (1 - 0.05 * (1 - u * u))
            full = (max(0, 1 - u ** 4) * max(0, 1 - v ** 4)) ** 0.5
            dip = math.exp(-(u * u + v * v) / 0.018)
            y = 0.085 + 0.115 * full - 0.045 * dip
            row_t.append((x, y, z))
            row_b.append((x, 0.085 - 0.085 * min(1, full * 1.5), z))
        top.append(row_t)
        bottom.append(row_b)
    b.sheet("dusk0", top[::-1], 75.0)
    b.sheet("dusk0", bottom, 75.0)
    edge = [*top[0], *[r[-1] for r in top[1:]], *reversed(top[-1][:-1]), *[r[0] for r in reversed(top[1:-1])]]
    b.sweep("dusk1", edge, 0.011, n=6, closed=True)
    for a in range(3):
        t = PI * a / 3
        b.tube("brass2", (-0.05 * math.cos(t), 0.158, -0.05 * math.sin(t)), (0.05 * math.cos(t), 0.158,
                0.05 * math.sin(t)), 0.009)
    for sx in (-1, 1):
        for sz in (-1, 1):
            for k in (-0.3, 0.3):
                a = math.atan2(sz, sx) + k
                b.tube("brass2", (sx * 0.44, 0.083, sz * 0.44), (sx * 0.43 + 0.045 * math.cos(a), 0.05,
                        sz * 0.43 + 0.045 * math.sin(a)), 0.008)


# -- court -------------------------------------------------------------------


@remade
def judgeBench(b):
    w = 5.0
    b.cube("wood1", 4.9, 0.14, 1.5, 0, 0, 0, omit="D", bevel=0.022)
    b.cube("wood3", 4.64, 1.86, 0.2, 0, 0.14, 0.58, omit="D")
    b.cube("wood3", 4.5, 0.12, 0.07, 0, 0.14, 0.69, omit="DB", bevel=0.02)
    b.cube("wood4", 4.5, 0.06, 0.05, 0, 1.9, 0.69, omit="UB", bevel=0.018)
    for sx in (-1, 1):
        b.cube("wood3", 0.2, 1.86, 1.2, sx * 2.22, 0.14, -0.08, omit="D")
        # corner post: plinth, panelled shaft, cap and a turned finial
        x = sx * 2.34
        b.cube("wood2", 0.32, 0.3, 0.33, x, 0.0, 0.62, omit="D", bevel=0.02)
        b.cube("wood2", 0.28, 1.96, 0.29, x, 0.28, 0.62, omit="DU", bevel=0.02)
        b.cube("wood3", 0.16, 1.5, 0.02, x, 0.46, 0.775, omit="B", bevel=0.009)
        b.cube("wood2", 0.32, 0.08, 0.33, x, 2.18, 0.62, bevel=0.018)
        b.cube("wood4", 0.3, 0.1, 0.3, x, 2.25, 0.62, bevel=0.03)
        b.turn("wood4", [(0.12, 2.345, 1), (0.1, 2.365), (0.05, 2.39), (0.045, 2.41, 1)], x, 0.62, n=20,
                caps=(False, False))
        b.turn("brass3", [(0.05, 2.4, 1), (0.085, 2.44), (0.1, 2.5), (0.08, 2.56), (0.03, 2.595), (0, 2.6)], x, 0.62,
                n=20)
    for x in (-1.62, 1.62):
        raised_panel(b, "wood4", "wood3", x, 0.36, 0.69, 0.98, 1.44, rail=0.12)
    raised_panel(b, "wood5", "wood4", 0, 0.32, 0.72, 1.74, 1.52, rail=0.13)
    for x in (-1.0, 1.0):
        # half columns either side of the middle bay
        b.turn("wood4", [(0.075, 0.27, 1), (0.08, 0.3), (0.065, 0.34, 1), (0.055, 0.38), (0.055, 1.6),
                (0.05, 1.76, 1), (0.07, 1.79), (0.075, 1.84, 1)], x, 0.69, n=14)
        for y in (0.2, 1.83):
            b.cube("wood5", 0.19, 0.08, 0.12, x, y, 0.69, omit="B", bevel=0.014)
    # the court's shield: scales on a red ground
    b.lathe("brass2", (0, 1.08, 0.73), (0, 1.08, 0.785), [(0.33, 0, 1), (0.33, 0.02), (0.305, 0.045), (0.27, 0.05, 1),
            (0.255, 0.03, 1)], caps=(False, False), bevel=0.006)
    b.lathe("red3", (0, 1.08, 0.735), (0, 1.08, 0.762), [(0.26, 0, 1), (0.26, 0.027, 1)], caps=(False, True), bevel=0)
    z = 0.772
    b.tube("brass2", (0, 0.92, z), (0, 1.25, z), 0.011, n=8)
    b.curve("brass2", [(-0.16, 1.2, z), (-0.06, 1.225, z), (0, 1.215, z), (0.06, 1.225, z), (0.16, 1.2, z)], 0.009, n=6)
    b.extrude("brass2", [(-0.07, 0.9), (0.07, 0.9), (0.03, 0.935), (-0.03, 0.935)], z - 0.012, z + 0.01, bevel=0.004,
            back=False)
    for s in (-1, 1):
        for dx in (-0.05, 0.05):
            b.tube("brass2", (s * 0.155, 1.2, z), (s * 0.155 + dx, 1.06, z), 0.008, n=3, caps=(False, False))
        b.extrude("brass2", [(s * 0.155 + 0.062 * math.cos(a),
                1.06 + 0.035 * math.sin(a)) for a in (PI + PI * i / 8 for i in range(9))], z - 0.012, z + 0.01,
                bevel=0.004, back=False)
    # desk top: a deep nosing carried round on the returns
    b.cube("wood4", w - 0.34, 0.035, 0.46, 0, 1.965, 0.52, omit="U", bevel=0.012)
    b.cube("wood4", w - 0.2, 0.1, 0.52, 0, 2.0, 0.52, bevel=0.03)
    b.cube("wood5", w - 0.44, 0.035, 0.07, 0, 2.095, 0.735, omit="D", bevel=0.012)
    for sx in (-1, 1):
        b.cube("wood4", 0.42, 0.1, 1.1, sx * 2.22, 2.0, -0.18, bevel=0.03)
    b.cube("green2", 1.2, 0.01, 0.36, 0, 2.1, 0.46, omit="D", bevel=0)


@remade
def witnessStand(b):
    w, d = 1.6, 1.4
    b.cube("wood2", w, 0.12, d, 0, 0, 0, omit="D", bevel=0.022)
    b.cube("wood3", 1.38, 1.46, 0.1, 0, 0.12, 0.6, omit="D")
    raised_panel(b, "wood4", "wood3", 0, 0.28, 0.655, 1.18, 1.14, rail=0.12)
    for sx in (-1, 1):
        x = sx * 0.7
        b.cube("wood3", 0.1, 0.1, 1.1, x, 0.12, 0.0, bevel=0.016)
        # three turned balusters to a side, so that the witness is seen
        for z in (-0.36, -0.08, 0.2, 0.44):
            b.turn("wood3", [(0.045, 0.21, 1), (0.05, 0.26), (0.032, 0.31, 1), (0.045, 0.34), (0.058, 0.55),
                    (0.04, 0.85), (0.03, 1.2, 1), (0.046, 1.24), (0.046, 1.3, 1), (0.034, 1.34), (0.036, 1.58, 1)], x,
                    z, n=10, eps=0.004, caps=(False, False))
        b.cube("wood2", 0.15, 0.16, 0.15, sx * 0.715, 0.12, 0.615, omit="D", bevel=0.014)
        b.cube("wood2", 0.13, 1.5, 0.13, sx * 0.715, 0.27, 0.615, omit="DU", bevel=0.016)
        b.cube("wood2", 0.15, 0.05, 0.15, sx * 0.715, 1.655, 0.615, bevel=0.014)
        b.turn("brass2", [(0.045, 1.7, 1), (0.036, 1.715), (0.06, 1.745), (0.064, 1.765), (0.04, 1.793), (0, 1.8)],
                sx * 0.715, 0.615, n=16)
        b.cube("wood2", 0.12, 1.46, 0.12, sx * 0.715, 0.12, -0.615, omit="DU", bevel=0.016)
        b.plank("wood4", [(x, 1.58, -0.66), (x, 1.58, 0.0), (x, 1.62, 0.56)], 0.07, 0.15, up=(0, 1, 0), bevel=0.022)
    b.cube("wood5", 1.5, 0.05, 0.16, 0, 1.55, 0.6, omit="U", bevel=0.014)
    b.cube("wood5", 1.58, 0.07, 0.22, 0, 1.6, 0.59, bevel=0.022)


@remade
def courtBench(b):
    # bench ends sawn from the plank: a sweep for the arm, a shoulder for the back
    end = [(0.3, 0.0), (0.38, 0.0), (0.4, 0.05), (0.33, 0.12), (0.31, 0.5), (0.34, 0.84), (0.42, 0.92), (0.43, 1.06),
            (0.41, 1.18), (0.44, 1.25), (0.425, 1.32), (0.36, 1.345), (0.2, 1.335),
           (-0.08, 1.33), (-0.2, 1.36), (-0.26, 1.44), (-0.285, 1.54), (-0.34, 1.57), (-0.42, 1.56), (-0.44, 1.5),
           (-0.4, 1.0), (-0.38, 0.12), (-0.43, 0.05), (-0.42, 0.0), (-0.3, 0.0), (-0.22, 0.1), (0.2, 0.1)]
    for x in (-1.73, 1.73):
        b.push(x, 0, 0, ry=-PI / 2)
        b.extrude("wood2", end, -0.06, 0.06, bevel=0.018)
        b.pop()
        b.cube("wood3", 0.15, 0.05, 0.56, x, 1.325, 0.16, bevel=0.018)
        b.lathe("wood3", (x - 0.072, 1.27, 0.37), (x + 0.072, 1.27, 0.37), [(0.06, 0, 1), (0.06, 0.144, 1)], n=16)
    b.cube("wood2", 0.12, 0.9, 0.6, 0.0, 0, 0.02, omit="DU", bevel=0.016)
    b.shell("wood4", [(0.9, 1.68, 0.36, 0, 0.05), (0.925, 1.7, 0.38, 0, 0.05), (0.99, 1.7, 0.38, 0, 0.05)],
            corner=0.03, k=2, bevel=0.022)
    b.capsule("wood5", (-1.64, 0.955, 0.425), (1.64, 0.955, 0.425), 0.033, n=10)
    b.cube("wood3", 3.34, 0.1, 0.05, 0, 0.8, 0.33, omit="LRU")
    b.tube("wood3", (-1.68, 0.33, 0.0), (1.68, 0.33, 0.0), 0.036, caps=(False, False))
    # the back: three boards between rails, and a rounded cap
    b.box("wood4", (0, 1.28, -0.335), (3.34, 0.17, 0.045), rot=(-0.09, 0, 0), omit="LR")
    b.box("wood1", (0, 1.165, -0.33), (3.34, 0.07, 0.03), rot=(-0.09, 0, 0), omit="LR", bevel=0.006)
    b.box("wood4", (0, 1.06, -0.315), (3.34, 0.15, 0.045), rot=(-0.09, 0, 0), omit="LR")
    b.box("wood1", (0, 1.4, -0.35), (3.34, 0.07, 0.03), rot=(-0.09, 0, 0), omit="LR", bevel=0.006)
    b.box("wood4", (0, 1.52, -0.365), (3.6, 0.15, 0.1), rot=(-0.09, 0, 0), bevel=0.032)


@remade
def gavel(b):
    b.grain = 0.8
    b.turn("wood2", [(0.118, 0, 1), (0.126, 0.008), (0.126, 0.022, 1), (0.118, 0.028, 1), (0.112, 0.042, 1)], -0.12,
            0, n=32, bevel=0.004)
    b.turn("wood4", [(0.113, 0.04, 1), (0.105, 0.056), (0.095, 0.06, 1)], -0.12, 0, n=32, caps=(False, True),
            bevel=0.003)
    head = [(0.046, 0, 1), (0.062, 0.006), (0.066, 0.02), (0.06, 0.042, 1), (0.054, 0.05), (0.058, 0.065, 1),
            (0.066, 0.07), (0.07, 0.115), (0.066, 0.16, 1), (0.058, 0.165), (0.054, 0.18), (0.06, 0.188, 1),
            (0.066, 0.21), (0.062, 0.224), (0.046, 0.23, 1)]
    b.lathe("wood4", (-0.12, 0.13, -0.115), (-0.12, 0.13, 0.115), head, n=24, bevel=0.003)
    for z in (-0.056, 0.056):
        b.lathe("brass2", (-0.12, 0.13, z - 0.009), (-0.12, 0.13, z + 0.009),
                [(0.06, 0, 1), (0.0665, 0.004), (0.0665, 0.014), (0.06, 0.018, 1)], n=24, caps=(False, False), bevel=0)
    long = math.dist((-0.12, 0.13, 0), (0.25, 0.037, 0))
    b.lathe("wood5", (-0.12, 0.13, 0), (0.25, 0.037, 0), [(0.02, 0.05), (0.019, 0.1, 1), (0.026, 0.108),
            (0.019, 0.118, 1), (0.018, 0.16), (0.024, 0.26), (0.029, 0.32), (0.026, 0.35), (0.016, 0.362, 1),
            (0.024, 0.37), (0.02, long), (0, long + 0.004)],
            n=16, bevel=0.002)


@remade
def lectern(b):
    b.cube("wood2", 0.8, 0.07, 0.62, 0, 0, 0, omit="D", bevel=0.018)
    b.cube("wood2", 0.68, 0.06, 0.5, 0, 0.06, 0, omit="D", bevel=0.02)
    b.taper("wood3", 0.1, 1.48, 0.52, 0.34, 0.6, 0.4, omit="DU")
    for sx in (-1, 1):
        b.bar("wood4", (sx * 0.24, 0.12, 0.165), (sx * 0.28, 1.46, 0.195), 0.06, 0.045, omit="DU")
    lean = (0.2 - 0.17) / 1.38
    b.push(0, 0.3, 0.177, rx=lean)
    raised_panel(b, "wood4", "wood3", 0, 0, 0, 0.38, 1.02, rail=0.07)
    b.pop()
    b.cube("brass1", 0.66, 0.045, 0.46, 0, 1.47, 0, bevel=0.014)
    side = [(0.35, 1.52), (0.35, 1.62), (-0.35, 1.84), (-0.35, 1.52)]
    b.push(0, 0, 0, ry=-PI / 2)
    b.extrude("wood4", side, -0.45, 0.45, bevel=0.018, seg=2)
    b.pop()
    b.capsule("wood5", (-0.43, 1.655, 0.335), (0.43, 1.655, 0.335), 0.024, n=10)
    tilt = math.atan2(0.22, 0.7)
    for dx, turn, y in ((0.01, 0.06, 0.0), (0.0, 0.0, 0.006)):
        b.push(dx, 1.737 + y, 0.02, rx=tilt)
        b.push(0, 0, 0, ry=turn)
        b.cube("grey6", 0.42, 0.005, 0.5, 0, 0, 0, omit="D", bevel=0)
        if not turn:
            for i in range(8):
                b.quad("brass1" if i == 0 else "ink2", *[(x, 0.0065, -0.19 + i * 0.045 + dz) for x,
                        dz in ((-0.16, 0.008), (0.16 if i % 3 else 0.04, 0.008), (0.16 if i % 3 else 0.04, -0.01),
                        (-0.16, -0.01))])
        b.pop()
        b.pop()
    b.turn("ink2", [(0.04, 1.79, 1), (0.036, 1.815), (0.014, 1.825, 1)], 0.34, -0.26, n=14)
    b.curve("ink2", [(0.34, 1.81, -0.26), (0.345, 1.87, -0.22), (0.33, 1.9, -0.13), (0.3, 1.885, -0.05)], 0.008, n=6)
    b.capsule("ink1", (0.302, 1.886, -0.055), (0.29, 1.868, -0.01), 0.023, n=12)


# -- street ------------------------------------------------------------------


@remade
def lamppost(b):
    """Cast iron, with a four-sided gas lantern."""
    b.grain = 1.8
    b.shell("ink3", [(0, 0.27, 0.27), (0.1, 0.27, 0.27), (0.13, 0.24, 0.24), (0.3, 0.2, 0.2), (0.33, 0.17, 0.17)],
            corner=0.06, k=2, bevel=0.016)
    b.turn("ink3", [(0.18, 0.32, 1), (0.19, 0.36), (0.16, 0.42), (0.13, 0.5), (0.14, 0.64), (0.13, 0.82),
            (0.1, 0.9, 1)], n=24)
    b.turn("ink4", [(0.12, 0.89, 1), (0.155, 0.915), (0.155, 0.965), (0.12, 0.99, 1)], n=24)
    # fluted shaft
    n = 32
    rows = []
    for y, r in ((0.98, 0.106), (1.7, 0.095), (2.6, 0.083)):
        rows.append([((r - 0.007 * (i % 4 == 0)) * math.sin(TAU * i / n), y,
                (r - 0.007 * (i % 4 == 0)) * math.cos(TAU * i / n)) for i in range(n)])
    b._skin("ink3", rows, shade=60.0)
    b.turn("ink4", [(0.09, 2.58, 1), (0.115, 2.61), (0.115, 2.66), (0.08, 2.7, 1)], n=20)
    b.turn("ink3", [(0.072, 2.68), (0.068, 3.6, 1), (0.09, 3.62), (0.09, 3.68, 1), (0.06, 3.72), (0.055, 3.95),
            (0.09, 4.05, 1)], n=20, caps=(False, False))
    b.lathe("ink3", (-0.27, 3.82, 0), (0.27, 3.82, 0), [(0.012, 0), (0.034, 0.012), (0.034, 0.03), (0.018, 0.05),
            (0.021, 0.2), (0.021, 0.34), (0.018, 0.49), (0.034, 0.51), (0.034, 0.528), (0.012, 0.54)], n=12)
    for i in range(4):
        # leaf brackets up to the lantern
        a = TAU * i / 4
        s, c = math.sin(a), math.cos(a)
        b.curve("ink3", [(0.06 * s, 3.78, 0.06 * c), (0.13 * s, 3.84, 0.13 * c), (0.15 * s, 3.94, 0.15 * c),
                (0.11 * s, 4.02, 0.11 * c), (0.085 * s, 4.07, 0.085 * c)], 0.015, n=6)
    b.shell("brass0", [(4.05, 0.07, 0.07), (4.09, 0.1, 0.1), (4.15, 0.125, 0.125), (4.185, 0.13, 0.13)], corner=0.012,
            k=1, bevel=0.01)
    b.loft("glow:skin0:2.2", [(4.18, 0.148, 0.148), (4.64, 0.244, 0.244)], n=4, caps=(False, False), bevel=0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.bar("ink3", (sx * 0.108, 4.17, sz * 0.108), (sx * 0.176, 4.645, sz * 0.176), 0.028, 0.028, bevel=0.007)
    for y, k in ((4.18, 0.11), (4.63, 0.176)):
        for s in (-1, 1):
            b.cube("ink3", k * 2, 0.022, 0.022, 0, y, s * k, omit="LR", bevel=0.005)
            b.cube("ink3", 0.022, 0.022, k * 2, s * k, y, 0, omit="FB", bevel=0.005)
    b.shell("ink3", [(4.645, 0.27, 0.27), (4.655, 0.29, 0.29), (4.68, 0.29, 0.29), (4.7, 0.25, 0.25),
            (4.76, 0.16, 0.16), (4.83, 0.095, 0.095), (4.86, 0.08, 0.08)], corner=0.014, k=2, bevel=0.007)
    b.shell("ink4", [(4.85, 0.1, 0.1), (4.875, 0.1, 0.1), (4.89, 0.06, 0.06)], corner=0.02, k=2, bevel=0.006)
    b.turn("ink4", [(0.03, 4.88, 1), (0.05, 4.91), (0.05, 4.935), (0.02, 4.96), (0.024, 4.975), (0, 5.0)], n=14)


def wheel(b, x, y, r, tyre=0.028):
    """A bicycle wheel: tyre, rim, crossed spokes, hub."""
    for ink, q, t, k in (("ink1", r - tyre, tyre, 7), ("grey4", r - tyre * 2.25, 0.015, 4)):
        b.sweep(ink, [(x + q * math.cos(TAU * i / 36), y + q * math.sin(TAU * i / 36), 0) for i in range(36)], t, n=k,
                closed=True)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        side = 0.028 if i % 2 else -0.028
        lead = a + (0.5 if i % 4 < 2 else -0.5)
        p = (x + 0.025 * math.cos(lead), y + 0.025 * math.sin(lead), side)
        q = (x + (r - tyre * 2.3) * math.cos(a), y + (r - tyre * 2.3) * math.sin(a), 0)
        b.sweep("grey3", [p, q], 0.008, n=3, caps=(False, False))
    b.lathe("grey5", (x, y, -0.055), (x, y, 0.055), [(0.014, 0, 1), (0.034, 0.02, 1), (0.018, 0.036, 1),
            (0.018, 0.074, 1), (0.034, 0.09, 1), (0.014, 0.11, 1)], n=8, bevel=0)


@remade
def bicycle(b):
    b.grain = 1.8
    r = 0.47
    rear, front = (-0.62, r, 0), (0.62, r, 0)
    for x in (rear[0], front[0]):
        wheel(b, x, r, r)
    for x, a0, a1 in ((rear[0], 0.2, 3.35), (front[0], 0.75, 2.95)):
        arc = [(x + (r + 0.03) * math.cos(a), r + (r + 0.03) * math.sin(a),
                0) for a in (a0 + (a1 - a0) * i / 16 for i in range(17))]
        b.plank("grey3", arc, 0.07, 0.012, up=(0, 0, 1), bevel=0.005)
        for z in (-0.045, 0.045):
            b.tube("grey3", (x, r, z), (arc[3 if x > 0 else 13][0], arc[3 if x > 0 else 13][1], z * 0.8), 0.009,
                    caps=(False, False))
    crank = (-0.09, 0.44, 0)
    low, high = (0.425, 0.96, 0), (0.392, 1.13, 0)
    b.tube("green4", crank, (-0.255, 1.1, 0), 0.026)
    b.tube("green4", (-0.235, 1.02, 0), (0.402, 1.08, 0), 0.025)
    b.tube("green4", (-0.07, 0.45, 0), (0.42, 0.98, 0), 0.029)
    b.lathe("green4", low, high, [(0.032, -0.02, 1), (0.036, 0.0, 1), (0.031, 0.02, 1), (0.031, 0.155, 1),
            (0.036, 0.175, 1), (0.03, 0.195, 1)], n=14, bevel=0.003)
    b.lathe("green4", (crank[0], crank[1], -0.05), (crank[0], crank[1], 0.05), [(0.036, 0, 1), (0.036, 0.1, 1)], n=12)
    for z in (-1, 1):
        b.curve("green4", [(-0.1, 0.45, z * 0.03), (-0.3, 0.46, z * 0.05), (-0.62, r, z * 0.055)], 0.0145, n=8)
        b.curve("green4", [(-0.25, 1.04, z * 0.025), (-0.4, 0.82, z * 0.048), (-0.62, r, z * 0.055)], 0.0125, n=8)
        # fork blades, raked forward at the bottom
        b.curve("green4", [(0.43, 0.94, z * 0.03), (0.46, 0.86, z * 0.05), (0.535, 0.64, z * 0.055),
                (0.62, r, z * 0.055)], [0.018, 0.019, 0.016, 0.012], n=8)
    # stem, bars, grips, bell
    b.tube("grey4", high, (0.366, 1.31, 0), 0.018)
    b.curve("grey4", [(0.366, 1.3, 0), (0.375, 1.345, 0), (0.41, 1.36, 0)], 0.019, n=8)
    bar = [(0.41, 1.36, 0.0), (0.41, 1.37, 0.07), (0.4, 1.43, 0.15), (0.34, 1.455, 0.215), (0.22, 1.43, 0.232)]
    b.curve("grey4", [*[(x, y, -z) for x, y, z in reversed(bar[1:])], *bar], 0.0135, n=8)
    for z in (-1, 1):
        b.lathe("wood2", (0.3, 1.449, z * 0.224), (0.17, 1.418, z * 0.234), [(0.016, 0, 1), (0.021, 0.01),
                (0.019, 0.07), (0.022, 0.12), (0.014, 0.134, 1)], n=10)
        b.curve("grey4", [(0.37, 1.455, z * 0.19), (0.34, 1.425, z * 0.21), (0.22, 1.39, z * 0.226)],
                [0.01, 0.009, 0.009], n=5)
    b.turn("grey5", [(0.03, 1.445, 1), (0.03, 1.455), (0.02, 1.472), (0, 1.478)], 0.39, 0.13, n=12)
    # sprung leather saddle
    rows = []
    for x, half, top, low_y in ((-0.43, 0.02, 1.215, 1.18), (-0.425, 0.07, 1.235, 1.165), (-0.37, 0.108, 1.25, 1.15),
            (-0.3, 0.1, 1.247, 1.155), (-0.22, 0.055, 1.24, 1.175), (-0.13, 0.03, 1.238, 1.19),
            (-0.07, 0.022, 1.232, 1.195), (-0.055, 0.01, 1.22, 1.2)):
        mid, h = (top + low_y) / 2, (top - low_y) / 2
        rows.append([(x, mid + h * math.copysign(abs(math.sin(a)) ** 0.7,
                math.sin(a)) * (1 if math.sin(a) > 0 else 0.9),
                half * math.cos(a)) for a in (-TAU * i / 14 for i in range(14))])
    b._skin("wood3", rows[::-1], (True, True), shade=70.0)
    b.tube("grey2", (-0.25, 1.08, 0), (-0.272, 1.19, 0), 0.016)
    for z in (-0.06, 0.06):
        b.tube("grey2", (-0.36, 1.08, z), (-0.365, 1.16, z), 0.02)
        b.curve("grey2", [(-0.36, 1.08, z), (-0.25, 1.1, z * 0.5), (-0.1, 1.19, z * 0.25)], 0.009, n=5)
    # chainwheel, chain, cranks
    zc = 0.062
    b.ring("grey2", (crank[0], crank[1], zc), 0.105, 0.009, axis="z")
    for i in range(5):
        a = TAU * i / 5 + 0.3
        b.bar("grey2", (crank[0], crank[1], zc), (crank[0] + 0.1 * math.cos(a), crank[1] + 0.1 * math.sin(a), zc),
                0.022, 0.008, bevel=0.002)
    chain = [*[(x, y, zc) for x, y in arc2(crank[0], crank[1], 0.113, -PI / 2, PI / 2, 10)],
            *[(x, y, zc) for x, y in arc2(rear[0], rear[1], 0.046, PI / 2, PI * 1.5, 6)]]
    b.sweep("ink2", chain, 0.009, n=4, closed=True)
    b.lathe("grey2", (rear[0], rear[1], zc - 0.006), (rear[0], rear[1], zc + 0.006),
            [(0.042, 0, 1), (0.042, 0.012, 1)], n=14, bevel=0)
    for s in (-1, 1):
        foot = (crank[0] + 0.05 * s, crank[1] - 0.16 * s, s * 0.1)
        b.bar("grey2", (crank[0], crank[1], s * 0.08), foot, 0.03, 0.014, bevel=0.004)
        b.box("ink2", (foot[0], foot[1], s * 0.155), (0.1, 0.03, 0.085), bevel=0.008)
    # head lamp
    lamp = (0.475, 1.165, 0)
    b.curve("grey4", [(0.395, 1.14, 0), (0.43, 1.15, 0), (0.46, 1.165, 0)], 0.009, n=6)
    b.lathe("brass2", lamp, add3(lamp, (0.1, 0, 0)), [(0, -0.01), (0.03, 0.0), (0.052, 0.04), (0.056, 0.085, 1),
            (0.05, 0.09, 1)], n=18, caps=(False, False))
    b.lathe("glow:skin1:1.6", lamp, add3(lamp, (0.1, 0, 0)), [(0.05, 0.085, 1), (0.03, 0.094), (0, 0.097)], n=18,
            caps=(False, False))
    b.lathe("brass2", (-1.11, 0.62, 0), (-1.13, 0.62, 0), [(0.024, 0, 1), (0.02, 0.015, 1)], n=12)
    # carrier, and a wicker basket on it
    for z in (-0.075, 0.075):
        b.tube("grey2", (-0.35, 0.995, z), (-0.94, 0.995, z), 0.009)
        b.tube("grey2", (-0.86, 0.995, z), (-0.64, r + 0.01, z * 0.8), 0.008)
    for x in (-0.94, -0.75, -0.55, -0.36):
        b.tube("grey2", (x, 0.995, -0.075), (x, 0.995, 0.075), 0.008)
    c = -0.745
    wall = [(1.008, 0.165, 0.105), (1.02, 0.17, 0.112), (1.205, 0.19, 0.135)]
    b.shell("wood6", [(y, hx, hz, c) for y, hx, hz in wall], corner=0.05, k=3, caps=(True, False), bevel=0)
    b.shell("wood5", [(y, hx - 0.012, hz - 0.012, c) for y, hx, hz in wall[1:]], corner=0.045, k=3,
            caps=(False, False), bevel=0)
    m, v, f, sh = b.parts.pop()
    b.parts.append((m, v, [q[::-1] for q in f], sh))
    b.cube("wood5", 0.3, 0.006, 0.19, c, 1.018, 0, omit="D", bevel=0)
    for y, hx, hz, t in ((1.205, 0.19, 0.135, 0.014), (1.14, 0.185, 0.129, 0.01), (1.07, 0.178, 0.121, 0.01)):
        b.sweep("wood6" if t > 0.01 else "wood5", [(c + px, y, pz) for px, pz in rounded_rect(0, 0, hx * 2, hz * 2,
                0.05, 3)], t, n=5, closed=True)


@remade
def car(b):
    """A mid-2000s saloon, side on, nose toward +x. Body and cabin are skins over sections."""

    def mix(table, y):
        """Straight lines between the (key, value) pairs of a table."""
        for (a, p), (c, q) in zip(table, table[1:]):
            if y <= c:
                return p + (q - p) * max(0.0, (y - a) / (c - a))
        return table[-1][1]

    # plan of the body, seen from above: (share of the length, share of the half width)
    def outline(stations, bow, corner):
        cx, cz = corner
        x0, z0 = 1.0 - bow, 1.0 - cz
        out = [(1.0 - bow * (u / z0) ** 2, u) for u in [z0 * k / 4 for k in range(4)]]
        out += [(x0 - cx + cx * math.cos(a), z0 + cz * math.sin(a)) for a in (PI / 2 * k / 6 for k in range(7))]
        out += [(x, 1.0) for x in stations]
        back = [(-(x0 - cx + cx * math.cos(a)), z0 + cz * math.sin(a)) for a in (PI / 2 * k / 6 for k in range(6, -1,
                -1))]
        out += back + [(-(1.0 - bow * (u / z0) ** 2), u) for u in [z0 * k / 4 for k in range(3, -1, -1)]]
        return out

    wheels = (-1.45, 1.42)
    radius = 0.5
    long = 2.3
    arches = sorted({round(xc + radius * math.cos(PI * k / 12),
            4) for xc in wheels for k in range(13)} | {-0.9 + 0.3 * k for k in range(7)}, reverse=True)
    arches = [x for x in arches if abs(x) < 1.945]
    plan = outline([x / long for x in arches], 0.035, (0.115, 0.2))
    nose = [(0.3, 2.12), (0.36, 2.2), (0.44, 2.28), (0.58, 2.3), (0.68, 2.29), (0.8, 2.24), (0.9, 2.16)]
    tail = [(0.3, 2.1), (0.36, 2.19), (0.44, 2.27), (0.58, 2.3), (0.7, 2.295), (0.9, 2.265), (1.1, 2.2)]
    flank = [(0.3, 0.95), (0.36, 0.975), (0.5, 1.0), (0.7, 1.005), (0.85, 0.995), (1.2, 0.965)]
    belt = [(-2.3, 1.0), (-2.15, 1.05), (-1.5, 1.085), (-0.6, 1.085), (0.6, 1.07), (1.15, 1.05), (1.6, 1.01),
            (2.0, 0.945), (2.2, 0.885), (2.3, 0.84)]

    def sill(x):
        low = 0.34
        for xc in wheels:
            if abs(x - xc) < radius:
                low = max(low, 0.43 + math.sqrt(radius ** 2 - (x - xc) ** 2))
        return low

    def body(ux, uz, y, out=0.0):
        """A point of the lower body at height y."""
        x = ux * (mix(nose, y) if ux > 0 else mix(tail, y))
        return x + out * max(0, abs(ux) - 0.94) * 16 * math.copysign(1, ux), y, uz * mix(flank,
                y) + (out if uz >= 1 else 0)

    levels = (0.0, 0.07, 0.2, 0.42, 0.66, 0.84, 0.94, 1.0)
    across = (0.9, 0.66, 0.36, 0.0)
    grid, rims = [], []
    for ux, uz in plan:
        x = ux * long
        top = mix(belt, x)
        low = sill(x)
        right = []
        for t in levels:
            y = low + (top - low) * t
            px, py, pz = body(ux, uz, y)
            ease = max(0.0, 1 - (top - y) / 0.13) ** 2 * 0.035
            right.append((px - ease * math.copysign(1, ux) * (abs(ux) > 0.93), py, pz * (1 - ease)))
        edge = right[-1]
        crown = 0.055 * uz * uz
        deck = [(edge[0], edge[1] + crown * (1 - k * k), edge[2] * k) for k in across]
        half = right + deck
        rims.append((edge[0], edge[1], edge[2], crown))
        grid.append([(px, py, -pz) for px, py, pz in half] + [p for p in reversed(half[:-1])])
    b.sheet("blue1", grid[::-1], 42.0)

    # dark inside: wheel housings, belly
    b.cube("ink2", 4.2, 0.1, 1.5, 0, 0.27, 0, bevel=0.02)
    b.cube("ink2", 3.9, 0.5, 1.36, 0, 0.3, 0, omit="DU", bevel=0)
    for xc in wheels:
        for s in (-1, 1):
            rim = [(xc + radius * math.cos(a), 0.43 + radius * math.sin(a)) for a in (PI * k / 12 for k in range(13))]
            z = [body(x / long, 1.0, y)[2] for x, y in rim]
            inner, outer = [(x, y, s * 0.66) for x, y in rim], [(x, y, s * q) for (x, y), q in zip(rim, z)]
            b.sheet("ink1", [inner, outer] if s < 0 else [outer, inner])
            # rolled lip
            b.sweep("blue1", [(x, y, s * (q + 0.004)) for (x, y), q in zip(rim, z)], 0.017, n=6)

    # cabin: the same idea, narrower
    roof = 1.9
    shield = [(1.0, 1.25), (1.1, 1.13), (1.4, 0.8), (1.68, 0.48), (1.78, 0.37), (1.84, 0.28), (1.875, 0.14)]
    rear = [(1.0, 1.62), (1.1, 1.52), (1.4, 1.21), (1.68, 0.93), (1.78, 0.83), (1.84, 0.74), (1.875, 0.6)]
    width = [(1.0, 0.915), (1.08, 0.905), (1.72, 0.735), (1.8, 0.695), (1.85, 0.62), (1.875, 0.5)]
    shape = outline([0.6, 0.3, 0.0, -0.3, -0.6], 0.07, (0.12, 0.14))

    def cabin(ux, uz, y, out=0.0):
        f, r = mix(shield, y), -mix(rear, y)
        mid, h = (f + r) / 2, (f - r) / 2
        x, z = mid + h * ux, uz * mix(width, y)
        return x + out * (0.6 if ux > 0.9 else -0.6 if ux < -0.9 else 0), y + out * 0.5, z + (out if uz >= 1 else 0)

    grid = []
    for ux, uz in shape:
        right = [cabin(ux, uz, y) for y in (1.0, 1.1, 1.4, 1.68, 1.76, 1.81, 1.85, 1.875)]
        e = right[-1]
        right += [(e[0], e[1] + (roof - 1.875) * uz * uz * (1 - k * k), e[2] * k) for k in (0.6, 0.0)]
        grid.append([(x, y, -z) for x, y, z in right] + [p for p in reversed(right[:-1])])
    b.sheet("blue2", grid[::-1], 60.0)

    # glass, laid on the cabin a hair proud of it
    for s in (-1, 1):
        for pts in ([(-1.27, 1.135), (-0.4, 1.13), (-0.4, 1.7), (-0.79, 1.685)],
                [(-0.3, 1.13), (0.94, 1.115), (0.42, 1.655), (0.3, 1.7), (-0.3, 1.7)]):
            pts = fillet(pts, 0.05, 3, closed=True)
            face = [(x, y, s * (mix(width, y) + 0.008)) for x, y in pts]
            b.mesh("ink3", face, [tuple(range(len(face))) if s > 0 else tuple(reversed(range(len(face))))])
            b.sweep("grey2", [(x, y, z + s * 0.001) for x, y, z in face], 0.01, n=4, closed=True)
        # a reflection slants over the front pane
        for x0, x1 in ((0.12, 0.2), (0.25, 0.275)):
            q = [(x0, 1.15), (x1, 1.15), (x1 - 0.32, 1.66), (x0 - 0.32, 1.66)]
            q = [(x, y, s * (mix(width, y) + 0.0125)) for x, y in q]
            b.mesh("blue4", q, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)])
    for front in (1, -1):
        rows = []
        for y in (1.14, 1.3, 1.4, 1.55, 1.68, 1.73) if front > 0 else (1.16, 1.3, 1.4, 1.55, 1.68):
            row = []
            for k in range(9):
                u = (k / 4 - 1) * 0.84
                bow = 1.0 - 0.07 * (u / 0.86) ** 2
                x, yy, z = cabin(front * bow, abs(u), y)
                row.append((x + front * 0.014, yy + 0.008, math.copysign(z, u)))
            rows.append(row if front < 0 else row[::-1])
        b.sheet("ink3", rows)
    for z0 in (0.3, -0.35):
        b.bar("ink1", (1.155, 1.115, z0), (0.97, 1.3, z0 + 0.36), 0.018, 0.012, bevel=0.003)

    # wheels
    for xc in wheels:
        for s in (-1, 1):
            c, out = (xc, 0.43, s * 0.76), (xc, 0.43, s * 0.985)
            b.lathe("ink1", c, out, [(0.4, 0, 1), (0.424, 0.022, 1), (0.43, 0.05, 1), (0.43, 0.175, 1),
                    (0.42, 0.205, 1), (0.395, 0.222, 1), (0.31, 0.226, 1), (0.296, 0.2, 1)], n=32, caps=(True, False),
                    bevel=0)
            b.lathe("ink2", c, out, [(0.3, 0.14, 1), (0.285, 0.141, 1)], n=24, caps=(False, True), bevel=0)
            b.lathe("grey4", c, out, [(0.302, 0.205, 1), (0.285, 0.214, 1), (0.262, 0.2, 1), (0.255, 0.14, 1)], n=32,
                    caps=(False, False), bevel=0)
            b.lathe("grey4", c, out, [(0.085, 0.14, 1), (0.08, 0.19, 1), (0.055, 0.212, 1)], n=12, caps=(False, True),
                    bevel=0)
            for i in range(5):
                a = TAU * i / 5 + PI / 2
                p = (xc + 0.05 * math.cos(a), 0.43 + 0.05 * math.sin(a), s * 0.956)
                q = (xc + 0.272 * math.cos(a), 0.43 + 0.272 * math.sin(a), s * 0.95)
                b.bar("grey4", p, q, 0.085, 0.03, 0.06, 0.03, bevel=0.012)

    # shut lines, handles, rubbing strip, sills
    for s in (-1, 1):
        for x, y0 in ((-0.35, 0.4), (0.97, 0.52), (-1.2, 0.9)):
            ys = [y0, 0.55, 0.7, 0.85, 0.95, mix(belt, x) - 0.01]
            ys = [y for y in ys if y >= y0]
            lean = 0.0 if x > -1 else -0.1
            row = lambda e: [(x + e + lean * (y - 1.05), y, s * (mix(flank, y) * (1 - max(0.0,
                    1 - (mix(belt, x) - y) / 0.13) ** 2 * 0.035) + 0.0035)) for y in ys]
            left, right = row(-0.01), row(0.01)
            b.sheet("ink4", list(zip(left, right)) if s > 0 else list(zip(right, left)))
        for x in (-0.62, 0.58):
            b.curve("grey5", [(x - 0.095, 0.93, s * 0.985), (x - 0.07, 0.935, s * 1.012),
                    (x + 0.07, 0.935, s * 1.012), (x + 0.095, 0.93, s * 0.985)], 0.015, n=6)
        b.plank("grey2", [(-0.92, 0.6, s * 1.008), (-0.88, 0.6, s * 1.012), (0.84, 0.6, s * 1.012),
                (0.88, 0.6, s * 1.008)], 0.06, 0.02, bevel=0.007)
        # door mirror on its foot
        b.pillow("blue1", (0.98, 1.19, s * 1.025), (0.13, 0.13, 0.15), 0.045, seg=2, grid=1)
        b.bar("ink2", (1.0, 1.1, s * 0.88), (0.98, 1.15, s * 0.98), 0.06, 0.03)
        b.quad("blue4", *[(0.912, 1.19 + dy, s * (1.025) + dz * s) for dy, dz in ((-0.042, -0.05), (-0.042, 0.05),
                (0.042, 0.05), (0.042, -0.05))][:: s])

    # bonnet and boot lid
    def top_of(x, share):
        """A point on the deck: share of the half width, lifted a hair."""
        for p, q in zip(rims, rims[1:]):
            if q[0] <= x <= p[0]:
                t = (x - p[0]) / (q[0] - p[0] or 1)
                y, z, crown = (p[k] + (q[k] - p[k]) * t for k in (1, 2, 3))
                return x, y + crown * (1 - share * share) + 0.0045, z * share
        raise ValueError(x)

    def seam(pts):
        line = [top_of(x, share) for x, share in pts]
        rows = []
        for i, p in enumerate(line):
            a, c = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
            d = norm((c[2] - a[2], 0, a[0] - c[0]))
            rows.append((sub3(p, scale3(d, 0.01)), add3(p, scale3(d, 0.01))))
        b.sheet("two:ink4", rows)

    for s in (-1, 1):
        seam([(x, s * k) for x, k in ((1.3, 0.9), (1.6, 0.89), (1.9, 0.87), (2.02, 0.84), (2.08, 0.78), (2.11, 0.68))])
        seam([(x, s * 0.88) for x in (-1.64, -1.8, -1.95, -2.07, -2.13)])
    seam([(2.11, k) for k in (-0.68, -0.4, -0.2, 0, 0.2, 0.4, 0.68)])
    seam([(-1.64, k) for k in (-0.88, -0.5, -0.25, 0, 0.25, 0.5, 0.88)])

    def skin_patch(mat, front, us, ys, out, crease=CREASE):
        """Something let into the nose or the tail, following its curve across."""
        rows = []
        for y in ys:
            row = []
            for u in us:
                ux, uz = end_point(abs(u))
                px, py, pz = body(front * ux, uz, y)
                n = norm((front * max(0.15, 1 - (abs(u) / 1.25) ** 3), 0.12, math.copysign(max(0.0,
                        abs(u) - 0.55) * 1.6, u)))
                row.append((px + n[0] * out, py, math.copysign(pz, u) + n[2] * out))
            rows.append(row if front < 0 else row[::-1])
        b.sheet(mat, rows, crease)

    def end_point(u):
        """u: 0 in the middle of the nose, 1 where the flank begins."""
        ends = plan[:11]
        k = u * (len(ends) - 1)
        i = min(len(ends) - 2, int(k))
        (x0, z0), (x1, z1) = ends[i], ends[i + 1]
        return x0 + (x1 - x0) * (k - i), z0 + (z1 - z0) * (k - i)

    span = lambda a, c, n: [a + (c - a) * i / n for i in range(n + 1)]
    for front in (1, -1):
        skin_patch("grey1", front, span(-1, 1, 20), (0.455, 0.475, 0.525, 0.545), 0.016)
        b.cube("grey6", 0.014, 0.1, 0.5, front * 2.318, 0.5 if front > 0 else 0.68, 0, bevel=0.005)
        b.cube("blue1", 0.004, 0.1, 0.035, front * 2.3265, 0.5 if front > 0 else 0.68, -0.23 * front, omit="D", bevel=0)
    # grille, lamps, badge
    skin_patch("ink2", 1, span(-0.3, 0.3, 6), (0.64, 0.68, 0.76), 0.006)
    for y in (0.668, 0.708):
        skin_patch("grey2", 1, span(-0.29, 0.29, 6), (y, y + 0.02), 0.012)
    skin_patch("ink2", 1, span(-0.34, 0.34, 6), (0.36, 0.42), 0.006)
    for s in (-1, 1):
        skin_patch("grey5", 1, [s * v for v in span(0.36, 0.84, 8)][:: s], (0.64, 0.68, 0.74, 0.8), 0.005)
        skin_patch("light", 1, [s * v for v in span(0.385, 0.66, 5)][:: s], (0.658, 0.68, 0.74, 0.783), 0.011)
        skin_patch("red4", -1, [s * v for v in span(0.5, 0.94, 8)][:: s], (0.74, 0.8, 0.9, 0.95), 0.008)
        skin_patch("light", -1, [s * v for v in span(0.54, 0.74, 3)][:: s], (0.775, 0.8), 0.013)
    b.lathe("grey5", (2.235, 0.79, 0), (2.265, 0.8, 0), [(0.04, 0, 1), (0.036, 0.016, 1)], n=16, caps=(False, True))
    b.cube("grey5", 0.016, 0.022, 0.62, -2.288, 0.86, 0, bevel=0.005)
    b.tube("grey2", (-2.27, 0.31, 0.5), (-2.14, 0.31, 0.5), 0.032)


@remade
def fountain(b):
    b.grain = 2.2
    R = 1.5
    b.turn("grey2", [(R, 0, 1), (R, 0.09, 1), (R - 0.045, 0.13), (R - 0.06, 0.15, 1)], n=44, bevel=0.018)
    b.turn("grey3", [(R - 0.1, 0.14, 1), (R - 0.14, 0.18), (R - 0.16, 0.3), (R - 0.12, 0.48), (R - 0.05, 0.57),
            (R - 0.05, 0.61, 1)], n=44, caps=(False, False))
    b.turn("grey4", [(R - 0.06, 0.595, 1), (R, 0.615), (R + 0.0, 0.7), (R - 0.03, 0.74, 1), (R - 0.27, 0.74, 1),
            (R - 0.3, 0.72), (R - 0.3, 0.62, 1)], n=44, caps=(False, False), bevel=0.012)
    b.turn("grey2", [(R - 0.295, 0.65, 1), (R - 0.3, 0.5, 1)], n=44, caps=(False, False), bevel=0)
    b.ring("grey4", (0, 0.42, 0), R - 0.135, 0.022, axis="y")
    b.turn("blue2", [(R - 0.29, 0.55, 1), (0.1, 0.55, 1)], n=44, caps=(False, False), bevel=0)
    for r, t in ((0.5, 0.012), (0.74, 0.009), (1.02, 0.008)):
        pts = [(r * (1 + 0.008 * math.sin(5 * a)) * math.sin(a), 0.552,
                r * (1 + 0.008 * math.sin(5 * a)) * math.cos(a)) for a in (TAU * i / 32 for i in range(32))]
        b.sweep("blue3", pts, t, n=4, closed=True, flat=0.5, up=(0, 1, 0))
    b.turn("grey3", [(0.34, 0.14, 1), (0.34, 0.5, 1), (0.3, 0.56), (0.28, 0.6, 1), (0.18, 0.64), (0.13, 0.72),
            (0.15, 0.82), (0.17, 0.9), (0.12, 0.98), (0.1, 1.02, 1), (0.14, 1.04), (0.14, 1.07, 1)], n=24, eps=0.005)
    b.turn("grey4", [(0.1, 1.05, 1), (0.22, 1.07), (0.42, 1.13), (0.56, 1.22), (0.6, 1.28), (0.6, 1.305, 1),
            (0.545, 1.305, 1), (0.5, 1.25), (0.48, 1.22, 1)], n=36, caps=(False, False), bevel=0.01)
    b.turn("blue3", [(0.535, 1.275, 1), (0.05, 1.275, 1)], n=36, caps=(False, False), bevel=0)
    b.turn("grey3", [(0.11, 1.26, 1), (0.1, 1.29), (0.06, 1.33), (0.055, 1.4), (0.075, 1.44, 1)], n=20)
    b.turn("grey5", [(0.05, 1.43, 1), (0.085, 1.47), (0.09, 1.51), (0.06, 1.56), (0.025, 1.585), (0, 1.6)], n=20)
    for i in range(8):
        # water off the lip in tapering threads, and where it lands
        a = TAU * i / 8 + 0.2
        s, c = math.sin(a), math.cos(a)
        b.curve("blue4", [(0.53 * s, 1.283, 0.53 * c), (0.62 * s, 1.3, 0.62 * c), (0.69 * s, 1.18, 0.69 * c),
                (0.735 * s, 0.9, 0.735 * c), (0.755 * s, 0.55, 0.755 * c)], [0.03, 0.026, 0.018, 0.014, 0.02], n=6)
        b.sweep("blue4", [(0.76 * s + 0.055 * math.sin(TAU * k / 12), 0.553,
                0.76 * c + 0.055 * math.cos(TAU * k / 12)) for k in range(12)], 0.007, n=4, closed=True)


@remade
def ironGate(b):
    for sx in (-1, 1):
        x = sx * 1.5
        b.cube("grey2", 0.2, 3.0, 0.2, x, 0, 0, omit="DU", bevel=0.018)
        b.cube("grey2", 0.2, 0.28, 0.2, x, 0, 0, omit="D", bevel=0.024)
        b.cube("grey3", 0.17, 0.05, 0.17, x, 2.99, 0, bevel=0.012)
        b.cube("grey3", 0.2, 0.06, 0.2, x, 3.04, 0, bevel=0.018)
        b.turn("grey3", [(0.07, 3.09, 1), (0.045, 3.12), (0.085, 3.17), (0.092, 3.21), (0.07, 3.265), (0.0, 3.295)],
                x, 0, n=18)
        for y in (0.55, 2.3):
            b.turn("ink4", [(0.03, y, 1), (0.03, y + 0.18, 1)], sx * 1.385, 0.0, n=10)
    for y, t in ((0.18, 0.075), (0.85, 0.05), (2.45, 0.06)):
        b.cube("ink4", 2.78, t, 0.06, 0, y, 0, omit="LR", bevel=0.012)
    crest = lambda x: 2.62 + 0.62 * math.cos(x / 1.5 * PI / 2)
    b.plank("ink4", [(x, crest(x) - 0.14, 0) for x in (-1.38 + 2.76 * i / 24 for i in range(25))], 0.045, 0.05,
            bevel=0.01)
    for i in range(13):
        x = -1.26 + i * 0.21
        if i == 6:
            continue
        h = crest(x)
        b.tube("ink4", (x, 0.1, 0), (x, h - 0.02, 0), 0.0215, caps=(True, False))
        # gilt spear: collar, leaf
        b.turn("brass1", [(0.022, h - 0.05, 1), (0.036, h - 0.033, 1), (0.022, h - 0.015, 1)], x, 0, n=8, bevel=0,
                caps=(False, False))
        b.turn("brass1", [(0.018, h - 0.02), (0.044, h + 0.03), (0.026, h + 0.075), (0, h + 0.14)], x, 0, n=8,
                sz=0.55, eps=0.006)
    for sx in (-1, 1):
        # paired C-scrolls in the lower panel, and volutes under the crest
        for cx, flip in ((0.42, 1), (0.98, -1)):
            spiral = []
            for i in range(22):
                t = i / 21
                a = -2.6 + 5.2 * t
                r = 0.2 * (1 - 0.55 * abs(2 * t - 1) ** 2.2)
                spiral.append((sx * cx + flip * sx * r * math.cos(a), 0.545 + 1.2 * r * math.sin(a), 0))
            b.sweep("ink4", spiral, 0.015, n=6)
        b.curve("ink4", [(sx * 0.1, 2.52, 0), (sx * 0.34, 2.56, 0), (sx * 0.5, 2.72, 0), (sx * 0.42, 2.9, 0),
                (sx * 0.28, 2.86, 0), (sx * 0.28, 2.75, 0), (sx * 0.36, 2.75, 0)], 0.014, n=6)
    # where the leaves meet: a flat bar, a collar, a lock
    b.cube("ink3", 0.07, crest(0) - 0.2, 0.075, 0, 0.08, 0, bevel=0.014)
    b.turn("brass1", [(0.03, crest(0) - 0.13, 1), (0.05, crest(0) - 0.1), (0.03, crest(0) - 0.07, 1),
            (0.06, crest(0) - 0.0), (0.035, crest(0) + 0.07), (0, crest(0) + 0.15)], n=12, sz=0.7)
    b.extrude("brass2", rounded_rect(0.13, 1.56, 0.16, 0.24, 0.02, 2), 0.03, 0.085, bevel=0.01)
    b.turn_face("ink1", 0.13, 1.54, 0.0865, 0.016, n=12)
    b.mesh("ink1", [(0.123, 1.54, 0.0865), (0.137, 1.54, 0.0865), (0.145, 1.495, 0.0865), (0.115, 1.495, 0.0865)],
            [(3, 2, 1, 0)])
    b.curve("brass2", [(0.13, 1.61, 0.085), (0.13, 1.61, 0.1), (0.16, 1.61, 0.106), (0.235, 1.61, 0.106)], 0.011, n=8,
            ends=0.7)


# -- small things ------------------------------------------------------------


@remade
def flashlight(b):
    b.grain = 0.8
    y = 0.07
    b.lathe("ink4", (-0.25, y, 0), (0.25, y, 0), [(0.036, 0, 1), (0.046, 0.006), (0.048, 0.03, 1), (0.042, 0.034, 1),
            (0.044, 0.05), (0.044, 0.36, 1), (0.05, 0.37)], n=24, bevel=0.003)
    for i in range(6):
        x = -0.19 + i * 0.027
        b.lathe("grey1", (x, y, 0), (x + 0.015, y, 0), [(0.044, 0, 1), (0.0485, 0.003), (0.0485, 0.012),
                (0.044, 0.015, 1)], n=24, caps=(False, False), bevel=0)
    b.lathe("grey3", (0.11, y, 0), (0.25, y, 0), [(0.046, 0, 1), (0.05, 0.01), (0.056, 0.05), (0.066, 0.085),
            (0.07, 0.1, 1), (0.07, 0.132, 1), (0.062, 0.138, 1), (0.06, 0.128, 1)], n=28, bevel=0.003,
            caps=(False, False))
    for i in range(12):
        a = TAU * i / 12
        b.tube("grey1", (0.214, y + 0.0695 * math.cos(a), 0.0695 * math.sin(a)),
                (0.238, y + 0.0695 * math.cos(a), 0.0695 * math.sin(a)), 0.0035, n=3)
    b.lathe("glow:light:2.0", (0.236, y, 0), (0.25, y, 0), [(0.061, 0, 1), (0.04, 0.006), (0, 0.008)], n=24,
            caps=(False, False))
    b.pillow("grey1", (0.045, y + 0.045, 0), (0.08, 0.014, 0.034), 0.006, seg=1, grid=1)
    b.pillow("red4", (0.055, y + 0.053, 0), (0.034, 0.014, 0.022), 0.006, seg=2, grid=1)


@remade
def candlestick(b):
    b.turn("brass1", [(0.145, 0, 1), (0.15, 0.008), (0.148, 0.02), (0.13, 0.028, 1), (0.115, 0.032), (0.07, 0.045),
            (0.045, 0.07), (0.036, 0.085, 1)], n=32, bevel=0.004)
    b.turn("brass2", [(0.05, 0.082, 1), (0.052, 0.092), (0.032, 0.1, 1), (0.05, 0.125), (0.072, 0.16), (0.05, 0.195),
            (0.028, 0.215, 1), (0.042, 0.226), (0.028, 0.238, 1), (0.03, 0.29), (0.046, 0.365), (0.034, 0.4, 1),
            (0.05, 0.408),
                     (0.034, 0.416, 1), (0.045, 0.43), (0.08, 0.445), (0.086, 0.455), (0.08, 0.462, 1),
                     (0.05, 0.458, 1), (0.052, 0.49, 1), (0.044, 0.492, 1)], n=24, bevel=0.003)
    b.turn("grey6", [(0.04, 0.48, 1), (0.039, 0.66), (0.037, 0.692), (0.03, 0.698), (0.012, 0.69), (0, 0.688)], n=18,
            caps=(False, False))
    # wax that has run down and set
    b.curve("grey6", [(0.03, 0.697, 0.02), (0.037, 0.68, 0.0215), (0.039, 0.62, 0.0225), (0.04, 0.575, 0.0235)],
            [0.008, 0.011, 0.009, 0.013], n=8, ends=0.9)
    b.curve("grey6", [(-0.035, 0.694, 0.01), (-0.042, 0.67, 0.011), (-0.042, 0.635, 0.011)], [0.008, 0.009, 0.011],
            n=8, ends=0.9)
    b.turn("brass1", [(0.0035, 0.685, 1), (0.003, 0.712, 1)], n=5)
    b.turn("glow:brass3:3", [(0, 0.7), (0.016, 0.712), (0.022, 0.73), (0.015, 0.757), (0.005, 0.782), (0, 0.8)], n=12,
            eps=0.0015)


LANDS = {
    "wood6": [[(70, -165), (71, -155), (69, -135), (68, -110), (72, -95), (66, -85), (60, -94), (55, -82), (52, -79),
    (60, -77), (62, -72), (56, -61), (50, -57), (47, -65), (44, -67), (41, -71), (35, -76), (30, -81),
               (25, -80), (30, -85), (29, -94), (25, -97), (19, -96), (18, -92), (21, -87), (16, -88), (10, -83),
               (8, -78), (8, -82), (13, -88), (16, -95), (20, -105), (26, -110), (31, -114), (34, -119), (40, -124),
               (48, -125),
               (55, -131), (60, -145), (57, -157), (59, -163), (65, -166)], [(60, -44), (70, -54), (78, -70),
               (83, -35), (76, -20), (68, -30)]],
    "green4": [[(11, -73), (10, -63), (5, -52), (-1, -48), (-5, -36), (-10, -36), (-18, -39), (-23, -42), (-29, -49),
    (-35, -54), (-39, -59), (-46, -66), (-53, -69), (-54, -72), (-45, -75), (-33, -72), (-18, -70), (-13, -77),
                (-5, -81), (1, -80), (7, -78)],
               [(36, -6), (43, -9), (44, -2), (48, -4), (52, 4), (56, 8), (58, 7), (63, 8), (70, 20), (71, 27),
               (67, 42), (69, 60), (73, 72), (77, 100), (73, 125), (71, 145), (69, 170), (66, 179), (61, 172),
               (60, 163), (52, 157),
                (58, 156), (60, 150), (54, 137), (45, 136), (40, 128), (35, 129), (36, 126), (40, 121), (35, 119),
                (30, 122), (23, 115), (20, 107), (10, 107), (10, 104), (13, 100), (2, 103), (8, 98), (16, 95),
                (22, 90), (16, 81),
                (8, 77), (19, 73), (24, 67), (25, 58), (30, 49), (24, 53), (22, 59), (13, 44), (28, 34), (36, 36),
                (37, 28), (41, 29), (37, 23), (45, 13), (38, 16), (44, 9), (43, 4), (37, -1)],
               [(50, -6), (51, 2), (59, -3), (57, -7)], [(31, 130), (35, 138), (41, 142), (46, 143), (38, 139),
               (34, 130)]],
    "brass2": [[(36, 10), (33, 11), (31, 20), (32, 30), (30, 33), (22, 37), (12, 43), (12, 51), (4, 47), (-4, 40),
    (-15, 41), (-20, 35), (-26, 33), (-34, 26), (-35, 19), (-28, 15), (-17, 12), (-6, 12), (1, 9), (5, 5), (5, -5),
    (7, -12),
                (14, -17), (21, -17), (28, -12), (35, -6), (37, 3)], [(-13, 49), (-25, 47), (-24, 43), (-16, 44)],
               [(-12, 131), (-12, 136), (-17, 140), (-11, 142), (-20, 148), (-28, 153), (-37, 150), (-38, 143),
               (-32, 134), (-34, 118), (-26, 113), (-20, 118), (-14, 127)],
               [(7, 117), (-4, 116), (0, 109)], [(6, 95), (-5, 106), (-3, 101)],
               [(-1, 131), (-3, 141), (-10, 150), (-8, 138)]],
}


def shore(outline, lat, lon):
    """Signed distance in degrees to a coast: above nought on land."""
    k = math.cos(math.radians(max(-75, min(75, lat))))
    near, inside = 1e9, False
    for (a0, o0), (a1, o1) in zip(outline, outline[1:] + outline[:1]):
        if (a0 > lat) != (a1 > lat) and lon < o0 + (lat - a0) / (a1 - a0) * (o1 - o0):
            inside = not inside
        dx, dy = (o1 - o0) * k, a1 - a0
        px, py = (lon - o0) * k, lat - a0
        t = max(0, min(1, (px * dx + py * dy) / (dx * dx + dy * dy or 1)))
        near = min(near, math.hypot(px - dx * t, py - dy * t))
    return near if inside else -near


def continents(b, c, r, step=6):
    """The lands on a globe, their coasts cut smooth across a grid of degrees."""
    for ink, outlines in LANDS.items():
        for outline in outlines:
            lats, lons = [p[0] for p in outline], [p[1] for p in outline]
            fine = step if max(lats) - min(lats) > 25 else step / 2
            la = [min(lats) - fine + fine * i for i in range(int((max(lats) - min(lats)) / fine) + 4)]
            lo = [min(lons) - fine + fine * i for i in range(int((max(lons) - min(lons)) / fine) + 4)]
            d = [[shore(outline, a, o) for o in lo] for a in la]
            verts, normals, faces, seen = [], [], [], {}

            def put(a, o):
                key = (round(a, 3), round(o, 3))
                if key not in seen:
                    p, q = math.radians(key[0]), math.radians(key[1])
                    n = (math.cos(p) * math.sin(q), math.sin(p), math.cos(p) * math.cos(q))
                    seen[key] = len(verts)
                    verts.append(add3(c, scale3(n, r)))
                    normals.append(n)
                return seen[key]

            for i in range(len(la) - 1):
                for j in range(len(lo) - 1):
                    ring = [(la[i], lo[j], d[i][j]), (la[i], lo[j + 1], d[i][j + 1]),
                            (la[i + 1], lo[j + 1], d[i + 1][j + 1]), (la[i + 1], lo[j], d[i + 1][j])]
                    face = []
                    for p, q in zip(ring, ring[1:] + ring[:1]):
                        if p[2] > 0:
                            face.append(put(p[0], p[1]))
                        if (p[2] > 0) != (q[2] > 0):
                            t = p[2] / (p[2] - q[2])
                            face.append(put(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
                    face = [v for k, v in enumerate(face) if v != face[k - 1]]
                    if len(face) > 2:
                        faces.append(tuple(face))
            if faces:
                b.mesh(ink, verts, faces, normals)


@remade
def globe(b):
    b.grain = 1.6
    for i in range(3):
        a = TAU * i / 3
        s, c = math.sin(a), math.cos(a)
        b.curve("wood2", [(0.05 * s, 0.34, 0.05 * c), (0.16 * s, 0.33, 0.16 * c), (0.25 * s, 0.22, 0.25 * c),
                (0.37 * s, 0.07, 0.37 * c), (0.455 * s, 0.028, 0.455 * c)], [0.036, 0.045, 0.038, 0.03, 0.03], n=10,
                ends=0.8)
    b.turn("wood3", [(0.03, 0.19, 1), (0.05, 0.22), (0.07, 0.27, 1), (0.075, 0.3), (0.065, 0.36, 1), (0.04, 0.38),
            (0.05, 0.43), (0.034, 0.47, 1)], n=18)
    b.turn("brass2", [(0.045, 0.465, 1), (0.05, 0.48), (0.03, 0.5, 1)], n=16)
    centre = (0, 0.91, 0)
    b.push(*centre, rz=-0.41)
    # graduated brass meridian, a flat half hoop
    arc = [(0.405 * math.cos(a), 0.405 * math.sin(a), 0) for a in (PI * 0.5 + (PI * 1.0) * i / 26 for i in range(27))]
    b.plank("brass2", arc, 0.05, 0.02, up=(0, 0, 1), bevel=0.005)
    for s in (-1, 1):
        b.tube("brass2", (0, s * 0.365, 0), (0, s * 0.42, 0), 0.014)
        b.turn("brass3", [(0.0, s * 0.43 - 0.022), (0.022, s * 0.43), (0.0, s * 0.43 + 0.022)], n=12)
    b.ball("blue2", (0, 0, 0), 0.37, fine=36)
    b.push(0, 0, 0, ry=-0.45)
    continents(b, (0, 0, 0), 0.3728)
    b.pop()
    b.pop()
    # from the hoop down to the stem
    b.curve("brass2", [(-0.16, 0.535, 0), (-0.08, 0.5, 0), (0, 0.485, 0)], 0.018, n=8)


@remade
def magnifier(b):
    b.grain = 0.8
    c = (-0.1, 0.03, 0)
    b.turn("brass3", [(0.078, 0.018, 1), (0.094, 0.02), (0.099, 0.03), (0.094, 0.04), (0.078, 0.042, 1),
            (0.076, 0.03)], c[0], 0, n=36, caps=(False, False), bevel=0.002)
    b.turn("blue4", [(0.079, 0.024, 1), (0.05, 0.032), (0, 0.036)], c[0], 0, n=32, caps=(False, False))
    b.turn("blue4", [(0, 0.024), (0.079, 0.0241, 1)], c[0], 0, n=32, caps=(False, False), bevel=0)
    b.sheet("light", [[(c[0] + r * math.cos(a), 0.0372 - (r - 0.035) * 0.16,
            r * math.sin(a)) for a in (PI * (1.05 + 0.4 * i / 5) for i in range(6))] for r in (0.062, 0.05)][::-1])
    b.lathe("brass1", (-0.004, 0.03, 0), (0.05, 0.03, 0), [(0.012, 0, 1), (0.013, 0.02, 1), (0.02, 0.024),
            (0.02, 0.034, 1), (0.016, 0.038, 1), (0.018, 0.054, 1)], n=16, bevel=0.002)
    b.lathe("wood3", (0.046, 0.03, 0), (0.2, 0.03, 0), [(0.016, 0, 1), (0.02, 0.006), (0.0185, 0.03), (0.024, 0.08),
            (0.028, 0.115), (0.024, 0.145), (0.012, 0.154), (0, 0.155)], n=18)


@remade
def tripod(b):
    b.grain = 1.8
    b.push(0, 0, -0.12)
    for i in range(3):
        a = TAU * i / 3
        s, c = math.sin(a), math.cos(a)
        at = lambda t: ((0.66 + (0.06 - 0.66) * t) * s, 0.02 + 1.9 * t,
                (0.66 + (0.06 - 0.66) * t) * c)
        side = (0.026 * c, 0, -0.026 * s)
        # two-stage legs: twin tubes above, one below, a collar where they slide
        for k in (-1, 1):
            b.tube("grey2", add3(at(0.46), scale3(side, k)), add3(at(1.0), scale3(side, k)), 0.0175)
        b.tube("grey3", at(0.02), at(0.56), 0.019)
        b.bar("ink2", at(0.435), at(0.49), 0.085, 0.045, bevel=0.01)
        b.bar("ink2", at(0.97), at(1.02), 0.085, 0.05, bevel=0.012)
        b.lathe("ink2", at(-0.012), at(0.045), [(0.03, 0, 1), (0.034, 0.02), (0.02, 0.11, 1)], n=12)
        b.tube("grey3", (0.02 * s, 0.93, 0.02 * c), at(0.53), 0.008)
    b.turn("grey3", [(0.02, 0.84, 1), (0.02, 1.8, 1)], n=14)
    b.turn("ink2", [(0.03, 0.9, 1), (0.034, 0.91), (0.034, 0.95), (0.03, 0.96, 1)], n=14)
    b.turn("ink2", [(0.06, 1.83, 1), (0.08, 1.85), (0.08, 1.91), (0.045, 1.94, 1), (0.04, 1.985, 1)], n=20)
    b.tube("grey3", (0.0, 1.95, 0.0), (0.0, 2.0, -0.1), 0.014)
    b.tube("grey3", (0.03, 1.95, -0.03), (0.14, 1.82, -0.36), 0.0095)
    b.lathe("ink2", (0.12, 1.845, -0.3), (0.15, 1.81, -0.4), [(0.014, 0, 1), (0.019, 0.02), (0.017, 0.07),
            (0.014, 0.11, 1)], n=10)
    b.shell("ink3", [(1.975, 0.1, 0.085), (2.04, 0.1, 0.085)], corner=0.02, k=2, bevel=0.01)
    # the camera: body, prism, grip, lens, flash
    body = [(-0.23, 2.045), (0.23, 2.045), (0.235, 2.07), (0.235, 2.26), (0.22, 2.285), (0.1, 2.295), (0.055, 2.35),
            (-0.03, 2.352), (-0.08, 2.295), (-0.22, 2.285), (-0.235, 2.26), (-0.235, 2.07)]
    b.extrude("ink4", body, -0.08, 0.075, bevel=0.02, seg=2)
    b.extrude("grey4", [(-0.232, 2.255), (0.232, 2.255), (0.22, 2.288), (0.1, 2.299), (0.056, 2.354), (-0.03, 2.356),
            (-0.08, 2.299), (-0.22, 2.288)], -0.083, 0.079, bevel=0.014, seg=2)
    b.pillow("ink2", (-0.19, 2.155, 0.085), (0.09, 0.2, 0.07), 0.03, seg=2, grid=1)
    lens = (0.03, 2.17, 0.07)
    b.lathe("ink2", lens, add3(lens, (0, 0, 0.2)), [(0.1, 0, 1), (0.1, 0.03, 1), (0.088, 0.034, 1), (0.088, 0.08, 1),
            (0.094, 0.084, 1), (0.094, 0.125, 1), (0.086, 0.13, 1), (0.09, 0.2, 1), (0.08, 0.203, 1),
            (0.066, 0.17, 1)], n=28, caps=(False, False), bevel=0.003)
    b.lathe("grey4", add3(lens, (0, 0, 0.055)), add3(lens, (0, 0, 0.063)), [(0.0895, 0, 1), (0.0895, 0.008, 1)], n=28,
            caps=(False, False), bevel=0)
    b.lathe("blue3", add3(lens, (0, 0, 0.165)), add3(lens, (0, 0, 0.19)), [(0.068, 0, 1), (0.05, 0.012), (0, 0.018)],
            n=24, caps=(False, False))
    b.sheet("light", [[(0.03 + r * math.cos(a), 2.17 + r * math.sin(a), 0.2565 - (r - 0.03) * 0.25) for a in (1.9,
            2.2, 2.5)] for r in (0.046, 0.032)][::-1])
    b.turn("grey4", [(0.028, 2.295, 1), (0.028, 2.318, 1)], 0.155, 0, n=16, bevel=0.004)
    b.turn("grey4", [(0.018, 2.29, 1), (0.018, 2.312, 1)], -0.19, 0.03, n=12, bevel=0.003)
    b.cube("ink2", 0.06, 0.022, 0.06, 0.012, 2.35, 0, omit="D", bevel=0.006)
    b.pillow("grey5", (0.012, 2.365, 0.0), (0.13, 0.07, 0.11), 0.014, seg=2, grid=1)
    b.cube("light", 0.105, 0.045, 0.006, 0.012, 2.343, 0.055, omit="B", bevel=0)
    b.curve("ink2", [(0.235, 2.25, 0), (0.275, 2.15, 0.01), (0.27, 1.98, 0.02), (0.19, 1.9, 0.03), (0.1, 1.97, 0.06)],
            0.008, n=5)
    b.pop()


DIGITS = {
    1: [[(-0.05, 0.165), (0.01, 0.215), (0.01, 0.0)]],
    2: [[*arc2(0.0, 0.155, 0.055, PI * 0.95, -PI * 0.18, 18), (-0.055, 0.012), (0.062, 0.012)]],
    3: [[*arc2(-0.004, 0.162, 0.05, PI * 0.85, -PI * 0.5, 16), *arc2(-0.004, 0.06, 0.054, PI * 0.5, -PI * 0.85, 16)]],
    4: [[(0.028, 0.0), (0.028, 0.212), (-0.062, 0.07), (0.066, 0.07)]],
}


def marker(b, number):
    """A folded plastic tent with its number on both sides."""
    for sz in (-1, 1):
        lo, hi = sz * 0.096, sz * 0.01
        t = 0.008
        b.hexa("brass3", [(-0.125, 0, lo + t / 2), (0.125, 0, lo + t / 2), (0.125, 0, lo - t / 2),
                (-0.125, 0, lo - t / 2)],
               [(-0.11, 0.294, hi + t / 2), (0.11, 0.294, hi + t / 2), (0.11, 0.294, hi - t / 2),
               (-0.11, 0.294, hi - t / 2)], bevel=0.0035)
    b.capsule("brass3", (-0.1, 0.291, 0), (0.1, 0.291, 0), 0.0135, n=10)
    tilt = math.atan2(0.086, 0.294)
    for turn in (0, PI):
        b.push(0, 0, 0, ry=turn)
        b.push(0, 0.035, 0.0 + 0.096 - 0.035 * 0.086 / 0.294 + 0.0058, rx=-tilt)
        for line in DIGITS[number]:
            half = 0.017
            left, right = [], []
            for i, p in enumerate(line):
                a, c = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
                d0 = (p[0] - a[0], p[1] - a[1]) if i else (c[0] - p[0], c[1] - p[1])
                d1 = (c[0] - p[0], c[1] - p[1]) if i < len(line) - 1 else d0
                l0, l1 = math.hypot(*d0), math.hypot(*d1)
                n0, n1 = (-d0[1] / l0, d0[0] / l0), (-d1[1] / l1, d1[0] / l1)
                k = half / max(0.35, (1 + n0[0] * n1[0] + n0[1] * n1[1]) / 2) / 2
                n = ((n0[0] + n1[0]) * k, (n0[1] + n1[1]) * k)
                left.append((p[0] + n[0], p[1] + n[1], 0))
                right.append((p[0] - n[0], p[1] - n[1], 0))
            b.sheet("ink1", list(zip(right, left))[::-1])
        b.pop()
        b.pop()


for count in DIGITS:
    REMADE["evidenceMarker" + (str(count) if count > 1 else "")] = lambda b, count=count: marker(b, count)


# -- output ------------------------------------------------------------------

LIMIT = 6 * 1024 * 1024


def make(name):
    """One prop, either remade or by its props.py function on the finer shared pieces."""
    b = Fine()
    if name in REMADE:
        REMADE[name](b)
        return b
    plain = {k: getattr(props, k) for k in SHARED}
    vars(props).update(SHARED)
    props.MODELS[name](b)
    vars(props).update(plain)
    return b


def build(wanted=None):
    stats = {}
    for name in wanted or props.MODELS:
        b = make(name)
        emit(name, b)
        stats[name] = b.triangles()
    return stats


def check(path):
    """Read the file back and hold it against PROP_SIZES, as tests/models.test.ts does with props.glb."""
    data = open(path, "rb").read()
    doc = json.loads(data[20 : 20 + struct.unpack("<I", data[12:16])[0]])
    src = open(os.path.join(lib.ROOT, "src", "engine", "models.ts"), encoding="utf-8").read()
    block = src[src.index("export const PROP_SIZES") : src.index("as const satisfies")]
    sizes = {m[0]: tuple(float(v) for v in m[1:]) for m in
             re.findall(r"^\s+(\w+): \[([\d.]+), ([\d.]+), ([\d.]+)\],", block, re.M)}
    wrong = [] if len(data) < LIMIT else [f"{len(data)} bytes"]
    boxes = {}
    for node in doc["nodes"]:
        if {"translation", "rotation", "scale", "matrix"} & node.keys():
            wrong.append(f"{node['name']}: its origin has moved")
        reach = []
        for prim in doc["meshes"][node["mesh"]]["primitives"]:
            if sorted(prim["attributes"]) != ["NORMAL", "POSITION"]:
                wrong.append(f"{node['name']}: {sorted(prim['attributes'])}")
            at = doc["accessors"][prim["attributes"]["POSITION"]]
            reach.append((at["min"], at["max"]))
        boxes[node["name"]] = [(min(r[0][i] for r in reach), max(r[1][i] for r in reach)) for i in range(3)]
    for m in doc["materials"]:
        key = re.fullmatch(r"(?:ds:)?(?:glow:(\w+):\d+(?:\.\d+)?|(\w+))", m["name"])
        if not key or (key[1] or key[2]) not in lib.PALETTE:
            wrong.append(f"ink {m['name']}")
    wrong += [f"{name}: not in PROP_SIZES" for name in boxes.keys() - sizes.keys()]
    for name, size in sizes.items():
        if name not in boxes:
            wrong.append(f"{name}: missing")
            continue
        for axis, (want, (lo, hi)) in enumerate(zip(size, boxes[name])):
            if abs(hi - lo - want) > max(0.05, want * 0.08):
                wrong.append(f"{name}: {'xyz'[axis]} is {hi - lo:.3f}, not {want}")
            if axis != 1 and abs(hi + lo) / 2 > want * 0.1:
                wrong.append(f"{name}: off centre along {'xyz'[axis]} by {(hi + lo) / 2:.3f}")
        if not -0.03 < boxes[name][1][0] < 0.11:
            wrong.append(f"{name}: stands at {boxes[name][1][0]:.3f}")
    for line in wrong:
        print("NOIR wrong:", line)
    return not wrong


def main():
    wanted = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    lib.reset()
    stats = build(wanted)
    for name, n in stats.items():
        print(f"NOIR {name}: {n}")
    if wanted:
        return
    lib.export(OUT)
    lib.shrink(OUT, quantize=False)
    fine = check(OUT)
    print(f"NOIR props-anime: {len(stats)} models, {sum(stats.values())} triangles, {os.path.getsize(OUT)} bytes")
    if not fine:
        sys.exit(1)


if __name__ == "__main__":
    main()
