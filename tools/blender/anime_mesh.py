"""
A smooth mesh builder for the anime cast (docs/ANIME.md).

Same coordinates as lib.py: authored in THREE's (x right, y up, z toward the camera)
and turned to Blender's on output. Unlike lib.Builder every vertex carries its own
normal, so that a face can be shaded as an egg and a lapel as the chest it lies on.

Three ideas do most of the work:
  grid   a net of points: lofts, limbs, heads, coats, shells;
  ruled  a flat or thick patch drawn in two dimensions and laid on a curved surface:
         eyes, lips, ink lines, lapels, pockets;
  lock   a tapering lens-shaped wisp swept along a curve: hair and beards.
"""

import math

import bpy
import lib
from lib import IDENTITY, PALETTE, TAU, _apply, _mul, add3, cross, euler, norm, scale3, sub3

KINDS = ("skin", "hair", "eye", "line")

# How finely the next person is cut: 1 for the lead, less for those one meets once.
fine = 1.0


def parts_of(n, least=3):
    return max(least, round(n * fine))


def thin(values):
    """Every station of a net for the lead; for the others the ones between are left out where they are close."""
    if fine >= 0.8:
        return list(values)
    keep = [values[0]]
    for i, v in enumerate(values[1:-1], 1):
        if i % 4 != 2:
            keep.append(v)
    return [*keep, values[-1]]


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def size(a):
    return math.sqrt(dot(a, a))


def mix(a, b, t):
    return a + (b - a) * t


def mix3(a, b, t):
    return (mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t))


def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def smooth(lo, hi, v):
    t = clamp((v - lo) / (hi - lo))
    return t * t * (3 - 2 * t)


def bell(v, width):
    return math.exp(-((v / width) ** 2))


def pchip(pairs):
    """A smooth curve through (x, y) pairs that never overshoots them."""
    xs, ys = [p[0] for p in pairs], [p[1] for p in pairs]
    n = len(xs)
    if n == 1:
        return lambda v: ys[0]
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]
    d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [d[0]] + [0.0] * (n - 2) + [d[-1]]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] > 0:
            a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (a + b) / (a / d[i - 1] + b / d[i])

    def at(v):
        if v <= xs[0]:
            return ys[0]
        if v >= xs[-1]:
            return ys[-1]
        i = next(i for i in range(n - 1) if v <= xs[i + 1])
        t = (v - xs[i]) / h[i]
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i]
                + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1])

    return at


def even(count):
    return [i / (count - 1) for i in range(count)]


def spline(points, count=None, at=None):
    """Points along a Catmull-Rom curve through `points` (any dimension), evenly in length."""
    if len(points) == 1:
        return [tuple(points[0])] * (count or len(at))
    pts = [tuple(p) for p in points]
    knots = [0.0]
    for a, b in zip(pts, pts[1:]):
        knots.append(knots[-1] + max(1e-6, math.sqrt(sum((v - u) ** 2 for u, v in zip(a, b)))))
    n = len(pts)
    dims = range(len(pts[0]))

    def slope(i):
        if i == 0 or i == n - 1:
            j = 0 if i == 0 else n - 2
            return [(pts[j + 1][e] - pts[j][e]) / (knots[j + 1] - knots[j]) for e in dims]
        a, b = knots[i] - knots[i - 1], knots[i + 1] - knots[i]
        return [((pts[i][e] - pts[i - 1][e]) / a * b + (pts[i + 1][e] - pts[i][e]) / b * a) / (a + b) for e in dims]

    slopes = [slope(i) for i in range(n)]
    out = []
    for u in at or even(count):
        s = clamp(u) * knots[-1]
        i = next((i for i in range(n - 1) if s <= knots[i + 1]), n - 2)
        h = knots[i + 1] - knots[i]
        t = (s - knots[i]) / h
        t2, t3 = t * t, t * t * t
        out.append(tuple(
            (2 * t3 - 3 * t2 + 1) * pts[i][e] + (t3 - 2 * t2 + t) * h * slopes[i][e]
            + (3 * t2 - 2 * t3) * pts[i + 1][e] + (t3 - t2) * h * slopes[i + 1][e] for e in dims))
    return out


def ring_point(a, rx, rz, sq=1.0):
    """A rounded-square ring: a is measured from the front, +pi/2 is +x. sq under 1 is boxier."""
    s, c = math.sin(a), math.cos(a)
    return rx * math.copysign(abs(s) ** sq, s), rz * math.copysign(abs(c) ** sq, c)


class Sculpt:
    """The parts of one node: (ink or inks per face, vertices, faces, normals)."""

    def __init__(self):
        self.parts = []
        self.stack = [(IDENTITY, (0.0, 0.0, 0.0))]

    def push(self, x=0.0, y=0.0, z=0.0, rx=0.0, ry=0.0, rz=0.0):
        r, t = self.stack[-1]
        self.stack.append((_mul(r, euler(rx, ry, rz)), add3(_apply(r, (x, y, z)), t)))

    def pop(self):
        self.stack.pop()

    def mesh(self, ink, verts, faces, normals=None, follow=False):
        """
        follow: turn each face to agree with the given normals, for patches that were
        drawn without thinking which way round they run.
        """
        inks = ink if isinstance(ink, list) else [ink] * len(faces)
        kept, kept_inks = [], []
        for face, one in zip(faces, inks):
            # a net drawn to a point leaves faces with corners in the same place
            slim = [v for i, v in enumerate(face) if size(sub3(verts[v], verts[face[i - 1]])) > 1e-6]
            if len(slim) < 3 or len(set(slim)) < 3:
                continue
            n = self._face(verts, slim)
            if size(n) < 1e-12:
                continue
            if follow and dot(n, [sum(normals[v][e] for v in slim) for e in range(3)]) < 0:
                slim.reverse()
            kept.append(tuple(slim))
            kept_inks.append(one)
        if not kept:
            return
        if normals is None:
            normals = self._round(verts, kept)
        r, t = self.stack[-1]
        self.parts.append((kept_inks, [add3(_apply(r, v), t) for v in verts], kept,
                           [norm(_apply(r, n)) for n in normals]))

    @staticmethod
    def _face(verts, face):
        """Newell's normal, as long as twice the area."""
        n = [0.0, 0.0, 0.0]
        for i, v in enumerate(face):
            a, b = verts[face[i - 1]], verts[v]
            n[0] += (a[1] - b[1]) * (a[2] + b[2])
            n[1] += (a[2] - b[2]) * (a[0] + b[0])
            n[2] += (a[0] - b[0]) * (a[1] + b[1])
        return tuple(n)

    def _round(self, verts, faces):
        """Normals that are smooth over the part, also where several vertices share a place."""
        key = lambda v: (round(v[0], 5), round(v[1], 5), round(v[2], 5))
        total = {}
        for face in faces:
            n = self._face(verts, face)
            for i, v in enumerate(face):
                # weigh by the corner's angle as well, so a fan of slivers does not lead
                a, b = sub3(verts[face[i - 1]], verts[v]), sub3(verts[face[(i + 1) % len(face)]], verts[v])
                la, lb = size(a), size(b)
                angle = math.acos(clamp(dot(a, b) / (la * lb), -1, 1)) if la and lb else 0.0
                k = key(verts[v])
                total[k] = add3(total.get(k, (0, 0, 0)), scale3(norm(n), angle))
        return [total.get(key(v), (0, 1, 0)) for v in verts]

    # -- nets ------------------------------------------------------------------
    def grid(self, ink, rows, closed=False, normals=None, flip=False, follow=False):
        """
        rows: lists of points, all as long as each other, running right as seen from
        outside, row above row. ink may be a function of (row, column).
        """
        w = len(rows[0])
        verts = [p for row in rows for p in row]
        flat = [n for row in normals for n in row] if normals else None
        faces, inks = [], []
        for k in range(len(rows) - 1):
            for i in range(w if closed else w - 1):
                j = (i + 1) % w
                quad = (k * w + i, k * w + j, (k + 1) * w + j, (k + 1) * w + i)
                faces.append(quad[::-1] if flip else quad)
                inks.append(ink(k, i) if callable(ink) else ink)
        self.mesh(inks, verts, faces, flat, follow)

    def loft(self, ink, rings, n=20, sq=1.0, rows=None, lo=None, hi=None, bump=None, normal=None):
        """
        rings: (y, rx, rz[, x[, z]]) bottom to top, joined by a smooth curve of `rows` rows.
        lo, hi: None leaves the end open, 0 closes it flat, a height rounds it off.
        bump(a, y) pushes the skin out. normal(point, own) may overrule the shading.
        """
        n = parts_of(n, 8)
        rows = rows and parts_of(rows, 4)
        rings = [tuple(r) + (0.0,) * (5 - len(r)) for r in rings]
        if rings[0][0] > rings[-1][0]:
            rings = rings[::-1]
            lo, hi = hi, lo
        if rows:
            rings = spline(rings, rows)
        first, last = rings[0], rings[-1]
        quarter = (0.42, 0.78, 1.0)
        dome = lambda r, h, q: (r[0] + h * math.sin(q * math.pi / 2), r[1] * max(1e-4, math.cos(q * math.pi / 2)),
                                r[2] * max(1e-4, math.cos(q * math.pi / 2)), r[3], r[4])
        if lo:
            rings = [dome(first, -lo, q) for q in reversed(quarter)] + rings
        if hi:
            rings = rings + [dome(last, hi, q) for q in quarter]
        net = []
        for y, rx, rz, x, z in rings:
            row = []
            for i in range(n):
                a = TAU * i / n
                px, pz = ring_point(a, rx, rz, sq)
                if bump:
                    out = bump(a, y)
                    px += out * math.sin(a)
                    pz += out * math.cos(a)
                row.append((x + px, y, z + pz))
            net.append(row)
        start = len(self.parts)
        self.grid(ink, net, closed=True)
        if normal:
            self.shade(start, normal)
        for end, r, y_dir in ((lo, net[0], -1), (hi, net[-1], 1)):
            if end == 0:
                face = tuple(range(n)) if y_dir > 0 else tuple(reversed(range(n)))
                one = ink(0 if y_dir < 0 else len(net) - 2, 0) if callable(ink) else ink
                self.mesh(one, r, [face], [(0, y_dir, 0)] * n)

    def shade(self, start, normal):
        """Overrule the normals of every part from number `start` on."""
        for i in range(start, len(self.parts)):
            inks, verts, faces, normals = self.parts[i]
            self.parts[i] = (inks, verts, faces, [norm(normal(v, n)) for v, n in zip(verts, normals)])

    def ball(self, ink, c, r, n=16, m=8):
        n, m = parts_of(n, 6), parts_of(m, 4)
        rx, ry, rz = (r, r, r) if isinstance(r, (int, float)) else r
        rows = []
        for k in range(m + 1):
            e = -math.pi / 2 + math.pi * k / m
            ce = max(1e-5, math.cos(e))
            rows.append([(c[0] + rx * ce * math.sin(TAU * i / n), c[1] + ry * math.sin(e),
                          c[2] + rz * ce * math.cos(TAU * i / n)) for i in range(n)])
        self.grid(ink, rows, closed=True)

    def tube(self, ink, points, r, n=8, count=None, flat=1.0, up=None, caps=True, loop=False):
        """
        A rod along a curve. r: a radius, or radii spread along it. flat under 1 squashes
        the section across `up`.
        """
        n = max(5, parts_of(n, 5)) if n > 5 else n
        pts = spline(points, parts_of(count, 3)) if count else [tuple(p) for p in points]
        m = len(pts)
        radii = [r] * m if isinstance(r, (int, float)) else [v[0] for v in spline([(v,) for v in r], at=None, count=m)] \
            if not callable(r) else [r(i / (m - 1)) for i in range(m)]
        side = None
        rows = []
        for i, p in enumerate(pts):
            if loop:
                t = norm(sub3(pts[(i + 1) % m], pts[i - 1]))
            else:
                t = norm(sub3(pts[min(i + 1, m - 1)], pts[max(i - 1, 0)]))
            if side is None:
                ref = up or ((0, 1, 0) if abs(t[1]) < 0.9 else (0, 0, 1))
                side = norm(cross(ref, t))
            else:
                side = norm(sub3(side, scale3(t, dot(side, t))))
            lift = cross(t, side)
            row = []
            for k in range(n):
                a = TAU * k / n
                row.append(add3(p, add3(scale3(side, radii[i] * math.cos(a)), scale3(lift, radii[i] * flat * math.sin(a)))))
            rows.append(row)
        if loop:
            rows.append(rows[0])
        elif caps:
            # rounded ends
            a, b = pts[0], pts[-1]
            ta, tb = norm(sub3(pts[0], pts[1])), norm(sub3(pts[-1], pts[-2]))
            tip = lambda row, c, t, rad: [add3(add3(c, scale3(sub3(p, c), 0.6)), scale3(t, rad * 0.55)) for p in row]
            if n > 7:
                rows = [tip(rows[0], a, ta, radii[0])] + rows + [tip(rows[-1], b, tb, radii[-1])]
            rows = [[add3(a, scale3(ta, radii[0] * 0.75))] * n] + rows + [[add3(b, scale3(tb, radii[-1] * 0.75))] * n]
        self.grid(ink, rows, closed=True)

    def box(self, ink, c, s, rot=(0, 0, 0), bevel=0.01):
        """A box by centre and size with its edges taken off."""
        half = [v / 2 for v in s]
        b = min(bevel, *(h * 0.8 for h in half))
        m = euler(*rot)
        corner = {}
        verts, normals = [], []
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    for axis in range(3):
                        sign = (sx, sy, sz)
                        p = [sign[e] * (half[e] - (0 if e == axis else b)) for e in range(3)]
                        corner[sign, axis] = len(verts)
                        verts.append(add3(_apply(m, p), c))
                        normals.append(_apply(m, [sign[e] if e == axis else 0 for e in range(3)]))
        faces = []
        for axis in range(3):
            u, v = (axis + 1) % 3, (axis + 2) % 3
            for s0 in (-1, 1):
                def sign(a, b):
                    out = [0, 0, 0]
                    out[axis], out[u], out[v] = s0, a, b
                    return tuple(out)
                faces.append(tuple(corner[sign(a, b), axis] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))))
                # the edge running along `axis`, between faces u and v
            for a in (-1, 1):
                for b2 in (-1, 1):
                    def edge(e):
                        out = [0, 0, 0]
                        out[axis], out[u], out[v] = e, a, b2
                        return tuple(out)
                    faces.append((corner[edge(-1), u], corner[edge(1), u], corner[edge(1), v], corner[edge(-1), v]))
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    faces.append(tuple(corner[(sx, sy, sz), axis] for axis in range(3)))
        # every face outward
        out = []
        for face in faces:
            mid = scale3([sum(verts[i][e] for i in face) for e in range(3)], 1 / len(face))
            out.append(face if dot(self._face(verts, face), sub3(mid, c)) > 0 else face[::-1])
        self.mesh(ink, verts, out, normals)

    # -- drawing on a surface ------------------------------------------------------
    def ruled(self, ink, surf, left, right, off, rows=10, cols=3, thick=0.0, raw=False, bevel=0.006, at=None):
        """
        The patch between two curves drawn in (x, y), laid on surf(x, y, off) -> point, normal.
        thick: how deep its edges go down, which makes a cloth of it; 0 is a drawing.
        """
        if not raw:
            rows = parts_of(rows, min(rows, 4))
            left, right = spline(left, rows, at), spline(right, rows, at)
        across = even(cols + 1)
        if thick:
            width = max(1e-4, max(math.hypot(r[0] - l[0], r[1] - l[1]) for l, r in zip(left, right)))
            e = min(0.3, bevel / width)
            across = [0.0, e, *(mix(e, 1 - e, v) for v in across[1:-1]), 1 - e, 1.0]
        flat = [[(mix(l[0], r[0], v), mix(l[1], r[1], v)) for v in across] for l, r in zip(left, right)]
        net = [[surf(x, y, off) for x, y in row] for row in flat]
        pts = [[p for p, _ in row] for row in net]
        ns = [[n for _, n in row] for row in net]
        if not thick:
            self.grid(ink, pts, normals=ns, follow=True)
            return
        m, w = len(pts), len(pts[0])
        # the top, its rim rolled over, and a skirt down into what it lies on
        top = [row[:] for row in pts]
        shade = [row[:] for row in ns]
        low = {}
        for k in range(m):
            for i in range(w):
                if 0 < k < m - 1 and 0 < i < w - 1:
                    continue
                inner = pts[clampi(k, 1, m - 2)][clampi(i, 1, w - 2)] if m > 2 else pts[k][clampi(i, 1, w - 2)]
                n = ns[k][i]
                out = sub3(pts[k][i], inner)
                out = sub3(out, scale3(n, dot(out, n)))
                out = norm(out) if size(out) > 1e-6 else n
                top[k][i] = add3(pts[k][i], scale3(n, -thick * 0.25))
                shade[k][i] = norm(add3(n, scale3(out, 0.8)))
                low[k, i] = (add3(pts[k][i], scale3(n, -thick)), norm(add3(out, scale3(n, 0.2))))
        rows_out, normals_out = [], []
        edge = lambda k: [low[k, clampi(i - 1, 0, w - 1)] for i in range(w + 2)]
        for k in range(-1, m + 1):
            if k in (-1, m):
                row = edge(clampi(k, 0, m - 1))
            else:
                row = [low[k, 0], *zip(top[k], shade[k]), low[k, w - 1]]
            rows_out.append([p for p, _ in row])
            normals_out.append([n for _, n in row])
        self.grid(ink, rows_out, normals=normals_out, follow=True)

    def stroke(self, ink, surf, points, widths, off, rows=10, cols=1):
        """An ink line: a curve through 2D points, as wide along it as `widths` say."""
        rows = parts_of(rows, min(rows, 5))
        path = spline(points, rows)
        wide = [v[0] for v in spline([(w,) for w in widths], rows)] if len(widths) > 2 else \
            [mix(widths[0], widths[-1], i / (rows - 1)) for i in range(rows)]
        left, right = [], []
        for i, (x, y) in enumerate(path):
            a, b = path[max(0, i - 1)], path[min(rows - 1, i + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            d = math.hypot(dx, dy) or 1.0
            half = max(0.0, wide[i]) / 2
            left.append((x - dy / d * half, y + dx / d * half))
            right.append((x + dy / d * half, y - dx / d * half))
        self.ruled(ink, surf, left, right, off, cols=cols, raw=True)

    # -- hair ------------------------------------------------------------------------
    def lock(self, ink, points, ups, widths, highs, count=9, calm=0.5, keel=0.5, sides=6):
        """
        A wisp along a curve: lens-shaped across, pointed where its width goes to nothing.
        ups: the way out of the head at each point. calm: how far its shading follows the
        head instead of itself.
        """
        count = parts_of(count, min(count, 5))
        pts = spline(points, count)
        outs = [norm(v) for v in spline(ups, count)] if len(ups) > 1 else [norm(ups[0])] * count
        pick = lambda vals: [v[0] for v in spline([(v,) for v in vals], count)] if len(vals) > 1 else [vals[0]] * count
        ws, hs = pick(widths), pick(highs)
        rows, guide = [], []
        for i, p in enumerate(pts):
            t = norm(sub3(pts[min(i + 1, count - 1)], pts[max(i - 1, 0)]))
            up = norm(sub3(outs[i], scale3(t, dot(outs[i], t))))
            side = cross(up, t)
            w, h = max(0.0, ws[i]) / 2, max(0.0, hs[i])
            # left edge, over the ridge, right edge, and back underneath
            shape = ((-1, 0), (-keel, 0.78), (0.12, 1.0), (keel + 0.12, 0.72), (1, 0), (0, -0.7)) if sides == 6 else \
                ((-1, 0), (0.1, 1.0), (1, 0), (0, -0.7))
            rows.append([add3(p, add3(scale3(side, w * a), scale3(up, h * b))) for a, b in shape])
            guide.append(up)
        start = len(self.parts)
        self.grid(ink, [row[::-1] for row in rows], closed=True)
        if calm and len(self.parts) > start:
            inks, verts, faces, normals = self.parts[start]
            m = len(rows[0])
            self.parts[start] = (inks, verts, faces, [
                norm(add3(scale3(nn, 1 - calm), scale3(guide[i // m], calm if dot(nn, guide[i // m]) > -0.2 else 0)))
                for i, nn in enumerate(normals)])

    # -- after the fact ---------------------------------------------------------------
    def remap(self, move, squash=(1.0, 1.0, 1.0)):
        """Move every vertex; squash tells the normals how the axes were scaled."""
        self.parts = [
            (inks, [move(v) for v in verts], faces, [norm([n[e] / squash[e] for e in range(3)]) for n in normals])
            for inks, verts, faces, normals in self.parts]

    def triangles(self):
        return sum(len(f) - 2 for _, _, faces, _ in self.parts for f in faces)


def clampi(v, lo, hi):
    return max(lo, min(max(lo, hi), v))


# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

_materials = {}
_count = 0


def reset():
    global _count
    lib.reset()
    _materials.clear()
    _count = 0


def material(name):
    if name in _materials:
        return _materials[name]
    key = name.split(":")[-1]
    kind = name.removeprefix("ds:").split(":")[:-1]
    if key not in PALETTE or kind and kind[0] not in KINDS:
        raise ValueError(f"no such ink: {name!r}")
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*(linear(PALETTE[key])), 1.0)
    mat.use_backface_culling = not name.startswith("ds:")
    _materials[name] = mat
    return mat


def linear(hexa):
    return [(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
            for c in (int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5))]


def emit(name, sculpt, parent, origin=(0, 0, 0)):
    """One mesh object of a sculpt; `origin` becomes its zero."""
    global _count
    slots, verts, normals, faces, index = {}, [], [], [], []
    for inks, pverts, pfaces, pnormals in sculpt.parts:
        base = len(verts)
        for v, n in zip(pverts, pnormals):
            x, y, z = sub3(v, origin)
            verts.append((x, -z, y))
            normals.append((n[0], -n[2], n[1]))
        for face, ink in zip(pfaces, inks):
            faces.append(tuple(base + i for i in face))
            index.append(slots.setdefault(ink, len(slots)))
    mesh = bpy.data.meshes.new(f"a{_count}")
    _count += 1
    mesh.from_pydata(verts, [], faces)
    for ink in slots:
        mesh.materials.append(material(ink))
    mesh.polygons.foreach_set("material_index", index)
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    mesh.update()
    mesh.normals_split_custom_set_from_vertices(normals)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj
