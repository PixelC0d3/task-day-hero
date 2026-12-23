#!/usr/bin/env python3
"""App icons for the PWA (install on phone, tablet and PC), drawn from the first frame of Capi (art/pets/capi.png).

Writes, in assets/icons/ (NAME = the drawing of now):
  NAME-192.png, NAME-512.png                    "any" icons, rounded corners (Android, Windows, ChromeOS, macOS)
  NAME-maskable-192.png, NAME-maskable-512.png  full-bleed, Capi's face inside the safe circle (Android adaptive icons)
  NAME-touch.png (180)                          full-bleed, no transparency (iPhone / iPad home screen)
  NAME-32.png                                   browser tab
and favicon.ico (16, 32, 48) at the project root.

An installed app only looks for a new icon when its address in the manifest changes: when the drawing changes, change
NAME, erase the old files and fix manifest.webmanifest, index.html (the opening too) and APP.icon and APP.iconSince in
src/js/config.js. Even then, who has the app keeps the old icon until accepting the new one in the browser's menu (PC),
for some days (Android) or until installing again (iPhone and iPad): the app itself shows how (src/js/ui/pwa.js).

The art is pixel art: everything is drawn on a grid of 64 (60 for the iPhone) and scaled by whole numbers, so the
pixels stay sharp. Change Capi in the Pixel Studio and run again:
    python3 tools/icons.py
Needs Pillow (pip install pillow).
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'art'
OUT = ROOT / 'assets' / 'icons'
NAME = 'hero'  # 1.7.0: Capi with the hero cape
WEAR = [('back', 'flying_cape'), ('head', 'orange')]

LINE = (46, 29, 41, 255)
SKY, SUN = (255, 197, 61, 255), (255, 231, 146, 255)
GRASS, TURF = (131, 207, 85, 255), (94, 170, 66, 255)


def capi():
    """Capi standing, with what she wears (WEAR)."""
    meta, anchors = (json.loads((ART / f).read_text()) for f in ('pets/capi.json', 'anchors.json'))
    im = Image.open(ART / 'pets' / 'capi.png').convert('RGBA').crop((0, 0, *meta['frame']))
    out = Image.new('RGBA', (im.width + 16, im.height + 16), (0, 0, 0, 0))  # what she wears goes out of the frame
    out.alpha_composite(im, (8, 12))
    for slot, item in WEAR:
        (x, y), (ax, ay) = meta['moves'][slot][0], anchors[item]
        out.alpha_composite(Image.open(ART / 'items' / f'{item}.png').convert('RGBA'), (int(x * 2) - ax + 8, int(y * 2) - ay + 12))
    return out.crop(out.getbbox())


def disc(d, cx, cy, r, color):
    """A circle made of rows of pixels (no smoothing)."""
    for y in range(-r, r + 1):
        w = int((r * r - y * y) ** 0.5 + 0.5)
        d.rectangle([cx - w, cy + y, cx + w, cy + y], fill=color)


def scene(grid):
    im = Image.new('RGBA', (grid, grid), SKY)
    d = ImageDraw.Draw(im)
    disc(d, grid // 2, grid // 2 - 2, grid * 7 // 16, SUN)
    top = grid * 13 // 16
    d.rectangle([0, top, grid, grid], fill=GRASS)
    for x in range(0, grid, 6):
        d.rectangle([x, top - 1, x + 2, top], fill=GRASS)
    d.rectangle([0, top + grid // 9, grid, grid], fill=TURF)
    return im


def full(grid, rounded):
    """Capi whole, on the grass, with a star. The end of the cape goes behind the frame."""
    im, pet = scene(grid), capi()
    room = Image.new('RGBA', (grid + pet.width, grid), (0, 0, 0, 0))
    room.alpha_composite(pet, (4, grid - pet.height - 6))
    im.alpha_composite(room.crop((0, 0, grid, grid)))
    star = Image.open(ART / 'ui' / 'star.png').convert('RGBA')
    im.alpha_composite(star, (grid - star.width - 5, 5))
    if rounded:
        box, r = [0, 0, grid - 1, grid - 1], grid // 6
        mask = Image.new('L', im.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle(box, radius=r, fill=255)
        im.putalpha(mask)
        ImageDraw.Draw(im).rounded_rectangle(box, radius=r, outline=LINE, width=2)
    return im


def face(grid, zoom=1, cx=22, cy=22):
    """Only the face, for the small sizes and for the icons the launcher cuts. (cx, cy) = its middle in the figure."""
    im, pet = scene(grid), capi()
    pet = pet.resize((pet.width * zoom, pet.height * zoom), Image.NEAREST)
    im.alpha_composite(pet.crop((max(0, cx * zoom - grid // 2), max(0, cy * zoom - grid // 2), pet.width, min(pet.height, cy * zoom + grid - grid // 2))),
                       (max(0, grid // 2 - cx * zoom), max(0, grid // 2 - cy * zoom)))
    return im


def save(im, size, name, flat=False):
    out = im.resize((size, size), Image.NEAREST)
    if flat:
        out = out.convert('RGB')
    out = out.quantize(64, method=Image.Quantize.FASTOCTREE if not flat else Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out.save(OUT / name, optimize=True)
    print('wrote', (OUT / name).relative_to(ROOT), out.size, (OUT / name).stat().st_size, 'B')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    any_icon = full(64, True)                         # 64 → 192 (x3) and 512 (x8)
    save(any_icon, 192, f'{NAME}-192.png')
    save(any_icon, 512, f'{NAME}-512.png')
    mask = face(64)                                   # the face inside the central 80 % circle
    save(mask, 192, f'{NAME}-maskable-192.png', flat=True)
    save(mask, 512, f'{NAME}-maskable-512.png', flat=True)
    save(full(60, False), 180, f'{NAME}-touch.png', flat=True)  # 60 → 180 (x3); iOS rounds the corners itself
    small = face(32, 1, 18, 17)
    save(small, 32, f'{NAME}-32.png', flat=True)
    face(48, 1, 21, 23).save(ROOT / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)], append_images=[small.resize((16, 16), Image.BOX), small])
    print('wrote favicon.ico', (ROOT / 'favicon.ico').stat().st_size, 'B')


if __name__ == '__main__':
    main()
