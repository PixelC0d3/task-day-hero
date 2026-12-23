#!/usr/bin/env python3
"""Builds the itch.io page images (cover, hero, description banners, sidebar screenshots) in docs/itch/img
from the app captures in .playwright-mcp/shots (made by tools/itch-shots.js). Run: npm run itch:images"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
SHOTS = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / '.playwright-mcp/shots'
OUT = ROOT / 'docs/itch/img'
(OUT / 'screenshots').mkdir(parents=True, exist_ok=True)
FONT = str(ROOT / 'art/fonts/ninja-adventure.ttf')
INK = (43, 36, 32)
BROWN = (122, 62, 18)
CREAM = (255, 248, 238)


def gradient(w, h, stops):
    """Diagonal gradient like the welcome screen (160deg)."""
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


WARM = [(0, (247, 201, 139)), (0.45, (244, 168, 106)), (1, (233, 140, 119))]
SOFT = [(0, (255, 244, 228)), (1, (252, 222, 196))]


def with_orange(im, orange):
    """Capi with the orange on her head, on the point where the app puts it."""
    x, y = json.loads((ROOT / 'art/pets/capi.json').read_text(encoding='utf-8'))['moves']['head'][0]
    ax, ay = json.loads((ROOT / 'art/anchors.json').read_text(encoding='utf-8'))['orange']
    left, top = round(x * 2 - ax), round(y * 2 - ay)
    out = Image.new('RGBA', (im.width, im.height + max(0, -top)), (0, 0, 0, 0))
    out.alpha_composite(im, (0, out.height - im.height))
    out.alpha_composite(orange, (left, top + out.height - im.height))
    return out


def sprite(name, scale):
    fw, fh = json.loads((ROOT / f'art/pets/{name}.json').read_text(encoding='utf-8'))['frame']
    im = Image.open(ROOT / f'art/pets/{name}.png').convert('RGBA').crop((0, 0, fw, fh - 2))  # first frame, standing
    if name == 'capi':  # with her orange, like in the app
        orange = Image.open(ROOT / 'art/items/orange.png').convert('RGBA')
        im = with_orange(im, orange)
    return im.resize((im.width * scale, im.height * scale), Image.NEAREST)


def text_center(d, cx, y, s, size, fill, spacing=0, max_w=None):
    """Pixel font like the app's titles: upper case, a wide gap between words; shrinks to fit max_w."""
    s = s.upper()
    while True:
        f = ImageFont.truetype(FONT, size)
        widths = [d.textlength(ch, font=f) + (size * 0.35 if ch == ' ' else 0) + spacing for ch in s]
        w = sum(widths) - spacing
        if not max_w or w <= max_w or size <= 10:
            break
        size -= 1
    x = cx - w / 2
    for ch, cw in zip(s, widths):
        d.text((x, y), ch, font=f, fill=fill)
        x += cw
    return size


def pets_row(img, names, scale, cx, ground_y, gap):
    sps = [sprite(n, scale) for n in names]
    total = sum(s.width for s in sps) + gap * (len(sps) - 1)
    x = cx - total // 2
    for s in sps:
        img.alpha_composite(s, (int(x), ground_y - s.height))
        x += s.width + gap


def title_card(w, h, title_lines, title_size, sub, sub_size, pets, scale, out):
    img = gradient(w, h, WARM).convert('RGBA')
    d = ImageDraw.Draw(img)
    y = int(h * 0.12)
    for line in title_lines:
        text_center(d, w / 2, y, line, title_size, INK, spacing=2, max_w=w * 0.9)
        y += int(title_size * 1.05)
    text_center(d, w / 2, y + 10, sub, sub_size, BROWN, spacing=1, max_w=w * 0.86)
    ground = int(h * 0.86)
    d.rectangle([int(w * 0.12), ground, int(w * 0.88), ground + max(6, scale * 2)], fill=(212, 150, 104))
    pets_row(img, pets, scale, w // 2, ground, scale * 4)
    img.convert('RGB').save(out, optimize=True)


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


title_card(630, 500, ['TASK DAY', 'HERO'], 78, 'house chores with Brazilian pets', 24,
           ['caramelo', 'capi', 'mingau'], 3, OUT / 'cover.png')
title_card(1260, 520, ['TASK DAY HERO'], 104, 'house chores become an adventure', 34,
           ['bicudo', 'caramelo', 'capi', 'mingau', 'soneca'], 4, OUT / 'hero.png')
banner(['p02-players.png', 'p03-home.png', 'p05-box-reveal.png'], OUT / '01-kids.png')
banner(['p06-pets.png', 'p07-bag.png', 'p09-trophies.png'], OUT / '02-collect.png')
banner(['p10-approve.png', 'p12-pot.png', 'p13-rewards.png'], OUT / '03-parents.png')
banner(['p14-play.png', 'p15-memory.png', 'p17-volley.png'], OUT / '04-play.png')

# sidebar screenshots: the real screens, in the order they tell the story
for i, s in enumerate(['p03-home', 'p04-box-shake', 'p06-pets', 'p02-players', 'p08-streak', 'p10-approve', 'p01-welcome'], 1):
    Image.open(SHOTS / f'{s}.png').convert('RGB').save(OUT / 'screenshots' / f'{i:02d}-{s[4:]}.png', optimize=True)
Image.open(SHOTS / 'd02-home.png').convert('RGB').save(OUT / 'screenshots' / '08-pc-home.png', optimize=True)

for f in sorted(OUT.rglob('*.png')):
    im = Image.open(f)
    print(f'{f.relative_to(OUT)}  {im.width}x{im.height}  {f.stat().st_size // 1024} KB')
