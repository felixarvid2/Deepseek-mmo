"""Forge the 34 hero forms with pixelforge.sculpt.

Eleven classes: ten have 3 evolution tiers, the Novice has 4 (three more evolutions).
Output: public/assets/heroes.png - 34 columns (one per form, in class order) x 3 rows
        (0 = idle, 1/2 = walk cycle frames), 100x100 px cells, bottom centred.
The client maps a class and tier to its column with G.heroForm(clsId, tier).
"""
from __future__ import annotations

import math
import sys

import numpy as np
from PIL import Image
from pixelforge.rig import ik
from pixelforge.sculpt import Camera, Model, frame_from, rot
from art_common import (ASSETS, PREVIEW, V, blade, cap, ell, halo, nrm, render_rgba, ring,
                        save_preview, sph, staff, wing)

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


# ------------------------------------------------------------------ shared pieces
def body(m, c, bob, stride):
    if c.get("robe"):
        xoff = stride * 0.12
        for s in (-1, 1):
            x = stride * s * 0.8
            ell(m, (x, 0.075, 0.13 * s), (0.145, 0.07, 0.078), c["boot"], 0.02)
            cap(m, (x, 0.1, 0.13 * s), (0.02, 0.34, 0.13 * s), 0.062, 0.055, c["leg"], 0.02)
        ell(m, (xoff, 0.64 + bob * 0.4, 0), (0.29, 0.48, 0.31), c["skirt"], 0.03)
        ell(m, (xoff, 0.85 + bob * 0.5, 0), (0.25, 0.28, 0.27), c["skirt"], 0.03)
        ell(m, (xoff, 0.215 + bob * 0.3, 0), (0.325, 0.058, 0.345), c["hem"], 0.0)
        ell(m, (0.205 + xoff, 0.6 + bob * 0.3, 0), (0.055, 0.36, 0.125), c.get("tabard", c["accent"]), 0.02)
        ell(m, (0.24 + xoff, 0.3 + bob * 0.3, 0), (0.035, 0.055, 0.10), c.get("hem", c["accent"]), 0.0)
    else:
        for s in (-1, 1):
            sx = stride * s
            lift = 0.04 if sx > 0 else 0.0
            hip = (0.0, 0.88 + bob * 0.5, 0.12 * s)
            knee = (0.02 + sx * 0.55, 0.47 + bob * 0.5, 0.15 * s)
            ankle = (sx * 0.95, 0.11 + lift, 0.14 * s)
            cap(m, hip, knee, 0.105, 0.085, c["leg"], 0.03)
            cap(m, knee, ankle, 0.085, 0.062, c["leg"], 0.03)
            ell(m, (ankle[0] + 0.07, 0.065 + lift, 0.14 * s), (0.15, 0.075, 0.085), c["boot"], 0.02)
            if c.get("greave"):
                ell(m, (knee[0] + 0.03, knee[1] + 0.01, 0.15 * s), (0.07, 0.085, 0.075), c["greave"], 0.0)
                cap(m, (knee[0] + 0.02, knee[1] - 0.03, 0.15 * s), (ankle[0] + 0.02, 0.22 + lift, 0.14 * s),
                    0.072, 0.064, c["greave"], 0.0)
    ell(m, (0.0, 1.16 + bob, 0.0), (0.20, 0.30, 0.255), c["torso"], 0.03)
    if c.get("chest"):
        ell(m, (0.055, 1.23 + bob, 0.0), (0.165, 0.19, 0.20), c["chest"], 0.025)
    ell(m, (0.0, 0.93 + bob, 0.0), (0.21, 0.05, 0.265), c.get("belt", "leather"), 0.01)
    if c.get("buckle"):
        ell(m, (0.20, 0.93 + bob, 0.05), (0.035, 0.05, 0.055), c["buckle"], 0.0)
    if c.get("emblem"):
        sph(m, (0.215, 1.29 + bob, 0.02), 0.046, c["emblem"])


def pauldron(m, z, mat, trim, size, bob, spikes=False, y=1.39):
    c = (0.0, y + bob, z * 0.29)
    ell(m, c, (0.14 * size, 0.095 * size, 0.125 * size), mat, 0.03)
    ell(m, (0.03, y + bob + 0.055 * size, z * 0.29), (0.095 * size, 0.035, 0.09 * size), trim, 0.0)
    if spikes:
        cap(m, (0.02, y + bob + 0.07 * size, z * 0.3), (0.06, y + bob + 0.24 * size, z * 0.38),
            0.045, 0.012, trim, 0.0)


def arm(m, S, T, upper, fore, glove, pole, bracelet=None, scale=1.0):
    E, H = ik(V(*S), V(*T), 0.27, 0.27, pole=V(*pole))
    cap(m, S, tuple(E), 0.075 * scale, 0.06 * scale, upper, 0.025)
    cap(m, tuple(E), tuple(H), 0.062 * scale, 0.052 * scale, fore, 0.02)
    if bracelet:
        p = E + (H - E) * 0.76
        ell(m, tuple(p), (0.066 * scale, 0.062 * scale, 0.066 * scale), bracelet, 0.0)
    sph(m, tuple(H), 0.073 * scale, glove, 0.012)
    return H


def cape(m, mat, trim=None, width=0.3, sway=0.0, pitch=0.18):
    R = rot(pitch=pitch)
    ell(m, (-0.21, 1.04, sway), (0.10, 0.43, width), mat, 0.03, R=R)
    if trim:
        ell(m, (-0.035, 1.38, sway), (0.16, 0.055, width * 0.95), trim, 0.03)
        ell(m, (-0.33, 0.63, sway), (0.07, 0.05, width * 0.84), trim, 0.02, R=R)


def head_base(m, bob, skin="skin", glow=False):
    hx, hy = 0.03, 1.66 + bob
    cap(m, (0.0, 1.44 + bob, 0), (0.02, 1.55 + bob, 0), 0.075, 0.07, skin, 0.03)
    ell(m, (hx, hy, 0), (0.17, 0.19, 0.165), skin, 0.025)
    ell(m, (hx + 0.16, hy - 0.02, 0), (0.04, 0.045, 0.04), skin, 0.01)
    for z in (-0.072, 0.072):
        ell(m, (hx + 0.148, hy + 0.025, z), (0.03, 0.035, 0.035), "cyan_g" if glow else "ink", 0.0)
    return hx, hy


def hair(m, bob, mat, style="short", glow_eyes=False, skin="skin"):
    hx, hy = head_base(m, bob, skin=skin, glow=glow_eyes)
    ell(m, (hx - 0.035, hy + 0.055, 0), (0.176, 0.17, 0.18), mat, 0.025)
    ell(m, (hx - 0.1, hy - 0.13, 0), (0.10, 0.16, 0.165), mat, 0.03)
    if style == "spiky":
        for z in (-0.11, 0.0, 0.11):
            cap(m, (hx - 0.02, hy + 0.13, z), (hx - 0.15, hy + 0.32, z * 1.3), 0.065, 0.014, mat, 0.02)
    elif style == "long":
        ell(m, (hx - 0.16, hy - 0.30, 0), (0.115, 0.35, 0.185), mat, 0.03)
        for z in (-0.13, 0.13):
            cap(m, (hx - 0.05, hy + 0.02, z), (hx - 0.02, hy - 0.44, z * 1.15), 0.07, 0.035, mat, 0.03)
    elif style == "tail":
        cap(m, (hx - 0.13, hy + 0.03, 0), (hx - 0.4, hy - 0.28, 0.02), 0.075, 0.035, mat, 0.03)
        sph(m, (hx - 0.44, hy - 0.34, 0.02), 0.06, mat)
    return hx, hy


def hood_head(m, bob, mat, trim=None, glow=False, peak=True, skin="skin", trim_mat="gold"):
    hx, hy = head_base(m, bob, skin=skin, glow=glow)
    ell(m, (-0.05, hy + 0.045, 0), (0.207, 0.218, 0.207), mat, 0.03)
    # face pokes out of the hood; redraw the skin plane in front so it stays readable
    ell(m, (hx + 0.02, hy - 0.01, 0), (0.155, 0.17, 0.145), skin, 0.02)
    for z in (-0.072, 0.072):
        ell(m, (hx + 0.158, hy + 0.025, z), (0.031, 0.036, 0.036), "cyan_g" if glow else "ink", 0.0)
    if peak:
        cap(m, (-0.08, hy + 0.16, 0), (-0.25, hy + 0.33, 0), 0.09, 0.024, mat, 0.03)
    if trim:
        ell(m, (0.055, hy + 0.195, 0), (0.11, 0.036, 0.15), trim if isinstance(trim, str) else trim_mat, 0.0)


def helm_head(m, bob, mat, trim, plume=None, crest=True, glow=True):
    hx, hy = 0.025, 1.66 + bob
    ell(m, (hx, hy + 0.045, 0), (0.207, 0.215, 0.196), mat, 0.03)
    ell(m, (hx + 0.14, hy - 0.005, 0), (0.075, 0.06, 0.135), "ink", 0.0)
    for z in (-0.058, 0.058):
        ell(m, (hx + 0.20, hy + 0.008, z), (0.032, 0.03, 0.033), "cyan_g" if glow else "ink", 0.0)
    for z in (-1, 1):
        ell(m, (hx + 0.02, hy - 0.085, z * 0.14), (0.14, 0.11, 0.075), mat, 0.02)
    ell(m, (hx + 0.11, hy + 0.10, 0), (0.105, 0.035, 0.175), trim, 0.0)
    if crest:
        cap(m, (hx, hy + 0.2, 0), (hx - 0.08, hy + 0.36, 0), 0.055, 0.018, trim, 0.0)
    if plume:
        cap(m, (hx, hy + 0.2, 0.02), (hx - 0.2, hy + 0.45, 0.08), 0.075, 0.022, plume, 0.02)
        cap(m, (hx - 0.2, hy + 0.45, 0.08), (hx - 0.44, hy + 0.3, 0.13), 0.045, 0.012, plume, 0.02)


def crown(m, center, mat, spikes=5, r=0.16, h=0.18):
    cx, cy, cz = center
    for i in range(spikes):
        a = 2 * math.pi * i / spikes
        x, z = cx + math.cos(a) * r * 0.55, cz + math.sin(a) * r
        hh = h * (1.0 if i % 2 == 0 else 0.72)
        tip = (x + math.cos(a) * r * 0.3, cy + hh, z + math.sin(a) * r * 0.42)
        cap(m, (x, cy, z), tip, 0.046, 0.014, mat, 0.0)
        sph(m, tip, 0.038, mat)


def goggles(m, bob, ring_mat, lens_mat, hair_mat, style="spiky"):
    hx, hy = hair(m, bob, hair_mat, style=style)
    for z in (-0.078, 0.078):
        ell(m, (hx + 0.135, hy + 0.0, z), (0.062, 0.064, 0.068), ring_mat, 0.0)
        ell(m, (hx + 0.188, hy + 0.0, z), (0.036, 0.042, 0.045), lens_mat, 0.0)
    cap(m, (hx + 0.14, hy + 0.035, -0.08), (hx + 0.14, hy + 0.035, 0.08), 0.03, 0.03, ring_mat, 0.0)
    # strap around the head
    ell(m, (hx - 0.02, hy + 0.02, 0), (0.185, 0.06, 0.195), ring_mat, 0.01)


def wizard_hat(m, bob, mat, band, tipmat, stars, tall=1.0):
    hy = 1.66 + bob
    ell(m, (0.02, hy + 0.15, 0), (0.43, 0.045, 0.43), mat, 0.0)
    ell(m, (0.02, hy + 0.2, 0), (0.25, 0.065, 0.25), band, 0.0)
    cap(m, (0.0, hy + 0.2, 0), (-0.12 * tall, hy + 0.57 * tall, 0), 0.24, 0.11, mat, 0.0)
    cap(m, (-0.12 * tall, hy + 0.57 * tall, 0), (-0.35 * tall, hy + 0.75 * tall, 0.04), 0.115, 0.028, mat, 0.0)
    for (sx, sy, sz) in stars:
        sph(m, (sx, hy + sy, sz), 0.04, tipmat)


def shield(m, center, normal, rx, ry, mat, rim, boss, accent=None):
    F = frame_from(V(*normal))
    c = V(*center) if not isinstance(center, np.ndarray) else center
    ell(m, tuple(c), (0.035, ry * 1.09, rx * 1.09), rim, 0.0, R=F)
    ell(m, tuple(c), (0.055, ry, rx), mat, 0.0, R=F)
    n = F[:, 0]
    sph(m, tuple(c + n * 0.06), 0.078, boss)
    if accent:
        for a in (0.62, -0.62):
            Rr = F @ rot(roll=a)
            ell(m, tuple(c + n * 0.03), (0.028, ry * 0.82, 0.036), accent, 0.0, R=Rr)


def drone(m, c, glow, ring_mat, scale=1.0):
    x, y, z = c
    sph(m, (x, y, z), 0.07 * scale, glow)
    for s in (-1, 1):
        cap(m, (x, y, z), (x + 0.03 * scale, y + 0.03 * scale, z + 0.11 * s * scale),
            0.03 * scale, 0.012 * scale, ring_mat, 0.0)
        sph(m, (x + 0.035 * scale, y + 0.04 * scale, z + 0.12 * s * scale), 0.025 * scale, ring_mat)
    cap(m, (x, y + 0.05 * scale, z), (x - 0.04 * scale, y + 0.14 * scale, z), 0.018 * scale, 0.01 * scale, ring_mat, 0.0)


# ------------------------------------------------------------------ 0. Vanguard line
def build_vanguard(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    c = dict(leg="steel_dark" if tier < 2 else "void", boot="leather" if tier < 2 else "gold",
             torso="steel" if tier < 2 else "white", chest="teal" if tier < 2 else "gold",
             accent="gold", belt="leather" if tier < 2 else "gold",
             buckle="gold_g" if tier == 2 else "gold", emblem="cyan_g" if tier == 2 else "gold_g",
             greave="steel" if tier < 2 else "gold")
    body(m, c, bob, stride)
    ell(m, (0.195, 1.05 + bob, 0.01), (0.055, 0.27, 0.11), "teal" if tier < 2 else "violet", 0.02)
    if tier >= 1:
        cape(m, "teal" if tier == 1 else "white", "gold" if tier < 2 else "cyan_g", width=0.34, sway=stride * 0.3)
    for s in (-1, 1):
        pauldron(m, s, "steel" if tier < 2 else "gold", "gold" if tier < 2 else "cyan_g",
                 1.08 + 0.08 * tier, bob, spikes=(tier > 0))
    S_l, S_r = (0, 1.36 + bob, 0.28), (0, 1.36 + bob, -0.28)
    upper = "steel_dark" if tier < 2 else "gold"
    fore = "steel" if tier < 2 else "white"
    glove = "leather" if tier < 2 else "gold"
    Hw = arm(m, S_l, (0.36, 1.03 + bob, 0.43), upper, fore, glove, (0.4, -0.3, 0.9), bracelet="gold")
    Ho = arm(m, S_r, (0.26, 1.05 + bob, -0.42), upper, fore, glove, (0.4, -0.3, -0.9), bracelet="gold")
    if tier == 2:
        helm_head(m, bob, "white", "gold", plume="cyan_g", crest=False)
        crown(m, (0.02, 1.93 + bob, 0), "gold_g", 5, 0.15, 0.2)
        halo(m, (-0.13, 2.12 + bob, 0), 0.32, "gold_g", 18, 0.036)
        for s in (-1, 1):
            wing(m, s, 1.12, ["white_g", "gold", "ice", "white"], glow="gold_g", base=(-0.14, 1.36 + bob, 0.13))
    else:
        helm_head(m, bob, "steel", "gold", plume="cyan_g" if tier == 1 else "teal", crest=True)
        if tier == 1:
            halo(m, (-0.1, 2.07 + bob, 0), 0.24, "gold_g", 12, 0.028)
    d = nrm((0.28, 0.88, 0.28))
    if tier == 0:
        blade(m, Hw, d, 0.62, 0.078, "steel", "ice", "gold", "leather")
    elif tier == 1:
        blade(m, Hw, d, 0.86, 0.095, "steel", "cyan_g", "gold", "leather")
    else:
        blade(m, Hw, d, 1.0, 0.11, "white", "gold_g", "gold_g", "gold", core="cyan_g")
    n = nrm((0.5, 0.05, 0.86))
    sc = Ho + n * 0.07 + V(0, 0.03, 0)
    if tier == 0:
        shield(m, sc, n, 0.29, 0.33, "teal", "steel", "gold", "gold")
    elif tier == 1:
        shield(m, sc, n, 0.33, 0.38, "steel_dark", "gold", "cyan_g", "gold")
    else:
        shield(m, sc, n, 0.37, 0.43, "white", "gold_g", "cyan_g", "gold_g")
    return m


# ------------------------------------------------------------------ 1. Gearmancer line
def build_gearmancer(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        torso, chest, leg, coat, trim, hair_m, gog = "brass", "leather", "steel_dark", "brass", "gold", "orange", "brass"
    elif tier == 1:
        torso, chest, leg, coat, trim, hair_m, gog = "steel", "teal", "steel_dark", "steel_dark", "gold", "ice", "steel"
    else:
        torso, chest, leg, coat, trim, hair_m, gog = "white", "gold", "white", "gold", "gold", "white", "gold"
    c = dict(leg=leg, boot="leather" if tier < 2 else "gold", torso=torso, chest=chest, accent=trim,
             belt="leather" if tier < 2 else "gold", buckle=trim, emblem="cyan_g",
             greave=("steel_dark" if tier == 1 else ("gold" if tier == 2 else None)))
    body(m, c, bob, stride)
    for s in (-1, 1):
        ell(m, (-0.06, 0.72 + bob * 0.4, 0.16 * s), (0.14, 0.3, 0.12), coat, 0.03)
    ell(m, (-0.22, 1.22 + bob, 0), (0.16, 0.26, 0.24), "steel_dark" if tier < 2 else "gold", 0.03)
    for s in (-1, 1):
        cap(m, (-0.27, 1.1 + bob, 0.12 * s), (-0.31, 1.48 + bob, 0.12 * s), 0.075, 0.06,
            "teal" if tier < 2 else "cyan", 0.01)
        cap(m, (-0.27, 1.38 + bob, 0.12 * s), (-0.31, 1.48 + bob, 0.12 * s), 0.08, 0.075, trim, 0.0)
    for s in (-1, 1):
        pauldron(m, s, "brass" if tier == 0 else ("steel" if tier == 1 else "gold"), trim,
                 0.95 + 0.1 * tier, bob, spikes=(tier == 2))
    S_l, S_r = (0, 1.36 + bob, 0.28), (0, 1.36 + bob, -0.28)
    fore = "steel" if tier < 2 else "gold"
    Hw = arm(m, S_l, (0.36, 1.03 + bob, 0.43), coat, fore, "leather" if tier < 2 else "gold",
             (0.4, -0.3, 0.9), bracelet=trim)
    Ho = arm(m, S_r, (0.28, 1.05 + bob, -0.44), coat, fore, "leather" if tier < 2 else "gold",
             (0.4, -0.3, -0.9), bracelet=trim)
    if tier == 2:
        sph(m, tuple(Ho), 0.12, "gold")
        sph(m, tuple(Ho + V(0.06, 0.02, 0)), 0.055, "cyan_g")
    goggles(m, bob, gog, "cyan_g", hair_m, style="spiky" if tier < 2 else "long")
    base = (0.39, 0.34, 0.5)
    if tier == 0:
        staff(m, base, (0.35, 1.88 + bob, 0.47), "steel_dark", 0.042, ("gold", "brass"))
        ell(m, (0.35, 2.0 + bob, 0.47), (0.13, 0.13, 0.1), "steel", 0.0)
        cap(m, (0.35, 2.05 + bob, 0.47), (0.24, 2.2 + bob, 0.47), 0.06, 0.05, "steel", 0.0)
        cap(m, (0.35, 2.05 + bob, 0.47), (0.47, 2.2 + bob, 0.47), 0.06, 0.05, "steel", 0.0)
        sph(m, (0.355, 2.11 + bob, 0.47), 0.075, "cyan_g")
    elif tier == 1:
        staff(m, base, (0.33, 1.86 + bob, 0.47), "steel", 0.042, ("gold",))
        sph(m, (0.33, 2.02 + bob, 0.47), 0.13, "cyan_g")
        ring(m, (0.33, 2.02 + bob, 0.47), 0.19, "gold_g", 10, 0.034, normal=(0.3, 0.2, 0.9))
        for s in (-1, 1):
            cap(m, (0.33, 1.92 + bob, 0.47), (0.51, 1.84 + bob, 0.47 + 0.1 * s), 0.04, 0.012, "steel", 0.0)
    else:
        staff(m, base, (0.33, 1.84 + bob, 0.47), "gold", 0.05, ("white_g",))
        sph(m, (0.33, 2.03 + bob, 0.47), 0.15, "gold_g")
        ring(m, (0.33, 2.03 + bob, 0.47), 0.28, "cyan_g", 16, 0.036, normal=(0.3, 0.2, 0.9))
        ring(m, (0.33, 2.03 + bob, 0.47), 0.19, "gold", 12, 0.03, normal=(0.3, 0.2, 0.9))
        sph(m, (0.33, 2.03 + bob, 0.47), 0.085, "white_g")
    if tier == 0:
        drones = [(0.0, 2.12, -0.45)]
    elif tier == 1:
        drones = [(0.02, 2.16, -0.48), (-0.34, 1.94, 0.46)]
    else:
        drones = [(0.02, 2.25, -0.52), (0.28, 2.08, 0.56), (-0.34, 1.92, 0.56), (-0.38, 2.15, -0.54)]
    for i, (x, y, z) in enumerate(drones):
        up = 0.035 if (fr == 1 and i % 2 == 0) or (fr == 2 and i % 2 == 1) else -0.02
        drone(m, (x, y + bob + up, z), "cyan_g", "steel" if tier < 2 else "gold",
              0.95 if tier == 0 else (1.0 if tier == 1 else 1.1))
    if tier >= 1:
        cape(m, "teal" if tier == 1 else "white", trim, width=0.3, sway=stride * 0.25)
    if tier == 2:
        halo(m, (-0.14, 2.14 + bob, 0), 0.31, "gold_g", 18, 0.036)
        for s in (-1, 1):
            wing(m, s, 1.08, ["steel", "gold", "ice", "steel"], glow="cyan_g", base=(-0.14, 1.36 + bob, 0.13))
    return m


# ------------------------------------------------------------------ 2. Starweaver line
def build_starweaver(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        robe, panel, hem, hair_m, hatmat, band = "violet", "teal", "cyan", "ice", "violet", "gold"
    elif tier == 1:
        robe, panel, hem, hair_m, hatmat, band = "violet", "white", "cyan_g", "ice", "violet", "gold"
    else:
        robe, panel, hem, hair_m, hatmat, band = "white", "violet", "gold_g", "ice", None, "gold"
    c = dict(robe=True, leg=robe, boot="leather" if tier < 2 else "gold", skirt=robe, torso=robe, chest=panel,
             accent="gold", hem=hem, tabard=panel, belt="gold",
             buckle="cyan_g" if tier == 2 else "gold", emblem="cyan_g")
    body(m, c, bob, stride)
    if tier >= 1:
        ell(m, (0.02, 1.4 + bob, 0), (0.23, 0.075, 0.36), "white" if tier == 1 else "violet", 0.03)
        ell(m, (0.12, 1.44 + bob, 0), (0.045, 0.03, 0.3), "gold", 0.0)
    for s in (-1, 1):
        if tier == 0:
            ell(m, (0.0, 1.39 + bob, 0.28 * s), (0.1, 0.085, 0.09), robe, 0.02)
        else:
            ell(m, (0.0, 1.43 + bob, 0.3 * s), (0.12, 0.06, 0.1), "gold", 0.0)
    S_l, S_r = (0, 1.36 + bob, 0.27), (0, 1.36 + bob, -0.27)
    Hw = arm(m, S_l, (0.36, 1.03 + bob, 0.43), robe, robe if tier < 2 else "white",
             "leather" if tier < 2 else "gold", (0.4, -0.35, 0.9), bracelet="gold", scale=0.92)
    Ho = arm(m, S_r, (0.34, 1.18 + bob, -0.4), robe, robe if tier < 2 else "white",
             "leather" if tier < 2 else "gold", (0.4, -0.3, -0.9), bracelet="gold", scale=0.92)
    hx, hy = hair(m, bob, hair_m, style="long")
    if tier < 2:
        wizard_hat(m, bob, hatmat, band, "gold_g" if tier == 1 else "cyan_g",
                   stars=[(-0.05, 0.36, 0.2), (0.12, 0.3, -0.14), (-0.18, 0.46, 0.0)] if tier == 0
                   else [(-0.04, 0.34, 0.22), (0.14, 0.28, -0.16), (-0.22, 0.5, 0.0), (0.1, 0.44, 0.08)],
                   tall=1.0 if tier == 0 else 1.18)
    else:
        crown(m, (0.02, 1.93 + bob, 0), "gold_g", 5, 0.155, 0.22)
        for z in (-0.1, 0.1):
            sph(m, (0.03, 2.14 + bob, z), 0.04, "gold_g")
        sph(m, (0.05, 2.17 + bob, 0), 0.048, "cyan_g")
    base = (0.38, 0.26, 0.5)
    if tier == 0:
        staff(m, base, (0.33, 1.86 + bob, 0.47), "wood", 0.04, ("gold",))
        ell(m, (0.33, 2.03 + bob, 0.47), (0.18, 0.11, 0.11), "cyan_g", 0.0, R=frame_from(V(0.25, 1, 0)))
        for (ox, oy, oz) in ((-0.16, 2.05, 0.56), (0.1, 1.93, 0.55)):
            sph(m, (0.33 + ox, oy + bob, oz - 0.04), 0.042, "gold_g")
    elif tier == 1:
        staff(m, base, (0.33, 1.78 + bob, 0.47), "steel_dark", 0.04, ("gold",))
        c0 = V(0.33, 2.06 + bob, 0.47)
        F = frame_from(V(0.3, 0.2, 0.9))
        for i in range(9):
            a = -1.15 + 2.3 * i / 8
            p = c0 + F[:, 1] * (math.cos(a) * 0.23) + F[:, 2] * (math.sin(a) * 0.23)
            sph(m, tuple(p), 0.048, "gold_g")
        ell(m, tuple(c0), (0.19, 0.12, 0.12), "cyan_g", 0.0, R=frame_from(V(0.3, 1, 0)))
        for i, (ox, oy, oz, mt) in enumerate(((-0.48, 1.95, 0.2, "cyan_g"), (0.55, 1.7, -0.3, "magenta_g"),
                                              (-0.36, 1.52, -0.35, "gold_g"))):
            yy = oy + bob + (0.04 if (fr == 1 and i % 2 == 0) or (fr == 2 and i % 2 == 1) else -0.02)
            sph(m, (ox, yy, oz), 0.055, mt)
            cap(m, (ox - 0.02, yy, oz), (ox, yy + 0.12, oz), 0.025, 0.01, mt, 0.0)
    else:
        staff(m, base, (0.33, 1.76 + bob, 0.47), "gold", 0.05, ("white_g",))
        c0 = V(0.33, 2.08 + bob, 0.47)
        sph(m, tuple(c0), 0.16, "white_g")
        ring(m, tuple(c0), 0.3, "gold_g", 18, 0.038, normal=(0.32, 0.22, 0.9))
        ring(m, tuple(c0), 0.2, "cyan_g", 12, 0.03, normal=(0.2, 0.35, 0.9))
        for i, (ox, oy, oz, mt) in enumerate(((-0.5, 2.16, 0.2, "cyan_g"), (0.6, 1.86, -0.26, "magenta_g"),
                                              (-0.44, 1.62, -0.32, "gold_g"), (0.22, 2.44, 0.06, "gold_g"))):
            yy = oy + bob + (0.045 if (fr == 1 and i % 2 == 0) or (fr == 2 and i % 2 == 1) else -0.02)
            sph(m, (ox, yy, oz), 0.062, mt)
    if tier >= 1:
        cape(m, "violet" if tier == 1 else "gold", "gold" if tier == 1 else "cyan_g", width=0.36, sway=stride * 0.3)
    if tier == 1:
        halo(m, (-0.13, 2.08 + bob, 0), 0.27, "cyan_g", 14, 0.028)
    if tier == 2:
        halo(m, (-0.13, 2.16 + bob, 0), 0.34, "gold_g", 20, 0.038)
        for s in (-1, 1):
            wing(m, s, 1.2, ["violet", "cyan", "ice", "white_g"], glow="cyan_g", base=(-0.14, 1.36 + bob, 0.13))
    if tier >= 1:
        sph(m, tuple(Ho + V(0.2, 0.16, 0)), 0.065, "cyan_g" if tier == 1 else "gold_g")
    return m


# ------------------------------------------------------------------ 3. Field Medic line
def build_medic(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    c = dict(robe=True, leg="teal", boot="leather" if tier == 0 else "gold", skirt="white", torso="white",
             chest="teal" if tier < 2 else "gold", accent="gold", hem="teal" if tier == 0 else "gold",
             tabard="teal" if tier < 2 else "violet", belt="gold",
             buckle="emerald_g" if tier == 0 else "gold_g", emblem="emerald_g" if tier == 0 else "cyan_g")
    body(m, c, bob, stride)
    ell(m, (0.02, 1.4 + bob, 0), (0.22, 0.07, 0.34), "teal" if tier < 2 else "gold", 0.03)
    ell(m, (0.12, 1.44 + bob, 0), (0.04, 0.03, 0.27), "gold", 0.0)
    for s in (-1, 1):
        if tier == 2:
            pauldron(m, s, "gold", "cyan_g", 0.95, bob)
        else:
            ell(m, (0.0, 1.42 + bob, 0.29 * s), (0.12, 0.06, 0.1), "teal" if tier == 0 else "gold", 0.02)
    S_l, S_r = (0, 1.36 + bob, 0.27), (0, 1.36 + bob, -0.27)
    Hw = arm(m, S_l, (0.36, 1.03 + bob, 0.43), "white" if tier < 2 else "gold",
             "white" if tier < 2 else "gold", "leather" if tier < 2 else "gold", (0.4, -0.35, 0.9),
             bracelet="gold", scale=0.92)
    Ho = arm(m, S_r, (0.34, 1.14 + bob, -0.4), "white" if tier < 2 else "gold",
             "white" if tier < 2 else "gold", "leather" if tier < 2 else "gold", (0.4, -0.3, -0.9),
             bracelet="gold", scale=0.92)
    if tier < 2:
        hood_head(m, bob, "white", trim=("teal" if tier == 0 else "gold"), glow=False, peak=True)
        ell(m, (0.045, 1.86 + bob, 0), (0.055, 0.035, 0.13), "teal" if tier == 0 else "gold", 0.0)
    else:
        hx, hy = hair(m, bob, "ice", style="long")
        ell(m, (-0.04, hy + 0.05, 0), (0.2, 0.2, 0.2), "white", 0.03)
        ell(m, (hx + 0.03, hy - 0.015, 0), (0.155, 0.17, 0.145), "skin", 0.02)
        for z in (-0.072, 0.072):
            ell(m, (hx + 0.165, hy + 0.025, z), (0.031, 0.036, 0.036), "ink", 0.0)
        crown(m, (0.02, 1.92 + bob, 0), "gold_g", 5, 0.15, 0.2)
        sph(m, (0.05, 2.13 + bob, 0), 0.045, "emerald_g")
    base = (0.38, 0.25, 0.5)
    if tier == 0:
        staff(m, base, (0.33, 1.86 + bob, 0.47), "wood", 0.04, ("gold",))
        c0 = V(0.33, 2.02 + bob, 0.47)
        sph(m, tuple(c0), 0.105, "emerald_g")
        ring(m, tuple(c0), 0.155, "gold", 8, 0.035, normal=(0.3, 0.15, 0.9))
        cap(m, tuple(c0 + V(0, 0.13, 0)), tuple(c0 + V(0, 0.33, 0)), 0.035, 0.035, "gold_g", 0.0)
        cap(m, tuple(c0 + V(0, 0.25, -0.075)), tuple(c0 + V(0, 0.25, 0.075)), 0.035, 0.035, "gold_g", 0.0)
    elif tier == 1:
        staff(m, base, (0.33, 1.82 + bob, 0.47), "steel", 0.042, ("gold",))
        c0 = V(0.33, 2.02 + bob, 0.47)
        sph(m, tuple(c0), 0.12, "cyan_g")
        ring(m, tuple(c0), 0.23, "gold_g", 12, 0.034, normal=(0.3, 0.2, 0.9))
        ring(m, tuple(c0), 0.31, "gold", 4, 0.05, normal=(0.3, 0.2, 0.9))
        for s in (-1, 1):
            cap(m, tuple(c0 + V(0, -0.04, 0)), tuple(c0 + V(0.03, 0.08, 0.22 * s)), 0.04, 0.015, "gold", 0.0)
    else:
        staff(m, base, (0.33, 1.78 + bob, 0.47), "gold", 0.05, ("white_g",))
        c0 = V(0.33, 2.05 + bob, 0.47)
        sph(m, tuple(c0), 0.14, "emerald_g")
        ring(m, tuple(c0), 0.27, "gold_g", 16, 0.038, normal=(0.3, 0.2, 0.9))
        ring(m, tuple(c0), 0.17, "cyan_g", 10, 0.03, normal=(0.2, 0.3, 0.9))
        sph(m, tuple(c0), 0.065, "white_g")
        for s in (-1, 1):
            cap(m, tuple(c0 + V(0, -0.06, 0)), tuple(c0 + V(0.02, 0.05, 0.27 * s)), 0.048, 0.016, "white_g", 0.0)
    if tier == 1:
        for s in (-1, 1):
            wing(m, s, 0.68, ["white", "gold", "ice"], glow="gold_g", base=(-0.13, 1.36 + bob, 0.12))
        halo(m, (-0.13, 2.08 + bob, 0), 0.28, "gold_g", 12, 0.03)
        halo(m, (-0.13, 2.08 + bob, 0), 0.35, "gold", 4, 0.05)
    if tier == 2:
        for s in (-1, 1):
            wing(m, s, 1.22, ["white", "gold", "steel", "ice"], glow="cyan_g", base=(-0.14, 1.36 + bob, 0.13))
        halo(m, (-0.13, 2.15 + bob, 0), 0.34, "gold_g", 20, 0.038)
        cape(m, "white", "gold", width=0.34, sway=stride * 0.3)
    if tier >= 1:
        sph(m, tuple(Ho + V(0.2, 0.14, 0)), 0.065 if tier == 1 else 0.08, "cyan_g" if tier == 1 else "emerald_g")
    return m


# ------------------------------------------------------------------ 4. Nightblade line
def build_nightblade(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        torso, chest, trim, scarf, glow, hood_mat = "leather", "void", "steel", "magenta", "cyan_g", "void"
        fore, glove = "leather", "ink"
    elif tier == 1:
        torso, chest, trim, scarf, glow, hood_mat = "steel_dark", "void", "magenta_g", "magenta", "magenta_g", "void"
        fore, glove = "steel_dark", "ink"
    else:
        torso, chest, trim, scarf, glow, hood_mat = "void", "gold", "gold_g", "magenta", "magenta_g", "void"
        fore, glove = "gold", "gold"
    c = dict(leg="void", boot="leather" if tier < 2 else "gold", torso=torso, chest=chest, accent=trim,
             belt="ink" if tier < 2 else "gold", buckle=glow, emblem=glow,
             greave=("steel_dark" if tier == 1 else ("gold" if tier == 2 else None)))
    body(m, c, bob, stride)
    # scarf wrap and trailing tails
    ell(m, (0.02, 1.43 + bob, 0), (0.2, 0.075, 0.24), scarf, 0.03)
    for i, s in enumerate((-1, 1)):
        tail = 0.34 + 0.08 * tier
        start = V(-0.1, 1.38 + bob, 0.06 * s)
        end = V(-0.1 - (0.22 + tail * 0.3) * (0.7 + 0.3 * i), 1.38 + bob - 0.28 - tail * 0.35, 0.1 * s + stride * 0.5)
        mid = (start + end) / 2 + V(0, 0.06, 0)
        cap(m, tuple(start), tuple(mid), 0.065, 0.055, scarf, 0.02)
        cap(m, tuple(mid), tuple(end), 0.055, 0.018, scarf, 0.02)
    for s in (-1, 1):
        if tier == 0:
            ell(m, (0, 1.38 + bob, 0.285 * s), (0.11, 0.075, 0.09), torso, 0.02)
        elif tier == 1:
            pauldron(m, s, "steel_dark", glow, 0.92, bob, spikes=True)
        else:
            pauldron(m, s, "gold", glow, 1.05, bob, spikes=True)
    S_l, S_r = (0, 1.36 + bob, 0.28), (0, 1.36 + bob, -0.28)
    Hw = arm(m, S_l, (0.36, 1.02 + bob, 0.45), torso, fore, glove, (0.35, -0.2, 0.9), bracelet=trim, scale=0.98)
    Ho = arm(m, S_r, (0.34, 1.0 + bob, -0.46), torso, fore, glove, (0.35, -0.2, -0.9), bracelet=trim, scale=0.98)
    if tier == 2:
        hood_head(m, bob, "void", trim="gold_g", glow=True, peak=False)
        for z in (-0.175, 0.175):
            cap(m, (0.0, 1.68 + bob, z), (0.03, 1.24 + bob, z * 1.25), 0.065, 0.03, "ice", 0.03)
        crown(m, (0.02, 1.9 + bob, 0), "gold_g", 5, 0.16, 0.24)
        halo(m, (-0.13, 2.08 + bob, 0), 0.29, "magenta_g", 16, 0.034)
        cape(m, "white", "gold", width=0.32, sway=stride * 0.3)
        for s in (-1, 1):
            wing(m, s, 1.05, ["void", "violet", "magenta", "magenta_g"], glow="magenta_g", base=(-0.15, 1.36 + bob, 0.14))
    else:
        hood_head(m, bob, hood_mat, trim=("magenta" if tier == 1 else None), glow=True, peak=True)
        if tier == 1:
            for s in (-1, 1):
                cap(m, (-0.04, 1.86 + bob, 0.12 * s), (-0.16, 2.12 + bob, 0.22 * s), 0.05, 0.015, "void", 0.0)
                for i, dv in enumerate(((-0.2, 0.7, s * 0.55), (-0.4, 0.45, s * 0.8))):
                    d = nrm(V(*dv))
                    p = V(-0.14, 1.34 + bob, 0.12 * s) + d * (0.25 + 0.1 * i)
                    ell(m, tuple(p), (0.3 - 0.05 * i, 0.035, 0.07), ["void", "violet"][i], 0.02, R=frame_from(d))
                    sph(m, tuple(p + d * (0.25 - 0.04 * i)), 0.036, "magenta_g")
    if tier == 0:
        blade(m, Hw, (0.35, 0.5, 0.55), 0.34, 0.06, "steel", "cyan_g", "steel_dark", "ink", cross=0.1)
        blade(m, Ho, (0.42, 0.45, -0.5), 0.34, 0.06, "steel", "cyan_g", "steel_dark", "ink", cross=0.1)
    elif tier == 1:
        blade(m, Hw, (0.38, 0.55, 0.5), 0.48, 0.078, "steel_dark", "magenta_g", "magenta_g", "ink", cross=0.12)
        blade(m, Ho, (0.45, 0.5, -0.5), 0.48, 0.078, "steel_dark", "magenta_g", "magenta_g", "ink", cross=0.12)
    else:
        for H, dd, s in ((Hw, (0.38, 0.62, 0.5), 1), (Ho, (0.45, 0.55, -0.5), -1)):
            d = nrm(V(*dd))
            cap(m, tuple(H - d * 0.12), tuple(H + d * 0.1), 0.04, 0.04, "ink", 0.0)
            sph(m, tuple(H - d * 0.16), 0.065, "gold_g")
            c0 = H + d * 0.12
            cap(m, tuple(c0 - V(0, 0, 0.14 * s)), tuple(c0 + V(0, 0, 0.14 * s)), 0.045, 0.045, "gold_g", 0.0)
            d2 = nrm(d + V(0.0, 0.35, 0.25 * s))
            p1 = H + d * 0.66
            p2 = p1 + d2 * 0.34
            cap(m, tuple(c0), tuple(p1), 0.095, 0.072, "void", 0.0)
            cap(m, tuple(p1), tuple(p2), 0.078, 0.02, "void", 0.0)
            cap(m, tuple(c0 + d * 0.05), tuple(p1 + d * 0.03), 0.034, 0.025, "magenta_g", 0.01)
            cap(m, tuple(p1), tuple(p2 - d2 * 0.04), 0.026, 0.012, "magenta_g", 0.01)
    return m


# ------------------------------------------------------------------ 5. Ranger line
def bow(m, top, bottom, ctrl_x, z, mats, string_mat, feather_mats=None, glow=None, width=0.045):
    top, bottom = V(*top), V(*bottom)
    ctrl = V(ctrl_x, (top[1] + bottom[1]) * 0.5, z)

    def q(t):
        return (1 - t) ** 2 * top + 2 * (1 - t) * t * ctrl + t ** 2 * bottom

    pts = [q(i / 6) for i in range(7)]
    for i in range(6):
        mat = mats[min(i // 2, len(mats) - 1)]
        cap(m, tuple(pts[i]), tuple(pts[i + 1]), width, width, mat, 0.0)
    mid = pts[3]
    cap(m, tuple(mid - V(0, 0.07, 0)), tuple(mid + V(0, 0.07, 0)), width * 1.45, width * 1.45,
        "gold" if glow else "leather", 0.0)
    cap(m, tuple(top), tuple(bottom), 0.014, 0.014, string_mat, 0.0)
    if glow:
        sph(m, tuple(top), 0.055, glow)
        sph(m, tuple(bottom), 0.055, glow)
    if feather_mats:
        for k, tip in enumerate((top, bottom)):
            sgn = 1 if k == 0 else -1
            for j, dv in enumerate(((-0.35, 0.75 * sgn, 0.15), (-0.55, 0.35 * sgn, 0.25))):
                d = nrm(V(*dv))
                p = tip + d * (0.12 + 0.09 * j)
                ell(m, tuple(p), (0.22, 0.03, 0.065), feather_mats[min(j, len(feather_mats) - 1)], 0.02, R=frame_from(d))
    return mid


def quiver(m, bob, mat, tip_mat, trim):
    R = rot(pitch=-0.28)
    ell(m, (-0.22, 1.24 + bob, -0.02), (0.13, 0.32, 0.14), mat, 0.02, R=R)
    ell(m, (-0.28, 1.5 + bob, -0.02), (0.145, 0.05, 0.155), trim, 0.0, R=R)
    for i, z in enumerate((-0.08, 0.0, 0.08)):
        cap(m, (-0.3, 1.48 + bob, z * 0.5), (-0.42 - 0.02 * i, 1.78 + bob, z * 0.9), 0.018, 0.012, "wood", 0.0)
        sph(m, (-0.43 - 0.02 * i, 1.8 + bob, z * 0.9), 0.04, tip_mat)


def build_ranger(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        torso, chest, leg, boot, trim, hood_mat, glow, cape_mat, hair_m = (
            "leather", "moss", "leather", "leather", "brass", "moss", "emerald_g", None, "brass")
    elif tier == 1:
        torso, chest, leg, boot, trim, hood_mat, glow, cape_mat, hair_m = (
            "steel", "teal", "steel_dark", "leather", "gold", "teal", "cyan_g", "teal", "brass")
    else:
        torso, chest, leg, boot, trim, hood_mat, glow, cape_mat, hair_m = (
            "white", "gold", "gold", "gold", "gold", None, "cyan_g", "white", "ice")
    c = dict(leg=leg, boot=boot, torso=torso, chest=chest, accent=trim, belt="leather" if tier < 2 else "gold",
             buckle=trim, emblem=glow, greave=("steel" if tier >= 1 else None))
    body(m, c, bob, stride)
    if tier == 0:
        ell(m, (-0.18, 1.1 + bob, 0), (0.11, 0.36, 0.28), "moss", 0.03, R=rot(pitch=0.2))
    else:
        cape(m, cape_mat, "gold" if tier == 1 else "cyan_g", width=0.32, sway=stride * 0.3)
    for s in (-1, 1):
        if tier == 2:
            pauldron(m, s, "gold", glow, 1.0, bob)
        elif tier == 1:
            pauldron(m, s, "steel", trim, 0.88, bob)
        else:
            ell(m, (0, 1.38 + bob, 0.275 * s), (0.11, 0.075, 0.09), "leather", 0.02)
    S_l, S_r = (0, 1.36 + bob, 0.28), (0, 1.36 + bob, -0.28)
    fore = "leather" if tier < 2 else "gold"
    glove = "leather" if tier < 2 else "gold"
    arm(m, S_l, (0.12, 1.44 + bob, 0.4), torso, fore, glove, (0.2, -0.4, 0.9), bracelet=trim, scale=0.94)
    Ho = arm(m, S_r, (0.46, 1.24 + bob, -0.42), torso, fore, glove, (0.45, -0.3, -0.8), bracelet=trim, scale=0.94)
    if tier == 2:
        hair(m, bob, hair_m, style="long")
        crown(m, (0.02, 1.92 + bob, 0), "gold_g", 5, 0.15, 0.22)
        sph(m, (0.05, 2.14 + bob, 0), 0.048, "cyan_g")
        halo(m, (-0.12, 2.09 + bob, 0), 0.27, "gold_g", 14, 0.03)
        for s in (-1, 1):
            wing(m, s, 1.0, ["gold", "white", "cyan", "ice"], glow="gold_g", base=(-0.14, 1.36 + bob, 0.13))
    else:
        hood_head(m, bob, hood_mat, trim=("gold" if tier == 1 else "brass"), glow=False, peak=True)
        cap(m, (-0.06, 1.86 + bob, 0.08), (-0.32, 2.1 + bob, 0.08), 0.045, 0.012,
            "emerald_g" if tier == 0 else "cyan_g", 0.0)
    quiver(m, bob, "leather" if tier < 2 else "gold", glow, trim)
    z = -0.48
    if tier == 0:
        bow(m, (0.32, 1.9 + bob, z), (0.32, 0.6 + bob, z), 0.92, z, ["wood", "wood", "wood"], "ice")
    elif tier == 1:
        bow(m, (0.32, 1.98 + bob, z), (0.32, 0.52 + bob, z), 1.0, z, ["steel", "teal", "steel"], "cyan_g", glow="cyan_g")
    else:
        bow(m, (0.3, 2.08 + bob, z), (0.3, 0.42 + bob, z), 1.05, z, ["white", "gold", "white"], "cyan_g",
            glow="gold_g", feather_mats=["gold", "cyan"])
    if tier >= 1:
        up = 0.035 if fr == 1 else (-0.02 if fr == 2 else 0.0)
        drone(m, (0.02, 2.18 + bob + up, -0.36), glow, "steel" if tier == 1 else "gold", 0.9 if tier == 1 else 1.0)
    return m


# ------------------------------------------------------------------ 6. Stormcaller line
def build_stormcaller(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        robe, panel, hem, hair_m, trim, glow = "violet", "teal", "cyan", "ice", "brass", "cyan_g"
    elif tier == 1:
        robe, panel, hem, hair_m, trim, glow = "steel_dark", "cyan", "cyan_g", "ice", "gold", "cyan_g"
    else:
        robe, panel, hem, hair_m, trim, glow = "white", "violet", "gold_g", "ice", "gold", "ice_g"
    c = dict(robe=True, leg=robe, boot="leather" if tier < 2 else "gold", skirt=robe, torso=robe, chest=panel,
             accent=trim, hem=hem, tabard=panel, belt="leather" if tier < 2 else "gold",
             buckle=trim if tier < 2 else "cyan_g", emblem=glow)
    body(m, c, bob, stride)
    # storm mantle across the shoulders
    ell(m, (0.02, 1.4 + bob, 0), (0.23, 0.075, 0.36), panel if tier < 2 else "gold", 0.03)
    ell(m, (0.12, 1.44 + bob, 0), (0.045, 0.03, 0.3), trim, 0.0)
    for s in (-1, 1):
        if tier == 0:
            ell(m, (0.0, 1.39 + bob, 0.28 * s), (0.1, 0.085, 0.09), robe, 0.02)
        else:
            pauldron(m, s, "steel" if tier == 1 else "gold", glow, 0.9 + 0.05 * tier, bob, spikes=(tier == 2))
    S_l, S_r = (0, 1.36 + bob, 0.27), (0, 1.36 + bob, -0.27)
    arm(m, S_l, (0.36, 1.03 + bob, 0.43), robe, robe if tier < 2 else "white",
        "leather" if tier < 2 else "gold", (0.4, -0.35, 0.9), bracelet=trim, scale=0.92)
    arm(m, S_r, (0.34, 1.16 + bob, -0.4), robe, robe if tier < 2 else "white",
        "leather" if tier < 2 else "gold", (0.4, -0.3, -0.9), bracelet=trim, scale=0.92)
    if tier < 2:
        hood_head(m, bob, robe, trim=("brass" if tier == 0 else "gold"), glow=(tier == 1), peak=True)
        if tier == 1:
            halo(m, (-0.12, 2.04 + bob, 0), 0.22, "cyan_g", 10, 0.028)
    else:
        hair(m, bob, hair_m, style="long", glow_eyes=True)
        crown(m, (0.02, 1.92 + bob, 0), "gold_g", 5, 0.155, 0.22)
        halo(m, (-0.13, 2.13 + bob, 0), 0.33, "cyan_g", 18, 0.036)
        halo(m, (-0.13, 2.13 + bob, 0), 0.25, "gold", 6, 0.05)
        for s in (-1, 1):
            wing(m, s, 1.16, ["cyan", "violet", "white", "ice"], glow="cyan_g", base=(-0.14, 1.36 + bob, 0.13))
    base = (0.38, 0.26, 0.5)
    if tier == 0:
        staff(m, base, (0.33, 1.86 + bob, 0.47), "wood", 0.04, ("brass",))
        c0 = V(0.33, 2.02 + bob, 0.47)
        sph(m, tuple(c0), 0.1, "cyan_g")
        ring(m, tuple(c0), 0.16, "brass", 8, 0.03, normal=(0.3, 0.15, 0.9))
        for s in (-1, 1):
            cap(m, tuple(c0 + V(-0.02, 0.04, 0)), tuple(c0 + V(-0.06, 0.26, 0.09 * s)), 0.03, 0.012, "brass", 0.0)
    elif tier == 1:
        staff(m, base, (0.33, 1.82 + bob, 0.47), "steel", 0.042, ("gold",))
        c0 = V(0.33, 2.04 + bob, 0.47)
        sph(m, tuple(c0), 0.12, "cyan_g")
        ring(m, tuple(c0), 0.23, "gold_g", 12, 0.034, normal=(0.3, 0.2, 0.9))
        for s in (-1, 1):
            d = nrm(V(0.25, 0.9, 0.35 * s))
            cap(m, tuple(c0 + d * 0.1), tuple(c0 + d * 0.42), 0.03, 0.01, "gold", 0.0)
            sph(m, tuple(c0 + d * 0.46), 0.045, "cyan_g")
    else:
        staff(m, base, (0.33, 1.76 + bob, 0.47), "gold", 0.05, ("white_g",))
        c0 = V(0.33, 2.07 + bob, 0.47)
        sph(m, tuple(c0), 0.15, "cyan_g")
        ring(m, tuple(c0), 0.3, "gold_g", 18, 0.038, normal=(0.32, 0.22, 0.9))
        ring(m, tuple(c0), 0.2, "ice_g", 12, 0.03, normal=(0.2, 0.35, 0.9))
        sph(m, tuple(c0), 0.07, "white_g")
        for s in (-1, 1):
            d = nrm(V(0.2, 0.95, 0.5 * s))
            cap(m, tuple(c0 + d * 0.12), tuple(c0 + d * 0.62), 0.035, 0.008, "gold_g", 0.0)
            cap(m, tuple(c0 + d * 0.3), tuple(c0 + d * 0.44 + V(0.16, 0, 0.1 * s)), 0.02, 0.006, "ice_g", 0.0)
    if tier >= 1:
        cape(m, "steel_dark" if tier == 1 else "white", trim, width=0.34, sway=stride * 0.3)
    charges = {
        0: [(-0.42, 1.92, 0.24, "cyan_g"), (0.48, 1.7, -0.26, "cyan_g")],
        1: [(-0.5, 2.06, 0.2, "cyan_g"), (0.56, 1.8, -0.28, "cyan_g"), (-0.42, 1.56, -0.3, "gold_g")],
        2: [(-0.52, 2.18, 0.2, "ice_g"), (0.56, 1.84, -0.28, "gold_g"), (-0.42, 1.58, -0.3, "cyan_g"), (0.22, 2.46, 0.06, "gold_g")],
    }[tier]
    for i, (ox, oy, oz, mt) in enumerate(charges):
        yy = oy + bob + (0.04 if (fr == 1 and i % 2 == 0) or (fr == 2 and i % 2 == 1) else -0.02)
        sph(m, (ox, yy, oz), 0.055 if tier < 2 else 0.062, mt)
    return m


# ------------------------------------------------------------------ 7. Runeguard line
def maul(m, hand, d, length, mat, trim, glow, shaft="wood", shaft_r=0.04):
    d = nrm(V(*d))
    h = V(*hand)
    cap(m, tuple(h - d * 0.16), tuple(h + d * 0.1), 0.04, 0.04, "leather", 0.0)
    sph(m, tuple(h - d * 0.2), 0.06, trim)
    c = h + d * 0.14
    cap(m, tuple(c), tuple(c + d * (0.12 + length)), shaft_r, shaft_r * 0.92, shaft, 0.0)
    head = c + d * (0.14 + length)
    n = np.cross(d, V(0, 0, 1))
    if np.linalg.norm(n) < 0.05:
        n = V(1, 0, 0)
    n = nrm(n)
    for s in (-1, 1):
        cap(m, tuple(head), tuple(head + n * 0.3 * s), 0.16, 0.13, mat, 0.0)
        ell(m, tuple(head + n * 0.34 * s), (0.08, 0.15, 0.15), trim, 0.0, R=frame_from(n))
    cap(m, tuple(head - n * 0.16), tuple(head + n * 0.16), 0.185, 0.185, mat, 0.0)
    cap(m, tuple(head - n * 0.2), tuple(head + n * 0.2), 0.05, 0.05, trim, 0.0)
    sph(m, tuple(head + V(0.14, 0.02, 0.06)), 0.085, glow)
    cap(m, tuple(head), tuple(head + d * 0.22), 0.07, 0.02, trim, 0.0)
    return head


def build_runeguard(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        torso, chest, leg, boot, trim, tabard, glow, helm_mat, plume = (
            "steel", "leather", "leather", "leather", "brass", "red", "red_g", "steel", "red")
    elif tier == 1:
        torso, chest, leg, boot, trim, tabard, glow, helm_mat, plume = (
            "steel_dark", "red", "steel_dark", "leather", "gold", "red", "lava_g", "steel", "lava_g")
    else:
        torso, chest, leg, boot, trim, tabard, glow, helm_mat, plume = (
            "white", "gold", "gold", "gold", "gold", "red", "lava_g", None, "red")
    c = dict(leg=leg, boot=boot, torso=torso, chest=chest, accent=trim, belt="leather" if tier < 2 else "gold",
             buckle=trim, emblem=glow, greave=("steel" if tier == 1 else ("gold" if tier == 2 else None)))
    body(m, c, bob, stride)
    # long tabard down the chest
    ell(m, (0.2, 1.0 + bob * 0.6, 0), (0.055, 0.34, 0.12), tabard, 0.02)
    for s in (-1, 1):
        pauldron(m, s, "steel" if tier < 2 else "gold", trim if tier < 2 else glow,
                 1.0 + 0.08 * tier, bob, spikes=(tier >= 1))
    S_l, S_r = (0, 1.36 + bob, 0.28), (0, 1.36 + bob, -0.28)
    upper = "steel" if tier < 2 else "white"
    fore = "steel_dark" if tier < 2 else "gold"
    glove = "leather" if tier < 2 else "gold"
    Hw = arm(m, S_l, (0.44, 1.02 + bob, 0.5), upper, fore, glove, (0.5, -0.3, 0.9), bracelet=trim)
    Ho = arm(m, S_r, (0.26, 1.05 + bob, -0.42), upper, fore, glove, (0.4, -0.3, -0.9), bracelet=trim)
    if tier == 2:
        hair(m, bob, "hair", style="long")
        crown(m, (0.02, 1.92 + bob, 0), "gold_g", 5, 0.155, 0.2)
        halo(m, (-0.13, 2.11 + bob, 0), 0.32, "lava_g", 18, 0.036)
        halo(m, (-0.13, 2.11 + bob, 0), 0.24, "gold", 6, 0.05)
        for s in (-1, 1):
            wing(m, s, 1.12, ["steel", "gold", "red", "white"], glow="lava_g", base=(-0.14, 1.36 + bob, 0.13))
        cape(m, "white", "gold", width=0.34, sway=stride * 0.3)
    else:
        helm_head(m, bob, helm_mat, trim, plume=plume, crest=True, glow=(tier == 1))
        if tier == 1:
            cape(m, "red", "gold", width=0.3, sway=stride * 0.25)
    # maul held high in the right hand
    if tier == 0:
        maul(m, Hw, (0.46, 0.82, 0.34), 0.42, "steel", "brass", "red_g", shaft="wood", shaft_r=0.04)
    elif tier == 1:
        maul(m, Hw, (0.46, 0.82, 0.34), 0.54, "steel_dark", "gold", "lava_g", shaft="steel_dark", shaft_r=0.046)
    else:
        maul(m, Hw, (0.46, 0.82, 0.34), 0.64, "gold", "white_g", "lava_g", shaft="gold", shaft_r=0.052)
    # rune shield on the left arm
    n = nrm((0.5, 0.05, 0.86))
    sc = Ho + n * 0.07 + V(0, 0.03, 0)
    if tier == 0:
        shield(m, sc, n, 0.3, 0.34, "steel", "brass", "red_g", "brass")
    elif tier == 1:
        shield(m, sc, n, 0.34, 0.39, "steel_dark", "red", "lava_g", "gold")
    else:
        shield(m, sc, n, 0.38, 0.44, "white", "gold_g", "lava_g", "gold")
    # orbiting rune stones
    stones = {
        0: [(-0.42, 1.5, 0.3, "red_g")],
        1: [(-0.44, 1.62, 0.3, "lava_g"), (0.52, 1.74, -0.3, "gold_g")],
        2: [(-0.46, 1.7, 0.32, "lava_g"), (0.56, 1.82, -0.3, "gold_g"), (0.24, 2.44, 0.08, "lava_g")],
    }[tier]
    for i, (ox, oy, oz, mt) in enumerate(stones):
        yy = oy + bob + (0.04 if (fr == 1 and i % 2 == 0) or (fr == 2 and i % 2 == 1) else -0.02)
        F = frame_from(nrm((0.3, 0.4, 0.5)))
        ell(m, (ox, yy, oz), (0.05, 0.075, 0.075), mt, 0.0, R=F)
    return m


# ------------------------------------------------------------------ 8. Soulbinder line
def build_soulbinder(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        robe, panel, hem, hair_m, trim, glow, orb = "teal", "violet", "cyan", "hair", "brass", "cyan_g", "cyan_g"
    elif tier == 1:
        robe, panel, hem, hair_m, trim, glow, orb = "violet", "teal", "teal", "violet", "gold", "cyan_g", "violet_g"
    else:
        robe, panel, hem, hair_m, trim, glow, orb = "white", "violet", "gold_g", "hair", "gold", "emerald_g", "white_g"
    c = dict(robe=True, leg=robe, boot="leather" if tier < 2 else "gold", skirt=robe, torso=robe, chest=panel,
             accent=trim, hem=hem, tabard=panel, belt="leather" if tier < 2 else "gold",
             buckle=trim if tier < 2 else "gold_g", emblem=glow)
    body(m, c, bob, stride)
    # shawl of bound spirits across the shoulders
    ell(m, (0.02, 1.41 + bob, 0), (0.24, 0.07, 0.37), panel if tier < 2 else "gold", 0.03)
    ell(m, (0.12, 1.45 + bob, 0), (0.045, 0.03, 0.31), trim, 0.0)
    for s in (-1, 1):
        if tier == 0:
            ell(m, (0.0, 1.39 + bob, 0.28 * s), (0.1, 0.085, 0.09), robe, 0.02)
        else:
            pauldron(m, s, "violet" if tier == 1 else "gold", trim, 0.9 + 0.05 * tier, bob, spikes=(tier == 2))
    S_l, S_r = (0, 1.36 + bob, 0.27), (0, 1.36 + bob, -0.27)
    arm(m, S_l, (0.38, 1.04 + bob, 0.44), robe, robe if tier < 2 else "white",
        "leather" if tier < 2 else "gold", (0.4, -0.35, 0.9), bracelet=trim, scale=0.92)
    arm(m, S_r, (0.32, 1.14 + bob, -0.4), robe, robe if tier < 2 else "white",
        "leather" if tier < 2 else "gold", (0.4, -0.3, -0.9), bracelet=trim, scale=0.92)
    if tier < 2:
        hood_head(m, bob, robe, trim=("brass" if tier == 0 else "gold"), glow=(tier == 1), peak=True)
        if tier == 1:
            halo(m, (-0.12, 2.04 + bob, 0), 0.22, "cyan_g", 10, 0.028)
    else:
        hair(m, bob, hair_m, style="long", glow_eyes=True)
        crown(m, (0.02, 1.92 + bob, 0), "gold_g", 5, 0.155, 0.22)
        halo(m, (-0.13, 2.13 + bob, 0), 0.33, "cyan_g", 18, 0.036)
        halo(m, (-0.13, 2.13 + bob, 0), 0.25, "gold", 6, 0.05)
        for s in (-1, 1):
            wing(m, s, 1.14, ["emerald", "teal", "white", "violet"], glow="emerald_g", base=(-0.14, 1.36 + bob, 0.13))
    # spirit lantern staff
    base = (0.4, 0.28, 0.5)
    if tier == 0:
        staff(m, base, (0.36, 1.88 + bob, 0.47), "wood", 0.04, ("brass",))
        c0 = V(0.36, 2.0 + bob, 0.47)
        for k in range(4):
            a = math.pi * k / 2
            cap(m, tuple(c0 + V(-0.02, 0.1, 0)), tuple(c0 + V(0.11 * math.cos(a) - 0.02, 0.3, 0.11 * math.sin(a))), 0.02, 0.012, "brass", 0.0)
        sph(m, tuple(c0 + V(0, 0.2, 0)), 0.09, orb)
        ring(m, tuple(c0 + V(0, 0.2, 0)), 0.14, "brass", 8, 0.025, normal=(0.3, 0.15, 0.9))
    elif tier == 1:
        staff(m, base, (0.36, 1.84 + bob, 0.47), "steel_dark", 0.042, ("gold",))
        c0 = V(0.36, 2.06 + bob, 0.47)
        sph(m, tuple(c0), 0.13, orb)
        sph(m, tuple(c0), 0.07, "cyan_g")
        ring(m, tuple(c0), 0.22, "gold_g", 12, 0.03, normal=(0.3, 0.2, 0.9))
        for s in (-1, 1):
            cap(m, tuple(c0 + V(-0.02, 0.12, 0)), tuple(c0 + V(-0.04, 0.36 + 0.04 * s, 0.12 * s)), 0.028, 0.01, "gold", 0.0)
    else:
        staff(m, base, (0.36, 1.78 + bob, 0.47), "gold", 0.05, ("white_g",))
        c0 = V(0.36, 2.09 + bob, 0.47)
        sph(m, tuple(c0), 0.15, orb)
        sph(m, tuple(c0), 0.09, "emerald_g")
        ring(m, tuple(c0), 0.3, "gold_g", 18, 0.036, normal=(0.32, 0.22, 0.9))
        ring(m, tuple(c0), 0.2, "cyan_g", 12, 0.028, normal=(0.2, 0.35, 0.9))
        for s in (-1, 1):
            cap(m, tuple(c0 + V(-0.02, 0.14, 0)), tuple(c0 + V(-0.05, 0.46 + 0.05 * s, 0.15 * s)), 0.03, 0.008, "gold_g", 0.0)
    if tier == 1:
        cape(m, "violet", "gold", width=0.32, sway=stride * 0.3)
    elif tier == 2:
        cape(m, "white", "gold", width=0.34, sway=stride * 0.3)
    # floating spirit wisps
    wisps = {
        0: [(-0.42, 1.9, 0.26, "cyan_g"), (0.5, 1.64, -0.28, "teal")],
        1: [(-0.5, 2.02, 0.22, "cyan_g"), (0.56, 1.78, -0.28, "violet_g"), (-0.42, 1.56, -0.3, "teal")],
        2: [(-0.52, 2.14, 0.22, "emerald_g"), (0.58, 1.82, -0.28, "cyan_g"), (-0.42, 1.58, -0.3, "violet_g"), (0.24, 2.46, 0.06, "gold_g")],
    }[tier]
    for i, (ox, oy, oz, mt) in enumerate(wisps):
        yy = oy + bob + (0.04 if (fr == 1 and i % 2 == 0) or (fr == 2 and i % 2 == 1) else -0.02)
        sph(m, (ox, yy, oz), 0.052 if tier < 2 else 0.06, mt)
        if tier >= 1:
            ring(m, (ox, yy, oz), 0.085, "gold" if tier == 2 else "brass", 6, 0.012, normal=(0.3, 0.5, 0.6))
    return m


# ------------------------------------------------------------------ 9. Novice line (four forms)
def build_novice(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        torso, chest, leg, boot, trim, hair_m, scarf = "white", "leather", "leather", "leather", "brass", "hair", "red"
    elif tier == 1:
        torso, chest, leg, boot, trim, hair_m, scarf = "teal", "leather", "leather", "leather", "brass", "hair", "red"
    elif tier == 2:
        torso, chest, leg, boot, trim, hair_m, scarf = "steel", "violet", "steel_dark", "leather", "gold", "hair", "cyan"
    else:
        torso, chest, leg, boot, trim, hair_m, scarf = "white", "gold", "white", "gold", "gold", "hair", "cyan"
    c = dict(leg=leg, boot=boot, torso=torso, chest=chest, accent=trim, belt="leather" if tier < 3 else "gold",
             buckle="gold_g" if tier >= 2 else "brass", emblem="cyan_g",
             greave=("steel" if tier == 2 else ("gold" if tier == 3 else None)))
    body(m, c, bob, stride)
    # scarf around the neck
    ell(m, (0.03, 1.41 + bob, 0), (0.19, 0.055, 0.255), scarf, 0.02)
    if tier == 1:
        cape(m, "teal", "brass", width=0.24, sway=stride * 0.25)
    elif tier == 2:
        cape(m, "violet", "gold", width=0.3, sway=stride * 0.28)
        pauldron(m, 1, "steel", "gold", 0.85, bob)
    elif tier == 3:
        cape(m, "red", "gold", width=0.36, sway=stride * 0.3)
        for s in (-1, 1):
            pauldron(m, s, "gold", "gold_g", 1.02, bob, spikes=True)
    S_l, S_r = (0, 1.36 + bob, 0.27), (0, 1.36 + bob, -0.27)
    upper = ("white" if tier == 0 else "leather") if tier < 2 else ("steel" if tier == 2 else "gold")
    fore = "skin" if tier == 0 else ("leather" if tier == 1 else ("steel" if tier == 2 else "white"))
    glove = "leather" if tier < 3 else "gold"
    Hw = arm(m, S_l, (0.38, 1.03 + bob, 0.44), upper, fore, glove, (0.4, -0.3, 0.9),
             bracelet=(trim if tier >= 1 else None), scale=0.95)
    Ho = arm(m, S_r, (0.28, 1.06 + bob, -0.42), upper, fore, glove, (0.4, -0.3, -0.9),
             bracelet=(trim if tier >= 1 else None), scale=0.95)
    if tier == 0:
        hair(m, bob, hair_m, style="short")
        ell(m, (0.02, 1.755 + bob, 0), (0.185, 0.03, 0.185), "red", 0.0)
    elif tier == 1:
        hair(m, bob, hair_m, style="tail")
        cap(m, (0.0, 1.86 + bob, 0.12), (-0.2, 2.12 + bob, 0.24), 0.04, 0.01, "cyan", 0.0)
    elif tier == 2:
        hair(m, bob, hair_m, style="short", glow_eyes=True)
        ell(m, (0.1, 1.86 + bob, 0), (0.09, 0.045, 0.17), "brass", 0.0)
        for z in (-0.07, 0.07):
            ell(m, (0.17, 1.86 + bob, z), (0.03, 0.045, 0.045), "cyan_g", 0.0)
    else:
        hair(m, bob, hair_m, style="spiky", glow_eyes=True)
        crown(m, (0.02, 1.92 + bob, 0), "gold_g", 5, 0.155, 0.2)
        halo(m, (-0.13, 2.12 + bob, 0), 0.32, "gold_g", 18, 0.036)
        for s in (-1, 1):
            wing(m, s, 1.05, ["gold", "white", "cyan", "red"], glow="gold_g", base=(-0.14, 1.36 + bob, 0.13))
    d = nrm((0.28, 0.88, 0.28))
    if tier == 0:
        blade(m, Hw, d, 0.5, 0.07, "wood", "brass", "brass", "leather")
    elif tier == 1:
        blade(m, Hw, d, 0.72, 0.085, "steel", "ice", "gold", "leather")
    elif tier == 2:
        blade(m, Hw, d, 0.9, 0.1, "steel", "cyan_g", "gold", "leather", core="cyan_g")
    else:
        blade(m, Hw, d, 1.02, 0.115, "white", "gold_g", "gold_g", "gold", core="cyan_g")
    n = nrm((0.5, 0.05, 0.86))
    sc = Ho + n * 0.07 + V(0, 0.03, 0)
    if tier == 0:
        shield(m, sc, n, 0.22, 0.25, "wood", "leather", "brass")
    elif tier == 1:
        shield(m, sc, n, 0.27, 0.31, "teal", "brass", "gold", "brass")
    elif tier == 2:
        shield(m, sc, n, 0.32, 0.37, "steel", "gold", "cyan_g", "gold")
    else:
        shield(m, sc, n, 0.37, 0.43, "white", "gold_g", "cyan_g", "gold_g")
    if tier >= 2:
        stars = {
            2: [(-0.42, 1.7, 0.28, "cyan_g"), (0.54, 1.86, -0.28, "gold_g")],
            3: [(-0.48, 1.8, 0.3, "gold_g"), (0.58, 1.9, -0.28, "cyan_g"), (0.26, 2.46, 0.06, "gold_g"),
                (-0.3, 2.36, -0.12, "red_g")],
        }[tier]
        for i, (ox, oy, oz, mt) in enumerate(stars):
            yy = oy + bob + (0.04 if (fr == 1 and i % 2 == 0) or (fr == 2 and i % 2 == 1) else -0.02)
            sph(m, (ox, yy, oz), 0.052, mt)
    return m


# ------------------------------------------------------------------ 10. Necromancer line
def build_necromancer(tier, fr):
    bob, stride = pose(fr)
    m = Model()
    if tier == 0:
        robe, panel, hem, trim, glow, orb, cloak, bone = "void", "violet", "violet", "brass", "violet_g", "violet_g", "ink", "white"
    elif tier == 1:
        robe, panel, hem, trim, glow, orb, cloak, bone = "violet", "ink", "void", "gold", "emerald_g", "emerald_g", "ink", "white"
    else:
        robe, panel, hem, trim, glow, orb, cloak, bone = "ink", "white", "violet", "gold", "emerald_g", "emerald_g", "violet", "white_g"
    c = dict(robe=True, leg=robe, boot="leather" if tier < 2 else "gold", skirt=robe, torso=robe, chest=panel,
             accent=trim, hem=hem, tabard=panel, belt="leather" if tier < 2 else "gold",
             buckle=trim if tier < 2 else "gold_g", emblem=glow)
    body(m, c, bob, stride)
    # mantle of grave-bone across the shoulders
    ell(m, (0.02, 1.41 + bob, 0), (0.24, 0.07, 0.37), panel if tier < 2 else "white", 0.03)
    for s in (-1, 1):
        if tier == 0:
            ell(m, (0.0, 1.39 + bob, 0.28 * s), (0.1, 0.085, 0.09), cloak, 0.02)
        elif tier == 1:
            pauldron(m, s, "white", "gold", 0.9, bob)
        else:
            pauldron(m, s, "white_g", "gold", 1.06, bob, spikes=True)
    S_l, S_r = (0, 1.36 + bob, 0.27), (0, 1.36 + bob, -0.27)
    arm(m, S_l, (0.38, 1.04 + bob, 0.44), robe, cloak if tier < 2 else "ink",
        "leather" if tier < 2 else "gold", (0.4, -0.35, 0.9), bracelet=trim, scale=0.92)
    arm(m, S_r, (0.34, 1.12 + bob, -0.4), robe, cloak if tier < 2 else "ink",
        "leather" if tier < 2 else "gold", (0.4, -0.3, -0.9), bracelet=trim, scale=0.92)
    if tier == 0:
        hood_head(m, bob, "void", trim="brass", glow=True, peak=True)
    elif tier == 1:
        hood_head(m, bob, "violet", trim="gold", glow=True, peak=True)
        crown(m, (0.02, 1.94 + bob, 0), "white", 4, 0.15, 0.17)
    else:
        hood_head(m, bob, "ink", trim="gold", glow=True, peak=True)
        crown(m, (0.02, 1.95 + bob, 0), "white_g", 7, 0.17, 0.26)
        halo(m, (-0.13, 2.16 + bob, 0), 0.34, "emerald_g", 18, 0.036)
        halo(m, (-0.13, 2.16 + bob, 0), 0.24, "violet_g", 10, 0.04)
        for s in (-1, 1):
            wing(m, s, 1.1, ["white", "ink", "violet", "white"], glow="emerald_g", base=(-0.14, 1.36 + bob, 0.13))
    cape(m, cloak, trim, width=0.3 + 0.02 * tier, sway=stride * 0.3)
    # skull-topped grave staff
    base = (0.4, 0.28, 0.5)
    if tier == 0:
        staff(m, base, (0.36, 1.86 + bob, 0.47), "wood", 0.04, ("brass",))
        c0 = V(0.36, 2.02 + bob, 0.47)
        sph(m, tuple(c0), 0.1, bone)
        sph(m, tuple(c0 + V(0.08, -0.01, 0.03)), 0.05, orb)
        ring(m, tuple(c0), 0.15, "brass", 8, 0.025, normal=(0.3, 0.15, 0.9))
    elif tier == 1:
        staff(m, base, (0.36, 1.82 + bob, 0.47), "steel_dark", 0.042, ("gold",))
        c0 = V(0.36, 2.08 + bob, 0.47)
        sph(m, tuple(c0), 0.14, bone)
        sph(m, tuple(c0 + V(0.09, -0.02, 0.05)), 0.04, orb)
        for s in (-1, 1):
            cap(m, tuple(c0 + V(-0.02, 0.1, 0.08 * s)), tuple(c0 + V(-0.06, 0.36 + 0.04 * s, 0.16 * s)), 0.028, 0.01, "white", 0.0)
        ring(m, tuple(c0), 0.23, "gold", 12, 0.028, normal=(0.3, 0.2, 0.9))
    else:
        staff(m, base, (0.36, 1.78 + bob, 0.47), "gold", 0.05, ("white_g",))
        c0 = V(0.36, 2.1 + bob, 0.47)
        sph(m, tuple(c0), 0.16, bone)
        sph(m, tuple(c0 + V(0.1, -0.02, 0.05)), 0.045, orb)
        for s in (-1, 1):
            cap(m, tuple(c0 + V(-0.02, 0.12, 0.08 * s)), tuple(c0 + V(-0.06, 0.44 + 0.05 * s, 0.2 * s)), 0.03, 0.008, "white_g", 0.0)
            cap(m, tuple(c0 + V(-0.02, 0.12, 0.08 * s)), tuple(c0 + V(-0.06, 0.3 + 0.03 * s, 0.24 * s)), 0.024, 0.008, "white_g", 0.0)
        ring(m, tuple(c0), 0.3, "white_g", 18, 0.032, normal=(0.32, 0.22, 0.9))
        ring(m, tuple(c0), 0.2, "emerald_g", 12, 0.028, normal=(0.2, 0.35, 0.9))
    # floating grave wisps
    wisps = {
        0: [(-0.42, 1.9, 0.26, "violet_g"), (0.5, 1.66, -0.28, "emerald_g")],
        1: [(-0.5, 2.02, 0.22, "violet_g"), (0.56, 1.8, -0.28, "emerald_g"), (-0.42, 1.56, -0.3, "violet_g")],
        2: [(-0.52, 2.14, 0.22, "emerald_g"), (0.58, 1.84, -0.28, "violet_g"), (-0.42, 1.58, -0.3, "emerald_g"),
            (0.24, 2.5, 0.06, "violet_g")],
    }[tier]
    for i, (ox, oy, oz, mt) in enumerate(wisps):
        yy = oy + bob + (0.04 if (fr == 1 and i % 2 == 0) or (fr == 2 and i % 2 == 1) else -0.02)
        sph(m, (ox, yy, oz), 0.05 if tier < 2 else 0.06, mt)
        if tier >= 1:
            ring(m, (ox, yy, oz), 0.08, "gold" if tier == 2 else "brass", 6, 0.012, normal=(0.3, 0.5, 0.6))
    return m


BUILDERS = [build_vanguard, build_gearmancer, build_starweaver, build_medic, build_nightblade, build_ranger,
            build_stormcaller, build_runeguard, build_soulbinder, build_novice, build_necromancer]
CLASS_IDS = ["vanguard", "gearmancer", "starweaver", "medic", "nightblade", "ranger", "stormcaller", "runeguard",
             "soulbinder", "novice", "necromancer"]
# Forms per class: every class has three, the Novice has four (three more evolutions).
FORMS = {"novice": 4}
NCLASSES = len(BUILDERS)
N_FORMS = [FORMS.get(cid, 3) for cid in CLASS_IDS]
TOTAL_FORMS = sum(N_FORMS)


def main():
    sheet = Image.new("RGBA", (SIZE * TOTAL_FORMS, SIZE * 3), (0, 0, 0, 0))
    edge_hits = []
    start = 0
    for ci, builder in enumerate(BUILDERS):
        cid = CLASS_IDS[ci]
        for tier in range(N_FORMS[ci]):
            f = start + tier
            for fr in range(3):
                cache = PREVIEW / "cache_heroes" / f"{cid}_{tier}_{fr}.png"
                cache.parent.mkdir(parents=True, exist_ok=True)
                if cache.exists():
                    cell = Image.open(cache).convert("RGBA")
                    rgba = np.asarray(cell)
                else:
                    rgba = render_rgba(builder(tier, fr), CAM, SIZE, SS, shadow_alpha=125)
                    Image.fromarray(rgba).save(cache)
                a = rgba[..., 3]
                if a[0, :].any() or a[-1, :].any() or a[:, 0].any() or a[:, -1].any():
                    edge_hits.append((cid, tier, fr))
                sheet.alpha_composite(Image.fromarray(rgba), (f * SIZE, fr * SIZE))
            print(f"rendered {cid} tier {tier + 1}", flush=True)
        start += N_FORMS[ci]
    sheet.save(ASSETS / "heroes.png")
    # previews: every idle form (one column per class, one row per tier), and the three frames for the final forms
    max_forms = max(N_FORMS)
    idle = Image.new("RGBA", (SIZE * NCLASSES, SIZE * max_forms), (0, 0, 0, 0))
    start = 0
    for ci in range(NCLASSES):
        for tier in range(N_FORMS[ci]):
            f = start + tier
            idle.alpha_composite(sheet.crop((f * SIZE, 0, (f + 1) * SIZE, SIZE)), (ci * SIZE, tier * SIZE))
        start += N_FORMS[ci]
    save_preview(idle, "heroes_forms.png", zoom=2)
    rows = []
    start = 0
    for ci in range(NCLASSES):
        strip = Image.new("RGBA", (SIZE * 3, SIZE), (0, 0, 0, 0))
        f = start + N_FORMS[ci] - 1
        for fr in range(3):
            strip.alpha_composite(sheet.crop((f * SIZE, fr * SIZE, (f + 1) * SIZE, (fr + 1) * SIZE)), (fr * SIZE, 0))
        rows.append(strip)
        start += N_FORMS[ci]
    anim = Image.new("RGBA", (SIZE * 3, SIZE * NCLASSES), (0, 0, 0, 0))
    for i, strip in enumerate(rows):
        anim.alpha_composite(strip, (0, i * SIZE))
    save_preview(anim, "heroes_final_frames.png", zoom=2)
    print("edge clipping:", edge_hits)
    print("saved", ASSETS / "heroes.png", sheet.size, f"forms={TOTAL_FORMS}")


if __name__ == "__main__":
    main()
