#!/usr/bin/env python3
"""Builds the itch.io page images (cover, hero, description banners, sidebar screenshots) in docs/itch/img
from the app captures in .playwright-mcp/shots (made by tools/itch-shots.js). Run: npm run itch:images"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
SHOTS = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / '.playwright-mcp/shots'
OUT = ROOT / 'docs/itch/img'
(OUT / 'screenshots').mkdir(parents=True, exist_ok=True)
INK = (43, 36, 32)


def gradient(w, h, stops):
    """Diagonal gradient (160deg)."""
    img = Image.new('RGB', (w, h))
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = (0.35 * x / w + 0.65 * y / h)
            for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
                if t <= t1:
                    k = (t - t0) / (t1 - t0) if t1 > t0 else 0
                    px[x, y] = tuple(int(c0[i] + (c1[i] - c0[i]) * k) for i in range(3))
                    break
    return img


SOFT = [(0, (255, 244, 228)), (1, (252, 222, 196))]


def phone(shot, width):
    """A screenshot inside a dark rounded phone frame, with a soft shadow."""
    im = Image.open(shot).convert('RGB')
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    b, r = 12, 40
    fw, fh = im.width + 2 * b, im.height + 2 * b
    frame = Image.new('RGBA', (fw, fh), (0, 0, 0, 0))
    ImageDraw.Draw(frame).rounded_rectangle([0, 0, fw - 1, fh - 1], r, fill=INK + (255,))
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], r - b, fill=255)
    frame.paste(im, (b, b), mask)
    return frame


def banner(shots, out, w=1260, pw=340, pad=44):
    frames = [phone(SHOTS / s, pw) for s in shots]
    fh = max(f.height for f in frames)
    h = fh + 2 * pad
    img = gradient(w, h, SOFT).convert('RGBA')
    gap = (w - sum(f.width for f in frames)) / (len(frames) + 1)
    x = gap
    for f in frames:
        sh = Image.new('RGBA', (f.width + 60, f.height + 60), (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle([30, 38, f.width + 30, f.height + 38], 40, fill=(120, 70, 40, 70))
        sh = sh.filter(ImageFilter.GaussianBlur(14))
        img.alpha_composite(sh, (int(x) - 30, pad - 30))
        img.alpha_composite(f, (int(x), pad))
        x += f.width + gap
    img.convert('RGB').save(out, optimize=True)


# the cover and the top of the page are drawn by the app itself (tools/itch-shots.js)
for shot, name in (('a01-cover', 'cover'), ('a02-hero', 'hero')):
    Image.open(SHOTS / f'{shot}.png').convert('RGB').save(OUT / f'{name}.png', optimize=True)
banner(['p02-players.png', 'p03-home.png', 'p05-box-reveal.png'], OUT / '01-kids.png')
banner(['p18-shop.png', 'p06-pets.png', 'p07-bag.png'], OUT / '02-collect.png')
banner(['p11-panel.png', 'p19-tasks.png', 'p10-approve.png'], OUT / '03-parents.png')
banner(['p14-play.png', 'p15-memory.png', 'p17-volley.png'], OUT / '04-play.png')

# sidebar screenshots: the real screens, in the order they tell the story
for i, s in enumerate(['p03-home', 'p04-box-shake', 'p06-pets', 'p02-players', 'p08-streak', 'p10-approve', 'p01-welcome'], 1):
    Image.open(SHOTS / f'{s}.png').convert('RGB').save(OUT / 'screenshots' / f'{i:02d}-{s[4:]}.png', optimize=True)
Image.open(SHOTS / 'd02-home.png').convert('RGB').save(OUT / 'screenshots' / '08-pc-home.png', optimize=True)

for f in sorted(OUT.rglob('*.png')):
    im = Image.open(f)
    print(f'{f.relative_to(OUT)}  {im.width}x{im.height}  {f.stat().st_size // 1024} KB')
