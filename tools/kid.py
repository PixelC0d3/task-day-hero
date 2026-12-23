#!/usr/bin/env python3
"""The character of the kid (RF-PER-07): 6 hair styles, 3 outfits and the poses, drawn in key colors. The app stacks
the parts and swaps the key colors for the chosen ones (src/js/ui/looks.js).

    python3 tools/kid.py                        writes art/characters/parts.png
    python3 tools/kid.py --preview out.png 4    the 6 ready-made looks in every pose, enlarged

Parts, one 40 x 44 cell each, in the order of CELLS. From back to front: back hair, body, head, face, front hair."""
import os
import re
import sys

from PIL import Image

from pixelart import Art, mix, rgb, save_indexed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art', 'characters', 'parts.png')
W, H, COLS = 40, 44, 7
INK, EYE = '#2E1D29', '#24141F'

# key colors: shine, light, main, shade, line
HAIR = ['#FF9F9F', '#FF6060', '#FF0000', '#B00000']
SKIN = ['#A0FFA0', '#50FF50', '#00FF00', '#00B000']
TOP = ['#FFFFA0', '#FFFF50', '#FFFF00', '#B0B000']
BOTTOM = ['#A0FFFF', '#50FFFF', '#00FFFF', '#00B0B0']
SHOES = ['#FFC080', '#FFC080', '#FF8000', '#B05800']
HAIR_LINE, SKIN_LINE, TOP_LINE, BOTTOM_LINE = '#700000', '#007000', '#707000', '#007070'
IRIS, BLUSH = '#0000FF', '#FF00FF'
KEYS = {'hair': HAIR + [HAIR_LINE], 'skin': SKIN + [SKIN_LINE], 'top': TOP + [TOP_LINE], 'bottom': BOTTOM + [BOTTOM_LINE], 'shoes': SHOES[1:], 'eyes': [IRIS], 'blush': [BLUSH]}

STYLES = ['pigtails', 'long', 'puffs', 'short', 'curly', 'cap']
OUTFITS = ['dress', 'skirt', 'pants']
CELLS = ['back_' + s for s in STYLES[:3]] + ['back_curly'] + ['body_%s_%s' % (o, a) for o in OUTFITS for a in ('down', 'up')] + \
    ['head', 'face_open', 'face_closed', 'face_happy'] + ['hair_' + s for s in STYLES]
SOFT = (-0.36, -0.52, 0.775)


def head_shape(a):
    return a.blob([(9.8, 14), (11.2, 8), (20, 5), (28.8, 8), (30.2, 14), (29.6, 20.4), (25.6, 24.6), (20, 25.6), (14.4, 24.6), (10.4, 20.4)])


def mirror(pts):
    return [(40 - x, y) for x, y in pts]


# ---------------------------------------------------------------- body
def body(outfit, arms):
    a = Art(W, H)
    skirt = outfit != 'pants'
    for x in (16.4, 23.6):
        if skirt:
            a.layer(a.limb([(x, 34), (x, 41)], 2.0), SKIN, line=SKIN_LINE, levels=(2, 0.7, 0.0))
        else:
            a.layer(a.blob([(x - 3.4, 31), (x + 3.4, 31), (x + 3, 36), (x + 2.8, 41.4), (x - 2.8, 41.4), (x - 3, 36)]), BOTTOM, line=BOTTOM_LINE, ball=(x - 0.6, 34, 4.4, 9), levels=(2, 0.72, 0.02))
        out = -0.8 if x < 20 else 0.8
        a.layer(a.ell(x + out, 41.5, 3.4, 1.9, power=2.6), SHOES, line=INK, levels=(2, 0.35, -0.25))
    up = arms == 'up'
    for side in (0, 1):
        pts = [(14, 28), (8.6, 25.4), (6, 19.6)] if up else [(14, 28.4), (10.8, 31.4), (10.4, 35)]
        pts = mirror(pts) if side else pts
        a.layer(a.limb(pts, 2.0, 1.9), SKIN, line=SKIN_LINE, levels=(2, 0.6, -0.1 if side else -0.3))
    if outfit == 'dress':
        gown = a.blob([(15.4, 24), (24.6, 24), (26.2, 29.4), (28.8, 34), (30.6, 38.2), (20, 39.6), (9.4, 38.2), (11.2, 34), (13.8, 29.4)])
        area = a.layer(gown, TOP, line=TOP_LINE, ball=(19, 30.4, 11.4, 10.6), light=SOFT, levels=(0.96, 0.74, 0.12))
        a.layer(a.limb([(12.6, 31.4), (20, 32.6), (27.4, 31.4)], 0.7), TOP_LINE, inside=area)
        a.layer(a.limb([(8, 37.6), (20, 39), (32, 37.6)], 0.7), TOP[0], inside=area)
        for x0, x1 in ((16.6, 15.4), (23.4, 24.6)):
            a.layer(a.limb([(x0, 33.6), (x1, 37)], 0.5), TOP[3], inside=area)
    else:
        shirt = a.blob([(15.2, 24), (24.8, 24), (26.4, 29), (26.6, 33.6), (20, 34.4), (13.4, 33.6), (13.6, 29)])
        a.layer(shirt, TOP, line=TOP_LINE, ball=(19, 28, 9, 8.4), light=SOFT, levels=(0.96, 0.74, 0.12))
        if outfit == 'skirt':
            area = a.layer(a.blob([(13.6, 31.6), (20, 32.4), (26.4, 31.6), (29.6, 37.8), (20, 39.4), (10.4, 37.8)]), BOTTOM, line=BOTTOM_LINE, ball=(19, 33, 11, 7.6), light=SOFT, levels=(0.96, 0.7, 0.1))
            for x0, x1 in ((16.4, 14.6), (20, 20), (23.6, 25.4)):
                a.layer(a.limb([(x0, 34), (x1, 38)], 0.5), BOTTOM[3], inside=area)
        else:
            a.layer(a.blob([(13.6, 32), (20, 32.8), (26.4, 32), (26.8, 35), (20, 36.4), (13.2, 35)]), BOTTOM, ball=(19, 32, 9, 5), levels=(2, 0.72, 0.0))
            a.layer({(20, y) for y in range(35, 42)}, BOTTOM_LINE, inside=set(a.px))
    for side in (0, 1):  # short sleeves over the arms
        pts = [(14.6, 26.8), (11, 26.4)] if up else [(14.8, 26.6), (12.2, 29.2)]
        pts = mirror(pts) if side else pts
        a.layer(a.limb(pts, 2.7, 2.6), TOP, line=TOP_LINE, levels=(2, 0.5, 0.2 if side else -0.4))
    a.stamp(['tttttt', '.tttt.'], 17, 25, {'t': SKIN[3]})  # neck, in the shadow of the head
    a.outline(INK)
    return a


# ---------------------------------------------------------------- head and face
def head():
    a = Art(W, H)
    for x in (9.2, 30.8):
        a.layer(a.ell(x, 17.2, 2.2, 2.5), SKIN, line=SKIN_LINE, levels=(2, 0.5, 0.1))
        a.layer({(round(x - 0.5), 17), (round(x - 0.5), 18)}, SKIN[3])
    a.layer(head_shape(a), SKIN, line=None, ball=(19, 14.4, 12.4, 12.4), light=SOFT, levels=(0.965, 0.74, 0.14))
    a.outline(INK)
    return a


def face(kind):
    a = Art(W, H)
    eye = {'open': ['.KK.', 'KWKK', 'KWKK', 'KKcK', 'KccK', '.KK.'], 'closed': ['....', '....', '....', 'K..K', '.KK.', '....'], 'happy': ['....', '....', '.KK.', 'K..K', '....', '....']}[kind]
    for x in (13, 23):
        a.stamp(eye, x, 14, {'K': EYE, 'W': '#FFFFFF', 'c': IRIS})
    for x in (11, 26):
        a.stamp(['bbb', 'bbb'] if kind == 'happy' else ['bbb', '.b.'] if x < 20 else ['bbb', '.b.'], x, 20, {'b': BLUSH})
    if kind == 'happy':
        a.stamp(['MMMMMM', '.MRRM.', '..MM..'], 17, 20, {'M': '#7A2B3A', 'R': '#F07F86'})
    else:
        a.stamp(['s..s', '.ss.'], 18, 21, {'s': '#8E3B43'})
    return a


# ---------------------------------------------------------------- hair
def finish(a, face_area):
    """Outline: dark outside, hair tone where the hair ends over the face, with its shadow on the skin below."""
    hair = set(a.px)
    for x, y in hair:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in hair and 0 <= q[0] < W and 0 <= q[1] < H:
                a.px[q] = rgb(HAIR_LINE if q in face_area else INK)
    for x, y in [q for q in a.px if q not in hair and q in face_area]:
        q = (x, y + 1)
        if q not in a.px and q in face_area:
            a.px[q] = rgb(SKIN[3])
    return a


def back(style):
    a = Art(W, H)
    if style == 'long':
        a.layer(a.blob([(20, 3), (30, 5), (34.4, 13), (34.6, 24), (35.4, 33), (30.6, 35.4), (20, 33), (9.4, 35.4), (4.6, 33), (5.4, 24), (5.6, 13), (10, 5)]), HAIR, ball=(19, 17, 17, 19), light=SOFT, levels=(2, 0.86, 0.36))
        for x in (7.4, 32.6):
            a.layer(a.limb([(x, 22), (x + (0.8 if x > 20 else -0.8), 32)], 0.5), HAIR[3], inside=set(a.px))
    elif style == 'pigtails':
        for side in (0, 1):
            pts = [(9, 11), (3.8, 13.6), (3.4, 20), (5.6, 26)]
            pts = mirror(pts) if side else pts
            x = pts[2][0]
            a.layer(a.limb(pts, 3.4, 1.3), HAIR, ball=(x - 0.4, 17, 4.6, 10), levels=(0.95, 0.6, 0.16 if side else -0.1))
    elif style == 'puffs':
        for x in (7.6, 32.4):
            puff = a.ell(x, 7.6, 5.2, 5)
            for dx, dy in ((-4, 0), (-2.8, -3.2), (1, -4.2), (3.8, -2.6), (4.2, 1), (2, 3.8), (-3, 3.2)):
                puff = puff | a.ell(x + dx, 7.6 + dy, 2.1, 2.1)
            a.layer(puff, HAIR, ball=(x - 0.4, 7.4, 6.8, 6.8), light=SOFT, levels=(0.97, 0.74, 0.2))
    elif style == 'curly':
        blob = a.ell(20, 12, 13.4, 11.4)
        for x, y in ((6.4, 13), (7.4, 8), (11.6, 3.6), (17, 2), (23, 2), (28.4, 3.6), (32.6, 8), (33.6, 13), (32.8, 18), (7.2, 18)):
            blob = blob | a.ell(x, y, 3.0, 2.8)
        a.layer(blob, HAIR, ball=(18.6, 11, 15.4, 13.4), light=SOFT, levels=(0.98, 0.78, 0.3))
    a.outline(INK)
    return a


CROWN = [(8.6, 17), (7.6, 11), (10, 5.4), (15, 2.4), (20, 2), (25, 2.6), (30, 5.4), (32.4, 11), (31.4, 17)]


def front(style):
    a = Art(W, H)
    skull = head_shape(a).pixels()
    ball, kw = (18.6, 11.6, 14, 11.6), dict(light=SOFT, levels=(0.965, 0.8, 0.34))
    if style == 'short':
        area = a.layer(a.blob(CROWN + [(29.8, 14), (28.6, 10.6), (25.6, 9.8), (23.4, 12.4), (20.6, 9.6), (16.4, 12.6), (14, 9.8), (11.4, 11.4), (10.4, 14)]), HAIR, ball=ball, **kw)
        for pts in ([(20, 2.6), (22.8, 1.2), (23.6, 3)], [(14, 3), (15.2, 1.4), (17.4, 2.8)]):
            a.layer(a.limb(pts, 1.1, 0.8), HAIR[1])
        for pts in ([(14, 5.4), (12.4, 9)], [(20.4, 4.4), (20.6, 8)], [(26, 5.4), (27.6, 9)]):
            a.layer(a.limb(pts, 0.45), HAIR[3], inside=area)
    elif style == 'curly':
        blob = a.ell(20, 6.6, 11.4, 4.6)
        for x, y, r in ((9.6, 11, 3), (12.4, 7.6, 3.4), (14.4, 10.4, 2.4), (18, 9.4, 2.8), (22.2, 9.8, 2.8), (26, 10, 2.6), (28.4, 7.6, 3.2), (30.6, 11.4, 2.8), (9.4, 14.6, 1.8), (30.8, 14.8, 1.8)):
            blob = blob | a.ell(x, y, r, r * 0.94)
        area = a.layer(blob, HAIR, ball=(18.6, 10, 15, 12), **kw)
        for x, y in ((12, 5.6), (17.4, 4.4), (23, 5), (27.4, 7), (14.6, 8.6), (20.4, 8), (25, 9)):
            a.stamp(['.ss', 's..'], round(x), round(y), {'s': HAIR[3]}, area)
        for x, y in ((11, 4), (16, 3), (13, 7), (21, 4)):
            a.stamp(['hh'], x, y, {'h': HAIR[0]}, area)
    elif style == 'long':
        area = a.layer(a.blob([(7.4, 21), (6.6, 12), (9.4, 5.4), (15, 2.4), (20, 1.6), (25, 2.4), (30.6, 5.4), (33.4, 12), (32.6, 21), (30.4, 22.6), (29.8, 15), (28, 10.6), (22, 9), (17.4, 12.4), (12, 13.4), (10.2, 16), (9.6, 22.6)]), HAIR, ball=ball, **kw)
        for pts in ([(23, 3.4), (18.4, 7), (14.4, 11.4)], [(23.6, 3.4), (28, 7), (30.6, 12)]):
            a.layer(a.limb(pts, 0.45), HAIR[3], inside=area)
        a.stamp(['.yy.', 'yWyy', 'yyyo', '.oo.'], 26, 6, {'y': '#FFD45A', 'W': '#FFF6CC', 'o': '#D99A2E'})
        a.stamp(['i.', '.i', '.i', 'i.'], 30, 6, {'i': HAIR_LINE})
    elif style == 'pigtails':
        area = a.layer(a.blob(CROWN + [(30, 13.6), (28, 11), (24, 12.2), (20, 11.4), (16, 12.2), (12, 11), (10, 13.6)]), HAIR, ball=ball, **kw)
        a.layer(a.limb([(20, 1), (20, 10.6)], 0.45), HAIR[3], inside=area)
        for pts in ([(15, 4.4), (13.6, 9.6)], [(25, 4.4), (26.4, 9.6)]):
            a.layer(a.limb(pts, 0.4), HAIR[3], inside=area)
    elif style == 'puffs':
        area = a.layer(a.blob([(8.8, 15), (8.4, 10), (11, 5.4), (15.6, 3.4), (20, 2.8), (24.4, 3.4), (29, 5.4), (31.6, 10), (31.2, 15), (29.8, 12), (26.6, 8.6), (20, 7.6), (13.4, 8.6), (10.2, 12)]), HAIR, ball=ball, **kw)
        a.layer(a.limb([(20, 2.4), (20, 7)], 0.45), HAIR[3], inside=area)
    elif style == 'cap':
        area = a.layer(a.blob([(8.6, 17.4), (7.8, 12), (9, 8), (31, 8), (32.2, 12), (31.4, 17.4), (29.8, 14.4), (28.8, 12), (24, 11.4), (20, 12.8), (16, 11.4), (11.2, 12), (10.2, 14.4)]), HAIR, ball=ball, **kw)
    finish(a, skull)
    red, white = ['#FF9A85', '#F26A58', '#D9433C', '#A82F35'], ['#FFFFFF', '#FFFFFF', '#F2E9E4', '#CDBFC4']
    if style == 'pigtails':  # ribbons
        for x in (6, 31):
            a.stamp(['PP.PP', 'PLPLP', '.DPD.', 'PP.PP'][:3], x - 1, 9, {'P': '#FF6B9E', 'L': '#FFC0D6', 'D': '#C93E74'})
            for i in range(5):
                for q in ((x - 1 + i, 8), (x - 1 + i, 12)):
                    if q not in a.px:
                        a.px[q] = rgb(INK)
    elif style == 'puffs':  # headband
        band = a.layer(a.blob([(9, 11), (13, 6.4), (20, 4.8), (27, 6.4), (31, 11), (29.4, 10.6), (26, 8), (20, 6.8), (14, 8), (10.6, 10.6)]), ['#9FE8DC', '#55C9B8', '#2FA399', '#1E7A78'], line=None, ball=(17, 9, 14, 7), levels=(0.96, 0.6, 0.0), inside=area | skull)
        for x in (10, 29):
            a.stamp(['WW', 'WW'], x - (1 if x > 20 else 0), 6, {'W': '#FFD45A'})
    elif style == 'cap':
        dome = a.layer(a.blob([(8.4, 9.8), (9.4, 5.6), (14, 2.8), (20, 2.2), (26, 2.8), (30.6, 5.6), (31.6, 9.8), (20, 10.8)]), red, line=INK, ball=(18, 7, 13, 8.4), light=SOFT, levels=(0.965, 0.74, 0.2))
        a.layer(a.blob([(16, 9.6), (17, 3.6), (20, 2.4), (23, 3.6), (24, 9.6)]), white, inside=dome, ball=(19, 6, 6, 7), levels=(2, 0.5, 0.0))
        a.stamp(['.R.', 'RRR', '.R.'], 19, 4, {'R': '#F2A93B'})
        a.layer(a.blob([(7, 9), (14, 8.4), (26, 8.4), (33, 9), (34, 11.4), (27, 11.6), (20, 12.4), (13, 11.6), (6, 11.4)]), red, line=INK, ball=(18, 9, 17, 4), levels=(2, 0.7, 0.0))
        a.layer(a.ell(20, 2, 1.6, 0.9), red[2])
        ring = {q for x, y in a.px for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)) if q not in a.px and 0 <= q[0] < W and 0 <= q[1] < 13}
        for q in ring:
            if q not in skull:
                a.px[q] = rgb(INK)
    return a


def cell(name):
    kind, _, rest = name.partition('_')
    if kind == 'back':
        return back(rest)
    if kind == 'body':
        return body(*rest.split('_'))
    if kind == 'head':
        return head()
    return face(rest) if kind == 'face' else front(rest)


# ---------------------------------------------------------------- the same stacking and recoloring as src/js/ui/looks.js
FRAMES = [('down', 'open', 0), ('down', 'open', 1), ('down', 'closed', 0), ('up', 'happy', -1)]


def look_table():
    """Colors and ready-made looks, read from src/js/content.js."""
    js = open(os.path.join(ROOT, 'src/js/content.js'), encoding='utf-8').read()
    opts = js[js.index('const LOOK_OPTIONS'):js.index('/* The 6 GDD')]
    group = lambda name: {k: re.findall(r'#[0-9A-Fa-f]{6}', v) for k, v in re.findall(r"(\w+): (\[[^\]]*\]|'#\w+')", opts[opts.index(name + ': {'):].split('\n  }')[0].split('{', 1)[1])}
    looks = {}
    for name, text in re.findall(r"  ((?:girl|boy)_\d): \{([^}]*)\}", js):
        looks[name] = dict(re.findall(r"(\w+): '(\w+)'", text))
    return {g: group(g) for g in ('hairColor', 'skin', 'eyes', 'cloth', 'shoes')}, looks


def tones(kind, c):
    """The 5 tones of a color of the look editor. Same rule in looks.js."""
    white, dark = '#FFFFFF', '#1C1030'
    if kind == 'hair':
        return [mix(c[1], white, .3), rgb(c[1]), rgb(c[0]), mix(c[0], dark, .32), mix(c[0], dark, .6)]
    if kind == 'skin':
        return [mix(c[0], white, .45), mix(c[0], white, .18), rgb(c[0]), rgb(c[1]), mix(c[1], '#4A1420', .5)]
    if kind == 'cloth':
        return [mix(c[0], white, .45), mix(c[0], white, .2), rgb(c[0]), rgb(c[1]), mix(c[1], dark, .45)]
    return [mix(c[0], white, .3), rgb(c[0]), mix(c[0], dark, .35)]


def compose(parts, look, options):
    keys = {}
    pairs = [('hair', 'hair', options['hairColor'][look['hairColor']]), ('skin', 'skin', options['skin'][look['skin']]), ('top', 'cloth', options['cloth'][look['top']]),
             ('bottom', 'cloth', options['cloth'][look['bottom']]), ('shoes', 'shoes', options['shoes'][look['shoes']])]
    for key, kind, c in pairs:
        keys.update({rgb(k): v for k, v in zip(KEYS[key], tones(kind, c))})
    keys[rgb(IRIS)] = rgb(options['eyes'][look['eyes']][0])
    keys[rgb(BLUSH)] = rgb(options['skin'][look['skin']][2])
    out = Image.new('RGBA', (W * len(FRAMES), H))
    for f, (arms, eyes, dy) in enumerate(FRAMES):
        im = Image.new('RGBA', (W, H))
        for name in ('back_' + look['hair'], 'body_%s_%s' % (look['outfit'], arms), 'head', 'face_' + eyes, 'hair_' + look['hair']):
            if name in parts:
                p = Image.new('RGBA', (W, H))
                p.paste(parts[name], (0, 0 if name.startswith('body') else dy))
                im.alpha_composite(p)
        out.paste(im, (f * W, 0))
    out.putdata([keys.get(p[:3], p[:3]) + (255,) if p[3] else (0, 0, 0, 0) for p in out.getdata()])
    return out


if __name__ == '__main__':
    parts = {name: cell(name).image() for name in CELLS}
    if sys.argv[1:2] == ['--preview']:
        options, looks = look_table()
        k = int(sys.argv[3]) if len(sys.argv) > 3 else 4
        im = Image.new('RGBA', (W * 4 * 3 * k, H * 2 * k), (236, 222, 196, 255))
        for i, look in enumerate(looks.values()):
            s = compose(parts, look, options)
            im.alpha_composite(s.resize((s.width * k, s.height * k), Image.NEAREST), (i % 3 * W * 4 * k, i // 3 * H * k))
        im.convert('RGB').save(sys.argv[2])
    else:
        rows = -(-len(CELLS) // COLS)
        im = Image.new('RGBA', (W * COLS, H * rows))
        for i, name in enumerate(CELLS):
            im.paste(parts[name], (i % COLS * W, i // COLS * H))
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        print(len(CELLS), 'parts,', save_indexed(im, OUT), 'colors,', os.path.getsize(OUT), 'bytes')
