#!/usr/bin/env python3
"""Accessories, treats, boxes and interface icons, drawn with the engine of tools/pixelart.py.

    python3 tools/art.py                       everything, then run tools/sprites.py
    python3 tools/art.py items/cap ui/home     only these
    python3 tools/art.py --preview out.png 4   enlarged contact sheet, writes nothing else

Each function draws one picture; the frame is cut to the drawing. Accessories are drawn around the point where they
attach: (0, 0) of the character's frame for the kid, the head/neck/back point of the pet for the pets. That point goes
to art/anchors.json. To retouch by hand, open the picture in the Pixel Studio; running this script draws it anew."""
import json
import math
import os
import sys

from PIL import Image, ImageDraw

from pixelart import Art, mix, rgb, save_indexed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art')
INK = '#2E1D29'
SOFT = (-0.36, -0.52, 0.775)
R = {
    'red': ['#FF9C86', '#F2604F', '#D63B3F', '#9E2A3C'], 'pink': ['#FFC4D8', '#FF8FB4', '#EE5F93', '#B93D74'],
    'orange': ['#FFD08A', '#FFA648', '#F07F2C', '#B85424'], 'gold': ['#FFF3B0', '#FFD84F', '#F5B02E', '#BF7A1E'],
    'green': ['#C4F08C', '#83CF55', '#4BA346', '#2E7442'], 'teal': ['#A9F0E0', '#5CCDB9', '#2FA399', '#1E7078'],
    'blue': ['#B5E4FF', '#6BB9F5', '#3F86DC', '#2C5AA8'], 'purple': ['#E0C4FF', '#B78AF0', '#8C5AD0', '#5E3A9C'],
    'brown': ['#E8BC8A', '#C08A56', '#96633A', '#684028'], 'gray': ['#F4F6FA', '#CBD2E0', '#98A2B8', '#667088'],
    'white': ['#FFFFFF', '#FFFFFF', '#EEE6E0', '#C3B6BE'], 'dark': ['#7A6A80', '#54465E', '#3A2E46', '#261C30'],
    'cream': ['#FFF8E8', '#FBE8C8', '#E8C99C', '#BF9868'], 'straw': ['#FFF0B8', '#F7D57E', '#DDAA50', '#A87738'],
    'skin': ['#FFE8CC', '#FFD3A6', '#EFB283', '#C08058'],
}
HOLE = (0, 255, 255)  # painted with this color, it ends up transparent
ART = {}


def art(name, w=16, h=16, ox=0, oy=0, outline=True):
    """Registers a drawing. (ox, oy) = where the point (0, 0) of the drawing falls on its canvas. outline: True, False or a color."""
    def deco(fn):
        def make():
            a = Art(w, h)
            a.T = lambda x, y: (x + ox, y + oy)
            fn(a)
            if outline:
                a.outline(INK if outline is True else outline)
            a.px = {q: c for q, c in a.px.items() if c != HOLE}
            xs, ys = [x for x, _ in a.px], [y for _, y in a.px]
            box = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
            return a.image().crop(box), (ox - box[0], oy - box[1])
        make.holds = bool(ox)  # it attaches to a character
        ART[name] = make
        return fn
    return deco


def fill(a, shape, ramp, line=None, ball=None, levels=(0.965, 0.74, 0.14), **kw):
    """A layer with the soft light; ball in the space of the drawing."""
    if ball:
        ball = a.T(ball[0], ball[1]) + ball[2:]
    return a.layer(shape, R.get(ramp, ramp) if isinstance(ramp, str) else ramp, line=line, ball=ball, levels=levels, light=kw.pop('light', SOFT), **kw)


def rect(a, x0, y0, x1, y1, r=0):
    if r:
        return a.blob([(x0 + r, y0), (x1 - r, y0), (x1, y0 + r), (x1, y1 - r), (x1 - r, y1), (x0 + r, y1), (x0, y1 - r), (x0, y0 + r)], 4)
    return a.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


def star_shape(a, cx, cy, r, k=0.52, turn=-90, n=5):
    return a.poly([(cx + math.cos(math.radians(turn + i * 180 / n)) * r * (1 if i % 2 == 0 else k), cy + math.sin(math.radians(turn + i * 180 / n)) * r * (1 if i % 2 == 0 else k)) for i in range(2 * n)])


def flower(a, x, y, ramp, core='#FFD84F'):
    for dx, dy in ((-1.5, -0.5), (1.5, -0.5), (0, -1.8), (-0.9, 1.3), (0.9, 1.3)):
        fill(a, a.ell(x + dx, y + dy, 1.4), R[ramp][1])
    a.dot(*[round(v - 0.5) for v in a.T(x, y)], core)


# ================================================================ kid accessories, in the character's 40 x 44 frame
KID = dict(w=68, h=68, ox=14, oy=16)


@art('items/bow', **KID)
def bow(a):
    for s in (-1, 1):
        fill(a, a.blob([(28, 6), (28 + s * 4, 2.2), (28 + s * 7.4, 1.6), (28 + s * 7.6, 6.4), (28 + s * 7, 10.4), (28 + s * 4, 9.4)]), 'pink', line=R['pink'][3])
        a.stamp(['w'], *[round(v) for v in a.T(28 + s * 5 - 0.5, 4)], {'w': '#FFFFFF'})
        a.stamp(['w'], *[round(v) for v in a.T(28 + s * 4 - 0.5, 7)], {'w': '#FFFFFF'})
    fill(a, a.ell(28, 6, 2.2, 2.6), 'pink', line=R['pink'][3])


@art('items/cap', **KID)
def cap(a):
    dome = fill(a, a.blob([(7.4, 9.6), (8.6, 4.4), (13, 0.8), (20, -0.4), (27, 0.8), (31.4, 4.4), (32.6, 9.6), (20, 10.8)]), 'blue', ball=(18, 6.6, 14, 9))
    for x0, x1 in ((15, 14), (25, 26)):
        fill(a, a.limb([(x0 + (20 - x0) * 0.4, 0), (x0, 4), (x1, 10)], 0.4), R['blue'][3], inside=dome)
    fill(a, star_shape(a, 20, 5.4, 3.6), 'gold', line=R['blue'][3])
    fill(a, a.blob([(18, 8.8), (30, 8.2), (39, 9.4), (40, 12), (33, 12.6), (24, 12), (17, 11.4)]), 'blue', line=R['blue'][3], ball=(27, 8.6, 14, 4.6))
    fill(a, a.ell(20, -0.8, 1.7, 1), 'gold', line=R['blue'][3])


def straw(a, hat):
    brim = fill(a, a.ell(20, 8.8, 18, 3.8), hat, ball=(18, 7.6, 19, 5))
    for x in range(4, 38, 4):
        fill(a, a.limb([(x, 9.4), (x + 1.4, 11)], 0.35), hat[3], inside=brim)
    crown = fill(a, a.blob([(9.6, 8.6), (10.6, 1), (14, -3.4), (20, -4.6), (26, -3.4), (29.4, 1), (30.4, 8.6), (20, 9.8)]), hat, line=hat[3], ball=(18.4, 2.6, 12.4, 8.4))
    for y in (-2.4, 0.6):
        for x in range(12, 30, 4):
            fill(a, a.limb([(x + y % 2, y), (x + 1.6 + y % 2, y)], 0.35), hat[3], inside=crown)
    return crown, brim


@art('items/straw_hat', **KID)
def straw_hat(a):
    crown, _ = straw(a, R['straw'])
    fill(a, a.poly([(8, 4), (20, 5.4), (32, 4), (32, 7.4), (20, 8.8), (8, 7.4)]), 'red', inside=crown, ball=(18, 4, 13, 6))
    flower(a, 27, 5.6, 'white')


@art('items/country_hat', **KID)
def country_hat(a):
    hat = ['#FCE3A4', '#EBC36C', '#C9954A', '#935F33']
    crown, brim = straw(a, hat)
    fill(a, a.poly([(8, 4.4), (20, 5.8), (32, 4.4), (32, 7.4), (20, 8.8), (8, 7.4)]), 'teal', inside=crown, ball=(18, 4, 13, 6))
    fill(a, rect(a, 12.6, -1, 17, 3.4), 'red', line='#FFF3D6', inside=crown)
    fill(a, rect(a, 23.4, -2.4, 27, 1.4), 'blue', line='#FFF3D6', inside=crown)
    for x, d in ((2, -1), (5, 1), (9, 2), (15, 2), (25, 2), (31, 2), (35, 1), (38, -1)):  # frayed edge
        fill(a, a.limb([(x, 9.4 + d), (x + (-0.8 if x < 20 else 0.8), 11.4 + d * 0.6)], 0.7), hat[1])


@art('items/sunglasses', **KID)
def sunglasses(a):
    fill(a, a.limb([(8.6, 15.4), (31.4, 15.4)], 0.7), 'dark')
    for x in (14.6, 25.4):
        lens = fill(a, a.ell(x, 17.2, 4.6, 3.5, power=2.8), ['#C9A7FF', '#8C6BE0', '#5A4AB0', '#3A2E78'], ball=(x - 1, 16, 5.4, 5))
        fill(a, a.limb([(x - 2.6, 18), (x - 0.4, 15.4)], 0.5), '#E8DCFF', inside=lens)


@art('items/flower_crown', **KID)
def flower_crown(a):
    pts = [(8, 9.4), (13, 6.2), (20, 5), (27, 6.2), (32, 9.4)]
    fill(a, a.limb(pts, 1.6), 'green')
    for x, y in ((10.4, 5.6), (16.6, 2.6), (23.4, 2.6), (29.6, 5.6)):
        fill(a, a.ell(x, y, 2, 1.3, 30), 'green')
    for (x, y), c in zip([(8.6, 9), (14, 6), (20, 4.8), (26, 6), (31.4, 9)], ('pink', 'gold', 'white', 'purple', 'red')):
        flower(a, x, y, c, '#FFF3B0' if c == 'gold' else '#F5B02E')


@art('items/hero_cape', **KID)
def hero_cape(a):
    skin = fill(a, a.blob([(13, 23.6), (27, 23.6), (31, 30), (35, 38), (36.4, 42), (28, 41), (20, 42.4), (12, 41), (3.6, 42), (5, 38), (9, 30)]), 'red', ball=(17, 30, 17, 16))
    for x0, x1 in ((10, 7.6), (15, 14), (25, 26), (30, 32.4)):
        fill(a, a.limb([(x0, 31), (x1, 41)], 0.6), R['red'][3], inside=skin)
    fill(a, a.limb([(12.6, 24.6), (20, 26), (27.4, 24.6)], 1.2), 'gold', line=R['red'][3])


@art('items/royal_tiara', **KID)
def royal_tiara(a):
    band = a.poly([(10, 7.6), (10, -0.6), (14.6, 3.4), (20, -3.4), (25.4, 3.4), (30, -0.6), (30, 7.6), (20, 9)])
    fill(a, band, 'gold', ball=(18, 3, 11.4, 7))
    fill(a, a.limb([(10, 7), (20, 8.2), (30, 7)], 0.8), R['gold'][3])
    for x, y, c in ((20, 3.8, 'pink'), (14, 5.2, 'blue'), (26, 5.2, 'blue')):
        fill(a, a.ell(x, y, 1.6 if c == 'blue' else 2), c, line=R['gold'][3])
    for x, y in ((10, -1), (20, -4), (30, -1)):
        fill(a, a.ell(x, y, 1.5), 'white', line=R['gold'][3])


@art('items/santa_hat', **KID)
def santa_hat(a):
    skin = fill(a, a.blob([(8.6, 7), (10.4, 0), (16, -5.6), (23, -6.4), (30, -2), (35.6, 5), (36.4, 9), (32.6, 8), (30, 6.4), (31.4, 8), (20, 9)]), 'red', ball=(18, 1.6, 15, 10.6))
    fill(a, a.limb([(27.4, -1.4), (30.4, 3), (32, 7)], 0.6), R['red'][3], inside=skin)
    for i in range(7):
        x = 8.4 + i * 3.9
        fill(a, a.ell(x, 8.6 - 1.6 * math.sin(math.pi * i / 6) + 0.6, 2.8, 2.5), 'white', ball=(19, 7, 14, 5))
    fill(a, a.ell(35.4, 9.8, 3.2, 3.1), 'white', line=R['white'][3])


@art('items/propeller_cap', **KID)
def propeller_cap(a):
    dome = a.blob([(8, 9.8), (9, 4.4), (13.4, 1), (20, -0.2), (26.6, 1), (31, 4.4), (32, 9.8), (20, 11)])
    skin = fill(a, dome, 'red', ball=(18, 6.6, 13.6, 9))
    fill(a, a.poly([(20, -1), (28, 0), (24, 12), (16, 12), (12, 0)]), 'gold', inside=skin, ball=(18, 6.6, 13.6, 9))
    fill(a, a.poly([(20, -1), (22, 12), (18, 12)]) | a.poly([(28.4, 0), (36, 12), (28, 12)]), 'blue', inside=skin, ball=(18, 6.6, 13.6, 9))
    fill(a, a.limb([(7.6, 9.8), (20, 11.2), (32.4, 9.8)], 1.1), 'teal', line=R['teal'][3])
    fill(a, a.limb([(20, 0), (20, -4)], 0.7), 'gray')
    fill(a, a.ell(13.6, -4.8, 5.4, 1.7, -6), 'green', ball=(11, -6, 7, 3))
    fill(a, a.ell(26.4, -4.8, 5.4, 1.7, 6), 'orange', ball=(24, -6, 7, 3))
    fill(a, a.ell(20, -4.8, 1.7), 'gold', line=INK)


# ================================================================ pet accessories, around the point where they attach
PETACC = dict(w=72, h=64, ox=36, oy=34)


@art('items/orange', **PETACC)
def orange(a):
    """Capi's own orange, on her head while she wears no hat."""
    fill(a, a.ell(0, -4, 5, 4.7), 'orange', ball=(-0.6, -4.4, 5.6, 5.4))
    fill(a, a.blob([(0, -8.4), (3, -11), (6.4, -10.4), (4, -8)]), 'green', line=R['green'][3])
    fill(a, a.limb([(0, -8), (0, -9.6)], 0.5), R['brown'][3])


@art('items/party_hat', **PETACC)
def party_hat(a):
    cone = fill(a, a.poly([(-6.4, 0.6), (-1, -14), (1, -14), (6.4, 0.6), (0, 1.8)]), 'blue', ball=(-1.4, -5, 6.6, 10))
    for y in (-2, -7.6, -13):
        fill(a, a.poly([(-9, y), (9, y - 4.4), (9, y - 1.8), (-9, y + 2.6)]), 'pink', inside=cone, ball=(-1.4, -5, 6.6, 10))
    fill(a, a.limb([(-6.4, 0.8), (0, 2), (6.4, 0.8)], 1.0), 'gold', line=None)
    for dx, dy in ((-1.6, 0), (1.6, 0), (0, -1.6), (0, 1.2), (0, 0)):
        fill(a, a.ell(dx, -14.6 + dy, 1.6), 'gold')


@art('items/wool_beanie', **PETACC)
def wool_beanie(a):
    dome = fill(a, a.blob([(-9.4, 0), (-9, -6), (-5, -10.4), (1, -11.6), (7, -9.6), (10, -5), (10.4, 0)]), 'pink', ball=(-1, -4, 11, 8.6))
    for x in range(-8, 11, 3):
        fill(a, a.limb([(x * 0.6, -11), (x, -3)], 0.4), R['pink'][3], inside=dome)
    fill(a, a.limb([(-9, -0.6), (0.6, 1), (10, -0.6)], 2.0), 'white', line=R['pink'][3], ball=(-1, -1.4, 12, 3.4))
    for x in range(-8, 11, 3):
        a.dot(*[round(v) for v in a.T(x, 0.6)], R['white'][3])
    for dx, dy in ((-2, 0), (2, 0), (0, -1.8), (0, 1), (0, 0)):
        fill(a, a.ell(1 + dx, -13 + dy, 2.2), 'white', ball=(0, -14, 4.6, 4.4))


@art('items/sailor_hat', **PETACC)
def sailor_hat(a):
    fill(a, a.blob([(-6, -2), (-6.4, -6.4), (-3, -8.6), (2, -8.8), (6.4, -6.6), (6, -2)]), 'white', ball=(-1.4, -5, 8, 5))
    fill(a, a.blob([(-9, -4.4), (-4, -3), (4, -3), (9, -4.4), (8, 0.6), (0, 2), (-8, 0.6)]), 'white', line=R['blue'][3], ball=(-2, -3, 10, 4.6))
    fill(a, a.limb([(-8, -0.6), (0, 0.8), (8, -0.6)], 0.8), 'blue')
    fill(a, a.limb([(6, -7.6), (9.4, -7), (10.6, -3.4)], 0.8, 0.5), 'blue')


@art('items/nightcap', **PETACC)
def nightcap(a):
    skin = fill(a, a.blob([(-10, -0.4), (-8, -7), (-2, -11.4), (5, -11), (11, -6), (15, 1), (16, 5), (12.4, 4), (10, 0)]), 'blue', ball=(-1.6, -5, 14, 9))
    for x, y in ((-5, -5), (1, -8), (3, -3), (8, -5), (11.4, 0)):
        fill(a, star_shape(a, x, y, 1.6, 0.5), '#FFF3B0', inside=skin)
    fill(a, a.limb([(-9.6, 0), (0, 1.6), (10, 0)], 1.8), 'white', line=R['blue'][3], ball=(-1, -0.6, 12, 3.2))
    fill(a, a.ell(15.4, 6, 2.6), 'gold', line=R['gold'][3])


@art('items/leaf_crown', **PETACC)
def leaf_crown(a):
    for i, x in enumerate((-11, -7.4, -3.8, 0, 3.8, 7.4, 11)):
        y = 1.6 - math.cos(x / 11 * 1.3) * 3.4
        fill(a, a.blob([(x - 2, y), (x - 0.6, y - 4.6), (x + 0.8, y - 5.4), (x + 2.2, y - 2), (x + 1, y + 1.4)]), 'green' if i % 2 else 'teal', line=R['green'][3])
    fill(a, a.limb([(-11.4, 1.8), (-5, -0.6), (0, -1.4), (5, -0.6), (11.4, 1.8)], 0.8), 'brown')
    flower(a, -5.4, -1.2, 'pink')
    flower(a, 5.4, -1.2, 'red')
    flower(a, 0, -2.4, 'white')


NECK = [(-11, -3.4), (-6, 0.6), (0, 1.6), (6, 0.4), (11.4, -4)]  # the curve under the chin, pets look to the left


def kerchief(a, ramp, mark):
    cloth = a.blob([(-10.4, -2.4), (-5, 0.6), (0, 1.4), (6, 0), (10.4, -3), (7, 5), (0, 11.4), (-3, 11), (-8, 4)], 6)
    skin = fill(a, cloth, ramp, ball=(-2.4, 2, 12, 10.4))
    mark(skin)
    fill(a, a.limb(NECK, 1.5), ramp, line=R[ramp][3] if isinstance(ramp, str) else ramp[3], ball=(-3, -2, 14, 6))


@art('items/yellow_kerchief', **PETACC)
def yellow_kerchief(a):
    def dots(skin):
        for x, y in ((-6, 3), (-1.6, 3.4), (2.8, 3), (-3.8, 6.4), (0.6, 6.8), (-1.6, 9.4)):
            fill(a, a.ell(x, y, 0.8), '#FFFDF0', inside=skin)
    kerchief(a, 'gold', dots)


@art('items/capi_kerchief', **PETACC)
def capi_kerchief(a):
    def hearts(skin):
        for x, y in ((-6, 3), (2, 3), (-2, 7)):
            a.stamp(['w.w', 'www', '.w.'], *[round(v) for v in a.T(x - 1.5, y - 1)], {'w': '#FFF4F8'}, skin)
    kerchief(a, 'pink', hearts)


@art('items/plaid_bandana', **PETACC)
def plaid_bandana(a):
    def plaid(skin):
        for k in range(-10, 12, 4):
            fill(a, a.poly([(k, -4), (k + 1.6, -4), (k + 1.6, 14), (k, 14)]), '#FFE9E0', inside=skin)
        for y in (3.4, 7.4):
            fill(a, a.poly([(-12, y), (12, y), (12, y + 1.4), (-12, y + 1.4)]), '#FFB9A8', inside=skin)
    kerchief(a, 'red', plaid)


@art('items/red_collar', **PETACC)
def red_collar(a):
    fill(a, a.limb(NECK, 1.9), 'red', ball=(-3, -2, 14, 6))
    for x, y in ((-7, 0.2), (3.6, 1.2), (8, -1)):
        a.dot(*[round(v) for v in a.T(x, y)], '#FFF3B0')
    fill(a, a.ell(-1.6, 5.4, 3, 3), 'gold', line=R['gold'][3])
    a.stamp(['o.o', 'ooo', '.o.'], *[round(v) for v in a.T(-3, 4)], {'o': R['gold'][3]})


@art('items/bowtie', **PETACC)
def bowtie(a):
    fill(a, a.limb(NECK, 1.1), 'dark', ball=(-3, -2, 14, 6))
    for s in (-1, 1):
        side = fill(a, a.blob([(-1.6, 3), (-1.6 + s * 4, 0), (-1.6 + s * 8, -0.8), (-1.6 + s * 8, 6.8), (-1.6 + s * 4, 6)], 6), 'blue', line=R['blue'][3])
        a.stamp(['w'], *[round(v) for v in a.T(-1.6 + s * 5 - 0.5, 2)], {'w': '#FFFFFF'}, side)
        a.stamp(['w'], *[round(v) for v in a.T(-1.6 + s * 6 - 0.5, 4)], {'w': '#FFFFFF'}, side)
    fill(a, a.ell(-1.6, 3, 2, 2.4), 'blue', line=R['blue'][3])


@art('items/golden_bell', **PETACC)
def golden_bell(a):
    fill(a, a.limb(NECK, 1.6), 'teal', ball=(-3, -2, 14, 6))
    fill(a, a.blob([(-6, 8.4), (-5.4, 4.6), (-3.4, 2.4), (0.2, 2.4), (2.2, 4.6), (2.8, 8.4), (-1.6, 9.6)]), 'gold', line=R['gold'][3], ball=(-2.6, 5, 5, 5))
    fill(a, a.limb([(-5.6, 7.4), (-1.6, 8.4), (2.4, 7.4)], 0.5), R['gold'][3])
    fill(a, a.ell(-1.6, 10, 1.3, 1.1), 'dark')


@art('items/striped_scarf', **PETACC)
def striped_scarf(a):
    for pts in ([(3, 1), (5, 7), (4.4, 12.6)],):
        tail = fill(a, a.limb(pts, 2.6), 'red', ball=(3, 6, 4, 9))
        for y in (3.4, 7.6, 11.8):
            fill(a, rect(a, -2, y, 12, y + 1.9), 'white', inside=tail)
    band = fill(a, a.limb(NECK, 2.5), 'red', line=R['red'][3], ball=(-3, -2, 14, 6))
    for x in (-8, -3, 2, 7):
        fill(a, a.poly([(x, -8), (x + 2, -8), (x + 2.6, 8), (x + 0.6, 8)]), 'white', inside=band)


@art('items/duck_float', w=72, h=64, ox=36, oy=34)
def duck_float(a):
    ring = fill(a, a.ell(3, 6.4, 19, 5.6, power=2.2) - a.ell(3, 2.8, 14.6, 3.2), 'gold', ball=(0, 3.4, 21, 8))
    for x in (-8, -1, 6, 13, 19):
        fill(a, a.poly([(x, 0), (x + 2.4, 0), (x + 1.6, 14), (x - 0.8, 14)]), 'orange', inside=ring)
    fill(a, a.blob([(-18, 6), (-19.6, 0), (-17, -4.4), (-12.4, -4.6), (-9.8, -1), (-11.4, 3), (-10.6, 7)]), 'gold', line=R['gold'][3], ball=(-15.4, -0.6, 6, 6.4))
    fill(a, a.ell(-20.4, -0.2, 2.6, 1.3), 'orange', line=R['orange'][3])
    a.stamp(['WK', 'KK'], *[round(v) for v in a.T(-17, -2.6)], {'K': INK, 'W': '#FFFFFF'})


@art('items/butterfly_wings', **PETACC)
def butterfly_wings(a):
    """Both wings rise from the back, over the body and clear of the head: the far one shows behind the near one."""
    dark = [R['purple'][1], R['purple'][2], R['purple'][3], '#46286F']
    fill(a, a.blob([(-1, 2), (-3.4, -8), (-1.6, -16), (4, -19), (8, -12), (5, -2)]), dark, ball=(0, -12, 9, 11))
    low = fill(a, a.blob([(0, 2), (7, -2), (13.6, 0.6), (13.4, 6), (8, 8.6), (2.4, 6.4)]), 'pink', line=R['purple'][3], ball=(6, 1, 8, 7))
    fill(a, a.ell(8.6, 3.4, 2.4, 1.7), 'white', inside=low)
    up = fill(a, a.blob([(0, 3), (0.6, -7), (6, -15.6), (13, -17), (15.6, -11), (11.4, -3), (5, 1.6)]), 'purple', line=R['purple'][3], ball=(6.4, -9.6, 9.6, 11))
    fill(a, a.ell(9.6, -10, 3, 3.6, 20), 'gold', line=R['purple'][3], inside=up)
    fill(a, a.ell(4.4, -3.4, 1.4, 1.8, 20), 'pink', inside=up)


@art('items/queen_cape', **PETACC)
def queen_cape(a):
    skin = fill(a, a.blob([(-7, -1), (0, -3), (7, -1.6), (11.6, 4), (12.6, 11.6), (9, 14.6), (2, 15.4), (-6.4, 14), (-8, 6)]), 'purple', ball=(0, 4, 13, 12))
    for x, y in ((0, 3), (5.4, 6), (-2.6, 7.6), (3, 10.4)):
        fill(a, star_shape(a, x, y, 1.9, 0.5), '#FFD84F', inside=skin)
    for x, y in ((12.4, 11.4), (9.6, 13.8), (6, 15), (2, 15.2), (-2, 14.8), (-5.8, 13.8)):
        fill(a, a.ell(x, y, 2, 1.8), 'white', ball=(2, 11, 14, 7))
        a.dot(*[round(v) for v in a.T(x, y)], '#5E3A9C')
    fill(a, a.limb([(-7.6, 13), (-8, 6), (-6.8, -0.8)], 1.2), 'gold', line=R['gold'][3])


# ================================================================ sold in the shop: what costs more looks more special
@art('items/hibiscus', **PETACC)
def hibiscus(a):
    """Beside the ear, away from the eyes."""
    for pts in ([(5, -3), (12, -4), (15, 0), (10, 1.4)], [(4, -3), (-3, -1.4), (-4.4, 2), (1, 1.6)]):
        fill(a, a.blob(pts), 'green', line=R['green'][3])
    for i in range(5):
        t = math.radians(-90 + i * 72)
        fill(a, a.ell(5 + math.cos(t) * 4, -4.4 + math.sin(t) * 3.8, 3.7, 3.2, -90 + i * 72), 'pink', line=R['pink'][3], ball=(3.4, -6, 9.4, 9))
    fill(a, a.ell(5, -4.4, 2, 1.9), 'red')
    fill(a, a.limb([(5, -4.6), (2.6, -7.4), (1.6, -9.6)], 0.7), 'gold')


@art('items/cowboy_hat', **PETACC)
def cowboy_hat(a):
    hat = R['brown']
    crown = fill(a, a.blob([(-7.6, -2), (-7.4, -9), (-4.4, -12.6), (0, -10.8), (4.4, -12.8), (7.6, -9), (7.8, -2)]), hat, ball=(-1.6, -6.6, 9, 8))
    fill(a, a.limb([(-9, -4), (0, -2.4), (9, -4)], 1.2), 'red', inside=crown)
    fill(a, a.blob([(-14, -7), (-10, -3.4), (0, -1.8), (10, -3.4), (14, -7.2), (11.6, -1), (0, 1.2), (-11.6, -1)]), hat, line=hat[3], ball=(-2, -4, 15, 5.4))
    fill(a, star_shape(a, 0, -4.6, 3.2), 'gold', line=R['gold'][3])


@art('items/bunny_ears', **PETACC)
def bunny_ears(a):
    fur = R['white']
    for ear, core in (([(-7.6, -1), (-10, -10), (-7.4, -18.4), (-4, -18), (-2.4, -9), (-3, -1)], [(-6.4, -3), (-7.8, -10), (-6.4, -15.6), (-4.8, -10), (-4.8, -3)]),
                      ([(2.4, -1), (2.6, -9), (5.6, -16), (9.6, -15.6), (14.6, -9), (12, -7.4), (8.4, -9.6), (7.4, -1)], [(4.4, -3), (4.6, -9), (6.4, -13), (7.4, -10.4), (5.8, -3)])):
        skin = fill(a, a.blob(ear), fur, line=fur[3])
        fill(a, a.blob(core), R['pink'][0], inside=skin)
    fill(a, a.limb([(-9.6, 1.4), (-5, -1), (0, -1.8), (5, -1), (9.6, 1.6)], 1.4), 'pink', line=R['pink'][3], ball=(-1, -1.4, 11, 4))


@art('items/headphones', **PETACC)
def headphones(a):
    """The cup of this side goes over the ear; the other one stays behind the head."""
    fill(a, a.limb([(-9.4, 1.4), (-6, -2.6), (0, -4.4), (6, -2.4), (9.4, 3)], 1.6), 'dark', ball=(-1.4, -2, 11, 6))
    fill(a, a.limb([(-5, -3.6), (0, -5), (5, -3.4)], 0.6), '#8CCBFA')
    fill(a, a.ell(9.4, 6.6, 3.4, 4.8), 'dark')
    cup = fill(a, a.ell(11, 6.6, 3.2, 4.4), 'teal', line=R['teal'][3], ball=(10, 5, 4, 5.4))
    fill(a, a.ell(11.2, 6.6, 1.2, 1.8), '#FFF3B0', inside=cup)


@art('items/pirate_hat', **PETACC)
def pirate_hat(a):
    felt = R['dark']
    fill(a, a.blob([(-14.6, 0.6), (-12, -5.4), (-6.4, -8), (0, -12), (6.4, -8), (12, -5.4), (14.6, 0.6), (7, -1), (0, 1.6), (-7, -1)]), 'gold', ball=(-2, -6, 15, 9))
    hat = fill(a, a.blob([(-13, -0.6), (-10.8, -4.4), (-6, -6.6), (0, -10.2), (6, -6.6), (10.8, -4.4), (13, -0.6), (6.4, -2.6), (0, 0), (-6.4, -2.6)]), felt, ball=(-2.4, -5, 13, 7))
    a.stamp(['.www.', 'wwwww', 'wkwkw', 'wwwww', '.w.w.'], *[round(v) for v in a.T(-2.5, -7.6)], {'w': '#FFFFFF', 'k': felt[3]}, hat)


@art('items/wizard_hat', **PETACC)
def wizard_hat(a):
    a.T = lambda x, y: (x + 36, y + 32.6)
    cone = fill(a, a.blob([(-7.6, 0), (-5.4, -8), (-2, -15), (4, -20.4), (11, -19), (13.4, -14.6), (8, -15.4), (6.4, -12), (7.4, -5), (8.2, 0)]), 'purple', ball=(-1.4, -8, 9.4, 13))
    fill(a, a.limb([(-8.4, -2.6), (0, -1), (8.8, -2.6)], 1.5), 'gold', inside=cone)
    for x, y, r in ((-1.6, -7.4, 2.4), (3.6, -11, 1.8), (3, -16.4, 1.5)):
        fill(a, star_shape(a, x, y, r, 0.5), '#FFE27A', inside=cone)
    fill(a, a.blob([(-14, 0.4), (-7, -1), (0, 0.2), (7, -1), (14, 0), (9, 3.4), (0, 4), (-9, 3.6)]), 'purple', line=R['purple'][3], ball=(-2, -0.4, 15, 4.4))


@art('items/gold_crown', **PETACC)
def gold_crown(a):
    a.T = lambda x, y: (x + 36, y + 33)
    fill(a, a.blob([(-7, 0), (-6.4, -7), (0, -9.4), (6.4, -7), (7, 0)]), 'red', ball=(-1.4, -5, 8, 6))
    fill(a, a.poly([(-9, 1.4), (-10.6, -8), (-5.6, -3.6), (-4.8, -10.4), (0, -4.2), (4.8, -10.4), (5.6, -3.6), (10.6, -8), (9, 1.4), (0, 3)]), 'gold', line=R['gold'][3], ball=(-2.4, -4, 11.4, 8))
    fill(a, a.limb([(-8.6, 0.6), (0, 2.2), (8.6, 0.6)], 1.3), 'gold', line=R['gold'][3], ball=(-3, -0.4, 11, 3))
    for x, y in ((-10.6, -9), (-4.8, -11.6), (4.8, -11.6), (10.6, -9)):
        fill(a, a.ell(x, y, 1.5), 'white')
    for x, y, c in ((0, -1.6, 'red'), (-5.4, -1.6, 'teal'), (5.4, -1.6, 'blue')):
        fill(a, a.ell(x, y, 1.6, 1.7), c, line=R['gold'][3])


@art('items/flower_lei', **PETACC)
def flower_lei(a):
    fill(a, a.limb([(-11, -3), (-7.6, 3), (-1.6, 6), (5, 4), (11, -3)], 1.2), 'green')
    for i, (x, y) in enumerate(((-11, -3.4), (11, -3.6), (-9, 1.6), (9, 1.2), (-5.4, 5), (5, 4.6), (-0.4, 6.6))):
        flower(a, x, y, ('pink', 'gold', 'white', 'pink', 'orange', 'white', 'pink')[i], '#EE5F93' if i in (1, 2, 5) else '#FFF3B0')


@art('items/rainbow_scarf', **PETACC)
def rainbow_scarf(a):
    hues = ('red', 'orange', 'gold', 'green', 'blue', 'purple')
    tail = fill(a, a.poly([(2.4, 1), (8, 1), (9.6, 13.4), (3.6, 14)]), 'red')
    for i in range(6):
        fill(a, rect(a, 0, 1 + i * 2.2, 14, 3.3 + i * 2.2), hues[i], inside=tail, ball=(5, 7, 5, 30))
    band = fill(a, a.limb([(-11, -2.4), (-6, 1.6), (0, 2.6), (6, 1.4), (11.4, -3)], 2.4), 'red', line=R['red'][3])
    for i in range(6):
        x = -13 + i * 4.4
        fill(a, a.poly([(x, -9), (x + 4.5, -9), (x + 5.4, 9), (x + 0.9, 9)]), hues[i], inside=band, ball=(-3, -2, 40, 5))


@art('items/star_medal', **PETACC)
def star_medal(a):
    for pts in ([(-10.6, -3.4), (-6, 1), (-1.6, 5.4)], [(11, -4), (5, 1), (-1, 5.4)]):
        fill(a, a.limb(pts, 1.9), 'blue', line=R['blue'][3], ball=(-3, -1, 14, 8))
        fill(a, a.limb(pts, 0.5), '#FFFFFF')
    fill(a, a.ell(-1.4, 9, 5, 4.9), 'gold', line=R['gold'][3], ball=(-2.6, 7.6, 5.8, 5.8))
    fill(a, star_shape(a, -1.4, 9.2, 3.7, 0.5), '#FFFDE0', line=R['gold'][3])


@art('items/pet_backpack', **PETACC)
def pet_backpack(a):
    fill(a, a.limb([(-5, -3), (-8, 3), (-6.6, 10)], 0.9), 'gold')
    a.stamp(['....DDDD....', '...D....D...', '..tttttttt..', '.tlllttttTT.', 'tllttttttttT', 'tltttttttttT', 'DDDDDyyDDDDD', 'tttttYYttttT', 'tooooooooooT', 'tollllyyyyoT', 'tolyyyyyyyoT', 'tolyyyyyyYoT', 'toyyyyyyYYoT', 'tooooooooooT', '.TTTTTTTTTT.'],
            *[round(v) for v in a.T(-5, -8)], {'l': '#FFF3B0', 't': '#5CCDB9', 'T': '#2FA399', 'D': '#1E7078', 'y': '#FFD84F', 'Y': '#F5B02E', 'o': '#1E7078'})
    for x, y in ((-3, -5), (-2, -5), (-1, -5), (-4, -4), (-3, -4), (-4, -3)):
        a.dot(*[round(v) for v in a.T(x, y)], '#A9F0E0')


@art('items/flying_cape', **PETACC)
def flying_cape(a):
    a.T = lambda x, y: (x + 38, y + 34)
    skin = fill(a, a.blob([(-9, -4), (-2, -5.4), (6, -4), (13, -7.4), (20, -7), (24, -2.4), (20.4, 1), (22.6, 6), (17, 7.4), (15.4, 12), (8, 10), (2, 11.4), (-4, 6), (-8, 1)]), 'blue', ball=(4, -4, 19, 14))
    for pts in ([(-2, -1), (8, 0.4), (21, -4)], [(-4, 2), (6, 5.4), (19, 4)]):
        fill(a, a.limb(pts, 0.5, 0.9), R['blue'][3], inside=skin)
    fill(a, star_shape(a, 8, 2.4, 4.4, 0.5), 'gold', line=R['blue'][3])
    fill(a, a.limb([(-9, -4), (-8.6, 0), (-5, 5)], 1.3), 'gold', line=R['gold'][3])


@art('items/dino_spikes', **PETACC)
def dino_spikes(a):
    """A dinosaur's back to dress: the spikes come out of a scaly strip that follows the back, so they never float."""
    for i, (x, y, k, t) in enumerate(((-3.6, -2, 0.75, -14), (1.4, -4, 1, -2), (7.4, -3.6, 1.1, 14), (12.8, 0, 0.95, 38), (15.2, 5.4, 0.75, 62))):
        c, n = math.cos(math.radians(t)), math.sin(math.radians(t))
        fill(a, a.blob([(x + (u * c - v * n) * k, y + (u * n + v * c) * k) for u, v in ((-3.6, 2), (-2.4, -4), (0.6, -8), (2.6, -4), (3.6, 2))], 6), 'orange' if i % 2 else 'gold', line=R['orange'][3])
    skin = fill(a, a.blob([(-6, 0.4), (-0.4, -3), (7.4, -2.8), (13.8, 1.6), (15.8, 7.6), (12.6, 9), (9, 5.4), (3.4, 4), (-2, 4.8), (-6, 5.6), (-7, 3)]), 'green', line=R['green'][3], ball=(2.4, -1, 14, 9))
    for x, y in ((-2.6, 1.8), (3.4, 0.6), (9.4, 2.4), (13, 5.8)):
        fill(a, a.ell(x, y, 1.5, 1.1), R['green'][3], inside=skin)


@art('items/angel_wings', **PETACC)
def angel_wings(a):
    down = ['#FFFFFF', '#FFFFFF', '#E6F3FB', '#94B4DC']
    fill(a, a.blob([(-2, 1), (-5, -9), (-3, -18), (2.6, -22), (6, -14), (4, -3)]), ['#FFFFFF', '#E6F3FB', '#C9DEF5', '#94B4DC'], ball=(-1, -13, 9, 12))
    for pts in ([(1, 0), (8, 4), (15, 3.4), (18.4, -1), (9, -3)], [(1, -1), (9, 0.4), (18, -3), (21, -9), (10, -8)], [(0, -2), (8, -4), (18, -10.4), (20, -17.6), (9, -13)]):
        fill(a, a.blob(pts), down, line=down[3])
    fill(a, a.blob([(-1.6, 1.6), (-1, -8), (4, -17), (12, -23), (18.6, -23.4), (15, -15), (8, -7), (4, 1)]), down, line=down[3], ball=(5, -13, 13, 13))
    for pts in ([(4, -3), (8, -9), (14, -17)], [(1.6, -4), (4.4, -11), (9.4, -17.6)]):
        fill(a, a.limb(pts, 0.4), down[3])
    fill(a, a.ell(0.6, 0.6, 2.4, 2.4), 'gold', line=R['gold'][3])


@art('items/rocket_pack', **PETACC)
def rocket_pack(a):
    def rocket(x, y):
        fill(a, a.blob([(x, y + 5), (x + 3, y + 8.6), (x + 1.4, y + 12.4), (x, y + 16), (x - 1.4, y + 12.4), (x - 3, y + 8.6)]), 'red', ball=(x, y + 8, 4, 8))
        fill(a, a.blob([(x, y + 5), (x + 1.7, y + 8), (x, y + 12), (x - 1.7, y + 8)]), ['#FFFFFF', '#FFF3B0', '#FFD84F', '#FFA648'])
        for s in (-1, 1):
            fill(a, a.poly([(x + s * 2.6, y - 1), (x + s * 6, y + 4), (x + s * 6, y + 7), (x + s * 2.6, y + 5)]), 'red', line=R['red'][3])
        fill(a, a.blob([(x - 3.6, y - 5), (x + 3.6, y - 5), (x + 4, y + 1), (x + 3, y + 6), (x - 3, y + 6), (x - 4, y + 1)], 6), 'gray', line=R['gray'][3], ball=(x - 1.4, y - 1, 4.4, 8))
        fill(a, a.blob([(x - 3.9, y - 4), (x - 3, y - 9), (x, y - 13), (x + 3, y - 9), (x + 3.9, y - 4), (x, y - 3)]), 'red', line=R['red'][3], ball=(x - 1.4, y - 8, 4.6, 6))
        fill(a, a.ell(x, y - 0.4, 1.9), 'blue', line=R['gray'][3])
    rocket(8.4, -2.6)
    fill(a, a.limb([(-6, -4), (-4, 1), (2, 2)], 1), 'gold')
    rocket(0, 0)


# ================================================================ treats and boxes
@art('items/carrot_treat', 22, 22)
def carrot_treat(a):
    for pts in ([(14, 8), (13.6, 3), (16, 1.2), (17, 4)], [(14, 8), (18, 3.4), (20.4, 4), (18, 7.6)], [(14, 8), (18, 7.4), (20.6, 9.6), (17, 10.4)]):
        fill(a, a.blob(pts), 'green', line=R['green'][3])
    skin = fill(a, a.blob([(9.4, 6.4), (14, 5.6), (16.4, 8), (15.6, 12.4), (9, 17.4), (2, 20), (4.4, 13)]), 'orange', ball=(9, 10, 8.4, 9.4))
    for x, y in ((9, 8.4), (12.4, 12.6), (6, 13), (8, 16)):
        fill(a, a.limb([(x, y), (x + 2, y + 1.4)], 0.45), R['orange'][3], inside=skin)


@art('items/corn_treat', 20, 24)
def corn_treat(a):
    cob = fill(a, a.ell(10.4, 8.8, 4.9, 7.8, 8), 'gold', ball=(8.8, 7.4, 6, 9))
    for y in range(2, 17, 3):
        for x in range(5, 17, 3):
            a.stamp(['k'], x + y % 2, y, {'k': R['gold'][3]}, cob)
    fill(a, a.blob([(9, 22), (3, 17), (1.8, 9), (6, 11.4), (9.4, 17)]) | a.blob([(9, 22), (15.6, 18), (18, 10), (13, 13.4)]), 'green', line=R['green'][3], ball=(7, 13, 9, 9))


@art('items/fish_treat', 26, 18)
def fish_treat(a):
    fill(a, a.poly([(17, 8.6), (24, 3), (22.4, 9), (24, 15)]), 'blue')
    fill(a, a.blob([(9, 4), (13, 1.2), (16, 4.4)]), 'blue')
    skin = fill(a, a.ell(10.6, 9, 8.8, 5.6), 'blue', line=R['blue'][3], ball=(9, 6.8, 9.6, 6.8))
    fill(a, a.ell(9, 13.6, 7, 2.6), '#E4F6FF', inside=skin)
    fill(a, a.limb([(8, 5), (9.4, 9), (8, 12.6)], 0.5), R['blue'][3], inside=skin)
    a.stamp(['WK', 'KK'], 4, 7, {'K': INK, 'W': '#FFFFFF'})


@art('items/cheese_bread', 24, 20)
def cheese_bread(a):
    for x, y, r in ((12, 6.6, 5.4), (6.6, 12.4, 5.6), (17, 12.6, 5.6)):
        skin = fill(a, a.ell(x, y, r, r * 0.92), 'straw', line=R['straw'][3], ball=(x - 1.2, y - 1.4, r * 1.1, r * 1.1))
        for dx, dy in ((-1.6, 0.6), (1.6, -1.4), (1.4, 2)):
            fill(a, a.ell(x + dx, y + dy, 1, 0.8), '#C9954A', inside=skin)


@art('items/ice_pop', 16, 26)
def ice_pop(a):
    fill(a, rect(a, 6.6, 16, 9.4, 24, 0.8), 'straw')
    ice = fill(a, a.blob([(2.6, 18), (2.4, 6), (4.6, 2), (8, 1), (11.4, 2), (13.6, 6), (13.4, 18), (8, 18.6)], 6) - a.ell(14, 2.6, 3.4), 'pink', ball=(6.4, 8, 7, 10))
    fill(a, a.blob([(0, 10), (0, 21), (16, 21), (16, 10), (12, 12.4), (8, 10), (4, 12.4)]), 'teal', inside=ice, ball=(6.4, 12, 7, 9))
    for x in (5, 9):
        fill(a, rect(a, x, 5, x + 1.2, 15), '#FFFFFF' if x == 5 else R['pink'][3], inside=ice)


@art('items/acai_bowl', 26, 22)
def acai_bowl(a):
    fill(a, a.blob([(2.6, 10), (6, 4), (13, 1.4), (20, 4), (23.4, 10), (13, 13)]), 'purple', ball=(10, 5, 11, 8))
    for x, y in ((8, 8.6), (11.6, 5.4)):
        fill(a, a.ell(x, y, 2.5, 1.9), 'cream', line=R['purple'][3])
        a.dot(round(x - 0.5), round(y - 0.5), R['cream'][3])
    fill(a, a.blob([(16, 6), (19.4, 5.6), (20.2, 8.4), (17.4, 11), (15.4, 9)]), 'red', line=R['purple'][3])
    fill(a, a.blob([(1.4, 9.4), (13, 12.4), (24.6, 9.4), (22, 16), (17.6, 20), (8.4, 20), (4, 16)]), 'brown', line=R['brown'][3], ball=(10, 11.6, 12, 9.4))
    fill(a, a.limb([(4, 13), (13, 15.6), (22, 13)], 0.5), R['brown'][0])


@art('items/party_cake', 26, 28)
def party_cake(a):
    for x, c in ((8, 'blue'), (13, 'gold'), (18, 'green')):
        fill(a, rect(a, x - 0.9, 6, x + 1, 13), c)
        fill(a, a.blob([(x, 1), (x + 1.5, 4), (x, 5.6), (x - 1.5, 4)]), ['#FFFFFF', '#FFE27A', '#FFA648', '#F07F2C'])
    fill(a, a.ell(13, 24, 12, 2.6), 'white')
    cake = fill(a, rect(a, 3, 13, 23, 24, 1), ['#D99A6A', '#A8693F', '#8A4E30', '#532A20'], ball=(10, 16, 13, 9))
    fill(a, rect(a, 2, 18, 24, 19.6), '#FBE8C8', inside=cake)
    fill(a, a.blob([(2, 12), (7, 9.6), (19, 9.6), (24, 12), (24, 16), (21.6, 17.4), (19, 15), (16, 17.6), (13, 15), (10, 17.8), (7, 15), (4.4, 17.4), (2, 16)]), 'pink', line=R['pink'][3], ball=(10, 11, 14, 6))
    for x, y, c in ((6, 12.4, '#FFF3B0'), (11, 13, '#8CCBFA'), (16, 12.2, '#FFF3B0'), (20.4, 13.2, '#C4F08C')):
        a.dot(round(x), round(y), c)


@art('items/bone_treat', 22, 18)
def bone_treat(a):
    shape = a.limb([(6, 11), (15, 6)], 2.3)
    for x, y in ((3.6, 9.4), (6, 13.4), (15.2, 3.6), (17.6, 7.4)):
        shape = shape | a.ell(x, y, 2.6)
    fill(a, shape, 'cream', ball=(10, 8, 9, 7))


@art('items/fruit_treat', 20, 22)
def fruit_treat(a):
    skin = fill(a, a.blob([(10, 5.4), (15, 5), (17.4, 9), (15.4, 14.6), (10, 19.4), (4.6, 14.6), (2.6, 9), (5, 5)]), 'red', ball=(8.6, 10, 8.4, 9.4))
    for x, y in ((6, 9), (10, 8.6), (14, 9.6), (8, 12.6), (12, 12.6), (10, 16)):
        a.stamp(['s'], round(x), round(y), {'s': '#FFE9A0'}, skin)
    for p in ([(10, 5), (6.4, 3), (3.6, 5.6), (7, 7)], [(10, 5), (13.6, 3), (16.4, 5.6), (13, 7)], [(8.4, 5), (10, 1.6), (11.6, 5), (10, 8)]):
        fill(a, a.blob(p), 'green', line=R['green'][3])


@art('items/special_treat', 24, 22)
def special_treat(a):
    skin = fill(a, a.ell(10.6, 11.6, 8.6, 8.4), 'straw', ball=(9.6, 10.6, 9.4, 9.2))
    for x, y in ((6.4, 8), (11.4, 6.6), (14.4, 11), (8.4, 13), (13, 15.4), (5.4, 12.6)):
        fill(a, a.ell(x, y, 1.5, 1.3), ['#A5673E', '#8A4E30', '#6B3826', '#532A20'], inside=skin)
    for x, y, r in ((18.8, 4.2, 3.4), (3.6, 3.8, 2)):
        fill(a, star_shape(a, x, y, r, 0.36, n=4), 'gold')


BOXES = {
    'cardboard': (['#F0CFA0', '#DBAE78', '#BC8850', '#8C5F38'], ['#FFF0D2', '#F3D9AE', '#DDB680', '#B08650'], '#6E482C'),
    'wood': (R['brown'], R['gold'], '#4A2C22'),
    'silver': (['#FFFFFF', '#D8E0EE', '#A9B5CC', '#748099'], R['blue'], '#4C5670'),
    'gold': (R['gold'], R['red'], '#8A5420'),
    'crystal': (['#F0FEFF', '#B4ECF8', '#74C8EC', '#4A90CC'], R['purple'], '#3A5E9C'),
}


def chest(kind, opened):
    body, trim, line = BOXES[kind]

    def draw(a):
        card = kind == 'cardboard'
        if opened:
            lid = a.poly([(3, 16), (5, 5), (31, 5), (33, 16)]) if not card else a.poly([(4, 17), (0, 9), (11, 8), (14, 17)]) | a.poly([(32, 17), (36, 9), (25, 8), (22, 17)])
            top = fill(a, lid, [body[2], body[2], body[3], mix(body[3], line, .5)], line=line, ball=(18, 10, 20, 9))
            if not card:
                fill(a, a.poly([(4, 16), (5.8, 6.6), (30.2, 6.6), (32, 16)]), mix(body[3], INK, .55), inside=top)
                fill(a, a.limb([(3.6, 5.6), (32.4, 5.6)], 1.2), trim, line=line)
            fill(a, a.ell(18, 17, 13.6, 3), '#FFF3B0')
            fill(a, a.ell(18, 16.4, 9, 1.8), '#FFFFFF')
        else:
            if card:
                top = fill(a, a.poly([(4, 17), (8, 9.6), (28, 9.6), (32, 17)]), [body[0], body[0], body[1], body[2]], ball=(14, 9, 20, 10))
                fill(a, a.limb([(4, 16.6), (32, 16.6)], 0.5), line)
                fill(a, a.poly([(15.6, 9), (20.4, 9), (21, 17), (15, 17)]), trim, inside=top)
            else:
                lid = a.blob([(3, 17.4), (3.4, 10.6), (8, 6), (18, 5), (28, 6), (32.6, 10.6), (33, 17.4)])
                top = fill(a, lid, body, ball=(15.6, 13, 18, 9.6))
                for x in (7.4, 28.6):
                    fill(a, a.limb([(x + (1.4 if x < 18 else -1.4), 5), (x, 11), (x, 18)], 1.5), trim, inside=top, line=line)
        front = fill(a, rect(a, 3.4, 17, 32.6, 31.4, 1.4), body, line=line, ball=(14, 22, 20, 12.6))
        if card:
            fill(a, rect(a, 15, 17, 21, 24), trim, inside=front, line=body[3])
            a.stamp(['h.h', 'hhh', '.h.'], 24, 26, {'h': '#D9534F'})
            fill(a, a.limb([(4, 30.6), (32, 30.6)], 0.6), body[3], inside=front)
        else:
            if kind == 'wood':
                for y in (21.6, 26.2):
                    fill(a, a.limb([(4, y), (32, y)], 0.45), body[3], inside=front)
            if kind == 'crystal':
                for p in ([(4, 18), (14, 18), (8, 31)], [(20, 18), (26, 18), (30, 31), (26, 31)]):
                    fill(a, a.poly(p), '#D6F7FF', inside=front)
            for x in (7.4, 28.6):
                fill(a, a.limb([(x, 17), (x, 32)], 1.6), trim, inside=front, line=line)
            fill(a, a.limb([(3.4, 30.4), (32.6, 30.4)], 1.1), trim, inside=front, line=line)
            if not opened:
                fill(a, a.limb([(3, 17.2), (33, 17.2)], 1.1), trim, line=line)
            fill(a, rect(a, 14.4, 15, 21.6, 23.6, 1.6), trim, line=line)
            if kind == 'crystal':
                fill(a, star_shape(a, 18, 19.2, 3), '#FFFFFF')
            else:
                fill(a, a.ell(18, 18.4, 1.5) | rect(a, 17.4, 18, 18.8, 21.6), INK)
    return draw


for _k in BOXES:
    art('boxes/' + _k, 38, 34, 1, 1)(chest(_k, False))
    art('boxes/%s_open' % _k, 38, 34, 1, 1)(chest(_k, True))


# ---- the family pot: the full jar goes over the empty one, cut at the height of the stars it has
def jar(full):
    def draw(a):
        body = a.blob([(1.4, 11), (4, 6.6), (14, 5.6), (24, 6.6), (26.6, 11), (26.6, 28), (23.6, 32), (14, 32.6), (4.4, 32), (1.4, 28)])
        glass = fill(a, body, ['#FFFFFF', '#E3F6FA', '#C6E8F0', '#9CCDDA'], ball=(10, 14, 18, 20))
        if full:
            inside = {q for q in glass if all((q[0] + i, q[1] + j) in glass for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
            fill(a, inside, ['#FFE27A', '#FFC53D', '#F5B02E', '#E08E1B'], ball=(11, 16, 18, 20))
            for i in range(24):
                x, y = 2 + i % 4 * 6 + i // 4 % 2 * 3, 8 + i // 4 * 4
                a.stamp(['..l..', 'lllll', '.lll.', '.l.l.'], x + 1, y + 1, {'l': '#FFF3B0' if i % 3 else '#FFDD66'}, inside)
                a.stamp(['s...s', '.s.s.'], x + 1, y + 4, {'s': '#D98420'}, inside)
        for y in range(11, 25):
            a.dot(*[int(v) for v in a.T(4, y)], '#FFFFFF')
        a.dot(*[int(v) for v in a.T(4, 27)], '#FFFFFF')
        fill(a, rect(a, 4, 1, 24, 6.4, 1), 'brown', line=R['brown'][3], ball=(10, 2, 16, 5))
    return draw


art('boxes/jar_empty', 32, 38, 1, 1)(jar(False))
art('boxes/jar_full', 32, 38, 1, 1)(jar(True))


# ================================================================ interface icons, up to 16 x 16
def ui(name, w=18, h=18):
    return art('ui/' + name, w, h, 1, 1)


def bar(a, pts, ramp='white', r=1.3, **kw):
    return fill(a, a.limb(pts, r), ramp, levels=(0.97, 0.5, 0.0), **kw)


@ui('home')
def _(a):
    fill(a, rect(a, 11, 2, 13, 6), 'brown')
    fill(a, rect(a, 2.6, 7, 13.4, 14.6), 'cream', ball=(6, 9, 9, 7))
    fill(a, a.poly([(8, 0.8), (15.6, 7.6), (14, 9.6), (8, 4.6), (2, 9.6), (0.4, 7.6)]) | a.poly([(8, 2), (13, 8), (3, 8)]), 'red', line=R['red'][3], ball=(6, 5, 9, 7))
    fill(a, rect(a, 6.4, 10, 9.6, 14.6), 'brown', line=R['brown'][3])


@ui('games')
def _(a):
    fill(a, a.ell(8, 7.6, 7, 4.4, power=2.8) | a.ell(3, 10.6, 2.6, 3) | a.ell(13, 10.6, 2.6, 3), 'purple', ball=(6.6, 7, 9, 7))
    a.stamp(['.w.', 'www', '.w.'], 4, 7, {'w': '#FFFFFF'})
    for x, y, c in ((11, 7, '#FFD84F'), (13, 9, '#FF8FB4'), (11, 9, '#83CF55')):
        a.dot(x, y, c)
        a.dot(x + 1, y, c)
    a.dot(8, 7, '#E0C4FF')
    a.dot(9, 7, '#E0C4FF')


@ui('bag')
def _(a):
    a.stamp(['...DDDDDD...', '...D....D...', '..bbbbbbbb..', 'bblllllbbbbb', 'bllllbbbbbbB', 'blllbbbbbbbB', 'bbbbbbbbbbbB', 'DDDDDggDDDDD', 'bbbbbGGbbbbB', 'bbbbbbbbbbbB',
             'bDDDDDDDDDDB', 'bDllllllbbDB', 'bDlbbbbbbBDB', 'bDbbbbbbbBDB', 'BDDDDDDDDDDB', '.BBBBBBBBBB.'], 3, 1,
            {'l': '#8CCBFA', 'b': '#4C97E6', 'B': '#3270C4', 'D': '#234A8C', 'g': '#FFE27A', 'G': '#F5B02E'})
    for x in (2, 15):
        a.stamp(['g', 'g', 'G', 'G', 'G'], x, 9, {'g': '#FFC24A', 'G': '#E8942A'})


@ui('trophy')
def _(a):
    for s in (-1, 1):
        fill(a, a.limb([(8 + s * 4, 3.4), (8 + s * 7, 3.6), (8 + s * 6.4, 7), (8 + s * 3, 8.4)], 0.8), 'gold')
    fill(a, a.blob([(3.6, 1.2), (12.4, 1.2), (12, 6), (9.4, 9.4), (6.6, 9.4), (4, 6)], 6), 'gold', line=R['gold'][3], ball=(6.4, 4, 6, 6))
    fill(a, rect(a, 7, 9, 9, 12.4), 'gold', line=None)
    fill(a, rect(a, 4, 12, 12, 14.8, 0.8), 'brown', line=R['brown'][3])
    fill(a, star_shape(a, 8, 5, 2.6), '#FFFFFF')


@ui('paw')
def _(a):
    fill(a, a.blob([(8, 7), (11.6, 9.6), (12.4, 13), (10, 14.4), (8, 13.6), (6, 14.4), (3.6, 13), (4.4, 9.6)]), 'orange')
    for x, y in ((2.4, 7.4), (6, 3.4), (10, 3.4), (13.6, 7.4)):
        fill(a, a.ell(x, y, 1.7, 2.2), 'orange')


@ui('star')
def _(a):
    fill(a, star_shape(a, 8, 8.2, 8, 0.55), 'gold', ball=(6.6, 6.6, 8.4, 8.4))
    a.stamp(['w.', 'ww'], 5, 6, {'w': '#FFFFFF'})


def flame(a, cx, k, y0=15):
    fill(a, a.blob([(cx + x * k, y0 + y * k) for x, y in ((0.4, -14.4), (3.4, -10.4), (5.6, -6.6), (5, -2), (0, 0), (-5, -2), (-5.6, -6.4), (-3.4, -9.4), (-2, -7.4), (-1.4, -10.6))]), ['#FFB04A', '#FA7A34', '#E4472F', '#A92E3A'], ball=(cx - k, y0 - 6 * k, 6.4 * k, 7.4 * k))
    fill(a, a.blob([(cx + x * k, y0 + y * k) for x, y in ((0.4, -7.6), (2.8, -4), (2.2, -1), (0, -0.4), (-2.2, -1), (-2.8, -4))]), ['#FFFDE0', '#FFE27A', '#FFC23C', '#F59A2C'])


def coin(a, c, r):
    """A round disc with a slot: it is not mistaken for a star."""
    fill(a, a.ell(c, c, c, c), ['#FFE9A0', '#FFC24A', '#F59A2C', '#B85424'], ball=(c * 0.8, c * 0.8, c * 1.12, c * 1.12))
    fill(a, a.ell(c, c, r, r), ['#FFE27A', '#FFD84F', '#FFC53D', '#FFA648'], ball=(c * 1.2, c * 1.2, r * 1.2, r * 1.2))
    for x, k in ((0, '#BF7A1E'), (-1, '#FFF3C4')):
        fill(a, rect(a, c + x - 0.5, c - r * 0.72, c + x + (1.5 if k[1] == 'B' else 0.5), c + r * 0.72), k)


@ui('coin')
def _(a):
    coin(a, 7, 5)


@ui('coin_s', 14, 14)
def _(a):
    coin(a, 5.5, 3.5)


@ui('shop', 20, 18)
def _(a):
    fill(a, rect(a, 2, 6, 16, 15), 'cream', ball=(7, 9, 11, 8))
    fill(a, rect(a, 3.6, 9, 9.4, 12.4), 'blue', line=R['brown'][3])
    fill(a, rect(a, 11.4, 9, 14.4, 15), 'brown', line=R['brown'][3])
    for i in range(5):
        x = 0.2 + i * 3.52
        fill(a, a.blob([(x, 1), (x + 3.5, 1), (x + 3.5, 5.4), (x + 1.75, 7.4), (x, 5.4)], 4), 'white' if i % 2 else 'red', line=R['red'][3], ball=(6, 2, 14, 7))


@ui('fire')
def _(a):
    flame(a, 8, 1)


@ui('shield')
def _(a):
    s = fill(a, a.blob([(8, 0.8), (13.8, 2.6), (13.6, 8), (8, 15), (2.4, 8), (2.2, 2.6)], 6), 'blue', ball=(6.4, 6, 7.4, 8.6))
    fill(a, a.poly([(8, 0), (16, 0), (16, 16), (8, 16)]), [R['blue'][2]] * 3 + [R['blue'][3]], inside=s, ball=(6.4, 6, 7.4, 8.6))
    fill(a, star_shape(a, 8, 7, 3.8), 'white')


def heart_shape(a, cx, cy, k):
    return a.blob([(cx, cy - 3.4 * k), (cx + 2.8 * k, cy - 5.8 * k), (cx + 6.4 * k, cy - 4.4 * k), (cx + 6.6 * k, cy - 0.4 * k), (cx, cy + 6.4 * k), (cx - 6.6 * k, cy - 0.4 * k), (cx - 6.4 * k, cy - 4.4 * k), (cx - 2.8 * k, cy - 5.8 * k)], 6)


@ui('heart')
def _(a):
    fill(a, heart_shape(a, 8, 8, 1.06), 'pink', ball=(6.4, 6.4, 8, 8))
    a.stamp(['ww', 'w.'], 4, 5, {'w': '#FFFFFF'})


@ui('lock')
def _(a):
    fill(a, a.limb([(4.6, 8), (4.6, 4), (8, 1.6), (11.4, 4), (11.4, 8)], 1.1), 'gray')
    fill(a, rect(a, 2.6, 7, 13.4, 14.8, 1.2), 'gold', line=R['gold'][3], ball=(6, 9.4, 8, 6.6))
    fill(a, a.ell(8, 10, 1.4) | rect(a, 7.4, 10, 8.8, 13), INK)


@ui('gift')
def _(a):
    for s in (-1, 1):
        fill(a, a.blob([(8, 4.6), (8 + s * 2.4, 1), (8 + s * 5.4, 1.2), (8 + s * 4.6, 4.4)]), 'gold', line=R['gold'][3])
    fill(a, rect(a, 2.6, 7, 13.4, 14.8), 'pink', ball=(6, 9, 9, 7))
    fill(a, rect(a, 1.4, 4.4, 14.6, 7.8), 'pink', line=R['pink'][3], ball=(6, 4, 11, 5))
    fill(a, rect(a, 6.8, 4.4, 9.2, 14.8), 'gold')


def cone(a):
    fill(a, rect(a, 1.4, 5.4, 5, 10.6), 'gray', ball=(3, 6.6, 4, 5))
    fill(a, a.poly([(4.6, 5.6), (9, 1.4), (9, 14.6), (4.6, 10.4)]), 'gray', line=R['gray'][3], ball=(6, 6, 4, 8))


@ui('sound')
def _(a):
    cone(a)
    for r, w in ((3.2, 0.7), (6, 0.7)):
        fill(a, a.limb([(9.6 + r * 0.55, 8 - r * 0.86), (9.6 + r, 8), (9.6 + r * 0.55, 8 + r * 0.86)], w), 'gold')


@ui('mute')
def _(a):
    cone(a)
    bar(a, [(11, 5.8), (15, 10.2)], 'red', 1)
    bar(a, [(15, 5.8), (11, 10.2)], 'red', 1)


@ui('music')
def _(a):
    bar(a, [(5.6, 12), (5.6, 3.4), (13.4, 1.8), (13.4, 10.4)], 'purple', 0.9)
    fill(a, a.poly([(5, 2.6), (14, 0.8), (14, 4), (5, 5.8)]), 'purple')
    for x, y in ((3.8, 12.4), (11.6, 10.8)):
        fill(a, a.ell(x, y, 2.6, 2.1, -12), 'purple', line=R['purple'][3])


def corners(a, inner):
    """Four corners with their points out (full screen) or in (back to the window), far from each other."""
    k = lambda v: 5 - v if inner else v
    for sx in (0, 1):
        for sy in (0, 1):
            f = lambda x, y: (15 - k(x) if sx else 1 + k(x), 15 - k(y) if sy else 1 + k(y))
            fill(a, a.poly([f(0, 0), f(5, 0), f(5, 2), f(2, 2), f(2, 5), f(0, 5)]), 'white')


@ui('full')
def _(a):
    corners(a, False)


@ui('restore')
def _(a):
    corners(a, True)


def bust(a, x, y, shirt, hair, k=1.0):
    fill(a, a.blob([(x - 4.6 * k, y + 8 * k), (x - 4 * k, y + 4.4 * k), (x, y + 3 * k), (x + 4 * k, y + 4.4 * k), (x + 4.6 * k, y + 8 * k)], 6), shirt, line=R[shirt][3])
    fill(a, a.ell(x, y, 3.5 * k, 3.6 * k), 'skin', line=INK)
    fill(a, a.blob([(x - 3.8 * k, y), (x - 3.4 * k, y - 3.6 * k), (x, y - 4.6 * k), (x + 3.4 * k, y - 3.6 * k), (x + 3.8 * k, y), (x + 1.4 * k, y - 1.4 * k), (x - 1.6 * k, y - 1.2 * k)], 6), hair)


@ui('users')
def _(a):
    bust(a, 11.2, 5, 'teal', 'dark', 0.92)
    bust(a, 5, 6.8, 'orange', 'brown', 0.98)


@ui('kid')
def _(a):
    bust(a, 8, 6, 'gold', 'brown', 1.1)


@ui('parent')
def _(a):
    bust(a, 8, 5.6, 'blue', 'dark', 1.15)
    fill(a, a.poly([(7, 9.4), (9, 9.4), (8.6, 13), (8, 14), (7.4, 13)]), 'red')


@ui('back')
def _(a):
    fill(a, a.poly([(0.4, 8), (7.6, 0.6), (8.6, 1.4), (8.6, 5.6), (15, 5.6), (15, 10.4), (8.6, 10.4), (8.6, 14.6), (7.6, 15.4)]), 'white', ball=(6, 6, 10, 8))


@ui('close')
def _(a):
    fill(a, a.limb([(3.4, 3.4), (12.6, 12.6)], 1.9) | a.limb([(12.6, 3.4), (3.4, 12.6)], 1.9), 'white', ball=(6, 6, 9, 9))


@ui('check')
def _(a):
    fill(a, a.limb([(2.8, 8.4), (6.4, 12), (6.4, 12), (13.2, 4)], 2.0), 'green', ball=(6, 5, 9, 10))


@ui('clock')
def _(a):
    fill(a, a.ell(8, 8, 7, 7), 'orange')
    fill(a, a.ell(8, 8, 5, 5), 'white', line=R['orange'][3])
    fill(a, a.limb([(8, 5), (8, 8.4), (10.6, 9.6)], 0.6), INK)


@ui('wait')
def _(a):
    glass = fill(a, a.poly([(3.6, 2), (12.4, 2), (11.6, 5.4), (9, 8), (11.6, 10.6), (12.4, 14), (3.6, 14), (4.4, 10.6), (7, 8), (4.4, 5.4)]), ['#FFFFFF', '#E4F6FF', '#BFE2F5', '#8FBEDC'])
    fill(a, a.poly([(4, 4.4), (12, 4.4), (8, 8)]) | a.poly([(8, 9.4), (12, 14), (4, 14)]), 'gold', inside=glass)
    for y in (1.6, 14.4):
        fill(a, a.limb([(3.4, y), (12.6, y)], 1), 'brown')


def ring_arrow(a, ramp):
    pts = [(7.4 + math.cos(math.radians(t)) * 5, 9 + math.sin(math.radians(t)) * 5) for t in range(10, 281, 30)]
    fill(a, a.limb(pts, 1.5) | a.poly([(15.2, 4), (8.6, -0.6), (8, 0), (8, 8), (8.6, 8.6)]), ramp, ball=(6.4, 6.4, 9, 9))


@ui('undo')
def _(a):
    a.stamp(['....b...........', '...lb...........', '..llb...........', '.lllllllll......', 'lbbbbbbbbbbb....', '.sbbbbbbbbbbb...', '..sbb....sbbb...',
             '...sb.....sbb...', '....s.....bbb...', '....lllllbbbs...', '....bbbbbbbs....', '....sssssss.....'], 1, 2, {'l': '#B5E4FF', 'b': '#6BB9F5', 's': '#3F86DC'})


@ui('refresh')
def _(a):
    ring_arrow(a, 'green')


@ui('calendar')
def _(a):
    fill(a, rect(a, 1.6, 2.6, 14.4, 14.6, 1), 'white', ball=(6, 7, 11, 11))
    fill(a, rect(a, 1.6, 2.6, 14.4, 6), 'red', line=R['red'][3], ball=(6, 3, 11, 4))
    for x in (4.6, 11.4):
        fill(a, a.limb([(x, 1.4), (x, 3.4)], 0.8), 'gray', line=INK)
    for i, (x, y) in enumerate(((4, 8), (7, 8), (10, 8), (4, 11), (7, 11), (10, 11))):
        a.stamp(['cc', 'cc'], x + 1, y + 1, {'c': '#4BA346' if i == 4 else '#C3B6BE'})


@ui('help')
def _(a):
    fill(a, a.ell(8, 8, 7), 'blue')
    a.stamp(['.www.', 'ww.ww', '...ww', '..ww.', '..ww.', '.....', '..ww.', '..ww.'], 7, 5, {'w': '#FFFFFF'})


@ui('pencil')
def _(a):
    fill(a, a.poly([(3, 9.6), (10.6, 2), (14, 5.4), (6.4, 13)]), 'gold', ball=(7, 6, 7, 7))
    fill(a, a.poly([(10.6, 2), (12, 0.8), (15.2, 4), (14, 5.4)]), 'pink', line=R['pink'][3])
    fill(a, a.poly([(3, 9.6), (6.4, 13), (1.2, 14.8)]), 'cream', line=R['gold'][3])
    a.stamp(['.k', 'kk'], 2, 14, {'k': INK})


@ui('trash')
def _(a):
    can = fill(a, a.poly([(3, 5), (13, 5), (12, 14.8), (4, 14.8)]), 'gray', ball=(6, 8, 7, 8))
    for x in (6, 8, 10):
        fill(a, a.limb([(x, 7), (x, 13)], 0.4), R['gray'][3], inside=can)
    fill(a, a.limb([(6, 2.4), (10, 2.4)], 1), 'gray')
    fill(a, a.limb([(2.4, 4), (13.6, 4)], 1.2), 'gray', line=R['gray'][3])


@ui('plus')
def _(a):
    fill(a, a.limb([(8, 2.8), (8, 13.2)], 1.9) | a.limb([(2.8, 8), (13.2, 8)], 1.9), 'white', ball=(6, 6, 9, 9))


for _n, _pts in {'left': [(2.4, 8), (11, 1.6), (13, 3), (13, 13), (11, 14.4)], 'right': [(13.6, 8), (5, 1.6), (3, 3), (3, 13), (5, 14.4)],
                 'up': [(8, 2.4), (14.4, 11), (13, 13), (3, 13), (1.6, 11)], 'down': [(8, 13.6), (14.4, 5), (13, 3), (3, 3), (1.6, 5)]}.items():
    ui(_n)(lambda a, p=_pts: fill(a, a.poly(p), 'white', ball=(6, 6, 9, 9)))


@ui('play')
def _(a):
    fill(a, a.poly([(3.4, 1.6), (5, 1), (14, 7.4), (14, 8.6), (5, 15), (3.4, 14.4)]), 'green', ball=(5.6, 5.6, 9, 9))


@ui('pause')
def _(a):
    for x in (4.6, 11.4):
        fill(a, rect(a, x - 2, 2, x + 2, 14, 0.8), 'white')


@ui('phone')
def _(a):
    fill(a, rect(a, 3, 0.8, 13, 15.2, 1.4), 'dark')
    fill(a, rect(a, 4.4, 2.6, 11.6, 12), 'blue', line=R['dark'][3], ball=(6, 4, 7, 8))
    a.stamp(['ww'], 8, 14, {'w': '#CBD2E0'})


@ui('install')
def _(a):
    fill(a, rect(a, 3, 0.8, 13, 15.2, 1.4), 'dark')
    fill(a, rect(a, 4.4, 2.6, 11.6, 12), 'cream', line=R['dark'][3], ball=(6, 4, 7, 8))
    fill(a, a.poly([(8, 10.6), (11, 7.2), (9, 7.2), (9, 3.6), (7, 3.6), (7, 7.2), (5, 7.2)]), 'green', line=R['green'][3])
    a.stamp(['ww'], 8, 14, {'w': '#CBD2E0'})


@ui('message')
def _(a):
    fill(a, a.ell(8, 6.6, 7, 5.6, power=2.8) | a.poly([(4, 10), (9, 11), (3.4, 15)]), 'white', ball=(6.4, 5, 8, 8))
    for x in (4, 7.4, 10.8):
        a.stamp(['bb', 'bb'], round(x + 0.6), 7, {'b': '#3F86DC'})


@ui('zzz')
def _(a):
    for x, y, k, r in ((2, 8.6, 6, 1), (9, 1.6, 5, 0.9)):
        fill(a, a.limb([(x, y), (x + k, y), (x + k, y), (x, y + k), (x, y + k), (x + k, y + k)], r), 'blue')


@ui('sprout')
def _(a):
    fill(a, a.limb([(8, 13), (8, 7)], 0.8), 'green')
    fill(a, a.blob([(8, 8), (4.4, 7.4), (1.2, 3), (5.4, 2.8)]), 'green', line=R['green'][3])
    fill(a, a.blob([(8, 7), (9.6, 3), (14.8, 1.6), (12.6, 6.4)]), 'green', line=R['green'][3])
    fill(a, a.ell(8, 13.6, 5.6, 1.9), 'brown', line=R['brown'][3])


@ui('hand')
def _(a):
    for x0, y0, x1, y1 in ((4.4, 9, 3.6, 4), (6.8, 8, 6.6, 1.8), (9.4, 8, 9.8, 2), (11.8, 9, 12.8, 4.4)):
        fill(a, a.limb([(x0, y0), (x1, y1)], 1.2), 'skin', line=R['skin'][3])
    fill(a, a.limb([(6, 12), (2, 9.6)], 1.3), 'skin', line=R['skin'][3])
    fill(a, a.blob([(3.6, 8.4), (8, 7), (12.6, 8.4), (12.2, 13), (8, 15), (4.6, 13)]), 'skin', ball=(7, 9, 6, 6))


@ui('crown')
def _(a):
    fill(a, a.poly([(1.6, 12.6), (1, 4), (5, 7.4), (8, 1.6), (11, 7.4), (15, 4), (14.4, 12.6)]), 'gold', ball=(6, 7, 9, 7))
    fill(a, a.limb([(2, 13), (14, 13)], 1.1), 'gold', line=R['gold'][3])
    for x, y, c in ((8, 9, 'red'), (4.4, 10, 'blue'), (11.6, 10, 'blue')):
        fill(a, a.ell(x, y, 1.2), c)


@ui('target')
def _(a):
    fill(a, a.ell(7.4, 8.6, 6.8), 'red')
    fill(a, a.ell(7.4, 8.6, 4.4), 'white')
    fill(a, a.ell(7.4, 8.6, 2.2), 'red')
    bar(a, [(7.6, 8.4), (13.4, 2.6)], 'gold', 0.8, line=INK)
    fill(a, a.poly([(11.6, 4.4), (12, 1.6), (14.6, 0.4), (15.6, 2), (14, 4)]), 'blue', line=INK)


@ui('medal')
def _(a):
    fill(a, a.poly([(3, 0.6), (7, 0.6), (9.4, 7), (6, 8)]), 'blue')
    fill(a, a.poly([(13, 0.6), (9, 0.6), (6.6, 7), (10, 8)]), 'red', line=INK)
    fill(a, a.ell(8, 10.4, 4.8), 'gold', line=R['gold'][3])
    fill(a, star_shape(a, 8, 10.4, 3), '#FFFFFF')


@ui('cloud')
def _(a):
    fill(a, a.ell(5, 9.6, 4.2, 3.6) | a.ell(9, 6.6, 4.4, 4.2) | a.ell(12, 10, 3.4, 3.2) | rect(a, 4, 9, 13, 13.2), ['#FFFFFF', '#F1F8FF', '#C9DEF5', '#94B4DC'], ball=(7, 7.6, 9, 6.6))


@ui('key')
def _(a):
    fill(a, a.limb([(7, 9), (14, 2)], 1.2) | a.limb([(11.6, 4.4), (13.8, 6.6)], 0.9) | a.limb([(9.6, 6.4), (11.4, 8.2)], 0.9), 'gold')
    fill(a, a.ell(5, 11, 4.2), 'gold', line=R['gold'][3])
    fill(a, a.ell(4.6, 11.4, 1.5), INK)


@ui('copy')
def _(a):
    fill(a, rect(a, 5.4, 0.8, 14.4, 11.4, 1), 'white', ball=(8, 4, 9, 9))
    fill(a, rect(a, 1.6, 4, 10.6, 15, 1), 'white', line=INK, ball=(5, 7, 8, 9))
    for y in (7, 9.6, 12.2):
        fill(a, a.limb([(3.8, y), (8.4, y)], 0.5), 'blue')


@ui('share')
def _(a):
    fill(a, rect(a, 2, 7, 14, 15, 1), 'gray', ball=(6, 9, 9, 8))
    fill(a, a.poly([(8, 0.6), (12.6, 5.4), (9.6, 5.4), (9.6, 11), (6.4, 11), (6.4, 5.4), (3.4, 5.4)]), 'green', line=INK)


@ui('save')
def _(a):
    fill(a, rect(a, 1.4, 1.4, 14.6, 14.6, 1), 'blue', ball=(6, 6, 10, 10))
    fill(a, rect(a, 4.4, 1.4, 11.6, 6.2), 'white', line=R['blue'][3])
    fill(a, rect(a, 9, 2.4, 10.8, 5), 'blue')
    fill(a, rect(a, 3.6, 8.6, 12.4, 14.6), 'cream', line=R['blue'][3])


@ui('folder')
def _(a):
    fill(a, a.poly([(1.4, 3), (6, 3), (7.6, 5), (14.6, 5), (14.6, 13.6), (1.4, 13.6)]), 'orange')
    fill(a, a.poly([(1.4, 13.8), (3, 7), (15.6, 7), (14.4, 13.8)]), 'gold', line=R['orange'][3])


@ui('chart')
def _(a):
    for x, y, c in ((3.2, 9, 'red'), (8, 5.4, 'gold'), (12.8, 1.8, 'green')):
        fill(a, rect(a, x - 1.8, y, x + 1.8, 14.6), c)


@ui('gear')
def _(a):
    g = a.ell(8, 8, 5.2)
    for i in range(8):
        an = math.pi / 4 * i
        g = g | a.limb([(8, 8), (8 + math.cos(an) * 6, 8 + math.sin(an) * 6)], 1.4)
    fill(a, g, 'gray', ball=(6.4, 6.4, 8.4, 8.4))
    fill(a, a.ell(8, 8, 2.2), INK)


@ui('list')
def _(a):
    fill(a, rect(a, 2.4, 2, 13.6, 15, 1), 'brown')
    fill(a, rect(a, 4, 3.6, 12, 13.6), 'white', line=R['brown'][3])
    fill(a, rect(a, 5.4, 0.8, 10.6, 3.6, 0.6), 'gray', line=INK)
    for y in (6, 8.6, 11.2):
        a.stamp(['g.bbb'], 6, round(y + 1), {'g': '#4BA346', 'b': '#98A2B8'})


@ui('jar')
def _(a):
    fill(a, a.blob([(3.4, 5), (12.6, 5), (14, 8), (13.4, 13), (11, 15), (5, 15), (2.6, 13), (2, 8)], 6), ['#FFFFFF', '#DDF3FB', '#A9D6EA', '#7CB0D0'], ball=(6, 8, 8.4, 8))
    fill(a, rect(a, 3, 1.6, 13, 4.6, 0.6), 'red', line=INK)
    for x, y in ((5.6, 12), (10.4, 12.2), (8, 9)):
        fill(a, star_shape(a, x, y, 2.6), 'gold', line=R['gold'][3])


@ui('ticket')
def _(a):
    t = fill(a, rect(a, 0.8, 3.6, 15.2, 12.4) - a.ell(0.6, 8, 1.8) - a.ell(15.4, 8, 1.8), 'gold', ball=(6, 6, 11, 8))
    fill(a, a.limb([(11, 4), (11, 12)], 0.4), R['gold'][3], inside=t)
    fill(a, star_shape(a, 6.2, 8, 3.2), 'red')


@ui('dice')
def _(a):
    fill(a, rect(a, 1.8, 1.8, 14.2, 14.2, 2.2), 'white', ball=(6, 6, 9.4, 9.4))
    for x, y in ((4, 4), (10, 4), (7, 7), (4, 10), (10, 10)):
        a.stamp(['kk', 'kk'], x + 1, y + 1, {'k': '#D63B3F' if (x, y) == (7, 7) else INK})


@ui('hair')
def _(a):
    c = fill(a, rect(a, 1.6, 3, 14.4, 7.4, 1), 'teal', ball=(6, 4, 10, 4))
    for x in range(2, 15, 2):
        fill(a, a.limb([(x + 0.4, 6), (x + 0.4, 12.4)], 0.6), 'teal')


@ui('face')
def _(a):
    fill(a, a.ell(8, 8, 7), 'gold')
    for x in (5, 10):
        a.stamp(['kk', 'kk', 'kk'], x, 6, {'k': INK})
    a.stamp(['k....k', '.kkkk.'], 6, 11, {'k': INK})


@ui('shirt')
def _(a):
    fill(a, a.poly([(4.6, 1.8), (6.4, 3.2), (9.6, 3.2), (11.4, 1.8), (15.4, 5), (13.4, 8), (11.8, 7), (11.8, 14.6), (4.2, 14.6), (4.2, 7), (2.6, 8), (0.6, 5)]), 'teal', ball=(6, 6, 9, 9))
    fill(a, star_shape(a, 8, 8.8, 2.8), 'gold')


@ui('shoe')
def _(a):
    fill(a, a.blob([(1.4, 4), (5, 3.6), (7, 6.6), (11, 8.4), (14.6, 10), (14.6, 13), (1.4, 13)], 6), 'red', ball=(5, 7, 10, 7))
    fill(a, a.limb([(1.8, 13), (14.6, 13)], 1.2), 'white', line=INK)
    for x, y in ((7, 6), (9, 7.4)):
        fill(a, a.limb([(x - 0.8, y + 1.6), (x + 0.8, y)], 0.5), 'white')


@ui('hat')
def _(a):
    for s in (-1, 1):
        fill(a, a.blob([(8, 8), (8 + s * 3.6, 3.4), (8 + s * 7, 2.6), (8 + s * 7, 13), (8 + s * 3.6, 12)], 6), 'pink', line=R['pink'][3])
    fill(a, a.ell(8, 8, 2, 2.6), 'pink', line=R['pink'][3])


@ui('image')
def _(a):
    fill(a, rect(a, 0.8, 2, 15.2, 14), 'brown', ball=(6, 5, 12, 9))
    pic = fill(a, rect(a, 2.6, 3.8, 13.4, 12.2), ['#B5E4FF'] * 4, line=R['brown'][3])
    fill(a, a.ell(11, 6, 1.5), '#FFD84F', inside=pic)
    fill(a, a.ell(4.6, 13, 4.6, 5) | a.ell(11, 13.6, 4.4, 4), 'green', inside=pic)


@ui('sticker')
def _(a):
    fill(a, a.ell(8, 8, 7), 'white')
    fill(a, a.ell(8, 8, 5.4), 'purple')
    fill(a, star_shape(a, 8, 8, 4), 'gold')


@ui('warning')
def _(a):
    fill(a, a.blob([(8, 0.8), (15.2, 13.4), (13.6, 14.8), (2.4, 14.8), (0.8, 13.4)], 4), 'gold', ball=(6.4, 8, 9, 9))
    a.stamp(['kk', 'kk', 'kk', 'kk', '..', 'kk', 'kk'], 8, 6, {'k': INK})


@ui('globe')
def _(a):
    g = fill(a, a.ell(8, 8, 7), 'blue')
    fill(a, a.blob([(3, 4), (7, 2), (8, 5), (6, 8), (3, 8)]) | a.blob([(9, 8), (13, 6), (14, 10), (10, 13)]), 'green', inside=g)


@ui('moon')
def _(a):
    fill(a, a.ell(7.6, 8, 6.8) - a.ell(11.4, 5.6, 5.6), ['#FFFDE8', '#FFF0B8', '#F2D27A', '#C79E4C'], ball=(5, 8, 7, 8))
    fill(a, star_shape(a, 12, 5, 2.4, 0.4, n=4), '#FFF3B0')


@ui('party')
def _(a):
    fill(a, a.poly([(1.4, 14.6), (4.4, 5.6), (10.4, 11.6)]), 'purple', ball=(4, 10, 5, 6))
    fill(a, a.ell(7.4, 8.6, 4, 1.8, 45), 'gold', line=R['purple'][3])
    for x, y, c in ((9, 3, 'red'), (13, 6, 'blue'), (12.4, 1.8, 'green'), (6.4, 1.6, 'gold'), (14, 10.6, 'pink')):
        fill(a, a.ell(x, y, 1.0), c)


@ui('note')
def _(a):
    fill(a, a.poly([(1.6, 1.6), (14.4, 1.6), (14.4, 10.6), (10.6, 14.4), (1.6, 14.4)]), 'gold', ball=(6, 6, 11, 10))
    fill(a, a.poly([(14.4, 10.6), (10.6, 10.6), (10.6, 14.4)]), R['gold'][3])
    for y in (4.6, 7.4, 10.2):
        fill(a, a.limb([(4, y), (11.6 if y < 9 else 8, y)], 0.5), R['gold'][3])


@ui('snow')
def _(a):
    for i in range(3):
        an = math.radians(30 + 60 * i)
        dx, dy = math.cos(an), math.sin(an)
        fill(a, a.limb([(8 - dx * 6.4, 8 - dy * 6.4), (8 + dx * 6.4, 8 + dy * 6.4)], 0.9), ['#FFFFFF', '#E9F8FF', '#BFE6FA', '#8CC4EA'])
    for i in range(6):
        an = math.radians(30 + 60 * i)
        fill(a, a.ell(8 + math.cos(an) * 6, 8 + math.sin(an) * 6, 1.4), '#FFFFFF')


@ui('xmas')
def _(a):
    fill(a, rect(a, 6.8, 12, 9.2, 15), 'brown')
    for y, r in ((13, 6.4), (9, 5), (5.4, 3.6)):
        fill(a, a.poly([(8, y - 6.4), (8 + r, y), (8 - r, y)]), 'green', line=R['green'][3])
    fill(a, star_shape(a, 8, 1.4, 2), '#FFD84F')
    for x, y, c in ((6, 11, '#F2604F'), (10, 11, '#FFD84F'), (8, 7, '#6BB9F5')):
        a.dot(x + 1, y + 1, c)


@ui('corn')
def _(a):
    c = fill(a, a.ell(8.6, 6.4, 3.2, 6, 14), 'gold')
    for x, y in ((8, 2), (10, 4), (7, 5), (9, 7), (7, 8), (10, 9)):
        a.stamp(['k'], x + 1, y + 1, {'k': R['gold'][3]}, c)
    fill(a, a.blob([(7, 15), (3, 11), (3, 6), (6.6, 9.4), (8, 13)]) | a.blob([(7, 15), (11.6, 12.4), (13, 8), (9, 10.6)]), 'green', line=R['green'][3])


@ui('balloon')
def _(a):
    fill(a, a.limb([(8, 12), (7, 13.6), (8.6, 15)], 0.5), 'gray')
    fill(a, a.ell(8, 6.4, 5.2, 5.8) | a.poly([(8, 10.6), (9.6, 13), (6.4, 13)]), 'red', ball=(7, 5.6, 6, 6.6))
    a.stamp(['w.', 'w.'], 6, 5, {'w': '#FFFFFF'})


@ui('candy')
def _(a):
    fill(a, a.limb([(8, 9), (8, 15)], 0.7), 'white')
    s = fill(a, a.ell(8, 6, 5.4), 'pink')
    fill(a, a.limb([(8, 6), (9.4, 4.6), (6.6, 3.4), (4.6, 6.6), (8, 9.4), (11.6, 6.6)], 0.6), '#FFFFFF', inside=s)


# small ones, for numbers in the middle of the text
@ui('star_s', 14, 14)
def _(a):
    fill(a, star_shape(a, 5.5, 5.4, 5.7, 0.56), 'gold', ball=(4.6, 4.6, 6, 6))
    a.dot(4, 4, '#FFFFFF')


@ui('fire_s', 14, 14)
def _(a):
    flame(a, 5, 0.72, 10.6)


@ui('shield_s', 14, 14)
def _(a):
    s = fill(a, a.blob([(5, 0.6), (9, 1.8), (8.8, 5.6), (5, 10.2), (1.2, 5.6), (1, 1.8)], 6), 'blue')
    fill(a, a.poly([(5, 0), (12, 0), (12, 12), (5, 12)]), R['blue'][2], inside=s)
    a.dot(3, 3, '#FFFFFF')


@ui('heart_s', 14, 14)
def _(a):
    fill(a, heart_shape(a, 5.5, 5.4, 0.74), 'pink')
    a.dot(3, 3, '#FFFFFF')


@ui('lock_s', 14, 14)
def _(a):
    fill(a, a.limb([(2.8, 5), (2.8, 2.8), (5, 1.2), (7.2, 2.8), (7.2, 5)], 0.7), 'gray')
    fill(a, rect(a, 1, 4.6, 9, 10), 'gold', line=R['gold'][3])
    a.stamp(['kk', 'kk'], 5, 7, {'k': INK})


@ui('paw_s', 14, 14)
def _(a):
    fill(a, a.ell(5.5, 7.4, 2.9, 2.3), 'orange')
    for x, y in ((1.6, 4.6), (4, 2), (7, 2), (9.4, 4.6)):
        fill(a, a.ell(x, y, 1.2, 1.4), 'orange')


@ui('check_s', 14, 14)
def _(a):
    fill(a, a.limb([(1.8, 5.4), (4.2, 7.8), (4.2, 7.8), (9, 2.4)], 1.3), 'green')


@ui('clock_s', 14, 14)
def _(a):
    fill(a, a.ell(5, 5, 4.6), 'white')
    a.stamp(['k..', 'k..', 'kkk'], 6, 4, {'k': INK})


@ui('ticket_s', 16, 12)
def _(a):
    fill(a, rect(a, 0.6, 1, 12.4, 7.6) - a.ell(0.4, 4.4, 1.2) - a.ell(12.6, 4.4, 1.2), 'gold')
    fill(a, star_shape(a, 5, 4.4, 2.4), 'red')


def sheet_preview(out, k, only=None):
    names = [n for n in ART if not only or any(n.startswith(o) for o in only)]
    cells = [(n, ART[n]()[0]) for n in names]
    cw, ch = max(i.width for _, i in cells) * k + 6, max(i.height for _, i in cells) * k + 14
    cols = max(1, 1900 // cw)
    im = Image.new('RGBA', (cols * cw, -(-len(cells) // cols) * ch), (236, 222, 196, 255))
    d = ImageDraw.Draw(im)
    for i, (n, pic) in enumerate(cells):
        x, y = i % cols * cw, i // cols * ch
        im.alpha_composite(pic.resize((pic.width * k, pic.height * k), Image.NEAREST), (x + 2, y + 11))
        d.text((x + 2, y), n.split('/')[1][:cw // 6], fill=(60, 40, 40))
    im.convert('RGB').save(out)
    return im.size


if __name__ == '__main__':
    sys.modules['art'] = sys.modules['__main__']
    import props  # noqa: F401  (the pictures of the scenes, of the homes and of the games register themselves)
    import homes  # noqa: F401
    import park  # noqa: F401
    args = sys.argv[1:]
    if args[:1] == ['--preview']:
        print(sheet_preview(args[1], int(args[2]) if len(args) > 2 else 4, args[3:]))
    else:
        path = os.path.join(OUT, 'anchors.json')
        anchors = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
        total = 0
        for name in args or list(ART):
            im, at = ART[name]()
            file = os.path.join(OUT, name + '.png')
            os.makedirs(os.path.dirname(file), exist_ok=True)
            save_indexed(im, file)
            total += os.path.getsize(file)
            if name.startswith('items/') and ART[name].holds:
                anchors[name.split('/')[1]] = list(at)
        open(path, 'w', encoding='utf-8').write(json.dumps(dict(sorted(anchors.items())), separators=(', ', ': ')) + '\n')
        print(len(args or ART), 'pictures,', total, 'bytes')
