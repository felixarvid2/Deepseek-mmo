"""Forge the isometric ground atlas with pixelforge's palette + indexed Doc.

Output: public/assets/tiles.png - 4 variants per row, 22 tile kinds, 64x32 cells.
Row order matches TILE_ORDER in shared/game-data.js.
"""
from __future__ import annotations

import numpy as np
from PIL import Image
from scipy import ndimage
from pixelforge.canvas import Doc
from art_common import ASSETS, PAL, PREVIEW, RAMPS, save_preview

TW, TH, TEX = 64, 32, 32
TILE_ORDER = ["grass", "moss", "flower", "path", "plaza", "deck", "water", "ash", "lava", "void", "rune", "stone",
              "snow", "ice", "glacier", "sand", "sandstone", "obsidian",
              "mycelium", "spore", "shore", "reef"]
LUT = {name: np.array([PAL.c(f"{name}:{i}") for i in range(len(ramp))], np.uint8) for name, ramp in RAMPS.items()}
STEP_UP = np.array([PAL.step(i, 1) for i in range(len(PAL.colors))], np.uint8)
STEP_DN = np.array([PAL.step(i, -1) for i in range(len(PAL.colors))], np.uint8)

YY, XX = np.mgrid[0:TH, 0:TW]
DX = (XX + 0.5 - TW / 2) / (TW / 2)
DY = (YY + 0.5 - TH / 2) / (TH / 2)
INSIDE = (np.abs(DX) + np.abs(DY)) <= 0.985
U = (XX - TW / 2) / TW + YY / TH
V = YY / TH - (XX - TW / 2) / TW
IU0 = np.clip((U * TEX).astype(int), 0, TEX - 1)
IV0 = np.clip((V * TEX).astype(int), 0, TEX - 1)


def col(ramp, level):
    return LUT[ramp][int(np.clip(level, 0, len(RAMPS[ramp]) - 1))]


def noise(seed, sigma):
    rng = np.random.default_rng(seed)
    a = rng.random((TEX, TEX))
    b = ndimage.gaussian_filter(a, sigma=sigma, mode="wrap")
    return (b - b.min()) / (b.max() - b.min() + 1e-9)


def fill(ramp, levels, ramp2=None, cond=None):
    """Build a 32x32 texture from integer levels; optional second ramp where cond."""
    lv = np.clip(levels, 0, len(RAMPS[ramp]) - 1).astype(int)
    ti = LUT[ramp][lv]
    if ramp2 is not None and cond is not None:
        lv2 = np.clip(levels, 0, len(RAMPS[ramp2]) - 1).astype(int)
        ti = np.where(cond, LUT[ramp2][lv2], ti)
    return ti


def dots(ti, rng, n, ramp, lv, size=1, avoid=None):
    for _ in range(n):
        x, y = int(rng.integers(1, TEX - 1)), int(rng.integers(1, TEX - 1))
        if avoid is not None and avoid[y, x]:
            continue
        ti[y:y + size, x:x + size] = col(ramp, lv)


def crack(ti, rng, n, steps, ramp, lv):
    for _ in range(n):
        x, y = int(rng.integers(2, TEX - 2)), int(rng.integers(2, TEX - 2))
        for _ in range(steps):
            ti[y, x] = col(ramp, lv)
            if rng.random() < 0.55:
                x = int(np.clip(x + rng.choice([-1, 1]), 0, TEX - 1))
            else:
                y = int(np.clip(y + rng.choice([-1, 1]), 0, TEX - 1))


def make_tile(kind, variant):
    rng = np.random.default_rng(hash((kind, variant)) & 0xFFFFFFFF)
    seed = 100 + TILE_ORDER.index(kind) * 17 + variant * 7
    blob = noise(seed, 2.2)
    mid = noise(seed + 1, 1.0)
    fine = rng.random((TEX, TEX))
    iu = np.arange(TEX)[None, :] * np.ones((TEX, 1), int)
    iv = np.arange(TEX)[:, None] * np.ones((1, TEX), int)

    if kind in ("grass", "flower", "moss"):
        lv = np.floor(1.35 + (blob - 0.5) * 2.7 + (mid - 0.5) * 1.3 + (fine - 0.5) * 0.6)
        if kind == "moss":
            ti = fill("moss", lv + 0.2, "emerald", blob > 0.66)
            lv2 = np.floor(1.2 + (mid - 0.5) * 2.0)
            ti = np.where((blob > 0.7) & (mid > 0.55), LUT["emerald"][np.clip(lv2, 0, 3).astype(int)], ti)
            dots(ti, rng, 5, "teal", 2)
        else:
            ti = fill("emerald", lv, "moss", blob < 0.32)
            # little grass blade strokes
            for _ in range(13):
                x, y = int(rng.integers(1, TEX - 2)), int(rng.integers(2, TEX - 1))
                ti[y, x] = col("emerald", 3)
                ti[y - 1, x + 1] = col("emerald", 4)
                ti[y, x + 1] = col("moss", 2)
        nfl = 10 if kind == "flower" else (4 if kind == "grass" else 2)
        for k in range(nfl):
            x, y = int(rng.integers(2, TEX - 3)), int(rng.integers(2, TEX - 3))
            ramp = ("cyan", "magenta", "gold", "ice", "teal")[(k + variant) % 5]
            ti[y + 1, x] = col("emerald", 1)
            ti[y, x:x + 2] = col(ramp, 4 if ramp != "gold" else 3)
            ti[y - 1, x] = col("ice", 3) if ramp in ("cyan", "magenta") else col(ramp, 4)
        if kind == "grass":
            dots(ti, rng, 3, "gold", 3)
        if kind == "moss":
            dots(ti, rng, 3, "cyan", 3)

    elif kind == "path":
        lv = np.floor(1.15 + (blob - 0.5) * 2.2 + (mid - 0.5) * 1.1 + (fine - 0.5) * 0.5)
        ti = fill("brass", lv, "leather", blob < 0.34)
        hi = (mid > 0.68) & (fine > 0.55)
        ti[hi] = LUT["gold"][2]
        for _ in range(6):
            x, y = int(rng.integers(2, TEX - 4)), int(rng.integers(2, TEX - 4))
            ti[y:y + 2, x:x + 3] = col("leather", 2)
            ti[y, x:x + 2] = col("gold", 3)
            ti[y + 2, x:x + 3] = col("leather", 0)
        crack(ti, rng, 2, 8, "leather", 0)

    elif kind == "plaza":
        lv = np.floor(1.2 + (blob - 0.5) * 1.4 + (mid - 0.5) * 0.9 + (fine - 0.5) * 0.5)
        ti = fill("steel_dark", lv)
        seam = (iu % 16 < 1) | (iv % 16 < 1)
        ti[seam] = col("steel_dark", 0)
        hl = (iu % 16 == 1) | (iv % 16 == 1)
        ti[hl] = col("steel_dark", 3)
        ti[(iu % 16 == 2) | (iv % 16 == 2)] = col("steel_dark", 2)
        # glowing inlay along some seams
        if variant in (1, 3):
            ti[(iv % 16 == 0) & (iu < 15)] = col("cyan", 2)
            ti[(iv % 16 == 1) & (iu < 15) & (iu % 3 == 0)] = col("cyan", 3)
        if variant in (0, 2):
            ti[(iu % 16 == 0) & (iv < 15)] = col("cyan", 2)
            ti[(iu % 16 == 1) & (iv < 15) & (iv % 3 == 0)] = col("cyan", 3)
        # gold inlay diamond at each panel centre
        d = np.abs(iu - 23.5) + np.abs(iv - 7.5)
        ti[(d > 2.2) & (d < 3.6)] = col("gold", 2)
        ti[(d > 2.8) & (d < 3.2)] = col("gold", 4)
        ti[(np.abs(iu - 7) <= 2) & (np.abs(iv - 7) <= 1)] = col("gold", 3)
        # fine mortar noise
        dots(ti, rng, 12, "steel", 2, avoid=seam)

    elif kind == "deck":
        lv = np.floor(1.8 + (blob - 0.5) * 1.2 + (mid - 0.5) * 0.7 + (fine - 0.5) * 0.5)
        ti = fill("steel_dark", lv)
        seam = (iu % 16 < 1) | (iv % 16 < 1)
        ti[seam] = col("ink", 1)
        ti[(iv % 16 == 1)] = col("steel_dark", 3)
        ti[(iu % 16 == 1)] = col("steel_dark", 3)
        # rivets
        for cy in (3, 11, 19, 27):
            for cx in (3, 11, 19, 27):
                ti[cy:cy + 2, cx:cx + 1] = col("gold" if (cx + cy) % 3 == 0 else "steel", 3)
                ti[cy + 2, cx:cx + 2] = col("ink", 0)
        # subtle brushed strips
        ti[(iv % 8 == 5) & (mid > 0.55)] = col("steel_dark", 3)
        if variant in (0, 1):
            strip = (iv % 16 == 8) & ((iu + variant * 5) % 11 < 8)
            ti[strip] = col("cyan", 2)
            ti[strip & (iu % 4 == 0)] = col("cyan", 3)
            ti[(iv % 16 == 9) & strip] = col("cyan", 1)
        if variant == 3:
            # hazard chevrons in the corner
            chev = (np.abs(iu - 6) + np.abs(iv - 6) < 5) & ((iu + iv) % 4 < 2) & (iu < 13) & (iv < 13)
            ti[chev] = col("orange", 3)

    elif kind == "water":
        phase = variant * 1.3
        lv = np.floor(0.9 + (blob - 0.5) * 1.5 + (mid - 0.5) * 0.8)
        ti = fill("cyan", lv + 0.2)
        wave = np.sin(iu * 0.42 + iv * 0.66 + phase) + 0.55 * np.sin(iu * 0.8 - iv * 0.3 + phase * 1.7)
        deep = blob < 0.33
        ti[deep] = col("cyan", 0)
        ti[wave > 0.95] = col("cyan", 3)
        ti[wave > 1.32] = col("ice", 2)
        crest = (wave > 1.47) & (fine > 0.45)
        ti[crest] = col("ice", 3)
        dots(ti, rng, 8, "ice", 3)
        dots(ti, rng, 4, "white", 2)

    elif kind == "ash":
        lv = np.floor(0.9 + (blob - 0.5) * 2.0 + (mid - 0.5) * 1.2 + (fine - 0.5) * 0.6)
        ti = fill("steel_dark", lv, "void", blob < 0.32)
        ti[(blob > 0.72) & (mid > 0.6)] = col("ink", 1)
        crack(ti, rng, 3, 9, "ink", 0)
        for _ in range(6):
            x, y = int(rng.integers(1, TEX - 1)), int(rng.integers(1, TEX - 1))
            ti[y, x] = col("lava", 2)
            if rng.random() < 0.45:
                ti[y, (x + 1) % TEX] = col("orange", 3)
        dots(ti, rng, 6, "steel", 2)

    elif kind == "lava":
        lv = np.floor(1.3 + (blob - 0.5) * 2.8 + (mid - 0.5) * 1.6 + (fine - 0.5) * 0.6)
        ti = fill("lava", np.clip(lv, 0, 3))
        crust = (blob > 0.6 + 0.04 * variant) & (mid > 0.36 + 0.05 * variant)
        ti[crust] = col("ink", 1)
        ti[crust & (mid > 0.64)] = col("void", 1)
        ti[crust & (mid > 0.8)] = col("steel_dark", 1)
        veins = (mid > 0.82) & (blob > 0.35)
        ti[veins] = col("gold", 3)
        dots(ti, rng, 7, "orange", 3)
        dots(ti, rng, 4, "gold", 3)

    elif kind == "void":
        lv = np.floor(0.95 + (blob - 0.5) * 2.2 + (mid - 0.5) * 1.2 + (fine - 0.5) * 0.5)
        ti = fill("void", lv, "ink", blob < 0.3)
        ti[(blob > 0.72) & (fine > 0.5)] = col("steel_dark", 1)
        crack(ti, rng, 3, 8, "magenta", 2)
        for _ in range(3):
            x, y = int(rng.integers(0, TEX)), int(rng.integers(0, TEX))
            if rng.random() < 0.55:
                ti[y, x] = col("magenta", 3)
                ti[(y + 1) % TEX, x] = col("violet", 2)
        dots(ti, rng, 10, "ice", 3)
        dots(ti, rng, 5, "violet", 2)
        dots(ti, rng, 3, "white", 2)

    elif kind == "rune":
        lv = np.floor(1.1 + (mid - 0.5) * 1.1 + (fine - 0.5) * 0.4)
        ti = fill("steel_dark", lv)
        border = (iu < 2) | (iu > 29) | (iv < 2) | (iv > 29)
        ti[border] = col("gold", 2)
        ti[(iu < 1) | (iv < 1)] = col("gold", 3)
        giu = (iu > 1) & (iu < 30) & (iv > 1) & (iv < 30)
        d = np.abs(iu - 15.5) + np.abs(iv - 15.5)
        ring = (d > 10.5) & (d < 12.3)
        ti[giu & ring] = col("cyan", 2)
        ti[giu & ring & ((iu + iv) % 3 == 0)] = col("cyan", 3)
        star = (giu & (((np.abs(iu - 15.5) < 1) & (d < 11)) | ((np.abs(iv - 15.5) < 1) & (d < 11))))
        ti[star] = col("gold", 3)
        diag = giu & ((np.abs((iu - 15.5) - (iv - 15.5)) < 1) | (np.abs((iu - 15.5) + (iv - 15.5)) < 1)) & (d < 8)
        ti[diag] = col("gold", 2)
        ti[giu & (np.abs(iu - 15.5) < 2) & (np.abs(iv - 15.5) < 2)] = col("gold", 4)
        ti[giu & (np.abs(iu - 15.5) < 1) & (np.abs(iv - 15.5) < 1)] = col("ice", 3)
        dots(ti, rng, 8, "cyan", 3)

    elif kind == "stone":
        lv = np.floor(1.25 + (blob - 0.5) * 1.5 + (mid - 0.5) * 0.9 + (fine - 0.5) * 0.6)
        ti = fill("steel", lv)
        row = iv // 8
        off = (row % 2) * 8
        seam_v = ((iu + off) % 16 < 1)
        seam_h = (iv % 8 < 1)
        ti[seam_v | seam_h] = col("steel_dark", 0)
        ti[((iu + off) % 16 == 1) & ~seam_h] = col("steel", 4)
        ti[(iv % 8 == 1) & ~seam_v] = col("steel", 4)
        ti[((iu + off) % 16 == 15) & ~seam_h] = col("steel_dark", 1)
        ti[(iv % 8 == 7) & ~seam_v] = col("steel_dark", 1)
        # per-brick tint
        brick_id = (row * 7 + ((iu + off) // 16) * 3 + variant) % 3
        ti[(brick_id == 0) & ~(seam_v | seam_h) & (mid > 0.58)] = col("steel", 3)
        dots(ti, rng, 5, "steel_dark", 1)
        if variant == 2:
            crack(ti, rng, 2, 7, "steel_dark", 0)
        if variant == 3:
            for _ in range(4):
                x, y = int(rng.integers(1, TEX - 2)), int(rng.integers(1, TEX - 2))
                ti[y:y + 2, x:x + 2] = col("moss", 2)
                ti[y, x] = col("emerald", 3)

    elif kind == "snow":
        lv = np.floor(1.3 + (blob - 0.5) * 1.6 + (mid - 0.5) * 0.9 + (fine - 0.5) * 0.4)
        ti = fill("ice", lv)
        ripple = np.sin(iv * 0.5 + blob * 5 + variant)
        ti[ripple > 0.72] = col("white", 2)
        ti[(blob < 0.3) & (mid < 0.5)] = col("ice", 0)
        dots(ti, rng, 5, "white", 2)
        dots(ti, rng, 4, "cyan", 2)

    elif kind == "ice":
        lv = np.floor(1.2 + (blob - 0.5) * 2.2 + (mid - 0.5) * 1.2 + (fine - 0.5) * 0.5)
        ti = fill("cyan", lv, "ice", blob > 0.6)
        crack(ti, rng, 2, 9, "ice", 3)
        sheen = (np.abs(np.sin((iu + iv) * 0.2 + variant)) > 0.96) & (blob > 0.35)
        ti[sheen] = col("white", 2)
        dots(ti, rng, 6, "white", 2)
        dots(ti, rng, 5, "cyan", 3)

    elif kind == "glacier":
        lv = np.floor(1.0 + (blob - 0.5) * 2.4 + (mid - 0.5) * 1.2 + (fine - 0.5) * 0.5)
        ti = fill("cyan", lv, "steel", blob < 0.35)
        block = ((iu // 8 + iv // 6 + variant) % 2 == 0)
        ti[block & (blob > 0.45)] = col("ice", 2)
        ti[(iu % 8 == 0) | (iv % 6 == 0)] = col("steel_dark", 2)
        ti[((iu % 8 == 1) | (iv % 6 == 1)) & (mid > 0.4)] = col("ice", 3)
        ti[(blob > 0.72) & (mid > 0.55)] = col("white", 2)
        crack(ti, rng, 3, 8, "ice", 3)
        dots(ti, rng, 5, "white", 2)

    elif kind == "sand":
        lv = np.floor(1.3 + (blob - 0.5) * 1.8 + (mid - 0.5) * 1.0 + (fine - 0.5) * 0.4)
        ti = fill("gold", lv, "brass", blob < 0.32)
        ripple = np.sin(iv * 0.8 + np.sin(iu * 0.25 + variant) * 1.6 + blob * 4)
        ti[ripple > 0.78] = col("gold", 4)
        ti[ripple < -0.82] = col("leather", 2)
        dots(ti, rng, 6, "brass", 3)
        dots(ti, rng, 4, "orange", 2)

    elif kind == "sandstone":
        lv = np.floor(1.2 + (blob - 0.5) * 1.5 + (mid - 0.5) * 0.9 + (fine - 0.5) * 0.5)
        ti = fill("brass", lv)
        row = iv // 8
        off = (row % 2) * 8
        seam_v = ((iu + off) % 16 < 1)
        seam_h = (iv % 8 < 1)
        ti[seam_v | seam_h] = col("leather", 1)
        ti[((iu + off) % 16 == 1) & ~seam_h] = col("gold", 3)
        ti[(iv % 8 == 1) & ~seam_v] = col("gold", 3)
        ti[((iu + off) % 16 == 15) & ~seam_h] = col("leather", 1)
        ti[(row % 2 == variant % 2) & ~(seam_v | seam_h) & (mid > 0.55)] = col("brass", 1)
        strata = (iv % 8 == 4) & (blob > 0.55)
        ti[strata] = col("gold", 2)
        crack(ti, rng, 2, 6, "leather", 0)
        dots(ti, rng, 5, "gold", 3)

    elif kind == "obsidian":
        lv = np.floor(0.9 + (blob - 0.5) * 2.2 + (mid - 0.5) * 1.2 + (fine - 0.5) * 0.5)
        ti = fill("void", lv, "shadow", blob < 0.38)
        facet = ((iu // 4 + iv // 4 + variant) % 2 == 0) & (mid > 0.5)
        ti[facet] = col("ink", 2)
        ti[(np.abs((iu - 15.5) - (iv - 15.5)) < 1) & (blob > 0.55)] = col("steel_dark", 2)
        crack(ti, rng, 3, 7, "magenta", 2)
        for _ in range(4):
            x, y = int(rng.integers(1, TEX - 2)), int(rng.integers(1, TEX - 2))
            ti[y:y + 2, x:x + 2] = col("violet", 2)
            ti[y, x] = col("gold", 3) if rng.random() < 0.5 else col("magenta", 3)
        dots(ti, rng, 5, "violet", 2)
        dots(ti, rng, 4, "ice", 2)

    elif kind == "mycelium":
        lv = np.floor(1.0 + (blob - 0.5) * 2.0 + (mid - 0.5) * 1.1 + (fine - 0.5) * 0.5)
        ti = fill("violet", lv, "ink", blob < 0.3)
        ti[(blob > 0.7) & (mid > 0.58)] = col("steel_dark", 2)
        crack(ti, rng, 3, 8, "teal", 2)
        for _ in range(7):
            x, y = int(rng.integers(1, TEX - 2)), int(rng.integers(1, TEX - 2))
            ti[y, x] = col("cyan", 3) if rng.random() < 0.6 else col("magenta", 3)
            ti[(y + 1) % TEX, x] = col("violet", 1)
        dots(ti, rng, 6, "cyan", 3)
        dots(ti, rng, 5, "violet", 3)
        dots(ti, rng, 3, "teal", 2)

    elif kind == "spore":
        lv = np.floor(1.15 + (blob - 0.5) * 1.8 + (mid - 0.5) * 1.0 + (fine - 0.5) * 0.5)
        ti = fill("teal", lv, "violet", blob < 0.36)
        ti[(blob > 0.66) & (mid > 0.56)] = col("cyan", 2)
        for _ in range(8):
            x, y = int(rng.integers(2, TEX - 3)), int(rng.integers(2, TEX - 3))
            ti[y, x:x + 2] = col("cyan", 0)
            ti[y - 1, x:x + 2] = col("white", 2)
            ti[y - 2, x + 1] = col("cyan", 3)
            ti[y - 1, x + 1] = col("magenta", 3) if rng.random() < 0.3 else col("white", 1)
        dots(ti, rng, 7, "white", 2)
        dots(ti, rng, 5, "cyan", 3)

    elif kind == "shore":
        lv = np.floor(1.2 + (blob - 0.5) * 1.5 + (mid - 0.5) * 0.9 + (fine - 0.5) * 0.4)
        ti = fill("ice", lv, "gold", blob < 0.32)
        ripple = np.sin(iv * 0.7 + np.sin(iu * 0.22 + variant) * 1.5 + blob * 4)
        ti[ripple > 0.82] = col("white", 2)
        ti[ripple < -0.86] = col("cyan", 1)
        for _ in range(5):
            x, y = int(rng.integers(1, TEX - 2)), int(rng.integers(1, TEX - 2))
            ti[y, x] = col("gold", 3) if rng.random() < 0.5 else col("white", 2)
        dots(ti, rng, 5, "gold", 2)
        dots(ti, rng, 4, "cyan", 2)

    elif kind == "reef":
        phase = variant * 1.1
        lv = np.floor(1.3 + (blob - 0.5) * 1.7 + (mid - 0.5) * 0.9)
        ti = fill("teal", np.clip(lv + 0.2, 0, 3), "cyan", blob > 0.58)
        caustic = np.sin(iu * 0.5 + iv * 0.7 + phase) + 0.6 * np.sin(iu * 0.85 - iv * 0.32 + phase * 1.6)
        ti[caustic > 1.02] = col("cyan", 3)
        ti[caustic > 1.38] = col("white", 1)
        seabed = (blob < 0.26) & (mid > 0.45)
        ti[seabed] = col("gold", 1)
        shell = (fine > 0.955)
        ti[shell] = col("magenta", 3)
        dots(ti, rng, 6, "white", 1)
        dots(ti, rng, 5, "cyan", 4)

    # map texture to the isometric diamond
    idx = np.zeros((TH, TW), np.uint8)
    idx[INSIDE] = ti[IV0[INSIDE], IU0[INSIDE]]
    # light from the upper left: top facets brighten, lower facets darken
    edge_top = INSIDE & (np.abs(DX) + np.abs(DY) > 0.86) & (DY < 0)
    edge_bot = INSIDE & (np.abs(DX) + np.abs(DY) > 0.86) & (DY > 0)
    if kind not in ("lava", "rune", "reef"):
        idx[edge_top] = STEP_UP[idx[edge_top]]
        idx[edge_bot] = STEP_DN[idx[edge_bot]]
    return idx


def main():
    sheet = Image.new("RGBA", (TW * 4, TH * len(TILE_ORDER)), (0, 0, 0, 0))
    lut = np.array([(0, 0, 0, 0)] + [tuple(c) + (255,) for c in PAL.colors[1:]], np.uint8)
    for r, kind in enumerate(TILE_ORDER):
        for v in range(4):
            idx = make_tile(kind, v)
            rgba = lut[idx]
            doc = Doc(TW, TH, PAL)
            doc.L[:] = idx
            sheet.alpha_composite(Image.fromarray(rgba), (v * TW, r * TH))
        print("tiles", kind, flush=True)
    sheet.save(ASSETS / "tiles.png")
    bg = Image.new("RGBA", sheet.size, (18, 20, 38, 255))
    bg.alpha_composite(sheet)
    bg.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).convert("RGB").save(PREVIEW / "tiles_preview.png")
    print("saved", ASSETS / "tiles.png", sheet.size)


if __name__ == "__main__":
    main()
