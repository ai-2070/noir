"""
Every prop in PROP_SIZES (src/engine/models.ts), at exactly those dimensions.

Origin on the floor at the centre of the footprint, front toward +Z. A detail
under 0.0625 units is less than one art pixel, so nothing here relies on one.
"""

import math
import random

from lib import TAU, Builder, emit

MODELS = {}


def prop(fn):
    MODELS[fn.__name__] = fn
    return fn


INKS = ["red2", "red3", "green2", "green3", "blue1", "blue2", "wood4", "wood5", "brass1", "ink5", "dusk0", "grey3",
        "red1", "green1", "wood3", "grey5", "brass0"]
SHADELESS = "DB"  # faces never seen on things that stand against a wall


# -- shared pieces -----------------------------------------------------------


def books(b, x0, x1, y, z_front, h_max, d, seed, gaps=True):
    """A run of spines from x0 to x1 standing on height y."""
    rnd = random.Random(seed)
    x = x0
    while x < x1 - 0.07:
        w = min(rnd.choice((0.08, 0.09, 0.11, 0.13)), x1 - x)
        if gaps and rnd.random() < 0.05:
            x += w * 1.6
            continue
        h = h_max * rnd.uniform(0.66, 1.0)
        col = rnd.choice(INKS)
        z = z_front - rnd.choice((0.0, 0.0, 0.035, 0.06))
        if gaps and rnd.random() < 0.06 and x + h * 0.45 < x1:
            # a volume left leaning on its neighbour
            tilt = 0.3
            b.box(col, (x + h * 0.17, y + h * 0.47, z - d / 2), (w, h * 0.96, d), rot=(0, 0, -tilt), omit="B")
            x += h * 0.34 + w
            continue
        b.box(col, (x + w / 2, y + h / 2, z - d / 2), (w - 0.006, h, d), omit=SHADELESS)
        if rnd.random() < 0.5 and h > 0.3:
            band = rnd.choice(("brass2", "brass3", "grey5", "wood7"))
            b.box(band, (x + w / 2, y + h * rnd.uniform(0.6, 0.78), z + 0.004), (w - 0.006, 0.05, 0.012), omit="DBURL")
        x += w


def legs4(b, mat, w, d, h, t, taper=False):
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (w / 2 - t / 2), sz * (d / 2 - t / 2)
            if taper:
                b.taper(mat, 0, h, t * 0.65, t * 0.65, t, t, x0=x, z0=z, omit="D")
            else:
                b.cube(mat, t, h, t, x, 0, z, omit="D")


def drawer(b, face, pull, x, y, z, w, h):
    b.cube(face, w, h, 0.05, x, y, z, omit="B")
    b.cube(pull, min(0.3, w * 0.4), 0.065, 0.07, x, y + h / 2 - 0.03, z + 0.04, omit="B")


def raised_panel(b, frame, fill, x, y, z, w, h):
    b.cube(frame, w, h, 0.04, x, y, z, omit="B")
    b.cube(fill, w - 0.18, h - 0.18, 0.03, x, y + 0.09, z + 0.025, omit="B")


def wheel(b, x, y, z, r, tyre=0.045, spokes=8):
    b.ring("ink1", (x, y, z), r - tyre, tyre, n=16, axis="z")
    b.ring("grey4", (x, y, z), r - tyre * 2.2, 0.018, n=16, axis="z")
    for i in range(spokes):
        a = TAU * i / spokes
        b.tube("grey3", (x, y, z), (x + (r - 0.1) * math.cos(a), y + (r - 0.1) * math.sin(a), z), 0.012, n=3,
               caps=(False, False))
    b.box("grey5", (x, y, z), (0.09, 0.09, 0.09))


# -- library and shop --------------------------------------------------------


@prop
def ladder(b):
    top = 4.12
    for sx in (-1, 1):
        b.tube("wood5", (sx * 0.535, 0.0, 0.645), (sx * 0.43, top, -0.02), 0.085, 0.075, n=4)
        b.tube("wood3", (sx * 0.545, 0.0, -0.645), (sx * 0.43, top - 0.05, -0.14), 0.065, 0.055, n=4)
        # hinge and foot caps
        b.box("brass1", (sx * 0.46, 3.9, -0.03), (0.1, 0.16, 0.12))
        b.box("ink2", (sx * 0.546, 0.04, 0.645), (0.13, 0.08, 0.13))
        b.box("ink2", (sx * 0.546, 0.04, -0.645), (0.13, 0.08, 0.13))
        b.path("brass0", [(sx * 0.5, 1.55, 0.4), (sx * 0.5, 1.55, -0.45)], 0.025)
    for i in range(9):
        y = 0.38 + i * 0.41
        t = y / top
        w = 2 * (0.545 - 0.115 * t)
        z = 0.645 - 0.665 * t
        b.box("wood7", (0, y, z + 0.01), (w, 0.06, 0.14))
    for y in (0.9, 2.4):
        t = y / top
        b.box("wood3", (0, y, -0.645 + 0.505 * t), (2 * (0.545 - 0.115 * t), 0.09, 0.06))
    b.cube("wood5", 1.02, 0.09, 0.36, 0, top - 0.01, -0.08)


@prop
def shelfUnit(b):
    w, h, d = 3.0, 4.2, 0.9
    b.cube("wood1", w - 0.1, h - 0.1, 0.08, 0, 0, -d / 2 + 0.04, omit=SHADELESS)
    for sx in (-1, 1):
        b.cube("wood3", 0.13, h - 0.14, d - 0.06, sx * (w / 2 - 0.085), 0, -0.03, omit=SHADELESS)
        # pilasters on the face
        b.cube("wood4", 0.09, h - 0.5, 0.05, sx * (w / 2 - 0.085), 0.36, d / 2 - 0.05, omit="B")
    b.cube("wood2", w - 0.04, 0.3, d - 0.02, 0, 0, 0, omit=SHADELESS)
    b.cube("wood4", w - 0.24, 0.08, 0.04, 0, 0.11, d / 2 - 0.02, omit="B")
    b.cube("wood3", w - 0.04, 0.12, d - 0.02, 0, h - 0.2, 0, omit=SHADELESS)
    b.cube("wood4", w, 0.08, d, 0, h - 0.08, 0)
    levels = [0.3, 1.07, 1.84, 2.61, 3.36]
    for i, y in enumerate(levels):
        if i:
            b.cube("wood3", w - 0.3, 0.07, d - 0.12, 0, y - 0.07, -0.02, omit="B")
        top = levels[i + 1] - 0.07 if i + 1 < len(levels) else h - 0.2
        books(b, -w / 2 + 0.17, w / 2 - 0.17, y, d / 2 - 0.1, (top - y) * 0.93, 0.5, 101 + i)
        # shelf label
        if i in (1, 3):
            b.cube("grey5", 0.3, 0.07, 0.02, -0.7 if i == 1 else 0.55, y - 0.07, d / 2 - 0.07, omit="B")


@prop
def bookcaseGlass(b):
    w, h, d = 2.4, 3.8, 0.8
    b.cube("ink3", w - 0.1, h - 0.1, 0.06, 0, 0, -d / 2 + 0.03, omit=SHADELESS)
    for sx in (-1, 1):
        b.cube("wood2", 0.12, h - 0.14, d - 0.04, sx * (w / 2 - 0.08), 0, -0.02, omit="D")
    b.cube("wood2", w - 0.04, 0.9, d - 0.04, 0, 0, -0.02, omit=SHADELESS)
    for sx in (-1, 1):
        raised_panel(b, "wood3", "wood2", sx * 0.56, 0.12, d / 2 - 0.04, 1.0, 0.66)
        b.cube("brass2", 0.07, 0.18, 0.05, sx * 0.09, 0.42, d / 2 - 0.005)
    b.cube("wood3", w, 0.09, d, 0, 0.9, 0)
    b.cube("wood3", w - 0.04, 0.14, d - 0.04, 0, h - 0.22, -0.02)
    b.cube("wood4", w, 0.08, d, 0, h - 0.08, 0)
    levels = [0.99, 1.83, 2.67]
    for i, y in enumerate(levels):
        if i:
            b.cube("wood2", w - 0.26, 0.06, d - 0.16, 0, y - 0.06, -0.03, omit="B")
        books(b, -w / 2 + 0.16, w / 2 - 0.16, y, d / 2 - 0.18, 0.68, 0.42, 211 + i)
    # two glazed doors: frames and glazing bars, with a glint on each pane
    for sx in (-1, 1):
        cx = sx * 0.55
        z = d / 2 - 0.035
        for dx in (-0.52, 0.52):
            b.cube("wood4", 0.07, h - 1.23, 0.05, cx + dx, 0.99, z, omit="B")
        for y in (0.99, 1.83, 2.67, h - 0.3):
            b.cube("wood4", 1.04, 0.07, 0.05, cx, y, z, omit="B")
        b.cube("wood4", 0.045, h - 1.23, 0.04, cx, 0.99, z, omit="B")
        b.box("blue4", (cx - 0.3, 3.12, z), (0.04, 0.45, 0.012), rot=(0, 0, -0.6))
        b.cube("brass3", 0.06, 0.14, 0.05, sx * 0.07, 2.05, z + 0.035)


@prop
def bookRow(b):
    books(b, -0.62, 0.62, 0.0, 0.2, 0.55, 0.4, 7, gaps=False)
    for sx in (-1, 1):
        b.cube("brass1", 0.06, 0.4, 0.36, sx * 0.67, 0, 0)
        b.cube("brass1", 0.1, 0.035, 0.36, sx * 0.65, 0, 0)
    b.cube("red3", 0.11, 0.55, 0.38, 0.0, 0, 0.0)
    b.stretch(sz=0.9)


@prop
def bookStack(b):
    stack = [("red2", 0.68, 0.12, 0.48, 0.03), ("green3", 0.6, 0.1, 0.44, -0.12), ("wood5", 0.64, 0.09, 0.42, 0.1),
             ("blue2", 0.52, 0.11, 0.38, -0.04), ("brass1", 0.46, 0.08, 0.34, 0.24)]
    y = 0.0
    for col, w, h, d, turn in stack:
        b.push(0, y, 0, ry=turn)
        b.cube(col, w, 0.025, d, 0, 0, 0)
        b.cube("grey5", w - 0.06, h - 0.045, d - 0.05, 0.015, 0.025, 0.012)
        b.cube(col, w, 0.02, d, 0, h - 0.02, 0)
        b.cube(col, 0.045, h, d, -w / 2 + 0.022, 0, 0)
        b.pop()
        y += h


@prop
def openBook(b):
    b.cube("wood3", 0.9, 0.03, 0.6, 0, 0, 0)
    for sx in (-1, 1):
        b.hexa(
            "grey6",
            [(min(0, sx * 0.43), 0.03, 0.27), (max(0, sx * 0.43), 0.03, 0.27), (max(0, sx * 0.43), 0.03, -0.27),
             (min(0, sx * 0.43), 0.03, -0.27)],
            [(sx * 0.02 if sx > 0 else -0.40, 0.1 if sx < 0 else 0.055, 0.27),
             (0.40 if sx > 0 else -0.02, 0.055 if sx < 0 else 0.1, 0.27),
             (0.40 if sx > 0 else -0.02, 0.055 if sx < 0 else 0.1, -0.27),
             (sx * 0.02 if sx > 0 else -0.40, 0.1 if sx < 0 else 0.055, -0.27)],
        )
        for i in range(4):
            b.box("grey3", (sx * 0.22, 0.087, -0.16 + i * 0.1), (0.3, 0.012, 0.028), rot=(0, 0, -sx * 0.11))
    b.cube("red3", 0.035, 0.012, 0.4, 0.02, 0.088, 0.08)


@prop
def ledger(b):
    b.cube("red2", 0.8, 0.035, 0.6, 0, 0, 0)
    for sx in (-1, 1):
        x = sx * 0.195
        b.cube("wood7", 0.37, 0.05, 0.54, x, 0.035, 0)
        b.hexa("grey6", [(x - 0.185, 0.085, 0.27), (x + 0.185, 0.085, 0.27), (x + 0.185, 0.085, -0.27),
                         (x - 0.185, 0.085, -0.27)],
               [(x - 0.17, 0.12 if sx < 0 else 0.15, 0.265), (x + 0.17, 0.15 if sx < 0 else 0.12, 0.265),
                (x + 0.17, 0.15 if sx < 0 else 0.12, -0.265), (x - 0.17, 0.12 if sx < 0 else 0.15, -0.265)])
        for i in range(5):
            b.box("blue1" if i else "red3", (x, 0.141, -0.19 + i * 0.095), (0.29, 0.01, 0.026), rot=(0, 0, sx * 0.088))
        b.box("red3", (x + 0.07, 0.145, 0.0), (0.02, 0.01, 0.46))
        for sz in (-1, 1):
            b.cube("brass2", 0.08, 0.042, 0.08, sx * 0.36, 0.0, sz * 0.26)
    b.cube("green3", 0.05, 0.012, 0.22, 0.03, 0.148, 0.2)


@prop
def antiqueDesk(b):
    w, d = 3.0, 1.4
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 1.37, sz * 0.57
            b.loft("wood2", [(0, 0.045, 0.045, x, z), (0.18, 0.075, 0.075, x, z), (0.3, 0.05, 0.05, x, z),
                             (0.82, 0.085, 0.085, x, z), (0.9, 0.06, 0.06, x, z)], n=6)
            b.cube("wood3", 0.18, 0.42, 0.18, x, 0.9, z)
    # apron with three drawers facing the room
    b.cube("wood3", 2.7, 0.42, 1.14, 0, 0.9, -0.02, omit="D")
    for x, wd in ((-0.82, 0.86), (0.0, 0.66), (0.82, 0.86)):
        drawer(b, "wood4", "brass3", x, 0.95, 0.56, wd, 0.32)
    b.cube("wood2", 2.86, 0.045, 1.3, 0, 1.305, 0)
    b.cube("wood4", w, 0.07, d, 0, 1.35, 0)
    b.cube("green2", 1.5, 0.012, 0.8, 0.0, 1.42, 0.08)
    # a low gallery along the back with pigeon holes
    b.cube("wood3", 2.6, 0.03, 0.22, 0, 1.42, -0.55)
    for x in (-1.29, -0.62, 0.62, 1.29):
        b.cube("wood3", 0.06, 0.08, 0.22, x, 1.42, -0.55)
    b.cube("wood5", 2.64, 0.035, 0.24, 0, 1.465, -0.55)
    b.cube("grey5", 0.34, 0.03, 0.14, -0.95, 1.43, -0.54)
    b.cube("grey4", 0.3, 0.03, 0.14, 0.95, 1.43, -0.54)


@prop
def shopCounter(b):
    w, d = 4.0, 1.2
    b.cube("wood2", 3.84, 0.14, 1.0, 0, 0, -0.04, omit="D")
    b.cube("wood3", 3.88, 1.36, 1.06, 0, 0.14, -0.03, omit="D")
    for i in range(4):
        raised_panel(b, "wood4", "wood3", -1.41 + i * 0.94, 0.3, 0.52, 0.82, 1.02)
    for x in (-1.9, -0.94, 0.0, 0.94, 1.9):
        b.cube("wood5", 0.09, 1.36, 0.08, x, 0.14, 0.52)
    b.cube("brass1", 3.9, 0.05, 0.1, 0, 0.19, 0.54)
    b.cube("wood5", w - 0.04, 0.05, d - 0.04, 0, 1.47, -0.0)
    b.cube("wood6", w, 0.08, d, 0, 1.52, 0)
    b.cube("green2", 1.2, 0.012, 0.7, -0.9, 1.595, 0.08)


@prop
def cashRegister(b):
    b.cube("wood2", 0.8, 0.14, 0.6, 0, 0, 0)
    b.cube("brass1", 0.08, 0.05, 0.02, 0, 0.05, 0.3)
    b.hexa("brass2", [(-0.36, 0.14, 0.26), (0.36, 0.14, 0.26), (0.36, 0.14, -0.27), (-0.36, 0.14, -0.27)],
           [(-0.34, 0.3, 0.24), (0.34, 0.3, 0.24), (0.34, 0.46, -0.24), (-0.34, 0.46, -0.24)])
    for r in range(3):
        for i in range(5):
            y, z = 0.33 + r * 0.047, 0.15 - r * 0.14
            b.box("grey6" if (i + r) % 4 else "red3", (-0.24 + i * 0.12, y, z), (0.07, 0.05, 0.07), rot=(0.32, 0, 0))
    b.cube("brass1", 0.56, 0.18, 0.16, 0, 0.46, -0.19)
    b.cube("grey6", 0.42, 0.1, 0.02, 0, 0.51, -0.105)
    for i in range(4):
        b.cube("ink2", 0.035, 0.06, 0.012, -0.13 + i * 0.085, 0.53, -0.09)
    b.cube("brass3", 0.6, 0.06, 0.2, 0, 0.64, -0.19)
    b.tube("brass0", (0.36, 0.34, 0.0), (0.39, 0.52, 0.08), 0.02, n=4)
    b.box("wood5", (0.37, 0.54, 0.09), (0.06, 0.06, 0.1))


# -- seating and office ------------------------------------------------------


@prop
def woodChair(b):
    w, d = 0.9, 0.9
    for sx in (-1, 1):
        b.taper("wood3", 0, 0.92, 0.07, 0.07, 0.1, 0.1, x0=sx * 0.38, z0=0.38)
        b.taper("wood3", 0, 0.92, 0.07, 0.07, 0.1, 0.1, x0=sx * 0.38, z0=-0.38, x1=sx * 0.38, z1=-0.36)
        b.tube("wood3", (sx * 0.38, 0.95, -0.36), (sx * 0.38, 2.05, -0.41), 0.065, 0.055, n=4)
        b.tube("wood2", (sx * 0.38, 0.35, -0.37), (sx * 0.38, 0.35, 0.37), 0.03, n=4)
    b.tube("wood2", (-0.38, 0.45, 0.0), (0.38, 0.45, 0.0), 0.03, n=4)
    b.cube("wood4", w, 0.1, d, 0, 0.9, 0)
    for x in (-0.2, 0.0, 0.2):
        b.tube("wood4", (x, 1.0, -0.37), (x, 1.86, -0.41), 0.032, n=4)
    b.box("wood4", (0, 1.95, -0.41), (0.88, 0.3, 0.08))
    b.box("wood5", (0, 1.4, -0.39), (0.74, 0.1, 0.06))


@prop
def armchair(b):
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.taper("wood2", 0, 0.24, 0.09, 0.09, 0.14, 0.14, x0=sx * 0.76, z0=sz * 0.66)
    b.cube("red1", 1.72, 0.52, 1.54, 0, 0.24, 0.02)
    b.cube("red2", 1.14, 0.26, 1.2, 0, 0.76, 0.18)
    b.hexa("red2", [(-0.86, 0.76, -0.46), (0.86, 0.76, -0.46), (0.86, 0.76, -0.78), (-0.86, 0.76, -0.78)],
           [(-0.82, 1.86, -0.54), (0.82, 1.86, -0.54), (0.82, 1.86, -0.80), (-0.82, 1.86, -0.80)])
    b.tube("red2", (-0.8, 1.87, -0.66), (0.8, 1.87, -0.66), 0.14, n=8)
    for sx in (-1, 1):
        b.cube("red2", 0.28, 0.56, 1.28, sx * 0.72, 0.76, 0.1)
        b.tube("red3", (sx * 0.74, 1.34, -0.52), (sx * 0.74, 1.34, 0.76), 0.158, n=8)
        for i in range(5):
            b.box("brass2", (sx * 0.74, 1.14 - i * 0.14, 0.775), (0.055, 0.055, 0.04))
    for x in (-0.36, 0.0, 0.36):
        for y in (1.22, 1.58):
            b.box("red1", (x, y, -0.45 - (y - 0.76) * 0.07), (0.07, 0.07, 0.04))


@prop
def officeDesk(b):
    w, d = 4.0, 1.9
    for sx in (-1, 1):
        x = sx * 1.36
        b.cube("wood2", 1.18, 0.12, 1.66, x, 0, 0, omit="D")
        b.cube("wood3", 1.14, 1.26, 1.62, x, 0.12, 0, omit="D")
        for i in range(3):
            drawer(b, "wood4", "brass2", x, 0.2 + i * 0.39, 0.82, 0.94, 0.33)
    b.cube("wood3", 1.6, 0.92, 0.08, 0, 0.46, 0.55)
    raised_panel(b, "wood4", "wood3", 0, 0.55, 0.6, 1.36, 0.72)
    b.cube("wood2", w - 0.1, 0.07, d - 0.1, 0, 1.36, 0)
    b.cube("wood4", w, 0.12, d, 0, 1.43, 0)
    b.cube("red2", 1.7, 0.012, 0.95, 0.0, 1.545, -0.2)


@prop
def filingCabinet(b):
    w, h, d = 1.15, 2.7, 1.2
    b.cube("grey1", w - 0.05, h - 0.12, d - 0.09, 0, 0.08, -0.04, omit="D")
    b.cube("ink3", w - 0.12, 0.08, d - 0.14, 0, 0, -0.03, omit="D")
    b.cube("grey2", w, 0.05, d, 0, h - 0.05, 0)
    for i in range(4):
        y = 0.14 + i * 0.63
        b.cube("grey2", w - 0.13, 0.57, 0.05, 0, y, d / 2 - 0.085, omit="B")
        b.cube("brass2", 0.36, 0.07, 0.07, 0, y + 0.2, d / 2 - 0.035)
        b.cube("brass1", 0.32, 0.17, 0.02, 0, y + 0.33, d / 2 - 0.05)
        b.cube("grey6", 0.24, 0.1, 0.02, 0, y + 0.365, d / 2 - 0.038)


@prop
def safe(b):
    w, h, d = 1.5, 1.8, 1.3
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.cube("ink1", 0.22, 0.14, 0.22, sx * 0.6, 0, sz * 0.48)
    b.cube("ink3", w, h - 0.14, d - 0.12, 0, 0.14, -0.06)
    b.cube("ink4", w - 0.2, h - 0.34, 0.06, 0, 0.24, d / 2 - 0.1)
    b.cube("brass1", w - 0.4, 0.05, 0.02, 0, h - 0.24, d / 2 - 0.06)
    b.cube("brass1", w - 0.4, 0.05, 0.02, 0, 0.34, d / 2 - 0.06)
    b.tube("brass2", (-0.18, 1.1, d / 2 - 0.08), (-0.18, 1.1, d / 2 - 0.01), 0.19, n=12)
    b.tube("ink1", (-0.18, 1.1, d / 2 - 0.02), (-0.18, 1.1, d / 2), 0.08, n=8)
    b.box("grey5", (-0.18, 1.24, d / 2 - 0.005), (0.04, 0.07, 0.01))
    b.tube("grey3", (0.33, 0.96, d / 2 - 0.08), (0.33, 0.96, d / 2 - 0.02), 0.09, n=8)
    for a in (0.0, TAU / 3, 2 * TAU / 3):
        b.tube("grey4", (0.33, 0.96, d / 2 - 0.035), (0.33 + 0.24 * math.sin(a), 0.96 + 0.24 * math.cos(a),
                                                      d / 2 - 0.035), 0.03, n=4)
    for y in (0.55, 1.45):
        b.cube("grey1", 0.09, 0.22, 0.08, w / 2 - 0.14, y, d / 2 - 0.06)


@prop
def coatStand(b):
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        b.tube("wood2", (0, 0.42, 0), (0.48 * math.sin(a), 0.04, 0.48 * math.cos(a)), 0.055, 0.05, n=4)
        b.box("wood2", (0.48 * math.sin(a), 0.025, 0.48 * math.cos(a)), (0.11, 0.05, 0.11))
    b.cyl("wood3", 0.055, 0.07, 3.02, 0, 0.2, 0, n=6)
    b.ball("wood4", (0, 3.32, 0), 0.08, n=6, m=4)
    for i in range(6):
        a = TAU * i / 6 + 0.3
        tip = (0.34 * math.sin(a), 3.24, 0.34 * math.cos(a))
        b.tube("brass1", (0, 3.0, 0), tip, 0.028, n=4)
        b.ball("brass3", tip, 0.045, n=6, m=3)
    # a hat and a long coat left on it
    b.push(0.06, 3.2, 0.2, rx=0.5)
    b.loft("ink3", [(0.0, 0.25, 0.25), (0.035, 0.25, 0.25)], n=10)
    b.loft("ink3", [(0.03, 0.155, 0.155), (0.17, 0.12, 0.12)], n=10)
    b.loft("ink1", [(0.03, 0.16, 0.16), (0.08, 0.15, 0.15)], n=10, caps=(False, False))
    b.pop()
    b.loft("grey0", [(1.25, 0.27, 0.15, -0.14, 0.12), (2.3, 0.2, 0.12, -0.13, 0.11), (2.85, 0.23, 0.11, -0.1, 0.09),
                     (3.05, 0.07, 0.06, -0.06, 0.06)], n=8)
    b.tube("grey1", (-0.28, 2.8, 0.14), (-0.37, 1.9, 0.18), 0.07, 0.055, n=5)
    b.box("red3", (0.02, 2.5, 0.2), (0.11, 0.95, 0.05), rot=(0, 0, 0.06))
    b.stretch(1.09, 1.0, 1.09)


@prop
def radiator(b):
    for i in range(12):
        x = -1.1 + i * 0.2
        b.cube("grey3", 0.12, 0.92, 0.34, x, 0.13, 0.0)
        b.cube("grey4", 0.08, 0.05, 0.36, x, 1.05, 0.0)
    for y in (0.22, 0.88):
        b.cube("grey2", 2.36, 0.09, 0.12, 0, y, 0)
    for x in (-1.1, 1.1):
        b.cube("grey2", 0.1, 0.13, 0.4, x, 0, 0)
    b.tube("brass1", (1.16, 0.26, 0), (1.2, 0.26, 0), 0.05, n=6)


# -- lamps, fans, machines ---------------------------------------------------


@prop
def bankerLamp(b):
    b.loft("brass1", [(0, 0.26, 0.17, 0, 0.02), (0.06, 0.23, 0.15, 0, 0.02), (0.1, 0.1, 0.07, 0, -0.04)], n=10)
    b.tube("brass2", (0, 0.08, -0.1), (0, 0.72, -0.1), 0.035, n=6)
    b.tube("brass2", (0, 0.72, -0.1), (0, 0.76, 0.0), 0.035, n=6)
    # half-cylinder glass shade along X
    pts = [(-0.19, 0.64), (-0.19, 0.72), (-0.13, 0.84), (0.0, 0.9), (0.13, 0.84), (0.19, 0.72), (0.19, 0.64)]
    for (z0, y0), (z1, y1) in zip(pts, pts[1:]):
        a, c = (-0.43, y0, z0), (0.43, y0, z0)
        e, f = (0.43, y1, z1), (-0.43, y1, z1)
        b.mesh("ds:green4", [a, c, e, f], [(3, 2, 1, 0)])
    for x in (-0.45, 0.43):
        b.push(x, 0, 0, ry=math.pi / 2)
        b.prism("brass2", [(z, y) for z, y in pts], 0.0, 0.025, omit_back=False)
        b.pop()
    b.box("glow:light:2.6", (0, 0.72, 0.0), (0.56, 0.06, 0.08))
    b.tube("brass3", (0.2, 0.66, 0.15), (0.2, 0.44, 0.15), 0.016, n=4)
    b.ball("brass3", (0.2, 0.42, 0.15), 0.035, n=6, m=3)


@prop
def floorLamp(b):
    b.loft("brass1", [(0, 0.4, 0.4), (0.05, 0.38, 0.38), (0.12, 0.14, 0.14)], n=10)
    b.cyl("brass2", 0.035, 0.045, 3.0, 0, 0.1, 0, n=6)
    b.ball("brass3", (0, 1.55, 0), 0.085, n=6, m=4)
    b.loft("glow:skin0:1.1", [(2.86, 0.49, 0.49), (3.48, 0.27, 0.27)], n=12, caps=(False, False))
    b.loft("ds:wood7", [(2.855, 0.47, 0.47), (3.47, 0.26, 0.26)], n=12, caps=(False, False))
    for y, r in ((2.84, 0.5), (3.48, 0.28)):
        b.loft("brass1", [(y, r, r), (y + 0.05, r, r)], n=12, caps=(False, False))
    b.cyl("brass1", 0.28, 0.28, 0.02, 0, 3.5, 0, n=12)
    b.ball("brass3", (0, 3.55, 0), 0.05, n=6, m=3)
    b.ball("glow:light:2.4", (0, 3.05, 0), 0.1, n=6, m=3)


@prop
def deskLampModern(b):
    b.cyl("ink3", 0.17, 0.19, 0.055, -0.1, 0, -0.04, n=10)
    b.tube("ink4", (-0.1, 0.05, -0.04), (-0.27, 0.48, -0.18), 0.027, n=5)
    b.tube("ink4", (-0.27, 0.48, -0.18), (-0.04, 0.8, -0.02), 0.027, n=5)
    b.ball("grey3", (-0.27, 0.48, -0.18), 0.045, n=6, m=3)
    b.tube("ink3", (-0.06, 0.86, -0.04), (0.17, 0.68, 0.11), 0.07, 0.17, n=8, caps=(True, False))
    b.tube("glow:light:2.2", (0.13, 0.712, 0.084), (0.165, 0.685, 0.107), 0.12, n=8)


@prop
def deskFan(b):
    b.loft("grey1", [(0, 0.24, 0.18, 0, -0.02), (0.07, 0.2, 0.15, 0, -0.02), (0.11, 0.08, 0.07, 0, -0.05)], n=10)
    b.cyl("grey2", 0.04, 0.05, 0.36, 0, 0.09, -0.08, n=6)
    b.tube("grey1", (0, 0.56, -0.2), (0, 0.56, 0.02), 0.11, 0.09, n=8)
    cy = 0.56
    for i in range(3):
        a = TAU * i / 3 + 0.4
        b.box("blue3", (0.15 * math.cos(a), cy + 0.15 * math.sin(a), 0.05), (0.24, 0.13, 0.02), rot=(0, 0, a))
    for z, r in ((0.0, 0.31), (0.11, 0.33), (0.17, 0.2)):
        b.ring("grey4", (0, cy, z), r, 0.016, n=16, axis="z")
    for i in range(8):
        a = TAU * i / 8
        b.path("grey4", [(0.31 * math.cos(a), cy + 0.31 * math.sin(a), 0.0),
                         (0.33 * math.cos(a), cy + 0.33 * math.sin(a), 0.11), (0, cy, 0.185)], 0.01, n=3)
    b.box("brass2", (0, cy, 0.185), (0.09, 0.09, 0.03))
    b.box("red4", (0.09, 0.05, 0.14), (0.06, 0.04, 0.04))


@prop
def ceilingFan(b):
    b.cyl("brass0", 0.13, 0.09, 0.07, 0, 0.53, 0, n=8)
    b.cyl("brass1", 0.04, 0.04, 0.3, 0, 0.26, 0, n=6)
    b.loft("brass1", [(0.1, 0.2, 0.2), (0.14, 0.3, 0.3), (0.24, 0.3, 0.3), (0.3, 0.14, 0.14)], n=10)
    b.loft("brass2", [(0.16, 0.31, 0.31), (0.2, 0.31, 0.31)], n=10, caps=(False, False))
    for i in range(4):
        b.push(0, 0.19, 0, ry=TAU * i / 4)
        b.box("brass0", (0.4, 0, 0), (0.28, 0.035, 0.09))
        b.box("wood4", (1.06, 0, 0), (1.08, 0.04, 0.36), rot=(0.12, 0, 0))
        b.box("wood5", (1.06, 0.022, 0.0), (0.9, 0.012, 0.16), rot=(0.12, 0, 0))
        b.pop()
    b.loft("glow:skin1:1.3", [(0.0, 0.06, 0.06), (0.04, 0.17, 0.17), (0.1, 0.2, 0.2)], n=10)


@prop
def faxMachine(b):
    b.cube("grey4", 1.0, 0.1, 0.7, 0, 0, 0)
    b.hexa("grey5", [(-0.49, 0.1, 0.34), (0.49, 0.1, 0.34), (0.49, 0.1, -0.34), (-0.49, 0.1, -0.34)],
           [(-0.48, 0.17, 0.33), (0.48, 0.17, 0.33), (0.48, 0.3, -0.3), (-0.48, 0.3, -0.3)])
    # handset on its cradle, left
    for z in (0.2, -0.14):
        b.box("ink3", (-0.34, 0.3 - z * 0.16, z), (0.15, 0.1, 0.13))
    b.box("ink3", (-0.34, 0.33, 0.03), (0.09, 0.055, 0.34), rot=(0.19, 0, 0))
    b.path("ink2", [(-0.45, 0.24, 0.24), (-0.47, 0.13, 0.3), (-0.42, 0.11, 0.33)], 0.016)
    # keypad, display, buttons
    for r in range(4):
        for i in range(3):
            z = 0.22 - r * 0.085
            b.box("ink4", (0.12 + i * 0.09, 0.226 - z * 0.195, z), (0.062, 0.035, 0.055), rot=(0.19, 0, 0))
    b.box("glow:green5:1.1", (-0.04, 0.265, -0.16), (0.24, 0.02, 0.09), rot=(0.19, 0, 0))
    b.box("red4", (0.41, 0.2, 0.17), (0.07, 0.035, 0.07), rot=(0.19, 0, 0))
    b.box("green4", (0.41, 0.235, -0.02), (0.07, 0.035, 0.07), rot=(0.19, 0, 0))
    # paper in the feed tray and an outgoing sheet
    b.box("grey3", (0.04, 0.33, -0.3), (0.58, 0.14, 0.04), rot=(-0.4, 0, 0))
    b.box("light", (0.04, 0.35, -0.28), (0.48, 0.2, 0.015), rot=(-0.45, 0, 0))
    b.box("grey6", (0.04, 0.115, 0.335), (0.46, 0.015, 0.03))


@prop
def typewriter(b):
    b.cube("ink3", 0.9, 0.07, 0.75, 0, 0, 0)
    b.hexa("ink4", [(-0.45, 0.07, 0.36), (0.45, 0.07, 0.36), (0.45, 0.07, -0.34), (-0.45, 0.07, -0.34)],
           [(-0.43, 0.1, 0.34), (0.43, 0.1, 0.34), (0.43, 0.26, -0.28), (-0.43, 0.26, -0.28)])
    for r in range(4):
        for i in range(8 - (r == 0) * 2):
            x = -0.31 + i * 0.09 + (r % 2) * 0.025 + (r == 0) * 0.09
            b.box("grey5", (x, 0.135 + r * 0.038, 0.27 - r * 0.11), (0.055, 0.035, 0.055))
    b.box("ink2", (0, 0.27, -0.14), (0.5, 0.05, 0.14))
    b.tube("ink1", (-0.45, 0.33, -0.27), (0.45, 0.33, -0.27), 0.062, n=8)
    for x in (-0.455, 0.455):
        b.box("grey4", (x, 0.33, -0.27), (0.04, 0.1, 0.1))
    b.box("grey6", (0, 0.42, -0.315), (0.46, 0.16, 0.014), rot=(-0.22, 0, 0))
    for i in range(3):
        b.box("grey3", (-0.03, 0.385 + i * 0.038, -0.297 - i * 0.009), (0.32, 0.012, 0.01), rot=(-0.22, 0, 0))
    b.tube("grey4", (-0.4, 0.34, -0.22), (-0.47, 0.42, -0.1), 0.016, n=4)


@prop
def rotaryPhone(b):
    b.hexa("ink3", [(-0.27, 0, 0.25), (0.27, 0, 0.25), (0.27, 0, -0.25), (-0.27, 0, -0.25)],
           [(-0.19, 0.19, 0.08), (0.19, 0.19, 0.08), (0.19, 0.22, -0.16), (-0.19, 0.22, -0.16)])
    b.tube("brass2", (0, 0.1, 0.16), (0, 0.155, 0.205), 0.125, n=12)
    b.tube("grey5", (0, 0.13, 0.19), (0, 0.162, 0.218), 0.06, n=8)
    for i in range(8):
        a = TAU * i / 10 + 0.6
        b.box("ink1", (0.09 * math.cos(a), 0.128 + 0.066 * math.sin(a) + 0.028, 0.183 - 0.052 * math.sin(a) + 0.028),
              (0.036, 0.036, 0.012), rot=(-0.7, 0, 0))
    for x in (-0.16, 0.16):
        b.cube("ink3", 0.08, 0.07, 0.1, x, 0.2, -0.06)
        b.box("ink2", (x * 1.35, 0.29, -0.06), (0.12, 0.09, 0.14))
    b.tube("ink2", (-0.2, 0.315, -0.06), (0.2, 0.315, -0.06), 0.035, n=6)
    b.path("ink1", [(-0.26, 0.27, -0.06), (-0.268, 0.1, 0.0), (-0.22, 0.02, 0.15)], 0.007, n=3)
    b.stretch(sz=0.92)


@prop
def deskPhone(b):
    b.hexa("ink4", [(-0.3, 0, 0.25), (0.3, 0, 0.25), (0.3, 0, -0.25), (-0.3, 0, -0.25)],
           [(-0.29, 0.07, 0.23), (0.29, 0.07, 0.23), (0.29, 0.14, -0.23), (-0.29, 0.14, -0.23)])
    b.box("ink2", (-0.19, 0.17, 0.0), (0.12, 0.07, 0.44), rot=(0.15, 0, 0))
    for z in (-0.17, 0.17):
        b.box("ink2", (-0.19, 0.19 - z * 0.15, z), (0.14, 0.09, 0.11), rot=(0.15, 0, 0))
    for r in range(4):
        for i in range(3):
            b.box("grey5", (0.04 + i * 0.075, 0.118 + r * 0.016, 0.13 - r * 0.075), (0.052, 0.03, 0.048),
                  rot=(0.15, 0, 0))
    b.box("glow:blue4:1.0", (0.11, 0.165, -0.17), (0.22, 0.02, 0.1), rot=(0.15, 0, 0))


@prop
def computerCRT(b):
    b.cube("grey4", 0.42, 0.05, 0.36, 0, 0, -0.1)
    b.cube("grey3", 0.2, 0.08, 0.2, 0, 0.05, -0.1)
    b.cube("grey5", 1.0, 0.82, 0.3, 0, 0.13, 0.02)
    b.hexa("grey4", [(-0.44, 0.17, -0.13), (0.44, 0.17, -0.13), (0.3, 0.24, -0.45), (-0.3, 0.24, -0.45)],
           [(-0.44, 0.9, -0.13), (0.44, 0.9, -0.13), (0.3, 0.74, -0.45), (-0.3, 0.74, -0.45)])
    b.cube("ink2", 0.82, 0.6, 0.02, 0, 0.27, 0.175)
    b.cube("glow:blue1:1.4", 0.74, 0.52, 0.02, 0, 0.31, 0.185)
    for i in range(5):
        wdt = (0.46, 0.3, 0.52, 0.22, 0.38)[i]
        b.cube("glow:blue4:1.0", wdt, 0.035, 0.01, -0.3 + wdt / 2, 0.73 - i * 0.085, 0.198)
    b.cube("glow:green5:1.6", 0.05, 0.035, 0.02, 0.4, 0.17, 0.175)
    # keyboard in front
    b.cube("grey4", 0.82, 0.05, 0.2, 0, 0, 0.34)
    for r in range(3):
        b.cube("grey5", 0.7, 0.02, 0.044, -0.02 + r * 0.01, 0.05, 0.28 + r * 0.06)


# -- tea and the bazaar ------------------------------------------------------


@prop
def teapot(b):
    b.loft("brass2", [(0, 0.085, 0.085), (0.04, 0.14, 0.14), (0.12, 0.16, 0.16), (0.2, 0.12, 0.12),
                      (0.25, 0.075, 0.075)], n=10)
    b.cyl("brass1", 0.05, 0.08, 0.045, 0, 0.25, 0, n=8)
    b.ball("brass3", (0, 0.32, 0), 0.03, n=6, m=3)
    b.path("brass2", [(0.14, 0.09, 0), (0.205, 0.16, 0), (0.225, 0.24, 0)], 0.026, n=5)
    b.path("brass1", [(-0.13, 0.22, 0), (-0.21, 0.2, 0), (-0.21, 0.1, 0), (-0.14, 0.06, 0)], 0.022)
    b.loft("brass0", [(0.11, 0.165, 0.165), (0.135, 0.165, 0.165)], n=10, caps=(False, False))


@prop
def teaGlass(b):
    b.cyl("brass2", 0.07, 0.06, 0.018, 0, 0, 0, n=10)
    b.loft("red4", [(0.018, 0.032, 0.032), (0.05, 0.044, 0.044), (0.095, 0.03, 0.03), (0.175, 0.047, 0.047)], n=8)
    b.loft("blue5", [(0.175, 0.047, 0.047), (0.22, 0.056, 0.056)], n=8, caps=(False, False))
    b.cyl("red3", 0.042, 0.042, 0.006, 0, 0.19, 0, n=8)


@prop
def teaCup(b):
    b.cyl("grey5", 0.1, 0.075, 0.022, 0, 0, 0, n=10)
    b.loft("grey6", [(0.022, 0.04, 0.04), (0.06, 0.062, 0.062), (0.14, 0.07, 0.07)], n=8, caps=(True, False))
    b.cyl("wood3", 0.064, 0.064, 0.008, 0, 0.11, 0, n=8)
    b.path("grey6", [(0.065, 0.115, 0), (0.093, 0.1, 0), (0.088, 0.06, 0), (0.055, 0.052, 0)], 0.012, n=3)


@prop
def samovar(b):
    b.cube("brass0", 0.42, 0.07, 0.42, 0, 0, 0)
    b.cyl("brass1", 0.11, 0.17, 0.12, 0, 0.07, 0, n=10)
    b.loft("brass2", [(0.19, 0.14, 0.14), (0.27, 0.23, 0.23), (0.55, 0.25, 0.25), (0.66, 0.17, 0.17),
                      (0.7, 0.19, 0.19)], n=10)
    for y in (0.31, 0.52):
        b.loft("brass3", [(y, 0.258, 0.258), (y + 0.035, 0.258, 0.258)], n=10, caps=(False, False))
    b.cyl("brass1", 0.07, 0.11, 0.12, 0, 0.7, 0, n=8)
    b.loft("brass3", [(0.82, 0.1, 0.1), (0.9, 0.13, 0.13), (0.94, 0.05, 0.05)], n=8)
    b.ball("wood2", (0, 0.965, 0), 0.035, n=6, m=3)
    for sx in (-1, 1):
        b.path("brass1", [(sx * 0.22, 0.6, 0), (sx * 0.29, 0.55, 0), (sx * 0.29, 0.38, 0), (sx * 0.23, 0.33, 0)], 0.02)
    b.tube("brass1", (0, 0.32, 0.2), (0, 0.29, 0.3), 0.03, n=5)
    b.box("wood2", (0, 0.35, 0.28), (0.1, 0.035, 0.04))


@prop
def hangingLantern(b):
    for i in range(4):
        b.ring("brass0", (0, 1.16 - i * 0.075, 0), 0.04, 0.012, n=8, axis="z" if i % 2 else "x")
    b.loft("brass1", [(0.72, 0.322, 0.322), (0.79, 0.265, 0.265), (0.93, 0.03, 0.03)], n=8)
    b.loft("glow:wood7:1.9", [(0.24, 0.15, 0.15), (0.46, 0.278, 0.278), (0.72, 0.245, 0.245)], n=8, caps=(False, False))
    for i in range(8):
        a = math.pi / 8 + TAU * i / 8
        s, c = math.sin(a), math.cos(a)
        b.path("brass0", [(0.16 * s, 0.24, 0.16 * c), (0.295 * s, 0.46, 0.295 * c), (0.26 * s, 0.72, 0.26 * c)],
               0.016, n=3)
    b.loft("brass1", [(0.43, 0.29, 0.29), (0.48, 0.29, 0.29)], n=8, caps=(False, False))
    b.loft("brass1", [(0.1, 0.05, 0.05), (0.24, 0.175, 0.175)], n=8)
    b.ball("red4", (0, 0.06, 0), 0.06, n=6, m=4)


@prop
def brazier(b):
    for i in range(3):
        a = TAU * i / 3
        s, c = math.sin(a), math.cos(a)
        b.tube("wood4", (0.36 * s, 0.0, 0.36 * c), (0.24 * s, 0.36, 0.24 * c), 0.045, n=4)
    b.loft("wood5", [(0.3, 0.18, 0.18), (0.42, 0.34, 0.34), (0.58, 0.42, 0.42)], n=10, caps=(True, False))
    b.loft("wood6", [(0.57, 0.45, 0.45), (0.62, 0.45, 0.45)], n=10, caps=(False, False))
    b.cyl("ink2", 0.41, 0.39, 0.03, 0, 0.55, 0, n=10)
    rnd = random.Random(5)
    for _ in range(16):
        x, z = rnd.uniform(-0.27, 0.27), rnd.uniform(-0.27, 0.27)
        hot = rnd.random()
        mat = "glow:red5:2.4" if hot > 0.6 else ("glow:red4:1.6" if hot > 0.35 else "ink3")
        b.box(mat, (x, 0.6, z), (0.11, 0.07 + hot * 0.05, 0.1), rot=(0, rnd.uniform(0, 3), 0.2))
    for sx in (-1, 1):
        b.box("wood6", (sx * 0.43, 0.67, 0), (0.04, 0.06, 0.16))


@prop
def rugRoll(b):
    bands = [(0.0, "red2"), (0.2, "brass1"), (0.3, "red3"), (0.55, "blue1"), (0.66, "grey5"), (0.74, "red3"),
             (1.25, "blue1"), (1.36, "brass1"), (1.46, "red2"), (1.72, "brass2"), (1.82, "red3"), (1.96, None)]
    for (y0, col), (y1, _) in zip(bands, bands[1:]):
        b.loft(col, [(y0, 0.235, 0.235), (y1, 0.235, 0.235)], n=10, caps=(y0 == 0, False))
    b.cyl("red1", 0.225, 0.225, 0.02, 0, 1.955, 0, n=10)
    for r, col in ((0.17, "brass1"), (0.11, "red2"), (0.05, "grey4")):
        b.ring(col, (0, 1.98, 0), r, 0.018, n=10, axis="y")
    for i in range(10):
        a = TAU * i / 10
        b.tube("grey5", (0.2 * math.sin(a), 1.95, 0.2 * math.cos(a)), (0.235 * math.sin(a), 2.0, 0.235 * math.cos(a)),
               0.014, n=3)


@prop
def crate(b):
    b.cube("wood3", 0.9, 0.72, 0.9, 0, 0.04, 0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.cube("wood5", 0.11, 0.8, 0.11, sx * 0.445, 0, sz * 0.445)
    for y in (0.04, 0.68):
        for s in (-1, 1):
            b.cube("wood4", 0.8, 0.11, 0.05, 0, y, s * 0.465)
            b.cube("wood4", 0.05, 0.11, 0.8, s * 0.465, y, 0)
    b.box("wood4", (0, 0.4, 0.462), (1.02, 0.09, 0.03), rot=(0, 0, 0.62))
    for x in (-0.3, 0.0, 0.3):
        b.cube("wood4", 0.26, 0.025, 0.86, x, 0.755, 0)
    b.cube("grey5", 0.26, 0.16, 0.012, 0.16, 0.16, 0.486)


@prop
def suitcase(b):
    b.cube("wood4", 1.1, 0.68, 0.36, 0, 0.02, 0)
    b.cube("wood3", 1.102, 0.05, 0.365, 0, 0.45, 0)
    for x in (-0.32, 0.32):
        b.cube("wood2", 0.1, 0.7, 0.385, x, 0.01, 0)
        b.cube("brass2", 0.12, 0.09, 0.02, x, 0.42, 0.195)
    for sx in (-1, 1):
        for y in (0.02, 0.59):
            b.cube("wood6", 0.13, 0.11, 0.4, sx * 0.49, y, 0)
    b.path("wood2", [(-0.15, 0.7, 0), (-0.11, 0.77, 0), (0.11, 0.77, 0), (0.15, 0.7, 0)], 0.03)
    b.box("red3", (0.06, 0.25, 0.186), (0.2, 0.14, 0.012), rot=(0, 0, 0.16))
    b.box("blue4", (-0.14, 0.33, 0.184), (0.15, 0.12, 0.012), rot=(0, 0, -0.2))


@prop
def briefcase(b):
    b.cube("wood2", 0.9, 0.52, 0.2, 0, 0.0, 0)
    b.cube("wood3", 0.86, 0.3, 0.02, 0, 0.21, 0.105)
    b.cube("wood2", 0.9, 0.05, 0.24, 0, 0.5, 0)
    for x in (-0.26, 0.26):
        b.cube("brass2", 0.09, 0.11, 0.02, x, 0.19, 0.12)
    b.path("wood1", [(-0.13, 0.53, 0), (-0.09, 0.625, 0), (0.09, 0.625, 0), (0.13, 0.53, 0)], 0.028)
    for sx in (-1, 1):
        b.cube("brass1", 0.08, 0.08, 0.23, sx * 0.41, 0.0, 0)


# -- bar, beer hall, cafe ----------------------------------------------------


@prop
def barCounter(b):
    w, d = 5.0, 1.1
    b.cube("wood1", 4.8, 0.16, 0.86, 0, 0, -0.06, omit="D")
    b.cube("wood2", 4.86, 1.62, 0.9, 0, 0.16, -0.05, omit="D")
    for i in range(5):
        raised_panel(b, "wood3", "wood2", -1.92 + i * 0.96, 0.34, 0.41, 0.8, 1.2)
    for i in range(6):
        b.cube("brass1", 0.07, 1.6, 0.05, -2.4 + i * 0.96, 0.17, 0.41)
    b.tube("brass2", (-2.45, 0.34, 0.51), (2.45, 0.34, 0.51), 0.035, n=6)
    for i in range(5):
        b.tube("brass0", (-2.2 + i * 1.1, 0.34, 0.51), (-2.2 + i * 1.1, 0.34, 0.4), 0.025, n=4)
    b.cube("wood3", 4.94, 0.05, 1.04, 0, 1.76, -0.02)
    b.cube("wood5", w, 0.09, d, 0, 1.81, 0)
    b.tube("red2", (-2.46, 1.79, 0.52), (2.46, 1.79, 0.52), 0.028, n=6)


@prop
def barStool(b):
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        s, c = math.sin(a), math.cos(a)
        b.tube("wood2", (0.39 * s, 0.01, 0.39 * c), (0.2 * s, 1.14, 0.2 * c), 0.04, n=5)
    b.ring("brass2", (0, 0.4, 0), 0.3, 0.025, n=12, axis="y")
    b.cyl("wood3", 0.27, 0.27, 0.07, 0, 1.12, 0, n=12)
    b.loft("red2", [(1.19, 0.31, 0.31), (1.26, 0.31, 0.31), (1.3, 0.24, 0.24)], n=12)
    b.stretch(1.1, 1.0, 1.1)


@prop
def bottle(b):
    b.cyl("green2", 0.11, 0.11, 0.4, 0, 0, 0, n=8)
    b.loft("green2", [(0.4, 0.11, 0.11), (0.48, 0.045, 0.045), (0.63, 0.038, 0.038)], n=8)
    b.cyl("red3", 0.05, 0.05, 0.07, 0, 0.63, 0, n=8)
    b.loft("grey5", [(0.12, 0.119, 0.119), (0.3, 0.119, 0.119)], n=8, caps=(False, False))
    b.loft("brass2", [(0.19, 0.121, 0.121), (0.235, 0.121, 0.121)], n=8, caps=(False, False))
    b.box("green4", (-0.055, 0.22, 0.102), (0.02, 0.36, 0.012), rot=(0, -0.4, 0))


@prop
def whiskyGlass(b):
    b.cyl("blue4", 0.074, 0.07, 0.035, 0, 0, 0, n=8)
    b.cyl("brass2", 0.078, 0.074, 0.06, 0, 0.035, 0, n=8)
    b.loft("blue5", [(0.095, 0.078, 0.078), (0.18, 0.09, 0.09)], n=8, caps=(False, False))
    b.box("light", (0.02, 0.1, 0.0), (0.055, 0.045, 0.055), rot=(0.4, 0.5, 0.2))


@prop
def beerMug(b):
    x = -0.04
    b.cyl("brass1", 0.095, 0.095, 0.02, x, 0, 0, n=10)
    b.cyl("brass2", 0.095, 0.095, 0.22, x, 0.02, 0, n=10)
    b.loft("blue5", [(0.24, 0.099, 0.099, x), (0.262, 0.099, 0.099, x)], n=10, caps=(False, False))
    b.loft("light", [(0.255, 0.1, 0.1, x), (0.29, 0.108, 0.108, x), (0.32, 0.06, 0.06, x)], n=10)
    for i in range(5):
        a = TAU * i / 5
        b.box("brass3", (x + 0.096 * math.sin(a), 0.13, 0.096 * math.cos(a)), (0.02, 0.19, 0.02))
    b.path("blue5", [(x + 0.09, 0.22, 0), (0.12, 0.19, 0), (0.12, 0.09, 0), (x + 0.09, 0.06, 0)], 0.022)


@prop
def cafeTable(b):
    for i in range(3):
        a = TAU * i / 3
        s, c = math.sin(a), math.cos(a)
        b.path("ink3", [(0.44 * s, 0.02, 0.44 * c), (0.2 * s, 0.1, 0.2 * c), (0.04 * s, 0.34, 0.04 * c)], 0.045)
    b.cyl("ink3", 0.055, 0.065, 1.04, 0, 0.26, 0, n=6)
    b.ball("brass1", (0, 0.72, 0), 0.095, n=8, m=4)
    b.cyl("brass1", 0.59, 0.57, 0.05, 0, 1.29, 0, n=14)
    b.cyl("grey5", 0.6, 0.6, 0.06, 0, 1.34, 0, n=14)


@prop
def cafeChair(b):
    for sx in (-1, 1):
        b.path("wood2", [(sx * 0.3, 0, 0.3), (sx * 0.26, 0.93, 0.26)], 0.04, n=5)
        b.path("wood2", [(sx * 0.31, 0, -0.31), (sx * 0.27, 0.93, -0.26), (sx * 0.27, 1.45, -0.3),
                         (sx * 0.17, 1.72, -0.32), (0, 1.76, -0.33)], 0.04, n=5)
    b.ring("wood2", (0, 0.45, 0), 0.34, 0.022, n=12, axis="y")
    b.cyl("wood4", 0.34, 0.34, 0.08, 0, 0.91, 0, n=12)
    b.cyl("wood5", 0.28, 0.28, 0.015, 0, 0.99, 0, n=12)
    b.ring("wood3", (0, 1.34, -0.3), 0.19, 0.03, n=12, axis="z")


@prop
def piano(b):
    w, h = 3.0, 2.2
    b.cube("ink2", 2.9, 2.06, 0.66, 0, 0, -0.27, omit="D")
    b.cube("ink3", w, 0.09, 0.76, 0, 2.06, -0.22)
    b.cube("ink3", 2.6, 0.62, 0.04, 0, 1.3, 0.08)
    for x in (-0.66, 0.66):
        b.cube("ink2", 1.1, 0.46, 0.03, x, 1.38, 0.11)
    b.box("grey6", (0.05, 1.65, 0.16), (0.56, 0.4, 0.02), rot=(-0.14, 0, 0))
    for i in range(3):
        b.box("grey3", (0.05, 1.56 + i * 0.09, 0.175 - i * 0.013), (0.44, 0.015, 0.015), rot=(-0.14, 0, 0))
    b.cube("ink3", 2.9, 0.14, 0.54, 0, 0.94, 0.3)
    b.cube("grey6", 2.66, 0.045, 0.34, 0, 1.08, 0.38)
    for i in range(30):
        if i % 7 not in (2, 6):
            b.cube("ink1", 0.05, 0.045, 0.2, -1.245 + i * 0.087, 1.11, 0.31)
    for sx in (-1, 1):
        b.cube("ink3", 0.12, 0.28, 0.56, sx * 1.39, 0.94, 0.31)
        b.loft("ink3", [(0, 0.07, 0.07, sx * 1.36, 0.5), (0.12, 0.09, 0.09, sx * 1.36, 0.5),
                        (0.94, 0.06, 0.06, sx * 1.36, 0.5)], n=6)
        b.cube("brass2", 0.05, 0.14, 0.05, sx * 1.2, 1.62, 0.14)
        b.cube("glow:skin1:2.0", 0.05, 0.08, 0.05, sx * 1.2, 1.78, 0.16)
    b.cube("ink2", 2.6, 0.12, 0.5, 0, 0.0, 0.0)
    for x in (-0.1, 0.1):
        b.cube("brass2", 0.08, 0.05, 0.2, x, 0.1, 0.33)


@prop
def palmPot(b):
    b.loft("wood5", [(0, 0.27, 0.27), (0.55, 0.39, 0.39), (0.62, 0.4, 0.4)], n=10)
    b.loft("wood6", [(0.58, 0.43, 0.43), (0.68, 0.43, 0.43)], n=10)
    b.cyl("wood1", 0.37, 0.37, 0.02, 0, 0.68, 0, n=10)
    y, x = 0.68, 0.0
    for i in range(5):
        b.cyl("wood4" if i % 2 else "wood3", 0.085 - i * 0.006, 0.1 - i * 0.006, 0.24, x, y, 0, n=6)
        y += 0.23
        x += 0.012
    rnd = random.Random(12)
    for i in range(10):
        a = TAU * i / 10 + rnd.uniform(-0.2, 0.2)
        s, c = math.sin(a), math.cos(a)
        lift = 2.55 + (i % 3) * 0.09
        reach = 0.74 - (i % 3) * 0.1
        col = ("green3", "green4", "green5")[i % 3]
        mid = (x + s * reach * 0.55, lift, c * reach * 0.55)
        tip = (x + s * reach, lift - 0.5 + (i % 3) * 0.12, c * reach)
        side = (c * 0.17, 0, -s * 0.17)
        for p0, p1, w0, w1 in (((x, 1.82, 0), mid, 0.3, 1.0), (mid, tip, 1.0, 0.05)):
            quad = [tuple(p0[k] - side[k] * w0 for k in range(3)), tuple(p0[k] + side[k] * w0 for k in range(3)),
                    tuple(p1[k] + side[k] * w1 for k in range(3)), tuple(p1[k] - side[k] * w1 for k in range(3))]
            b.mesh("ds:" + col, quad, [(0, 1, 2, 3)])
        b.path("green2", [(x, 1.82, 0), mid, tip], 0.022, n=3)
    b.tube("green4", (x, 1.8, 0), (x + 0.02, 2.8, 0.0), 0.05, 0.01, n=4)


# -- Tokyo -------------------------------------------------------------------


@prop
def bonsai(b):
    b.cube("blue1", 0.82, 0.16, 0.52, 0, 0.04, 0)
    b.cube("blue2", 0.9, 0.045, 0.6, 0, 0.18, 0)
    for sx in (-1, 1):
        b.cube("blue0", 0.14, 0.04, 0.5, sx * 0.28, 0, 0)
    b.cube("wood1", 0.8, 0.02, 0.5, 0, 0.215, 0)
    b.path("wood4", [(0.12, 0.22, 0), (0.05, 0.36, 0.02), (-0.14, 0.46, 0), (-0.06, 0.62, -0.02),
                     (0.08, 0.68, 0)], 0.055, n=5)
    b.path("wood3", [(-0.12, 0.46, 0), (-0.3, 0.5, 0.04)], 0.028)
    for x, y, z, r, col in ((-0.28, 0.54, 0.04, 0.17, "green2"), (0.12, 0.72, 0.0, 0.2, "green3"),
                            (0.3, 0.55, -0.04, 0.14, "green2"), (-0.05, 0.74, -0.06, 0.14, "green4")):
        b.ball(col, (x, y, z), (r, min(r * 0.5, 0.8 - y), r * 0.85), n=7, m=4)
    b.ball("grey3", (-0.24, 0.25, 0.14), (0.09, 0.05, 0.07), n=6, m=3)


@prop
def shojiScreen(b):
    for i in range(3):
        cx = -1.0 + i * 1.0
        b.push(cx, 0, 0)
        b.cube("grey5", 0.92, 3.3, 0.03, 0, 0.22, 0)
        for x in (-0.47, 0.47):
            b.cube("wood2", 0.06, 3.6, 0.09, x, 0, 0)
        for y in (0.14, 0.84, 3.52):
            b.cube("wood2", 0.9, 0.08, 0.08, 0, y, 0)
        b.cube("wood4", 0.88, 0.62, 0.05, 0, 0.22, 0)
        b.cube("wood3", 0.07, 2.6, 0.055, 0, 0.92, 0)
        for y in (1.72, 2.62):
            b.cube("wood3", 0.88, 0.07, 0.055, 0, y, 0)
        b.pop()
    for x in (-1.3, 1.3):
        b.cube("wood2", 0.2, 0.09, 0.2, x, 0, 0)


@prop
def lowTable(b):
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.taper("ink2", 0, 0.46, 0.14, 0.14, 0.19, 0.19, x0=sx * 0.82, z0=sz * 0.44)
    b.cube("wood1", 1.84, 0.1, 1.04, 0, 0.42, 0)
    b.cube("wood2", 2.0, 0.08, 1.2, 0, 0.52, 0)
    b.cube("red2", 0.5, 0.008, 1.2, 0.0, 0.595, 0)


@prop
def floorCushion(b):
    # a four-sided loft reaches only 0.855 of its radius
    k = 1.0 / math.sin(math.pi / 4) ** 0.45
    rings = [(0, 0.41), (0.04, 0.45), (0.13, 0.45), (0.19, 0.36), (0.2, 0.08)]
    b.loft("dusk0", [(y, r * k, r * k) for y, r in rings], n=4, sq=0.45)
    b.loft("dusk1", [(y, 0.452 * k, 0.452 * k) for y in (0.07, 0.1)], n=4, sq=0.45, caps=(False, False))
    b.box("brass2", (0, 0.19, 0), (0.09, 0.03, 0.09))


# -- court -------------------------------------------------------------------


@prop
def judgeBench(b):
    w, d = 5.0, 1.6
    b.cube("wood1", 4.9, 0.14, 1.5, 0, 0, 0, omit="D")
    # front and returns; the back stays open for the chair
    b.cube("wood3", 4.64, 1.86, 0.2, 0, 0.14, 0.58)
    for sx in (-1, 1):
        b.cube("wood3", 0.2, 1.86, 1.2, sx * 2.22, 0.14, -0.08)
        b.cube("wood2", 0.32, 2.34, 0.32, sx * 2.34, 0.0, 0.62)
        b.cube("wood4", 0.3, 0.07, 0.3, sx * 2.34, 2.34, 0.62)
        b.ball("brass3", (sx * 2.34, 2.5, 0.62), 0.1, n=8, m=4)
    for x in (-1.62, 1.62):
        raised_panel(b, "wood4", "wood3", x, 0.34, 0.69, 0.9, 1.4)
    raised_panel(b, "wood5", "wood4", 0, 0.3, 0.72, 1.7, 1.5)
    b.tube("brass2", (0, 1.06, 0.74), (0, 1.06, 0.79), 0.3, n=10)
    b.tube("red3", (0, 1.06, 0.79), (0, 1.06, 0.8), 0.18, n=8)
    b.cube("wood4", w - 0.2, 0.1, 0.5, 0, 2.0, 0.52)
    b.cube("wood5", w - 0.24, 0.035, 0.08, 0, 2.1, 0.76)
    for sx in (-1, 1):
        b.cube("wood4", 0.42, 0.1, 1.1, sx * 2.22, 2.0, -0.18)
    b.cube("green2", 1.2, 0.012, 0.36, 0, 2.1, 0.46)


@prop
def witnessStand(b):
    w, d = 1.6, 1.4
    b.cube("wood2", w, 0.12, d, 0, 0, 0, omit="D")
    b.cube("wood3", 1.46, 1.46, 0.1, 0, 0.12, 0.61)
    raised_panel(b, "wood4", "wood3", 0, 0.34, 0.66, 1.1, 1.0)
    for sx in (-1, 1):
        b.cube("wood3", 0.1, 1.46, 0.9, sx * 0.7, 0.12, 0.2)
        b.cube("wood2", 0.14, 1.66, 0.14, sx * 0.72, 0.12, 0.62)
        b.cube("wood2", 0.12, 1.5, 0.12, sx * 0.72, 0.12, -0.62)
        b.ball("brass2", (sx * 0.72, 1.73, 0.62), 0.07, n=6, m=4)
        b.tube("wood4", (sx * 0.72, 1.58, -0.62), (sx * 0.72, 1.62, 0.62), 0.055, n=6)
    b.cube("wood5", 1.58, 0.1, 0.2, 0, 1.58, 0.6)


@prop
def courtBench(b):
    for x in (-1.72, 0.0, 1.72):
        b.cube("wood2", 0.14, 0.92, 0.66, x, 0, 0.04, omit="D")
    for sx in (-1, 1):
        b.cube("wood2", 0.12, 1.56, 0.14, sx * 1.74, 0, -0.34)
        b.cube("wood3", 0.12, 0.08, 0.8, sx * 1.74, 1.26, 0.05)
        b.cube("wood3", 0.1, 0.34, 0.1, sx * 1.74, 0.92, 0.36)
    b.cube("wood4", 3.48, 0.09, 0.76, 0, 0.9, 0.05)
    b.cube("wood5", 3.5, 0.04, 0.08, 0, 0.93, 0.41)
    b.cube("wood3", 3.4, 0.07, 0.07, 0, 0.3, 0.0)
    b.box("wood4", (0, 1.28, -0.34), (3.5, 0.2, 0.08), rot=(-0.08, 0, 0))
    b.box("wood4", (0, 1.53, -0.37), (3.6, 0.14, 0.1), rot=(-0.08, 0, 0))
    b.box("wood1", (0, 1.11, -0.32), (3.4, 0.07, 0.05))


@prop
def gavel(b):
    b.cyl("wood2", 0.115, 0.125, 0.045, -0.12, 0, 0, n=10)
    b.cyl("wood4", 0.1, 0.1, 0.015, -0.12, 0.045, 0, n=10)
    b.tube("wood4", (-0.12, 0.13, -0.11), (-0.12, 0.13, 0.11), 0.07, n=8)
    for z in (-0.06, 0.06):
        b.tube("brass2", (-0.12, 0.13, z - 0.015), (-0.12, 0.13, z + 0.015), 0.074, n=8)
    b.tube("wood5", (-0.12, 0.13, 0), (0.25, 0.04, 0), 0.026, 0.032, n=6)


@prop
def lectern(b):
    b.cube("wood2", 0.8, 0.1, 0.62, 0, 0, 0, omit="D")
    b.taper("wood3", 0.1, 1.5, 0.52, 0.34, 0.6, 0.4)
    raised_panel(b, "wood4", "wood3", 0, 0.32, 0.19, 0.4, 0.96)
    b.cube("brass1", 0.66, 0.05, 0.46, 0, 1.47, 0)
    b.hexa("wood4", [(-0.45, 1.52, 0.35), (0.45, 1.52, 0.35), (0.45, 1.52, -0.35), (-0.45, 1.52, -0.35)],
           [(-0.45, 1.62, 0.35), (0.45, 1.62, 0.35), (0.45, 1.84, -0.35), (-0.45, 1.84, -0.35)])
    b.cube("wood5", 0.9, 0.08, 0.05, 0, 1.6, 0.325)
    b.box("grey6", (0, 1.745, 0.0), (0.5, 0.015, 0.42), rot=(0.305, 0, 0))
    b.tube("ink2", (0.33, 1.77, -0.22), (0.3, 1.89, -0.04), 0.014, n=4)
    b.ball("ink1", (0.3, 1.89, -0.04), 0.035, n=6, m=3)


# -- street ------------------------------------------------------------------


@prop
def lamppost(b):
    b.loft("ink3", [(0, 0.3, 0.3), (0.14, 0.29, 0.29), (0.32, 0.17, 0.17), (0.9, 0.13, 0.13)], n=8)
    b.loft("ink4", [(0.9, 0.16, 0.16), (0.99, 0.16, 0.16)], n=8)
    b.cyl("ink3", 0.065, 0.11, 3.1, 0, 0.99, 0, n=8)
    b.loft("ink4", [(2.6, 0.11, 0.11), (2.68, 0.11, 0.11)], n=8)
    b.tube("ink3", (-0.26, 3.86, 0), (0.26, 3.86, 0), 0.03, n=4)
    b.loft("brass0", [(4.05, 0.09, 0.09), (4.18, 0.17, 0.17)], n=4)
    b.loft("glow:skin0:2.2", [(4.18, 0.155, 0.155), (4.64, 0.25, 0.25)], n=4, caps=(False, False))
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.tube("ink3", (sx * 0.112, 4.18, sz * 0.112), (sx * 0.178, 4.64, sz * 0.178), 0.026, n=4)
    b.loft("ink3", [(4.63, 0.42, 0.42), (4.68, 0.4, 0.4), (4.85, 0.12, 0.12)], n=4)
    b.ball("ink4", (0, 4.91, 0), (0.07, 0.09, 0.07), n=6, m=4)


@prop
def bicycle(b):
    r = 0.47
    for x in (-0.62, 0.62):
        wheel(b, x, r, 0, r)
        b.ring("grey3", (x, r, 0), r + 0.045, 0.022, n=14, axis="z", a0=0.35, a1=2.6)
    seat, crank, head = (-0.27, 1.14, 0), (-0.08, 0.45, 0), (0.42, 1.1, 0)
    rear, front = (-0.62, r, 0), (0.62, r, 0)
    for p, q in ((rear, crank), (crank, seat), (seat, head), (crank, head), (rear, seat), (head, front)):
        b.tube("green4", p, q, 0.032, n=5)
    b.tube("grey4", head, (0.36, 1.38, 0), 0.026, n=5)
    b.path("grey4", [(0.28, 1.45, -0.24), (0.36, 1.39, -0.16), (0.36, 1.39, 0.16), (0.28, 1.45, 0.24)], 0.028)
    for z in (-0.23, 0.23):
        b.box("wood2", (0.28, 1.46, z), (0.1, 0.07, 0.06))
    b.box("wood3", (-0.3, 1.2, 0), (0.34, 0.08, 0.14))
    b.ring("grey2", crank, 0.13, 0.022, n=10, axis="z")
    for z, dy in ((0.13, -0.15), (-0.13, 0.15)):
        b.tube("grey2", (crank[0], crank[1], z * 0.6), (crank[0] + 0.04, crank[1] + dy, z), 0.022, n=4)
        b.box("ink2", (crank[0] + 0.04, crank[1] + dy, z * 1.25), (0.14, 0.05, 0.1))
    b.box("brass2", (0.5, 1.15, 0), (0.1, 0.11, 0.11))
    b.box("glow:skin1:1.6", (0.555, 1.15, 0), (0.02, 0.08, 0.08))
    # carrier and wire basket
    b.cube("grey2", 0.4, 0.03, 0.2, -0.72, 1.0, 0)
    b.tube("grey2", (-0.82, 1.0, 0), rear, 0.018, n=4)
    for y in (1.03, 1.2):
        b.path("wood6", [(-0.92, y, -0.13), (-0.56, y, -0.13), (-0.56, y, 0.13), (-0.92, y, 0.13),
                         (-0.92, y, -0.13)], 0.02)
    for x in (-0.92, -0.74, -0.56):
        for z in (-0.13, 0.13):
            b.tube("wood5", (x, 1.0, z), (x, 1.21, z), 0.016, n=3)


@prop
def car(b):
    """A mid-2000s saloon, side on, nose toward +x."""
    body, hw = "blue1", 1.02

    def slab(mat, pts, half):
        b.prism(mat, pts, -half, half, omit_back=False)

    slab(body, [(-2.22, 0.42), (-1.9, 0.34), (1.9, 0.34), (2.26, 0.46), (2.3, 0.72), (2.14, 0.94), (1.15, 1.08),
                (-1.42, 1.14), (-2.2, 1.05), (-2.3, 0.74)], hw)
    slab("blue2", [(-1.45, 1.08), (1.2, 1.04), (0.52, 1.8), (0.28, 1.88), (-0.62, 1.9), (-0.92, 1.8)], hw - 0.12)
    # glass: side lights, windscreen and rear window
    for z in (-hw + 0.1, hw - 0.1):
        b.prism("ink3", [(-1.22, 1.17), (-0.34, 1.15), (-0.34, 1.76), (-0.82, 1.73)], z - 0.012, z + 0.012,
                omit_back=False)
        b.prism("ink3", [(-0.22, 1.15), (0.98, 1.12), (0.42, 1.73), (-0.22, 1.76)], z - 0.012, z + 0.012,
                omit_back=False)
        b.box("blue4", (0.2, 1.45, z * 1.02), (0.07, 0.62, 0.012), rot=(0, 0, -0.65))
    b.box("ink3", (0.875, 1.425, 0), (0.035, 0.96, 1.66), rot=(0, 0, 0.72))
    b.box("ink3", (-1.205, 1.45, 0), (0.035, 0.76, 1.66), rot=(0, 0, -0.64))
    for x in (-1.45, 1.42):
        for z in (-hw, hw):
            s = 1 if z > 0 else -1
            b.tube("ink2", (x, 0.47, z - s * 0.3), (x, 0.47, z + s * 0.012), 0.47, n=12)
            b.tube("ink1", (x, 0.43, z - s * 0.16), (x, 0.43, z + s * 0.08), 0.43, n=12)
            b.tube("grey4", (x, 0.43, z + s * 0.07), (x, 0.43, z + s * 0.09), 0.24, n=10)
            b.tube("grey2", (x, 0.43, z + s * 0.085), (x, 0.43, z + s * 0.098), 0.09, n=6)
    for z in (-hw - 0.004, hw + 0.004):
        s = 1 if z > 0 else -1
        for x in (-0.3, 0.92):
            b.box("ink4", (x, 0.76, z), (0.03, 0.66, 0.008))
        for x in (-0.62, 0.55):
            b.box("grey5", (x, 0.98, z + s * 0.012), (0.19, 0.055, 0.03))
        b.box("grey2", (0.0, 0.62, z + s * 0.012), (1.66, 0.07, 0.03))
        b.box(body, (1.12, 1.19, s * (hw + 0.02)), (0.16, 0.12, 0.12))
    for x, sgn in ((2.27, 1), (-2.27, -1)):
        b.box("grey1", (x, 0.5, 0), (0.06, 0.18, 2.08))
        b.box("grey6", (x + sgn * 0.03, 0.56, 0), (0.02, 0.11, 0.5))
    for z in (-0.72, 0.72):
        b.box("light", (2.25, 0.8, z), (0.08, 0.14, 0.34))
        b.box("red4", (-2.27, 0.86, z), (0.07, 0.16, 0.34))
    b.box("ink2", (2.3, 0.77, 0), (0.02, 0.16, 0.7))


@prop
def fountain(b):
    b.loft("grey2", [(0, 1.5, 1.5), (0.14, 1.48, 1.48)], n=8)
    b.loft("grey3", [(0.14, 1.34, 1.34), (0.62, 1.38, 1.38)], n=8, caps=(False, False))
    b.loft("grey2", [(0.14, 1.18, 1.18), (0.62, 1.18, 1.18)], n=8, caps=(False, False))
    n = 8
    for i in range(n):
        a0, a1 = math.pi / n + TAU * i / n, math.pi / n + TAU * (i + 1) / n

        def p(r, a, y):
            return (r * math.sin(a), y, r * math.cos(a))

        b.hexa("grey4", [p(1.45, a0, 0.6), p(1.45, a1, 0.6), p(1.12, a1, 0.6), p(1.12, a0, 0.6)],
               [p(1.45, a0, 0.74), p(1.45, a1, 0.74), p(1.12, a1, 0.74), p(1.12, a0, 0.74)])
    b.cyl("blue2", 1.18, 1.18, 0.02, 0, 0.53, 0, n=8)
    for r in (0.5, 0.85):
        b.ring("blue3", (0, 0.56, 0), r, 0.014, n=16, axis="y", sides=3)
    b.loft("grey3", [(0.14, 0.3, 0.3), (0.7, 0.16, 0.16), (1.05, 0.13, 0.13)], n=8)
    b.loft("grey4", [(1.05, 0.16, 0.16), (1.2, 0.56, 0.56), (1.3, 0.56, 0.56)], n=8, caps=(True, False))
    b.cyl("blue3", 0.5, 0.5, 0.02, 0, 1.25, 0, n=8)
    b.cyl("grey3", 0.06, 0.09, 0.2, 0, 1.25, 0, n=6)
    b.ball("grey5", (0, 1.52, 0), 0.08, n=6, m=4)
    for i in range(6):
        a = TAU * i / 6
        s, c = math.sin(a), math.cos(a)
        b.path("blue4", [(0.52 * s, 1.29, 0.52 * c), (0.68 * s, 1.12, 0.68 * c), (0.75 * s, 0.6, 0.75 * c)], 0.02, n=3)
    b.stretch(1.082, 1.0, 1.082)


@prop
def ironGate(b):
    for sx in (-1, 1):
        b.cube("grey2", 0.2, 3.05, 0.2, sx * 1.5, 0, 0, omit="D")
        b.cube("grey3", 0.2, 0.08, 0.2, sx * 1.5, 3.05, 0)
        b.ball("grey3", (sx * 1.5, 3.2, 0), 0.09, n=6, m=4)
    for y in (0.22, 0.85, 2.5):
        b.cube("ink4", 2.8, 0.09, 0.08, 0, y, 0)
    for i in range(13):
        x = -1.26 + i * 0.21
        arch = 2.62 + 0.62 * math.cos(x / 1.5 * math.pi / 2)
        b.cube("ink4", 0.05, arch - 0.1, 0.05, x, 0.1, 0)
        b.loft("brass1", [(arch, 0.05, 0.035, x, 0), (arch + 0.1, 0, 0, x, 0)], n=4)
    for sx in (-1, 1):
        for x in (0.42, 0.98):
            b.ring("ink4", (sx * x, 0.54, 0), 0.19, 0.025, n=10, axis="z")
    b.cube("ink3", 0.08, 2.4, 0.09, 0, 0.1, 0)
    b.box("brass2", (0.13, 1.45, 0.06), (0.16, 0.22, 0.06))
    b.box("ink1", (0.13, 1.43, 0.095), (0.04, 0.07, 0.01))


# -- small things ------------------------------------------------------------


@prop
def flashlight(b):
    b.tube("ink4", (-0.25, 0.055, 0), (0.12, 0.055, 0), 0.052, n=8)
    b.tube("grey3", (0.12, 0.055, 0), (0.24, 0.07, 0), 0.058, 0.074, n=8)
    b.tube("glow:light:2.0", (0.235, 0.07, 0), (0.25, 0.07, 0), 0.058, n=8)
    for x in (-0.16, -0.1, -0.04):
        b.tube("grey1", (x, 0.055, 0), (x + 0.025, 0.055, 0), 0.058, n=8)
    b.box("red4", (0.05, 0.115, 0), (0.07, 0.025, 0.04))


@prop
def candlestick(b):
    b.loft("brass1", [(0, 0.15, 0.15), (0.04, 0.14, 0.14), (0.08, 0.05, 0.05)], n=8)
    b.loft("brass2", [(0.08, 0.035, 0.035), (0.16, 0.07, 0.07), (0.22, 0.03, 0.03), (0.4, 0.045, 0.045),
                      (0.44, 0.08, 0.08), (0.47, 0.08, 0.08)], n=8)
    b.cyl("grey6", 0.042, 0.042, 0.23, 0, 0.47, 0, n=6)
    b.box("grey6", (0.035, 0.64, 0.02), (0.025, 0.09, 0.025))
    b.loft("glow:brass3:3", [(0.7, 0.012, 0.012), (0.735, 0.035, 0.035), (0.8, 0, 0)], n=6)


@prop
def globe(b):
    for i in range(3):
        a = TAU * i / 3
        s, c = math.sin(a), math.cos(a)
        b.path("wood2", [(0.42 * s, 0, 0.42 * c), (0.12 * s, 0.34, 0.12 * c)], 0.045, n=5)
    b.cyl("wood3", 0.05, 0.07, 0.24, 0, 0.3, 0, n=6)
    b.ring("brass2", (0, 0.91, 0), 0.43, 0.022, n=16, axis="z", a0=math.pi * 0.5, a1=math.pi * 1.62)
    b.tube("brass2", (0, 0.52, 0), (0, 0.6, 0), 0.04, n=6)
    b.ball("blue2", (0, 0.91, 0), 0.37, n=12, m=8)
    rnd = random.Random(23)
    for _ in range(26):
        lat, lon = rnd.uniform(-0.9, 0.95), rnd.uniform(0, TAU)
        p = (0.366 * math.cos(lat) * math.sin(lon), 0.91 + 0.366 * math.sin(lat), 0.366 * math.cos(lat) * math.cos(lon))
        b.box(rnd.choice(("green4", "green4", "brass2", "wood6")), p,
              (rnd.uniform(0.09, 0.19), rnd.uniform(0.07, 0.15), 0.03), rot=(-lat, lon, 0))
    b.ball("brass3", (0, 1.29, 0), 0.03, n=6, m=3)


@prop
def magnifier(b):
    b.ring("brass3", (-0.1, 0.03, 0), 0.075, 0.026, n=12, axis="y")
    b.cyl("blue4", 0.07, 0.07, 0.012, -0.1, 0.012, 0, n=12)
    b.box("light", (-0.125, 0.027, -0.02), (0.035, 0.008, 0.02))
    b.tube("brass1", (-0.02, 0.03, 0), (0.04, 0.03, 0), 0.022, n=6)
    b.tube("wood3", (0.04, 0.03, 0), (0.2, 0.03, 0), 0.028, 0.034, n=6)
    # spread the handle so the footprint reads at this scale
    for z in (-1, 1):
        b.box("brass2", (-0.1, 0.03, z * 0.088), (0.05, 0.045, 0.022))


@prop
def tripod(b):
    b.push(0, 0, -0.12)
    for i in range(3):
        a = TAU * i / 3
        s, c = math.sin(a), math.cos(a)
        b.tube("grey2", (0.66 * s, 0.01, 0.66 * c), (0.07 * s, 1.95, 0.07 * c), 0.032, n=5)
        b.box("ink2", (0.64 * s, 0.03, 0.64 * c), (0.09, 0.06, 0.09))
        b.tube("grey3", (0.3 * s, 1.0, 0.3 * c), (0, 0.95, 0), 0.016, n=3)
    b.cyl("grey3", 0.035, 0.035, 1.2, 0, 0.9, 0, n=6)
    b.cube("ink3", 0.16, 0.08, 0.16, 0, 1.98, 0)
    b.cube("ink4", 0.46, 0.27, 0.2, 0, 2.05, 0)
    b.cube("grey4", 0.48, 0.05, 0.21, 0, 2.3, 0)
    b.tube("ink2", (0.04, 2.19, 0.09), (0.04, 2.19, 0.25), 0.095, 0.085, n=10)
    b.tube("blue3", (0.04, 2.19, 0.25), (0.04, 2.19, 0.26), 0.06, n=8)
    b.cube("grey5", 0.15, 0.09, 0.14, -0.12, 2.31, 0)
    b.box("light", (-0.12, 2.355, 0.072), (0.11, 0.05, 0.01))
    b.pop()


# rows top to bottom, three cells wide
DIGITS = {
    1: ("010", "110", "010", "010", "111"),
    2: ("111", "001", "111", "100", "111"),
    3: ("111", "001", "111", "001", "111"),
    4: ("101", "101", "111", "001", "001"),
}


def marker(b, number):
    """A numbered tent. At scale 2 each cell of the number is a whole art pixel on screen."""
    for sz in (-1, 1):
        lo, hi = sz * 0.1, sz * 0.012
        face = [(-0.125, 0, lo), (0.125, 0, lo), (0.11, 0.3, hi), (-0.11, 0.3, hi)]
        b.mesh("ds:brass3", face, [(0, 1, 2, 3) if sz > 0 else (3, 2, 1, 0)])
    b.cube("brass3", 0.22, 0.02, 0.04, 0, 0.28, 0)
    w, h = 0.044, 0.054
    for row, line in enumerate(DIGITS[number]):
        for col, cell in enumerate(line):
            if cell == "1":
                y = 0.022 + (4 - row) * h + h / 2
                z = 0.1 - y / 0.3 * 0.088 + 0.008
                b.box("ink1", ((col - 1) * w, y, z), (w, h, 0.012), rot=(-0.285, 0, 0))


@prop
def evidenceMarker(b):
    marker(b, 1)


@prop
def evidenceMarker2(b):
    marker(b, 2)


@prop
def evidenceMarker3(b):
    marker(b, 3)


@prop
def evidenceMarker4(b):
    marker(b, 4)


def build():
    stats = {}
    for name, fn in MODELS.items():
        b = Builder()
        fn(b)
        emit(name, b)
        stats[name] = b.triangles()
    return stats


def check():
    """Print props whose bounds stray from PROP_SIZES (run inside Blender)."""
    import os
    import re

    import lib

    src = open(os.path.join(lib.ROOT, "src", "engine", "models.ts"), encoding="utf-8").read()
    sizes = {m[0]: tuple(float(v) for v in m[1:]) for m in
             re.findall(r"^\s+(\w+): \[([\d.]+), ([\d.]+), ([\d.]+)\],", src, re.M)}
    for name, size in sizes.items():
        if name not in MODELS:
            print("NOIR missing", name)
            continue
        b = Builder()
        MODELS[name](b)
        lo, hi = b.bounds()
        got = tuple(hi[i] - lo[i] for i in range(3))
        off = [i for i in range(3) if abs(got[i] - size[i]) > max(0.035, size[i] * 0.07)]
        centre = [(hi[i] + lo[i]) / 2 for i in (0, 2)]
        sunk = lo[1] < -0.03 or lo[1] > 0.12
        if off or sunk or abs(centre[0]) > size[0] * 0.12 or abs(centre[1]) > size[2] * 0.12:
            print("NOIR size", name, "want", size, "got", [round(v, 3) for v in got], "y0", round(lo[1], 3),
                  "centre", [round(c, 3) for c in centre])
