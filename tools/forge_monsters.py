"""Forge fifteen regular monsters and the Aether Leviathan world boss with pixelforge.sculpt.

Output: public/assets/monsters.png (15 columns x 3 frames, 100 px cells)
        public/assets/boss.png     (3 frames, 176 px cells)
"""
from __future__ import annotations

import math
import sys

import numpy as np
from PIL import Image
from pixelforge.sculpt import Camera, Model, frame_from, rot
from art_common import (ASSETS, PREVIEW, V, cap, ell, frame_from, halo, nrm, render_rgba, ring,
                        save_preview, sph)

ORDER = ["mossbot", "glitch_slime", "crystal_wisp", "thorn_drone", "rune_hound",
         "thicket_golem", "ember_mech", "void_sentinel", "aether_wyrm",
         "frost_wolf", "aurora_wisp", "glacier_golem", "dune_stalker", "mirage_djinn", "obsidian_colossus"]
CAMS = {
    "mossbot": (0.72, 1.18),
    "glitch_slime": (0.68, 1.15),
    "crystal_wisp": (1.0, 1.3),
    "thorn_drone": (1.02, 1.42),
    "rune_hound": (0.86, 1.32),
    "thicket_golem": (1.22, 1.6),
    "ember_mech": (1.2, 1.56),
    "void_sentinel": (1.16, 1.48),
    "aether_wyrm": (1.24, 1.62),
    "frost_wolf": (0.9, 1.45),
    "aurora_wisp": (1.15, 1.55),
    "glacier_golem": (1.32, 1.8),
    "dune_stalker": (1.0, 1.62),
    "mirage_djinn": (1.28, 1.72),
    "obsidian_colossus": (1.4, 1.88),
}
SIZE = 100
BOSS_SIZE = 176
SS = 2


def cam_for(center_y, ext):
    return Camera(yaw=30, pitch=27, target=(0.0, center_y, 0.0), ext=ext, fill_strength=0.35,
                  contrast=1.16, shadow_center=(0.0, 0.0), shadow_radius=0.85)


# ------------------------------------------------------------------ monsters
def build_mossbot(fr):
    b = [0, 0.045, -0.025][fr]
    m = Model()
    for s in (-1, 1):
        ell(m, (0, 0.16 + 0.01 * s, 0.24 * s), (0.2, 0.13, 0.13), "steel_dark", 0.02)
        sph(m, (0.0, 0.16 + 0.01 * s, 0.34 * s), 0.05, "steel")
    ell(m, (0, 0.52 + b, 0), (0.38, 0.36, 0.4), "moss", 0.04)
    ell(m, (-0.08, 0.56 + b, 0), (0.32, 0.28, 0.34), "steel_dark", 0.03)
    for (x, y, z, r, mat) in ((-0.05, 0.8 + b, 0.1, 0.18, "emerald"), (-0.16, 0.74 + b, -0.18, 0.15, "moss"),
                              (0.14, 0.8 + b, -0.08, 0.13, "emerald")):
        sph(m, (x, y, z), r, mat)
    ell(m, (0.3, 0.6 + b, 0), (0.11, 0.12, 0.2), "ink", 0.0)
    sph(m, (0.39, 0.62 + b, 0.02), 0.085, "white_g" if fr == 2 else "cyan_g")
    sph(m, (0.34, 0.63 + b, 0.16), 0.03, "cyan_g")
    sph(m, (0.34, 0.63 + b, -0.16), 0.03, "cyan_g")
    cap(m, (0.0, 0.86 + b, 0.08), (0.08, 1.16 + b, 0.12), 0.022, 0.014, "brass", 0.0)
    sph(m, (0.09, 1.18 + b, 0.12), 0.05, "gold_g" if fr == 1 else "cyan_g")
    for s in (-1, 1):
        ell(m, (0.08, 0.48 + b, 0.42 * s), (0.12, 0.1, 0.1), "steel", 0.02)
        cap(m, (0.1, 0.46 + b, 0.46 * s), (0.28, 0.38 + b, 0.48 * s), 0.07, 0.055, "steel_dark", 0.0)
        sph(m, (0.3, 0.36 + b, 0.48 * s), 0.075, "brass")
    return m


def build_glitch_slime(fr):
    b, sx, sy = [(0.0, 1.0, 1.0), (0.05, 0.9, 1.12), (-0.03, 1.1, 0.9)][fr]
    m = Model()
    ell(m, (0, b + 0.42 * sy, 0), (0.5 * sx, 0.42 * sy, 0.48), "magenta", 0.05)
    ell(m, (0.08, b + 0.44 * sy, 0.05), (0.3 * sx, 0.26 * sy, 0.28), "violet", 0.05)
    ell(m, (0.16, b + 0.46 * sy, 0.08), (0.18, 0.16, 0.16), "cyan_g", 0.04)
    for z in (-0.14, 0.14):
        ell(m, (0.44 * sx, b + 0.52 * sy, z), (0.06, 0.085, 0.07), "ink", 0.0)
        sph(m, (0.49 * sx, b + 0.55 * sy, z), 0.025, "white_g")
    bits = [(0.45, 0.95, 0.15), (0.1, 1.05, -0.28), (-0.3, 0.9, -0.15), (0.3, 0.8, 0.3)]
    for i, (x, y, z) in enumerate(bits):
        yy = y + [0, 0.06, -0.04][fr] * (1 if i % 2 else -1)
        ell(m, (x, yy, z), (0.06, 0.06, 0.06), "cyan_g" if i % 2 else "white_g", 0.0)
    ell(m, (0, 0.06, 0), (0.56, 0.07, 0.5), "magenta", 0.02)
    return m


def build_crystal_wisp(fr):
    b = [0, 0.07, -0.04][fr]
    m = Model()
    ell(m, (0, b + 1.0, 0), (0.34, 0.44, 0.28), "cyan_g", 0.03, R=frame_from(V(0.15, 1, 0)))
    ell(m, (-0.06, b + 1.0, 0.02), (0.24, 0.36, 0.21), "ice", 0.02, R=frame_from(V(0.15, 1, 0)))
    for s in (-1, 1):
        cap(m, (0.0, b + 0.82, 0.22 * s), (0.08, b + 1.28, 0.36 * s), 0.07, 0.015, "ice", 0.0)
        cap(m, (0, b + 0.72, 0.1 * s), (-0.12, b + 0.38, 0.2 * s), 0.055, 0.015, "cyan_g", 0.0)
    ring(m, (0, b + 1.0, 0), 0.46, "ice", 10, 0.045, normal=(0.15, 0.4, 0.9))
    cap(m, (0, b + 1.32, 0), (0.08, b + 1.62, 0), 0.055, 0.012, "white_g", 0.0)
    for i, (x, y, z) in enumerate(((0.4, 1.35, 0.2), (-0.4, 1.2, 0.15), (0.25, 0.6, -0.3))):
        sph(m, (x, y + b + [0, 0.05, -0.04][fr] * ((i + 1) % 2), z), 0.032, "gold_g" if i == 0 else "white_g")
    return m


def build_thorn_drone(fr):
    b = [0, 0.06, -0.04][fr]
    m = Model()
    ell(m, (0.12, b + 1.05, 0), (0.28, 0.24, 0.24), "brass", 0.03)
    ell(m, (-0.28, b + 0.92, 0), (0.3, 0.25, 0.24), "steel_dark", 0.03)
    cap(m, (-0.5, b + 0.86, 0), (-0.72, b + 0.72, 0), 0.09, 0.015, "lava_g" if fr == 2 else "orange", 0.0)
    for i, x in enumerate((-0.38, -0.25)):
        ell(m, (x, b + 0.92, 0), (0.045, 0.235, 0.245), "gold" if i == 0 else "orange", 0.0)
    sph(m, (0.42, b + 1.12, 0), 0.2, "steel_dark", 0.03)
    sph(m, (0.57, b + 1.14, -0.09), 0.055, "cyan_g")
    sph(m, (0.57, b + 1.14, 0.09), 0.055, "magenta_g")
    for z in (-0.06, 0.06):
        cap(m, (0.42, b + 1.28, z), (0.56, b + 1.56, z * 2.2), 0.024, 0.01, "brass", 0.0)
    for s in (-1, 1):
        for k, (ln, dy) in enumerate(((0.45, 0.3), (0.36, 0.12))):
            d = nrm(V(0.25 * s, 0.55 + 0.2 * k, s * 0.85))
            p = V(0.0 + 0.05 * k, b + 1.3 + dy * 0.3, 0.22 * s + 0.28 * s * (1 + 0.6 * k))
            ell(m, tuple(p), (ln, 0.03, 0.14), ["ice", "cyan"][k], 0.0, R=frame_from(d))
            ell(m, tuple(p + d * (ln * 0.55) + V(0, 0.03, 0)), (0.12, 0.025, 0.05), "white_g", 0.0, R=frame_from(d))
        for x in (0.1, -0.12, -0.3):
            cap(m, (x, b + 0.86, 0.18 * s), (x - 0.08, b + 0.5, 0.3 * s), 0.03, 0.018, "steel", 0.0)
            cap(m, (x - 0.08, b + 0.5, 0.3 * s), (x + 0.03, b + 0.4 + [0, 0.04, 0][fr], 0.4 * s),
                0.022, 0.014, "steel_dark", 0.0)
    return m


def build_rune_hound(fr):
    b = [0, 0.04, -0.02][fr]
    leg = [0, 0.1, -0.05][fr]
    m = Model()
    ell(m, (0, b + 0.86, 0), (0.5, 0.26, 0.23), "steel_dark", 0.03)
    ell(m, (-0.05, b + 0.9, 0), (0.36, 0.1, 0.2), "violet", 0.03)
    for i, (x, y) in enumerate(((-0.28, 0.98), (-0.12, 1.03), (0.05, 1.04), (0.2, 1.0))):
        sph(m, (x, b + y, 0.0), 0.045, "magenta_g" if i % 2 else "cyan_g")
    cap(m, (0.36, b + 0.92, 0), (0.56, b + 1.12, 0), 0.19, 0.16, "steel_dark", 0.02)
    ell(m, (0.64, b + 1.16, 0), (0.24, 0.2, 0.2), "steel", 0.03)
    ell(m, (0.8, b + 1.08, 0), (0.14, 0.095, 0.14), "steel_dark", 0.02)
    sph(m, (0.9, b + 1.1, 0), 0.055, "ink")
    ell(m, (0.74, b + 1.04, 0), (0.09, 0.035, 0.1), "magenta_g", 0.0)
    sph(m, (0.76, b + 1.23, -0.1), 0.04, "magenta_g")
    sph(m, (0.76, b + 1.23, 0.1), 0.04, "cyan_g")
    for z in (-0.11, 0.11):
        cap(m, (0.58, b + 1.32, z), (0.52, b + 1.58, z * 1.6), 0.055, 0.012, "steel", 0.0)
    for x0, s in ((0.32, 1), (-0.28, -1)):
        for z in (-0.16, 0.16):
            sw = leg if s > 0 else -leg
            cap(m, (x0, b + 0.8, z), (x0 + 0.05 + sw * 0.5, b + 0.45, z * 1.2), 0.075, 0.06, "steel_dark", 0.02)
            cap(m, (x0 + 0.05 + sw * 0.5, b + 0.45, z * 1.2), (x0 + 0.1 + sw, b + 0.1, z * 1.25),
                0.06, 0.05, "steel", 0.02)
            ell(m, (x0 + 0.14 + sw, b + 0.06, z * 1.25), (0.11, 0.055, 0.075), "ink", 0.0)
    cap(m, (-0.5, b + 0.9, 0), (-0.74, b + 1.12, 0), 0.06, 0.04, "steel_dark", 0.0)
    cap(m, (-0.74, b + 1.12, 0), (-0.9, b + 1.35, 0), 0.04, 0.025, "steel", 0.0)
    sph(m, (-0.91, b + 1.37, 0), 0.055, "magenta_g")
    return m


def build_thicket_golem(fr):
    b = [0, 0.05, -0.02][fr]
    sw = [0, 0.08, -0.05][fr]
    m = Model()
    for s in (-1, 1):
        cap(m, (0.0, 0.95 + b, 0.25 * s), (0.04, 0.5 + b * 0.5, 0.28 * s), 0.16, 0.13, "wood", 0.03)
        cap(m, (0.04, 0.5 + b * 0.5, 0.28 * s), (0.02, 0.14, 0.28 * s), 0.13, 0.11, "wood", 0.03)
        ell(m, (0.1, 0.1, 0.28 * s), (0.24, 0.11, 0.17), "moss", 0.03)
    ell(m, (0, b + 1.22, 0), (0.46, 0.48, 0.44), "wood", 0.04)
    ell(m, (0.05, b + 1.3, 0), (0.4, 0.38, 0.38), "moss", 0.04)
    for s in (-1, 1):
        ell(m, (0.0, b + 1.58, 0.45 * s), (0.27, 0.24, 0.24), "moss", 0.04)
        ell(m, (-0.06, b + 1.66, 0.47 * s), (0.2, 0.17, 0.19), "emerald", 0.04)
        cap(m, (0.02, b + 1.5, 0.48 * s), (0.12 + sw * 0.4, b + 1.0, 0.62 * s), 0.16, 0.13, "wood", 0.03)
        cap(m, (0.12 + sw * 0.4, b + 1.0, 0.62 * s), (0.2 + sw, b + 0.52, 0.62 * s), 0.15, 0.16, "moss", 0.03)
        sph(m, (0.25 + sw, b + 0.38, 0.62 * s), 0.2, "wood", 0.03)
        for k in range(3):
            cap(m, (0.28 + sw, b + 0.32, 0.55 * s + 0.05 * k), (0.38 + sw, b + 0.18, 0.54 * s + 0.06 * k),
                0.055, 0.025, "moss", 0.0)
    ell(m, (0.29, b + 1.24, 0), (0.14, 0.15, 0.2), "ink", 0.0)
    sph(m, (0.39, b + 1.26, 0), 0.1, "cyan_g" if fr == 2 else "emerald_g")
    ring(m, (0.42, b + 1.26, 0), 0.16, "gold", 8, 0.028, normal=(0.4, 0.1, 0.9))
    ell(m, (0.02, b + 1.82, 0), (0.17, 0.16, 0.16), "wood", 0.03)
    ell(m, (0.1, b + 1.84, 0), (0.13, 0.11, 0.13), "moss", 0.03)
    for z in (-0.07, 0.07):
        sph(m, (0.21, b + 1.85, z), 0.035, "gold_g")
    for s in (-1, 1):
        cap(m, (0.0, b + 1.94, 0.1 * s), (-0.06, b + 2.2, 0.2 * s), 0.055, 0.025, "wood", 0.0)
        cap(m, (-0.06, b + 2.2, 0.2 * s), (0.06, b + 2.38, 0.27 * s), 0.035, 0.015, "wood", 0.0)
        cap(m, (-0.02, b + 2.12, 0.16 * s), (-0.2, b + 2.3, 0.24 * s), 0.03, 0.012, "moss", 0.0)
        cap(m, (0.3, b + 1.15, 0.5 * s), (0.42, b + 0.78, 0.52 * s), 0.03, 0.014, "emerald", 0.0)
        sph(m, (0.43, b + 0.75, 0.52 * s), 0.045, "cyan_g")
    return m


def build_ember_mech(fr):
    b = [0, 0.05, -0.02][fr]
    sw = [0, 0.06, -0.04][fr]
    m = Model()
    for s in (-1, 1):
        cap(m, (0, 0.95 + b, 0.25 * s), (0.05 + sw * 0.5, 0.52, 0.3 * s), 0.15, 0.12, "steel_dark", 0.03)
        cap(m, (0.05 + sw * 0.5, 0.52, 0.3 * s), (0.1, 0.15, 0.3 * s), 0.14, 0.11, "steel", 0.0)
        ell(m, (0.18, 0.1, 0.3 * s), (0.25, 0.11, 0.16), "red" if s > 0 else "steel_dark", 0.02)
        ell(m, (0.06, 0.52, 0.3 * s), (0.12, 0.12, 0.12), "orange", 0.0)
    ell(m, (0, 0.98 + b, 0), (0.34, 0.2, 0.3), "steel_dark", 0.02)
    ell(m, (0.0, 1.3 + b, 0), (0.48, 0.42, 0.44), "red", 0.03)
    ell(m, (-0.04, 1.34 + b, 0), (0.43, 0.34, 0.38), "steel_dark", 0.02)
    ell(m, (0.4, 1.3 + b, 0), (0.12, 0.2, 0.24), "steel", 0.0)
    ell(m, (0.47, 1.3 + b, 0), (0.08, 0.15, 0.17), "ink", 0.0)
    sph(m, (0.53, 1.3 + b, 0), 0.085, "lava_g")
    for z in (-0.12, 0.12):
        cap(m, (0.5, 1.16 + b, z), (0.5, 1.44 + b, z), 0.022, 0.022, "steel", 0.0)
    for s in (-1, 1):
        ell(m, (0, b + 1.62, 0.46 * s), (0.25, 0.2, 0.22), "steel", 0.03)
        ell(m, (-0.02, b + 1.74, 0.46 * s), (0.2, 0.09, 0.2), "orange", 0.02)
        cap(m, (-0.05, b + 1.68, 0.46 * s), (-0.08, b + 2.02, 0.5 * s), 0.11, 0.095, "steel_dark", 0.0)
        ell(m, (-0.08, b + 2.04, 0.5 * s), (0.11, 0.035, 0.11), "ink", 0.0)
        sph(m, (-0.08, b + 2.06, 0.5 * s), 0.05, "lava_g")
    for s in (-1, 1):
        cap(m, (0.05, b + 1.48, 0.48 * s), (0.18 + sw * 0.5, b + 1.05, 0.62 * s), 0.13, 0.115, "steel_dark", 0.03)
        cap(m, (0.18 + sw * 0.5, b + 1.05, 0.62 * s), (0.32 + sw, b + 0.78, 0.6 * s), 0.13, 0.15,
            "red" if s > 0 else "steel", 0.02)
        ell(m, (0.42 + sw, b + 0.72, 0.6 * s), (0.17, 0.16, 0.16), "steel", 0.0)
        ell(m, (0.52 + sw, b + 0.72, 0.6 * s), (0.07, 0.1, 0.11), "orange", 0.0)
    ell(m, (0.12, b + 1.82, 0), (0.19, 0.16, 0.18), "steel", 0.03)
    ell(m, (0.25, b + 1.82, 0), (0.075, 0.055, 0.13), "ink", 0.0)
    for z in (-0.07, 0.07):
        sph(m, (0.31, b + 1.82, z), 0.032, "white_g" if fr == 2 else "lava_g")
    for z in (-0.13, 0.13):
        cap(m, (-0.34, b + 1.4, z), (-0.5, b + 1.92, z * 1.5), 0.065, 0.055, "steel_dark", 0.0)
        ell(m, (-0.5, b + 1.95, z * 1.5), (0.075, 0.03, 0.075), "orange" if fr == 1 else "lava_g", 0.0)
    return m


def build_void_sentinel(fr):
    b = [0, 0.06, -0.03][fr]
    m = Model()
    for s in (-1, 0, 1):
        cap(m, (0.0, b + 0.8, 0.12 * s), (-0.06, b + 0.25, 0.24 * s), 0.1, 0.02,
            "steel_dark" if s == 0 else "void", 0.02)
        sph(m, (-0.06, b + 0.22, 0.24 * s), 0.045, "magenta_g")
    ell(m, (0, b + 1.12, 0), (0.38, 0.48, 0.36), "void", 0.03)
    ell(m, (0.05, b + 1.2, 0), (0.32, 0.36, 0.3), "steel_dark", 0.02)
    ell(m, (0.28, b + 1.16, 0), (0.12, 0.16, 0.16), "ink", 0.0)
    sph(m, (0.38, b + 1.18, 0), 0.095, "magenta_g")
    ring(m, (0.41, b + 1.18, 0), 0.15, "steel", 8, 0.028, normal=(0.45, 0.1, 0.85))
    for s in (-1, 1):
        ell(m, (0, b + 1.5, 0.42 * s), (0.24, 0.16, 0.2), "steel_dark", 0.03)
        ell(m, (-0.02, b + 1.6, 0.45 * s), (0.15, 0.06, 0.14), "gold" if fr == 1 else "steel", 0.0)
        cap(m, (-0.02, b + 1.6, 0.45 * s), (-0.16, b + 2.0, 0.6 * s), 0.085, 0.015, "void", 0.0)
        cap(m, (-0.12, b + 1.9, 0.56 * s), (-0.28, b + 2.1, 0.7 * s), 0.035, 0.01, "magenta_g", 0.0)
    for s in (-1, 1):
        cap(m, (0.02, b + 1.42, 0.44 * s), (0.14, b + 1.05, 0.58 * s), 0.1, 0.085, "void", 0.03)
        cap(m, (0.14, b + 1.05, 0.58 * s), (0.3, b + 0.86, 0.58 * s), 0.085, 0.075, "steel_dark", 0.02)
        cap(m, (0.34, b + 0.84, 0.58 * s), (0.72, b + 0.64, 0.6 * s), 0.08, 0.02, "steel", 0.0)
        cap(m, (0.4, b + 0.82, 0.58 * s), (0.68, b + 0.68, 0.6 * s), 0.025, 0.012, "magenta_g", 0.0)
    ell(m, (0.05, b + 1.72, 0), (0.24, 0.25, 0.22), "void", 0.03)
    ell(m, (0.13, b + 1.68, 0), (0.16, 0.18, 0.15), "ink", 0.0)
    for z in (-0.075, 0.075):
        sph(m, (0.255, b + 1.71, z), 0.045, "magenta_g")
    for (z, hgt) in ((-0.14, 0.34), (0, 0.42), (0.14, 0.34)):
        cap(m, (0.0, b + 1.88, z), (0.0, b + 1.88 + hgt, z * 1.5), 0.05, 0.012, "gold" if z == 0 else "steel", 0.0)
        sph(m, (0.0, b + 1.88 + hgt, z * 1.5), 0.035, "magenta_g")
    return m


def build_aether_wyrm(fr):
    b = [0, 0.07, -0.04][fr]
    wig = [0, 0.14, -0.12][fr]
    m = Model()
    pts = [(-0.72, 0.8, 0.05), (-0.5, 0.62, -0.05), (-0.22, 0.72, 0.12), (0.02, 0.95, 0.02),
           (0.16, 1.28, -0.08), (0.28, 1.62, 0.02), (0.46, 1.82, 0.06)]
    for i in range(len(pts) - 1):
        x0, y0, z0 = pts[i]
        x1, y1, z1 = pts[i + 1]
        wy = wig * (0.5 if i % 2 else -0.5)
        t = 0.085 + i * 0.018
        cap(m, (x0 + b * 0.3, y0 + b + wy, z0), (x1 + b * 0.3, y1 + b - wy * 0.5, z1), t, t * 0.9,
            "teal" if i % 2 == 0 else "cyan", 0.03)
        if i in (2, 4):
            sph(m, ((x0 + x1) / 2 + b * 0.3, (y0 + y1) / 2 + b, z0), t * 1.05, "ice", 0.01)
    for (x, y, z) in pts[1:-1]:
        ell(m, (x + b * 0.3 + 0.07, y + b - 0.04, z), (0.09, 0.1, 0.09), "ice", 0.02)
    ell(m, (-0.86, b + 0.86, 0.06), (0.24, 0.14, 0.035), "cyan_g", 0.0, R=frame_from(V(0.3, 0.9, 0.2)))
    ell(m, (0.56, b + 1.86, 0.06), (0.28, 0.22, 0.22), "teal", 0.03)
    ell(m, (0.78, b + 1.76, 0.06), (0.18, 0.11, 0.16), "cyan", 0.02)
    ell(m, (0.75, b + 1.65, 0.06), (0.15, 0.06, 0.12), "violet", 0.02)
    for z in (-0.12, 0.12):
        sph(m, (0.72, b + 1.94, z + 0.06), 0.05, "gold_g")
    for z in (-0.1, 0.1):
        cap(m, (0.5, b + 2.04, z + 0.06), (0.36, b + 2.36, z * 1.8 + 0.06), 0.06, 0.015, "gold", 0.0)
        cap(m, (0.36, b + 2.36, z * 1.8 + 0.06), (0.22, b + 2.5, z * 2.1 + 0.06), 0.035, 0.01, "gold_g", 0.0)
    for s in (-1, 1):
        ell(m, (0.0, b + 1.5, 0.42 * s), (0.45, 0.04, 0.2), "cyan" if s > 0 else "violet", 0.02,
            R=frame_from(V(0.15, 0.55, s * 0.85)))
        ell(m, (-0.08, b + 1.44, 0.52 * s), (0.3, 0.03, 0.12), "ice", 0.0, R=frame_from(V(0.15, 0.5, s * 0.9)))
        for (x, y, ln) in ((0.2, 1.28, 0.28), (-0.08, 1.0, 0.22)):
            cap(m, (x, b + y, 0.18 * s), (x - 0.18, b + y - 0.18, 0.38 * s), ln * 0.25, 0.012, "cyan_g", 0.0)
    for i, (x, y, z) in enumerate(((0.78, 2.25, 0.0), (-0.5, 1.5, 0.3), (0.3, 0.5, -0.3))):
        sph(m, (x, y + b + [0, 0.05, -0.03][fr] * (1 if i % 2 else -1), z), 0.04,
            "gold_g" if i == 0 else "white_g")
    return m


def build_frost_wolf(fr):
    b = [0, 0.06, -0.04][fr]
    sw = [0, 0.08, -0.06][fr]
    m = Model()
    for s in (-1, 1):
        for (lx, ly) in ((0.32, 0.22), (-0.36, 0.22)):
            step = sw if lx > 0 else -sw
            cap(m, (lx, 0.52 + b, 0.22 * s), (lx + 0.05 + step, 0.14, 0.26 * s), 0.1, 0.075, "ice", 0.02)
            ell(m, (lx + 0.08 + step, 0.07, 0.26 * s), (0.14, 0.07, 0.095), "steel_dark", 0.02)
    ell(m, (0.0, 0.66 + b, 0), (0.48, 0.28, 0.3), "white", 0.04)
    ell(m, (-0.04, 0.74 + b, 0), (0.4, 0.18, 0.26), "ice", 0.03)
    for i, x in enumerate((-0.22, 0.0, 0.2)):
        cap(m, (x, 0.88 + b, 0), (x - 0.1, 1.12 + b, 0.02 * (i - 1)), 0.075, 0.012, "ice", 0.0)
        sph(m, (x - 0.1, 1.12 + b, 0.02 * (i - 1)), 0.03, "cyan_g")
    cap(m, (-0.44, 0.78 + b, 0), (-0.8, 0.98 + b + sw * 0.5, 0.06), 0.11, 0.035, "ice", 0.02)
    sph(m, (-0.82, 0.99 + b + sw * 0.5, 0.06), 0.05, "white_g")
    ell(m, (0.32, 0.6 + b, 0), (0.22, 0.24, 0.26), "white", 0.03)
    ell(m, (0.5, 0.9 + b, 0), (0.23, 0.21, 0.22), "white", 0.03)
    ell(m, (0.68, 0.84 + b, 0), (0.17, 0.11, 0.14), "ice", 0.02)
    ell(m, (0.82, 0.86 + b, 0), (0.07, 0.06, 0.08), "ink", 0.0)
    sph(m, (0.87, 0.88 + b, 0), 0.035, "white_g")
    for s in (-1, 1):
        cap(m, (0.42, 1.04 + b, 0.15 * s), (0.34, 1.34 + b, 0.24 * s), 0.085, 0.015, "ice", 0.0)
        cap(m, (0.36, 1.3 + b, 0.22 * s), (0.32, 1.42 + b, 0.26 * s), 0.03, 0.008, "cyan_g", 0.0)
        sph(m, (0.6, 0.94 + b, 0.12 * s), 0.045, "cyan_g")
        ell(m, (0.2, 0.86 + b, 0.26 * s), (0.16, 0.1, 0.09), "white", 0.02)
        cap(m, (0.76, 0.78 + b, 0.06 * s), (0.78, 0.7 + b, 0.06 * s), 0.022, 0.006, "white_g", 0.0)
    return m


def build_aurora_wisp(fr):
    b = [0, 0.08, -0.05][fr]
    m = Model()
    ell(m, (0, 1.05 + b, 0), (0.3, 0.36, 0.26), "teal_g", 0.03)
    ell(m, (0.04, 1.07 + b, 0.02), (0.2, 0.26, 0.19), "emerald_g", 0.02)
    sph(m, (0, 1.2 + b, 0.06), 0.11, "white_g")
    ell(m, (0.24, 1.02 + b, 0), (0.09, 0.16, 0.15), "ink", 0.0)
    for z in (-0.09, 0.09):
        sph(m, (0.32, 1.06 + b, z), 0.04, "cyan_g")
    for s in (-1, 1):
        for j in range(5):
            t0 = j / 5
            x = -0.1 + 0.5 * t0
            y = 1.55 + 0.18 * math.sin(t0 * 2.4 + 0.5 * fr) - 0.35 * t0 * t0 + b
            z = s * (0.18 + 0.32 * t0 + 0.05 * math.sin(t0 * 3.0))
            ell(m, (x - 0.15, y, z), (0.16, 0.05, 0.055), ("violet", "cyan", "teal", "emerald", "cyan")[j], 0.02,
                R=frame_from(V(0.2, 0.35, 0.2 * s)))
            sph(m, (x - 0.15, y, z), 0.028, "white_g" if j % 2 == 0 else "cyan_g")
    for k, (x, z) in enumerate(((-0.15, 0.12), (-0.28, -0.1), (-0.05, -0.2))):
        cap(m, (x, 0.95 + b, z), (x - 0.35, 0.45 + b + 0.08 * k * (1 if fr == 1 else -1), z * 1.6), 0.13, 0.03,
            "cyan" if k % 2 else "teal", 0.02)
        sph(m, (x - 0.36, 0.44 + b, z * 1.6), 0.04, "white_g")
    for (x, y, z) in ((0.25, 1.42, 0.2), (-0.3, 1.5, -0.12), (0.1, 0.72, 0.3)):
        cap(m, (x, y + b, z), (x + 0.06, y + 0.16 + b, z), 0.035, 0.008, "white_g", 0.0)
    return m


def build_glacier_golem(fr):
    b = [0, 0.07, -0.04][fr]
    sw = [0, 0.1, -0.08][fr]
    m = Model()
    for s in (-1, 1):
        cap(m, (-0.05, 0.62 + b, 0.3 * s), (0.0, 0.18, 0.34 * s), 0.24, 0.28, "steel", 0.03)
        ell(m, (0.04, 0.13, 0.34 * s), (0.3, 0.14, 0.24), "ice", 0.03)
    ell(m, (0.0, 0.72 + b, 0), (0.46, 0.3, 0.44), "steel_dark", 0.03)
    ell(m, (0.02, 1.2 + b, 0), (0.56, 0.48, 0.52), "ice", 0.04)
    ell(m, (0.06, 1.22 + b, 0), (0.48, 0.4, 0.44), "cyan", 0.03)
    ell(m, (-0.06, 1.3 + b, 0), (0.44, 0.34, 0.38), "steel", 0.03)
    sph(m, (0.44, 1.2 + b, 0), 0.12, "cyan_g")
    ring(m, (0.47, 1.2 + b, 0), 0.19, "ice", 8, 0.03)
    for s in (-1, 1):
        ell(m, (0.0, 1.62 + b, 0.52 * s), (0.34, 0.3, 0.3), "ice", 0.04)
        ell(m, (-0.04, 1.7 + b, 0.55 * s), (0.26, 0.16, 0.24), "steel", 0.03)
        for k, (dx, dy, dz) in enumerate(((-0.1, 0.34, 0.08), (0.06, 0.44, -0.06), (0.2, 0.3, 0.1))):
            cap(m, (0.0, 1.8 + b, 0.55 * s), (dx, 1.82 + dy + b, 0.55 * s + dz * s), 0.085, 0.012, "ice" if k != 1 else "white", 0.0)
            sph(m, (dx, 1.82 + dy + b, 0.55 * s + dz * s), 0.035, "cyan_g")
    for s in (-1, 1):
        cap(m, (0.02, 1.5 + b, 0.66 * s), (0.12 + sw * 0.4, 1.02 + b, 0.76 * s), 0.2, 0.17, "steel_dark", 0.03)
        ell(m, (0.16 + sw, 0.86 + b, 0.78 * s), (0.27, 0.25, 0.25), "ice", 0.03)
        ell(m, (0.28 + sw, 0.68 + b, 0.8 * s), (0.2, 0.16, 0.2), "cyan", 0.02)
        for k in (-1, 0, 1):
            cap(m, (0.38 + sw, 0.64 + b, 0.8 * s + 0.08 * k), (0.46 + sw, 0.42 + b, 0.8 * s + 0.1 * k), 0.06, 0.02, "white", 0.0)
    ell(m, (0.12, 1.86 + b, 0), (0.26, 0.22, 0.26), "ice", 0.03)
    ell(m, (0.22, 1.8 + b, 0), (0.18, 0.14, 0.18), "steel_dark", 0.02)
    for z in (-0.085, 0.085):
        sph(m, (0.36, 1.84 + b, z), 0.05, "cyan_g")
    for z, hgt in ((-0.15, 0.3), (0.0, 0.42), (0.15, 0.3)):
        cap(m, (0.08, 2.04 + b, z), (0.0, 2.04 + b + hgt, z * 1.6), 0.055, 0.012, "ice", 0.0)
        sph(m, (0.0, 2.04 + b + hgt, z * 1.6), 0.028, "cyan_g")
    for (x, y, z) in ((0.5, 1.5, 0.3), (-0.4, 1.1, -0.3), (0.3, 0.5, 0.4)):
        sph(m, (x, y + b + 0.04 * fr, z), 0.04, "white_g")
    return m


def build_dune_stalker(fr):
    b = [0, 0.05, -0.04][fr]
    sw = [0, 0.1, -0.08][fr]
    m = Model()
    for s in (-1, 1):
        for i, x in enumerate((-0.34, -0.05, 0.24)):
            k = sw * (i - 1) * 0.45
            cap(m, (x, 0.55 + b, 0.3 * s), (x + 0.08 + k, 0.42 + b, 0.62 * s), 0.075, 0.055, "brass", 0.02)
            cap(m, (x + 0.08 + k, 0.42 + b, 0.62 * s), (x + 0.1 + k, 0.1, 0.82 * s), 0.055, 0.025, "steel_dark", 0.02)
            sph(m, (x + 0.1 + k, 0.07, 0.84 * s), 0.04, "gold_g")
    segs = [(-0.52, 0.6, 0.24, 0.18), (-0.24, 0.68, 0.28, 0.24), (0.04, 0.74, 0.3, 0.28), (0.3, 0.7, 0.26, 0.24)]
    for i, (x, y, r, h) in enumerate(segs):
        ell(m, (x, y + b, 0), (r + 0.04, h, r + 0.06), "brass" if i % 2 == 0 else "gold", 0.03)
        ell(m, (x, y + 0.16 + b, 0), (r * 0.75, 0.07, r * 0.8), "leather", 0.02)
        sph(m, (x, y + 0.24 + b, 0), 0.045, "orange_g" if i % 2 else "lava_g")
    for s in (-1, 1):
        cap(m, (0.5, 0.72 + b, 0.24 * s), (0.78 + sw, 0.82 + b, 0.42 * s), 0.11, 0.09, "brass", 0.02)
        ell(m, (0.94 + sw, 0.86 + b, 0.5 * s), (0.2, 0.1, 0.12), "gold", 0.02, R=frame_from(V(0.6, 0.2, 0.3 * s)))
        cap(m, (0.92 + sw, 0.92 + b, 0.52 * s), (1.12 + sw, 1.0 + b, 0.3 * s), 0.045, 0.01, "steel_dark", 0.0)
        sph(m, (0.86 + sw, 0.88 + b, 0.5 * s), 0.045, "orange_g")
    ell(m, (0.56, 0.72 + b, 0), (0.22, 0.18, 0.22), "steel_dark", 0.03)
    for z in (-0.1, 0.1):
        sph(m, (0.74, 0.78 + b, z), 0.05, "lava_g")
    for z in (-0.06, 0.06):
        sph(m, (0.76, 0.68 + b, z), 0.03, "orange_g")
    pts = [(-0.62, 0.72, 0), (-0.86, 0.92, 0.05), (-0.92, 1.24, 0.1), (-0.76, 1.5, 0.12), (-0.54, 1.62, 0.1)]
    for i in range(len(pts) - 1):
        a = pts[i]
        e = pts[i + 1]
        t = 0.12 - 0.015 * i
        cap(m, (a[0], a[1] + b, a[2]), (e[0], e[1] + b, e[2]), t, t * 0.85, "brass" if i % 2 == 0 else "steel_dark", 0.03)
        sph(m, (e[0], e[1] + b, e[2]), t * 0.6 + 0.02, "orange_g" if i > 1 else "gold")
    sph(m, (-0.44, 1.68 + b, 0.1), 0.08, "lava_g")
    cap(m, (-0.44, 1.68 + b, 0.1), (-0.28, 1.84 + b, 0.08), 0.06, 0.012, "steel", 0.0)
    sph(m, (-0.28, 1.84 + b, 0.08), 0.035, "lava_g")
    return m


def build_mirage_djinn(fr):
    b = [0, 0.09, -0.05][fr]
    sw = [0, 0.08, -0.06][fr]
    m = Model()
    for i, (x, y, r) in enumerate(((0.0, 0.32, 0.16), (-0.12, 0.52, 0.2), (-0.2, 0.72, 0.24))):
        ell(m, (x - 0.1 * i, y + b * 0.4, 0.06 * i), (r, r * 0.9, r * 0.85), ("orange", "gold", "brass")[i], 0.03)
    ell(m, (0.0, 1.08 + b, 0), (0.36, 0.42, 0.32), "gold", 0.04)
    ell(m, (0.06, 1.12 + b, 0), (0.26, 0.32, 0.24), "orange", 0.03)
    ell(m, (-0.02, 0.86 + b, 0), (0.34, 0.1, 0.3), "magenta", 0.02)
    sph(m, (0.3, 0.9 + b, 0.12), 0.075, "cyan_g")
    for s in (-1, 1):
        cap(m, (0.06, 1.36 + b, 0.34 * s), (0.28, 1.12 + b, 0.42 * s), 0.09, 0.08, "gold", 0.02)
        cap(m, (0.28, 1.12 + b, 0.42 * s), (0.44 + sw * 0.5, 1.18 + b, 0.12 * s), 0.075, 0.055, "orange", 0.02)
        ell(m, (0.5 + sw * 0.5, 1.2 + b, 0.1 * s), (0.08, 0.075, 0.075), "brass", 0.0)
        ell(m, (0.34, 1.13 + b, 0.3 * s), (0.07, 0.07, 0.08), "gold_g", 0.0)
    ell(m, (0.08, 1.56 + b, 0), (0.22, 0.22, 0.2), "orange", 0.03)
    ell(m, (0.22, 1.52 + b, 0), (0.14, 0.13, 0.14), "gold", 0.02)
    for z in (-0.07, 0.07):
        sph(m, (0.32, 1.55 + b, z), 0.038, "lava_g")
    ell(m, (0.02, 1.76 + b, 0), (0.29, 0.16, 0.26), "violet", 0.03)
    ell(m, (-0.02, 1.86 + b, 0), (0.2, 0.12, 0.18), "magenta", 0.02)
    sph(m, (0.22, 1.8 + b, 0.02), 0.07, "cyan_g")
    for k in range(3):
        sph(m, (0.24 + 0.04 * k, 1.94 + k * 0.07 + b, 0.02), 0.03, "gold_g")
    cap(m, (0.52 + sw * 0.5, 1.24 + b, 0.1), (0.76 + sw, 1.5 + b, 0.04), 0.045, 0.012, "gold", 0.0)
    sph(m, (0.5 + sw * 0.5, 1.2 + b, 0.1), 0.06, "lava_g")
    ring(m, (0.0, 1.5 + b, -0.05), 0.56, "gold_g", 16, 0.036, normal=(0.5, 0.1, 0.86))
    for i, (x, y, z) in enumerate(((0.42, 1.9, 0.25), (-0.3, 1.8, 0.4), (0.1, 2.2, -0.2))):
        sph(m, (x, y + b + 0.05 * fr * (1 if i % 2 else -1), z), 0.045, "gold_g" if i % 2 else "orange_g")
    return m


def build_obsidian_colossus(fr):
    b = [0, 0.07, -0.04][fr]
    sw = [0, 0.1, -0.08][fr]
    m = Model()
    for s in (-1, 1):
        cap(m, (0.0, 0.7 + b, 0.32 * s), (0.04, 0.16, 0.36 * s), 0.24, 0.3, "void", 0.03)
        ell(m, (0.1, 0.12, 0.36 * s), (0.32, 0.13, 0.25), "shadow", 0.02)
        ell(m, (0.06, 0.34, 0.36 * s), (0.26, 0.08, 0.22), "gold", 0.02)
    ell(m, (0.0, 0.82 + b, 0), (0.46, 0.28, 0.42), "ink", 0.03)
    ell(m, (0.0, 1.32 + b, 0), (0.62, 0.56, 0.58), "void", 0.04)
    ell(m, (0.1, 1.3 + b, 0), (0.48, 0.44, 0.46), "ink", 0.03)
    sph(m, (0.42, 1.34 + b, 0), 0.14, "lava_g")
    for (z, ht) in ((-0.26, 0.3), (0, 0.42), (0.26, 0.3)):
        cap(m, (0.48, 1.34 + b, 0), (0.52, 1.34 + b + ht * 0.4, z), 0.035, 0.012, "orange_g", 0.0)
    for s in (-1, 1):
        ell(m, (0.0, 1.74 + b, 0.58 * s), (0.4, 0.32, 0.34), "void", 0.04)
        ell(m, (-0.04, 1.86 + b, 0.6 * s), (0.3, 0.14, 0.26), "steel_dark", 0.03)
        for k, (dx, dy, dz) in enumerate(((-0.14, 0.5, 0.06), (0.04, 0.66, -0.04), (0.22, 0.46, 0.08))):
            cap(m, (0.0, 1.92 + b, 0.6 * s), (dx, 1.92 + dy + b, 0.6 * s + dz * s), 0.105, 0.014, "shadow", 0.0)
            cap(m, (dx * 0.7, 1.92 + dy * 0.72 + b, 0.6 * s + dz * 0.7 * s), (dx, 1.92 + dy + b, 0.6 * s + dz * s), 0.04, 0.008, "magenta_g", 0.0)
    for s in (-1, 1):
        cap(m, (0.02, 1.62 + b, 0.72 * s), (0.14 + sw * 0.4, 1.1 + b, 0.82 * s), 0.23, 0.19, "void", 0.03)
        ell(m, (0.18 + sw, 0.92 + b, 0.84 * s), (0.3, 0.3, 0.28), "shadow", 0.03)
        for k in (-1, 0, 1):
            cap(m, (0.32 + sw, 0.78 + b, 0.84 * s + 0.1 * k), (0.46 + sw, 0.5 + b, 0.84 * s + 0.12 * k), 0.075, 0.018, "ink", 0.0)
            sph(m, (0.46 + sw, 0.5 + b, 0.84 * s + 0.12 * k), 0.03, "magenta_g")
        cap(m, (0.08, 1.62 + b, 0.74 * s), (0.16, 1.24 + b, 0.82 * s), 0.07, 0.02, "orange_g", 0.0)
    ell(m, (0.12, 1.98 + b, 0), (0.28, 0.24, 0.28), "shadow", 0.03)
    ell(m, (0.24, 1.92 + b, 0), (0.18, 0.16, 0.2), "ink", 0.02)
    for z in (-0.09, 0.09):
        sph(m, (0.38, 1.96 + b, z), 0.055, "lava_g")
    for z, hgt in ((-0.16, 0.34), (0.0, 0.5), (0.16, 0.34)):
        cap(m, (0.08, 2.16 + b, z), (-0.02, 2.16 + b + hgt, z * 1.7), 0.06, 0.012, "gold", 0.0)
        sph(m, (-0.02, 2.16 + b + hgt, z * 1.7), 0.04, "gold_g")
    for i, (x, y, z) in enumerate(((0.55, 2.0, 0.35), (-0.42, 1.5, -0.4), (0.3, 0.5, 0.42))):
        cap(m, (x, y + b + 0.05 * fr * (1 if i % 2 else -1), z), (x + 0.12, y + 0.18 + b, z), 0.05, 0.01, "violet", 0.0)
        sph(m, (x, y + b, z), 0.03, "magenta_g")
    return m


BUILDERS = {
    "mossbot": build_mossbot, "glitch_slime": build_glitch_slime, "crystal_wisp": build_crystal_wisp,
    "thorn_drone": build_thorn_drone, "rune_hound": build_rune_hound, "thicket_golem": build_thicket_golem,
    "ember_mech": build_ember_mech, "void_sentinel": build_void_sentinel, "aether_wyrm": build_aether_wyrm,
    "frost_wolf": build_frost_wolf, "aurora_wisp": build_aurora_wisp, "glacier_golem": build_glacier_golem,
    "dune_stalker": build_dune_stalker, "mirage_djinn": build_mirage_djinn, "obsidian_colossus": build_obsidian_colossus,
}


def build_boss(fr):
    b = [0, 0.08, -0.05][fr]
    wig = [0, 0.18, -0.14][fr]
    m = Model()
    ell(m, (-0.1, b + 1.35, 0), (0.95, 0.58, 0.62), "void", 0.04)
    ell(m, (-0.25, b + 1.45, 0), (0.8, 0.45, 0.55), "steel_dark", 0.04)
    for (x, y, r) in ((-0.55, 1.8, 0.32), (-0.15, 1.88, 0.36), (0.28, 1.8, 0.3)):
        ell(m, (x, b + y, 0), (r, 0.16, r * 0.95), "steel", 0.03)
        sph(m, (x, b + y + 0.13, 0), 0.06, "cyan_g")
    ell(m, (0.78, b + 1.42, 0), (0.55, 0.45, 0.48), "steel_dark", 0.04)
    ell(m, (1.05, b + 1.3, 0), (0.42, 0.28, 0.38), "steel", 0.03)
    ell(m, (1.28, b + 1.2, 0), (0.25, 0.16, 0.3), "cyan_g" if fr == 2 else "gold", 0.03)
    ell(m, (0.96, b + 1.02, 0), (0.45, 0.16, 0.36), "void", 0.03)
    for k in range(4):
        for s in (-1, 1):
            cap(m, (0.75 + k * 0.16, b + 1.12, s * (0.16 + 0.02 * k)),
                (0.78 + k * 0.16, b + 0.96, s * (0.17 + 0.02 * k)), 0.045, 0.012, "white_g", 0.0)
    for s in (-1, 1):
        for k in range(3):
            sph(m, (0.98 + k * 0.13, b + 1.5, s * (0.22 - 0.03 * k)), 0.055, "cyan_g" if k % 2 else "magenta_g")
    for (x, z, hgt, mat) in ((0.6, -0.25, 0.75, "gold"), (0.55, 0.0, 0.9, "gold_g"), (0.6, 0.25, 0.75, "gold")):
        cap(m, (x, b + 1.78, z), (x - 0.3, b + 1.78 + hgt, z * 1.8), 0.12, 0.025, mat, 0.0)
        cap(m, (x - 0.26, b + 1.72 + hgt, z * 1.7), (x - 0.5, b + 1.78 + hgt * 1.08, z * 2.2), 0.055, 0.014, mat, 0.0)
    ell(m, (0.42, b + 1.28, 0), (0.2, 0.24, 0.26), "ink", 0.0)
    sph(m, (0.58, b + 1.3, 0), 0.16, "magenta_g")
    ring(m, (0.62, b + 1.3, 0), 0.27, "gold_g", 12, 0.05, normal=(0.45, 0.1, 0.85))
    for s in (-1, 1):
        for k in range(3):
            d = nrm(V(-0.25, 0.75 - 0.22 * k, s * (0.55 + 0.32 * k)))
            base = V(-0.35, 1.6 + b, 0.3 * s)
            p = base + d * (0.45 + 0.25 * k)
            ln = (1.1, 0.95, 0.75)[k]
            ell(m, tuple(p), (ln, 0.09 - 0.015 * k, 0.24), ("violet", "cyan", "ice")[k], 0.03, R=frame_from(d))
            sph(m, tuple(base + d * (0.45 + 0.25 * k + ln * 0.86)), 0.085, "gold_g" if k % 2 == 0 else "cyan_g")
    tail = [(-0.9, 1.25, 0), (-1.3, 1.05, 0.1), (-1.65, 1.2, 0.2), (-1.9, 1.55, 0.28), (-1.95, 1.95, 0.3), (-1.8, 2.3, 0.25)]
    for i in range(len(tail) - 1):
        a = V(tail[i][0], tail[i][1] + b, tail[i][2])
        e = V(tail[i + 1][0], tail[i + 1][1] + b, tail[i + 1][2])
        r = 0.42 - i * 0.065
        cap(m, tuple(a), tuple(e), r, r * 0.86, "steel_dark" if i % 2 == 0 else "void", 0.04)
        ell(m, tuple(a + V(0, r * 0.75, 0)), (r * 0.6, 0.1, r * 0.5), "steel", 0.02)
    ell(m, (-1.78, b + 2.42, 0.25), (0.48, 0.32, 0.06), "cyan_g", 0.0, R=frame_from(V(-0.15, 0.9, 0.3)))
    for s in (-1, 1):
        cap(m, (0.55, b + 0.92, 0.3 * s), (0.85, b + 0.48, 0.4 * s), 0.16, 0.1, "steel_dark", 0.02)
        for k in (-1, 0, 1):
            cap(m, (0.85, b + 0.48, 0.4 * s), (1.08, b + 0.32, 0.4 * s + k * 0.1), 0.07, 0.02, "gold", 0.0)
    for i, (x, y, z, mt) in enumerate(((0.2, 2.55, 0.35, "cyan_g"), (-0.5, 2.45, -0.4, "magenta_g"),
                                       (1.0, 2.25, 0.2, "gold_g"), (-1.2, 0.8, -0.2, "ice"))):
        sph(m, (x, y + b + wig * (1 if i % 2 else -1), z), 0.08, mt)
    return m


def main():
    cache_dir = PREVIEW / "cache_monsters"
    cache_dir.mkdir(parents=True, exist_ok=True)

    def cached(name, builder, fr, cam, size, shadow=125):
        path = cache_dir / f"{name}_{fr}.png"
        if path.exists():
            return Image.open(path).convert("RGBA")
        rgba = render_rgba(builder(fr), cam, size, SS, shadow_alpha=shadow)
        img = Image.fromarray(rgba)
        img.save(path)
        return img

    sheet = Image.new("RGBA", (SIZE * len(ORDER), SIZE * 3), (0, 0, 0, 0))
    edge_hits = []
    for ci, name in enumerate(ORDER):
        cy, ext = CAMS[name]
        cam = cam_for(cy, ext)
        for fr in range(3):
            cell = cached(name, BUILDERS[name], fr, cam, SIZE)
            a = np.asarray(cell)[..., 3]
            if a[0, :].any() or a[-1, :].any() or a[:, 0].any() or a[:, -1].any():
                edge_hits.append((name, fr))
            sheet.alpha_composite(cell, (ci * SIZE, fr * SIZE))
        print("rendered", name, flush=True)
    sheet.save(ASSETS / "monsters.png")
    save_preview(sheet, "monsters_preview.png", zoom=2)

    bsheet = Image.new("RGBA", (BOSS_SIZE * 3, BOSS_SIZE), (0, 0, 0, 0))
    bcam = cam_for(1.45, 2.55)
    for fr in range(3):
        cell = cached("leviathan", build_boss, fr, bcam, BOSS_SIZE, shadow=150)
        a = np.asarray(cell)[..., 3]
        if a[0, :].any() or a[-1, :].any() or a[:, 0].any() or a[:, -1].any():
            edge_hits.append(("leviathan", fr))
        bsheet.alpha_composite(cell, (fr * BOSS_SIZE, 0))
    bsheet.save(ASSETS / "boss.png")
    save_preview(bsheet, "boss_preview.png", zoom=2)
    print("edge clipping:", edge_hits)
    print("saved monsters and boss", sheet.size, bsheet.size)


if __name__ == "__main__":
    main()
