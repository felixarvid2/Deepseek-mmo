"""Shared pieces for the Aetherfall art pipeline.

Uses pixelforge's palette, sculpt renderer and indexed canvas to make every
in-game sprite and tile. Run the generators from the repo root with:
    .venv/bin/python tools/forge_heroes.py
"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from pixelforge.palette import Palette, make_ramp
from pixelforge.rig import ik
from pixelforge.sculpt import Camera, Material, Model, frame_from, render, rot, to_doc

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public" / "assets"
PREVIEW = ROOT / "tools" / "preview"
ASSETS.mkdir(parents=True, exist_ok=True)
PREVIEW.mkdir(parents=True, exist_ok=True)

# One hue-shifted ramp per material, built with pixelforge's OKLCH ramp maker.
RAMPS = {
    "skin": dict(hue=38, n=4, light=(0.42, 0.9), chroma=0.085, shift_dark=22),
    "hair": dict(hue=265, n=4, light=(0.14, 0.5), chroma=0.06),
    "gold": dict(hue=82, n=5, light=(0.38, 0.95), chroma=0.14),
    "steel": dict(hue=222, n=5, light=(0.26, 0.93), chroma=0.035, shift_light=30),
    "steel_dark": dict(hue=252, n=5, light=(0.16, 0.62), chroma=0.04),
    "cyan": dict(hue=194, n=5, light=(0.42, 0.96), chroma=0.14, light_target=170),
    "teal": dict(hue=172, n=5, light=(0.3, 0.84), chroma=0.11),
    "emerald": dict(hue=145, n=5, light=(0.25, 0.88), chroma=0.14),
    "violet": dict(hue=285, n=5, light=(0.26, 0.82), chroma=0.14, shift_dark=20),
    "magenta": dict(hue=332, n=5, light=(0.36, 0.92), chroma=0.19, shift_dark=25),
    "orange": dict(hue=48, n=4, light=(0.42, 0.92), chroma=0.16),
    "red": dict(hue=20, n=4, light=(0.3, 0.84), chroma=0.16),
    "white": dict(hue=220, n=3, light=(0.7, 0.99), chroma=0.025),
    "leather": dict(hue=35, n=4, light=(0.22, 0.62), chroma=0.08),
    "wood": dict(hue=52, n=4, light=(0.24, 0.62), chroma=0.07),
    "moss": dict(hue=118, n=5, light=(0.24, 0.74), chroma=0.1, shift_dark=30),
    "ink": dict(hue=265, n=3, light=(0.1, 0.36), chroma=0.045),
    "void": dict(hue=278, n=4, light=(0.13, 0.42), chroma=0.08),
    "shadow": dict(hue=265, n=2, light=(0.06, 0.16), chroma=0.03),
    "brass": dict(hue=62, n=4, light=(0.34, 0.8), chroma=0.11),
    "ice": dict(hue=212, n=4, light=(0.55, 0.97), chroma=0.07),
    "lava": dict(hue=28, n=4, light=(0.42, 0.95), chroma=0.2, shift_dark=20),
}
PAL = Palette({k: make_ramp(**v) for k, v in RAMPS.items()})


def make_materials():
    out = {}
    for name in RAMPS:
        spec, shine = 0.12, 12
        if name in ("steel", "steel_dark"):
            spec, shine = 1.1, 24
        elif name in ("gold", "brass"):
            spec, shine = 1.0, 22
        elif name in ("ice",):
            spec, shine = 1.0, 20
        elif name in ("cyan", "teal", "emerald", "magenta", "violet", "red", "lava"):
            spec, shine = 0.35, 16
        out[name] = Material(name, gain=1.0, spec=spec, shine=shine)
        out[name + "_g"] = Material(name, emissive=True, gain=1.0)
    return out


MATS = make_materials()


def V(*a):
    return np.asarray(a, np.float32)


def nrm(v):
    v = np.asarray(v, np.float32)
    return v / (np.linalg.norm(v) + 1e-9)


# --------------------------------------------------------------- primitive helpers
def ell(m, c, rad, mat, k=0.02, R=None):
    m.ellipsoid(V(*c), rad, mat, k=k, R=R)


def cap(m, a, b, r1, r2, mat, k=0.02):
    m.capsule(V(*a), V(*b), r1, r2, mat, k=k)


def sph(m, c, r, mat, k=0.0):
    m.sphere(V(*c), r, mat, k=k)


def ring(m, center, radius, mat, n=14, bead=0.032, normal=(0.5, 0.1, 0.86), tilt=0.0):
    """A floating ring, seen face-on like a halo behind the head."""
    F = frame_from(V(*normal))
    c = V(*center)
    for i in range(n):
        a = 2 * math.pi * i / n
        p = c + F[:, 1] * (math.cos(a) * radius * (1 + tilt)) + F[:, 2] * (math.sin(a) * radius)
        sph(m, tuple(p), bead, mat)


def halo(m, center, radius, mat="gold_g", n=16, bead=0.032, normal=(0.5, 0.1, 0.86)):
    ring(m, center, radius, mat, n=n, bead=bead, normal=normal)


def wing(m, side, scale, mats, glow=None, base=(-0.13, 1.36, 0.14), dirs=None):
    if dirs is None:
        dirs = [(-0.08, 0.96, side * 0.42), (-0.28, 0.82, side * 0.78),
                (-0.45, 0.52, side * 0.98), (-0.55, 0.2, side * 0.92)]
    b = V(base[0], base[1], base[2] * side)
    for i, dv in enumerate(dirs):
        d = nrm(V(*dv))
        ln = (0.46 - 0.055 * i) * scale
        p = b + d * ((0.24 + 0.11 * i) * scale)
        ell(m, tuple(p), (ln, (0.05 - 0.005 * i) * scale, 0.085 * scale),
            mats[min(i, len(mats) - 1)], 0.02, R=frame_from(d))
        if glow:
            tip = b + d * ((0.24 + 0.11 * i + ln * 0.86) * scale)
            sph(m, tuple(tip), 0.036 * scale, glow)


def blade(m, hand, d, length, width, mat, edge=None, guard="gold", grip="leather",
          cross=0.19, core=None):
    d = nrm(V(*d))
    h = V(*hand)
    cap(m, h - d * 0.14, h + d * 0.10, 0.036, 0.036, grip, 0.0)
    sph(m, tuple(h - d * 0.17), 0.055, guard)
    n = np.cross(d, V(0, 0, 1))
    if np.linalg.norm(n) < 0.05:
        n = V(1, 0, 0)
    n = nrm(n)
    c = h + d * 0.12
    cap(m, tuple(c - n * cross), tuple(c + n * cross), 0.038, 0.038, guard, 0.0)
    tip = h + d * (0.13 + length)
    cap(m, tuple(c), tuple(tip), width, 0.016, mat, 0.0)
    if edge:
        e0 = c + d * 0.04
        e1 = c + d * (length * 0.94)
        cap(m, tuple(e0), tuple(e1), width * 0.32, 0.012, edge, 0.01)
    if core:
        c0 = c + d * 0.05
        c1 = c + d * (length * 0.8)
        cap(m, tuple(c0), tuple(c1), width * 0.16, 0.008, core, 0.01)


def staff(m, base, top, shaft="wood", shaft_r=0.04, bands=("gold",)):
    base, top = V(*base), V(*top)
    cap(m, tuple(base), tuple(top), shaft_r, shaft_r * 0.9, shaft, 0.0)
    for i, t in enumerate((0.24, 0.5, 0.76)):
        p = base + (top - base) * t
        cap(m, tuple(p - V(0, 0.02, 0)), tuple(p + V(0, 0.02, 0)), shaft_r * 1.35, shaft_r * 1.35,
            bands[i % len(bands)], 0.0)
    return base, top


# --------------------------------------------------------------- output helpers
def doc_to_rgba(doc, shadow_alpha=120):
    lut = np.array([(0, 0, 0)] + list(PAL.colors[1:]), np.uint8)
    body = doc.layers["body"]
    rgba = np.zeros(body.shape + (4,), np.uint8)
    st = getattr(doc, "shadow_strength", None)
    if st is not None and shadow_alpha > 0:
        a = np.clip((st - 0.2) / 0.45, 0, 1) * 255
        a = Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.9))
        a = np.asarray(a, np.float32) / 255
        rgba[..., :3] = (9, 11, 24)
        rgba[..., 3] = (a * shadow_alpha).astype(np.uint8)
    rgba[body > 0, :3] = lut[body[body > 0]]
    rgba[body > 0, 3] = 255
    return rgba


def render_rgba(model, cam, size, ss=2, shadow_alpha=120, dither=0.08):
    res = render(model, MATS, size, ss, cam)
    doc = to_doc(res, MATS, PAL, size, ss, dither=dither, edge_dark=0)
    return doc_to_rgba(doc, shadow_alpha=shadow_alpha)


def save_preview(sheet, name, bg=(14, 16, 34, 255), cols=1, zoom=2):
    w, h = sheet.size
    canvas = Image.new("RGBA", (w, h), bg)
    canvas.alpha_composite(sheet)
    canvas = canvas.resize((w * zoom, h * zoom), Image.NEAREST)
    canvas.convert("RGB").save(PREVIEW / name)
