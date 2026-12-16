#!/usr/bin/env python3
"""Sprite pipeline: placeholder item art + the generated sprite stylesheet.

The app never needs this script to run. It is only for whoever changes the art.

1. Draws the item sprites that the GDD left as "to do" (GRIDS below) into
   assets/sprites/items/<id>.png. Existing files are NEVER overwritten unless
   --force is given, so a sprite you replaced by hand is kept.
2. Scans assets/sprites/**.png and writes src/styles/sprites.css with one
   class per file:  .sp-<file name>{--w;--h;background-image:url(...)}
   Files in a folder named "anim" get the prefix .pa- (pet animation sheets, see 3).
3. Pet animations (RF-V1-04): assets/sprites/pets/anim/<pet>.png + <pet>.json.
   Missing sheets are generated from the still sprite (idle x2 + happy x2).
   A third-party sheet (e.g. a capybara pack) only needs its PNG and a JSON:
     {"frame": [w, h], "density": 1, "offset": [0, 0],
      "states": {"idle": {"row": 0, "start": 0, "frames": 4, "fps": 6}, "happy": {...},
                 "sad": {...}, "sleep": {...}, "party": {...}},
      "anchors": {"head": [x, y], "neck": [x, y], "back": [x, y]},          (optional)
      "credit": {"who": "Author", "url": "https://...", "license": "..."}}   (optional)
   then run this script: it writes the CSS animations and src/js/generated/pet-anims.js.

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
ANIM = os.path.join(SPRITES, 'pets', 'anim')
JS_OUT = os.path.join(ROOT, 'src', 'js', 'generated', 'pet-anims.js')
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


# ---------------------------------------------------------------------------
# Character parts (look customization). Each part is a 20x22 PNG painted with
# KEY colors that the app swaps at runtime for the colors the kid picks.
# Repaint a part by keeping these exact key colors (see assets/sprites/characters/parts/README.md).
KEYS = {
    'HAIR': '#FF0000', 'HAIR_LIGHT': '#FF7F7F', 'SKIN': '#00FF00', 'SKIN_SHADE': '#008000', 'BLUSH': '#7FFF7F',
    'EYES': '#0000FF', 'TOP': '#FFFF00', 'TOP_SHADE': '#808000', 'BOTTOM': '#00FFFF', 'BOTTOM_SHADE': '#008080', 'SHOES': '#FF8000',
}
# original color → key, per GDD character sprite
SOURCE_KEYS = {
    'girl_1': {'8A4B2A': 'HAIR', 'B0683E': 'HAIR_LIGHT', 'F7D2B0': 'SKIN', 'F2A0A0': 'BLUSH', '2B2433': 'EYES', 'F07FA8': 'TOP', 'D45E8A': 'TOP_SHADE', '5A3A2A': 'SHOES'},
    'girl_2': {'2A2430': 'HAIR', '4A4058': 'HAIR_LIGHT', 'D9A066': 'SKIN', 'E0866F': 'BLUSH', '2B2433': 'EYES'},
    'girl_3': {'2E1E18': 'HAIR', '4A3328': 'HAIR_LIGHT', '8D5A3B': 'SKIN', 'B86352': 'BLUSH', '2B2433': 'EYES'},
    'boy_1': {'6B4226': 'HAIR', '8B5A36': 'HAIR_LIGHT', 'F7D2B0': 'SKIN', 'E3AE88': 'SKIN_SHADE', 'F2A0A0': 'BLUSH', '2B2433': 'EYES',
              '2FA399': 'TOP', '23827A': 'TOP_SHADE', '3D5A8A': 'BOTTOM', '2F4770': 'BOTTOM_SHADE', '5A3A2A': 'SHOES'},
    'boy_2': {'3A2A22': 'HAIR', 'D9A066': 'SKIN', 'BC8450': 'SKIN_SHADE', 'E0866F': 'BLUSH', '2B2433': 'EYES'},
    'boy_3': {'1E1612': 'HAIR', '3A2A22': 'HAIR_LIGHT', '8D5A3B': 'SKIN', '74472D': 'SKIN_SHADE', 'B86352': 'BLUSH', '2B2433': 'EYES'},
}
HAIR_STYLES = {'pigtails': 'girl_1', 'long': 'girl_2', 'puffs': 'girl_3', 'short': 'boy_1', 'cap': 'boy_2', 'curly': 'boy_3'}


def keyed(name):
    im = Image.open(os.path.join(SPRITES, 'characters', name + '.png')).convert('RGBA')
    out = im.copy()
    table = SOURCE_KEYS[name]
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b, a = im.getpixel((x, y))
            k = table.get('%02X%02X%02X' % (r, g, b))
            if a and k:
                c = KEYS[k].lstrip('#')
                out.putpixel((x, y), (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255))
    return out


def make_parts(force):
    out = os.path.join(SPRITES, 'characters', 'parts')
    os.makedirs(out, exist_ok=True)
    made = 0

    def save(img, name):
        nonlocal made
        path = os.path.join(out, name + '.png')
        if force or not os.path.exists(path):
            img.save(path, optimize=True)
            made += 1

    for style, src in HAIR_STYLES.items():  # head = rows 0-12 (hair + face); long hair also falls on the shoulders
        im = keyed(src)
        part = Image.new('RGBA', im.size, (0, 0, 0, 0))
        part.paste(im.crop((0, 0, 20, 13)), (0, 0))
        if style == 'long':
            for y in range(13, 16):
                for x in list(range(0, 5)) + list(range(15, 20)):
                    part.putpixel((x, y), im.getpixel((x, y)))
        save(part, 'hair_' + style)
    girl, boy = keyed('girl_1'), keyed('boy_1')
    dress = Image.new('RGBA', (20, 22), (0, 0, 0, 0)); dress.paste(girl.crop((0, 13, 20, 22)), (0, 13))
    pants = Image.new('RGBA', (20, 22), (0, 0, 0, 0)); pants.paste(boy.crop((0, 13, 20, 22)), (0, 13))
    skirt = Image.new('RGBA', (20, 22), (0, 0, 0, 0)); skirt.paste(boy.crop((0, 13, 20, 17)), (0, 13))
    hem = girl.crop((0, 17, 20, 22))
    swap = {KEYS['TOP']: KEYS['BOTTOM'], KEYS['TOP_SHADE']: KEYS['BOTTOM_SHADE']}
    for y in range(hem.size[1]):
        for x in range(hem.size[0]):
            r, g, b, a = hem.getpixel((x, y))
            hx = '#%02X%02X%02X' % (r, g, b)
            if a and hx in swap:
                c = swap[hx].lstrip('#')
                hem.putpixel((x, y), (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255))
    skirt.paste(hem, (0, 17))
    save(dress, 'body_dress'); save(skirt, 'body_skirt'); save(pants, 'body_pants')
    return made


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


def make_pet_sheets(force):
    """4 frames from the still sprite, 1 px of headroom: idle, idle breathing, happy jump, happy squash."""
    import json
    os.makedirs(ANIM, exist_ok=True)
    made = 0
    for f in sorted(os.listdir(os.path.join(SPRITES, 'pets'))):
        if not f.endswith('.png'):
            continue
        name = f[:-4]
        png, js = os.path.join(ANIM, name + '.png'), os.path.join(ANIM, name + '.json')
        if (os.path.exists(png) or os.path.exists(js)) and not force:
            continue
        src = Image.open(os.path.join(SPRITES, 'pets', f)).convert('RGBA')
        w, h = src.size
        def squash(im):  # the upper part goes 1 px down (breathing)
            out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
            cut = int(h * 0.6)
            out.paste(im.crop((0, 0, w, cut)), (0, 1))
            out.paste(im.crop((0, cut, w, h)), (0, cut))
            return out
        sheet = Image.new('RGBA', (w * 4, h + 1), (0, 0, 0, 0))
        for i, (im, y) in enumerate([(src, 1), (squash(src), 1), (src, 0), (squash(src), 1)]):
            sheet.paste(im, (i * w, y))
        sheet.save(png, optimize=True)
        json.dump({'frame': [w, h + 1], 'offset': [0, 1], 'states': {
            'idle': {'row': 0, 'start': 0, 'frames': 2, 'fps': 2},
            'happy': {'row': 0, 'start': 2, 'frames': 2, 'fps': 6}}}, open(js, 'w'), indent=1)
        made += 1
    return made


def anim_rules():
    """CSS for every sheet in pets/anim with a JSON, and the JS table of states/anchors/credits."""
    import json
    css, table = [], {}
    if not os.path.isdir(ANIM):
        return css, table
    for f in sorted(os.listdir(ANIM)):
        if not f.endswith('.json'):
            continue
        name = f[:-5]
        png = os.path.join(ANIM, name + '.png')
        if not os.path.exists(png):
            continue
        meta = json.load(open(os.path.join(ANIM, f), encoding='utf-8'))
        W, H = Image.open(png).size
        fw, fh = meta['frame']
        cols, rows, dens = W // fw, H // fh, meta.get('density', 1)
        pos = lambda c, r: '%g%% %g%%' % (c * 100 / (cols - 1) if cols > 1 else 0, r * 100 / (rows - 1) if rows > 1 else 0)
        rel = os.path.relpath(png, os.path.dirname(CSS_OUT)).replace(os.sep, '/')
        idle = meta['states'].get('idle', {'row': 0, 'start': 0})
        css.append('.pa-%s{--w:%g;--h:%g;background-image:url(%s);background-size:%d00%% %d00%%;background-position:%s}' % (
            name, fw / dens, fh / dens, rel, cols, rows, pos(idle.get('start', 0), idle.get('row', 0))))
        for st, d in meta['states'].items():
            n, start, row = d.get('frames', 1), d.get('start', 0), d.get('row', 0)
            frames = ''.join('%g%%{background-position:%s}' % (i * 100 / n, pos(start + i, row)) for i in range(n))
            frames += '100%%{background-position:%s}' % pos(start + n - 1, row)
            css.append('@keyframes pa-%s-%s{%s}' % (name, st, frames))
            css.append('.pa-%s.st-%s{animation:pa-%s-%s %gs steps(1,end) infinite}' % (name, st, name, st, n / d.get('fps', 4)))
        table[name] = {k: meta[k] for k in ('offset', 'anchors', 'credit') if k in meta}
        table[name]['states'] = list(meta['states'])
    return css, table


def write_css():
    rules = []
    for folder, _, files in sorted(os.walk(SPRITES)):
        if os.path.basename(folder) == 'parts':  # character layers are composed by the app, not used as classes
            continue
        if folder == ANIM:  # pet sheets: frame size and animations come from their JSON (anim_rules)
            continue
        for f in sorted(files):
            if not f.lower().endswith('.png'):
                continue
            m = re.match(r'^(.+?)(?:@(\d+)x)?\.png$', f, re.I)
            name, density = m.group(1), int(m.group(2) or 1)
            w, h = Image.open(os.path.join(folder, f)).size
            rel = os.path.relpath(os.path.join(folder, f), os.path.dirname(CSS_OUT)).replace(os.sep, '/')
            prefix = 'pa' if os.path.basename(folder) == 'anim' else 'sp'
            rules.append('.%s-%s{--w:%g;--h:%g;background-image:url(%s)}' % (prefix, name, w / density, h / density, rel))
    css, table = anim_rules()
    head = '/* GENERATED by tools/sprites.py from assets/sprites/ — do not edit by hand. */\n'
    open(CSS_OUT, 'w', encoding='utf-8').write(head + '\n'.join(rules + css) + '\n')
    import json
    os.makedirs(os.path.dirname(JS_OUT), exist_ok=True)
    open(JS_OUT, 'w', encoding='utf-8').write("'use strict';\n/* GENERATED by tools/sprites.py from assets/sprites/pets/anim/*.json — do not edit by hand.\n"
        " * Pet animation sheets (RF-V1-04): states available, accessory offset/anchors and credits. */\n"
        "const PET_ANIMS = " + json.dumps(table, ensure_ascii=False, sort_keys=True) + ";\n")
    return len(rules) + len(css)


if __name__ == '__main__':
    force = '--force' in sys.argv
    made = draw_items(force)
    parts = make_parts(force)
    sheets = make_pet_sheets(force)
    n = write_css()
    print('item sprites drawn:', made, '| character parts:', parts, '| pet sheets:', sheets, '| css rules:', n, '->', os.path.relpath(CSS_OUT, ROOT))
