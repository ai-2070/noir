"""
The heads of the anime cast: one skull with many faces.

Face drawings are made in "face units": x sideways, y up from the chin, where the whole
skull is 0.5 high. The skull is a net of level sections, and every eye, lip and line is a
flat drawing laid on that same surface, so nothing floats and nothing sinks in.
"""

import math

from anime_mesh import Sculpt, add3, bell, clamp, mix, mix3, norm, parts_of, pchip, scale3, smooth, spline, sub3, thin
from characters import lower
from lib import TAU, cross

H = 0.5  # chin to crown in face units
RAD = math.pi / 180

# what a face is made of, unless the person says otherwise (anime_cast.py)
MAN = dict(
    scale=0.965,
    high=1.0,  # length of the face below the brow
    width=0.190,  # half-breadth at the temples
    cheek=0.179, jaw=0.140, chin=0.064,
    chin_out=0.006, brow_out=0.004, bone=0.007, hollow=0.0, back=0.215,
    nose=dict(out=0.046, wide=1.0, tip=0.143, hump=0.0),
    lips=0.0,
    neck=0.088,
    eye=dict(inner=0.035, width=0.091, up=0.0215, lo=0.0165, tilt=0.004, peak=0.45, hood=0.0, iris=0.0205, ink="brown",
             lash=0.0062, wing=0.006, crease=0.010, under=0.5, y=0.236, white="grey6", lower=0.0022),
    brow=dict(y=0.287, x0=0.026, x1=0.137, thick=0.0135, arch=0.010, tilt=0.004, taper=0.3, rough=0.0),
    mouth=dict(y=0.083, wide=0.040, curve=-0.001, lip=None, full=0.0),
    lines=(),
    line="wood3",  # the ink for creases in the skin
    ear=1.0,
)
WOMAN = dict(
    MAN, scale=0.920, width=0.188, cheek=0.174, jaw=0.123, chin=0.053, chin_out=0.0, brow_out=0.0, bone=0.005,
    nose=dict(out=0.036, wide=0.78, tip=0.144, hump=0.0), neck=0.066, lips=0.003,
    eye=dict(MAN["eye"], width=0.092, up=0.0275, lo=0.0185, tilt=0.006, iris=0.0240, lash=0.0088, wing=0.012, crease=0.011),
    brow=dict(y=0.296, x0=0.032, x1=0.138, thick=0.0075, arch=0.012, tilt=0.003, taper=0.2, rough=0.0),
    mouth=dict(y=0.085, wide=0.033, curve=0.001, lip="red3", full=0.6),
    ear=0.9,
)

IRIS = {  # rim and pupil side, body, light from below
    "brown": ("wood0", "wood3", "wood5"),
    "dark": ("ink0", "wood1", "wood3"),
    "hazel": ("wood1", "brass0", "brass2"),
    "blue": ("blue0", "blue2", "blue4"),
    "ice": ("blue0", "blue3", "blue5"),
    "grey": ("grey0", "grey2", "grey4"),
    "green": ("green1", "green3", "green5"),
}

U_TOP = pchip([(0, 0), (0.1, 0.44), (0.25, 0.80), (0.45, 1.0), (0.66, 0.95), (0.85, 0.60), (1, 0)])
U_LOW = pchip([(0, 0), (0.12, -0.42), (0.35, -0.88), (0.6, -1.0), (0.83, -0.68), (1, 0)])

# level sections, close together where the nose and the lips need it
LEVELS = [0, 0.008, 0.022, 0.042, 0.058, 0.072, 0.083, 0.096, 0.110, 0.119, 0.126, 0.133, 0.142, 0.154, 0.172, 0.192, 0.214, 0.236,
          0.258, 0.284, 0.312]
CROWN = [0.16, 0.34, 0.52, 0.68, 0.82, 0.93]
TURNS = [0, 2.2, 4.5, 7.0, 10.0, 13.8, 18.8, 24.6, 31, 38, 46, 56, 67, 80, 98, 122, 150]


# how far the plain form looks up or down at each height, in degrees
TILT = pchip([(0, -36), (0.02, -26), (0.06, -16), (0.13, -8), (0.22, 0), (0.31, 7), (0.38, 21), (0.44, 43), (0.48, 66), (0.5, 90)])


class Head:
    """One person's head as a surface to draw on, and the sculpt being made of it."""

    def __init__(self, rig, look):
        s = rig.s
        self.s, self.look = s, look
        self.b = Sculpt()
        self.nodes = {k: Sculpt() for k in ("eyesOpen", "eyesShut", "mouthShut", "mouthHalf", "mouthOpen", "brows")}
        breadth, length = s["face"]
        self.k = look["scale"]
        self.skin = s["skin"]
        self.dim = lower(self.skin)
        # the chin clears the collar
        self.base = (0.0, rig.neck + 0.066, s["stoop"] * 1.35 + 0.012)
        self.neck_at = (0.0, rig.neck, s["stoop"])
        self.long = look["high"] * mix(1.0, length, 0.7)
        w, c, j, n = look["width"] * mix(1, breadth, 0.4), look["cheek"] * breadth, look["jaw"] * breadth, look["chin"] * breadth
        self.top_w = w
        self.w = pchip([(0, n * 0.50), (0.008, n * 0.74), (0.026, n * 1.0), (0.058, mix(n, j, 0.56)), (0.098, j),
                        (0.145, mix(j, c, 0.60)), (0.195, c), (0.255, mix(c, w, 0.75)), (0.312, w)])
        co, bo, lp = look["chin_out"], look["brow_out"], look["lips"]
        self.zf = pchip([(0, 0.116 + co), (0.010, 0.143 + co), (0.030, 0.158 + co), (0.055, 0.158 + co * 0.5), (0.083, 0.168 + lp),
                         (0.112, 0.169), (0.150, 0.174), (0.200, 0.178), (0.236, 0.177), (0.268, 0.184 + bo), (0.292, 0.190 + bo),
                         (0.312, 0.192)])
        bk = look["back"]
        self.zb = pchip([(0, 0.045), (0.015, 0.0), (0.04, -0.045), (0.07, -0.075), (0.1, -0.096), (0.15, -0.126), (0.2, -0.160),
                         (0.25, -bk * 0.91), (0.312, -bk)])
        self.zm = pchip([(0, 0.080), (0.025, 0.060), (0.06, 0.018), (0.1, -0.014), (0.15, -0.022), (0.312, -0.022)])
        ns = look["nose"]
        k, out = ns["wide"], ns["out"] * (0.55 + 0.45 * s["nose"])
        tip = ns["tip"]
        self.nose_w = k
        self.nose = pchip([(tip - 0.030, 0), (tip - 0.022, out * 0.10), (tip - 0.014, out * 0.48), (tip - 0.007, out * 0.88), (tip, out),
                           (tip + 0.014, out * 0.90), (tip + 0.04, out * 0.60 + ns["hump"] * 0.6),
                           (tip + 0.065, out * 0.33 + ns["hump"]), (tip + 0.088, out * 0.12 + ns["hump"] * 0.3), (tip + 0.112, 0)])
        self.nose_half = pchip([(tip - 0.02, 0.026 * k), (tip - 0.008, 0.025 * k), (tip + 0.01, 0.0165 * k), (tip + 0.04, 0.0125 * k),
                                (tip + 0.08, 0.0135 * k), (tip + 0.11, 0.018 * k)])
        self.tip = tip
        self.nose_out = out

    # -- the surface ------------------------------------------------------------------
    def section(self, y):
        """(half-breadth, widest at z, front, back) of the skull at a height."""
        y = clamp(y, 0, H)
        if y <= 0.312:
            return self.w(y), self.zm(y), self.zf(y), self.zb(y)
        u = (y - 0.312) / (H - 0.312)
        zm = -0.022
        side = (1 - u**2.25) ** (1 / 2.0)
        front = (1 - u**2.5) ** (1 / 2.0)
        back = (1 - u**2.3) ** (1 / 2.1)
        return self.w(0.312) * side, zm - 0.012 * u, zm + (self.zf(0.312) - zm) * front, zm + (self.zb(0.312) - zm) * back

    def relief(self, x, y):
        """What stands off the plain sections in front, along z."""
        l, x = self.look, abs(x)
        out = 0.0
        if self.tip - 0.031 < y < self.tip + 0.113:
            out += self.nose(y) / (1 + (x / self.nose_half(y)) ** 3.4)
            out += 0.010 * self.nose_w * bell(x - 0.021 * self.nose_w, 0.0085) * bell(y - self.tip + 0.009, 0.011)
        out -= 0.0105 * bell(x - 0.078, 0.042) * bell(y - 0.236, 0.024)  # the sockets
        out += l["bone"] * bell(x - 0.112, 0.040) * bell(y - 0.190, 0.036)
        out -= l["hollow"] * bell(x - 0.098, 0.034) * bell(y - 0.118, 0.040)
        out += 0.0035 * bell(x, 0.030) * bell(y - 0.090, 0.0085) + 0.0035 * bell(x, 0.026) * bell(y - 0.0735, 0.0085)  # lips
        out -= 0.004 * bell(x, 0.034) * bell(y - 0.058, 0.010)
        out += 0.0035 * bell(x, 0.030) * bell(y - 0.028, 0.018)
        return out

    def tall(self, y):
        """Face units to height: the length of a face is all below the brow."""
        return y * self.long if y < 0.3 else 0.3 * self.long + (y - 0.3)

    def untall(self, v):
        return v / self.long if v < 0.3 * self.long else v - 0.3 * self.long + 0.3

    def world(self, p):
        return (p[0] * self.k, self.base[1] + p[1] * self.k, self.base[2] + p[2] * self.k)

    def local(self, a, y):
        """Angle from the nose (radians) and height."""
        w, zm, zf, zb = self.section(y)
        sq = 0.95
        s, c = math.sin(a), math.cos(a)
        x = w * math.copysign(abs(s) ** sq, s)
        z = zm + (zf - zm) * abs(c) ** sq if c >= 0 else zm - (zm - zb) * abs(c) ** sq
        if c > 0:
            z += self.relief(x, y) * smooth(0.0, 0.3, c)
        return (x, self.tall(y), z)

    def plain(self, a, y):
        """
        The form the face is shaded as: an egg that knows only which way round and how high,
        so that neither nose nor cheekbone breaks the edge of the shadow.
        """
        t = TILT(y) * RAD
        return (math.sin(a) * math.cos(t), math.sin(t), math.cos(a) * math.cos(t))

    def egg(self, p):
        return self.plain(math.atan2(p[0] * 1.03, p[2] + 0.022), clamp(self.untall(p[1]), 0, H))

    def __call__(self, x, y, off=0.0):
        """Where a drawing at (x, y) lies, seen from in front."""
        w = self.section(y)[0]
        s = clamp(abs(x) / w, 0, 0.9995) ** (1 / 0.95)
        a = math.copysign(math.asin(s), x)
        p = self.local(a, y)
        n = self.plain(a, y)
        # a drawing stands off square to the skin, not to the egg
        e = 0.004
        dx = sub3(self.local(a + 0.03, y), self.local(a - 0.03, y))
        dy = sub3(self.local(a, y + e), self.local(a, y - e))
        true = norm(cross(dx, dy))
        return self.world(add3(p, scale3(norm(add3(true, n)), off))), n

    def side(self, sign):
        """The same surface with x mirrored, for the other half of the face."""
        return (lambda x, y, off=0.0: self(x * sign, y, off))

    # -- hair stands on rays from the middle of the skull ---------------------------------
    def inside(self, p):
        y = self.untall(p[1])
        r = self.look["neck"] / self.k
        if p[1] < 0.24 and (p[0] / r) ** 2 + ((p[2] + 0.050 - 0.10 * max(0.0, p[1] - 0.14)) / r) ** 2 < 1:
            return True
        if not 0 <= y < H:
            return False
        w, zm, zf, zb = self.section(y)
        if w < 1e-5:
            return False
        dz = (p[2] - zm) / ((zf - zm) if p[2] > zm else (zm - zb))
        return (abs(p[0]) / w) ** 2.1 + abs(dz) ** 2.1 < 1

    def out(self, a, e, off=0.0):
        """A point `off` outside the skull, a degrees round from the nose and e up; and the way out."""
        ce = math.cos(e * RAD)
        d = (ce * math.sin(a * RAD), math.sin(e * RAD), ce * math.cos(a * RAD))
        c = (0.0, 0.29, -0.02)
        lo, hi = 0.05, 0.45
        for _ in range(18):
            r = (lo + hi) / 2
            if self.inside(add3(c, scale3(d, r))):
                lo = r
            else:
                hi = r
        return self.world(add3(c, scale3(d, lo + off))), d

    def cap(self, ink, line, lift, n=40, rows=9, calm=0.55, top=90.0, tuck=0.006):
        """
        The mass of hair close to the head, from a hairline e = line(a) up to the crown.
        lift(a, e, t): its depth; t runs 0..1 from the hairline up.
        """
        n, rows = parts_of(n), parts_of(rows)
        net, normals = [], []
        turns = [360 * i / n for i in range(n)]
        for k in range(-1, rows + 1):
            t = max(0, k) / rows
            row, ns = [], []
            for a in turns:
                e0 = line(a if a <= 180 else a - 360)
                e = mix(e0, top, t)
                p, d = self.out(a, min(e, 89.9), -tuck if k < 0 else lift(a if a <= 180 else a - 360, e, t))
                row.append(p)
                ns.append(d)
            net.append(row)
            normals.append(ns)
        start = len(self.b.parts)
        self.b.grid(ink, net, closed=True)
        if top < 89:
            self.b.mesh(ink if isinstance(ink, str) else ink(rows, 0), net[-1], [tuple(range(n))], normals[-1])
        flat = [d for row in normals for d in row]
        inks, verts, faces, own = self.b.parts[start]
        self.b.parts[start] = (inks, verts, faces, [norm(add3(scale3(o, 1 - calm), scale3(d, calm))) for o, d in zip(own, flat)])

    def wisp(self, ink, path, width, high, tips=(0.45, 1.0, 0.85, 0.0), body=(0.3, 1.0, 0.8, 0.1), count=9, calm=0.5, keel=0.5, b=None):
        """A lock of hair along (a, e, off) points."""
        pts, ups = zip(*(self.out(*p) for p in path))
        (b or self.b).lock(ink, pts, ups, [width * self.k * v for v in tips], [high * self.k * v for v in body], count=count, calm=calm, keel=keel)


# ---------------------------------------------------------------------------
# Skull, ears and neck
# ---------------------------------------------------------------------------


def skull(h):
    b = h.b
    round_ = thin(TURNS)
    turns = [t * RAD for t in round_] + [math.pi] + [-t * RAD for t in reversed(round_[1:])]
    levels = thin(LEVELS) + [0.312 + (H - 0.312) * u for u in CROWN]
    net = [[h.local(a, y) for a in turns] for y in levels]
    b_rows = [[h.world(p) for p in row] for row in net]
    top = h.world((0, h.tall(H), h.section(H)[1]))
    b_rows.append([top] * len(turns))
    under = h.world((0, h.tall(0) + 0.002, 0.075))
    b_rows.insert(0, [under] * len(turns))
    net.append([(0, h.tall(H), -0.03)] * len(turns))
    net.insert(0, [(0, 0, 0.075)] * len(turns))
    start = len(b.parts)
    b.grid(f"skin:{h.skin}", b_rows, closed=True)
    # shaded as an egg, except under the jaw, which is in the dark for its own sake
    inks, verts, faces, own = b.parts[start]
    flat = [p for row in net for p in row]
    ways = [h.plain(a, y) for y in [0, *levels, H] for a in turns]
    b.parts[start] = (inks, verts, faces, [
        norm(mix3(w, n, smooth(0.35, 0.80, -n[1]) * smooth(0.10, 0.04, p[1]))) for w, p, n in zip(ways, flat, own)])


def ear(h, side):
    """A cup: the rim stands off the head toward the back, with the hollow of it in shade."""
    b, k = h.b, h.look["ear"]
    outline = [(0.016, 0.008), (0.024, 0.030), (0.024, 0.052), (0.020, 0.078), (0.006, 0.098), (-0.016, 0.104), (-0.036, 0.092),
               (-0.045, 0.070), (-0.042, 0.046), (-0.030, 0.024), (-0.018, 0.006), (-0.002, -0.004)]
    edge = spline(outline + outline[:1], 17)[:-1]
    n = len(edge)
    mid = (-0.008, 0.052)
    y0 = 0.150
    w = h.section(0.2)[0]
    zc = -0.030

    def place(u, v, off):
        """u forward, v up; the flap leans back and out."""
        x = w * 0.955 + off + 0.30 * max(0.0, 0.020 - u) * k
        return h.world((side * x, h.tall(y0) + v * k, zc + u * k))

    def ring(shrink, off):
        return [place(mix(mid[0], u, shrink), mix(mid[1], v, shrink), off) for u, v in edge]

    # front edge melts into the cheek
    lift = [smooth(0.022, 0.004, u) for u, _ in edge]
    rim = lambda shrink, d: [place(mix(mid[0], u, shrink), mix(mid[1], v, shrink), d * mix(0.35, 1, q)) for (u, v), q in zip(edge, lift)]
    rows = [ring(0.78, -0.020), rim(1.0, 0.004), rim(0.93, 0.0125), rim(0.80, 0.009)]
    inner = [rim(0.80, 0.009), rim(0.66, 0.0), [place(*mid, -0.003)] * n]
    flip = side > 0
    b.grid(f"skin:{h.skin}", rows, closed=True, flip=flip)
    b.grid(f"skin:{h.dim}", inner, closed=True, flip=flip)

    def flat(u, v, off=0.0):
        return place(u, v, 0.006 + off), (side * 0.9, 0.1, 0.4)

    b.stroke(f"line:{h.look['line']}", flat, [(0.004, 0.030), (-0.012, 0.040), (-0.014, 0.060), (-0.004, 0.078)],
             [0.0008, 0.0034, 0.0034, 0.0008], 0.0035, rows=8)


def neck(h, rig):
    """From inside the collar up into the skull, in the shade of the chin for its upper half."""
    b, r = h.b, h.look["neck"]
    _, y0, z0 = h.neck_at
    top = (h.base[1] + 0.21 * h.k, h.base[2] - 0.050 * h.k)
    levels = [-0.13, -0.05, 0.0, 0.028, 0.050, 0.075, 0.105, 0.14, 0.19]
    n = parts_of(24, 16)
    rows = []
    for v in levels:
        t = clamp((v + 0.13) / 0.27)
        y = y0 + v if v < 0.19 else top[0]
        z = mix(z0 - 0.005, top[1], t)
        rx, rz = r * mix(1.10, 1.0, smooth(0, 0.5, t)), r * mix(1.06, 1.02, t)
        row = []
        for i in range(n):
            a = TAU * i / n
            # the edge of the shadow drops to a point in front
            dip = -0.030 * max(0.0, math.cos(a)) ** 3 * smooth(-0.02, 0.03, v) * (1 - smooth(0.06, 0.10, v))
            row.append((rx * math.sin(a), y + dip, z + rz * math.cos(a)))
        rows.append(row)
    shade = 3
    b.grid(lambda k, i: f"skin:{h.dim}" if k >= shade else f"skin:{h.skin}", rows, closed=True)


# ---------------------------------------------------------------------------
# The drawn face
# ---------------------------------------------------------------------------


def strip(b, ink, surf, xs, lo, hi, off, rows=2):
    """The region between two curves over x."""
    left, right = [], []
    for x in xs:
        a, c = lo(x), hi(x)
        if c < a:
            a = c = (a + c) / 2
        left.append((x, c))
        right.append((x, a))
    b.ruled(ink, surf, left, right, off, cols=rows, raw=True)


def eye(h, side):
    l = h.look
    e, line = l["eye"], f"line:{l['line']}"
    open_, shut = h.nodes["eyesOpen"], h.nodes["eyesShut"]
    surf = h.side(side)
    x0, w, yc = e["inner"], e["width"], e["y"]
    base = lambda u: yc + e["tilt"] * (2 * u - 1)
    warp = pchip([(0, 0), (e["peak"], 0.45), (1, 1)])
    # a hooded lid cuts across from above on the outer side
    top_raw = lambda u: base(u) + e["up"] * U_TOP(warp(u))
    hood = lambda u: base(u) + e["up"] * mix(1.05, 0.62, u) if e["hood"] else 1.0
    top = lambda u: min(top_raw(u), mix(top_raw(u), hood(u), e["hood"]))
    low = lambda u: base(u) + e["lo"] * U_LOW(u)
    ux = lambda x: clamp((x - x0) / w)
    top_x, low_x = lambda x: top(ux(x)), lambda x: low(ux(x))

    lash = "line:" + ("ink0" if l.get("dark_lash", True) else "wood1")
    crease = [(x0 + w * u, top(u) + e["crease"] * mix(0.7, 1.15, u) + 0.001) for u in ((0.10, 0.3, 0.55, 0.75, 0.88) if any(v == "crow" or v[0] == "crow" for v in l["lines"]) else (0.10, 0.3, 0.55, 0.8, 0.99))]

    # shut: the lash line lies on the lower lid, and the crease stays
    sag = lambda u: base(u) - e["lo"] * (0.30 + 0.55 * math.sin(math.pi * clamp(u * 1.02)))
    for b in (shut, *((open_,) if h.s["shut"] else ())):
        b.stroke(lash, surf, [(x0 + w * u, sag(u)) for u in (0.0, 0.2, 0.45, 0.7, 0.9)] + [(x0 + w * 1.03, sag(1) + 0.001)],
                 [0.0012, e["lash"] * 0.62, e["lash"] * 0.9, e["lash"] * 0.95, e["lash"] * 0.9, 0.0008], 0.006, rows=14, cols=2)
        if e["wing"] > 0.008:
            for u, dx, dy in ((0.72, 0.006, -0.009), (0.86, 0.010, -0.007)):
                b.stroke(lash, surf, [(x0 + w * u, sag(u)), (x0 + w * u + dx, sag(u) + dy)], [0.0036, 0.0], 0.006, rows=4)
        b.stroke(line, surf, [(x, mix(y, sag(ux(x)), 0.28)) for x, y in crease], [0.0005, 0.0018, 0.0024, 0.0022, 0.0005], 0.004, rows=10)
    if h.s["shut"]:
        return

    b = open_
    xs = [x0 + w * v for v in (0, 0.03, 0.08, 0.15, 0.24, 0.34, 0.45, 0.56, 0.67, 0.77, 0.86, 0.93, 0.975, 1)]
    strip(b, f"eye:{e['white']}", surf, xs, low_x, top_x, 0.0020)
    # the lid's own shadow on the ball
    strip(b, "eye:" + ("grey4" if e["white"] == "grey6" else "grey3"), surf, xs, lambda x: max(low_x(x), top_x(x) - e["up"] * 0.34), top_x, 0.0032)
    # the iris
    rim, body, glow = IRIS[e["ink"]]
    r = e["iris"]
    xc, y_i = x0 + w * 0.485, yc + e["tilt"] * 0 + 0.0015
    disc = lambda rx, ry, dy=0.0, dx=0.0: (
        [xc + dx + rx * math.sin(math.pi / 2 * v) for v in (-1, -0.86, -0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66, 0.86, 1)],
        lambda x: y_i + dy - ry * math.sqrt(max(0.0, 1 - ((x - xc - dx) / rx) ** 2)),
        lambda x: y_i + dy + ry * math.sqrt(max(0.0, 1 - ((x - xc - dx) / rx) ** 2)))

    def paint(ink, shape, off, floor=None, roof=None):
        xs_, lo, hi = shape
        strip(b, ink, surf, xs_, lambda x: max(lo(x), low_x(x), floor(x) if floor else -1),
              lambda x: min(hi(x), top_x(x), roof(x) if roof else 1), off)

    paint(f"eye:{rim}", disc(r, r * 1.14), 0.0044)
    paint(f"eye:{body}", disc(r * 0.80, r * 0.94), 0.0055, roof=lambda x: y_i + r * 0.34)
    paint(f"eye:{glow}", disc(r * 0.62, r * 0.76), 0.0066, roof=lambda x: y_i - r * 0.22 - ((x - xc) / r) ** 2 * r * 0.5)
    paint("eye:ink0", disc(r * 0.40, r * 0.48), 0.0077)
    # the light is in the same corner of both eyes
    gx = -0.34 * r * side
    paint("eye:light", disc(r * 0.24, r * 0.30, r * 0.42, gx), 0.0088)
    paint("eye:light", disc(r * 0.12, r * 0.13, -r * 0.52, -gx * 1.1), 0.0088)

    # lashes: heavy above, a thread below
    t = e["lash"]
    us = (0.0, 0.07, 0.18, 0.34, 0.52, 0.70, 0.86, 0.96)
    pts = [(x0 + w * u - (0.002 if u == 0 else 0), top(u) + t * 0.34 * min(1, u * 5)) for u in us]
    pts += [(x0 + w * 1.0 + e["wing"] * 0.4, top(1) + t * 0.10 + e["wing"] * 0.10), (x0 + w + e["wing"], top(1) + e["wing"] * 0.20)]
    b.stroke(lash, surf, pts, [0.0006, t * 0.5, t * 0.78, t * 0.95, t * 1.0, t * 1.08, t * 1.15, t * 1.0, t * 0.55, 0.0], 0.0090, rows=20, cols=2)
    if e["wing"] > 0.008:
        for u, dx, dy in ((0.80, 0.011, 0.012), (0.92, 0.013, 0.009)):
            b.stroke(lash, surf, [(x0 + w * u, top(u) + t * 0.3), (x0 + w * u + dx * 0.55, top(u) + dy * 0.45 + t * 0.3),
                                  (x0 + w * u + dx, top(u) + dy + t * 0.2)], [0.0045, 0.0028, 0.0], 0.0092, rows=5)
    th = e["lower"]
    b.stroke(lash if e["wing"] > 0.008 else "line:wood1", surf, [(x0 + w * u, low(u) - 0.0006) for u in (0.28, 0.45, 0.62, 0.8, 0.93, 1.0)],
             [0.0, th * 0.7, th, th * 1.1, th * 1.2, th * 0.6], 0.0070, rows=12)
    b.stroke(line, surf, crease, [0.0005, 0.0018, 0.0026, 0.0026, 0.0006], 0.0042, rows=12)


def brow(h, side):
    w = h.look["brow"]
    b, surf = h.nodes["brows"], h.side(side)
    ink = "hair:" + (h.s["brows"] or h.s["hair"][1])
    x0, x1, y, t = w["x0"], w["x1"], w["y"], w["thick"]
    span = x1 - x0
    at = lambda u: (x0 + span * u, y - w["tilt"] * (1 - u) * (1 - u) * 2 + w["arch"] * math.sin(math.pi * min(1, u / 0.64) * 0.5) - w["arch"] * 1.15 * smooth(0.6, 1.0, u))
    us = (0.0, 0.14, 0.34, 0.56, 0.78, 1.0)
    b.stroke(ink, surf, [at(u) for u in us], [t * 0.62, t * 0.95, t, t * 0.9, t * mix(w["taper"], 0.85, 0.4), t * w["taper"] * 0.25], 0.0062, rows=16, cols=2)
    if w["rough"]:
        # tufts that stand out of an old man's brow
        for i, u in enumerate((0.05, 0.22, 0.40, 0.58, 0.74)):
            p = at(u)
            dx, dy = 0.010 + 0.004 * (i % 2), 0.010 * mix(1.2, 0.2, u) * w["rough"]
            b.stroke(ink, surf, [(p[0] - 0.006, p[1] - t * 0.1), (p[0] + dx * 0.5, p[1] + t * 0.35), (p[0] + dx * 1.3, p[1] + t * 0.42 + dy)],
                     [t * 0.5, t * 0.45, 0.0], 0.0072, rows=5)


def nose(h):
    """Almost nothing in front: the shade under the tip, the nostrils and the wings."""
    b, k, t = h.b, h.nose_w, h.tip
    line = f"line:{h.look['line']}"
    # a stroke and not a patch of darker skin: the engine inks the seam between two colours
    b.stroke(line, h, [(-0.0125 * k, t - 0.0185), (-0.004 * k, t - 0.0225), (0.005 * k, t - 0.0220), (0.0125 * k, t - 0.0180)], [0.0, 0.0038, 0.0034, 0.0], 0.0018, rows=9)
    for side in (-1, 1):
        surf = h.side(side)
        b.stroke(line, surf, [(0.0055 * k, t - 0.0150), (0.0120 * k, t - 0.0140), (0.0175 * k, t - 0.0165)], [0.0010, 0.0040, 0.0008], 0.0030, rows=7)
        b.stroke(line, surf, [(0.0270 * k, t + 0.0035), (0.0315 * k, t - 0.0055), (0.0285 * k, t - 0.0155)], [0.0004, 0.0026, 0.0006], 0.0028, rows=7)


def mouth(h):
    m, l = h.look["mouth"], h.look
    y, w, c = m["y"], m["wide"], m["curve"]
    dark = "line:wood1" if h.skin != "wood6" else "line:wood0"
    lip = m["lip"]
    shape = lambda u, d=0.0: (w * u, y + c * (1 - u * u) * -4 + 0.0016 * (1 - abs(u)) * math.cos(u * math.pi * 2) + d)
    us = (-1, -0.72, -0.38, 0, 0.38, 0.72, 1)

    def lips(b, up, down):
        """up, down: how far the lips part at the middle."""
        if lip and m["full"]:
            f = m["full"]
            edge = lambda u: (1 - abs(u) ** 2.2)
            vs = (-0.94, -0.62, -0.30, 0, 0.30, 0.62, 0.94)
            bow = lambda u: 0.0105 * f * edge(u) * (1.0 - 0.22 * bell(u, 0.16)) + 0.0003
            b.ruled(f"skin:{lip}", h, [shape(u, up * edge(u) + bow(u)) for u in vs], [shape(u, up * edge(u) - 0.001) for u in vs], 0.0026, rows=13, cols=2)
            b.ruled(f"skin:{lip}", h, [shape(u * 0.9, -down * edge(u) + 0.001) for u in vs],
                    [shape(u * 0.9, -down * edge(u) - 0.0125 * f * edge(u) - 0.0003) for u in vs], 0.0026, rows=13, cols=2)
        else:
            # the shade under the lower lip stands for it
            b.stroke(f"line:{l['line']}", h, [(-w * 0.42, y - down - 0.0155), (0, y - down - 0.0178), (w * 0.42, y - down - 0.0155)],
                     [0.0, 0.0030, 0.0], 0.0022, rows=9)

    b = h.nodes["mouthShut"]
    lips(b, 0, 0)
    b.stroke(dark, h, [shape(u) for u in us], [0.0012, 0.0030, 0.0024, 0.0032, 0.0024, 0.0030, 0.0012], 0.0042, rows=19)

    for name, up, down, wide in (("mouthHalf", 0.0035, 0.0105, 0.80), ("mouthOpen", 0.0060, 0.0270, 0.84)):
        b = h.nodes[name]
        lips(b, up, down)
        round_ = lambda u: math.sqrt(max(0.0, 1 - u * u))
        hi = lambda u: y + up * round_(u) ** 0.8 + c * -3
        lo = lambda u: y - down * round_(u) ** 0.9 + c * -3
        vs = [math.sin(math.pi / 2 * v) for v in (-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1)]
        half = w * wide
        strip(b, "line:red0", h, [half * v for v in vs], lambda x: lo(x / half), lambda x: hi(x / half), 0.0034)
        teeth = 0.0042 if name == "mouthHalf" else 0.0070
        strip(b, "eye:grey5", h, [half * 0.84 * v for v in vs], lambda x: max(lo(x / half), hi(x / half) - teeth * (1 - 0.4 * (x / half) ** 2)),
              lambda x: hi(x / half) - 0.0006, 0.0044)
        if name == "mouthOpen":
            strip(b, "line:red3", h, [half * 0.66 * v for v in vs], lambda x: lo(x / half) + 0.0012,
                  lambda x: y - down * 0.52 - 0.0022 * math.cos(x / half * 3) + c * -3, 0.0044)
        ring = [(half * v, hi(v)) for v in vs]
        b.stroke(dark, h, [(-half * 1.10, y - 0.001)] + ring[1:-1] + [(half * 1.10, y - 0.001)], [0.0006, 0.0028, 0.0030, 0.0028, 0.0006], 0.0054, rows=17)
        b.stroke(dark, h, [(half * v, lo(v)) for v in vs], [0.0010, 0.0020, 0.0030, 0.0020, 0.0010], 0.0054, rows=17)


def lines(h):
    """The few drawn lines that tell an age. Each is drawn on both sides unless it crosses the middle."""
    b, l = h.b, h.look
    ink, dim = f"line:{l['line']}", f"skin:{h.dim}"
    e, k, t = l["eye"], h.nose_w, h.tip
    x0, x1, yc = e["inner"], e["inner"] + e["width"], e["y"]
    wanted = dict(v if isinstance(v, tuple) else (v, 1.0) for v in l["lines"])
    my, mw = l["mouth"]["y"], l["mouth"]["wide"]
    for side in (-1, 1):
        s = h.side(side)
        draw = lambda pts, ws, off=0.0030, rows=10: b.stroke(ink, s, pts, ws, off, rows=rows)
        if "fold" in wanted:  # from the wing of the nose past the mouth
            f = wanted["fold"]
            draw([(0.034 * k, t + 0.001), (0.043, t - 0.017), (0.053, t - 0.036), (0.055 + 0.004 * f, t - 0.036 - 0.018 * f)],
                 [0.0006, 0.0026 * f, 0.0022 * f, 0.0], rows=12)
        if "bag" in wanted:
            f = wanted["bag"]
            y = yc - e["lo"] - 0.010 - 0.003 * f
            draw([(x0 + 0.004, yc - e["lo"] * 0.9 - 0.003), (x0 + 0.030, y), (x0 + 0.058, y - 0.0005), (x0 + 0.078, y + 0.006)], [0.0005, 0.0024 * f, 0.0018 * f, 0.0], rows=11)
        if "crow" in wanted:
            f = wanted["crow"]
            for dy, slope, far in ((0.003, 0.004, 0.019), (-0.005, -0.005, 0.021), (-0.013, -0.012, 0.015))[:2]:
                draw([(x1 + 0.010, yc + dy), (x1 + 0.010 + far * 0.5 * f, yc + dy + slope * 0.4), (x1 + 0.010 + far * f, yc + dy + slope)], [0.0020, 0.0017, 0.0], rows=6)
        if "hollow" in wanted:  # one stroke down from the cheekbone, where the cheek falls in
            f = wanted["hollow"]
            draw([(0.143, 0.160), (0.130, 0.143), (0.117, 0.122), (0.109, 0.102 + 0.016 * (1 - f))], [0.0, 0.0024 * f, 0.0021 * f, 0.0], rows=12)
        if "jowl" in wanted:
            f = wanted["jowl"]
            draw([(mw + 0.014, my - 0.004), (mw + 0.020, my - 0.022), (mw + 0.016, my - 0.040)], [0.0, 0.0024 * f, 0.0], rows=8)
        if "corner" in wanted:
            draw([(mw + 0.003, my + 0.001), (mw + 0.0075, my - 0.007), (mw + 0.0070, my - 0.013)], [0.0006, 0.0022 * wanted["corner"], 0.0], rows=6)
        if "frown" in wanted:
            draw([(0.0105, 0.305), (0.0090, 0.292), (0.0125, 0.278)], [0.0, 0.0022 * wanted["frown"], 0.0], rows=8)
        if "bone" in wanted:  # a short stroke for the cheekbone
            draw([(0.146, 0.196), (0.130, 0.180), (0.112, 0.172)], [0.0, 0.0022, 0.0], rows=8)
        if "socket" in wanted:  # eyes set deep: shade between brow and lid
            b.ruled(dim, s, [(x0 - 0.006, yc + 0.012), (x0 + 0.014, yc + e["up"] + 0.016), (x0 + 0.050, yc + e["up"] + 0.022), (x1 - 0.008, yc + e["up"] + 0.012)],
                    [(x0 - 0.007, yc - 0.006), (x0 + 0.010, yc + e["up"] * 0.6), (x0 + 0.050, yc + e["up"] + 0.006), (x1 - 0.004, yc + e["up"] * 0.5 + 0.006)], 0.0012, rows=10, cols=2)
    if "forehead" in wanted:
        f = wanted["forehead"]
        for i, (y, w) in enumerate(((0.330, 0.062), (0.348, 0.076), (0.365, 0.058))[: 2 if f < 0.9 else 3]):
            b.stroke(ink, h, [(-w, y + 0.001), (-w * 0.5, y + 0.005), (-0.004, y + 0.002), (w * 0.52, y + 0.0055), (w * (0.94 - 0.1 * i), y)],
                     [0.0, 0.0022, 0.0015, 0.0022, 0.0], 0.0028, rows=17)


def face(h, rig):
    skull(h)
    neck(h, rig)
    nose(h)
    mouth(h)
    lines(h)
    for side in (-1, 1):
        ear(h, side)
        eye(h, side)
        brow(h, side)
