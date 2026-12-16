#!/usr/bin/env python3
"""Builds a pet animation sheet from third-party strips (RF-V1-04), e.g. the "Cute Capybara" pack.

Each state comes from one PNG strip (frames side by side). If the strip has several rows
(directions), pick the row with :ROW. The frames of all states are trimmed together to the
smallest box that holds every frame, so the pet stands on the ground and does not jump around.

  python3 tools/pet_sheet.py capi --frame 32x32 --density 2 \\
      idle=~/Downloads/Capybara/Idle.png:2 happy=~/Downloads/Capybara/Happy.png:2 \\
      sad=~/Downloads/Capybara/Sad.png:2 sleep=~/Downloads/Capybara/Sleep.png:2 \\
      party=~/Downloads/Capybara/Party.png:2 walk=~/Downloads/Capybara/Walk.png:2 \\
      --fps 6 --credit "Kalengo Phiri — Cute Capybara" --url https://kalengophiri.itch.io/cute-capybara \\
      --license "itch.io asset license (no redistribution)"

  --frame WxH   size of one frame in the strips (required)
  --density N   pixels per logical pixel; 2 makes a 32 px frame as big as a 16 px one (default: fit the
                height of the built-in sprite of that pet)
  --fps N       frames per second for every state (a state can override: idle=file.png:ROW:FPS)
  --no-trim     keep the full frames
  --flip        mirror horizontally (the built-in pets look to the left)

Writes assets/sprites/pets/anim/<pet>.png and <pet>.json (replacing the generated ones) and
regenerates the CSS and src/js/generated/pet-anims.js. Requires Pillow.
"""
import argparse, json, os, sys
from PIL import Image, ImageOps

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprites  # noqa: E402  (same folder)


def builtin_anchors(pet):
    """Reads the accessory points of a pet from src/js/content.js."""
    import re
    text = open(os.path.join(sprites.ROOT, 'src', 'js', 'content.js'), encoding='utf-8').read()
    m = re.search(r"id: '%s'.*?anchors: \{([^}]*)\}" % re.escape(pet), text)
    if not m:
        return None
    return {k: (int(x), int(y)) for k, x, y in re.findall(r'(\w+): \[(-?\d+), (-?\d+)\]', m.group(1))}


def main():
    ap = argparse.ArgumentParser(description='Build a pet animation sheet from PNG strips.')
    ap.add_argument('pet')
    ap.add_argument('states', nargs='+', help='state=path.png[:row[:fps]]')
    ap.add_argument('--frame', required=True)
    ap.add_argument('--density', type=float)
    ap.add_argument('--fps', type=float, default=6)
    ap.add_argument('--no-trim', action='store_true')
    ap.add_argument('--flip', action='store_true')
    ap.add_argument('--credit')
    ap.add_argument('--url')
    ap.add_argument('--license')
    a = ap.parse_args()
    fw, fh = (int(x) for x in a.frame.lower().split('x'))

    strips = []
    for spec in a.states:
        name, _, rest = spec.partition('=')
        parts = rest.split(':')
        path, row = os.path.expanduser(parts[0]), int(parts[1]) if len(parts) > 1 and parts[1] else 0
        fps = float(parts[2]) if len(parts) > 2 else a.fps
        im = Image.open(path).convert('RGBA')
        n = im.size[0] // fw
        frames = [im.crop((i * fw, row * fh, (i + 1) * fw, (row + 1) * fh)) for i in range(n)]
        frames = [f for f in frames if f.getbbox()]  # drop empty cells at the end of a strip
        if a.flip:
            frames = [ImageOps.mirror(f) for f in frames]
        strips.append((name, frames, fps))
        print('%-6s %2d frames  row %d  %s' % (name, len(frames), row, path))

    box = (0, 0, fw, fh)
    if not a.no_trim:
        boxes = [f.getbbox() for _, fr, _ in strips for f in fr]
        box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    w, h = box[2] - box[0], box[3] - box[1]
    cols = max(len(fr) for _, fr, _ in strips)
    sheet = Image.new('RGBA', (w * cols, h * len(strips)), (0, 0, 0, 0))
    states = {}
    for r, (name, frames, fps) in enumerate(strips):
        for c, f in enumerate(frames):
            sheet.paste(f.crop(box), (c * w, r * h))
        states[name] = {'row': r, 'start': 0, 'frames': len(frames), 'fps': fps}

    density = a.density
    if not density:  # same height as the built-in still sprite of this pet
        still = os.path.join(sprites.SPRITES, 'pets', a.pet + '.png')
        density = max(1, round(h / Image.open(still).size[1])) if os.path.exists(still) else 1  # whole numbers keep pixels crisp
    meta = {'frame': [w, h], 'density': density, 'offset': [0, 0], 'states': states}
    anchors = builtin_anchors(a.pet)
    still = os.path.join(sprites.SPRITES, 'pets', a.pet + '.png')
    if anchors and os.path.exists(still):  # scale the accessory points to the new size
        sw, sh = Image.open(still).size
        lw, lh = w / density, h / density
        meta['anchors'] = {k: [round(x * lw / sw), round(y * lh / sh)] for k, (x, y) in anchors.items()}
    if a.credit:
        meta['credit'] = {k: v for k, v in (('who', a.credit), ('url', a.url), ('license', a.license)) if v}
    os.makedirs(sprites.ANIM, exist_ok=True)
    sheet.save(os.path.join(sprites.ANIM, a.pet + '.png'), optimize=True)
    json.dump(meta, open(os.path.join(sprites.ANIM, a.pet + '.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    n = sprites.write_css()
    print('sheet %dx%d, frame %dx%d, density %g -> assets/sprites/pets/anim/%s.png (+ .json), css rules: %d'
          % (sheet.size[0], sheet.size[1], w, h, density, a.pet, n))
    print('Accessories use the pet anchors scaled from the built-in sprite; fine-tune "anchors" in the JSON if needed,')
    print('then run: python3 tools/sprites.py')


if __name__ == '__main__':
    main()
