"""
How each person's head is drawn for the anime look. Who they are, their clothes and their
colours stay in characters.PEOPLE; here are bones, eyes, brows, mouths, the lines of their
age and the way they wear their hair. Keys that are left out come from MAN or WOMAN.

lines: what is drawn on the skin, with how strongly (see anime_heads.lines).
"""

import anime_hair as style
from anime_heads import MAN, WOMAN
from characters import PEOPLE

# The lead is one man eight years apart: the same bones, the same eyes.
LEAD = dict(
    fine=0.85, high=1.045,
    jaw=0.154, chin=0.080, chin_out=0.009, brow_out=0.007, bone=0.009, neck=0.094,
    nose=dict(out=0.050, wide=1.08, tip=0.139, hump=0.004),
    eye=dict(up=0.0160, lo=0.0128, width=0.085, inner=0.037, tilt=0.0, hood=0.5, iris=0.0184, ink="brown", lash=0.0068, crease=0.0080, y=0.230),
    brow=dict(y=0.274, thick=0.0155, arch=0.0055, tilt=-0.0005, x1=0.139),
    mouth=dict(wide=0.043, curve=0.0009, y=0.079),
)

LOOKS = {
    "detective": dict(
        LEAD, hollow=0.003, temples="grey2",
        lines=(("fold", 1.1), ("bag", 1.0), ("crow", 0.95), ("corner", 0.8), ("frown", 0.5), ("hollow", 0.45)),
    ),
    "defender": dict(
        LEAD, hollow=0.007, jaw=0.151, lines=(("fold", 1.3), ("bag", 1.2), ("crow", 1.1), ("corner", 1.0), ("frown", 0.7), ("forehead", 1.0), ("hollow", 0.75)),
        eye=dict(LEAD["eye"], up=0.0155, hood=0.65, tilt=-0.001), brow=dict(LEAD["brow"], tilt=-0.0015, rough=0.35),
    ),
    "chief": dict(
        jaw=0.160, chin=0.082, cheek=0.184, chin_out=0.004, hollow=-0.008, bone=0.011, neck=0.112, line="wood3",
        nose=dict(out=0.050, wide=1.35, tip=0.142, hump=0.004),
        eye=dict(up=0.0150, lo=0.0120, width=0.082, inner=0.038, tilt=-0.002, hood=0.6, iris=0.0175, ink="blue", lash=0.0060, crease=0.0075, y=0.232),
        brow=dict(y=0.281, thick=0.0180, arch=0.010, tilt=0.0, x1=0.141, rough=1.0), mouth=dict(wide=0.040),
        lines=(("fold", 1.3), ("bag", 1.3), ("crow", 1.2), ("forehead", 1.0), ("jowl", 1.1)),
    ),
    "barath": dict(
        jaw=0.157, chin=0.078, hollow=-0.003, bone=0.009, neck=0.106,
        nose=dict(out=0.048, wide=1.22, tip=0.143, hump=0.0),
        eye=dict(up=0.0185, lo=0.0150, width=0.085, inner=0.037, tilt=-0.0035, hood=0.35, iris=0.0195, ink="brown", lash=0.0060, crease=0.0085),
        brow=dict(y=0.288, thick=0.0165, arch=0.006, tilt=-0.0055, x1=0.136, rough=0.4), mouth=dict(wide=0.040, curve=-0.0012),
        lines=(("fold", 1.1), ("bag", 1.35), ("crow", 0.8), ("forehead", 1.0), ("jowl", 0.8), ("corner", 1.0)),
    ),
    "weisz": dict(
        jaw=0.134, chin=0.062, hollow=0.010, bone=0.009, neck=0.082,
        nose=dict(out=0.050, wide=1.05, tip=0.140, hump=0.006),
        eye=dict(up=0.0165, lo=0.0140, width=0.084, inner=0.037, tilt=-0.002, hood=0.4, iris=0.019, lash=0.0058, crease=0.0090),
        brow=dict(y=0.288, thick=0.0130, arch=0.009, tilt=-0.003, rough=0.8),
        lines=(("fold", 1.1), ("bag", 1.0), ("crow", 1.0), ("forehead", 1.0), ("hollow", 1.0), ("frown", 0.6)),
        hairdo=lambda H: style.crescent(H, 1.1, wisps=True),
    ),
    "marta": dict(
        fine=0.66,
        jaw=0.130, chin=0.060, bone=0.006, cheek=0.176,
        eye=dict(up=0.0240, lo=0.0180, width=0.093, tilt=0.0005, iris=0.0238, ink="grey", lash=0.0085, wing=0.011, crease=0.0115, hood=0.12),
        brow=dict(y=0.297, thick=0.0080, arch=0.008, tilt=-0.0055), mouth=dict(wide=0.032, curve=-0.0006, full=0.62),
        lines=(("bag", 0.75), ("fold", 0.32)), hairdo=lambda H: style.drawn_back(H, part=7),
    ),
    "cleaner": dict(
        jaw=0.140, chin=0.060, cheek=0.186, bone=0.010, hollow=-0.008, neck=0.084, line="wood3",
        nose=dict(out=0.038, wide=1.12, tip=0.143, hump=0.0),
        eye=dict(up=0.0195, lo=0.0155, width=0.083, inner=0.037, tilt=-0.003, iris=0.0200, ink="blue", lash=0.0062, wing=0.006, crease=0.009, hood=0.4),
        brow=dict(y=0.293, thick=0.0090, arch=0.007, tilt=-0.005), mouth=dict(wide=0.036, full=0.45, curve=-0.0008),
        lines=(("fold", 1.1), ("bag", 1.1), ("crow", 1.0), ("jowl", 0.8)),
    ),
    "neighbor": dict(
        jaw=0.134, chin=0.060, hollow=0.005, bone=0.008, nose=dict(out=0.050, wide=1.1, tip=0.141, hump=0.003), neck=0.083,
        eye=dict(up=0.0205, lo=0.0150, width=0.084, inner=0.037, tilt=-0.001, iris=0.0182, ink="grey", lash=0.0056, crease=0.010, hood=0.3),
        brow=dict(y=0.296, thick=0.0120, arch=0.013, tilt=0.0, rough=0.6),
        lines=(("fold", 1.1), ("bag", 1.1), ("crow", 1.1), ("forehead", 1.0), ("hollow", 0.8)),
    ),
    "policeman": dict(
        jaw=0.146, chin=0.071, eye=dict(up=0.0190, lo=0.0150, ink="blue", tilt=0.002, iris=0.0198, hood=0.2), brow=dict(thick=0.0135, tilt=0.003, arch=0.008), lines=(("bag", 0.7), ("fold", 0.6)),
    ),
    "sergeant": dict(
        jaw=0.160, chin=0.080, hollow=-0.005, neck=0.112, nose=dict(out=0.046, wide=1.25, tip=0.143, hump=0.003),
        eye=dict(up=0.0155, lo=0.0125, width=0.082, inner=0.038, tilt=0.001, hood=0.55, iris=0.0180, ink="grey", lash=0.0060, crease=0.0075),
        brow=dict(y=0.279, thick=0.0165, arch=0.006, tilt=0.004, rough=0.5), lines=(("fold", 1.1), ("bag", 1.0), ("crow", 0.8), ("jowl", 0.9), ("frown", 1.0)),
    ),
    "coroner": dict(
        fine=0.66,
        jaw=0.134, chin=0.062, hollow=0.006, nose=dict(out=0.048, wide=0.95, tip=0.141, hump=0.003),
        eye=dict(up=0.0170, lo=0.0130, width=0.088, tilt=0.002, hood=0.3, iris=0.0188, ink="ice", lash=0.0058, crease=0.0085),
        brow=dict(y=0.287, thick=0.0115, arch=0.010, tilt=0.002), mouth=dict(wide=0.037, curve=-0.0006), specs=dict(shape="square", rx=0.047, ry=0.030, wire=0.0030),
        lines=(("fold", 1.0), ("bag", 0.9), ("crow", 0.8), ("forehead", 0.8), ("hollow", 0.8)), hairdo=lambda H: style.parted(H, side=1, rise=0.034, top=0.024),
    ),
    "osman": dict(
        fine=0.62, jaw=0.140, chin=0.064, hollow=0.006, bone=0.011, nose=dict(out=0.052, wide=1.25, tip=0.138, hump=0.007), line="wood2",
        eye=dict(up=0.0165, lo=0.0125, width=0.083, inner=0.038, tilt=-0.0035, hood=0.5, iris=0.0185, ink="dark", lash=0.0062, crease=0.0085),
        brow=dict(y=0.288, thick=0.0150, arch=0.010, tilt=-0.002, rough=1.1), mouth=dict(curve=0.0012),
        lines=(("bag", 1.2), ("crow", 1.3), ("forehead", 1.0), ("fold", 0.9)), specs=dict(rx=0.041, ry=0.034, drop=0.012),
    ),
    "binder": dict(
        jaw=0.150, chin=0.072, nose=dict(out=0.050, wide=1.18, tip=0.141, hump=0.005), line="wood2",
        eye=dict(up=0.0165, lo=0.0130, width=0.084, inner=0.038, tilt=-0.001, hood=0.45, iris=0.0185, ink="dark", crease=0.0085),
        brow=dict(y=0.285, thick=0.0155, arch=0.008, tilt=0.001, rough=0.6), lines=(("fold", 1.1), ("bag", 1.0), ("crow", 1.0), ("forehead", 1.0)),
        specs=dict(shape="oval", rx=0.046, ry=0.034),
    ),
    "officer": dict(
        jaw=0.152, chin=0.074, line="wood2", nose=dict(out=0.048, wide=1.12, tip=0.142, hump=0.004),
        eye=dict(up=0.0185, lo=0.0140, tilt=0.003, hood=0.2, iris=0.0198, ink="dark", lash=0.0070), brow=dict(y=0.280, thick=0.0175, arch=0.006, tilt=0.003),
        lines=(("bag", 0.7), ("frown", 0.8)),
    ),
    "receptionist": dict(
        jaw=0.132, chin=0.058, line="wood2", nose=dict(out=0.047, wide=0.95, tip=0.142, hump=0.003),
        eye=dict(up=0.0175, lo=0.0145, width=0.090, tilt=0.004, hood=0.25, iris=0.0195, ink="dark", lash=0.0072, crease=0.0095),
        brow=dict(y=0.291, thick=0.0105, arch=0.016, tilt=0.002), mouth=dict(curve=0.0012, wide=0.037), lines=(("fold", 0.7),),
        hairdo=lambda H: style.swept(H, "short", rise=0.020, top=0.018, n=8),
    ),
    "oldclerk": dict(
        jaw=0.130, chin=0.058, hollow=0.012, bone=0.011, neck=0.078, line="wood2", nose=dict(out=0.050, wide=1.25, tip=0.138, hump=0.005),
        eye=dict(up=0.0125, lo=0.0110, width=0.080, inner=0.039, tilt=-0.0045, hood=0.7, iris=0.0175, ink="dark", lash=0.0058, crease=0.0085, white="grey5"),
        brow=dict(y=0.287, thick=0.0150, arch=0.008, tilt=-0.003, rough=1.1),
        lines=(("fold", 1.4), ("bag", 1.5), ("crow", 1.3), ("forehead", 1.0), ("hollow", 1.0), ("jowl", 0.9)),
    ),
    "aldana": dict(
        jaw=0.153, chin=0.074, neck=0.104, line="wood2", nose=dict(out=0.049, wide=1.12, tip=0.141, hump=0.004),
        eye=dict(up=0.0165, lo=0.0135, width=0.088, tilt=0.002, hood=0.45, iris=0.0192, ink="hazel", lash=0.0066),
        brow=dict(y=0.285, thick=0.0140, arch=0.011, tilt=0.002), mouth=dict(wide=0.043, curve=0.0014),
        lines=(("fold", 1.15), ("bag", 1.0), ("crow", 1.2), ("forehead", 0.8), ("jowl", 0.6)), hairdo=lambda H: style.swept(H, "short", rise=0.040, top=0.030),
    ),
    "bartender": dict(
        jaw=0.138, eye=dict(up=0.0200, ink="grey", tilt=0.003, hood=0.15), brow=dict(thick=0.0135, arch=0.009, tilt=0.002), mouth=dict(curve=0.0008), lines=(("bag", 0.6), ("fold", 0.5)),
        hairdo=lambda H: style.swept(H, "short", rise=0.036, top=0.026, loose=True),
    ),
    "teaboy": dict(
        scale=0.945, width=0.190, cheek=0.178, jaw=0.126, chin=0.053, chin_out=0.0, brow_out=0.0, neck=0.074, nose=dict(out=0.038, wide=0.9, tip=0.144, hump=0.0),
        eye=dict(up=0.0265, lo=0.0190, width=0.093, tilt=0.003, iris=0.0240, ink="dark", lash=0.0072, crease=0.0105), brow=dict(y=0.296, thick=0.0125, arch=0.011, tilt=-0.001),
        mouth=dict(curve=0.0016, wide=0.037), hairdo=lambda H: style.parted(H, side=1, rise=0.046, top=0.036, fringe=1.0),
    ),
    "ito": dict(
        jaw=0.142, chin=0.066, nose=dict(out=0.039, wide=1.05, tip=0.142, hump=0.0), bone=0.010,
        eye=dict(up=0.0140, lo=0.0105, width=0.090, tilt=0.0035, hood=0.25, iris=0.0180, ink="dark", lash=0.0068, crease=0.0060),
        brow=dict(y=0.287, thick=0.0115, arch=0.007, tilt=0.001), mouth=dict(wide=0.036, curve=-0.0006),
        lines=(("fold", 1.0), ("bag", 1.0), ("forehead", 0.8)), specs=dict(shape="square", rx=0.047, ry=0.031, wire=0.0038),
        hairdo=lambda H: style.parted(H, rise=0.026, top=0.022),
    ),
    "sato": dict(
        jaw=0.133, chin=0.060, nose=dict(out=0.038, wide=0.95, tip=0.143, hump=0.0), neck=0.080,
        eye=dict(up=0.0190, lo=0.0140, width=0.090, tilt=0.0045, iris=0.0205, ink="dark", lash=0.0066, crease=0.0065), brow=dict(y=0.290, thick=0.0120, arch=0.007, tilt=0.001),
        lines=(("bag", 0.5),), hairdo=lambda H: style.parted(H, side=1, rise=0.034, top=0.028, fringe=0.4),
    ),
    "cabbie": dict(
        jaw=0.156, chin=0.076, neck=0.106, hollow=-0.004, nose=dict(out=0.050, wide=1.25, tip=0.141, hump=0.005),
        eye=dict(up=0.0170, lo=0.0135, width=0.084, tilt=-0.001, hood=0.4, iris=0.0192, ink="dark", lash=0.0066), brow=dict(y=0.282, thick=0.0175, arch=0.007, tilt=0.0015, rough=0.3),
        lines=(("fold", 1.0), ("bag", 1.0), ("crow", 0.8)),
    ),
    "florist": dict(
        fine=0.66,
        cheek=0.180, jaw=0.128, chin=0.053, bone=0.008, eye=dict(up=0.0240, ink="green", tilt=0.002, iris=0.0228), brow=dict(arch=0.011, tilt=-0.001), mouth=dict(curve=0.0016, wide=0.035),
        lines=(("crow", 0.7), ("fold", 0.6)),
    ),
    "oldman": dict(
        jaw=0.138, chin=0.064, hollow=0.008, bone=0.010, neck=0.084, nose=dict(out=0.052, wide=1.3, tip=0.139, hump=0.005),
        eye=dict(up=0.0140, lo=0.0120, width=0.081, inner=0.038, tilt=-0.004, hood=0.6, iris=0.0178, ink="blue", lash=0.0056, crease=0.0085),
        brow=dict(y=0.287, thick=0.0150, arch=0.008, tilt=-0.003, rough=1.0), lines=(("fold", 1.3), ("bag", 1.3), ("crow", 1.2), ("forehead", 1.0), ("hollow", 0.8)),
    ),
    "townman": dict(jaw=0.145, chin=0.070, eye=dict(ink="green", up=0.0195, hood=0.2), brow=dict(arch=0.008, tilt=-0.001, y=0.290), lines=(("bag", 0.7), ("fold", 0.7), ("crow", 0.5)), hairdo=lambda H: style.parted(H, rise=0.042, top=0.032, fringe=0.3)),
    "townwoman": dict(fine=0.64, eye=dict(ink="dark", tilt=0.006, up=0.0245), lines=(("bag", 0.5), ("fold", 0.4)), brow=dict(arch=0.013, tilt=0.003), mouth=dict(full=0.7), hairdo=lambda H: style.bob(H, side=1)),
    "youth": dict(
        scale=0.945, width=0.190, cheek=0.178, jaw=0.126, chin=0.054, chin_out=0.0, brow_out=0.0, neck=0.072, nose=dict(out=0.036, wide=0.88, tip=0.145, hump=0.0),
        eye=dict(up=0.0270, lo=0.0190, width=0.093, tilt=0.002, iris=0.0240, ink="hazel", lash=0.0070, crease=0.0105), brow=dict(y=0.297, thick=0.0115, arch=0.010, tilt=-0.001),
        mouth=dict(wide=0.036, curve=0.0008), hairdo=lambda H: style.curly(H, full=0.050, size_=0.074, n=34),
    ),
    "liaison": dict(
        jaw=0.119, eye=dict(ink="blue", tilt=0.007, up=0.0265), brow=dict(arch=0.010, tilt=0.004, y=0.294), mouth=dict(wide=0.033, full=0.6), hairdo=lambda H: style.bob(H, side=-1, length=0.090),
    ),
    "lawyer": dict(
        jaw=0.121, chin=0.049, eye=dict(ink="hazel", tilt=0.006, up=0.0240, iris=0.0228), brow=dict(arch=0.010, tilt=0.006, y=0.291, thick=0.0085), mouth=dict(full=0.55, wide=0.033),
        lines=(("fold", 0.45),), specs=dict(shape="cat", rx=0.049, ry=0.034, wire=0.0042), hairdo=lambda H: style.drawn_back(H, part=-9, soft=0.022, low=4, strands=False),
    ),
    "prosecutor": dict(
        jaw=0.138, chin=0.060, hollow=0.014, bone=0.013, neck=0.082, chin_out=0.010, nose=dict(out=0.053, wide=0.95, tip=0.139, hump=0.006),
        eye=dict(up=0.0150, lo=0.0115, width=0.090, tilt=0.0055, hood=0.3, iris=0.0182, ink="ice", lash=0.0068, crease=0.0080),
        brow=dict(y=0.279, thick=0.0125, arch=0.006, tilt=0.0085), mouth=dict(wide=0.038, curve=-0.0012),
        specs=dict(shape="square", rx=0.046, ry=0.026, wire=0.0030), lines=(("fold", 0.9), ("bag", 0.7), ("hollow", 1.0), ("frown", 1.0), "bone"),
        hairdo=lambda H: style.swept(H, "receding", rise=0.026, top=0.022),
    ),
    "judge": dict(
        jaw=0.152, chin=0.072, neck=0.100, nose=dict(out=0.050, wide=1.08, tip=0.140, hump=0.004),
        eye=dict(up=0.0155, lo=0.0120, width=0.086, tilt=0.0005, hood=0.5, iris=0.0185, ink="grey", lash=0.0060), brow=dict(y=0.283, thick=0.0150, arch=0.008, tilt=0.003, rough=0.7),
        mouth=dict(curve=-0.0012, wide=0.041), specs=dict(shape="oval", rx=0.045, ry=0.030, drop=0.012),
        lines=(("fold", 1.2), ("bag", 1.1), ("crow", 0.9), ("forehead", 1.0), ("jowl", 0.9), ("frown", 0.9)), hairdo=lambda H: style.parted(H, rise=0.044, top=0.034),
    ),
    "juror": dict(
        cheek=0.184, jaw=0.134, chin=0.056, hollow=-0.006, bone=0.009, neck=0.076, nose=dict(out=0.037, wide=0.95, tip=0.144, hump=0.0),
        eye=dict(up=0.0205, lo=0.0160, ink="brown", tilt=0.0, iris=0.0212, lash=0.0070, wing=0.008, hood=0.25), brow=dict(arch=0.011, tilt=-0.002),
        lines=(("fold", 0.9), ("bag", 0.9), ("crow", 0.7)), specs=dict(shape="cat", rx=0.050, ry=0.038, wire=0.0046), hairdo=lambda H: style.curly(H, full=0.046, size_=0.070, n=34),
    ),
    "guard": dict(
        width=0.188, cheek=0.182, jaw=0.164, chin=0.088, chin_out=0.012, brow_out=0.010, neck=0.120, nose=dict(out=0.046, wide=1.3, tip=0.143, hump=0.006),
        eye=dict(up=0.0140, lo=0.0110, width=0.081, inner=0.039, tilt=0.002, hood=0.4, iris=0.0175, ink="ice", lash=0.0062, crease=0.0070), brow=dict(y=0.273, thick=0.0165, arch=0.004, tilt=0.005),
        mouth=dict(wide=0.044, curve=-0.0012), lines=(("fold", 0.8), ("frown", 1.0), "bone"),
    ),
    "caretaker": dict(
        jaw=0.147, chin=0.070, nose=dict(out=0.050, wide=1.25, tip=0.141, hump=0.003), neck=0.096,
        eye=dict(up=0.0180, lo=0.0140, width=0.083, inner=0.038, tilt=-0.002, hood=0.35, iris=0.0188, ink="green", lash=0.0056), brow=dict(y=0.290, thick=0.0145, arch=0.010, tilt=-0.002, rough=0.7),
        lines=(("fold", 1.1), ("bag", 1.0), ("crow", 1.1), ("forehead", 1.0)), specs=dict(shape="oval", rx=0.045, ry=0.036),
    ),
    "pensioner": dict(
        cheek=0.180, jaw=0.131, chin=0.055, hollow=0.003, bone=0.009, neck=0.066, nose=dict(out=0.039, wide=1.0, tip=0.142, hump=0.002),
        eye=dict(up=0.0190, lo=0.0155, width=0.084, inner=0.037, tilt=-0.003, iris=0.0205, ink="blue", lash=0.0060, wing=0.006, hood=0.4, crease=0.0095), brow=dict(arch=0.011, tilt=-0.003, thick=0.0070),
        mouth=dict(full=0.38, curve=0.0008, wide=0.032), lines=(("fold", 1.1), ("bag", 1.2), ("crow", 1.2), ("forehead", 0.8), ("jowl", 0.8)), specs=dict(rx=0.046, ry=0.039),
        hairdo=lambda H: style.drawn_back(H, part=-6, soft=0.040, low=22, bun=0.090, strands=False),
    ),
    "barkeep": dict(
        cheek=0.186, jaw=0.163, chin=0.084, hollow=-0.008, bone=0.011, neck=0.124, nose=dict(out=0.048, wide=1.35, tip=0.143, hump=0.003),
        eye=dict(up=0.0165, lo=0.0135, width=0.081, inner=0.039, tilt=-0.001, hood=0.4, iris=0.0182, ink="brown", lash=0.0060), brow=dict(y=0.285, thick=0.0180, arch=0.010, tilt=0.0, rough=0.8),
        lines=(("bag", 1.1), ("crow", 1.1), ("forehead", 0.8), ("jowl", 0.8)),
    ),
    "keller": dict(
        jaw=0.137, chin=0.060, hollow=0.013, bone=0.013, chin_out=0.008, neck=0.082, nose=dict(out=0.050, wide=0.90, tip=0.140, hump=0.004),
        eye=dict(up=0.0150, lo=0.0110, width=0.092, tilt=0.0045, hood=0.35, iris=0.0178, ink="ice", lash=0.0066, crease=0.0085),
        brow=dict(y=0.279, thick=0.0100, arch=0.006, tilt=0.005, x0=0.030), mouth=dict(wide=0.040, curve=0.0004),
        lines=(("fold", 0.9), ("bag", 0.8), ("hollow", 1.0), "bone"),
        # the white streak at his left temple is how people remember him
        hairdo=lambda H: style.swept(H, "short", rise=0.030, top=0.024, streak="hair:grey6"),
    ),
    "child": dict(
        scale=0.96, high=1.04, width=0.196, cheek=0.190, jaw=0.136, chin=0.050, chin_out=-0.004, brow_out=0.0, bone=0.012, hollow=-0.012, neck=0.066, nose=dict(out=0.030, wide=0.85, tip=0.146, hump=0.0),
        eye=dict(up=0.0330, lo=0.0220, width=0.096, inner=0.036, tilt=0.0, iris=0.0285, ink="brown", lash=0.0075, crease=0.010, y=0.220), brow=dict(y=0.298, thick=0.0095, arch=0.010, tilt=-0.003),
        mouth=dict(wide=0.030, curve=0.0014, y=0.080), ear=0.95,
    ),
    "kobanOfficer": dict(
        fine=0.64,
        jaw=0.134, chin=0.060, nose=dict(out=0.037, wide=0.95, tip=0.144, hump=0.0), neck=0.080,
        eye=dict(up=0.0205, lo=0.0150, width=0.091, tilt=0.004, iris=0.0212, ink="dark", lash=0.0068, crease=0.0065), brow=dict(y=0.290, thick=0.0125, arch=0.008, tilt=0.001),
    ),
}


def look_of(cid):
    base = WOMAN if PEOPLE[cid]["sex"] == "f" else MAN
    look = {"fine": 0.69, **base}
    for key, value in LOOKS.get(cid, {}).items():
        look[key] = {**base[key], **value} if isinstance(value, dict) and key in base else value
    return look
