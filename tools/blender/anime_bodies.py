"""
The bodies of the anime cast, on the joints of characters.Rig.

The trunk and the cloth below the waist are surfaces first (Shell): a point and a normal
for every angle and height. The mesh is a net over the surface, and lapels, ties, pockets
and ink lines are patches drawn on it, so that they follow every fold.

Where two parts of one garment meet (trunk and skirts, upper and lower sleeve) each runs
on a little inside the other, and as both are shaded alike the join does not show.
"""

import math

from anime_mesh import add3, bell, clamp, even, mix, mix3, norm, parts_of, pchip, ring_point, scale3, smooth, spline, sub3
from characters import HANG, SHOULDER, SPLAY, lower
from lib import TAU, cross

ARC = 0.25  # angles times this are about as long as heights, for patches drawn in (angle, height)


class Shell:
    """A surface of rounded level rings. sections: (y, rx, rz, x, z) from the bottom up."""

    def __init__(self, sections, sq=0.88, bump=None, steps=160):
        self.sq, self.bump = sq, bump
        self.lo, self.hi = sections[0][0], sections[-1][0]
        curves = [pchip([(r[0], r[i]) for r in sections]) for i in range(1, 5)]
        self.steps = steps
        self.table = [[c(mix(self.lo, self.hi, i / steps)) for c in curves] for i in range(steps + 1)]

    def ring(self, y):
        t = clamp((y - self.lo) / (self.hi - self.lo)) * self.steps
        i = min(self.steps - 1, int(t))
        return [mix(a, b, t - i) for a, b in zip(self.table[i], self.table[i + 1])]

    def point(self, a, y, off=0.0):
        rx, rz, x, z = self.ring(y)
        px, pz = ring_point(a, rx, rz, self.sq)
        out = off + (self.bump(a, y) if self.bump else 0.0)
        return (x + px + out * math.sin(a), y, z + pz + out * math.cos(a))

    def __call__(self, a, y, off=0.0):
        e, d = 0.02, 0.006
        n = norm(cross(sub3(self.point(a + e, y), self.point(a - e, y)), sub3(self.point(a, y + d), self.point(a, y - d))))
        p = self.point(a, y)
        return add3(p, scale3(n, off)), n

    def angle(self, x, y):
        rx = self.ring(y)[0]
        return math.copysign(math.asin(clamp(abs(x) / rx, 0, 0.999) ** (1 / self.sq)), x)

    def front(self, x, y, off=0.0):
        return self(self.angle(x, y), y, off)

    def back(self, x, y, off=0.0):
        return self(math.pi - self.angle(x, y), y, off)

    def wrap(self, u, y, off=0.0):
        """Drawn in (angle * ARC, height)."""
        return self(u / ARC, y, off)

    def net(self, b, ink, ys, n=40, off=None, gap=None, flip=False):
        """off(a, y): extra depth. gap(y): half-angle left open in front."""
        n = parts_of(n, 16)
        rows, ns = [], []
        for y in ys:
            row, nr = [], []
            g = gap(y) if gap else 0.0
            for i in range(n + (1 if gap else 0)):
                a = mix(g, TAU - g, i / n)
                p, m = self(a, y, off(a, y) if off else 0.0)
                row.append(p)
                nr.append(scale3(m, -1) if flip else m)
            rows.append(row)
            ns.append(nr)
        b.grid(ink, rows, closed=not gap, normals=ns, flip=flip)
        return rows, ns


def heights(lo, hi, n):
    n = parts_of(n, 2)
    return [mix(lo, hi, v) for v in even(n)]


def line_ink(ink, steps=2):
    """The pencil for a cloth: its own ramp, further down."""
    low = lower(ink, steps)
    return "line:" + (low if low != ink else "ink0")


class Body:
    def __init__(self, rig, cast, look):
        s = rig.s
        self.look = look
        self.r, self.s, self.cast = rig, s, cast
        self.parts = {j: cast() for j in "hips torso tail upperArmL foreArmL upperArmR foreArmR thighL shinL thighR shinR".split()}
        L, h, st = rig.L, rig.hip, s["stoop"]
        self.L, self.h, self.st, self.neck = L, h, st, rig.neck
        slim = 0.93  # the joints stay; the cloth round them is taken in
        cx, cz = s["chest"][0] * SHOULDER * slim, s["chest"][1] * 0.95
        self.man = s["sex"] == "m"
        p = [(y, rx * slim, rz * 0.95, x, z) for y, rx, rz, x, z in rig.profile]
        at = lambda t, rx, rz, z: (h + t * L, rx, rz, 0.0, z)
        sy, sx = rig.sy, rig.sx
        up = lambda d, rx, rz, z: (sy + d, rx, rz, 0.0, st * z)
        self.sections = [
            (p[0][0] - 0.03, *p[0][1:]), *[tuple(r) for r in p[1:3]], tuple(p[3]),
            at(0.77, mix(cx, sx, 0.35), cz * 0.97, st * 0.72), up(-0.045, sx + 0.006, cz * 0.91, 0.8), up(-0.005, sx + 0.036, cz * 0.86, 0.81), up(0.026, sx + 0.024, cz * 0.80, 0.83),
            up(0.056, sx - 0.040, cz * 0.74, 0.86), up(0.086, sx - 0.130, cz * 0.69, 0.90), up(0.113, sx * 0.52, cz * 0.64, 0.94), up(0.138, 0.172, cz * 0.58, 0.97),
            (rig.neck - 0.022, 0.136, 0.134, 0.0, st), (rig.neck - 0.004, 0.113, 0.113, 0.0, st), (rig.neck + 0.02, 0.098, 0.098, 0.0, st),
        ]
        if s["coat"] and self.man:
            # the coat hangs from the chest in one line (see characters.Rig)
            self.sections[0] = (p[0][0] - 0.03, p[0][1] + HANG[0] * 0.03, p[0][2] + HANG[1] * 0.03, 0, p[0][4])
        self.girth = [v * 0.95 for v in s["waist"]]
        self.waist = h + 0.12 * L  # where trunk and skirts change over
        self.t = Shell(self.sections, bump=self.drape)
        self.top = s["top"]
        self.trim = s["trim"] or s["top"]
        self.y = lambda t: h + t * L

    def drape(self, a, y):
        """The cloth of the trunk: pulled from the shoulders, slack above the belt."""
        t = (y - self.h) / self.L
        a = math.remainder(a, TAU)
        out = 0.0
        if not self.man:
            x = abs(math.sin(a)) * 0.3
            out += 0.026 * bell(t - 0.66, 0.13) * bell(x - 0.085, 0.085) * max(0.0, math.cos(a))
        u = abs(a)
        # soft folds running down and in from under each arm, front and back
        for at, lean, w, high in ((0.95, 0.9, 0.10, 0.0085), (1.45, 0.4, 0.09, 0.007), (2.2, -0.5, 0.11, 0.0085), (2.75, -0.2, 0.08, 0.006)):
            out += high * bell(u - at - lean * (t - 0.45) * 0.6, w) * smooth(0.02, 0.25, t) * smooth(0.80, 0.55, t)
            out -= high * 0.7 * bell(u - at - w * 1.7 - lean * (t - 0.45) * 0.6, w * 0.8) * smooth(0.02, 0.25, t) * smooth(0.80, 0.55, t)
        out += 0.004 * math.sin(u * 9 + 1.0) * bell(t - 0.20, 0.07)
        return out


# ---------------------------------------------------------------------------
# The trunk
# ---------------------------------------------------------------------------


def band(b, surf, ink, y0, y1, th, n=44, rows=None):
    """A belt-like ring lying on a surface."""
    n = parts_of(n, 20)
    e = min(0.008, (y1 - y0) * 0.25)
    ys = ((y0, -0.004), (y0, th * 0.75), (y0 + e, th * 1.05), (y1 - e, th * 1.05), (y1, th * 0.75), (y1, -0.004))
    net = [[surf(TAU * i / n, y, o)[0] for i in range(n)] for y, o in ys]
    b.grid(ink, net, closed=True)


def button(b, surf, ink, x, y, off, r=0.017):
    p, n = surf(x, y, off)
    side = norm(cross((0, 1, 0), n))
    up = cross(n, side)
    ring = lambda q, d: [add3(p, add3(scale3(side, q * r * math.cos(TAU * i / 10)), add3(scale3(up, q * r * math.sin(TAU * i / 10)), scale3(n, d)))) for i in range(10)]
    b.grid(ink, [ring(1.0, -0.006), ring(1.0, 0.004), ring(0.75, 0.008), ring(0.0, 0.007)], closed=True)


def trunk(B):
    s, b, T, y = B.s, B.parts["torso"], B.t, B.y
    vest_only = s["vest"] and not s["open_front"]
    main = s["vest"] if vest_only else B.top
    # below the waist it slips inside the skirts of the coat
    inset = lambda a, v: -0.035 * smooth(B.waist - 0.015, B.waist - 0.06, v)
    sy = B.r.sy
    ys = [B.waist - 0.07, B.waist - 0.02, *heights(B.waist + 0.02, y(0.76), 8), sy - 0.045, sy - 0.005, sy + 0.026, sy + 0.056, sy + 0.086, sy + 0.113, sy + 0.138, B.neck - 0.022, B.neck - 0.004, B.neck + 0.018]
    # what shows at the throat is the shirt
    throat = main if s["scarf"] else s["shirt"] if s["open_front"] else B.top if s["vest"] else B.trim
    round_ = parts_of(40, 16)
    edge = 0.45 if vest_only else 0.52  # one straight cut, or the corners of the net make a saw of it
    near = lambda i: abs(math.remainder(TAU * (i + 0.5) / round_, TAU)) < edge
    T.net(b, lambda k, i: throat if k >= len(ys) - 2 or k >= len(ys) - 5 and near(i) else main, ys, n=40, off=inset)

    if s["check"] and not vest_only:
        checks(B)
    if s["open_front"]:
        jacket_front(B)
    elif vest_only:
        vest_front(B)
    else:
        closed_front(B)
    if s["open_front"]:
        ink = line_ink(B.top)
        b.stroke(ink, T.back, [(0.0, B.waist), (0.0, y(0.5)), (0.0, y(0.90))], [0.007, 0.007, 0.004], 0.003, rows=12)
    details(B)
    collars(B)


def checks(B):
    b, T, y, ink = B.parts["torso"], B.t, B.y, B.s["check"]
    for i in range(14):
        a = TAU * (i + 0.5) / 14
        b.ruled(ink, T.wrap, [((a - 0.035) * ARC, B.waist)] + [((a - 0.035) * ARC, y(t)) for t in (0.5, 0.83)],
                [((a + 0.035) * ARC, B.waist)] + [((a + 0.035) * ARC, y(t)) for t in (0.5, 0.83)], 0.006, rows=14, cols=1)
    n = parts_of(44, 30)
    for t in (0.20, 0.34, 0.48, 0.62, 0.76):
        rows = [[T(TAU * i / n, y(t) + d, 0.0075) for i in range(n)] for d in (0.0, 0.032)]
        b.grid(ink, [[p for p, _ in r] for r in rows], closed=True, normals=[[n for _, n in r] for r in rows])


def shirt_v(B, low, wide=1.0, ink=None):
    s, b, T, y = B.s, B.parts["torso"], B.t, B.y
    side = lambda d: [(d * 0.006, y(low)), (d * 0.062 * wide, y(mix(low, 0.93, 0.5))), (d * 0.110 * wide, y(0.90)), (d * 0.112, B.r.sy + 0.124)]
    # where the chest turns up into the neck the net of the trunk cuts the corner: stand clear of it
    clear = lambda x, v, off=0.0: T.front(x, v, off + 0.012 * smooth(B.r.sy + 0.06, B.r.sy + 0.115, v))
    b.ruled(ink or s["shirt"], clear, side(-1), side(1), 0.0060, rows=16, cols=6)
    if not s["tie"] and not s["bow"]:
        b.stroke(line_ink(s["shirt"], 1), T.front, [(0.012, y(low + 0.02)), (0.012, y(0.93))], [0.005, 0.005], 0.0065, rows=10)
        for t in (0.60, 0.72, 0.84):
            if t > low + 0.06:
                button(b, T.front, lower(s["shirt"]), 0, y(t), 0.006, 0.010)


def necktie(B, low):
    s, b, T, y = B.s, B.parts["torso"], B.t, B.y
    if s["tie"]:
        ink = s["tie"]
        t0, t1, t2 = low - 0.01, mix(low, 0.9, 0.5), 0.895
        b.ruled(ink, T.front, [(-0.044, y(t0)), (-0.038, y(t1)), (-0.019, y(t2))], [(0.044, y(t0)), (0.038, y(t1)), (0.019, y(t2))], 0.016, rows=10, cols=4, thick=0.014)
        if s["scarf"]:
            return  # the knot is under the scarf
        b.ruled(ink, T.front, [(-0.017, y(0.885)), (-0.028, y(0.925)), (-0.027, y(0.955))], [(0.017, y(0.885)), (0.028, y(0.925)), (0.027, y(0.955))], 0.030, rows=6, cols=4, thick=0.022)
        b.stroke(line_ink(ink, 1), T.front, [(-0.006, y(0.87)), (0.002, y(0.81)), (-0.002, y(0.74))], [0.0, 0.008, 0.0], 0.0185, rows=8)
    if s["bow"]:
        ink = s["bow"]
        yy = y(0.935)
        for d in (-1, 1):
            b.ruled(ink, T.front, [(d * 0.008, yy + 0.013), (d * 0.050, yy + 0.036), (d * 0.094, yy + 0.042)], [(d * 0.008, yy - 0.013), (d * 0.050, yy - 0.034), (d * 0.094, yy - 0.040)],
                    0.034, rows=8, cols=3, thick=0.022)
            b.stroke(line_ink(ink, 1), T.front, [(d * 0.018, yy), (d * 0.046, yy + 0.006)], [0.007, 0.0], 0.036, rows=5)
        b.ruled(ink, T.front, [(-0.014, yy - 0.017), (-0.016, yy), (-0.014, yy + 0.017)], [(0.014, yy - 0.017), (0.016, yy), (0.014, yy + 0.017)], 0.044, rows=5, cols=3, thick=0.02)


def jacket_front(B):
    """Shirt, tie and lapels; a waistcoat between them if there is one."""
    s, b, T, y = B.s, B.parts["torso"], B.t, B.y
    vest, coat = s["vest"], s["coat"]
    low = 0.60 if vest else (0.50 if coat else 0.47)
    wide = 1.0 if B.man else 0.86
    shirt_v(B, low, wide * (0.80 if s["scarf"] else 1.0))
    necktie(B, low)
    w = B.s["chest"][0] * SHOULDER
    if vest:
        # the coat stands open over it from the lapels down
        for d in (-1, 1):
            b.ruled(vest, T.front, [(d * 0.0, y(0.03)), (d * 0.0, y(0.3)), (d * 0.002, y(low - 0.02)), (d * 0.050, y(0.74)), (d * 0.088, y(0.90))],
                    [(d * w * 0.48, y(0.03)), (d * w * 0.50, y(0.3)), (d * w * 0.50, y(0.58)), (d * w * 0.48, y(0.76)), (d * w * 0.40, y(0.92))], 0.015, rows=16, cols=5, thick=0.012)
        b.stroke(line_ink(vest), T.front, [(0.004, y(0.03)), (0.004, y(low - 0.02))], [0.006, 0.006], 0.0175, rows=10)
        for t in (0.10, 0.21, 0.32, 0.43, 0.54):
            button(b, T.front, "brass2", 0.022, y(t), 0.015, 0.014)
    k0 = w * 0.30 if vest else 0.0
    for d in (-1, 1):
        L0 = [(d * (k0 + 0.004), y(low - 0.02)), (d * (k0 * 0.8 + 0.052 * wide), y(mix(low, 0.9, 0.42))), (d * (0.090 * wide + k0 * 0.3), y(0.80)), (d * 0.108 * wide, y(0.895))]
        R0 = [(d * (k0 + 0.040), y(low + 0.0)), (d * (k0 * 0.8 + 0.140 * wide), y(mix(low, 0.9, 0.42))), (d * (0.205 * wide + k0 * 0.2), y(0.775)), (d * 0.212 * wide, y(0.835))]
        b.ruled(B.trim, T.front, L0, R0, 0.021, rows=13, cols=4, thick=0.022, bevel=0.007)
        b.stroke(line_ink(B.trim), T.front, [(p[0], p[1]) for p in spline(R0, 7)], [0.002, 0.006, 0.006, 0.003], 0.0215, rows=14)
        if vest:
            b.ruled(B.trim, T.front, [(d * w * 0.44, y(0.0)), (d * w * 0.43, y(0.3)), (d * (k0 + 0.02), y(low + 0.02))], [(d * w * 0.52, y(0.0)), (d * w * 0.52, y(0.3)), (d * (k0 + 0.07), y(low + 0.04))],
                    0.017, rows=8, cols=2, thick=0.018)
    if not vest:
        # the overlap below the lapels
        b.stroke(line_ink(B.top), T.front, [(0.012, B.waist - 0.03), (0.014, y(0.3)), (0.008, y(low))], [0.007, 0.007, 0.005], 0.004, rows=9)
    if s["buttons"] and not vest:
        for t in ((0.20, 0.36) if not coat else (0.17, 0.30, 0.43)):
            button(b, T.front, s["buttons"], 0.034, y(t), 0.004, 0.020)


def vest_front(B):
    """Waistcoat over shirtsleeves: the trunk is the waistcoat, the V is cut out of it."""
    s, b, T, y = B.s, B.parts["torso"], B.t, B.y
    low = 0.52
    shirt_v(B, low, 1.25, ink=B.top)
    necktie(B, low)
    ink = line_ink(s["vest"])
    for d in (-1, 1):
        b.ruled(s["vest"], T.front, [(d * 0.006, y(low - 0.01)), (d * 0.070, y(0.70)), (d * 0.128, y(0.88)), (d * 0.120, y(0.96))],
                [(d * 0.030, y(low - 0.01)), (d * 0.100, y(0.70)), (d * 0.156, y(0.88)), (d * 0.142, y(0.96))], 0.013, rows=12, cols=2, thick=0.014)
        b.stroke(ink, T.front, [(d * 0.080, y(0.27)), (d * 0.160, y(0.30))], [0.012, 0.012], 0.004, rows=4)
        # armholes
        b.stroke(ink, lambda u, v, off=0.0, d=d: T.wrap(d * u, v, off), [(1.12 * ARC, y(0.60)), (1.02 * ARC, y(0.72)), (0.98 * ARC, y(0.86))], [0.0, 0.008, 0.006], 0.004, rows=9)
    b.stroke(ink, T.front, [(0.010, B.waist - 0.03), (0.010, y(low))], [0.007, 0.006], 0.004, rows=8)
    for t in (0.14, 0.24, 0.34, 0.44):
        button(b, T.front, s["buttons"] or "brass2", -0.008, y(t), 0.004, 0.014)


def closed_front(B):
    """Cardigan, smock or shirt, buttoned to the neck."""
    s, b, T, y = B.s, B.parts["torso"], B.t, B.y
    lo = B.waist - 0.03
    b.ruled(B.trim if not s["robe"] else B.top, T.front, [(-0.030, lo), (-0.030, y(0.5)), (-0.028, y(0.965))], [(0.030, lo), (0.030, y(0.5)), (0.028, y(0.965))], 0.011, rows=17, cols=2, thick=0.011)
    b.stroke(line_ink(B.top), T.front, [(0.031, lo), (0.031, y(0.5)), (0.029, y(0.95))], [0.006, 0.006, 0.005], 0.0045, rows=10)
    if s["tie"] or s["bow"]:
        necktie(B, 0.2)
    if s["buttons"] or not s["robe"]:
        for t in (0.18, 0.34, 0.50, 0.66, 0.82):
            button(b, T.front, s["buttons"] or lower(B.trim), 0, y(t), 0.012, 0.014)
    for d in (-1, 1):
        if s["pocket"] or s["badge"]:
            # shirt pockets with flaps
            x = d * s["chest"][0] * 0.46
            b.ruled(s["pocket"] or B.trim, T.front, [(x - 0.060, y(0.69)), (x - 0.062, y(0.735))], [(x + 0.060, y(0.69)), (x + 0.062, y(0.735))], 0.010, rows=4, cols=3, thick=0.010)
            b.stroke(line_ink(B.top), T.front, [(x - 0.058, y(0.70)), (x - 0.055, y(0.60)), (x, y(0.585)), (x + 0.055, y(0.60)), (x + 0.058, y(0.70))], [0.006] * 5, 0.004, rows=14)


def details(B):
    s, b, T, y = B.s, B.parts["torso"], B.t, B.y
    sh, sy = B.r.sx, B.r.sy
    w = s["chest"][0]
    if s["pocket"] and s["open_front"]:
        x = w * 0.46
        b.ruled(s["pocket"], T.front, [(x - 0.040, y(0.690)), (x - 0.034, y(0.722)), (x - 0.010, y(0.752))], [(x + 0.046, y(0.700)), (x + 0.044, y(0.730)), (x + 0.020, y(0.742))], 0.010, rows=6, cols=3, thick=0.010)
        b.stroke(line_ink(B.top), T.front, [(x - 0.052, y(0.682)), (x + 0.054, y(0.696))], [0.010, 0.010], 0.011, rows=4)
    if s["open_front"] and not s["coat"] and not s["pocket"] and B.man:
        x = w * 0.46
        b.stroke(line_ink(B.top), T.front, [(x - 0.050, y(0.685)), (x + 0.050, y(0.698))], [0.011, 0.011], 0.0035, rows=4)
    if s["badge"]:
        x, yy = -w * 0.47, y(0.745)
        if s["badge"] == "grey6" or s["lanyard"]:
            pass
        elif s["badge"] == "blue2":
            b.ruled("grey6", T.front, [(x - 0.055, yy - 0.030), (x - 0.055, yy + 0.030)], [(x + 0.055, yy - 0.030), (x + 0.055, yy + 0.030)], 0.014, rows=3, cols=2, thick=0.012)
            b.ruled("blue2", T.front, [(x - 0.055, yy + 0.008), (x - 0.055, yy + 0.030)], [(x + 0.055, yy + 0.008), (x + 0.055, yy + 0.030)], 0.0155, rows=3, cols=2)
        else:
            g = s["badge"]
            b.ruled(g, T.front, [(x - 0.004, yy - 0.050), (x - 0.036, yy - 0.020), (x - 0.040, yy + 0.022), (x - 0.006, yy + 0.046)],
                    [(x + 0.004, yy - 0.050), (x + 0.036, yy - 0.020), (x + 0.040, yy + 0.022), (x + 0.006, yy + 0.046)], 0.016, rows=9, cols=3, thick=0.014)
            b.ruled(lower(g), T.front, [(x - 0.016, yy - 0.016), (x - 0.016, yy + 0.014)], [(x + 0.016, yy - 0.016), (x + 0.016, yy + 0.014)], 0.021, rows=3, cols=2, thick=0.005)
    if s["epaulettes"]:
        for d in (-1, 1):
            path = [0.030, 0.056, 0.086, 0.116]
            over = lambda u, v, off=0.0, d=d: T(d * (math.pi / 2 + u), sy + v, off)
            tight = [0.30, 0.31, 0.36, 0.30]
            b.ruled(s["epaulettes"], over, [(-q * 0.9, v) for q, v in zip(tight, path)], [(q, v) for q, v in zip(tight, path)], 0.013, rows=8, cols=3, thick=0.013, bevel=0.06)
            button(b, over, "brass2" if s["epaulettes"] != B.trim else "wood2", 0.02, 0.108, 0.016, 0.012)
    if s["belt"]:
        y0, y1 = y(0.065), y(0.135)
        if not (s["coat"] and s["sex"] == "m"):
            band(b, T, s["belt"], y0 + 0.02, y1 + 0.02, 0.016)
            buckle(b, T, s["buckle"], y0 + 0.02, y1 + 0.02, 0.020)
    if s["braces"] and not (s["apron"] and s["bib"]):
        for d in (-1, 1):
            b.ruled(s["braces"], T.front, [(d * (x - 0.022), y(t)) for t, x in ((0.08, 0.17), (0.5, 0.185), (0.84, 0.175), (0.955, 0.135))],
                    [(d * (x + 0.022), y(t)) for t, x in ((0.08, 0.17), (0.5, 0.185), (0.84, 0.175), (0.955, 0.135))], 0.012, rows=13, cols=2, thick=0.010)
            b.ruled(s["braces"], T.back, [(d * (x - 0.022), y(t)) for t, x in ((0.08, 0.08), (0.5, 0.10), (0.84, 0.15), (0.955, 0.13))],
                    [(d * (x + 0.022), y(t)) for t, x in ((0.08, 0.08), (0.5, 0.10), (0.84, 0.15), (0.955, 0.13))], 0.012, rows=13, cols=2, thick=0.010)
    if s["storm"]:
        storm(B)
    if s["armor"]:
        armor(B)
    if s["lanyard"]:
        cord = s["lanyard"]
        for d in (-1, 1):
            path = [(d * 0.118, y(0.975)), (d * 0.085, y(0.80)), (d * 0.030, y(0.56)), (d * 0.006, y(0.46))]
            b.stroke(cord, T.front, path, [0.014] * 4, 0.030, rows=12)
        b.ruled("grey6", T.front, [(-0.046, y(0.325)), (-0.046, y(0.455))], [(0.046, y(0.325)), (0.046, y(0.455))], 0.034, rows=4, cols=2, thick=0.010)
        b.ruled("blue3", T.front, [(-0.034, y(0.375)), (-0.034, y(0.435))], [(-0.002, y(0.375)), (-0.002, y(0.435))], 0.0355, rows=2, cols=1)
        for t in (0.35, 0.40, 0.425):
            b.stroke("line:grey2", T.front, [(0.006, y(t)), (0.036, y(t))], [0.005, 0.005], 0.0355, rows=2)
    if s["apron"] and s["bib"]:
        z = s["apron"]
        over = 0.026 if s["open_front"] else 0.0  # clear of the lapels
        b.ruled(z, T.front, [(-0.235, B.waist - 0.05), (-0.215, y(0.3)), (-0.175, y(0.55)), (-0.150, y(0.70))], [(0.235, B.waist - 0.05), (0.215, y(0.3)), (0.175, y(0.55)), (0.150, y(0.70))],
                0.024 + over, rows=14, cols=6, thick=0.020 + over)
        b.stroke(line_ink(z, 1), T.front, [(-0.148, y(0.672)), (0, y(0.668)), (0.148, y(0.672))], [0.006] * 3, 0.0255 + over, rows=8)
        for d in (-1, 1):
            b.ruled(z, T.front, [(d * 0.112, y(0.69)), (d * 0.122, y(0.84)), (d * 0.104, y(0.955))], [(d * 0.150, y(0.69)), (d * 0.158, y(0.84)), (d * 0.136, y(0.955))], 0.020 + over, rows=12, cols=2, thick=0.012 + over)
    if s["towel"]:
        towel(B, s["towel"], sh * 0.56, 0.080)
    if s["keys"]:
        yy = B.h - 0.005
        x = s["waist"][0] * 0.78
        p, n = T.front(x, yy + 0.05, 0.035)
        ring = [add3(p, (0.036 * math.cos(TAU * i / 12), 0.036 * math.sin(TAU * i / 12) - 0.02, 0)) for i in range(12)]
        b.tube("brass3", ring, 0.007, n=5, loop=True)
        for i, dx in enumerate((-0.030, 0.0, 0.030)):
            k = add3(p, (dx, -0.095 - 0.014 * i, 0.006 * i))
            b.box("brass2", k, (0.022, 0.085, 0.010), rot=(0, 0, dx * 5), bevel=0.004)
            b.ball("brass2", add3(k, (-dx * 0.3, 0.046, 0)), (0.019, 0.016, 0.007), n=8, m=4)
    if s["holster"]:
        x = s["waist"][0] + 0.045
        b.box(s["holster"], (x, B.h - 0.03, 0.02), (0.085, 0.24, 0.16), rot=(0, 0, 0.10), bevel=0.028)
        b.box(lower(s["holster"]), (x + 0.006, B.h + 0.065, 0.02), (0.095, 0.075, 0.172), rot=(0, 0, 0.10), bevel=0.022)
    if s["shawl"]:
        shawl(B)
    if s["scarf"]:
        scarf(B)


def towel(B, ink, x, half):
    """Thrown over the shoulder, its end down the front."""
    b, T, y = B.parts["torso"], B.t, B.y
    top = next(v for v in heights(B.neck, B.r.sy, 60) if T.ring(v)[0] > x + half * 0.5)
    stations = [(T.front, v) for v in (y(0.56), y(0.57), y(0.66), y(0.74), y(0.81), top - 0.02)] + [(T.back, v) for v in (top - 0.02, y(0.80), y(0.72), y(0.66))]
    rows = []
    for side, v in stations:
        row = []
        for u in (-1.0, -0.96, -0.4, 0.2, 0.96, 1.0):
            reach = min(x + half * u, T.ring(v)[0] * 0.995)
            deep = 0.002 if abs(u) == 1.0 or v == y(0.56) else 0.034
            row.append(side(reach, v, deep)[0])
        rows.append(row)
    b.grid(ink, rows)
    for t in (0.595, 0.615):
        b.stroke("line:grey6", T.front, [(x - half * 0.92, y(t)), (x + half * 0.92, y(t))], [0.009, 0.009], 0.0375, rows=6)


def buckle(b, T, ink, y0, y1, off, x=0.0):
    yy = (y0 + y1) / 2
    k = (y1 - y0) / 2 + 0.008
    pts = [T.front(x + 0.048 * u, yy + k * v, off)[0] for u, v in ((-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0))]
    b.tube(ink, pts, 0.0075, n=6, loop=True)
    b.tube(ink, [T.front(x - 0.045, yy, off + 0.004)[0], T.front(x + 0.050, yy, off + 0.004)[0]], 0.0055, n=5)


def storm(B):
    """A trench coat's flaps: a yoke across the back, and one over the right breast."""
    s, b, T, y = B.s, B.parts["torso"], B.t, B.y
    cloth = s["storm"][0]
    hem = lambda u: y(0.60) - 0.030 * math.cos((u / ARC - math.pi) * 1.0) ** 2
    n = 16
    lo = [(mix(1.95, TAU - 1.95, i / n) * ARC, 0) for i in range(n + 1)]
    lo = [(u, hem(u)) for u, _ in lo]
    hi = [(mix(1.70, TAU - 1.70, i / n) * ARC, y(0.90)) for i in range(n + 1)]
    b.ruled(cloth, T.wrap, lo, hi, 0.020, cols=6, thick=0.022, raw=True, bevel=0.02)
    b.stroke(line_ink(cloth), T.wrap, [(u, v + 0.016) for u, v in lo[1:-1]], [0.006] * 15, 0.0215, rows=24)
    # the gun flap, on his right breast, which is where a trench coat has it
    b.ruled(cloth, T.front, [(-0.125, y(0.60)), (-0.190, y(0.70)), (-0.205, y(0.83)), (-0.160, y(0.91))], [(-0.225, y(0.580)), (-0.330, y(0.66)), (-0.365, y(0.80)), (-0.300, y(0.895))],
            0.016, rows=12, cols=5, thick=0.018)
    b.stroke(line_ink(cloth), T.front, [(-0.140, y(0.605)), (-0.222, y(0.592)), (-0.315, y(0.662)), (-0.345, y(0.76))], [0.002, 0.006, 0.006, 0.002], 0.0175, rows=14)


def armor(B):
    b, T, y = B.parts["torso"], B.t, B.y
    vest, stripe = B.s["armor"]
    w = B.s["chest"][0] * SHOULDER
    for y0, y1, ink, th in ((0.14, 0.40, vest, 0.034), (0.41, 0.64, vest, 0.034), (0.645, 0.71, stripe, 0.037), (0.715, 0.80, vest, 0.032)):
        band(b, T, ink, y(y0), y(y1), th)
    for d in (-1, 1):
        b.ruled(vest, T.front, [(d * 0.10, y(0.76)), (d * 0.13, y(0.86)), (d * 0.12, y(0.93))], [(d * w * 0.80, y(0.76)), (d * w * 0.74, y(0.86)), (d * w * 0.58, y(0.93))], 0.034, rows=7, cols=4, thick=0.034)
        b.ruled(vest, T.front, [(d * 0.045, y(0.21)), (d * 0.045, y(0.36))], [(d * 0.185, y(0.21)), (d * 0.185, y(0.36))], 0.052, rows=5, cols=3, thick=0.022)
        b.stroke(line_ink(vest), T.front, [(d * 0.045, y(0.325)), (d * 0.185, y(0.325))], [0.006, 0.006], 0.0545, rows=4)
    b.stroke("line:ink0", T.front, [(0.0, y(0.15)), (0.0, y(0.79))], [0.008, 0.008], 0.040, rows=12)
    x = w * 0.62
    p, n = T.front(x, y(0.80), 0.060)
    b.box("ink1", p, (0.070, 0.120, 0.045), bevel=0.010)
    b.tube("ink0", [add3(p, (0.018, 0.06, 0)), add3(p, (0.020, 0.13, -0.004))], 0.007, n=6)
    b.tube("ink0", [add3(p, (0, -0.06, 0.01)), T.front(x * 0.75, y(0.66), 0.075)[0], T.front(x * 0.5, y(0.58), 0.045)[0]], 0.008, n=6, count=7)


def shawl(B):
    s, b, st, neck, sy, sh = B.s, B.parts["torso"], B.st, B.neck, B.r.sy, B.r.sx
    ink = s["shawl"]
    S = Shell([(sy - 0.24, sh + 0.115, 0.350, 0, st * 0.6), (sy - 0.06, sh + 0.105, 0.325, 0, st * 0.7), (sy + 0.07, sh + 0.050, 0.265, 0, st * 0.8), (sy + 0.135, sh * 0.72, 0.205, 0, st * 0.9),
               (neck + 0.005, 0.175, 0.160, 0, st), (neck + 0.045, 0.145, 0.140, 0, st)], sq=0.95, bump=lambda a, y: 0.010 * math.sin(a * 11) * smooth(neck, sy - 0.2, y))
    hem = lambda a: 0.11 * max(0.0, math.cos(a)) ** 3 + 0.16 * max(0.0, -math.cos(a)) ** 3
    n = 44
    rows = [[S(TAU * i / n, mix(sy - 0.20 - hem(TAU * i / n), neck + 0.045, v), 0) for i in range(n)] for v in (0, 0.02, 0.18, 0.36, 0.54, 0.70, 0.84, 0.94, 1.0)]
    rows[0] = [(add3(p, scale3(m, -0.03)), m) for p, m in rows[0]]
    b.grid(ink, [[p for p, _ in r] for r in rows], closed=True)
    for i in range(n):
        # fringe
        if i % 2 == 0:
            a = TAU * i / n
            p = S(a, sy - 0.20 - hem(a), 0)[0]
            b.lock(lower(ink), [add3(p, (0, 0.01, 0)), add3(p, (0, -0.045, 0))], [(math.sin(a), 0, math.cos(a))] * 2, [0.018, 0.010], [0.006, 0.003], count=3, sides=4)
    b.ball("brass2", S(0.0, sy - 0.10, 0.006)[0], (0.022, 0.022, 0.012), n=12, m=6)
    b.stroke(line_ink(ink), S.wrap, [(0.05 * ARC, neck), (0.03 * ARC, sy - 0.1), (0.10 * ARC, sy - 0.27)], [0.004, 0.008, 0.002], 0.003, rows=9)


def scarf(B):
    s, b, T, y, st, neck = B.s, B.parts["torso"], B.t, B.y, B.st, B.neck
    ink = s["scarf"]
    # twice round, soft and uneven, with no daylight between the turns
    b.loft(ink, [(neck - 0.075, 0.176, 0.172, 0, st), (neck - 0.02, 0.172, 0.168, 0, st), (neck + 0.045, 0.142, 0.140, 0, st)], n=24, rows=4)
    for k, (yy, rx, rz, r, tip) in enumerate(((neck - 0.030, 0.150, 0.146, 0.052, 0.020), (neck + 0.030, 0.130, 0.130, 0.045, -0.016))):
        pts = [((rx) * math.sin(t), yy + tip * math.cos(t) + 0.010 * math.sin(2 * t + k), st + (rz) * math.cos(t)) for t in [TAU * i / 22 for i in range(22)]]
        b.tube(ink, pts, lambda u, k=k, r=r: r * (1 + 0.10 * math.sin(u * TAU * 3 + k * 2)), n=10, flat=1.05, loop=True)
    L = line_ink(ink, 1)
    # the ends down the front
    for x0, x1, low, off in ((0.030, 0.135, 0.44, 0.044), (-0.02, 0.085, 0.56, 0.030)):
        ink2 = ink if off > 0.04 else lower(ink)
        b.ruled(ink2, T.front, [(x0 + 0.02, y(low)), (x0 + 0.012, y(0.70)), (x0 - 0.01, y(0.88)), (x0 - 0.015, y(0.97))], [(x1 + 0.02, y(low)), (x1 + 0.014, y(0.70)), (x1, y(0.88)), (x1 - 0.02, y(0.97))],
                off, rows=12, cols=4, thick=0.030, bevel=0.012)
        for i in range(6):
            x = mix(x0 + 0.03, x1 + 0.01, i / 5)
            p, n = T.front(x, y(low), off - 0.012)
            b.lock(ink2, [add3(p, (0, 0.008, 0)), add3(p, (0.002, -0.050, 0.002))], [n, n], [0.016, 0.006], [0.008, 0.003], count=3, sides=4)
        b.stroke(L, T.front, [(mix(x0, x1, 0.4) + 0.016, y(low + 0.04)), (mix(x0, x1, 0.35), y(0.8))], [0.0, 0.007, 0.0], off + 0.002, rows=9)


def collars(B):
    s, b, st, neck = B.s, B.parts["torso"], B.st, B.neck
    if s["scarf"]:
        if s["open_front"]:
            turned_collar(B, B.trim, 0.0)
        return
    if s["collar_up"]:
        raised_collar(B)
    elif s["open_front"]:
        turned_collar(B, B.trim, 0.0)
    if s["shawl"]:
        return
    shirt = s["shirt"]
    if s["open_front"] or s["tie"] or s["bow"] or s["vest"]:
        shirt_collar(B, shirt if s["open_front"] else B.top)
    elif s["robe"] or s["skirt"] and s["sex"] == "m":
        # a plain standing band
        b.loft(B.trim, [(neck - 0.05, 0.150, 0.142, 0, st), (neck - 0.005, 0.124, 0.120, 0, st), (neck + 0.030, 0.118, 0.115, 0, st)], n=24, rows=4)
    else:
        shirt_collar(B, B.trim, loose=True)


def shirt_collar(B, ink, loose=False):
    """A stand round the neck and two points in front, lying on the cloth."""
    b, T, st, neck = B.parts["torso"], B.t, B.st, B.neck
    r = 0.110 if B.man else 0.090
    r = max(r, B.look["neck"] * 1.14)
    b.loft(ink, [(neck - 0.060, r * 1.07, r * 1.06, 0, st), (neck - 0.005, r * 1.05, r * 1.04, 0, st), (neck + 0.040, r * 1.00, r * 1.00, 0, st)], n=26)
    n = parts_of(14, 9)
    for d in (-1, 1):
        top, low = [], []
        for i in range(n):
            u = i / (n - 1)
            a = mix(math.pi, 0.09 if not loose else 0.16, u)
            lift = neck + mix(0.050, 0.026, smooth(0.2, 1, u))
            top.append((d * r * 1.06 * math.sin(a), lift, st + r * 1.05 * math.cos(a)))
            plain = (d * (r * 1.22) * math.sin(a), lift - mix(0.056, 0.040, u), st + (r * 1.20) * math.cos(a))
            # in front the leaf comes down to a point on the chest
            x = pchip([(0.60, 0.120), (0.82, 0.098), (1.0, 0.062)])(u)
            drop = pchip([(0.60, neck - 0.035), (0.82, neck - 0.060), (1.0, neck - 0.082)])(u)
            p, _ = T.front(d * x, drop, 0.026)
            low.append(mix3(plain, p, smooth(0.55, 0.80, u)))
        leaf = flap(b, ink, top, low, 0.008)
        # its edge is drawn, or white would be lost on white
        b.stroke(line_ink(ink), leaf, [(0.62, 0.05), (0.85, 0.05), (0.975, 0.05)], [0.0, 0.0050, 0.0050], 0.0015, rows=9)
        b.stroke(line_ink(ink), leaf, [(0.975, 0.04), (0.975, 0.5), (0.975, 0.97)], [0.0050, 0.0050, 0.0025], 0.0015, rows=6)


def flap(b, ink, top, low, th, rows=4):
    """A leaf of cloth between two curves in space, with a thickness. Returns its outside to draw on, as (along, up)."""
    n = len(top)
    outer = [[mix3(l, t, v) for l, t in zip(low, top)] for v in even(rows)]
    # which way is out: away from the axis of the neck
    mid = outer[rows // 2][n // 2]
    nn = cross(sub3(outer[1][min(n - 1, n // 2 + 1)], outer[1][n // 2 - 1]), sub3(top[n // 2], low[n // 2]))
    flip = nn[0] * mid[0] + nn[2] * (mid[2]) < 0
    k = -1 if flip else 1
    normal = lambda r, i: norm(scale3(cross(sub3(outer[r][min(n - 1, i + 1)], outer[r][max(0, i - 1)]), sub3(outer[min(rows - 1, r + 1)][i], outer[max(0, r - 1)][i])), k))
    inner = [[sub3(outer[r][i], scale3(normal(r, i), th)) for i in range(n)] for r in range(rows)]
    b.grid(ink, outer, flip=flip)
    b.grid(ink, inner, flip=not flip)
    b.grid(ink, [inner[0], outer[0]], flip=flip)
    b.grid(ink, [outer[-1], inner[-1]], flip=flip)
    for i, f in ((0, False), (n - 1, True)):
        b.grid(ink, [[outer[r][i] for r in range(rows)], [inner[r][i] for r in range(rows)]], flip=flip ^ f)

    def outside(u, v, off=0.0):
        x, z = clamp(u) * (n - 1), clamp(v) * (rows - 1)
        i, r = min(n - 2, int(x)), min(rows - 2, int(z))
        p = mix3(mix3(outer[r][i], outer[r][i + 1], x - i), mix3(outer[r + 1][i], outer[r + 1][i + 1], x - i), z - r)
        m = normal(r, i)
        return add3(p, scale3(m, off)), m

    return outside


def turned_collar(B, ink, lift):
    """The coat collar: folded over round the back of the neck, running into the lapels."""
    b, T, y, neck = B.parts["torso"], B.t, B.y, B.neck
    n = parts_of(18, 12)
    wide = 1.0 if B.man else 0.9
    for d in (-1, 1):
        inner, outer = [], []
        for i in range(n):
            u = i / (n - 1)
            ai = mix(math.pi, 0.265 * wide, u)
            ao = mix(math.pi, 0.44 * wide, u**0.92)
            yi = pchip([(0, neck + 0.016), (0.35, neck + 0.006), (0.62, neck - 0.020), (0.85, neck - 0.066), (1, y(0.895))])(u)
            yo = pchip([(0, neck - 0.068), (0.35, neck - 0.062), (0.62, neck - 0.080), (0.85, neck - 0.116), (1, y(0.848))])(u)
            inner.append((d * ai * ARC, yi))
            outer.append((d * ao * ARC, yo))
        surf = lambda u, v, off=0.0: T.wrap(u, v, off + 0.022 * smooth(neck - 0.05, neck + 0.01, v))
        b.ruled(ink, surf, inner, outer, 0.027, cols=2, thick=0.026, raw=True, bevel=0.008)
        b.stroke(line_ink(ink), surf, [(mix(a[0], c[0], 0.93), mix(a[1], c[1], 0.93)) for a, c in zip(inner, outer)][1:-1], [0.005] * (n - 2), 0.028, rows=26)
        # the notch
        b.stroke(line_ink(ink), T.front, [(d * 0.108 * wide, y(0.893)), (d * 0.168 * wide, y(0.862))], [0.007, 0.007], 0.0285, rows=5)


def raised_collar(B):
    """Turned up against the weather: high behind, the points standing open in front."""
    b, T, y, st, neck = B.parts["torso"], B.t, B.y, B.st, B.neck
    ink = B.trim
    n = parts_of(15, 10)
    for d in (-1, 1):
        top, low = [], []
        for i in range(n):
            u = i / (n - 1)
            a = mix(math.pi, 0.62, u)
            high = pchip([(0, 0.118), (0.45, 0.108), (0.75, 0.085), (0.92, 0.058), (1, 0.030)])(u)
            r = pchip([(0, 0.172), (0.5, 0.182), (0.8, 0.208), (1, 0.226)])(u)
            top.append((d * r * 1.06 * math.sin(a), neck + high, st - 0.012 + r * math.cos(a)))
            a2 = mix(math.pi, 0.30, u)
            p, _ = T(d * a2, pchip([(0, y(0.965)), (0.5, y(0.950)), (1, y(0.895))])(u), 0.018)
            low.append(p)
        flap(b, ink, top, low, 0.016, rows=parts_of(6, 4))


# ---------------------------------------------------------------------------
# Below the waist
# ---------------------------------------------------------------------------


def skirts(b, S, ink, lining, ys, gap, n=52, th=0.020, hem=None):
    """Cloth hanging open in front, seen from both sides. hem(a): raises the edge."""
    n = parts_of(n, 24) // 2 * 2
    first = ys[0]
    lift = (lambda a, v: hem(a) * smooth(1.0, 0.0, v)) if hem else (lambda a, v: 0.0)
    span = ys[-1] - first
    outer, no, inner, ni = [], [], [], []
    for y in ys:
        g = gap(y)
        rows = ([], [], [], [])
        for i in range(n + 1):
            a = mix(g, TAU - g, i / n)
            yy = y + lift(a, (y - first) / span)
            edge = min(1.0, min(i, n - i) / 2)
            p, m = S(a, yy, 0.0)
            q, _ = S(a, yy, -th * mix(0.55, 1.0, edge))
            for bag, v in zip(rows, (p, m, q, scale3(m, -1))):
                bag.append(v)
        for bag, row in zip((outer, no, inner, ni), rows):
            bag.append(row)
    b.grid(ink, outer, normals=no)
    # the lining is seldom seen: every other row and column of it will do
    some = [*range(0, len(ys) - 1, 2), len(ys) - 1]
    b.grid(lining, [inner[k][::2] for k in some], normals=[ni[k][::2] for k in some], flip=True)
    b.grid(ink, [inner[0], outer[0]])
    for i, f in ((0, True), (n, False)):
        b.grid(ink, [[r[i] for r in outer], [r[i] for r in inner]], flip=f)


def close_hem(b, S, ink, hem):
    """A floor to the skirt: standing nobody sees it, and seated it is the front of the lap."""
    n = parts_of(40, 20)
    at = lambda q, up: [mix3((0, hem + up, 0), S(TAU * i / n, hem)[0], q) for i in range(n)]
    b.grid(ink, [at(0.0, 0.012), at(0.95, 0.012), at(1.0, 0.0)], closed=True)


def folds(list_, hem, top):
    """Ridges that start somewhere down the cloth and widen as they fall: (angle, width, height, start 0..1)."""
    def bump(a, y):
        t = clamp((top - y) / (top - hem))
        out = 0.0
        for at, w, high, start in list_:
            d = math.remainder(a - at, TAU)
            k = smooth(start, 1.0, t)
            if k and abs(d) < w * 4:
                wide = w * mix(0.55, 1.0, k)
                out += high * k * (bell(d, wide) - 0.55 * bell(abs(d) - wide * 1.75, wide * 0.8))
        return out
    return bump


COAT_FOLDS = [(0.66, 0.17, 0.026, 0.05), (1.22, 0.16, 0.022, 0.2), (1.80, 0.19, 0.030, 0.0), (2.42, 0.18, 0.026, 0.1)]
COAT_FOLDS += [(TAU - a + 0.05 * math.sin(a * 9), w, h * 0.95, s) for a, w, h, s in COAT_FOLDS]


def below(B):
    s, b, h = B.s, B.parts["tail"], B.h
    wx, wz = B.girth
    bl = s["belly"]
    top = B.waist
    rx, rz, _, oz = B.t.ring(top)
    dips = (top + 0.035, rx - 0.030, rz - 0.030, 0, oz)
    over = (top - 0.010, rx + 0.004, rz + 0.004, 0, oz)
    main = s["vest"] if s["vest"] and not s["open_front"] else B.top
    B.apron_on = None

    if s["skirt"] and not (s["skirt"][0] > 0.85 and s["sex"] == "m"):
        hem, col = s["skirt"]
        narrow = 1.0 if not s["coat"] else 0.86
        pleats = lambda a, y: 0.010 * math.cos(a * 15) * smooth(h - 0.1, hem, y)
        S = Shell([(hem, (wx + 0.165) * narrow, (wz + 0.125) * narrow, 0, 0.01), ((hem + h) / 2, (wx + 0.125) * narrow, (wz + 0.095) * narrow, 0, 0.005), (h - 0.06, wx + 0.065, wz + 0.045, 0, 0), over, dips], sq=0.95, bump=pleats)
        ys = [*heights(hem, h - 0.06, 7), *heights(h, top - 0.01, 2), top + 0.03]
        S.net(b, col, ys, n=60)
        close_hem(b, S, lower(col), hem)
        B.apron_on = S
    if s["robe"] or s["skirt"] and s["skirt"][0] > 0.85 and s["sex"] == "m":
        hem, col = s["robe"] or (s["skirt"][0], s["skirt"][1])
        k = (h - hem) / 1.2
        S = Shell([(hem, wx + 0.06 + 0.15 * k, wz + 0.05 + 0.13 * k, 0, 0.02 * k), (mix(hem, h, 0.5), wx + 0.06 + 0.075 * k, wz + 0.05 + 0.065 * k, 0, 0.01), (h - 0.06, wx + 0.060, wz + 0.045, 0, bl * 0.4), over, dips],
                  sq=0.95, bump=folds(COAT_FOLDS + [(0.12, 0.15, 0.018, 0.2)], hem, h))
        ys = [*heights(hem, h - 0.06, 9), *heights(h, top - 0.01, 2), top + 0.03]
        S.net(b, col, ys, n=64)
        close_hem(b, S, lower(col), hem)
        if s["robe"]:
            b.ruled(B.trim if s["bow"] else B.top, S.front, [(-0.030, hem + 0.01), (-0.030, h), (-0.030, top)], [(0.030, hem + 0.01), (0.030, h), (0.030, top)], 0.006, rows=12, cols=2, thick=0.006)
            b.stroke(line_ink(col), S.front, [(0.032, hem + 0.01), (0.032, h), (0.032, top)], [0.006] * 3, 0.0035, rows=12)
        drawn_folds(B, S, col, hem, h)
        B.apron_on = S
    if s["coat"]:
        hem, col = s["coat"]
        if B.man:
            wide = lambda y: rx + HANG[0] * (top - y)
            deep = lambda y: rz + HANG[1] * (top - y)
            rows = [(y, wide(y) + 0.012, deep(y) + 0.006, 0, oz * 0.6) for y in (hem, mix(hem, h, 0.5), h - 0.05)]
            gap = pchip([(hem, 0.40), (mix(hem, h, 0.5), 0.30), (h - 0.06, 0.13), (top, 0.012), (top + 0.04, 0.006)])
            sq = 0.84
        else:
            flare = 0.17
            rows = [(hem, wx + 0.065 + flare, wz + 0.065 + flare * 0.62, 0, 0.01), (mix(hem, h, 0.5), wx + 0.062 + flare * 0.55, wz + 0.062 + flare * 0.36, 0, 0.006), (h - 0.05, wx + 0.065, wz + 0.060, 0, 0)]
            gap = pchip([(hem, 0.42), (mix(hem, h, 0.5), 0.24), (h - 0.06, 0.07), (top, 0.012), (top + 0.04, 0.006)])
            sq = 0.92
        S = Shell([*rows, over, dips], sq=sq, bump=folds(COAT_FOLDS, hem, h + 0.02))
        ys = [*heights(hem, h - 0.05, 8), *heights(h, top - 0.01, 3), top + 0.03]
        skirts(b, S, col, lower(col, 2), ys, gap, n=62, th=0.020)
        drawn_folds(B, S, col, hem, h)
        ink = line_ink(col)
        for d in (-1, 1):
            # the front edge, and a pocket where the hand goes
            b.stroke(ink, lambda u, v, off=0.0, d=d: S(d * (gap(v) + u), v, off), [(0.075, hem + 0.02), (0.080, mix(hem, h, 0.5)), (0.080, h - 0.08)], [0.005, 0.005, 0.003], 0.003, rows=12)
            a0 = 0.98
            side = lambda u, v, off=0.0, d=d: S(d * (a0 + u / 0.30), v, off)
            b.ruled(B.trim, side, [(-0.085, h - 0.155), (-0.075, h - 0.095)], [(0.075, h - 0.125), (0.085, h - 0.065)], 0.014, rows=3, cols=4, thick=0.014)
        # the seam behind, opening into a vent
        split = mix(hem, h, 0.60)
        b.ruled(lower(col, 2), S.back, [(-0.006, split), (-0.030, hem + 0.002)], [(0.006, split), (0.030, hem + 0.002)], 0.003, rows=7, cols=2, raw=False)
        b.stroke(ink, S.back, [(0, split), (0, top)], [0.007, 0.007], 0.003, rows=8)
        if B.man and s["storm"]:
            trench_belt(B, S)
    elif not (s["skirt"] or s["robe"]):
        vest_only = s["vest"] and not s["open_front"]
        hem = h - (0.045 if vest_only else 0.205 if s["open_front"] else 0.165)
        S = Shell([(hem, wx + 0.050, wz + 0.046 + bl * 0.45, 0, bl * 0.35), (mix(hem, top, 0.5), mix(wx + 0.046, rx, 0.45), mix(wz + 0.044 + bl * 0.5, rz, 0.5), 0, mix(bl * 0.4, oz, 0.5)), over, dips],
                  sq=0.90, bump=folds([(a, w * 0.8, hh * 0.35, 0.1) for a, w, hh, _ in COAT_FOLDS], hem, top))
        ys = [*heights(hem, top - 0.01, 6), top + 0.03]
        if s["open_front"]:
            spread = 0.62 if s["vest"] else 0.34
            gap = pchip([(hem, spread), (hem + 0.05, spread * 0.66), (hem + 0.12, spread * (0.9 if s["vest"] else 0.35)), (top, 0.52 if s["vest"] else 0.015), (top + 0.04, 0.52 if s["vest"] else 0.010)])
            skirts(b, S, B.top, lower(B.top, 2), ys, gap, n=48, th=0.018)
            ink = line_ink(B.top)
            b.stroke(ink, S.back, [(0, hem), (0, top)], [0.009, 0.007], 0.003, rows=7)
            for d in (-1, 1):
                side = lambda u, v, off=0.0, d=d: S(d * (0.92 + u / 0.30), v, off)
                b.ruled(B.trim, side, [(-0.080, hem + 0.095), (-0.080, hem + 0.140)], [(0.075, hem + 0.105), (0.075, hem + 0.150)], 0.010, rows=3, cols=4, thick=0.010)
        else:
            S.net(b, main, ys, n=48)
            close_hem(b, S, lower(main), hem)
            b.stroke(line_ink(main), S.front, [(0.026, hem), (0.028, top)], [0.006, 0.006], 0.003, rows=6)
            if s["check"] and not vest_only:
                for i in range(14):
                    a = TAU * (i + 0.5) / 14
                    b.ruled(s["check"], S.wrap, [((a - 0.035) * ARC, hem), ((a - 0.035) * ARC, top)], [((a + 0.035) * ARC, hem), ((a + 0.035) * ARC, top)], 0.003, rows=6, cols=1)
        B.apron_on = S
    if s["apron"]:
        apron(B, B.apron_on)


def drawn_folds(B, S, ink, hem, top):
    """A few shadows drawn into the hollows, so that the weight of the cloth shows in any light."""
    b = B.parts["tail"]
    dim = lower(ink)
    for a, w in ((0.95, 0.7), (1.50, 1.0), (2.12, 0.9), (2.74, 0.7)):
        for d in (-1, 1):
            b.stroke(dim, S.wrap, [((a * d + (0 if d > 0 else TAU)) * ARC, mix(hem, top, v)) for v in (0.0, 0.35, 0.82 - 0.14 * w)], [0.036 * w, 0.022 * w, 0.0], 0.0025, rows=10, cols=2)


def trench_belt(B, S):
    """Tied, not buckled, and low on a coat that hangs straight."""
    b, top = B.parts["tail"], B.waist
    ink = B.trim
    y0, y1 = top - 0.055, top + 0.020
    flat = lambda a, y, off=0.0: (add3(S(a, top - 0.02, off + 0.006)[0], (0, y - top + 0.02, 0)), S(a, top - 0.02)[1])
    band(b, flat, ink, y0, y1, 0.014)
    for a in (1.15, 2.15, TAU - 1.15, TAU - 2.15):
        b.ruled(lower(ink), lambda u, v, off=0.0, a=a: flat(a + u / 0.3, v, off), [(-0.014, y0 - 0.012), (-0.014, y1 + 0.012)], [(0.014, y0 - 0.012), (0.014, y1 + 0.012)], 0.022, rows=3, cols=1, thick=0.010)
    p = flat(0.10, (y0 + y1) / 2, 0.030)[0]
    b.ball(ink, p, (0.040, 0.042, 0.026), n=14, m=8)
    for dx, dy, w in ((0.075, -0.30, 0.055), (-0.035, -0.24, 0.052)):
        end = add3(p, (dx, dy, 0.050))
        mid = add3(p, (dx * 0.45, dy * 0.45, 0.046))
        b.lock(ink, [p, mid, end, add3(end, (dx * 0.05, -0.022, 0))], [(0, 0.3, 1), (0, 0, 1), (0, 0, 1)], [w * 0.55, w, w, w * 0.35], [0.014, 0.012, 0.010, 0.006], count=9, calm=0.2, keel=0.8)


def apron(B, S):
    s, b, h, top = B.s, B.parts["tail"], B.h, B.waist
    ink = s["apron"]
    low = 0.62
    lo_y = S.lo
    wx, wz = B.girth
    A = Shell([(low, wx + 0.135, max(S.ring(max(low, lo_y))[1], wz + 0.10) + 0.040, 0, 0.02), (h - 0.1, S.ring(h - 0.1)[0] + 0.022, S.ring(h - 0.1)[1] + 0.028, 0, S.ring(h - 0.1)[3]),
               (top + 0.02, S.ring(top)[0] + 0.022, S.ring(top)[1] + 0.024, 0, S.ring(top)[3])], sq=0.92,
              bump=folds([(0.42, 0.20, 0.016, 0.1), (-0.30, 0.20, 0.016, 0.0)], low, h))
    half = 0.98
    edge = lambda d: [(d * half * ARC * v, y) for v, y in ((0.86, low), (0.94, mix(low, top, 0.5)), (1.0, h - 0.05), (0.94, top + 0.01))]
    b.ruled(ink, A.wrap, edge(-1), edge(1), 0.0, rows=12, cols=18, thick=0.018)
    # seen from behind, when the legs part
    b.ruled(lower(ink), lambda u, y, off=0.0: (A.wrap(u, y, -0.014)[0], scale3(A.wrap(u, y)[1], -1)), edge(-1), edge(1), 0.0, rows=8, cols=10)
    b.stroke(line_ink(ink, 1), A.wrap, [(-0.10, h - 0.17), (0, h - 0.18), (0.10, h - 0.17)], [0.006] * 3, 0.003, rows=8)
    for d in (-1, 1):
        b.stroke(line_ink(ink, 1), A.wrap, [(d * 0.10, h - 0.17), (d * 0.10, h - 0.33), (d * 0.0, h - 0.335)], [0.006] * 3, 0.003, rows=9)
    band(b, lambda a, y, off=0.0: (add3(S(a, top - 0.015, off)[0], (0, y - top + 0.015, 0)), None), ink, top - 0.035, top + 0.005, 0.026)
    p = S(math.pi, top - 0.02, 0.03)[0]
    for d in (-1, 1):
        b.lock(ink, [p, add3(p, (d * 0.05, 0.03, -0.02)), add3(p, (d * 0.075, -0.005, -0.02)), add3(p, (d * 0.01, -0.01, -0.01))], [(0, 0, -1)], [0.02, 0.034, 0.034, 0.01], [0.008, 0.01, 0.01, 0.006], count=8, calm=0.2)
        b.lock(ink, [p, add3(p, (d * 0.03, -0.10, -0.015)), add3(p, (d * 0.045, -0.20, -0.01))], [(0, 0, -1)], [0.02, 0.032, 0.026], [0.008, 0.008, 0.006], count=5, calm=0.2)


def pelvis(B):
    s, b, h = B.s, B.parts["hips"], B.h
    wx, wz = B.girth
    bl = s["belly"]
    col = (s["skirt"] or s["robe"])[1] if s["skirt"] or s["robe"] else s["legs"]
    b.loft(col, [(h - 0.25, wx * 0.66, wz * 0.70, 0, 0.0), (h - 0.14, wx * 0.94, wz * 0.95, 0, 0), (h + 0.02, wx * 1.0, wz * 1.0, 0, bl * 0.2), (B.waist - 0.02, wx * 0.94, wz * 0.95 + bl * 0.3, 0, bl * 0.4)],
           n=24, sq=0.90, rows=6, lo=0.04, hi=0)
    if not s["skirt"] and not s["robe"]:
        b.stroke(line_ink(col), Shell([(h - 0.25, wx * 0.66, wz * 0.70, 0, 0), (h - 0.14, wx * 0.94, wz * 0.95, 0, 0), (h + 0.02, wx, wz, 0, bl * 0.2), (B.waist, wx * 0.94, wz * 0.95, 0, bl * 0.4)], sq=0.90).front,
                 [(0.006, h - 0.20), (0.008, h - 0.05)], [0.007, 0.006], 0.004, rows=5)


# ---------------------------------------------------------------------------
# Limbs
# ---------------------------------------------------------------------------


def legs(B, side, tag):
    s, h, k = B.s, B.h, B.r.knee
    x = side * (0.18 if B.man else 0.14)
    w = s["bulk"] * 0.91
    col = s["legs"]
    thigh, shin = B.parts[f"thigh{tag}"], B.parts[f"shin{tag}"]
    bare = not B.man and s["skirt"] is not None
    tcol = s["skirt"][1] if s["skirt"] and not B.man else s["robe"][1] if s["robe"] else col
    q = 1.0 if B.man else 0.90
    lap = 1.14 if bare else 1.0  # a skirt covers the knee when she sits
    crumple = lambda a, y: 0.006 * math.sin((y - k) * 95 + math.cos(a) * 1.6) * bell(y - k - 0.02, 0.07) + 0.007 * bell(y - h + 0.16, 0.06) * math.cos(a * 2 + 1)
    thigh.loft(tcol, [(k - 0.045, 0.098 * w * q * lap, 0.106 * w * q * lap, x, 0.0), (k + 0.04, 0.128 * w * q, 0.136 * w * q, x, 0.002), (h - 0.34, 0.143 * w * q, 0.153 * w * q, x, 0.004),
                      (h - 0.08, 0.163 * w * q, 0.176 * w * q, x * 0.99, 0.0), (h + 0.02, 0.150 * w * q, 0.165 * w * q, x * 0.97, 0)], n=17, sq=0.92, rows=10, lo=0.055, hi=0.10, bump=crumple)
    if s["robe"]:
        # seated, the cloth falls from the knees to the ankles
        shin.loft(tcol, [(0.25, 0.185, 0.185, x, 0.01), (k - 0.03, 0.160, 0.158, x, 0.0), (k + 0.03, 0.130, 0.130, x, 0)], n=17, rows=5, lo=0, hi=0.06)
    if B.man or not bare:
        foot = 0.128 if B.man else 0.112
        crease = lambda a, y: 0.006 * math.sin((y - k) * 95 + math.cos(a) * 1.6 + 2) * bell(y - k + 0.03, 0.06) + 0.008 * math.sin(y * 105 + math.cos(a + side) * 2.0) * bell(y - 0.18, 0.08)
        rings = [(0.085, foot * 1.0 * w, (foot + 0.018) * w, x, -0.004), (0.14, foot * 0.98 * w, (foot + 0.012) * w, x, -0.010), (k - 0.34, 0.112 * w * q, 0.124 * w * q, x, -0.022), (k - 0.12, 0.116 * w * q, 0.126 * w * q, x, -0.012),
                 (k + 0.00, 0.112 * w * q, 0.118 * w * q, x, 0), (k + 0.05, 0.092 * w * q, 0.098 * w * q, x, 0)]
        shin.loft(col, rings, n=17, sq=0.92, rows=12, lo=0, hi=0.05, bump=crease)
        S = Shell([(r[0], r[1], r[2], r[3], r[4]) for r in rings], sq=0.92, bump=crease)
        shin.stroke(line_ink(col, 1), lambda u, y, off=0.0: S(u / 0.12 + side * 0.06, y, off), [(0, 0.10), (0, k - 0.34), (0, k - 0.10)], [0.006, 0.006, 0.0], 0.003, rows=10)
    else:
        # stockings
        shin.loft(col, [(0.100, 0.048 * w, 0.056 * w, x, -0.020), (0.20, 0.050 * w, 0.060 * w, x, -0.024), (k - 0.28, 0.082 * w, 0.096 * w, x, -0.030), (k - 0.12, 0.078 * w, 0.086 * w, x, -0.016), (k - 0.03, 0.074 * w, 0.078 * w, x, -0.004),
                        (k + 0.01, 0.062 * w, 0.064 * w, x, 0)], n=14, rows=10, lo=0.03, hi=0.03)
    shoe(shin, s, x, side, 1.0 if B.man else 0.86, min(w, 1.08), B.man)


def shoe(b, s, x, side, f, w, man):
    ink = s["shoes"]
    half = (0.100 if man else 0.082) * w
    toe, heel = 0.335 * f, -0.135 * f
    turn = side * 0.02
    # breadth, height and middle of the last, from heel to toe
    span = lambda t: mix(heel, toe, t)
    wide = pchip([(0, 0.30), (0.04, 0.62), (0.16, 0.80), (0.38, 0.78), (0.66, 1.0), (0.84, 0.86), (0.95, 0.56), (1, 0.22)])
    low_cut = not man and s["skirt"] is not None
    tall = pchip([(0, 0.100), (0.05, 0.155), (0.25, 0.165), (0.42, 0.150), (0.62, 0.100), (0.84, 0.072), (0.96, 0.050), (1, 0.030)]) if not low_cut else \
        pchip([(0, 0.080), (0.05, 0.125), (0.20, 0.120), (0.34, 0.060), (0.62, 0.062), (0.84, 0.058), (0.96, 0.042), (1, 0.024)])
    sole = 0.030
    m = parts_of(9, 7)
    rows = []
    for t in (0, 0.03, 0.12, 0.26, 0.40, 0.54, 0.68, 0.81, 0.91, 0.97, 1.0):
        row = []
        hw, hh, cx = half * wide(t), tall(t), x + turn * smooth(0.3, 0.9, t)
        for i in range(m):
            a = math.pi * i / (m - 1)
            px = -math.cos(a) * hw * (1 + 0.06 * math.sin(a))
            py = sole * 0.6 + (hh) * math.sin(a) ** 0.72
            row.append((cx + px, py, span(t)))
        rows.append(row)
    b.grid(ink, rows, flip=True)
    b.mesh(ink, rows[0], [tuple(range(m))])
    b.mesh(ink, rows[-1], [tuple(reversed(range(m)))])
    # the welt, and a heel under it
    def slab(ts, y0, y1, grow, colour):
        ring = [(x + turn * smooth(0.3, 0.9, t) - half * wide(t) - grow, span(t)) for t in ts] + [(x + turn * smooth(0.3, 0.9, t) + half * wide(t) + grow, span(t)) for t in reversed(ts)]
        lo = [(px, y0, pz) for px, pz in ring]
        hi = [(px, y1, pz) for px, pz in ring]
        b.grid(colour, [lo, hi], closed=True, flip=False)
        b.mesh(colour, hi, [tuple(range(len(ring)))], [(0, 1, 0)] * len(ring))
        b.mesh(colour, lo, [tuple(reversed(range(len(ring))))], [(0, -1, 0)] * len(ring))
    slab((0, 0.04, 0.16, 0.38, 0.52, 0.66, 0.84, 0.95, 1.0), 0.012 if man else 0.022, sole, 0.005, "ink0")
    slab((0, 0.04, 0.16, 0.30), 0.0, 0.026, 0.002, "ink0")
    slab((0.55, 0.66, 0.84, 0.95, 1.0), 0.0, 0.016, 0.002, "ink0")
    if man:
        last = lambda u, v, off=0.0: (add3((x + turn * v, 0, 0), (u, sole * 0.6 + tall(v) * math.sqrt(max(0, 1 - (u / (half * wide(v))) ** 2)) ** 0.72 + off, span(v))), (0, 1, 0.3))
        for t in (0.44, 0.50, 0.56):
            b.stroke("line:ink0" if ink not in ("ink0", "ink1") else "line:grey0", last, [(-0.026, t), (0.026, t + 0.008)], [0.004, 0.004], 0.005, rows=4)
        b.stroke("line:ink0" if ink not in ("ink0", "ink1") else "line:grey0", last, [(-half * 0.8, 0.74), (0, 0.79), (half * 0.8, 0.74)], [0.002, 0.004, 0.002], 0.004, rows=9)


def arms(B, side, tag):
    s, r = B.s, B.r
    w = s["bulk"] * 0.95
    sleeve = B.top
    trim = s["trim"] or sleeve
    upper, fore = B.parts[f"upperArm{tag}"], B.parts[f"foreArm{tag}"]
    sx, sy, z = side * r.sx, r.sy, s["stoop"] * 0.6
    ey, ex = sy - 0.52, sx + side * SPLAY * (0.35 if B.man else 0.8)
    jx = sx + side * SPLAY  # the elbow's pivot
    ex = mix(ex, jx, 0.35)
    wy, wx = ey - 0.47, ex + side * 0.012
    wrinkle = lambda a, y: 0.0065 * math.sin((y - ey) * 88 + math.cos(a - side * 0.5) * 2.2) * bell(y - ey - 0.02, 0.085) + 0.008 * bell(y - sy + 0.20, 0.05) * math.cos(a * 2 - side)
    upper.loft(sleeve, [(ey - 0.020, 0.088 * w, 0.092 * w, ex, z), (ey + 0.04, 0.102 * w, 0.108 * w, ex, z), (sy - 0.26, 0.104 * w, 0.117 * w, mix(ex, sx, 0.5), z), (sy - 0.12, 0.107 * w, 0.123 * w, sx, z),
                        (sy - 0.055, 0.102 * w, 0.118 * w, sx - side * 0.002, z)], n=17, sq=0.94, rows=10, lo=0.060, hi=0.084, bump=wrinkle)
    A = Shell([(ey - 0.02, 0.088 * w, 0.092 * w, ex, z), (ey + 0.04, 0.102 * w, 0.108 * w, ex, z), (sy - 0.26, 0.104 * w, 0.117 * w, mix(ex, sx, 0.5), z), (sy - 0.12, 0.107 * w, 0.123 * w, sx, z), (sy - 0.05, 0.102 * w, 0.118 * w, sx, z)],
              sq=0.94, bump=wrinkle)
    upper.stroke(line_ink(sleeve), lambda u, y, off=0.0: A(side * u / 0.12, y, off), [(0.05, ey + 0.035), (0.10, ey + 0.055), (0.17, ey + 0.045)], [0.0, 0.007, 0.0], 0.003, rows=7)
    bare = s["forearm"]
    hand_ink = s["hand"] or f"skin:{s['skin']}"
    if bare:
        upper.loft(trim, [(ey - 0.01, 0.114 * w, 0.120 * w, ex, z), (ey + 0.005, 0.121 * w, 0.127 * w, ex, z), (ey + 0.075, 0.121 * w, 0.127 * w, ex, z), (ey + 0.09, 0.112 * w, 0.118 * w, ex, z)], n=17, lo=0)
        fore.loft(f"skin:{bare}", [(wy - 0.005, 0.054 * w, 0.058 * w, wx, z), (wy + 0.09, 0.060 * w, 0.066 * w, wx, z), (ey - 0.15, 0.084 * w, 0.090 * w, ex, z + 0.004), (ey - 0.02, 0.082 * w, 0.086 * w, ex, z), (ey + 0.02, 0.070 * w, 0.074 * w, ex, z)],
                  n=15, rows=8, hi=0.03)
    else:
        bend = lambda a, y: 0.0065 * math.sin((y - ey) * 88 + math.cos(a - side * 0.5) * 2.2 + 2) * bell(y - ey + 0.05, 0.075) + 0.005 * math.sin(y * 96 + math.cos(a) * 2) * bell(y - wy - 0.14, 0.06)
        open_cuff = 0.0 if not s["robe"] else 0.030
        fore.loft(sleeve, [(wy + 0.016, (0.084 + open_cuff) * w, (0.090 + open_cuff) * w, wx, z), (wy + 0.10, (0.088 + open_cuff * 0.7) * w, (0.095 + open_cuff * 0.7) * w, wx, z), (ey - 0.16, 0.101 * w, 0.107 * w, ex, z), (ey - 0.02, 0.101 * w, 0.107 * w, ex, z),
                           (ey + 0.025, 0.088 * w, 0.094 * w, ex, z)], n=17, sq=0.94, rows=10, hi=0.060, bump=bend)
        mouth = lambda q, yy: [(wx + q * (0.084 + open_cuff) * w * math.sin(TAU * i / 22), yy, z + q * (0.090 + open_cuff) * w * math.cos(TAU * i / 22)) for i in range(22)]
        fore.grid(lower(sleeve, 2), [mouth(0.0, wy + 0.022), mouth(1.0, wy + 0.016)], closed=True)
        if s["coat"] or s["open_front"] or s["vest"]:
            if s["cuff"] or s["coat"]:
                deep = 0.135
                fore.loft(s["cuff"] or trim, [(wy + 0.012, 0.085 * w, 0.091 * w, wx, z), (wy + 0.018, 0.0955 * w, 0.1015 * w, wx, z), (wy + deep, 0.1005 * w, 0.1065 * w, wx, z), (wy + deep + 0.006, 0.090 * w, 0.096 * w, wx, z)], n=17, sq=0.94)
                if s["storm"]:
                    # the strap of a trench coat's cuff
                    fore.loft(lower(s["cuff"]), [(wy + 0.085, 0.099 * w, 0.105 * w, wx, z), (wy + 0.089, 0.1065 * w, 0.1125 * w, wx, z), (wy + 0.115, 0.107 * w, 0.113 * w, wx, z), (wy + 0.119, 0.100 * w, 0.106 * w, wx, z)], n=17, sq=0.94)
                    fore.box("wood2", (wx + side * 0.108 * w, wy + 0.102, z + 0.012), (0.014, 0.040, 0.036), bevel=0.005)
            if not s["hand"]:
                fore.loft(s["shirt"] if s["open_front"] else B.top, [(wy - 0.014, 0.060 * w, 0.064 * w, wx, z), (wy - 0.011, 0.068 * w, 0.073 * w, wx, z), (wy + 0.03, 0.070 * w, 0.075 * w, wx, z)], n=17, lo=0)
            if s["buttons"] and s["open_front"] and not s["coat"]:
                C = lambda u, y, off=0.0: ((wx + side * (0.090 * w + off), y, z - 0.035 + u), (side, 0, -0.3))
                for i in range(3):
                    button(fore, C, s["buttons"], 0, wy + 0.045 + i * 0.030, 0.004, 0.009)
        elif s["check"] or not s["robe"]:
            fore.loft(trim, [(wy + 0.006, 0.072 * w, 0.078 * w, wx, z), (wy + 0.010, 0.084 * w, 0.091 * w, wx, z), (wy + 0.070, 0.087 * w, 0.094 * w, wx, z), (wy + 0.074, 0.080 * w, 0.086 * w, wx, z)], n=17, sq=0.94)
        if s["patches"]:
            E = Shell([(ey - 0.20, 0.103 * w, 0.109 * w, ex, z), (ey - 0.0, 0.103 * w, 0.109 * w, ex, z), (ey + 0.10, 0.100 * w, 0.106 * w, ex, z)], sq=0.94, bump=bend)
            fore.ruled(s["patches"], lambda u, y, off=0.0: E(math.pi - side * 0.25 + u / 0.12, y, off), [(-0.008, ey - 0.155), (-0.052, ey - 0.10), (-0.048, ey - 0.03), (-0.008, ey + 0.010)],
                       [(0.008, ey - 0.155), (0.052, ey - 0.10), (0.048, ey - 0.03), (0.008, ey + 0.010)], 0.006, rows=8, cols=4, thick=0.006)
        if s["check"]:
            for part, lo, hi, S in ((fore, wy + 0.09, ey - 0.04, Shell([(wy + 0.016, 0.084 * w, 0.090 * w, wx, z), (wy + 0.10, 0.088 * w, 0.095 * w, wx, z), (ey - 0.16, 0.101 * w, 0.107 * w, ex, z), (ey, 0.101 * w, 0.107 * w, ex, z)], sq=0.94, bump=bend)), (upper, ey + 0.05, sy - 0.03, A)):
                check_sleeve(part, s["check"], S, lo, hi)
    if bare and s["check"]:
        check_sleeve(upper, s["check"], A, ey + 0.10, sy - 0.03)
    hand(fore, hand_ink, wx, wy, z, side, min(w, 1.10) * (1.0 if B.man else 0.94), gloved=bool(s["hand"]))
    if side > 0 and s["bag"]:
        bag(fore, s["bag"], wx + 0.01, wy - 0.165, z + 0.01)
    if side > 0 and s["tray"]:
        tray(fore, wx + 0.02, wy - 0.170, z + 0.02)


def check_sleeve(b, ink, S, lo, hi):
    for i in range(6):
        a = TAU * (i + 0.5) / 6
        b.ruled(ink, lambda u, y, off=0.0, a=a: S(a + u, y, off), [(-0.09, lo), (-0.09, hi)], [(0.09, lo), (0.09, hi)], 0.003, rows=7, cols=1)
    for v in (0.2, 0.55, 0.9):
        y = mix(lo, hi, v)
        rows = [[S(TAU * i / 22, y + d, 0.0042) for i in range(22)] for d in (0.0, 0.026)]
        b.grid(ink, [[p for p, _ in r] for r in rows], closed=True, normals=[[n for _, n in r] for r in rows])


def hand(b, ink, x, y, z, side, k, gloved=False):
    """Palm to the thigh, thumb forward, the fingers a little curled."""
    q = -side  # toward the body
    P = lambda u, v, w: (x + q * u * k, y - v * k, z + 0.006 + w * k)  # u into the palm, v down, w forward
    # wrist, palm and the heel of the thumb
    rings = [(0.000, 0.034, 0.041, 0.0, 0.000), (0.020, 0.035, 0.044, 0.0, 0.001), (0.050, 0.034, 0.053, 0.003, 0.004), (0.085, 0.030, 0.056, 0.006, 0.005), (0.112, 0.025, 0.053, 0.009, 0.004)]
    rows = []
    for v, ru, rw, cu, cw in spline([(v, a, c, d, e) for v, a, c, d, e in rings], 5):
        row = []
        for i in range(11):
            a = TAU * i / 11
            pu, pw = ring_point(a, ru, rw, 0.85)
            row.append(P(cu + pu, v, cw + pw))
        rows.append(row)
    rows.append([P(0.010 + 0.55 * (p[0] - 0.0), 0.120, 0.004 + p[1]) for p in [(ring_point(TAU * i / 11, 0.020, 0.036, 0.9)) for i in range(11)]])
    b.grid(ink, rows, closed=True, flip=q > 0)
    # fingers: index in front
    for w0, w1, long, r in ((0.0385, 0.046, 0.082, 0.0150), (0.0130, 0.015, 0.090, 0.0155), (-0.0130, -0.014, 0.084, 0.0148), (-0.0365, -0.040, 0.068, 0.0132)):
        pts = [P(0.009, 0.098, w0), P(0.011, 0.118, mix(w0, w1, 0.3)), P(0.020, 0.118 + long * 0.45, mix(w0, w1, 0.7)), P(0.042, 0.118 + long * 0.92, w1)]
        b.tube(ink, pts, [r * k, r * k * 1.02, r * k * 0.96, r * k * 0.78], n=6, count=5)
    b.tube(ink, [P(0.006, 0.030, 0.030), P(0.016, 0.060, 0.056), P(0.028, 0.092, 0.070), P(0.036, 0.120, 0.072)], [0.019 * k, 0.0195 * k, 0.0165 * k, 0.0125 * k], n=7, count=5)
    if gloved:
        b.loft(ink, [(y + 0.045, 0.060 * k, 0.066 * k, x, z), (y - 0.006, 0.056 * k, 0.062 * k, x, z), (y - 0.022, 0.044 * k, 0.052 * k, x, z)], n=18, rows=5)
        for w0 in (-0.022, 0.0, 0.022):
            b.stroke("line:" + ("grey4" if ink == "grey6" else "ink4" if ink.startswith("ink") else lower(ink)), lambda u, v, off=0.0: (P(-0.030 - off / k, v, u), (-q, 0, 0)), [(w0, 0.045), (w0 * 1.1, 0.095)], [0.0, 0.005, 0.0], 0.004, rows=5)
    return rows


def bag(b, ink, x, y, z):
    """A doctor's bag hanging from the hand."""
    b.tube("ink2", [(x, y - 0.045, z - 0.085), (x, y + 0.015, z - 0.060), (x, y + 0.022, z + 0.0), (x, y + 0.015, z + 0.060), (x, y - 0.045, z + 0.085)], 0.013, n=8, count=11)
    b.loft(ink, [(y - 0.300, 0.088, 0.205, x, z), (y - 0.285, 0.098, 0.215, x, z), (y - 0.16, 0.094, 0.205, x, z), (y - 0.085, 0.060, 0.186, x, z), (y - 0.050, 0.022, 0.172, x, z)], n=28, sq=0.62, rows=11, lo=0, hi=0)
    b.loft("brass1", [(y - 0.062, 0.030, 0.180, x, z), (y - 0.056, 0.032, 0.182, x, z), (y - 0.040, 0.026, 0.176, x, z)], n=28, sq=0.62, lo=0, hi=0)
    b.box("brass2", (x, y - 0.040, z), (0.060, 0.030, 0.046), bevel=0.008)
    for d in (-1, 1):
        b.stroke(line_ink(ink), lambda u, v, off=0.0, d=d: ((x + 0.1 * d + off * d, v, z + u), (d, 0, 0)), [(-0.16, y - 0.245), (0.16, y - 0.245)], [0.005, 0.005], 0.002, rows=4)


def tray(b, x, y, z):
    """The Istanbul tea carrier: a brass tray on three rods, glasses aboard."""
    low = y - 0.34
    b.tube("brass2", [(x + 0.026 * math.cos(TAU * i / 12), y + 0.014 + 0.026 * math.sin(TAU * i / 12), z) for i in range(12)], 0.006, n=6, loop=True)
    for i in range(3):
        a = TAU * i / 3 + 0.5
        b.tube("brass1", [(x, y - 0.012, z), (x + 0.07 * math.sin(a), y - 0.06, z + 0.07 * math.cos(a)), (x + 0.185 * math.sin(a), low + 0.03, z + 0.185 * math.cos(a))], 0.006, n=6, count=7)
    b.loft("brass2", [(low, 0.190, 0.190, x, z), (low + 0.006, 0.205, 0.205, x, z), (low + 0.030, 0.214, 0.214, x, z)], n=30, lo=0)
    b.loft("brass1", [(low + 0.008, 0.206, 0.206, x, z), (low + 0.030, 0.212, 0.212, x, z)], n=30, lo=0)
    for dx, dz in ((-0.090, 0.050), (0.080, 0.070), (0.010, -0.095)):
        b.loft("red4", [(low + 0.014, 0.026, 0.026, x + dx, z + dz), (low + 0.040, 0.022, 0.022, x + dx, z + dz), (low + 0.078, 0.032, 0.032, x + dx, z + dz)], n=14, rows=6, hi=0)
        b.loft("grey6", [(low + 0.078, 0.032, 0.032, x + dx, z + dz), (low + 0.098, 0.036, 0.036, x + dx, z + dz)], n=14, hi=0)
        b.loft("grey5", [(low + 0.008, 0.052, 0.052, x + dx, z + dz), (low + 0.016, 0.056, 0.056, x + dx, z + dz)], n=16, hi=0)


def dress(B):
    trunk(B)
    below(B)
    pelvis(B)
    for side, tag in ((-1, "L"), (1, "R")):
        arms(B, side, tag)
        legs(B, side, tag)
