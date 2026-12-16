#!/usr/bin/env python3
"""Sprite pipeline: placeholder item art + the generated sprite stylesheet.

The app never needs this script to run. It is only for whoever changes the art.

1. Draws the item sprites that the GDD left as "to do" (GRIDS below) into
   assets/sprites/items/<id>.png. Existing files are NEVER overwritten unless
   --force is given, so a sprite you replaced by hand is kept.
2. Scans assets/sprites/**.png and writes src/styles/sprites.css with one
   class per file:  .sp-<file name>{--w;--h;background-image:url(...)}
   Files in a folder named "anim" get the prefix .pa- (4-frame pet sheets).

Swapping a sprite:
  - same size: just replace the PNG, nothing else to do;
  - other size: replace the PNG and run this script again;
  - high-resolution art: name it <id>@4x.png (or @2x, @8x...). The logical size
    becomes width/4 x height/4, so it still fits the layout, with 4x more detail.

Usage:  python3 tools/sprites.py [--force]      (requires Pillow)
"""
import os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES = os.path.join(ROOT, 'assets', 'sprites')
CSS_OUT = os.path.join(ROOT, 'src', 'styles', 'sprites.css')
OUTLINE = '#2B2420'

# '#' = outline, '.' = transparent, any other letter = palette color of that sprite.
GRIDS = {
  'fruit_treat': ({'r': '#E5484D', 'y': '#FFE27A', 'g': '#3FA34D', 'G': '#7BD389'}, [
    '...g.g...', '..gGgGg..', '.#rgggr#.', '#rrryrrr#', '#ryrrrry#', '#rrrryrr#', '.#ryrrr#.', '..#rrr#..', '...#r#...', '....#....']),
  'yellow_kerchief': ({'y': '#F7C948', 'Y': '#E0A21B'}, [
    '###########', '#yyyyyyyyy#', '.#yyyYyyy#.', '..#yyyyy#..', '...#yYy#...', '....#y#....', '.....#.....']),
  'bowtie': ({'b': '#4F6BD8', 'B': '#2F4BA8'}, [
    '##.....##', '#b#...#b#', '#bb#B#bb#', '#bbbBbbb#', '#bb#B#bb#', '#b#...#b#', '##.....##']),
  'special_treat': ({'c': '#E8B86B', 'd': '#7A4A2A', 's': '#FFE27A', 'S': '#FFFFFF'}, [
    '........s.', '..####.sSs', '.#cccc#.s.', '#ccdccc#..', '#cccccd#..', '#cdcccc#..', '#ccccdc#..', '.#cccc#...', '..####....']),
  'hero_cape': ({'r': '#D93B3B', 'R': '#B02A2A'}, [
    '.....########.....', '....#rrrrrrrr#....', '...#rrrrrrrrrr#...', '..#rrRrrrrrrRrr#..', '..#rrRrrrrrrRrr#..',
    '.#rrrRrrrrrrRrrr#.', '.#rrrrrrrrrrrrrr#.', '#rrrrrrrrrrrrrrrr#', '.################.']),
  'party_hat': ({'y': '#FFC93C', 'p': '#F07FA8', 'b': '#5AB4E8'}, [
    '...y...', '..#p#..', '..#b#..', '.#pbp#.', '.#bpb#.', '#pbpbp#', '#######']),
  'butterfly_wings': ({'p': '#C38BF0', 'w': '#FFFFFF'}, [
    '.##........##.', '#pp#......#pp#', '#pwp#....#pwp#', '#pppp#..#pppp#', '.#ppp####ppp#.',
    '..#pp#..#pp#..', '.#pwp#..#pwp#.', '.#pp#....#pp#.', '..##......##..']),
  # exclusive accessories (friendship level 5)
  'capi_kerchief': ({'p': '#F07FA8', 'w': '#FFFFFF'}, [
    '###########', '#ppwppwppp#', '.#ppppwpp#.', '..#pwppp#..', '...#ppw#...', '....#p#....', '.....#.....']),
  'plaid_bandana': ({'r': '#D93B3B', 'w': '#FFF1E6'}, [
    '###########', '#rwrwrwrwr#', '.#wrwrwrw#.', '..#rwrwr#..', '...#wrw#...', '....#r#....', '.....#.....']),
  'golden_bell': ({'r': '#2F8F83', 'y': '#F2B632', 'S': '#FFF4C2'}, [
    '#########', '#rrrrrrr#', '.##yyy##.', '..#ySy#..', '..#yyy#..', '...###...']),
  'wool_beanie': ({'r': '#E46A8C', 'R': '#FFFFFF', 'w': '#FFFFFF'}, [
    '...www...', '...#w#...', '.##rrr##.', '#rrrrrrr#', '#RRRRRRR#', '#rrrrrrr#', '#########']),
  'sailor_hat': ({'w': '#FFFFFF', 'b': '#2F7FD9'}, [
    '...#####...', '..#wwwww#..', '..#bbbbb#..', '.#wwwwwww#.', '###########']),
  'nightcap': ({'b': '#5AB4E8', 'y': '#FFC93C', 'w': '#FFFFFF'}, [
    '........yy.', '.......#y#.', '.....##bb#.', '...##bbbb#.', '.##bbbbbb#.', '#wwwwwwwww#', '###########']),
  'leaf_crown': ({'g': '#3FA34D', 'G': '#7BD389'}, [
    '.g...g...g.', 'gGg.gGg.gGg', '#ggggggggg#', '###########']),
  'duck_float': ({'y': '#FFD43B', 'r': '#F07F3C', 'o': '#F07F3C'}, [
    '........##..', '.......#yy#.', '.#######yy#o', '#ryryryryry#', '#yryryryryr#', '.##########.']),
  'striped_scarf': ({'r': '#E5484D', 'w': '#FFFFFF'}, [
    '############', '#rwrwrwrwrw#', '############', '.......#rw#.', '.......#wr#.', '.......####.']),
  'queen_cape': ({'p': '#8E44AD', 'y': '#F2B632'}, [
    '....########....', '...#yyyyyyyy#...', '..#pppppppppp#..', '.#pppppppppppp#.', '.#pppppppppppp#.',
    '#pppppppppppppp#', '#yyyyyyyyyyyyyy#', '.##############.']),
  # seasonal items (RF-V1-07)
  'santa_hat': ({'r': '#D93B3B', 'w': '#FFFFFF'}, [
    '..........ww', '........##ww', '......##rr#.', '....##rrrr#.', '..##rrrrrr#.', '.#rrrrrrrr#.', '#wwwwwwwwww#', '############']),
  'country_hat': ({'o': '#E9C46A', 'r': '#E5484D', 'b': '#2F7FD9'}, [
    '....####....', '...#oooo#...', '..#oroooo#..', '.##oooobo##.', '#oooooooooo#', '.#oooooooo#.', '..########..']),
  'propeller_cap': ({'r': '#E5484D', 'y': '#FFC93C', 'b': '#2F7FD9', 'g': '#3FA34D'}, [
    '.rrrr#bbbb..', '.....#......', '...######...', '..#rrybbg#..', '.#rrryybbg#.', '.###########']),
}


def grid_png(palette, rows):
    w = len(rows[0])
    for r in rows:
        assert len(r) == w, ('row width differs', rows, r)
    im = Image.new('RGBA', (w, len(rows)), (0, 0, 0, 0))
    pal = dict(palette, **{'#': OUTLINE})
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                c = pal[ch].lstrip('#')
                im.putpixel((x, y), (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255))
    return im


def draw_items(force):
    out = os.path.join(SPRITES, 'items')
    os.makedirs(out, exist_ok=True)
    made = 0
    for name, (pal, rows) in GRIDS.items():
        path = os.path.join(out, name + '.png')
        if os.path.exists(path) and not force:
            continue
        grid_png(pal, rows).save(path, optimize=True)
        made += 1
    return made


def write_css():
    rules = []
    for folder, _, files in sorted(os.walk(SPRITES)):
        for f in sorted(files):
            if not f.lower().endswith('.png'):
                continue
            m = re.match(r'^(.+?)(?:@(\d+)x)?\.png$', f, re.I)
            name, density = m.group(1), int(m.group(2) or 1)
            w, h = Image.open(os.path.join(folder, f)).size
            rel = os.path.relpath(os.path.join(folder, f), os.path.dirname(CSS_OUT)).replace(os.sep, '/')
            prefix = 'pa' if os.path.basename(folder) == 'anim' else 'sp'
            rules.append('.%s-%s{--w:%g;--h:%g;background-image:url(%s)}' % (prefix, name, w / density, h / density, rel))
    head = '/* GENERATED by tools/sprites.py from assets/sprites/ — do not edit by hand. */\n'
    open(CSS_OUT, 'w', encoding='utf-8').write(head + '\n'.join(rules) + '\n')
    return len(rules)


if __name__ == '__main__':
    made = draw_items('--force' in sys.argv)
    n = write_css()
    print('item sprites drawn:', made, '| css rules:', n, '->', os.path.relpath(CSS_OUT, ROOT))
