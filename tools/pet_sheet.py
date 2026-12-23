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
  --density N   pixels per logical pixel: 2 is the density of the app's art (default: fit the height of the
                sheet the pet has now)
  --fps N       frames per second for every state (a state can override: idle=file.png:ROW:FPS)
  --no-trim     keep the full frames
  --flip        mirror horizontally (the built-in pets look to the left)

Writes art/pets/<pet>.png and <pet>.json (replacing the ones there) and runs tools/sprites.py, which makes what
the app loads. The accessories keep the points of the old sheet, in proportion: fine-tune "anchors" in the JSON
(or "moves", one point per frame). Requires Pillow.
"""
import argparse, json, os, sys
from PIL import Image, ImageOps

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprites  # noqa: E402  (same folder)


def current(pet):
    """Size in logical pixels and accessory points of the sheet the pet has now, if any."""
    path = os.path.join(sprites.PETS, pet + '.json')
    if not os.path.exists(path):
        return None, {}
    with open(path, encoding='utf-8') as f:
        meta = json.load(f)
    return [v / meta.get('density', 1) for v in meta['frame']], meta.get('anchors', {})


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

    old, anchors = current(a.pet)
    density = a.density or (max(1, round(h / old[1])) if old else 2)  # whole numbers keep the pixels crisp
    meta = {'frame': [w, h], 'density': density, 'states': states}
    if old:
        kx, ky = w / density / old[0], h / density / old[1]
        meta['anchors'] = {k: [round(x * kx, 1), round(y * ky, 1)] for k, (x, y) in anchors.items()}
    if a.credit:
        meta['credit'] = {k: v for k, v in (('who', a.credit), ('url', a.url), ('license', a.license)) if v}
    os.makedirs(sprites.PETS, exist_ok=True)
    sheet.save(os.path.join(sprites.PETS, a.pet + '.png'), optimize=True)
    with open(os.path.join(sprites.PETS, a.pet + '.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, indent=1, ensure_ascii=False)
    print('sheet %dx%d, frame %dx%d, density %g -> art/pets/%s.png (+ .json)' % (*sheet.size, w, h, density, a.pet))
    print(sprites.build())


if __name__ == '__main__':
    main()
