#!/usr/bin/env python3
"""The pixel font of the titles: art/fonts/ninja-adventure.ttf (Pixel-boy & AAA, CC0) -> assets/fonts/ninja-adventure.woff2.

Keeps the letters of Portuguese and English and adds the signs the original does not have (the capital I with an
acute accent of FAMILIA and DIFICIL among them). Only needed when the font changes. Requires fonttools and brotli:
    python3 -m venv venv && venv/bin/pip install fonttools brotli && venv/bin/python tools/font.py

One pixel of the font is 2048/9 units: it is sharp at 9, 18, 27, 36... px."""
import os

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'fonts', 'ninja-adventure.ttf')
OUT = os.path.join(ROOT, 'assets', 'fonts', 'ninja-adventure.woff2')

font = TTFont(SRC)
glyf, hmtx, cmap = font['glyf'], font['hmtx'], font.getBestCmap()
glyphs = font.getGlyphSet()


def contours(name):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    out, cur = [], []
    for op in pen.value:
        cur.append(op)
        if op[0] in ('closePath', 'endPath'):
            out.append(cur)
            cur = []
    return out


def add(code, name, parts, advance):
    """parts: (contours, dx, dy)"""
    pen = TTGlyphPen(None)
    for shapes, dx, dy in parts:
        for shape in shapes:
            for op, args in shape:
                getattr(pen, op)(*[(x + dx, y + dy) for x, y in args])
    glyf[name] = pen.glyph()
    glyf[name].recalcBounds(glyf)
    hmtx[name] = (advance, getattr(glyf[name], 'xMin', 0))
    for table in font['cmap'].tables:
        if table.isUnicode():
            table.cmap[code] = name


adv = lambda ch: hmtx[cmap[ord(ch)]][0]
dot, dash, i = contours(cmap[ord('.')]), contours(cmap[ord('-')]), contours('I')
add(0xCD, 'Iacute', [(i, 0, 0), (contours('Eacute')[len(contours('E')):], 0, 0)], adv('I'))
add(0x2026, 'ellipsis', [(dot, k * adv('.'), 0) for k in range(3)], 3 * adv('.'))
add(0xB7, 'periodcentered', [(dot, 0, 455)], adv('.'))
add(0x2013, 'endash', [(dash, 0, 0)], adv('-'))
add(0x2014, 'emdash', [(dash, 0, 0)], adv('-'))
add(0xD7, 'multiply', [(contours('x'), 0, 0)], adv('x'))

keep = set(range(0x20, 0x7F)) | {ord(c) for c in 'ÁÀÂÃÉÊÍÓÔÕÚÜÇÑáàâãéêíóôõúüçñ¡¿©×·…–—'}
options = Options(flavor='woff2', desubroutinize=True, hinting=False)
subset = Subsetter(options)
subset.populate(unicodes=[c for c in keep if c in font.getBestCmap()])
subset.subset(font)
font.flavor = 'woff2'
font.save(OUT)
print('assets/fonts/ninja-adventure.woff2', len(font.getBestCmap()), 'letters,', os.path.getsize(OUT), 'bytes')
