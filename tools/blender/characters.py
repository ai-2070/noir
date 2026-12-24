"""
Every person in the game, from one parameterised rig.

Rest pose: facing +Z, arms down, legs straight, joint empties unrotated (the
contract with engine/Actors.tsx). "L" limbs are at -x, as in the prototype.
The camera sees people at 16 px per unit from 56 degrees up, so identity comes
from silhouette, hat/hair and two or three blocks of colour.
"""

import math

from lib import TAU, Builder, emit, empty

# id -> spec. Every colour is a palette key.
BASE = dict(
    sex="m",
    hip=1.45,  # nominal leg length; see Rig for the clamp
    torso=1.13,  # hip to neck base: crown height is hip + torso + 0.52
    sx=0.47,  # shoulder pivot half-width
    chest=(0.46, 0.265),
    waist=(0.34, 0.215),
    belly=0.0,
    stoop=0.0,
    bulk=1.0,  # limb thickness
    skin="skin0",
    top="wood4",  # coat / jacket
    trim=None,  # lapels, collar, cuffs
    sleeve=None,
    forearm=None,  # bare forearms when rolled up
    hand=None,  # gloves
    shirt="grey5",
    tie=None,
    bow=None,
    open_front=True,  # lapels and a shirt V
    legs="ink3",
    shoes="ink1",
    vest=None,
    belt=None,
    buckle="brass2",
    buttons=None,
    collar_up=False,
    coat=None,  # (hem height, colour) of a long coat
    skirt=None,  # (hem height, colour)
    robe=None,  # (hem height, colour)
    apron=None,  # colour
    bib=True,
    scarf=None,
    hair=("short", "wood1"),
    brows=None,
    hat=None,  # (style, colour, band)
    glasses=None,
    beard=None,  # (style, colour)
    moustache=None,  # (style, colour)
    lips=None,
    sad=False,
    badge=None,
    epaulettes=None,
    keys=False,
    holster=None,
    pocket=None,
    braces=None,
    towel=None,
    lanyard=None,
    patches=None,
    check=None,  # second colour of a checked shirt
    pipe=False,
    face=(1.0, 1.0),  # (breadth, length) of the face
    nose=1.0,
    shawl=None,
    bag=None,  # a doctor's bag in the right hand
    tray=False,  # a tea carrier hanging from the right hand
    storm=None,  # (cloth, edge): a trench coat's storm flap over the shoulders
    cuff=None,  # strapped coat cuffs
    armor=None,  # (vest, stripe): a police stab vest with a reflective band
    small=None,  # (breadth, height, head): shrink the finished figure to a child
)


def spec(**kw):
    s = dict(BASE)
    s.update(kw)
    return s


FEMALE = dict(sex="f", hip=1.40, torso=1.06, sx=0.39, chest=(0.37, 0.24), waist=(0.27, 0.185), bulk=0.86)

# The head is a size up from life: at 16 px per unit a true-to-scale face is four
# pixels wide and nobody has eyes. Shoulders are drawn in a little to match.
HEAD = 1.13
SHOULDER = 0.93

# One step down each ramp. Sleeves take it, so an arm reads apart from the body.
SHADE = {
    "ink3": "ink2", "ink4": "ink3", "ink5": "ink4", "blue0": "ink3", "blue1": "blue0", "blue2": "blue1",
    "blue3": "blue2", "blue4": "blue3", "grey0": "ink4", "grey1": "grey0", "grey2": "grey1", "grey3": "grey2",
    "grey4": "grey3", "grey5": "grey4", "grey6": "grey5", "wood2": "wood1", "wood3": "wood2", "wood4": "wood3",
    "wood6": "wood5", "red2": "red1", "red3": "red2", "green2": "green1", "green3": "green2", "green4": "green3",
    "brass1": "brass0", "dusk0": "ink5", "dusk1": "dusk0",
}

PEOPLE = {
    # The lead, 2006: long tan coat, dark fedora tipped low. The one oxblood hat band
    # in the game, and the belt, flap and cuffs that draw lines across him side on.
    "detective": spec(
        top="wood6", trim="wood5", coat=(0.86, "wood6"), tie="red3", collar_up=True, epaulettes="wood4",
        sx=0.54, chest=(0.53, 0.35), waist=(0.45, 0.31), bulk=1.1, storm=("wood5", "wood3"), cuff="wood3",
        belt="wood3", buckle="brass2", sleeve="wood4",
        hat=("fedora", "grey0", "red2"), hair=("short", "wood1"), legs="ink4", shoes="wood1", buttons="wood2",
    ),
    # The same man in 2014: greyer, dark overcoat, hatless. His scarf keeps the oxblood.
    "defender": spec(
        top="grey2", trim="grey3", coat=(0.84, "grey2"), tie="blue1", scarf="red3", hair=("receding", "grey4"),
        sx=0.53, chest=(0.52, 0.34), waist=(0.45, 0.31), bulk=1.08, cuff="grey3",
        brows="grey2", beard=("stubble", "grey2"), legs="ink3", stoop=0.03, buttons="grey3", face=(0.97, 1.06),
    ),
    "chief": spec(
        top="wood3", trim="wood2", vest="brass1", chest=(0.54, 0.31), waist=(0.47, 0.30), belly=0.07, sx=0.52,
        bulk=1.12, tie="green3", legs="grey1", hair=("bald", "grey5"), brows="grey5", moustache=("walrus", "grey6"),
        shoes="wood2", pipe=True, pocket="grey6", skin="skin0", face=(1.1, 0.96), nose=1.25,
    ),
    "barath": spec(
        top="green3", trim="green2", chest=(0.50, 0.29), waist=(0.43, 0.28), belly=0.06, sx=0.49, bulk=1.08,
        shirt="blue4", tie=None, legs="grey1", hair=("bald", "wood2"), brows="wood2", moustache=("thick", "wood2"),
        belt="wood1", shoes="wood2", skin="skin0", buttons="green1", face=(1.08, 1.0),
    ),
    "weisz": spec(
        top="brass1", trim="brass0", torso=1.06, stoop=0.04, chest=(0.43, 0.25), waist=(0.36, 0.23), shirt="grey6",
        bow="red3", legs="grey1", hair=("bald", "grey4"), brows="grey5", beard=("short", "grey5"),
        glasses="brass2", shoes="wood2", buttons="wood2", patches="wood2", skin="skin1", face=(0.92, 1.04),
        nose=1.2,
    ),
    "marta": spec(
        **FEMALE, top="dusk0", trim="dusk1", coat=(0.82, "dusk0"), skirt=(0.50, "ink4"), legs="grey1",
        scarf="grey5", shirt="grey5", hair=("bun", "wood2"), brows="wood1", sad=True, lips="red3",
        shoes="ink2", belt="ink5", skin="skin1", face=(0.93, 1.03), nose=0.85,
    ),
    "cleaner": spec(
        **{**FEMALE, "hip": 1.30, "torso": 1.02, "chest": (0.45, 0.30), "waist": (0.40, 0.29), "bulk": 1.08},
        belly=0.04, stoop=0.07, top="blue2", trim="blue1", open_front=False, skirt=(0.52, "blue1"), legs="grey2",
        apron="grey4", forearm="skin0", hat=("headscarf", "red3", "red2"), hair=("tuft", "grey3"), brows="grey2",
        shoes="wood1", buttons="grey5", lips="red3", face=(1.08, 0.94),
    ),
    "neighbor": spec(
        top="blue3", trim="blue1", open_front=False, shirt="grey5", legs="wood3", hat=("flatcap", "green1", "green0"),
        hair=("short", "grey2"), brows="grey1", moustache=("thin", "grey2"), shoes="wood1", buttons="grey5",
        chest=(0.44, 0.255), belt="wood1",
    ),
    "policeman": spec(
        top="blue1", trim="blue0", shirt="blue4", tie="ink2", legs="blue0", belt="ink1", buckle="grey5",
        hat=("peaked", "blue1", "ink1"), badge="brass3", epaulettes="brass2", holster="ink2", hair=("short", "wood2"),
        sx=0.50, buttons="brass2", face=(0.94, 1.0),
    ),
    "sergeant": spec(
        top="blue1", trim="blue0", shirt="blue4", tie="ink2", legs="blue0", belt="ink1", buckle="grey5",
        hat=("peaked", "blue1", "ink1"), badge="brass3", epaulettes="brass2", holster="ink2", hair=("short", "grey2"),
        brows="grey2", sx=0.52, bulk=1.08, buttons="brass2", moustache=("walrus", "grey4"), face=(1.1, 1.0),
        belly=0.04,
    ),
    "coroner": spec(
        top="grey5", trim="grey4", coat=(0.78, "grey5"), shirt="blue4", tie="ink4", legs="ink4", hair=("short", "grey3"),
        brows="grey2", glasses="grey1", hand="blue4", badge="blue2", shoes="ink2", buttons="grey3", bag="wood2",
        face=(0.95, 1.05),
    ),
    "osman": spec(
        hip=1.38, torso=1.08, stoop=0.08, top="grey5", trim="grey4", vest="red2", open_front=False, skirt=(0.90, "grey5"),
        legs="ink5", shoes="wood4", hat=("skullcap", "green3", "green2"), hair=("fringe", "grey5"), brows="grey6",
        beard=("full", "grey6"), moustache=("thick", "grey6"), glasses="brass1", skin="wood7", sleeve="grey5",
        belt="brass1", belly=0.03, nose=1.3, face=(0.96, 1.04),
    ),
    "binder": spec(
        hip=1.40, torso=1.08, stoop=0.05, top="blue4", trim="blue3", open_front=False, forearm="wood7", skin="wood7",
        apron="wood4", legs="grey0", hair=("bald", "grey3"), brows="grey3", moustache=("thick", "grey3"),
        glasses="grey1", shoes="wood1", bulk=1.02, nose=1.15,
    ),
    "officer": spec(
        top="blue4", trim="blue3", open_front=False, forearm="wood7", skin="wood7", legs="blue0", belt="ink1",
        buckle="brass3", hat=("peaked", "blue0", "ink1"), badge="brass3", epaulettes="blue0", hair=("short", "ink2"),
        brows="ink2", moustache=("thick", "ink2"), holster="ink2", pocket="blue3", buttons="blue2", sx=0.49,
    ),
    "receptionist": spec(
        top="red3", trim="red2", skin="wood7", shirt="grey6", tie="ink2", legs="ink3", hair=("slick", "ink2"),
        brows="ink2", moustache=("thin", "ink2"), buttons="brass3", badge="brass3", torso=1.12, face=(0.94, 1.06),
        chest=(0.43, 0.25), waist=(0.31, 0.20),
    ),
    "oldclerk": spec(
        hip=1.34, torso=1.04, stoop=0.14, chest=(0.40, 0.24), waist=(0.33, 0.21), bulk=0.9, top="blue3",
        trim="blue2", open_front=False, robe=(0.20, "blue3"), legs="blue2", skin="wood6", shoes="wood4",
        hat=("tarboosh", "red3", "ink2"), hair=("fringe", "grey5"), brows="grey5", moustache=("walrus", "grey5"),
        buttons="blue1", face=(0.94, 1.0), nose=1.2,
    ),
    "aldana": spec(
        top="red2", trim="ink3", chest=(0.49, 0.29), waist=(0.40, 0.27), belly=0.05, skin="wood7", shirt="grey6",
        tie="brass2", legs="ink3", hair=("slick", "grey4"), brows="grey2", moustache=("thin", "grey2"), belt="ink3",
        buckle="red2", pocket="brass3", shoes="ink1", face=(1.06, 1.02),
    ),
    "bartender": spec(
        top="grey6", trim="grey5", vest="ink3", open_front=False, bow="ink1", legs="ink2", hair=("slick", "ink1"),
        brows="ink2", skin="skin0", chest=(0.43, 0.245), waist=(0.30, 0.19), apron="grey5", bib=False, buttons="grey3",
    ),
    "teaboy": spec(
        top="grey6", trim="grey5", vest="red2", open_front=False, legs="ink2", hair=("slick", "ink0"),
        brows="ink0", skin="skin1", chest=(0.40, 0.235), waist=(0.28, 0.18), apron="grey4", bib=False, tray=True,
        face=(0.92, 0.95), hip=1.38, torso=1.05,
    ),
    "ito": spec(
        hip=1.36, torso=1.07, sx=0.43, chest=(0.42, 0.245), waist=(0.32, 0.205), top="blue1", trim="blue2",
        shirt="grey6", tie="grey4", legs="blue0", hair=("parted", "ink1"), brows="ink2", glasses="grey4",
        pocket="grey6", skin="skin1", shoes="ink0", buttons="ink2", face=(1.02, 0.95),
    ),
    "sato": spec(
        hip=1.46, torso=1.09, sx=0.43, chest=(0.41, 0.24), waist=(0.30, 0.19), bulk=0.9, top="blue2", trim="blue1",
        shirt="grey6", tie="ink2", legs="blue1", hair=("parted", "ink0"), brows="ink0", skin="skin1", shoes="ink0",
        lanyard="red4", badge="grey6", buttons="ink2", belt="blue0", face=(0.95, 0.98),
    ),
    # people in the street: nobody in the case wears these faces
    "cabbie": spec(
        top="wood3", trim="wood2", shirt="blue4", legs="grey1", hat=("flatcap", "grey2", "grey1"), hair=("short", "ink1"),
        brows="ink1", moustache=("thick", "ink1"), chest=(0.49, 0.28), waist=(0.40, 0.26), belly=0.04, shoes="ink2",
    ),
    "florist": spec(
        **FEMALE, top="green2", trim="green3", shirt="grey5", skirt=(0.55, "wood3"), legs="grey2", apron="wood5",
        hat=("headscarf", "brass2", "brass1"), hair=("tuft", "wood3"), brows="wood2", lips="red3", shoes="wood1",
    ),
    "oldman": spec(
        top="grey4", trim="grey3", vest="wood3", open_front=False, legs="grey1", hair=("fringe", "grey5"),
        brows="grey4", moustache=("walrus", "grey6"), stoop=0.08, torso=1.07, hip=1.40, shoes="wood1",
    ),
    "townman": spec(
        top="blue1", trim="blue0", coat=(0.72, "blue1"), legs="ink4", hair=("parted", "wood2"), brows="wood1",
        scarf="grey3", shoes="ink1",
    ),
    "townwoman": spec(
        **FEMALE, top="red2", trim="red1", coat=(0.80, "red2"), legs="grey1", hair=("bob", "ink1"), brows="ink1",
        scarf="grey5", lips="red3", shoes="ink1",
    ),
    "youth": spec(
        hip=1.34, torso=1.02, sx=0.42, chest=(0.40, 0.23), waist=(0.29, 0.19), bulk=0.86, top="green3", trim="green2",
        shirt="grey6", legs="blue1", hair=("curly", "wood2"), brows="wood2", skin="skin1", shoes="grey5",
    ),
    "liaison": spec(
        **{**FEMALE, "hip": 1.46, "torso": 1.08}, top="blue2", trim="blue1", shirt="grey6", legs="blue1",
        hair=("bob", "wood6"), brows="wood3", lips="red4", lanyard="red4", badge="grey6", shoes="ink2",
        belt="blue0",
    ),
    "lawyer": spec(
        **{**FEMALE, "hip": 1.44, "torso": 1.06}, top="red2", trim="red3", shirt="grey6", legs="ink4",
        hair=("bun", "wood4"), brows="wood2", lips="red3", glasses="wood2", shoes="ink1", belt="ink2", skin="skin1",
    ),
    "prosecutor": spec(
        hip=1.54, torso=1.17, chest=(0.42, 0.24), waist=(0.30, 0.19), sx=0.44, bulk=0.92, top="ink5", trim="grey1",
        shirt="grey6", tie="red4", legs="ink4", hair=("slick", "ink2"), brows="ink2", glasses="grey1", skin="skin1",
        shoes="ink1", buttons="ink2", pocket="grey5", face=(0.9, 1.1), nose=1.15,
    ),
    "judge": spec(
        top="ink4", trim="ink5", open_front=False, robe=(0.24, "ink4"), legs="ink2", hair=("parted", "grey5"),
        brows="grey3", glasses="grey2", chest=(0.50, 0.30), waist=(0.40, 0.28), sx=0.50, shirt="grey6",
        bow="grey6", face=(1.02, 1.04),
    ),
    "juror": spec(
        **{**FEMALE, "hip": 1.36, "chest": (0.41, 0.27), "waist": (0.33, 0.23), "bulk": 0.95},
        top="green4", trim="green3", shirt="grey6", skirt=(0.62, "wood3"), legs="grey3", hair=("curly", "grey4"),
        brows="grey2", glasses="red3", lips="red3", shoes="wood2", buttons="grey5", face=(1.06, 0.95),
    ),
    "guard": spec(
        hip=1.50, torso=1.16, sx=0.54, chest=(0.56, 0.31), waist=(0.43, 0.28), bulk=1.18, top="green2", trim="green1",
        shirt="grey4", tie="ink1", legs="grey0", belt="ink1", buckle="grey5", hat=("peaked", "green1", "ink1"),
        badge="grey6", epaulettes="ink2", keys=True, holster="ink2", hair=("crop", "wood2"), brows="wood1",
        buttons="grey4", shoes="ink0", face=(1.1, 1.04),
    ),
    "caretaker": spec(
        top="red3", trim="red2", check="red1", open_front=False, vest="green2", chest=(0.47, 0.28),
        waist=(0.40, 0.27), belly=0.05, legs="wood2", belt="wood1", keys=True, hair=("bald", "grey2"),
        brows="grey1", moustache=("thick", "grey2"), glasses="grey1", shoes="wood1", nose=1.2,
    ),
    "pensioner": spec(
        **{**FEMALE, "hip": 1.32, "torso": 1.03, "chest": (0.43, 0.28), "waist": (0.36, 0.26)},
        stoop=0.08, top="dusk1", trim="dusk0", shirt="grey6", skirt=(0.56, "grey1"), legs="grey3",
        hair=("bun", "grey5"), brows="grey4", glasses="brass2", lips="red3", shoes="wood2", buttons="grey5",
        shawl="blue3", face=(1.04, 0.93),
    ),
    "barkeep": spec(
        hip=1.48, torso=1.16, sx=0.57, chest=(0.57, 0.34), waist=(0.53, 0.35), belly=0.08, bulk=1.2, top="grey5",
        trim="grey4", open_front=False, check="blue2", forearm="skin0", apron="grey6", legs="ink4", towel="red4",
        hair=("bald", "wood2"), brows="wood1", moustache=("walrus", "wood2"), skin="skin0", braces="red2",
        face=(1.14, 0.98), nose=1.2,
    ),
    # The tall European: narrow, long black coat, upturned collar, pale slicked hair, gloves, a green tie.
    "keller": spec(
        hip=1.62, torso=1.22, sx=0.45, chest=(0.43, 0.24), waist=(0.30, 0.19), bulk=0.94, top="ink3", trim="grey1",
        face=(0.88, 1.14), nose=1.2,
        coat=(0.56, "ink3"), collar_up=True, shirt="grey6", tie="green4", legs="ink2", hair=("slick", "brass3"),
        brows="brass1", skin="skin1", hand="ink1", shoes="ink0", belt=None, buttons="ink1", pocket="green4",
    ),
}

# Bodies that are not people of their own in the cast (engine/models.ts, ModelId).
PEOPLE.update({
    # a small boy in his winter things: bobble hat, padded jacket, mittens
    "child": spec(
        top="blue3", trim="blue2", open_front=False, legs="ink4", shoes="wood3", hair=("short", "wood4"),
        brows="wood3", skin="skin1", scarf="brass2", hand="red3", hat=("bobble", "red3", "grey6"),
        chest=(0.47, 0.33), waist=(0.43, 0.31), sx=0.47, bulk=1.16, nose=0.6, face=(1.08, 0.86),
        small=(0.63, 0.52, 0.87),
    ),
    # the young officer at the Shibuya police box: stab vest, white gloves
    "kobanOfficer": spec(
        hip=1.42, torso=1.07, sx=0.45, chest=(0.43, 0.26), waist=(0.33, 0.22), top="blue2", trim="blue1",
        shirt="grey6", tie="ink2", legs="blue0", belt="ink1", buckle="grey5", hand="grey6", shoes="ink0",
        hat=("peaked", "blue1", "ink1"), badge="brass3", hair=("short", "ink0"), brows="ink0", skin="skin1",
        armor=("blue0", "grey5"), holster="ink1", face=(0.95, 0.96),
    ),
})

N = 8  # torso cross-section sides; phase pi/8 gives a flat front


class Rig:
    def __init__(self, s):
        self.s = s
        # Actors.tsx sits everyone by dropping the hips a fixed 0.3, so hip height
        # stays in a narrow band and the torso carries the difference in height.
        self.hip = min(max(s["hip"], 1.41), 1.50)
        self.L = s["torso"] + s["hip"] - self.hip
        self.neck = self.hip + self.L
        self.sy = self.hip + 0.84 * self.L
        self.knee = self.hip * 0.55
        self.sx = s["sx"] * SHOULDER
        cx, cz = s["chest"]
        cx *= SHOULDER
        wx, wz = s["waist"]
        b = s["belly"]
        st = s["stoop"]
        L, h = self.L, self.hip
        # (y, rx, rz, x, z): the torso profile, hips to neck
        self.profile = [
            (h - 0.02, wx * 1.02, wz * 1.0, 0, 0),
            (h + 0.20 * L, wx + b * 0.5, wz + b * 0.7, 0, b * 0.6),
            (h + 0.45 * L, (wx + cx) / 2, (wz + cz) / 2 + b * 0.3, 0, b * 0.3 + st * 0.2),
            (h + 0.68 * L, cx, cz, 0, st * 0.5),
            (h + 0.87 * L, cx * 1.05, cz * 0.86, 0, st * 0.8),
            (h + 0.96 * L, cx * 0.66, cz * 0.66, 0, st * 0.9),
            (h + 1.01 * L, 0.13, 0.12, 0, st),
        ]
        self.parts = {
            j: Builder()
            for j in (
                "hips torso head upperArmL foreArmL upperArmR foreArmR thighL shinL thighR shinR tail".split()
            )
        }

    # surface of the torso front at height y
    def ring_at(self, y):
        p = self.profile
        if y <= p[0][0]:
            return p[0]
        for a, b in zip(p, p[1:]):
            if a[0] <= y <= b[0]:
                t = (y - a[0]) / (b[0] - a[0])
                return tuple(a[i] + (b[i] - a[i]) * t for i in range(5))
        return p[-1]

    def front(self, y):
        r = self.ring_at(y)
        return r[4] + r[2] * math.cos(math.pi / N) ** 0.82

    def strip(self, b, mat, stations, off=0.012, th=0.03):
        """A band lying on the torso front. stations: (y, x_left, x_right), rising."""
        for (y0, a0, b0), (y1, a1, b1) in zip(stations, stations[1:]):
            z0, z1 = self.front(y0) + off, self.front(y1) + off
            b.hexa(
                mat,
                [(a0, y0, z0), (b0, y0, z0), (b0, y0, z0 - th), (a0, y0, z0 - th)],
                [(a1, y1, z1), (b1, y1, z1), (b1, y1, z1 - th), (a1, y1, z1 - th)],
                omit="B",
            )

    def band(self, b, mat, y0, y1, grow=0.012):
        """A closed ring around the torso (belt, braces line, hem)."""
        rings = []
        for y in (y0, y1):
            r = self.ring_at(y)
            rings.append((y, r[1] + grow, r[2] + grow, r[3], r[4]))
        b.loft(mat, rings, n=N, sq=0.82, caps=(False, True))


def sleeve_of(s):
    return s["sleeve"] or SHADE.get(s["top"], s["top"])


def torso(r):
    s, b, L, h = r.s, r.parts["torso"], r.L, r.hip
    top = s["top"]
    trim = s["trim"] or top
    b.loft(top, r.profile, n=N, sq=0.82)
    neck = r.neck
    sh = r.sx
    # shoulder caps so a raised or splayed arm never shows a gap
    for side in (-1, 1):
        b.ball(sleeve_of(s), (side * (sh - 0.045), r.sy + 0.0, s["stoop"] * 0.7), (0.12, 0.11, 0.13), n=6, m=4)

    if s["check"]:
        for i in (-2, -1, 1, 2):
            x = i * s["chest"][0] * 0.2
            r.strip(b, s["check"], [(h + t * L, x - 0.022, x + 0.022) for t in (0.04, 0.2, 0.45, 0.68, 0.84)], off=0.008)
        for t in (0.32, 0.58, 0.78):
            r.band(b, s["check"], h + t * L, h + t * L + 0.045, grow=0.006)

    if s["vest"]:
        v = s["vest"]
        w = s["chest"][0]
        for side in (-1, 1):
            st = [(h + 0.06 * L, 0.0, 0.62), (h + 0.3 * L, 0.0, 0.62), (h + 0.55 * L, 0.035, 0.66),
                  (h + 0.72 * L, 0.13, 0.7), (h + 0.9 * L, 0.16, 0.56)]
            r.strip(b, v, [(y, *sorted((side * a * w, side * c * w))) for y, a, c in st], off=0.018)
        r.strip(b, s["shirt"], [(h + 0.55 * L, -0.03, 0.03), (h + 0.72 * L, -0.065, 0.065),
                                (h + 0.96 * L, -0.09, 0.09)], off=0.014)
        r.band(b, v, h + 0.02 * L, h + 0.09 * L, grow=0.02)
        for t in (0.14, 0.27, 0.40):
            b.box("brass3", (0, h + t * L, r.front(h + t * L) + 0.03), (0.06, 0.06, 0.03))

    if s["open_front"]:
        vb = h + 0.46 * L  # bottom of the V
        mid = h + 0.72 * L
        hi = h + 0.97 * L
        if not s["vest"]:
            r.strip(b, s["shirt"], [(vb, -0.015, 0.015), (mid, -0.09, 0.09), (hi, -0.11, 0.11)], off=0.014)
        for side in (-1, 1):
            st = [(vb - 0.02, 0.0, 0.06), (mid, 0.085, 0.20), (h + 0.86 * L, 0.11, 0.23), (hi, 0.085, 0.13)]
            r.strip(b, trim, [(y, *sorted((side * a, side * c))) for y, a, c in st], off=0.032, th=0.05)
    else:
        # a plain closed front with a placket
        r.strip(b, trim, [(h + t * L, -0.03, 0.03) for t in (0.04, 0.3, 0.55, 0.8, 0.94)], off=0.014)

    if s["tie"]:
        r.strip(b, s["tie"], [(h + 0.42 * L, -0.035, 0.035), (h + 0.60 * L, -0.052, 0.052),
                              (h + 0.86 * L, -0.028, 0.028), (h + 0.93 * L, -0.045, 0.045)], off=0.036, th=0.03)
    if s["bow"]:
        y = h + 0.93 * L
        z = r.front(y) + 0.045
        for x0, x1, h0, h1 in ((0.01, 0.12, 0.025, 0.055), (-0.12, -0.01, 0.055, 0.025)):
            b.hexa(
                s["bow"],
                [(x0, y - h0, z), (x1, y - h1, z), (x1, y - h1, z - 0.045), (x0, y - h0, z - 0.045)],
                [(x0, y + h0, z), (x1, y + h1, z), (x1, y + h1, z - 0.045), (x0, y + h0, z - 0.045)],
            )
        b.box(s["bow"], (0, y, z - 0.01), (0.05, 0.06, 0.05))

    if s["buttons"]:
        ts = (0.12, 0.27, 0.40) if s["open_front"] else (0.14, 0.34, 0.54, 0.74)
        for t in ts:
            y = h + t * L
            x = 0.07 if s["open_front"] else 0.0
            b.box(s["buttons"], (x, y, r.front(y) + 0.025), (0.055, 0.055, 0.03))
    if s["pocket"]:
        y = h + 0.70 * L
        x = -s["chest"][0] * 0.48
        b.box(s["pocket"], (x, y, r.front(y) + 0.022), (0.11, 0.06, 0.03), rot=(0, 0, 0.12))
    if s["badge"]:
        y = h + 0.72 * L
        x = s["chest"][0] * 0.5
        b.box(s["badge"], (x, y, r.front(y) + 0.045), (0.09, 0.11, 0.04))
    if s["epaulettes"]:
        for side in (-1, 1):
            b.box(s["epaulettes"], (side * (sh - 0.09), r.sy + 0.135, s["stoop"] * 0.7), (0.22, 0.05, 0.13),
                  rot=(0, 0, -side * 0.16))
    if s["belt"]:
        deep = 0.17 if s["storm"] else 0.15
        r.band(b, s["belt"], h + 0.06 * L, h + deep * L, grow=0.045 if s["storm"] else 0.028)
        y = h + 0.11 * L
        b.box(s["buckle"], (0, y, r.front(y) + (0.05 if s["storm"] else 0.035)), (0.11, 0.09, 0.03))
    if s["braces"]:
        for side in (-1, 1):
            st = [(h + t * L, *sorted((side * 0.15, side * 0.23))) for t in (0.02, 0.2, 0.45, 0.68, 0.87, 0.96)]
            r.strip(b, s["braces"], st, off=0.022)
    if s["storm"]:
        cloth, edge = s["storm"]
        for y0, y1, mat, grow in ((r.sy - 0.27, r.sy - 0.20, edge, 0.075), (r.sy - 0.20, r.sy + 0.12, cloth, 0.06)):
            rings = []
            for y in (y0, (y0 + y1) / 2, y1):
                ring = r.ring_at(y)
                rings.append((y, ring[1] + grow, ring[2] + grow, ring[3], ring[4]))
            b.arc(mat, rings, 1.75, TAU - 1.75, n=8, th=0.05, sq=0.82)
    if s["armor"]:
        vest, stripe = s["armor"]
        r.band(b, vest, h + 0.16 * L, h + 0.45 * L, grow=0.035)
        r.band(b, vest, h + 0.45 * L, h + 0.68 * L, grow=0.035)
        r.band(b, stripe, h + 0.68 * L, h + 0.76 * L, grow=0.04)
        r.band(b, vest, h + 0.76 * L, h + 0.84 * L, grow=0.03)
        # radio on the left shoulder, its lead down to the vest
        b.box("ink1", (-sh * 0.62, r.sy + 0.03, r.front(r.sy) + 0.06), (0.11, 0.16, 0.08))
        b.tube("ink0", (-sh * 0.62, r.sy - 0.04, r.front(r.sy) + 0.08), (-0.06, h + 0.62 * L, r.front(h + 0.62 * L) + 0.07),
               0.016, n=4)
    if s["collar_up"]:
        b.arc(trim, [(neck - 0.07, 0.19, 0.18, 0, s["stoop"]), (neck + 0.11, 0.235, 0.22, 0, s["stoop"] - 0.01)],
              0.75, TAU - 0.75, n=8, th=0.035)
    elif s["open_front"] or s["tie"] or s["bow"]:
        for side in (-1, 1):
            b.box(s["shirt"], (side * 0.07, neck - 0.01, s["stoop"] + 0.12), (0.1, 0.07, 0.06), rot=(0.3, side * 0.5, side * 0.5))
    else:
        b.loft(trim, [(neck - 0.04, 0.16, 0.15, 0, s["stoop"]), (neck + 0.035, 0.125, 0.12, 0, s["stoop"])], n=8,
               caps=(False, True))
    if s["shawl"]:
        sc = s["shawl"]
        st = s["stoop"]
        b.loft(sc, [(r.sy - 0.14, sh + 0.075, 0.33, 0, st * 0.7), (r.sy + 0.11, sh - 0.01, 0.24, 0, st * 0.8),
                    (neck + 0.03, 0.15, 0.14, 0, st)], n=10, caps=(False, True))
        r.strip(b, sc, [(h + 0.35 * L, -0.02, 0.02), (h + 0.62 * L, -0.2, 0.2), (r.sy - 0.1, -0.3, 0.3)], off=0.075)
    if s["scarf"]:
        sc = s["scarf"]
        b.loft(sc, [(neck - 0.08, 0.19, 0.18, 0, s["stoop"]), (neck + 0.05, 0.14, 0.135, 0, s["stoop"])], n=8)
        r.strip(b, sc, [(h + 0.42 * L, 0.05, 0.19), (h + 0.72 * L, 0.04, 0.18), (h + 0.93 * L, 0.01, 0.13)], off=0.055)
    if s["apron"] and s["bib"]:
        r.strip(b, s["apron"], [(h + 0.02 * L, -0.22, 0.22), (h + 0.2 * L, -0.21, 0.21), (h + 0.45 * L, -0.19, 0.19),
                                (h + 0.68 * L, -0.16, 0.16)], off=0.045)
        for side in (-1, 1):
            r.strip(b, s["apron"], [(y, *sorted((side * a, side * (a + 0.045)))) for y, a in
                                    ((h + 0.68 * L, 0.11), (h + 0.86 * L, 0.12), (h + 0.97 * L, 0.09))], off=0.03)
    if s["towel"]:
        x = -sh * 0.62
        b.box(s["towel"], (x, r.sy + 0.15, 0.02), (0.2, 0.06, 0.4))
        y = h + 0.68 * L
        b.box(s["towel"], (x, y, r.front(y) + 0.06), (0.19, 0.40, 0.05), rot=(-0.06, 0, 0))
    if s["lanyard"]:
        for side in (-1, 1):
            b.tube(s["lanyard"], (side * 0.09, neck - 0.04, r.front(neck - 0.04) + 0.04),
                   (0, h + 0.5 * L, r.front(h + 0.5 * L) + 0.07), 0.018, n=4)
        y = h + 0.46 * L
        b.box("grey6", (0, y, r.front(y) + 0.075), (0.11, 0.14, 0.03))
    if s["keys"]:
        y = h + 0.02
        x = s["waist"][0] * 0.8
        z = r.front(y) * 0.8 + 0.07
        b.path("brass3", [(x - 0.06, y, z), (x, y + 0.06, z), (x + 0.06, y, z), (x, y - 0.06, z), (x - 0.06, y, z)], 0.02)
        for i, dx in enumerate((-0.05, 0.0, 0.05)):
            b.box("brass2", (x + dx, y - 0.14 - 0.02 * i, z), (0.035, 0.16, 0.025), rot=(0, 0, dx * 3))
    if s["holster"]:
        x = s["waist"][0] + 0.06
        b.box(s["holster"], (x, h - 0.04, 0.02), (0.11, 0.26, 0.2), rot=(0, 0, 0.12))


def hips(r):
    s, b, h = r.s, r.parts["hips"], r.hip
    wx, wz = s["waist"]
    col = s["legs"] if not (s["skirt"] or s["robe"]) else (s["skirt"] or s["robe"])[1]
    b.loft(col, [(h - 0.22, wx * 0.72, wz * 0.75), (h - 0.08, wx * 0.99, wz * 0.98), (h + 0.06, wx * 0.99, wz * 0.99)],
           n=N, sq=0.82)


def tail(r):
    """The part below the waist that swings: coat skirts, skirts, robes, jacket hems, aprons."""
    s, b, h = r.s, r.parts["tail"], r.hip
    wx, wz = s["waist"]
    bl = s["belly"]
    top_y = h + 0.12 * r.L
    ring = r.ring_at(top_y)
    w0, d0, o0 = ring[1] + 0.008, ring[2] + 0.008, ring[4]
    hem = h - 0.04

    if s["skirt"]:
        hem, col = s["skirt"]
        b.loft(col, [(hem, wx + 0.17, wz + 0.13), ((hem + h) / 2, wx + 0.11, wz + 0.08), (h - 0.08, wx + 0.06, wz + 0.04),
                     (top_y, w0 - 0.006, d0 - 0.006, 0, o0)], n=10, caps=(True, True))
        b.loft(s["trim"] or col, [(hem - 0.01, wx + 0.176, wz + 0.136), (hem + 0.05, wx + 0.172, wz + 0.132)], n=10,
               caps=(False, False))
    if s["robe"]:
        hem, col = s["robe"]
        b.loft(col, [(hem, wx + 0.19, wz + 0.15), (0.8, wx + 0.12, wz + 0.09), (h - 0.06, wx + 0.06, wz + 0.04),
                     (top_y, w0, d0, 0, o0)], n=10)
        for side in (-1, 1):
            b.tube(s["trim"] or col, (side * 0.11, top_y, d0 + 0.02), (side * 0.2, hem + 0.02, wz + 0.15), 0.03, 0.04, n=4)
    if s["coat"] and s["sex"] == "m":
        drape(r, top_y, w0, d0, o0)
    elif s["coat"]:
        hem, col = s["coat"]
        flare = 0.19
        rings = []
        for t, gap in ((1.0, 0.62), (0.62, 0.40), (0.34, 0.20), (0.0, 0.04)):
            y = hem + (h - 0.06 - hem) * t
            g = flare * (1 - t)
            rings.append((y, wx + 0.06 + g, wz + 0.06 + g * 0.6, 0, 0, gap, TAU - gap))
        rings.append((top_y, w0, d0, 0, o0, 0.03, TAU - 0.03))
        b.arc(col, rings, 0, TAU, n=12, th=0.035, sq=0.9)
        trim = s["trim"] or col
        for side in (-1, 1):
            # front edges and pocket flaps
            y = h - 0.14
            b.box(trim, (side * (wx * 0.62), y, wz + 0.1), (0.18, 0.055, 0.05), rot=(-0.1, side * 0.45, 0))
    elif not (s["skirt"] or s["robe"]):
        # a short jacket or shirt hem over the trousers
        col = s["top"]
        b.loft(col, [(h - 0.2, wx + 0.035, wz + 0.035 + bl * 0.3), (top_y, w0, d0, 0, o0)], n=N, sq=0.82,
               caps=(True, False))
    if s["apron"]:
        col = s["apron"]
        low = 0.58
        z = lambda y: (wz + 0.075 + bl + (top_y - y) * 0.09)
        for y0, y1, w0a, w1a in ((low, h - 0.12, 0.27, 0.25), (h - 0.12, top_y, 0.25, 0.22)):
            b.hexa(col, [(-w0a, y0, z(y0)), (w0a, y0, z(y0)), (w0a, y0, z(y0) - 0.035), (-w0a, y0, z(y0) - 0.035)],
                   [(-w1a, y1, z(y1)), (w1a, y1, z(y1)), (w1a, y1, z(y1) - 0.035), (-w1a, y1, z(y1) - 0.035)])
        b.box(s["trim"] or col, (0, h - 0.06, z(h - 0.06) + 0.008), (0.3, 0.05, 0.02))


def drape(r, top_y, w0, d0, o0):
    """A man's long coat below the waist: straight sides, open over the trousers, a back vent."""
    s, b, h = r.s, r.parts["tail"], r.hip
    wx, wz = s["waist"]
    hem, col = s["coat"]
    trim = s["trim"] or col
    # (y, half-width, half-depth, half-angle of the front opening)
    steps = ((hem, wx + 0.045, wz + 0.085, 0.36), (hem + (h - hem) * 0.45, wx + 0.04, wz + 0.075, 0.30),
             (h - 0.06, wx + 0.035, wz + 0.05, 0.14))
    rings = [(y, rx, rz, 0, 0, gap, TAU - gap) for y, rx, rz, gap in steps]
    rings.append((top_y, w0, d0, 0, o0, 0.03, TAU - 0.03))
    b.arc(col, rings, 0, TAU, n=14, th=0.04, sq=0.72)
    b.box(trim, (0, (hem + h - 0.3) / 2, -(wz + 0.075)), (0.035, h - 0.3 - hem, 0.03), rot=(0.02, 0, 0))
    for side in (-1, 1):
        b.box(trim, (side * (wx * 0.66), h - 0.12, wz + 0.055), (0.17, 0.05, 0.04), rot=(0, side * 0.4, 0))
        if s["storm"]:
            # slanted welt pockets on the flanks, where the profile needs a line
            b.box("wood4", (side * (wx + 0.05), h - 0.2, 0.05), (0.04, 0.07, 0.26), rot=(0.5, 0, 0))
    if s["belt"]:
        # the loose end of the belt, tucked through and hanging
        b.box(s["belt"], (-wx * 0.42, h - 0.1, wz + 0.085), (0.075, 0.3, 0.035), rot=(-0.06, 0, -0.14))


def legs(r, side, tag):
    s, h, k = r.s, r.hip, r.knee
    x = side * (0.18 if s["sex"] == "m" else 0.14)
    w = s["bulk"]
    col = s["legs"]
    thigh = r.parts[f"thigh{tag}"]
    shin = r.parts[f"shin{tag}"]
    female_legs = s["sex"] == "f" and s["skirt"] is not None
    # a skirted lap takes the skirt colour, so a seated figure reads as one dress
    man = s["sex"] == "m"
    tcol = s["skirt"][1] if s["skirt"] else (s["robe"][1] if s["robe"] else col)
    thigh.loft(
        tcol,
        [
            (h + 0.11, 0.09 * w, 0.10 * w, x, 0),
            (h - 0.02, 0.163 * w, 0.175 * w, x, 0),
            (h - 0.30, 0.145 * w, 0.155 * w, x, 0),
            (k + 0.04, (0.13 if man else 0.115) * w, (0.14 if man else 0.125) * w, x, 0),
            (k - 0.09, 0.075 * w, 0.08 * w, x, 0),
        ],
        n=8,
        sq=0.85,
    )
    thin = 0.8 if female_legs else 1.0
    shin.loft(
        col,
        [
            (0.11 if man else 0.13, (0.122 if man else 0.082) * w * thin, (0.14 if man else 0.09) * w * thin, x, -0.01),
            (k - 0.32, 0.115 * w * thin, 0.125 * w * thin, x, -0.022),
            (k - 0.02, 0.113 * w, 0.118 * w, x, 0),
            (k + 0.09, 0.07 * w, 0.075 * w, x, 0),
        ],
        n=8,
        sq=0.85,
    )
    sh = s["shoes"]
    f = 0.9 if s["sex"] == "f" else 1.0
    hw = (0.135 if man else 0.115) * f * min(w, 1.05)
    # sole and heel, then a rounded upper with the toe lower than the ankle
    shin.cube(sh, hw * 2, 0.075, 0.13 * f, x, 0.0, -0.075)
    shin.prism_y("ink0", [(x - hw, 0.01), (x - hw, 0.24 * f), (x - hw * 0.62, 0.34 * f), (x + hw * 0.62, 0.34 * f),
                          (x + hw, 0.24 * f), (x + hw, 0.01)], 0.0, 0.04, bottom=True)
    shin.hexa(
        sh,
        [(x - hw, 0.04, 0.22 * f), (x + hw, 0.04, 0.22 * f), (x + hw, 0.07, -0.135), (x - hw, 0.07, -0.135)],
        [(x - hw * 0.85, 0.135, 0.19 * f), (x + hw * 0.85, 0.135, 0.19 * f), (x + hw * 0.85, 0.20, -0.115),
         (x - hw * 0.85, 0.20, -0.115)],
    )
    shin.hexa(
        sh,
        [(x - hw, 0.04, 0.33 * f), (x + hw, 0.04, 0.33 * f), (x + hw, 0.04, 0.22 * f), (x - hw, 0.04, 0.22 * f)],
        [(x - hw * 0.55, 0.095, 0.31 * f), (x + hw * 0.55, 0.095, 0.31 * f), (x + hw * 0.85, 0.135, 0.19 * f),
         (x - hw * 0.85, 0.135, 0.19 * f)],
        omit="B",
    )


SPLAY = 0.085  # how far the elbow hangs out from the shoulder: a pixel of daylight by the ribs


def arms(r, side, tag):
    s = r.s
    w = s["bulk"]
    sleeve = sleeve_of(s)
    trim = s["trim"] or sleeve
    upper = r.parts[f"upperArm{tag}"]
    fore = r.parts[f"foreArm{tag}"]
    sx, sy, z = side * r.sx, r.sy, s["stoop"] * 0.6
    ey = sy - 0.52
    ex = sx + side * (SPLAY * 0.6 if s["sex"] == "m" else SPLAY)
    wy = ey - 0.47
    wx = ex + side * 0.045
    upper.loft(
        sleeve,
        [
            (ey - 0.075, 0.062 * w, 0.065 * w, ex, z),
            (ey + 0.02, 0.102 * w, 0.107 * w, ex, z),
            (sy - 0.15, 0.115 * w, 0.135 * w, sx + side * 0.02, z),
            (sy + 0.02, 0.11 * w, 0.13 * w, sx, z),
            (sy + 0.095, 0.045 * w, 0.065 * w, sx - side * 0.035, z),
        ],
        n=8,
        sq=0.85,
    )
    bare = s["forearm"]
    if bare:
        upper.loft(trim, [(ey - 0.01, 0.118 * w, 0.122 * w, ex, z), (ey + 0.09, 0.118 * w, 0.122 * w, ex, z)], n=8)
        fore.loft(
            bare,
            [(wy, 0.063 * w, 0.063 * w, wx, z), (ey - 0.14, 0.095 * w, 0.095 * w, ex, z),
             (ey + 0.02, 0.082 * w, 0.085 * w, ex, z), (ey + 0.07, 0.05 * w, 0.05 * w, ex, z)],
            n=8,
        )
    else:
        fore.loft(
            sleeve,
            [
                (wy + 0.02, 0.087 * w, 0.09 * w, wx, z),
                (ey - 0.18, 0.102 * w, 0.108 * w, ex, z),
                (ey + 0.02, 0.103 * w, 0.108 * w, ex, z),
                (ey + 0.09, 0.058 * w, 0.062 * w, ex, z),
            ],
            n=8,
            sq=0.85,
        )
        if s["coat"] or s["open_front"]:
            deep = 0.15 if s["cuff"] else 0.13
            fore.loft(s["cuff"] or trim, [(wy + 0.06, 0.1 * w, 0.103 * w, wx, z), (wy + deep, 0.1 * w, 0.103 * w, wx, z)],
                      n=8, sq=0.85)
            fore.loft(s["shirt"], [(wy - 0.012, 0.068 * w, 0.072 * w, wx, z), (wy + 0.03, 0.068 * w, 0.072 * w, wx, z)],
                      n=8)
        if s["patches"]:
            fore.box(s["patches"], (ex, ey - 0.02, z - 0.1 * w), (0.13, 0.19, 0.04))
    hand = s["hand"] or s["skin"]
    hw = min(w, 1.12) * 1.2
    # palm, curled fingers and a thumb toward the front
    fore.taper(hand, wy - 0.12, wy + 0.01, 0.085 * hw, 0.135 * hw, 0.075 * hw, 0.10 * hw, x0=wx, z0=z + 0.012,
               z1=z)
    fore.taper(hand, wy - 0.215, wy - 0.12, 0.05 * hw, 0.10 * hw, 0.08 * hw, 0.132 * hw, x0=wx - side * 0.022,
               z0=z + 0.012, x1=wx, z1=z + 0.012)
    fore.tube(hand, (wx - side * 0.012, wy - 0.02, z + 0.055), (wx - side * 0.05, wy - 0.125, z + 0.10), 0.034 * hw,
              0.026 * hw, n=5)
    if side > 0 and s["bag"]:
        bag(fore, s["bag"], wx + 0.02, wy - 0.16, z)
    if side > 0 and s["tray"]:
        tray(fore, wx + 0.05, wy - 0.16, z + 0.02)


def bag(b, col, x, y, z):
    """A doctor's bag, hanging by its handle from a hand at (x, y, z)."""
    b.path("ink2", [(x, y, z - 0.09), (x, y + 0.07, z - 0.05), (x, y + 0.07, z + 0.05), (x, y, z + 0.09)], 0.022)
    b.taper(col, y - 0.28, y - 0.08, 0.2, 0.42, 0.18, 0.38, x0=x, z0=z)
    b.taper(col, y - 0.08, y, 0.18, 0.38, 0.06, 0.34, x0=x, z0=z)
    b.box("brass2", (x, y + 0.005, z), (0.07, 0.03, 0.09))


def tray(b, x, y, z):
    """The Istanbul tea carrier: a brass tray on three chains, glasses aboard."""
    low = y - 0.36
    b.ball("brass2", (x, y, z), 0.045, n=6, m=3)
    for i in range(3):
        a = TAU * i / 3 + 0.5
        b.tube("brass1", (x, y, z), (x + 0.19 * math.sin(a), low + 0.03, z + 0.19 * math.cos(a)), 0.012, n=4)
    b.cyl("brass2", 0.23, 0.22, 0.035, x, low, z, n=10)
    for dx, dz in ((-0.09, 0.05), (0.08, 0.08), (0.02, -0.09)):
        b.cyl("red4", 0.045, 0.036, 0.07, x + dx, low + 0.035, z + dz, n=6)
        b.cyl("grey6", 0.05, 0.047, 0.025, x + dx, low + 0.105, z + dz, n=6)


def head(r):
    s, b = r.s, r.parts["head"]
    n = r.neck
    zc = s["stoop"] + s["stoop"] * 0.35
    f = 0.94 if s["sex"] == "f" else 1.0
    skin = s["skin"]
    wide, long = s["face"]
    b.loft(skin, [(n - 0.09, 0.098 * f, 0.098 * f, 0, s["stoop"]), (n + 0.13, 0.088 * f, 0.09 * f, 0, zc)], n=8,
           smooth=True)

    def ring(y, rx, rz, oz=0.0):
        # breadth and length of face act below the brow, so hats still fit the crown
        if y < 0.3:
            rx *= wide
            y = 0.3 - (0.3 - y) * long
        return (n + y, rx * f, rz * f, 0, zc + oz)

    skull = [
        ring(0.065, 0.085, 0.09, 0.075),
        ring(0.125, 0.155, 0.158, 0.028),
        ring(0.235, 0.190, 0.192, 0.006),
        ring(0.375, 0.198, 0.205, -0.004),
        ring(0.465, 0.165, 0.175, -0.008),
        ring(0.515, 0.085, 0.095, -0.01),
    ]
    b.loft(skin, skull, n=10, phase=math.pi / 10, smooth=True)
    front = zc + 0.188 * f

    # eyes, brows, nose, mouth, ears: each at least a pixel at the play camera
    for side in (-1, 1):
        ex = side * 0.083 * f
        b.box("ink2", (ex, n + 0.283, front + 0.004), (0.05, 0.056, 0.03))
        tilt = side * 0.24 if s["sad"] else -side * 0.08
        b.box(s["brows"] or s["hair"][1], (ex + side * 0.008, n + 0.358 - (0.006 if s["sad"] else 0), front + 0.008),
              (0.115, 0.034, 0.042), rot=(0, side * 0.2, -tilt))
        b.box(skin, (side * 0.198 * f, n + 0.265, zc - 0.025), (0.05, 0.11, 0.08), rot=(0, side * 0.3, 0))
    nose = zc + 0.19 * f
    k = s["nose"]
    low = n + 0.19 - 0.03 * (long - 1) * 4
    b.hexa(
        skin,
        [(-0.04 * k, low, nose + 0.04 * k), (0.04 * k, low, nose + 0.04 * k), (0.035 * k, low + 0.015, nose - 0.04),
         (-0.035 * k, low + 0.015, nose - 0.04)],
        [(-0.02, n + 0.3, nose + 0.006), (0.02, n + 0.3, nose + 0.006), (0.02, n + 0.3, nose - 0.04),
         (-0.02, n + 0.3, nose - 0.04)],
    )
    if not s["moustache"] or s["moustache"][0] == "thin":
        lip = s["lips"] or ("wood4" if skin != "wood6" else "wood3")
        y = 0.3 - (0.3 - 0.128) * long
        b.box(lip, (0, n + y, zc + 0.028 + 0.158 * f - 0.002), (0.105 if s["lips"] else 0.1, 0.034, 0.028))

    hair(r, zc, f, front)
    facial_hair(r, zc, f, front)
    if s["glasses"]:
        g = s["glasses"]
        z = front + 0.03
        for side in (-1, 1):
            x = side * 0.096 * f
            b.box(g, (x, n + 0.335, z), (0.15, 0.016, 0.02))
            b.box(g, (x, n + 0.228, z), (0.12, 0.014, 0.02))
            for dx in (-0.07, 0.07):
                b.box(g, (x + dx, n + 0.282, z), (0.012, 0.1, 0.02))
            b.tube(g, (side * 0.168 * f, n + 0.315, z), (side * 0.215 * f, n + 0.30, zc - 0.02), 0.011, n=4)
        b.box(g, (0, n + 0.315, z), (0.05, 0.016, 0.02))
        b.box("blue5", (-0.14 * f, n + 0.318, z + 0.006), (0.028, 0.028, 0.012))
    if s["pipe"]:
        base = (0.045, n + 0.125, front - 0.01)
        tip = (0.15, n + 0.08, front + 0.14)
        b.tube("wood2", base, tip, 0.022, n=5)
        b.cyl("wood3", 0.048, 0.038, 0.09, tip[0], tip[1] - 0.025, tip[2], n=6)
    if s["hat"]:
        hat(r, zc)


def hair(r, zc, f, front):
    s, b = r.s, r.parts["head"]
    style, col = s["hair"]
    n = r.neck

    def ring(y, rx, rz, oz=0.0, *span):
        return (n + y, rx * f, rz * f, 0, zc + oz, *span)

    def cap(y_front=0.43, lift=0.0, back=0.0):
        # crown: a lid whose front edge is the hairline
        b.loft(
            col,
            [
                ring(y_front, 0.197, 0.195, -0.028 - back),
                ring(0.49 + lift, 0.18, 0.18, -0.026 - back),
                ring(0.545 + lift, 0.095, 0.105, -0.02 - back),
            ],
            n=10,
            smooth=True,
        )

    def sides(lo, hi=0.45, gap=1.05, grow=0.02):
        b.arc(
            col,
            [
                ring(lo, 0.172 + grow, 0.18 + grow, -0.012, gap + 0.35, TAU - gap - 0.35),
                ring(0.27, 0.198 + grow, 0.202 + grow, -0.012, gap + 0.25, TAU - gap - 0.25),
                ring(hi, 0.188 + grow, 0.19 + grow, -0.016, gap - 0.15, TAU - gap + 0.15),
            ],
            gap,
            TAU - gap,
            n=10,
            th=0.04,
        )

    if style == "short":
        sides(0.19)
        cap(0.435)
    elif style == "crop":
        sides(0.25, grow=0.008)
        cap(0.44, -0.012)
    elif style == "parted":
        sides(0.18)
        cap(0.43, 0.012)
        b.box(col, (0.07, n + 0.51, zc + 0.08), (0.2, 0.06, 0.17), rot=(0.25, 0, -0.22))
    elif style == "slick":
        sides(0.13, gap=1.15)
        cap(0.425, 0.022, 0.012)
        b.box(col, (0, n + 0.505, zc + 0.11), (0.2, 0.06, 0.11), rot=(0.42, 0, 0))
    elif style == "receding":
        sides(0.18, gap=0.95)
        cap(0.45, -0.005, 0.05)
    elif style == "bald":
        sides(0.15, 0.43, gap=1.15, grow=0.035)
    elif style == "fringe":
        sides(0.16, 0.41, gap=1.2, grow=0.042)
    elif style == "tuft":
        sides(0.2, gap=1.0)
        cap(0.43)
    elif style == "bun":
        sides(0.12, gap=1.0, grow=0.03)
        cap(0.425, 0.018)
        b.ball(col, (0, n + 0.2, zc - 0.235), (0.135, 0.12, 0.11), n=8, m=4)
    elif style == "bob":
        sides(0.08, gap=0.92, grow=0.055)
        cap(0.42, 0.028)
        b.box(col, (-0.07, n + 0.445, zc + 0.15), (0.24, 0.07, 0.08), rot=(0.1, 0, 0.2))
    elif style == "curly":
        sides(0.16, gap=1.0, grow=0.045)
        cap(0.43, 0.01)
        for i in range(9):
            a = TAU * i / 9
            b.ball(col, (0.175 * math.sin(a), n + 0.47 - 0.05 * (1 - math.cos(a)) / 2, zc - 0.02 + 0.175 * math.cos(a)),
                   0.085, n=6, m=3)


def facial_hair(r, zc, f, front):
    s, b = r.s, r.parts["head"]
    n = r.neck
    if s["moustache"]:
        style, col = s["moustache"]
        z = front + 0.018
        if style == "thin":
            b.box(col, (0, n + 0.168, z - 0.005), (0.13, 0.026, 0.035))
        elif style == "thick":
            for side in (-1, 1):
                b.box(col, (side * 0.047, n + 0.162, z), (0.105, 0.05, 0.055), rot=(0, 0, -side * 0.2))
        else:  # walrus
            for side in (-1, 1):
                b.box(col, (side * 0.055, n + 0.152, z), (0.125, 0.07, 0.07), rot=(0, 0, -side * 0.35))
                b.box(col, (side * 0.11, n + 0.1, z - 0.02), (0.05, 0.085, 0.05))
    if not s["beard"]:
        return
    style, col = s["beard"]

    def ring(y, rx, rz, oz, *span):
        return (n + y, rx * f, rz * f, 0, zc + oz, *span)

    if style == "stubble":
        b.arc(col, [ring(0.06, 0.098, 0.103, 0.076), ring(0.12, 0.162, 0.166, 0.028)], -1.5, 1.5, n=6, th=0.02)
    elif style == "short":
        b.arc(col, [ring(0.01, 0.072, 0.08, 0.1), ring(0.06, 0.12, 0.128, 0.078), ring(0.118, 0.175, 0.18, 0.028)],
              -1.6, 1.6, n=8, th=0.04)
    elif style == "full":
        b.loft(col, [(n - 0.17, 0.02, 0.015, 0, zc + 0.165), (n - 0.06, 0.11, 0.06, 0, zc + 0.16),
                     (n + 0.05, 0.158 * f, 0.11, 0, zc + 0.11), (n + 0.125, 0.17 * f, 0.09, 0, zc + 0.1)], n=8)
        for side in (-1, 1):
            b.box(col, (side * 0.165, n + 0.17, zc + 0.06), (0.07, 0.16, 0.12))


def hat(r, zc):
    s, b = r.s, r.parts["head"]
    style, col, band = s["hat"]
    n = r.neck
    if style == "fedora":
        # pivoted at the hairline and tipped forward over the eyes
        b.push(0, n + 0.445, zc - 0.035, rx=-0.04, rz=-0.05)
        b.loft(col, [(0.0, 0.355, 0.375), (0.035, 0.372, 0.392)], n=12, caps=(True, False))
        b.loft(col, [(0.035, 0.372, 0.392), (0.052, 0.245, 0.26)], n=12, caps=(False, False))
        b.loft(band, [(0.04, 0.252, 0.266), (0.15, 0.238, 0.251)], n=12, caps=(False, False))
        b.loft(col, [(0.145, 0.228, 0.241), (0.21, 0.212, 0.224), (0.245, 0.178, 0.192)], n=12, caps=(False, True))
        # the pinched crown: two ridges with a shadowed crease between them
        for side in (-1, 1):
            b.taper(col, 0.235, 0.285, 0.1, 0.30, 0.055, 0.24, x0=side * 0.095, z0=-0.01)
        b.box("ink3", (0, 0.249, -0.01), (0.06, 0.012, 0.26))
        b.pop()
    elif style == "peaked":
        b.push(0, n + 0.45, zc - 0.028, rx=-0.05)
        b.loft(band, [(0.0, 0.212, 0.222), (0.075, 0.212, 0.222)], n=12, caps=(True, False))
        b.loft(col, [(0.075, 0.216, 0.226), (0.14, 0.29, 0.30), (0.185, 0.25, 0.26)], n=12, caps=(False, True))
        b.prism_y(band, [(-0.19, 0.12), (-0.12, 0.275), (0.12, 0.275), (0.19, 0.12)][::-1], 0.0, 0.035, bottom=True)
        b.box(s["badge"] or "brass2", (0, 0.095, 0.245), (0.09, 0.09, 0.035))
        b.pop()
    elif style == "flatcap":
        b.push(0, n + 0.43, zc - 0.01, rx=0.14)
        b.loft(band, [(0.0, 0.215, 0.225), (0.045, 0.222, 0.232)], n=10, caps=(True, False))
        b.loft(col, [(0.045, 0.235, 0.265, 0, 0.02), (0.11, 0.21, 0.23, 0, 0.0), (0.145, 0.12, 0.13, 0, -0.02)], n=10,
               caps=(False, True))
        b.prism_y(col, [(-0.17, 0.17), (-0.09, 0.32), (0.09, 0.32), (0.17, 0.17)][::-1], 0.01, 0.05, bottom=True)
        b.pop()
    elif style == "headscarf":
        def ring(y, rx, rz, oz, *span):
            return (n + y, rx, rz, 0, zc + oz, *span)

        b.arc(col, [ring(0.04, 0.17, 0.17, -0.02, 1.5, TAU - 1.5), ring(0.24, 0.24, 0.245, -0.012, 1.15, TAU - 1.15),
                    ring(0.42, 0.232, 0.232, -0.014, 0.75, TAU - 0.75)], 1.0, TAU - 1.0, n=12, th=0.03)
        b.loft(col, [ring(0.42, 0.232, 0.225, -0.028), ring(0.525, 0.175, 0.175, -0.03), ring(0.575, 0.07, 0.08, -0.03)],
               n=12)
        b.ball(band, (0, n + 0.04, zc + 0.12), (0.075, 0.055, 0.05), n=6, m=3)
        for side in (-1, 1):
            b.tube(band, (side * 0.02, n + 0.035, zc + 0.14), (side * 0.085, n - 0.07, zc + 0.17), 0.035, 0.012, n=4)
        b.taper(col, n - 0.02, n + 0.14, 0.04, 0.04, 0.24, 0.1, z0=zc - 0.23, z1=zc - 0.2)
    elif style == "bobble":
        def ring(y, rx, rz, oz=-0.012):
            return (n + y, rx, rz, 0, zc + oz)

        b.loft(band, [ring(0.385, 0.222, 0.228), ring(0.455, 0.222, 0.228)], n=10, caps=(False, False))
        b.loft(col, [ring(0.455, 0.218, 0.224), ring(0.55, 0.17, 0.175, -0.025), ring(0.605, 0.07, 0.075, -0.035)], n=10,
               caps=(False, True))
        b.ball(band, (0, n + 0.67, zc - 0.035), 0.095, n=8, m=4)
    elif style == "skullcap":
        b.loft(band, [(n + 0.43, 0.212, 0.218, 0, zc - 0.025), (n + 0.475, 0.205, 0.21, 0, zc - 0.028)], n=10)
        b.loft(col, [(n + 0.475, 0.205, 0.21, 0, zc - 0.028), (n + 0.56, 0.155, 0.16, 0, zc - 0.035),
                     (n + 0.6, 0.06, 0.06, 0, zc - 0.04)], n=10)
    elif style == "tarboosh":
        b.push(0, n + 0.44, zc - 0.015, rx=-0.07)
        b.loft(col, [(0.0, 0.19, 0.198), (0.24, 0.15, 0.155)], n=10)
        b.cyl(band, 0.03, 0.03, 0.02, 0, 0.24, 0, n=6)
        b.path(band, [(0, 0.255, 0), (0.1, 0.25, -0.1), (0.14, 0.14, -0.15)], 0.02)
        b.box(band, (0.145, 0.1, -0.155), (0.055, 0.09, 0.055))
        b.pop()


def joint_origins(r):
    s = r.s
    st = s["stoop"]
    lx = 0.18 if s["sex"] == "m" else 0.14
    out = {
        "hips": ("", (0, r.hip, 0)),
        "torso": ("hips", (0, r.hip + 0.05, 0)),
        "head": ("torso", (0, r.neck - 0.02, st)),
        "tail": ("hips", (0, r.hip + 0.12, 0)),
    }
    for side, tag in ((-1, "L"), (1, "R")):
        sx = side * r.sx
        out[f"upperArm{tag}"] = ("torso", (sx, r.sy, st * 0.6))
        out[f"foreArm{tag}"] = (f"upperArm{tag}", (sx + side * SPLAY, r.sy - 0.52, st * 0.6))
        out[f"thigh{tag}"] = ("hips", (side * lx, r.hip, 0))
        out[f"shin{tag}"] = (f"thigh{tag}", (side * lx, r.knee, 0))
    return out


def enlarge(part, pivot, k):
    part.parts = [
        (m, [tuple(pivot[i] + (v[i] - pivot[i]) * k for i in range(3)) for v in verts], faces, smooth)
        for m, verts, faces, smooth in part.parts
    ]


def model(cid):
    r = Rig(PEOPLE[cid])
    hips(r)
    torso(r)
    tail(r)
    head(r)
    enlarge(r.parts["head"], (0, r.neck, r.s["stoop"]), HEAD)
    for side, tag in ((-1, "L"), (1, "R")):
        arms(r, side, tag)
        legs(r, side, tag)
    return r


def shrink(r, origins):
    """A child: the same rig, shorter in the limb than it is in the head."""
    w, h, k = r.s["small"]
    squash = lambda v: (v[0] * w, v[1] * h, v[2] * w)
    neck, st = r.neck, r.s["stoop"]
    at = squash((0, neck, st))
    for name, part in r.parts.items():
        move = (lambda v: (v[0] * k, at[1] + (v[1] - neck) * k, at[2] + (v[2] - st) * k)) if name == "head" else squash
        part.parts = [(m, [move(v) for v in verts], faces, smooth) for m, verts, faces, smooth in part.parts]
    return {joint: (parent, squash(origin)) for joint, (parent, origin) in origins.items()}


def build():
    """Create every character in the scene. Returns {id: triangle count}."""
    stats = {}
    for cid in PEOPLE:
        r = model(cid)
        root = empty(cid)
        origins = joint_origins(r)
        if r.s["small"]:
            origins = shrink(r, origins)
        nodes = {}
        order = ["hips", "torso", "head", "tail", "upperArmL", "foreArmL", "upperArmR", "foreArmR", "thighL", "shinL",
                 "thighR", "shinR"]
        for joint in order:
            parent, origin = origins[joint]
            base = origins[parent][1] if parent else (0, 0, 0)
            local = tuple(origin[i] - base[i] for i in range(3))
            nodes[joint] = empty(f"{cid}__{joint}", nodes[parent] if parent else root, local)
            if r.parts[joint].parts:
                emit(f"{cid}__{joint}_mesh", r.parts[joint], nodes[joint], origin)
        stats[cid] = sum(p.triangles() for p in r.parts.values())
    return stats
