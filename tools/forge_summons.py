"""Forge the raised skeleton sprite for the Necromancer with pixelforge.sculpt.

Output: public/assets/summons.png - 3 columns (idle, walk A, walk B) x 1 row,
        100x100 px cells, bottom centred, same camera and anchor as the heroes.
"""
from __future__ import annotations

import sys

import numpy as np
from PIL import Image
from pixelforge.sculpt import Camera, Model
from art_common import PREVIEW, V, blade, cap, ell, render_rgba, save_preview, sph

SIZE = 100
SS = 2
CAM = Camera(yaw=32, pitch=28, target=(0.0, 1.12, 0.0), ext=1.36, fill_strength=0.34,
             contrast=1.14, shadow_center=(0.0, 0.0), shadow_radius=0.85)


def pose(fr):
    if fr == 0:
        return 0.0, 0.0
    if fr == 1:
        return 0.035, 0.155
    return 0.03, -0.155


def build_skeleton(fr):
    bob, stride = pose(fr)
    m = Model()
    bone = "white"
    # pelvis and legs
    ell(m, (0.0, 0.93 + bob * 0.6, 0.0), (0.10, 0.06, 0.16), bone, 0.02)
    for s in (-1, 1):
        sx = stride * s
        hip = (0.0, 0.9 + bob * 0.5, 0.1 * s)
        knee = (0.03 + sx * 0.6, 0.48 + bob * 0.4, 0.11 * s)
        ankle = (sx * 1.0, 0.1, 0.11 * s)
        cap(m, hip, knee, 0.048, 0.04, bone, 0.02)
        sph(m, knee, 0.052, bone)
        cap(m, knee, ankle, 0.04, 0.034, bone, 0.02)
        ell(m, (ankle[0] + 0.07, 0.055, 0.11 * s), (0.13, 0.05, 0.065), bone, 0.02)
    # spine and ribs
    cap(m, (0.0, 0.94 + bob, 0.0), (0.0, 1.38 + bob, 0.0), 0.05, 0.045, bone, 0.02)
    for i in range(4):
        y = 1.32 + bob - i * 0.085
        w = 0.17 - i * 0.02
        ell(m, (0.02, y, 0.0), (0.10, 0.028, w), bone, 0.01)
    # collar bones and shoulders
    cap(m, (-0.01, 1.4 + bob, -0.2), (-0.01, 1.4 + bob, 0.2), 0.045, 0.045, bone, 0.02)
    S_l, S_r = (0.0, 1.38 + bob, 0.23), (0.0, 1.38 + bob, -0.23)
    sph(m, S_l, 0.062, bone)
    sph(m, S_r, 0.062, bone)
    # off hand reaches forward
    E_l = (0.12, 1.1 + bob, 0.33)
    H_l = (0.32, 0.96 + bob, 0.37)
    cap(m, S_l, E_l, 0.04, 0.034, bone, 0.02)
    sph(m, E_l, 0.045, bone)
    cap(m, E_l, H_l, 0.034, 0.03, bone, 0.02)
    sph(m, H_l, 0.05, bone)
    # sword arm raised
    E_r = (0.14, 1.22 + bob, -0.35)
    H_r = (0.34, 1.3 + bob, -0.38)
    cap(m, S_r, E_r, 0.04, 0.034, bone, 0.02)
    sph(m, E_r, 0.045, bone)
    cap(m, E_r, H_r, 0.034, 0.03, bone, 0.02)
    sph(m, H_r, 0.05, bone)
    blade(m, H_r, (0.24, 0.92, -0.22), 0.6, 0.06, "steel", "cyan_g", "steel_dark", "leather", cross=0.13, core="violet_g")
    # skull
    hx, hy = 0.04, 1.62 + bob
    ell(m, (hx, hy, 0.0), (0.155, 0.17, 0.15), bone, 0.025)
    ell(m, (hx + 0.06, hy - 0.115, 0.0), (0.095, 0.05, 0.095), bone, 0.02)
    for z in (-0.062, 0.062):
        ell(m, (hx + 0.135, hy, z), (0.035, 0.042, 0.042), "ink", 0.0)
        sph(m, (hx + 0.168, hy, z), 0.022, "violet_g")
    ell(m, (hx + 0.155, hy - 0.06, 0.0), (0.02, 0.028, 0.02), "ink", 0.0)
    # ragged burial shroud
    ell(m, (-0.17, 0.84 + bob * 0.8, 0.0), (0.085, 0.36, 0.25), "ink", 0.03)
    ell(m, (-0.02, 1.42 + bob, 0.0), (0.16, 0.045, 0.29), "ink", 0.02)
    cap(m, (-0.02, 1.42 + bob, 0.26), (0.02, 1.2 + bob, 0.34), 0.055, 0.02, "violet", 0.02)
    return m


def main():
    sheet = Image.new("RGBA", (SIZE * 3, SIZE), (0, 0, 0, 0))
    edge_hits = []
    for fr in range(3):
        cache = PREVIEW / "cache_summons" / f"skeleton_{fr}.png"
        cache.parent.mkdir(parents=True, exist_ok=True)
        if cache.exists():
            rgba = np.asarray(Image.open(cache).convert("RGBA"))
        else:
            rgba = render_rgba(build_skeleton(fr), CAM, SIZE, SS, shadow_alpha=120)
            Image.fromarray(rgba).save(cache)
        a = rgba[..., 3]
        if a[0, :].any() or a[-1, :].any() or a[:, 0].any() or a[:, -1].any():
            edge_hits.append(fr)
        sheet.alpha_composite(Image.fromarray(rgba), (fr * SIZE, 0))
    sheet.save(PREVIEW.parent.parent / "public" / "assets" / "summons.png")
    save_preview(sheet, "summons_frames.png", zoom=3, cols=3)
    print("edge clipping:", edge_hits)
    print("saved", PREVIEW.parent.parent / "public" / "assets" / "summons.png", sheet.size)


if __name__ == "__main__":
    sys.exit(main())
