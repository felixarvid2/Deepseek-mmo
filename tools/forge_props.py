"""Forge world props (buildings, trees, crystals, lamps, ruins) with pixelforge.sculpt.

Output: public/assets/props/<name>.png, tightly cropped RGBA sprites.
"""
from __future__ import annotations

import math

import numpy as np
from PIL import Image
from pixelforge.sculpt import Camera, Model, frame_from, rot
from art_common import (ASSETS, PREVIEW, V, cap, ell, frame_from, nrm, render_rgba, ring, save_preview, sph)

# (builder, camera target y, half-extent)
CELL = 184
SS = 2


def hring(m, y, radius, mat, n=12, bead=0.05, center=(0.0, 0.0)):
    for i in range(n):
        a = 2 * math.pi * i / n
        sph(m, (center[0] + math.cos(a) * radius, y, center[1] + math.sin(a) * radius), bead, mat)


def crystal(m, base, direction, length, radius, mat, core=None):
    d = nrm(V(*direction))
    b = V(*base)
    F = frame_from(d)
    c = b + d * (length * 0.48)
    ell(m, tuple(c - d * 0.04), (length * 0.56, radius, radius * 0.82), mat, 0.0, R=F)
    if core:
        ell(m, tuple(c), (length * 0.34, radius * 0.42, radius * 0.34), core, 0.0, R=F)


# ------------------------------------------------------------------ builders
def build_spire():
    m = Model()
    ell(m, (0, 0.28, 0), (0.9, 0.22, 0.9), "steel_dark", 0.03)
    ell(m, (0, 0.52, 0), (0.72, 0.2, 0.72), "steel", 0.02)
    ell(m, (0, 0.95, 0), (0.55, 0.5, 0.55), "white", 0.03)
    ell(m, (0, 1.45, 0), (0.46, 0.35, 0.46), "steel", 0.03)
    ell(m, (0, 2.0, 0), (0.34, 0.42, 0.34), "white", 0.03)
    ell(m, (0, 2.55, 0), (0.24, 0.34, 0.24), "violet", 0.03)
    for y, r in ((0.74, 0.58), (1.27, 0.45), (1.8, 0.35), (2.34, 0.25), (2.82, 0.17)):
        hring(m, y, r, "cyan_g" if y < 2.5 else "gold_g", n=14, bead=0.05)
    cap(m, (0, 2.85, 0), (0, 3.58, 0), 0.09, 0.022, "gold", 0.0)
    sph(m, (0, 3.64, 0), 0.115, "cyan_g")
    for z in (-0.28, 0, 0.28):
        cap(m, (0, 2.7, z * 0.5), (0, 3.08, z * 1.6), 0.055, 0.018, "gold_g", 0.0)
        sph(m, (0, 3.11, z * 1.6), 0.055, "gold_g" if z == 0 else "cyan_g")
    for s in (-1, 1):
        d = nrm(V(0.55, 0.15, s * 0.82))
        p = V(0.25, 0.95, 0.52 * s)
        ell(m, tuple(p), (0.3, 0.12, 0.2), "steel_dark", 0.02, R=frame_from(d))
        ell(m, tuple(p + V(0.06, 0.04, 0.02 * s)), (0.2, 0.045, 0.11), "cyan_g", 0.0, R=frame_from(d))
        cap(m, (0.12, 0.35, 0.5 * s), (0.0, 1.45, 0.4 * s), 0.1, 0.045, "gold", 0.0)
    for y, z, sy in ((1.02, 0.15, 0.2), (1.56, 0.08, 0.15), (2.06, 0.04, 0.115)):
        ell(m, (0.52, y, z), (0.06, sy, sy * 0.78), "cyan_g", 0.0)
        ell(m, (0.5, y + sy * 0.95, z), (0.06, sy * 0.34, sy * 0.9), "gold", 0.0)
    return m


def build_portal():
    m = Model()
    # stepped base
    ell(m, (0, 0.16, 0), (1.15, 0.2, 0.65), "steel_dark", 0.03)
    ell(m, (0, 0.34, 0), (0.92, 0.16, 0.48), "steel", 0.02)
    ell(m, (0.1, 0.48, 0), (0.72, 0.12, 0.34), "white", 0.02)
    F = frame_from(V(0.45, 0.1, 0.88))
    c0 = V(0.0, 1.62, 0.0)
    ring(m, tuple(c0), 0.9, "steel_dark", 26, 0.155, normal=(0.45, 0.1, 0.88))
    ring(m, tuple(c0), 0.78, "gold", 22, 0.075, normal=(0.45, 0.1, 0.88))
    ring(m, tuple(c0), 1.03, "cyan_g", 12, 0.055, normal=(0.45, 0.1, 0.88))
    # glowing vortex inside the ring
    ell(m, tuple(c0 - F[:, 0] * 0.08), (0.055, 0.7, 0.7), "violet", 0.0, R=F)
    ell(m, tuple(c0), (0.07, 0.5, 0.5), "cyan_g", 0.0, R=F)
    ell(m, tuple(c0 + F[:, 0] * 0.03), (0.045, 0.27, 0.27), "white_g", 0.0, R=F)
    for i in range(6):
        a = i * 1.05
        p = c0 + F[:, 1] * (math.cos(a) * 0.36) + F[:, 2] * (math.sin(a) * 0.36) + F[:, 0] * 0.1
        sph(m, tuple(p), 0.06, "magenta_g" if i % 2 else "cyan_g")
    # pylons holding the ring
    for s in (-1, 1):
        base = V(0.62 * s, 0.52, 0.3)
        top = V(0.72 * s, 1.72, 0.14)
        cap(m, tuple(base), tuple(top), 0.2, 0.12, "steel_dark", 0.02)
        ell(m, tuple(top), (0.16, 0.14, 0.16), "gold", 0.0)
        sph(m, tuple(top + V(0, 0.2, 0)), 0.12, "cyan_g")
        hring(m, 0.95, 0.22, "gold", n=8, bead=0.035, center=(0.66 * s, 0.25))
    # crystals around the steps
    for (x, z, mt) in ((-0.86, 0.3, "cyan_g"), (0.86, -0.22, "magenta_g"), (-0.62, -0.3, "ice")):
        crystal(m, (x, 0.1, z), (x * 0.3, 1, 0.2), 0.5, 0.1, mt, "white_g")
    return m


def build_tree():
    m = Model()
    cap(m, (0, 0.12, 0), (0.05, 1.5, 0), 0.23, 0.14, "wood", 0.04)
    cap(m, (-0.02, 1.5, 0), (0.0, 2.05, 0), 0.145, 0.1, "wood", 0.03)
    for s in (-1, 1):
        cap(m, (0, 0.3, 0), (0.34, 0.05, 0.3 * s), 0.135, 0.05, "wood", 0.02)
        cap(m, (0, 0.3, 0), (-0.28, 0.05, -0.25 * s), 0.11, 0.04, "wood", 0.02)
    cap(m, (0, 1.5, 0), (0.4, 2.15, 0.25), 0.08, 0.035, "wood", 0.02)
    cap(m, (0, 1.55, 0), (-0.36, 2.1, -0.22), 0.08, 0.035, "wood", 0.02)
    blobs = ((0, 2.45, 0, 0.63, "moss"), (0.46, 2.25, 0.22, 0.46, "emerald"), (-0.43, 2.3, -0.15, 0.48, "emerald"),
             (0.1, 2.15, 0.4, 0.42, "teal"), (-0.05, 2.72, -0.08, 0.45, "emerald"), (-0.25, 2.5, 0.3, 0.38, "moss"),
             (0.38, 2.62, -0.3, 0.4, "teal"), (0.02, 2.95, 0.02, 0.35, "moss"))
    for (x, y, z, r, mat) in blobs:
        sph(m, (x, y, z), r, mat)
    for (x, y, z, r, mat) in ((0.44, 2.06, 0.42, 0.1, "cyan_g"), (-0.35, 2.4, 0.42, 0.09, "cyan_g"),
                              (0.12, 3.02, 0.0, 0.11, "gold_g"), (-0.5, 2.18, -0.28, 0.085, "cyan_g"),
                              (0.55, 2.52, -0.12, 0.08, "cyan_g"), (-0.2, 2.86, 0.2, 0.075, "cyan_g")):
        sph(m, (x, y, z), r, mat)
    crystal(m, (0.2, 0.08, 0.12), (0.25, 1, 0.15), 0.5, 0.09, "ice", "cyan_g")
    crystal(m, (-0.24, 0.06, -0.1), (-0.3, 1, -0.2), 0.42, 0.08, "cyan_g", "white_g")
    return m


def build_tree_glow():
    m = Model()
    cap(m, (0, 0.1, 0), (0.06, 1.42, 0), 0.32, 0.18, "ice", 0.04)
    ell(m, (0.02, 0.55, 0), (0.3, 0.18, 0.26), "teal", 0.03)
    ell(m, (0.05, 1.6, 0), (0.85, 0.34, 0.72), "teal", 0.04)
    ell(m, (0.02, 1.76, 0.04), (0.62, 0.22, 0.52), "cyan", 0.04)
    hring(m, 1.44, 0.55, "cyan_g", n=12, bead=0.06)
    for (x, y, z, r, mat) in ((0.3, 1.95, 0.3, 0.14, "cyan_g"), (-0.3, 1.92, 0.2, 0.12, "white_g"),
                              (0.1, 2.05, -0.15, 0.13, "gold_g"), (-0.35, 1.72, -0.3, 0.11, "cyan_g"),
                              (0.5, 1.7, -0.1, 0.1, "magenta_g"), (0.0, 1.86, 0.48, 0.1, "white_g")):
        ell(m, (x, y, z), (r, r * 0.45, r), mat, 0.0)
    for (x, z, h, r) in ((0.55, 0.25, 0.55, 0.12), (-0.45, 0.2, 0.42, 0.1), (0.25, -0.35, 0.34, 0.08)):
        cap(m, (x, 0.06, z), (x + 0.05, h, z), r * 0.7, r * 0.45, "ice", 0.02)
        ell(m, (x + 0.05, h + 0.05, z), (r * 1.6, r * 0.7, r * 1.5), "cyan" if r > 0.1 else "teal", 0.02)
        sph(m, (x + 0.05, h + r * 1.0, z), r * 0.35, "cyan_g")
    return m


def build_crystal(dark=False):
    m = Model()
    if dark:
        mats = ("void", "violet", "magenta", "violet")
        cores = ("magenta_g", "magenta_g", "cyan_g", "magenta_g")
        rock = "steel_dark"
    else:
        mats = ("cyan_g", "ice", "cyan", "violet")
        cores = ("white_g", "white_g", "white_g", "cyan_g")
        rock = "steel_dark"
    ell(m, (0, 0.16, 0), (0.55, 0.18, 0.5), rock, 0.03)
    ell(m, (0.1, 0.26, 0.05), (0.35, 0.14, 0.32), "steel", 0.02)
    shards = (((0.02, 0.1, 0.02), (0.05, 1, 0.08), 1.75, 0.25), ((-0.24, 0.08, 0.1), (-0.35, 1, 0.32), 1.1, 0.17),
              ((0.3, 0.08, -0.06), (0.42, 1, -0.15), 1.35, 0.19), ((0.1, 0.06, -0.28), (0.18, 1, -0.55), 0.85, 0.14),
              ((-0.3, 0.05, -0.2), (-0.5, 1, -0.3), 0.62, 0.1))
    for i, (b, d, ln, r) in enumerate(shards):
        crystal(m, b, d, ln, r, mats[i % len(mats)], cores[i % len(cores)])
        if i < 3:
            crystal(m, (b[0] + 0.08, b[1] + 0.05, b[2] + 0.16), (d[0] + 0.1, d[1] - 0.25, d[2] + 0.7), ln * 0.38, r * 0.55, mats[(i + 1) % 4], cores[(i + 1) % 4])
    for (x, y, z, r, mat) in ((0.32, 0.3, 0.24, 0.14, rock), (-0.34, 0.25, 0.26, 0.12, "moss" if not dark else "void")):
        sph(m, (x, y, z), r, mat)
    for i in range(3):
        sph(m, (0.35 - 0.3 * i, 0.9 + 0.3 * i, 0.45 - 0.1 * i), 0.04, "cyan_g" if not dark else "magenta_g")
    return m


def build_lamp():
    m = Model()
    ell(m, (0, 0.12, 0), (0.32, 0.13, 0.32), "steel_dark", 0.02)
    ell(m, (0, 0.26, 0), (0.23, 0.1, 0.23), "gold", 0.02)
    cap(m, (0, 0.3, 0), (0, 1.86, 0), 0.08, 0.055, "steel_dark", 0.0)
    for y in (0.6, 1.2, 1.7):
        hring(m, y, 0.095, "gold", n=8, bead=0.028)
    ell(m, (0, 2.03, 0), (0.2, 0.26, 0.2), "ink", 0.0)
    ell(m, (0, 2.05, 0), (0.15, 0.19, 0.15), "cyan_g", 0.0)
    for y in (1.86, 2.14):
        hring(m, y, 0.22, "gold_g", n=10, bead=0.036)
    ell(m, (0, 2.33, 0), (0.27, 0.1, 0.27), "steel_dark", 0.0)
    sph(m, (0, 2.46, 0), 0.065, "gold_g")
    for s in (-1, 1):
        ell(m, (0.02, 1.95, 0.21 * s), (0.05, 0.2, 0.04), "gold", 0.0)
    crystal(m, (0.25, 0.08, 0.15), (0.3, 1, 0.25), 0.35, 0.07, "ice", "cyan_g")
    crystal(m, (-0.25, 0.08, -0.1), (-0.3, 1, -0.2), 0.28, 0.06, "cyan_g", "white_g")
    return m


def build_pillar():
    m = Model()
    R = rot(pitch=0.08, roll=0.1)
    ell(m, (0, 0.2, 0), (0.58, 0.2, 0.55), "steel_dark", 0.03)
    ell(m, (0, 0.44, 0), (0.44, 0.15, 0.42), "steel", 0.02)
    ell(m, (0.02, 1.12, 0), (0.3, 0.74, 0.27), "steel_dark", 0.03, R=R)
    for z in (-0.14, 0.14):
        ell(m, (0.22, 1.12, z), (0.06, 0.68, 0.05), "steel", 0.0, R=R)
    ell(m, (0.12, 1.86, 0.02), (0.36, 0.16, 0.31), "steel", 0.02, R=rot(pitch=0.35, roll=0.25))
    ell(m, (-0.1, 1.98, 0.02), (0.27, 0.14, 0.25), "moss", 0.03)
    ell(m, (0.2, 1.95, 0.16), (0.18, 0.12, 0.17), "emerald", 0.03)
    cap(m, (0.24, 1.58, 0.14), (0.28, 1.05, 0.2), 0.035, 0.015, "emerald", 0.0)
    sph(m, (0.29, 1.0, 0.2), 0.05, "cyan_g")
    cap(m, (-0.18, 1.86, -0.12), (-0.24, 1.32, -0.18), 0.03, 0.014, "teal", 0.0)
    ell(m, (0.3, 1.15, -0.02), (0.05, 0.16, 0.13), "ink", 0.0)
    sph(m, (0.34, 1.16, -0.02), 0.075, "cyan_g")
    ell(m, (0.45, 0.12, 0.32), (0.22, 0.12, 0.2), "steel_dark", 0.02, R=rot(roll=0.5, pitch=0.3))
    ell(m, (-0.38, 0.1, 0.26), (0.25, 0.11, 0.2), "steel", 0.02, R=rot(pitch=0.2))
    return m


def build_wreck():
    m = Model()
    R = rot(pitch=0.35, roll=0.28)
    ell(m, (0, 0.25, 0), (0.7, 0.22, 0.55), "steel_dark", 0.03)
    ell(m, (0.05, 0.8, 0), (0.55, 0.42, 0.42), "red", 0.04, R=R)
    ell(m, (-0.08, 0.86, 0.02), (0.46, 0.33, 0.34), "steel_dark", 0.03, R=R)
    ell(m, (0.32, 0.72, 0.06), (0.13, 0.2, 0.2), "steel", 0.0, R=R)
    sph(m, (0.43, 0.68, 0.08), 0.1, "lava_g")
    cap(m, (0.3, 0.45, 0.36), (0.75, 0.14, 0.5), 0.14, 0.1, "steel", 0.02)
    ell(m, (0.82, 0.1, 0.54), (0.2, 0.11, 0.15), "steel_dark", 0.02)
    cap(m, (-0.3, 0.95, -0.12), (-0.62, 0.4, -0.3), 0.13, 0.1, "steel_dark", 0.02)
    sph(m, (-0.66, 0.35, -0.32), 0.14, "red", 0.02)
    ell(m, (-0.28, 1.06, 0.05), (0.29, 0.16, 0.27), "moss", 0.03, R=R)
    ell(m, (0.06, 1.14, -0.02), (0.22, 0.13, 0.22), "emerald", 0.03)
    for (x, y, z) in ((0.2, 1.15, 0.16), (-0.35, 0.99, 0.2), (-0.1, 1.12, -0.22)):
        sph(m, (x, y, z), 0.06, "cyan_g" if z > 0 else "gold_g")
    cap(m, (-0.35, 1.0, -0.12), (-0.48, 1.5, -0.18), 0.075, 0.07, "steel_dark", 0.0)
    ell(m, (-0.49, 1.54, -0.18), (0.09, 0.035, 0.09), "orange", 0.0)
    crystal(m, (0.5, 0.06, -0.28), (0.35, 1, -0.4), 0.55, 0.09, "ice", "cyan_g")
    for s in (-1, 1):
        cap(m, (0.15, 0.75, 0.38 * s), (0.5, 0.3, 0.5 * s), 0.035, 0.02, "emerald", 0.0)
        sph(m, (0.52, 0.28, 0.5 * s), 0.04, "cyan_g")
    return m


def build_vent():
    m = Model()
    ell(m, (0, 0.2, 0), (0.65, 0.2, 0.6), "steel_dark", 0.03)
    ell(m, (0, 0.42, 0), (0.5, 0.17, 0.46), "steel", 0.02)
    cap(m, (0, 0.45, 0), (-0.05, 2.0, 0), 0.31, 0.24, "steel_dark", 0.03)
    for y, r in ((0.85, 0.33), (1.35, 0.3), (1.82, 0.27)):
        hring(m, y, r, "gold" if y < 1.5 else "brass", n=12, bead=0.05, center=(0.0, 0.0))
    ell(m, (0, 2.03, 0), (0.34, 0.12, 0.34), "ink", 0.0)
    ell(m, (0, 2.1, 0), (0.25, 0.07, 0.25), "lava_g", 0.0)
    ell(m, (0.02, 2.22, -0.05), (0.17, 0.16, 0.15), "orange", 0.02)
    for (x, y, z) in ((0.27, 1.1, 0.14), (0.24, 1.55, 0.1), (0.22, 1.85, 0.08)):
        ell(m, (x, y, z), (0.055, 0.13, 0.12), "ink", 0.0)
        sph(m, (x + 0.035, y, z), 0.075, "lava_g")
    for s in (-1, 1):
        cap(m, (0.1, 0.55, 0.42 * s), (0.25, 1.2, 0.5 * s), 0.085, 0.07, "steel", 0.02)
        cap(m, (0.25, 1.2, 0.5 * s), (0.08, 1.7, 0.38 * s), 0.07, 0.06, "steel_dark", 0.02)
        sph(m, (0.07, 1.72, 0.37 * s), 0.06, "orange", 0.0)
    crystal(m, (0.52, 0.06, -0.25), (0.3, 1, -0.35), 0.5, 0.09, "lava_g", "gold_g")
    crystal(m, (-0.5, 0.06, 0.22), (-0.3, 1, 0.3), 0.4, 0.08, "orange", "lava_g")
    return m


def build_runestone():
    m = Model()
    ell(m, (0, 0.16, 0), (0.58, 0.19, 0.5), "steel_dark", 0.03)
    ell(m, (0, 0.36, 0), (0.43, 0.14, 0.37), "void", 0.02)
    R = rot(pitch=0.07, roll=0.04)
    ell(m, (0.0, 1.2, 0), (0.33, 0.92, 0.24), "void", 0.03, R=R)
    ell(m, (-0.08, 1.25, 0), (0.22, 0.75, 0.2), "ink", 0.03, R=R)
    cap(m, (0.03, 2.02, 0), (0.08, 2.38, 0), 0.19, 0.025, "violet", 0.02)
    hring(m, 0.55, 0.45, "gold", n=10, bead=0.045)
    hring(m, 1.35, 0.38, "violet", n=8, bead=0.035, center=(0, 0))
    for (y, z, sy) in ((0.95, 0.0, 0.1), (1.3, 0.02, 0.11), (1.65, 0.0, 0.1)):
        ell(m, (0.32, y, z), (0.045, sy, sy * 0.8), "magenta_g", 0.0, R=R)
    for (z, y) in ((-0.1, 1.12), (0.1, 1.48), (-0.08, 1.8)):
        ell(m, (0.33, y, z), (0.045, 0.055, 0.055), "cyan_g", 0.0, R=R)
    for (x, y, z, r, mat) in ((0.6, 1.95, 0.22, 0.085, "cyan_g"), (-0.55, 1.65, 0.25, 0.075, "magenta_g"),
                              (0.5, 2.45, -0.15, 0.07, "cyan_g"), (-0.45, 2.2, -0.18, 0.065, "magenta_g")):
        crystal(m, (x, y, z), (x * 0.3, 0.35, 0.2), r * 2.1, r * 0.9, mat, "white_g")
    cap(m, (0.1, 0.6, 0.33), (0.16, 1.2, 0.36), 0.035, 0.015, "emerald", 0.0)
    sph(m, (0.17, 1.24, 0.36), 0.045, "cyan_g")
    return m


def build_waystone():
    m = Model()
    ell(m, (0, 0.13, 0), (0.4, 0.14, 0.36), "steel_dark", 0.02)
    ell(m, (0, 0.3, 0), (0.28, 0.16, 0.26), "steel", 0.02)
    hring(m, 0.4, 0.26, "gold", n=10, bead=0.038)
    cap(m, (0, 0.35, 0), (0, 1.15, 0), 0.08, 0.06, "steel_dark", 0.0)
    hring(m, 0.85, 0.11, "gold", n=8, bead=0.03)
    crystal(m, (0, 1.02, 0), (0.03, 1, 0.02), 0.95, 0.21, "cyan_g", "white_g")
    hring(m, 1.48, 0.34, "ice", n=12, bead=0.045)
    for i in range(4):
        a = i * 1.57 + 0.4
        sph(m, (math.cos(a) * 0.38, 1.5, math.sin(a) * 0.38), 0.055, "gold_g")
    return m


def build_banner():
    m = Model()
    ell(m, (0, 0.12, 0), (0.34, 0.13, 0.34), "steel_dark", 0.02)
    ell(m, (0, 0.28, 0), (0.24, 0.11, 0.24), "gold", 0.02)
    cap(m, (0, 0.3, 0), (0, 2.75, 0), 0.065, 0.042, "steel_dark", 0.0)
    hring(m, 0.75, 0.1, "gold", n=8, bead=0.03)
    hring(m, 1.6, 0.1, "gold", n=8, bead=0.03)
    sph(m, (0, 2.84, 0), 0.11, "gold_g")
    cap(m, (0, 2.68, 0), (0.42, 2.6, 0.02), 0.05, 0.035, "gold", 0.0)
    F = frame_from(V(0.25, 0.05, 0.9))
    c = V(0.38, 2.08, 0.04)
    ell(m, tuple(c), (0.05, 0.62, 0.32), "teal", 0.02, R=rot(roll=0.06))
    ell(m, tuple(c + V(0.015, 0.58, 0)), (0.045, 0.055, 0.34), "gold", 0.0)
    ell(m, tuple(c - V(0.015, 0.58, 0)), (0.045, 0.055, 0.34), "gold", 0.0)
    ell(m, tuple(c + V(0.025, 0.06, 0)), (0.045, 0.24, 0.24), "ink", 0.0)
    ell(m, tuple(c + V(0.05, 0.06, 0)), (0.04, 0.14, 0.14), "cyan_g", 0.0)
    crystal(m, (0, 0.06, 0.01), (0.0, 1, 0.05), 0.5, 0.1, "cyan_g", "white_g")
    return m


def build_ice_spire():
    m = Model()
    ell(m, (0, 0.16, 0), (0.62, 0.2, 0.56), "ice", 0.03)
    ell(m, (0, 0.3, 0), (0.44, 0.14, 0.4), "white", 0.02)
    crystal(m, (0.0, 0.3, 0.0), (0.06, 1, 0.03), 2.5, 0.34, "cyan", "white_g")
    crystal(m, (0.28, 0.3, 0.12), (0.42, 1, 0.22), 1.7, 0.24, "ice", "cyan_g")
    crystal(m, (-0.26, 0.3, -0.1), (-0.5, 1, -0.16), 1.5, 0.22, "ice", "white_g")
    crystal(m, (0.08, 0.3, -0.28), (0.18, 1, -0.5), 1.25, 0.2, "cyan", "ice")
    crystal(m, (-0.16, 0.3, 0.28), (-0.3, 1, 0.55), 1.1, 0.18, "white", "cyan_g")
    for (x, y, z) in ((0.42, 0.9, 0.2), (-0.4, 0.86, -0.18), (0.2, 1.5, -0.2), (-0.24, 1.28, 0.2), (0.05, 2.3, 0.05)):
        sph(m, (x, y, z), 0.05, "white_g" if y > 1 else "cyan_g")
    hring(m, 0.3, 0.58, "white", n=12, bead=0.04)
    return m


def build_frost_pine():
    m = Model()
    ell(m, (0, 0.12, 0), (0.36, 0.14, 0.36), "wood", 0.02)
    cap(m, (0, 0.15, 0), (0, 0.95, 0), 0.11, 0.07, "wood", 0.02)
    tiers = ((0.85, 0.78, 0.42, 0.53), (1.32, 0.6, 0.4, 0.5), (1.78, 0.44, 0.38, 0.46),
             (2.2, 0.28, 0.34, 0.4), (2.56, 0.14, 0.3, 0.32))
    for (y, r, h, snowr) in tiers:
        ell(m, (0, y + h * 0.4, 0), (r, h, r), "teal", 0.03)
        ell(m, (0, y + h * 0.82, 0), (snowr * 0.92, h * 0.46, snowr * 0.92), "white", 0.03)
        ell(m, (-0.04, y + h * 0.98, 0), (snowr * 0.7, h * 0.3, snowr * 0.7), "ice", 0.02)
        for k in range(6):
            a = k * 1.047 + y * 1.3
            sx = math.cos(a) * r * 0.82
            sz = math.sin(a) * r * 0.82
            sph(m, (sx, y + h * 0.46, sz), 0.065, "white" if k % 2 else "ice")
            if k % 2 == 0:
                sph(m, (sx * 1.04, y + h * 0.28, sz * 1.04), 0.035, "cyan_g")
    sph(m, (0, 2.9, 0), 0.09, "white_g")
    for (x, y, z) in ((0.5, 1.2, 0.3), (-0.4, 1.7, -0.3), (0.36, 2.2, 0.2)):
        sph(m, (x, y, z), 0.045, "cyan_g")
    return m


def build_sun_obelisk():
    m = Model()
    ell(m, (0, 0.16, 0), (0.62, 0.2, 0.56), "brass", 0.03)
    ell(m, (0, 0.34, 0), (0.46, 0.16, 0.42), "gold", 0.02)
    hring(m, 0.42, 0.5, "orange_g", n=12, bead=0.045)
    ell(m, (0, 1.2, 0), (0.3, 0.86, 0.24), "brass", 0.03)
    ell(m, (0, 1.86, 0), (0.23, 0.5, 0.2), "gold", 0.03)
    ell(m, (0, 2.38, 0), (0.14, 0.34, 0.13), "brass", 0.02)
    cap(m, (0, 2.66, 0), (0.02, 3.08, 0), 0.11, 0.02, "gold_g", 0.0)
    sph(m, (0.02, 3.14, 0.06), 0.14, "lava_g")
    ring(m, (0.02, 3.1, 0.08), 0.34, "gold_g", 14, 0.04, normal=(0.45, 0.15, 0.85))
    for k in range(8):
        a = k * 0.785 + 0.2
        px = 0.02 + math.cos(a) * 0.36
        py = 3.1 + math.sin(a) * 0.36
        cap(m, (px, py, 0.06), (px + math.cos(a) * 0.2, py + math.sin(a) * 0.2, 0.06), 0.045, 0.01,
            "gold_g" if k % 2 else "orange_g", 0.0)
    for y in (0.95, 1.45, 1.95):
        for z in (-0.24, 0.24):
            crystal(m, (0.0, y, z), (0.05, 0.9, z * 0.8), 0.34, 0.06, "lava_g" if y != 1.45 else "cyan_g", "white_g")
    for s in (-1, 1):
        ell(m, (0.0, 0.56, 0.52 * s), (0.2, 0.16, 0.18), "brass", 0.02)
        sph(m, (0.12, 0.6, 0.56 * s), 0.075, "lava_g")
    for (x, y, z) in ((0.36, 2.6, 0.3), (-0.34, 2.2, -0.26), (0.3, 1.0, 0.34)):
        sph(m, (x, y, z), 0.045, "orange_g")
    return m


def build_mushroom():
    m = Model()
    ell(m, (0, 0.12, 0), (0.72, 0.16, 0.62), "leather", 0.03)
    cap(m, (0.0, 0.2, 0), (0.06, 1.62, 0.02), 0.3, 0.2, "white", 0.03)
    cap(m, (0.06, 1.62, 0.02), (0.1, 1.92, 0.04), 0.22, 0.3, "leather", 0.03)
    hring(m, 1.5, 0.3, "cyan_g", n=12, bead=0.045)
    ell(m, (0.08, 2.16, 0.02), (1.0, 0.42, 0.9), "magenta", 0.05)
    ell(m, (0.12, 2.28, 0.02), (0.8, 0.3, 0.72), "violet", 0.04)
    ell(m, (0.16, 2.5, 0.02), (0.5, 0.2, 0.46), "magenta", 0.03)
    for (x, y, z, r, mat) in ((0.56, 2.2, 0.32, 0.14, "cyan_g"), (-0.36, 2.36, -0.24, 0.13, "white_g"),
                              (0.16, 2.28, -0.56, 0.11, "cyan_g"), (-0.5, 2.06, 0.3, 0.1, "white_g"),
                              (0.2, 2.62, 0.06, 0.09, "cyan_g"), (-0.08, 2.14, 0.56, 0.1, "white_g"),
                              (0.62, 2.0, -0.14, 0.09, "white_g"), (-0.62, 2.12, -0.06, 0.08, "cyan_g")):
        sph(m, (x, y, z), r, mat)
    for (bx, bz, sc) in ((-0.56, 0.36, 0.6), (0.46, -0.44, 0.5)):
        cap(m, (bx, 0.2, bz), (bx * 1.1, 0.72 * sc + 0.2, bz * 1.1), 0.14 * sc, 0.1 * sc, "white", 0.02)
        ell(m, (bx * 1.1, 0.92 * sc + 0.2, bz * 1.1), (0.56 * sc, 0.24 * sc, 0.5 * sc), "violet", 0.04)
        ell(m, (bx * 1.1, 1.0 * sc + 0.2, bz * 1.1), (0.38 * sc, 0.15 * sc, 0.34 * sc), "magenta", 0.03)
        sph(m, (bx * 1.1 + 0.2 * sc, 0.98 * sc + 0.2, bz * 1.1 + 0.16 * sc), 0.09 * sc, "cyan_g")
    for (x, y, z) in ((0.7, 1.7, -0.4), (-0.7, 1.4, 0.2), (0.3, 1.1, 0.52), (-0.2, 2.86, 0.2)):
        sph(m, (x, y, z), 0.055, "white_g")
    return m


def build_coral():
    m = Model()
    ell(m, (0, 0.14, 0), (0.66, 0.18, 0.58), "brass", 0.03)
    ell(m, (0, 0.3, 0), (0.5, 0.14, 0.44), "steel_dark", 0.02)
    branches = [
        ((0.0, 0.32, 0.0), (0.06, 1.0, 0.12), 0.13, "magenta"),
        ((0.06, 1.0, 0.12), (0.34, 1.5, 0.2), 0.09, "violet"),
        ((0.06, 1.0, 0.12), (-0.18, 1.46, -0.06), 0.085, "magenta"),
        ((-0.3, 0.3, 0.22), (-0.56, 0.86, 0.32), 0.1, "orange"),
        ((-0.56, 0.86, 0.32), (-0.8, 1.16, 0.36), 0.075, "magenta"),
        ((-0.56, 0.86, 0.32), (-0.46, 1.32, 0.22), 0.07, "orange"),
        ((0.26, 0.3, -0.26), (0.48, 0.84, -0.42), 0.1, "teal"),
        ((0.48, 0.84, -0.42), (0.72, 1.1, -0.48), 0.07, "cyan"),
        ((0.48, 0.84, -0.42), (0.36, 1.3, -0.36), 0.065, "teal"),
        ((0.0, 0.32, 0.3), (0.04, 0.76, 0.62), 0.08, "teal"),
        ((0.04, 0.76, 0.62), (0.18, 1.08, 0.74), 0.055, "cyan"),
    ]
    for a, b, r, mat in branches:
        cap(m, a, b, r, r * 0.82, mat, 0.02)
    tips = [(0.34, 1.52, 0.2), (-0.18, 1.48, -0.06), (-0.8, 1.18, 0.36), (-0.46, 1.34, 0.22),
            (0.72, 1.12, -0.48), (0.36, 1.32, -0.36), (0.18, 1.1, 0.74), (-0.06, 1.12, 0.12)]
    for i, p in enumerate(tips):
        sph(m, p, 0.085, "white_g" if i % 2 else "cyan_g")
    for (x, y, z) in ((0.34, 0.16, 0.42), (-0.36, 0.14, -0.36), (0.2, 0.2, -0.5)):
        ell(m, (x, y, z), (0.13, 0.06, 0.1), "ice", 0.02)
    for (x, y, z) in ((0.5, 1.2, 0.2), (-0.5, 1.5, -0.2), (0.2, 0.8, 0.5)):
        sph(m, (x, y, z), 0.04, "white_g")
    return m


PROPS = {
    "spire": (build_spire, 1.75, 2.1),
    "portal": (build_portal, 1.62, 1.95),
    "tree": (build_tree, 1.62, 1.85),
    "tree_glow": (build_tree_glow, 1.2, 1.7),
    "crystal": (build_crystal, 1.02, 1.45),
    "crystal_dark": (lambda: build_crystal(True), 1.02, 1.45),
    "lamp": (build_lamp, 1.36, 1.5),
    "pillar": (build_pillar, 1.16, 1.42),
    "wreck": (build_wreck, 0.92, 1.55),
    "vent": (build_vent, 1.3, 1.55),
    "runestone": (build_runestone, 1.3, 1.75),
    "waystone": (build_waystone, 0.95, 1.35),
    "banner": (build_banner, 1.52, 1.55),
    "ice_spire": (build_ice_spire, 1.3, 1.9),
    "frost_pine": (build_frost_pine, 1.5, 1.95),
    "sun_obelisk": (build_sun_obelisk, 1.6, 2.0),
    "mushroom": (build_mushroom, 1.7, 2.7),
    "coral": (build_coral, 0.95, 1.55),
}


def main():
    outdir = ASSETS / "props"
    outdir.mkdir(parents=True, exist_ok=True)
    cache_dir = PREVIEW / "cache_props"
    cache_dir.mkdir(parents=True, exist_ok=True)
    cropped = {}
    for name, (builder, cy, ext) in PROPS.items():
        cache = cache_dir / f"{name}.png"
        if cache.exists():
            img = Image.open(cache).convert("RGBA")
        else:
            cam = Camera(yaw=32, pitch=28, target=(0.0, cy, 0.0), ext=ext, fill_strength=0.35,
                         contrast=1.15, shadow_center=(0.0, 0.0), shadow_radius=0.95)
            rgba = render_rgba(builder(), cam, CELL, SS, shadow_alpha=105)
            img = Image.fromarray(rgba)
            img.save(cache)
        a = np.asarray(img)[..., 3]
        ys, xs = np.nonzero(a > 12)
        if len(xs) == 0:
            print("EMPTY", name)
            continue
        pad = 3
        box = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(img.width, xs.max() + pad + 1), min(img.height, ys.max() + pad + 1))
        crop = img.crop(box)
        crop.save(outdir / f"{name}.png")
        cropped[name] = crop
        print("prop", name, crop.size, flush=True)

    # preview: lay out all props in a row on a dark background
    w = sum(im.width for im in cropped.values()) + 8 * len(cropped)
    h = max(im.height for im in cropped.values()) + 16
    montage = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    x = 8
    for im in cropped.values():
        montage.alpha_composite(im, (x, h - im.height - 8))
        x += im.width + 8
    save_preview(montage, "props_preview.png", zoom=1)
    print("saved props")


if __name__ == "__main__":
    main()
