#!/usr/bin/env python3
"""App icons for the PWA (install on phone, tablet and PC) drawn from the Capi sprite.

Writes, in assets/icons/:
  icon-192.png, icon-512.png          "any" icons, rounded corners (Android, Windows, ChromeOS, macOS)
  maskable-192.png, maskable-512.png  full-bleed, Capi inside the safe circle (Android adaptive icons)
  apple-touch-icon.png (180)          full-bleed, no transparency (iPhone / iPad home screen)
  favicon-32.png                      browser tab
and favicon.ico (16, 32, 48) at the project root.

The art is pixel art: everything is drawn on a small grid and scaled up with
nearest neighbour, so the pixels stay sharp. Swap the Capi sprite and run again:
    python3 tools/icons.py
Needs Pillow (pip install pillow).
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'icons'
PET = ROOT / 'assets' / 'sprites' / 'pets' / 'capi.png'
STAR = ROOT / 'assets' / 'sprites' / 'ui' / 'star.png'

BG = (255, 227, 179, 255)      # warm sand
RIM = (217, 139, 58, 255)      # caramel (--caramel)
GROUND = (233, 196, 143, 255)  # shadow under the pet


def art(grid, pet_scale, rounded, star_on=True):
    """The icon on a grid x grid canvas. pet_scale: how many grid cells per sprite pixel.
    star_on=False for maskable icons: the launcher may cut everything outside the central 80 % circle."""
    pet = Image.open(PET).convert('RGBA')
    star = Image.open(STAR).convert('RGBA')
    im = Image.new('RGBA', (grid, grid), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = grid // 5 if rounded else 0
    d.rounded_rectangle([0, 0, grid - 1, grid - 1], radius=r, fill=BG, outline=RIM if rounded else None, width=max(1, grid // 32) if rounded else 0)
    pw, ph = pet.width * pet_scale, pet.height * pet_scale
    big = pet.resize((pw, ph), Image.NEAREST)
    x = (grid - pw) // 2
    y = (grid - ph) // 2 + (grid // 10 if star_on else 0)
    gy = y + ph - max(1, pet_scale)
    d.ellipse([x + pw // 8, gy - grid // 32, x + pw - pw // 8, gy + grid // 16], fill=GROUND)
    im.alpha_composite(big, (x, y))
    if not star_on:
        return im
    s = star.resize((star.width * pet_scale, star.height * pet_scale), Image.NEAREST)
    im.alpha_composite(s, (min(grid - s.width - grid // 10, x + pw - s.width // 2), max(grid // 10, y - s.height - grid // 32)))
    return im


def save(im, size, name, flatten=False):
    out = im.resize((size, size), Image.NEAREST)
    if flatten:
        flat = Image.new('RGB', out.size, BG[:3])
        flat.paste(out, mask=out.split()[3])
        out = flat
    out.save(OUT / name, optimize=True)
    print('wrote', (OUT / name).relative_to(ROOT), out.size)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    any_icon = art(32, 1, rounded=True)               # 32 → 192 (x6) and 512 (x16)
    save(any_icon, 192, 'icon-192.png')
    save(any_icon, 512, 'icon-512.png')
    save(any_icon, 32, 'favicon-32.png')
    mask = art(64, 2, rounded=False, star_on=False)   # pet inside the central 80 % circle
    save(mask, 192, 'maskable-192.png', flatten=True)
    save(mask, 512, 'maskable-512.png', flatten=True)
    apple = art(30, 1, rounded=False)                 # 30 → 180 (x6), iOS rounds the corners itself
    save(apple, 180, 'apple-touch-icon.png', flatten=True)
    any_icon.save(ROOT / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    print('wrote favicon.ico')


if __name__ == '__main__':
    main()
