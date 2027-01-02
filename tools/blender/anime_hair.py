"""
Hair, beards, hats and glasses of the anime cast.

Hair is a close cap over the skull with big tapering locks laid on it. Directions on the
head are (a, e): degrees round from the nose (+ is the person's +x side) and degrees up
from the brow; `off` is how far out of the skull a lock runs there, in face units.
"""

import math

from anime_heads import RAD
from anime_mesh import add3, bell, clamp, even, mix, mix3, norm, parts_of, pchip, scale3, smooth
from characters import lower
from lib import TAU, cross

# the lit strands: a step up the ramp for dark hair, a step down for light
LIT = {"ink0": "ink2", "ink1": "ink3", "ink2": "ink3", "wood1": "wood2", "wood2": "wood3", "wood3": "wood4", "wood4": "wood5",
       "wood6": "wood7", "brass3": "brass2", "grey6": "grey5", "grey5": "grey4", "grey4": "grey3", "grey3": "grey4", "grey2": "grey3"}


def turn(a, e, axis, deg):
    """(a, e) after a turn of `deg` about an axis through the skull: the way a comb goes."""
    ce = math.cos(e * RAD)
    d = (ce * math.sin(a * RAD), math.sin(e * RAD), ce * math.cos(a * RAD))
    k, t = norm(axis), deg * RAD
    c, s = math.cos(t), math.sin(t)
    dotp = sum(k[i] * d[i] for i in range(3))
    x = cross(k, d)
    d = tuple(d[i] * c + x[i] * s + k[i] * dotp * (1 - c) for i in range(3))
    return math.degrees(math.atan2(d[0], d[2])), math.degrees(math.asin(clamp(d[1], -1, 1)))


def line_of(points):
    f = pchip(points)
    return lambda a: f(abs(a))


HAIRLINE = {
    "short": line_of([(0, 33), (20, 36), (42, 37), (56, 31), (66, 14), (71, -12), (79, -20), (87, -6), (96, 4), (107, 0), (117, -20),
                      (130, -42), (150, -52), (180, -54)]),
    "receding": line_of([(0, 36), (14, 38), (30, 50), (44, 50), (56, 34), (66, 15), (71, -10), (79, -18), (87, -6), (96, 4), (107, 0),
                         (117, -20), (130, -42), (150, -52), (180, -54)]),
    "drawn": line_of([(0, 36), (22, 36), (44, 31), (60, 20), (74, 2), (88, 6), (100, 2), (112, -12), (126, -30), (150, -42), (180, -44)]),
    "crescent": line_of([(0, 60), (40, 62), (62, 40), (68, 16), (73, -8), (80, -14), (88, -4), (96, 4), (107, 0), (117, -20), (130, -42),
                         (150, -52), (180, -54)]),
}


class Hair:
    def __init__(self, h):
        self.h = h
        style, col = h.s["hair"]
        self.col = f"hair:{col}"
        self.lit = f"hair:{LIT.get(col, lower(col))}"
        self.dark = f"hair:{lower(col)}"
        temples = h.look.get("temples") or h.s["temples"]
        self.sides = f"hair:{temples}" if temples else self.col

    def cap(self, line, side=0.008, top=0.018, ink=None, nape=True, **kw):
        rows = kw.pop("rows", 9)
        inks = ink or (lambda k, i: self.col)
        self.h.cap(inks, line, lambda a, e, t: mix(0.0015, mix(side, top, smooth(0, 60, e)), smooth(0, 0.22, t)), rows=rows, **kw)

    def comb(self, starts, axis, sweep, offs, width, high, ink=None, tips=(0.4, 1.0, 0.9, 0.0), count=10, calm=0.5, body=(0.3, 1.0, 0.8, 0.1)):
        """Locks that leave from `starts` and are all combed round one axis by `sweep` degrees."""
        for i, (a, e) in enumerate(starts):
            go = sweep(i) if callable(sweep) else sweep
            path = [(*turn(a, e, axis, go * u), o) for u, o in zip(even(len(offs)), offs)]
            one = ink(i) if callable(ink) else ink or self.col
            w = width(i) if callable(width) else width
            self.h.wisp(one, path, w, high, tips=tips, count=count, calm=calm, body=body)

    def lock(self, path, width, high, ink=None, **kw):
        self.h.wisp(ink or self.col, path, width, high, **kw)

    def hang(self, pts, width, high, ink=None, tips=(0.4, 1.0, 0.9, 0.0), body=(0.3, 1.0, 0.8, 0.1), count=10, calm=0.45):
        """A lock that falls free of the head. pts: (degrees round, height in face units, distance from the middle)."""
        h = self.h
        place, ups = [], []
        for a, y, r in pts:
            place.append(h.world((r * math.sin(a * RAD), h.tall(y), -0.02 + r * math.cos(a * RAD))))
            ups.append((math.sin(a * RAD), 0.12, math.cos(a * RAD)))
        h.b.lock(ink or self.col, place, ups, [width * h.k * v for v in tips], [high * h.k * v for v in body], count=count, calm=calm)

    def mirrored(self, path):
        return [(-a, *rest) for a, *rest in path]


# ---------------------------------------------------------------------------
# What hats leave showing, and the short back and sides under most styles
# ---------------------------------------------------------------------------


def sides(H, full=1.0, top=18, nape=True, front=True):
    """Temples brushed back over the ears, and the nape brushed down."""
    o = 0.010 * full
    for s in (-1, 1):
        if front:
            H.lock([(s * 70, top - 2, 0.004), (s * 75, -2, o * 1.1), (s * 76.5, -24, 0.003)], 0.046, 0.010, H.sides, tips=(0.7, 1.0, 0.8, 0.15))
        for i, (e0, e1, far) in enumerate(((top, -6, 134), (top - 8, -20, 128), (top + 4, 6, 146))):
            H.lock([(s * 68, e0, 0.004), (s * 92, mix(e0, e1, 0.3) + 4, o * 1.5), (s * 114, mix(e0, e1, 0.62), o * 1.3), (s * far, e1, 0.005)],
                   0.066, 0.013 * full, H.sides if i < 2 else H.col)
    if nape:
        for i, a in enumerate((-152, -126, 180, 126, 152)):
            H.lock([(a * 0.98, 12, 0.006), (a, -14, o * 1.3), (a * 1.0, -36, o), (a * (1.02 if abs(a) < 179 else 1), -58, 0.006)], 0.100, 0.013 * full,
                   H.col if i % 2 else H.dark, tips=(0.5, 1.0, 0.8, 0.0))


def under_hat(H, full=1.0):
    H.cap(HAIRLINE["short"], side=0.012, top=0.007, rows=8)
    sides(H, full)


# ---------------------------------------------------------------------------
# Styles
# ---------------------------------------------------------------------------


def swept(H, line, rise=0.040, top=0.030, n=9, spread=58, loose=False, streak=None):
    """Everything combed straight back from the forehead: slick when low, a mane when high."""
    hl = HAIRLINE[line]
    # the mass rises from the forehead at once, so that the edge of it is one clean line
    H.h.cap(H.col, hl, lambda a, e, t: mix(0.001, mix(0.010, mix(top, rise, smooth(70, 0, abs(a))) * 0.80, smooth(0, 45, e)), smooth(0, 0.20, t) ** 0.8))
    sides(H, 1.0, top=22)
    # the sides of the crown first, the middle over them
    for i in sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2)):
        a = mix(-spread, spread, i / (n - 1))
        axis = (1, 0, -0.42 * math.sin(a * RAD))
        ink = H.lit if i % 3 == 1 else H.col
        out = (abs(a) / spread) ** 2  # flat at the temples
        H.comb([(a, hl(a) + 1)], axis, -128 - 12 * (i % 2), (-0.001, rise * (0.96 - 0.42 * out), rise * (1.06 - 0.45 * out), top * (1.1 - 0.35 * out), top * (1 - 0.25 * out), top * 0.9, top * 0.75, 0.016, 0.006),
               0.082 if abs(a) < 40 else 0.072, 0.015, ink=ink, count=14, tips=(0.0, 0.80, 1.0, 1.05, 1.0, 0.95, 0.8, 0.5, 0.0), body=(0.1, 0.8, 1.0, 1.0, 0.9, 0.8, 0.6, 0.4, 0.1))
        if out > 0.7:
            continue
        # a thread of the other tone beside it, where the comb went through
        H.comb([(a + spread / n, hl(a + spread / n) + 2)], axis, -88, (0.000, rise * 1.02, rise * 1.02, top * 1.10, top * 0.9), 0.022, 0.006, ink=H.col if ink == H.lit else H.lit, count=8, tips=(0.0, 1.0, 0.9, 0.7, 0.0), calm=0.7)
    if streak:
        H.comb([(51, hl(51) + 1)], (1, 0, -0.34), -112, (0.001, rise * 1.0, rise * 1.1, top * 1.25, top * 1.2, top, 0.006), 0.080, 0.018, ink=streak, count=12, tips=(0.25, 0.9, 1.0, 0.95, 0.8, 0.5, 0.0))
    if loose:
        # a strand or two that will not stay
        for path, w in (([(6, 37, 0.004), (12, 42, 0.040), (26, 30, 0.036), (30, 14, 0.022)], 0.028), ([(-4, 37, 0.004), (4, 44, 0.050), (20, 36, 0.050), (34, 20, 0.030)], 0.034)):
            H.lock(path, w, 0.010, tips=(0.5, 1.0, 0.8, 0.0))


def parted(H, side=-1, line="short", rise=0.040, top=0.028, fringe=0.0, tidy=1.0):
    """A side parting: most of it goes over to the far side, the rest down the near one."""
    s = side
    H.cap(HAIRLINE[line], side=0.010, top=top * 0.72)
    sides(H, 1.0, top=20)
    p = 26  # where the parting meets the forehead
    # the near side, combed down
    for i, e in enumerate((74, 62, 50, 40)):
        H.lock([(s * (p + 8 + i * -1), e, 0.006), (s * (58 + i * 3), e * 0.72, 0.024), (s * (88 - i * 7), e * 0.36 + 6, 0.016), (s * (112 - i * 14), 2 + i * 4, 0.006)],
               0.082, 0.015, H.lit if i == 1 else H.sides)
    # the crown behind
    for i, a in enumerate((-60, -20, 20, 60)):
        H.lock([(a, 84, 0.012), (180 - a * 0.5, 74, top), (180 - a * 0.8, 44, top * 0.9), (180 - a * 1.0, 10, 0.010), (180 - a, -16, 0.006)], 0.115, 0.016,
               H.lit if i == 2 else H.col, tips=(0.4, 1.0, 1.0, 0.7, 0.0), body=(0.3, 1, 0.9, 0.5, 0.1))
    # the far side, over the top and down; the last ones make the line over the forehead
    rows = ((80, 0.9), (70, 1.0), (60, 1.08), (50, 1.12), (41, 1.0))
    for i, (e, swell) in enumerate(rows):
        lo = mix(26, 10, i / 4)
        front = [(s * (p - 3), e, 0.008), (s * (p - 20), e + 7 - i, rise * 0.95 * swell), (-s * 28, mix(e, 46, 0.35) - i * 0.5, rise * swell),
                 (-s * (60 - i * 1), lo + 12 - fringe * i * 2, rise * 0.62), (-s * (84 - i * 5), lo - 10 * tidy - fringe * i * 3, 0.010)]
        H.lock(front, 0.088, 0.019, H.lit if i in (1, 3) else H.col, tips=(0.45, 1.0, 1.05, 0.8, 0.0), body=(0.3, 1, 1, 0.7, 0.1), count=12)
    if fringe:
        for a0, a1, e1 in ((4, -16, 20), (-8, -30, 14), (-18, -46, 12)):
            H.lock([(-s * -a0, 50, 0.012), (-s * (-a0 + 6), 44, rise), (-s * -a1 * 0.9, 32, rise * 0.8), (-s * -a1 * 1.15, e1, 0.018)], 0.050, 0.013,
                   H.lit if a0 == -8 else H.col)


def crescent(H, full=1.0, wisps=False):
    """Bald on top: a horseshoe of hair from temple to temple."""
    line = HAIRLINE["crescent"]
    h = H.h
    # a band that thins out upward, not a cap
    turns = [66 + (294 - 66) * i / 34 for i in range(35)]
    rows, ns = [], []
    for t in (-0.02, 0.0, 0.18, 0.45, 0.75, 1.0):
        row, nr = [], []
        for a in turns:
            x = a if a <= 180 else a - 360
            e0 = line(x)
            e1 = 27 + 7 * bell(abs(x) - 180, 60) + 3 * math.sin(a * 0.31)
            p, d = h.out(x, mix(e0, e1, max(0, t)), -0.006 if t < 0 or t == 1 else 0.014 * full * math.sin(math.pi * mix(0.15, 1, t)) * smooth(64, 84, abs(x)) + 0.001)
            row.append(p)
            nr.append(d)
        rows.append(row)
        ns.append(nr)
    h.b.grid(H.col, rows, normals=ns, follow=True)
    for s in (-1, 1):
        H.lock([(s * 69, 24, 0.002), (s * 75, 0, 0.011), (s * 77, -20, 0.003)], 0.042, 0.010, H.sides, tips=(0.5, 1.0, 0.7, 0.1))
        for i, (e0, e1, far) in enumerate(((27, 20, 150), (19, 6, 150), (10, -10, 142), (4, -28, 134))):
            H.lock([(s * 66, e0 - 2, 0.000), (s * 90, mix(e0, e1, 0.25) + 3, 0.013 * full), (s * 118, mix(e0, e1, 0.65), 0.018 * full), (s * far, e1, 0.008)],
                   0.062, 0.012 * full, H.lit if i == 1 else H.sides, tips=(0.12, 1.0, 0.95, 0.0), body=(0.1, 1.0, 0.9, 0.1))
    for i, a in enumerate((-158, -130, 180, 130, 158)):
        H.lock([(a * 0.97, 24, 0.004), (a, 4, 0.018 * full), (a, -26, 0.014 * full), (a, -58, 0.004)], 0.096, 0.014 * full, H.dark if i % 2 == 0 else H.col)
    if wisps:
        for i, a in enumerate((-46, -30, -12)):
            H.lock([(-62, 32 + i * 9, 0.002), (a, 58 + i * 7, 0.010), (-a * 1.2 + 10, 62 + i * 6, 0.010), (66 + i * 4, 40 + i * 6, 0.003)], 0.022, 0.005, H.col, calm=0.7)


def drawn_back(H, part=6, soft=0.030, low=-14, bun=0.100, strands=True):
    """Parted and drawn back over the ears into a knot."""
    h = H.h
    H.cap(HAIRLINE["drawn"], side=0.012, top=0.016)
    for s in (-1, 1):
        rows = (  # where it leaves the parting, how far it bellies over the temple, and how high it arrives
            (80, 52, 24, 0.9), (66, 44, 12, 1.0), (52, 34, 2, 1.1), (41, 22, -8, 1.15))
        for i, (e, mid, end, swell) in enumerate(rows):
            H.lock([(part + s * 2, e, 0.006), (part * 0.5 + s * (26 + i * 3), mix(e, mid, 0.4) + 3, soft * swell), (s * (66 + i * 2), mix(mid, end, 0.45), soft * swell),
                    (s * 108, mix(end, low, 0.35) + 6, soft * 0.8), (s * 142, mix(end, low, 0.7), soft * 0.6), (s * 176, low + 4 - i * 2, 0.014)],
                   0.088, 0.017, H.lit if i == 2 else H.col, tips=(0.35, 0.95, 1.05, 0.9, 0.7, 0.3), body=(0.3, 1, 1, 0.9, 0.7, 0.4), count=13)
        # up from the nape
        for a in (122, 150):
            H.lock([(s * a, -44, 0.003), (s * (a + 8), -30, 0.014), (s * 172, low, 0.018)], 0.070, 0.012, H.dark, tips=(0.5, 1, 0.5))
        if strands:
            H.hang([(part + s * 9, 0.418, 0.176), (s * 34, 0.395, 0.226), (s * 58, 0.290, 0.228), (s * 64, 0.180, 0.212), (s * 58, 0.085, 0.196)], 0.034, 0.011,
                   H.lit if s > 0 else H.col, tips=(0.4, 1.0, 0.95, 0.7, 0.0), body=(0.3, 1, 1, 0.8, 0.1), count=12)
    if bun:
        c, d = h.out(180, low, bun * 0.55)
        r = bun * h.k
        h.b.ball(H.col, c, (r, r * 0.92, r * 0.80), n=18, m=10)
        for i in range(5):
            # coiled round itself
            t0 = TAU * i / 5
            pts, ups = [], []
            for k in range(6):
                t = t0 + k * 0.50
                q = mix(1.03, 0.55, k / 5)
                v = (q * math.cos(t), q * math.sin(t) * 0.92, -math.sqrt(max(0.05, 1.06 - q * q)) * 0.82)
                pts.append(add3(c, scale3(v, r)))
                ups.append(norm(v))
            h.b.lock(H.lit if i % 2 == 0 else H.col, pts, ups, [r * 0.3, r * 0.62, r * 0.5, r * 0.1], [r * 0.10, r * 0.16, r * 0.12, r * 0.04], count=9, calm=0.35)


def bob(H, side=-1, length=0.050, out=0.050, fringe=True):
    """Cut level with the jaw, turned in at the ends, with a fringe to one side."""
    s = side
    H.cap(HAIRLINE["drawn"], side=0.016, top=0.024)
    # the back and sides, two layers, hanging clear of the head
    for layer, (y_end, r, w) in enumerate(((length - 0.012, 0.222, 0.096), (length, 0.236, 0.088))):
        n = 11
        for i in range(n):
            a = mix(64, 296, (i + 0.5 * layer) / (n - 1 + 0.5))
            x = a if a <= 180 else a - 360
            near = bell(abs(x) - 62, 26)
            H.hang([(x * 0.94, 0.455, 0.135), (x * 0.98, 0.395, 0.205), (x, 0.270, r), (x, 0.150, r + 0.006), (x * (1 - 0.06 * near), y_end, r - 0.040)],
                   w, 0.020, H.lit if (i + layer) % 4 == 1 else (H.dark if layer == 0 else H.col), tips=(0.35, 0.95, 1.05, 1.0, 0.25), body=(0.3, 1, 1, 0.9, 0.3), count=12)
    # over the crown from the parting
    for i, e in enumerate((80, 68, 56, 45)):
        for t, far in ((s, 74), (-s, 82)):
            H.lock([(s * 24 + t * 2, e, 0.010), (s * 12 + t * 30, mix(e, 48, 0.4) + 4, 0.044), (t * (58 + 3 * i), 26 - 2 * i, 0.050), (t * far, 2 - 5 * i, 0.044), (t * (far + 2), -26 - 4 * i, 0.034)],
                   0.086, 0.018, H.lit if i == 1 else H.col, tips=(0.4, 1, 1.05, 0.9, 0.0), body=(0.3, 1, 1, 0.8, 0.1), count=12)
    for i, a in enumerate((-50, 0, 50)):
        H.lock([(a, 84, 0.014), (180 - a * 0.6, 72, 0.034), (180 - a * 0.9, 40, 0.040), (180 - a, 10, 0.038)], 0.130, 0.018, H.lit if i == 1 else H.col)
    if fringe:
        for i, (a1, e1) in enumerate(((6, 9), (-14, 7), (-34, 5), (-52, 0))):
            H.lock([(s * 23, 54 - i, 0.014), (s * (14 + a1 * 0.4), 46, 0.046), (s * (a1 + 6), 26, 0.042), (s * a1 * 1.1, e1, 0.020)], 0.060, 0.014, H.lit if i == 2 else H.col)


def curly(H, full=0.040, size_=0.062, n=46, line="drawn", seed=1):
    """A head of curls: a lumpy cap under short hooks of hair."""
    lump = lambda a, e: 0.5 + 0.5 * math.sin(a * RAD * 7 + math.sin(e * 0.13) * 2) * math.cos(e * RAD * 6)
    H.h.cap(H.col, HAIRLINE[line], lambda a, e, t: mix(0.002, full * (0.72 + 0.28 * lump(a, e)), smooth(0, 0.16, t)), n=44, rows=11, calm=0.35)
    # curls that fall over the edge of it, so that the forehead is not cut off with a rule
    for i, a in enumerate((-66, -48, -31, -15, 2, 19, 36, 54, 70)):
        e, w = HAIRLINE[line](a), 1 if i % 2 else -1
        H.lock([(a - 7 * w, e + 17, full * 0.9), (a + 5 * w, e + 11, full * 1.25), (a + 9 * w, e + 1, full * 1.0), (a + 2 * w, e - 5, full * 0.62), (a - 4 * w, e + 1, full * 0.55)], size_ * 0.80, 0.017,
               H.lit if i % 3 == 1 else H.col, tips=(0.3, 1.0, 1.0, 0.7, 0.05), body=(0.2, 1, 1, 0.8, 0.2), count=10, calm=0.35)
    golden = 137.508
    for i in range(n):
        e = 82 - 128 * (i + 0.5) / n
        a = ((i * golden + 180) % 360) - 180
        if e < HAIRLINE[line](a) + 5:
            continue
        w = 1 if i % 2 else -1
        r = 12 + 4 * ((i * 7) % 5) / 5
        stretch = 1 / max(0.35, math.cos(e * RAD))
        path = []
        for k in range(5):
            t = w * (k * 1.05) + i
            q = mix(1.0, 0.45, k / 4)
            path.append((a + r * q * math.cos(t) * stretch, clamp(e + r * q * math.sin(t), -58, 88), full * (0.85 + 0.35 * math.sin(k / 4 * math.pi))))
        H.lock(path, size_ * 0.72, 0.019, H.lit if i % 4 == 0 else H.col, tips=(0.3, 1.0, 1.0, 0.7, 0.05), body=(0.2, 1, 1, 0.8, 0.2), count=10, calm=0.35)


def tuft(H):
    """What a headscarf lets out over the forehead."""
    H.cap(HAIRLINE["drawn"], side=0.006, top=0.008)
    for s in (-1, 1):
        for i, (e, w) in enumerate(((44, 0.060), (38, 0.054))):
            H.lock([(s * 3, e + 6, 0.006), (s * 22, e + 2, 0.022), (s * (48 + i * 6), e - 12, 0.020), (s * (68 + i * 2), e - 36, 0.006)], w, 0.013, H.lit if i else H.col)


STYLES = {
    "slick": lambda H: swept(H, "short", rise=0.026, top=0.022),
    "receding": lambda H: swept(H, "receding", rise=0.044, top=0.032),
    "parted": lambda H: parted(H),
    "short": lambda H: parted(H, rise=0.032, top=0.022, tidy=0.6),
    "crop": lambda H: under_hat(H, 0.6),
    "bald": lambda H: crescent(H),
    "fringe": lambda H: crescent(H, 1.25),
    "bun": lambda H: drawn_back(H),
    "bob": lambda H: bob(H),
    "curly": lambda H: curly(H),
    "tuft": tuft,
    "under": under_hat,
}


def hair(h):
    H = Hair(h)
    do = h.look.get("hairdo")
    if callable(do):
        do(H)
        return
    hat_ = h.s["hat"]
    style = do or ("under" if hat_ and hat_[0] not in ("headscarf", "skullcap", "tarboosh") else h.s["hair"][0])
    STYLES[style](H)


# ---------------------------------------------------------------------------
# Beards and moustaches: locks that leave the skin of the face itself
# ---------------------------------------------------------------------------


def whisker(h, ink, pts, width, high, tips=(0.4, 1.0, 0.8, 0.0), body=(0.3, 1.0, 0.8, 0.1), count=8, calm=0.5):
    """pts: (x, y, off) on the face."""
    place, ups = zip(*(h(x, y, off) for x, y, off in pts))
    h.b.lock(ink, place, ups, [width * h.k * v for v in tips], [high * h.k * v for v in body], count=count, calm=calm)


def moustache(h):
    if not h.s["moustache"]:
        return
    style, col = h.s["moustache"]
    ink, lit = f"hair:{col}", f"hair:{LIT.get(col, lower(col))}"
    t = h.tip - 0.027
    if style == "thin":
        for s in (-1, 1):
            whisker(h, ink, [(s * 0.003, t - 0.006, 0.0015), (s * 0.018, t - 0.008, 0.003), (s * 0.034, t - 0.015, 0.003), (s * 0.046, t - 0.024, 0.0015)], 0.011, 0.005, tips=(0.7, 1.0, 0.8, 0.0))
        return
    big = style == "walrus"
    for s in (-1, 1):
        if big:
            strands = (  # the undergrowth over the lip first, then the long sweep down past the corners
                (ink, 0.036, 0.012, ((0.002, -0.018, 0.004), (0.014, -0.024, 0.012), (0.026, -0.038, 0.012), (0.034, -0.058, 0.004))),
                (ink, 0.038, 0.015, ((0.001, -0.006, 0.003), (0.020, -0.008, 0.014), (0.042, -0.023, 0.016), (0.058, -0.048, 0.012), (0.064, -0.074, 0.004))),
                (lit, 0.013, 0.008, ((0.006, -0.009, 0.014), (0.024, -0.017, 0.022), (0.042, -0.035, 0.021), (0.051, -0.058, 0.010))),
            )
        else:
            strands = (
                (ink, 0.025, 0.010, ((0.001, -0.012, 0.003), (0.018, -0.011, 0.010), (0.038, -0.018, 0.010), (0.056, -0.032, 0.002))),
                (ink, 0.017, 0.008, ((0.001, -0.022, 0.004), (0.016, -0.023, 0.009), (0.033, -0.030, 0.008), (0.046, -0.040, 0.002))),
                (lit, 0.008, 0.005, ((0.006, -0.011, 0.011), (0.022, -0.014, 0.016), (0.042, -0.024, 0.011))),
            )
        for one, w, high, path in strands:
            k = len(path)
            whisker(h, one, [(s * x, t + y, o) for x, y, o in path], w, high, tips=(0.85, 1.05, 0.9, 0.0) if k == 4 else (0.75, 1.0, 1.05, 0.8, 0.0) if k == 5 else (0.0, 1.0, 0.0),
                    body=(0.5, 1.0, 0.9, 0.1) if k == 4 else (0.4, 1.0, 1.0, 0.7, 0.1) if k == 5 else (0.2, 1.0, 0.2), count=9, calm=0.35)


def beard(h):
    if not h.s["beard"]:
        return
    style, col = h.s["beard"]
    if style == "stubble":
        return
    ink, lit = f"hair:{col}", f"hair:{LIT.get(col, lower(col))}"
    full = style == "full"
    # the mass: a mask over jaw and chin that hangs below it
    turns = [mix(-84, 84, i / 24) for i in range(25)]
    top = pchip([(0, 0.060), (10, 0.062), (20, 0.070), (32, 0.086), (48, 0.112), (64, 0.158), (76, 0.198), (84, 0.226)])
    drop = 0.120 if full else 0.026
    rows, ns = [], []
    for v in (-0.01, 0.0, 0.14, 0.34, 0.56, 0.78, 0.94, 1.0):
        row, nr = [], []
        for a in turns:
            m = abs(a)
            y1 = top(m)
            low = mix(-drop, 0.084, smooth(16, 84, m) ** (1.15 if full else 0.8))
            y = mix(y1, low, max(0, v))
            # follow the skin to the jaw, then fall free
            on = h.local(a * RAD, max(y, 0.030))
            n = h.egg(on)
            puff = (0.030 if full else 0.014) * math.sin(math.pi * clamp(mix(0.06, 0.82, v))) ** 0.8 * mix(1, 0.45, smooth(40, 84, m)) - (0.006 if v < 0 else 0)
            squeeze = 1 - 0.30 * smooth(0.030, -0.12, y)
            p = (on[0] * squeeze + n[0] * puff, h.tall(0) + y if y < 0 else h.tall(y), mix(on[2], 0.10, 0.25 * smooth(0.03, -0.1, y)) + n[2] * puff)
            if v == 1.0:
                p = (p[0] * 0.8, p[1] + 0.004, p[2] - 0.045 * mix(1, 0.3, m / 84))
            row.append(h.world(p))
            nr.append(norm(add3(n, (0, -0.35 * smooth(0.5, 1.0, v), 0))))
        rows.append(row)
        ns.append(nr)
    h.b.grid(ink, rows, normals=ns, follow=True)
    # locks over it
    for layer in range(2 if full else 1):
        m = 11 if full else 13
        for i in range(m):
            a = mix(-78, 78, (i + 0.5 * (layer % 2)) / (m - 1 + 0.5 * (layer % 2)))
            u = abs(a)
            on = h.local(a * RAD, top(u) - 0.004)
            low = mix(-drop * (1.14 - 0.3 * layer), 0.062, smooth(12, 82, u) ** (1.15 if full else 0.8))
            jaw = h.local(a * RAD * 0.94, 0.032)
            n0, n1 = h.egg(on), h.egg(jaw)
            puff = 0.036 if full else 0.018
            pts = [h.world(add3(on, scale3(n0, 0.002))),
                   h.world(add3(mix3(on, jaw, 0.55), scale3(n1, puff * mix(1, 0.5, u / 80)))),
                   h.world((jaw[0] * 0.86 + n1[0] * puff * 0.8, h.tall(0) + mix(0.03, low, 0.55), jaw[2] * 0.97 + n1[2] * puff * 0.8)),
                   h.world((jaw[0] * (0.66 if full else 0.8), h.tall(0) + low, jaw[2] * 0.90 + (0.02 if full else 0.004)))]
            h.b.lock(lit if (i + layer) % 3 == 1 else ink, pts, [n0, n1, n1, n1], [0.030 * h.k, 0.052 * h.k, 0.044 * h.k, 0.0], [0.004 * h.k, 0.012 * h.k, 0.010 * h.k, 0.001], count=9, calm=0.5)


# ---------------------------------------------------------------------------
# Glasses
# ---------------------------------------------------------------------------


def glasses(h):
    ink = h.s["glasses"]
    if not ink:
        return
    g = dict(shape="round", rx=0.046, ry=0.039, wire=0.0032, drop=0.006, heavy=1.0)
    g.update(h.look.get("specs", {}))
    e = h.look["eye"]
    b = h.b
    cy = e["y"] - g["drop"]
    power = {"round": 1.0, "oval": 0.9, "square": 0.55, "cat": 0.72}[g["shape"]]
    for s in (-1, 1):
        cx = e["inner"] + e["width"] * 0.5 + 0.001
        # a flat lens, standing clear of brow and cheek, turned a little with the face
        zi = h.local(math.asin(min(1, (cx - g["rx"]) / h.section(cy)[0])), cy)[2] + 0.016
        zo = h.local(math.asin(min(1, (cx + g["rx"]) / h.section(cy)[0])), cy)[2] + 0.022
        pts = []
        for i in range(28):
            t = TAU * i / 28
            c, q = math.cos(t), math.sin(t)
            x = cx + g["rx"] * math.copysign(abs(c) ** power, c)
            y = cy + g["ry"] * math.copysign(abs(q) ** power, q)
            if g["shape"] == "cat" and q > 0:
                y += 0.012 * smooth(0.2, 1.0, c)
            pts.append(h.world((s * x, h.tall(y), mix(zi, zo, (x - cx + g["rx"]) / (2 * g["rx"])))))
        b.tube(ink, pts, g["wire"] * h.k, n=6, loop=True)
        hinge = h.world((s * (cx + g["rx"] * 0.99), h.tall(cy + g["ry"] * 0.42), zo))
        over = h.world((s * 0.196, h.tall(0.252), -0.022))
        down = h.world((s * 0.196, h.tall(0.205), -0.060))
        corner = h.world((s * (h.section(0.25)[0] + 0.006), h.tall(cy + g["ry"] * 0.42), zo - 0.045))
        b.tube(ink, [hinge, corner, over, down], g["wire"] * h.k * 1.05, n=6, count=9)
        # a streak of light across the glass
        lens = lambda x, y, off=0.0: (h.world((s * x, h.tall(y), mix(zi, zo, (x - cx + g["rx"]) / (2 * g["rx"])) - 0.0015 + off)), (0, 0, 1))
        for x0, w in ((0.42, 0.13), (0.68, 0.05)):
            x = cx - s * g["rx"] * (x0 - 0.1)
            b.ruled("eye:blue5", lens, [(x - s * 0.000, cy + g["ry"] * 0.72), (x - s * g["rx"] * 0.24, cy + g["ry"] * 0.34)],
                    [(x + s * g["rx"] * w, cy + g["ry"] * 0.72), (x - s * g["rx"] * (0.24 - w), cy + g["ry"] * 0.34)], 0.0, rows=2, cols=1, raw=True)
    inner = e["inner"] + e["width"] * 0.5 + 0.001 - g["rx"]
    z = h.local(math.asin(inner / h.section(cy)[0]), cy)[2] + 0.016
    y = cy + g["ry"] * 0.34
    nose_z = h.local(0, y)[2] + 0.007
    b.tube(ink, [h.world((-inner - 0.001, h.tall(y), z)), h.world((0, h.tall(y + 0.007), max(z, nose_z))), h.world((inner + 0.001, h.tall(y), z))],
           g["wire"] * h.k, n=6, count=7)


# ---------------------------------------------------------------------------
# Hats. Built round the head that wears them
# ---------------------------------------------------------------------------


def hat(h):
    if not h.s["hat"]:
        return
    style, col, band = h.s["hat"]
    HATS[style](h, col, band)


def brow_ring(h, y, room):
    """Half-breadth, half-depth and middle of the head at a height, with room for hair."""
    w, _, zf, zb = h.section(y)
    return (w + room) * h.k, ((zf - zb) / 2 + room) * h.k, (zf + zb) / 2 * h.k


def seat(h, y, room=0.014, rx=0.0, rz=0.0):
    """Puts the sculpt's zero on the head at height y, tipped; returns the radii there."""
    a, c, z = brow_ring(h, y, room)
    h.b.push(0, h.base[1] + h.tall(y) * h.k, h.base[2] + z, rx=rx, rz=rz)
    return a, c


def around(n, f):
    return [f(TAU * i / n) for i in range(n)]


def fedora(h, col, band):
    b, k = h.b, h.k
    a, c = seat(h, 0.366, 0.016, rx=0.085, rz=-0.045)
    n = parts_of(44)
    wide = 0.118 * k

    def brim(q, under=0.0):
        """q: 0 at the crown, 1 at the edge. Snapped down in front, up behind, curled at the sides."""
        def at(t):
            s, o = math.sin(t), math.cos(t)
            lift = 0.036 * s * s * q**1.6 - 0.034 * max(0, o) ** 1.5 * q**1.4 + 0.026 * max(0, -o) ** 1.5 * q**1.5
            reach = wide * q * (1 + 0.10 * max(0, o) - 0.05 * s * s)
            return ((a + reach) * s, lift * k - under, (c + reach) * o)
        return around(n, at)

    th = 0.011 * k
    rows = [brim(0.0, th), brim(0.5, th), brim(0.9, th), brim(1.0, th * 0.75), brim(1.015, th * 0.3), brim(0.99, -0.001), brim(0.9), brim(0.6), brim(0.3), brim(0.0)]
    b.grid(col, rows, closed=True)
    # the crown: walls drawn in toward the top, pinched in front, with a crease along it
    tall = 0.196 * k

    def crown(v, rho=1.0):
        """v: up the wall 0..1. rho: in from the edge over the top."""
        def at(t):
            s, o = math.sin(t), math.cos(t)
            r = mix(1.0, 0.86, v**1.3)
            # two fingers' worth taken out of it on either side of the front
            pinch = 0.24 * smooth(0.25, 1.0, v) * bell(abs(math.remainder(t, TAU)) - 0.72, 0.40)
            x, z = a * r * (1 - pinch) * s * rho, c * r * (1 - pinch * 0.25) * o * rho
            return (x, tall * (1 - 0.09 * (0.5 - 0.5 * o) * v) * v if v < 1 else roof(x, z), z)
        return around(n, at)

    def roof(x, z):
        """The top: a ridge all round and a crease from front to back, deepest before the middle."""
        edge = 1 - min(1.0, math.hypot(x / (a * 0.86), z / (c * 0.86)))
        up = tall * (1 - 0.09 * (0.5 - 0.5 * z / (c * 0.86))) + 0.018 * k * math.sin(min(1, edge / 0.22) * math.pi / 2)
        along = smooth(-0.78 * c, -0.30 * c, z) * smooth(0.80 * c, 0.52 * c, z)
        return up - 0.064 * k * bell(x / k, mix(0.040, 0.030, smooth(-0.3 * c, 0.5 * c, z))) * along

    rows = [crown(v) for v in (0, 0.3, 0.6, 0.85, 0.96, 1.0)] + [crown(1.0, r) for r in (0.95, 0.86, 0.74, 0.60, 0.46, 0.32, 0.18, 0.06, 0.0)]
    b.grid(col, rows, closed=True)
    # the crease is drawn as well as cut, for it is most of what one sees from above
    top = lambda x, z, off=0.0: ((x, roof(x, z) + off, z), (0, 1, 0))
    b.ruled(lower(col), top, [(-0.004 * k, -0.66 * c), (-0.034 * k, -0.30 * c), (-0.030 * k, 0.15 * c), (-0.014 * k, 0.50 * c), (0, 0.70 * c)],
            [(0.004 * k, -0.66 * c), (0.034 * k, -0.30 * c), (0.030 * k, 0.15 * c), (0.014 * k, 0.50 * c), (0, 0.70 * c)], 0.0035, rows=14, cols=4)
    ring = lambda y, g: around(n, lambda t: ((a * mix(1.0, 0.975, y) + g) * math.sin(t), y * 0.064 * k + 0.002, (c * mix(1.0, 0.98, y) + g) * math.cos(t)))
    b.grid(band, [ring(0, 0.001), ring(0.0, 0.006 * k), ring(0.5, 0.0075 * k), ring(1.0, 0.006 * k), ring(1.0, 0.0)], closed=True)
    # the flat bow on his left
    side = lambda x, y, off=0.0: (((a + 0.0075 * k + off) * math.sin(1.57 + x), y, (c + 0.0075 * k + off) * math.cos(1.57 + x)), (1, 0.05, 0))
    b.ruled(lower(band), side, [(-0.20, 0.008), (0, 0.016), (0.20, 0.008)], [(-0.20, 0.060), (0, 0.052), (0.20, 0.060)], 0.004, rows=7, cols=2, thick=0.004)
    b.ruled(band, side, [(-0.035, 0.010), (0.035, 0.010)], [(-0.035, 0.058), (0.035, 0.058)], 0.007, rows=3, cols=2, thick=0.005, raw=False)
    b.pop()


def peaked(h, col, band):
    b, k, s = h.b, h.k, h.s
    a, c = seat(h, 0.372, 0.014, rx=0.02)
    n = parts_of(40)
    ring = lambda y, x, z, dz=0.0: around(n, lambda t: (x * math.sin(t), y * k, z * math.cos(t) + dz * k))
    b.grid(band, [ring(-0.004, a - 0.004, c - 0.004), ring(0.0, a, c), ring(0.055, a * 1.005, c * 1.005), ring(0.058, a - 0.004, c - 0.004)], closed=True)
    top = lambda y, g, back=0.0: around(n, lambda t: ((a + g * k) * math.sin(t), (y + back * max(0, math.cos(t)) ** 2) * k, (c + g * k) * math.cos(t)))
    b.grid(col, [top(0.052, -0.002), top(0.066, 0.010), top(0.088, 0.036), top(0.108, 0.058, 0.012), top(0.120, 0.064, 0.020), top(0.130, 0.060, 0.026),
                 top(0.138, 0.040, 0.030), top(0.145, -0.020, 0.026), top(0.148, -0.090, 0.016), top(0.149, -0.20 if a > 0.2 * k else -0.18, 0.0)], closed=True)
    b.grid(lower(col) if col != "blue0" else "ink2", [top(0.113, 0.064, 0.0145), top(0.1145, 0.0675, 0.0165), top(0.1185, 0.0675, 0.019), top(0.120, 0.064, 0.020)], closed=True)
    # the peak, dipping over the eyes
    m = parts_of(16)
    span = 1.02

    def peak(q, th=0.0):
        row = []
        for i in range(m + 1):
            t = mix(-span, span, i / m)
            edge = math.cos(t / span * math.pi / 2) ** 0.55
            out = q * 0.112 * k * edge
            row.append(((a + out * 0.55) * math.sin(t), 0.008 * k - (0.10 * out + 2.6 * out * out / k) - th, (c + out) * math.cos(t) + 0.0))
        return row

    shiny = band
    b.grid(shiny, [peak(1.0), peak(0.75), peak(0.45), peak(0.2), peak(-0.05)], follow=False)
    b.grid("ink0", [peak(-0.05, 0.006), peak(0.4, 0.007), peak(0.8, 0.007), peak(1.0, 0.004), peak(1.0)], follow=False)
    # badge and cord
    front = lambda x, y, off=0.0: ((x, y, c * math.sqrt(max(0, 1 - (x / a) ** 2)) + off), (x * 2, 0.05, 1))
    gold = s["badge"] or "brass2"
    b.tube(gold if gold != "grey6" else "grey4", [front(x * a * 0.80, (0.012 + 0.004 * abs(x)) * k, 0.005)[0] for x in (-1, -0.7, -0.35, 0, 0.35, 0.7, 1)], 0.0048 * k, n=6, count=15)
    badge = lambda x, y, off=0.0: ((x * k, y * k, c + 0.012 * k + 0.034 * k * smooth(0.05, 0.10, y) + off), (x * 12, 0.1, 1))
    for g, ink, off in ((1.0, gold, 0.006), (0.62, lower(gold), 0.010)):
        cy = 0.080
        pts_l = [(-0.001, 0.046), (-0.022, 0.060), (-0.026, 0.082), (-0.016, 0.104), (-0.001, 0.110)]
        sc = lambda p: (p[0] * g, cy + (p[1] - cy) * g)
        b.ruled(ink, badge, [sc(p) for p in pts_l], [sc((-x, y)) for x, y in pts_l], off, rows=9, cols=2, thick=0.008)
    b.pop()


def flatcap(h, col, band):
    b, k = h.b, h.k
    a, c = seat(h, 0.376, 0.016, rx=0.06)
    n = parts_of(40)

    def ring(y, g, dz=0.0, droop=0.0):
        return around(n, lambda t: ((a + g * k) * math.sin(t), (y - droop * max(0, math.cos(t)) ** 2) * k, (c + g * k) * math.cos(t) + dz * k))

    b.grid(col, [ring(-0.006, -0.004), ring(-0.004, 0.004), ring(0.018, 0.020, 0.004), ring(0.050, 0.036, 0.012, 0.006), ring(0.086, 0.036, 0.014, 0.016),
                 ring(0.118, 0.012, 0.008, 0.026), ring(0.142, -0.036, 0.0, 0.030), ring(0.155, -0.10, -0.006, 0.020), ring(0.159, -0.185, -0.01, 0.0)], closed=True)
    m, span = parts_of(16), 1.05

    def peak(q, th=0.0):
        row = []
        for i in range(m + 1):
            t = mix(-span, span, i / m)
            out = q * 0.098 * k * math.cos(t / span * math.pi / 2) ** 0.6
            row.append(((a + 0.012 * k + out * 0.45) * math.sin(t), 0.018 * k - 0.16 * out - 2.2 * out * out / k - th, (c + 0.014 * k + out) * math.cos(t)))
        return row

    b.grid(col, [peak(1.0), peak(0.7), peak(0.4), peak(0.1), peak(-0.1)])
    b.grid(band, [peak(-0.1, 0.012), peak(0.4, 0.013), peak(0.8, 0.012), peak(1.0, 0.007), peak(1.0)])
    b.ball(col, (0, 0.160 * k, -0.01 * k), (0.016 * k, 0.008 * k, 0.016 * k), n=10, m=4)
    b.pop()


def headscarf(h, col, band):
    """A kerchief: over the crown and ears, close under the chin line, knotted at the throat."""
    b, k = h.b, h.k
    # the opening for the face: how far forward the cloth comes at each height
    n = 30
    levels = [(-62, 96), (-45, 84), (-25, 76), (-5, 72), (12, 66), (26, 54), (38, 34), (44, 0)]
    edge = pchip([(e, a) for e, a in levels])
    rows, ns = [], []
    for e in (-60, -48, -34, -20, -6, 8, 20, 30, 38, 44):
        row, nr = [], []
        a0 = edge(e) if e < 44 else 0.5
        for i in range(n + 1):
            a = mix(a0, 360 - a0, i / n)
            x = a if a <= 180 else a - 360
            fold = 0.004 * math.sin(a * RAD * 9 + e * 0.05)
            p, d = h.out(x, e, 0.030 + 0.012 * bell(e, 30) + fold + 0.006 * bell(a - a0, 8) + 0.006 * bell(a - 360 + a0, 8))
            row.append(p)
            nr.append(d)
        rows.append(row)
        ns.append(nr)
    b.grid(col, rows)
    lining = [[add3(p, scale3(d, -0.010 * k)) for p, d in zip(r, nn)] for r, nn in zip(rows, ns)]
    b.grid(lower(col), lining, flip=True)
    for i in (0, n):
        lip = [[r[i] for r in rows], [add3(r[i], scale3(nn[i], -0.010 * k)) for r, nn in zip(rows, ns)]]
        b.grid(col, [[p for p in row] for row in lip], normals=[[nn[i] for nn in ns]] * 2, follow=True)
    turns = [360 * i / 36 for i in range(36)]
    crown = []
    for e in (43, 52, 63, 75, 89.9):
        crown.append([h.out(a if a <= 180 else a - 360, e, 0.034 + 0.003 * math.sin(a * RAD * 7))[0] for a in turns])
    b.grid(col, crown, closed=True)
    # the band over the forehead and the knot
    b.grid(band, [[h.out(a if a <= 180 else a - 360, e, o)[0] for a in turns] for e, o in ((39, 0.030), (40, 0.041), (45, 0.042), (47, 0.030))], closed=True)
    knot = h.world((0, h.tall(0) - 0.050, 0.118))
    for s in (-1, 1):
        for p, w in ((h.out(s * 88, -52, 0.030)[0], 0.060), (h.out(s * 80, -40, 0.030)[0], 0.050)):
            mid = mix3(p, knot, 0.55)
            b.lock(col, [p, add3(mid, (s * 0.012 * k, -0.006 * k, 0.006 * k)), knot], [(s, 0, 0.6), (s * 0.4, -0.2, 1), (0, 0, 1)], [w * k, w * k * 0.9, 0.034 * k], [0.012 * k, 0.016 * k, 0.012 * k], count=8, calm=0.3)
        b.lock(band, [knot, add3(knot, (s * 0.030 * k, -0.040 * k, 0.016 * k)), add3(knot, (s * 0.062 * k, -0.110 * k, 0.010 * k))], [(0, 0, 1)], [0.030 * k, 0.050 * k, 0.014 * k], [0.012 * k, 0.012 * k, 0.003 * k], count=7, calm=0.3)
    b.ball(band, knot, (0.032 * k, 0.026 * k, 0.024 * k), n=14, m=8)
    # the corner of the cloth behind
    p0 = h.out(180, 10, 0.040)[0]
    p1 = h.world((0, h.tall(0.06), -0.235))
    p2 = h.world((0, h.tall(0.0) - 0.06, -0.205))
    b.lock(col, [p0, p1, p2], [(0, 0, -1)], [0.20 * k, 0.17 * k, 0.0], [0.02 * k, 0.022 * k, 0.004 * k], count=9, calm=0.4)


def bobble(h, col, band):
    b, k = h.b, h.k
    a, c = seat(h, 0.345, 0.018, rx=0.03)
    n = 40
    rib = lambda t: 1 + 0.010 * math.cos(t * 20)
    cuff = lambda y, g: around(n, lambda t: ((a + g * k) * rib(t) * math.sin(t), y * k, (c + g * k) * rib(t) * math.cos(t)))
    b.grid(band, [cuff(-0.002, 0.0), cuff(0.0, 0.016), cuff(0.030, 0.021), cuff(0.060, 0.016), cuff(0.062, 0.0)], closed=True)
    b.loft(col, [(0.050 * k, a * 1.02, c * 1.02), (0.11 * k, a * 0.98, c * 0.98), (0.17 * k, a * 0.74, c * 0.74), (0.205 * k, a * 0.40, c * 0.40), (0.214 * k, 0.02 * k, 0.02 * k)], n=36, rows=12, hi=0.001)
    b.ball(band, (0, 0.262 * k, 0), 0.060 * k, n=16, m=10)
    for i in range(18):
        e, t = math.asin(1 - 2 * (i + 0.5) / 18), i * 2.4
        d = (math.cos(e) * math.sin(t), math.sin(e), math.cos(e) * math.cos(t))
        p = add3((0, 0.262 * k, 0), scale3(d, 0.052 * k))
        b.lock(band, [p, add3(p, scale3(d, 0.012 * k)), add3(p, scale3((d[0] * 1.4, d[1] - 0.3, d[2] * 1.4), 0.022 * k))], [d, d, d], [0.030 * k, 0.034 * k, 0.0], [0.008 * k, 0.008 * k, 0.0], count=4, calm=0.6, sides=4)
    b.pop()


def skullcap(h, col, band):
    b, k = h.b, h.k
    a, c = seat(h, 0.392, 0.012, rx=-0.10)
    b.loft(band, [(-0.002 * k, a * 0.99, c * 0.99), (0.0, a * 1.03, c * 1.03), (0.030 * k, a * 1.02, c * 1.02), (0.034 * k, a * 0.97, c * 0.97)], n=40)
    b.loft(col, [(0.026 * k, a, c), (0.060 * k, a * 0.90, c * 0.90), (0.094 * k, a * 0.66, c * 0.66), (0.110 * k, a * 0.34, c * 0.34), (0.114 * k, 0.01, 0.01)], n=40, rows=11, hi=0.001)
    # a stitched lozenge pattern on the band
    wall = lambda x, y, off=0.0: (((a * 1.03 + off) * math.sin(x), y * k, (c * 1.03 + off) * math.cos(x)), (math.sin(x), 0, math.cos(x)))
    for i in range(20):
        t = TAU * i / 20
        b.ruled(f"line:{col if col != band else 'brass2'}", wall, [(t - 0.045, 0.015), (t, 0.024)], [(t, 0.006), (t + 0.045, 0.015)], 0.003, rows=2, cols=1, raw=True)
    b.pop()


def tarboosh(h, col, band):
    b, k = h.b, h.k
    a, c = seat(h, 0.376, 0.014, rx=-0.05)
    b.loft(col, [(0.0, a, c), (0.10 * k, a * 0.92, c * 0.92), (0.200 * k, a * 0.82, c * 0.82), (0.210 * k, a * 0.79, c * 0.79)], n=40, hi=0)
    b.ball(band, (0, 0.212 * k, 0), (0.014 * k, 0.010 * k, 0.014 * k), n=10, m=6)
    edge = a * 0.82
    cord = [(0, 0.218 * k, 0), (edge * 0.5, 0.216 * k, -edge * 0.5), (edge * 0.80, 0.205 * k, -edge * 0.72), (edge * 0.88, 0.120 * k, -edge * 0.80)]
    b.tube(band, cord, 0.0050 * k, n=6, count=9)
    e = cord[-1]
    b.loft(band, [(e[1] - 0.085 * k, 0.017 * k, 0.017 * k, e[0], e[2]), (e[1] - 0.02 * k, 0.012 * k, 0.012 * k, e[0], e[2]), (e[1], 0.007 * k, 0.007 * k, e[0], e[2])], n=10, lo=0, hi=0.004)
    b.pop()


HATS = {"fedora": fedora, "peaked": peaked, "flatcap": flatcap, "headscarf": headscarf, "bobble": bobble, "skullcap": skullcap, "tarboosh": tarboosh}


def pipe(h):
    if not h.s["pipe"]:
        return
    b = h.b
    y = h.look["mouth"]["y"]
    base = h(0.036, y - 0.003, 0.0)[0]
    far = add3(base, (0.085 * h.k, -0.036 * h.k, 0.100 * h.k))
    b.tube("ink1", [base, mix3(base, far, 0.3)], 0.0070 * h.k, n=8, count=3)
    b.tube("wood2", [mix3(base, far, 0.25), mix3(base, far, 0.7), add3(far, (0, -0.006, 0))], [0.0075 * h.k, 0.0085 * h.k, 0.013 * h.k], n=8, count=6)
    x, y0, z = far
    b.loft("wood3", [(y0 - 0.022 * h.k, 0.014 * h.k, 0.014 * h.k, x, z), (y0 - 0.008 * h.k, 0.025 * h.k, 0.025 * h.k, x, z), (y0 + 0.045 * h.k, 0.027 * h.k, 0.027 * h.k, x, z),
                     (y0 + 0.056 * h.k, 0.025 * h.k, 0.025 * h.k, x, z)], n=18, lo=0.004, hi=0)
    b.loft("wood0", [(y0 + 0.0562 * h.k, 0.019 * h.k, 0.019 * h.k, x, z), (y0 + 0.0566 * h.k, 0.0185 * h.k, 0.0185 * h.k, x, z)], n=18, hi=0)


def dress_head(h):
    hair(h)
    beard(h)
    moustache(h)
    glasses(h)
    hat(h)
    pipe(h)
