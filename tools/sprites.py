#!/usr/bin/env python3
"""Gera os sprites do app como classes CSS em base64 e injeta no index.html.

Fontes da arte:
  - art/*.png: pixel art original do GDD v0.2 (personagens, pets, caixas, ícones e 9 itens).
  - GRIDS abaixo: itens desenhados para o app (itens "a fazer" do GDD, exclusivos e sazonais).

Uso (só para quem mexe na arte; o app não precisa de build):
  python3 tools/sprites.py            # regrava o bloco de sprites no index.html
Requer Pillow.
"""
import base64, io, os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'art')
INDEX = os.path.join(ROOT, 'index.html')
OUTLINE = '#2B2420'

# Cada grade: '#' = contorno, '.' = transparente, demais letras = paleta do sprite.
GRIDS = {
  'petisco_fruta': ({'r': '#E5484D', 'y': '#FFE27A', 'g': '#3FA34D', 'G': '#7BD389'}, [
    '...g.g...',
    '..gGgGg..',
    '.#rgggr#.',
    '#rrryrrr#',
    '#ryrrrry#',
    '#rrrryrr#',
    '.#ryrrr#.',
    '..#rrr#..',
    '...#r#...',
    '....#....']),
  'lenco_amarelo': ({'y': '#F7C948', 'Y': '#E0A21B'}, [
    '###########',
    '#yyyyyyyyy#',
    '.#yyyYyyy#.',
    '..#yyyyy#..',
    '...#yYy#...',
    '....#y#....',
    '.....#.....']),
  'gravatinha': ({'b': '#4F6BD8', 'B': '#2F4BA8'}, [
    '##.....##',
    '#b#...#b#',
    '#bb#B#bb#',
    '#bbbBbbb#',
    '#bb#B#bb#',
    '#b#...#b#',
    '##.....##']),
  'petisco_especial': ({'c': '#E8B86B', 'd': '#7A4A2A', 's': '#FFE27A', 'S': '#FFFFFF'}, [
    '........s.',
    '..####.sSs',
    '.#cccc#.s.',
    '#ccdccc#..',
    '#cccccd#..',
    '#cdcccc#..',
    '#ccccdc#..',
    '.#cccc#...',
    '..####....']),
  'capa': ({'r': '#D93B3B', 'R': '#B02A2A'}, [
    '.....########.....',
    '....#rrrrrrrr#....',
    '...#rrrrrrrrrr#...',
    '..#rrRrrrrrrRrr#..',
    '..#rrRrrrrrrRrr#..',
    '.#rrrRrrrrrrRrrr#.',
    '.#rrrrrrrrrrrrrr#.',
    '#rrrrrrrrrrrrrrrr#',
    '.################.']),
  'chapeu_festa': ({'y': '#FFC93C', 'p': '#F07FA8', 'b': '#5AB4E8'}, [
    '...y...',
    '..#p#..',
    '..#b#..',
    '.#pbp#.',
    '.#bpb#.',
    '#pbpbp#',
    '#######']),
  'asas': ({'p': '#C38BF0', 'w': '#FFFFFF'}, [
    '.##........##.',
    '#pp#......#pp#',
    '#pwp#....#pwp#',
    '#pppp#..#pppp#',
    '.#ppp####ppp#.',
    '..#pp#..#pp#..',
    '.#pwp#..#pwp#.',
    '.#pp#....#pp#.',
    '..##......##..']),
  # ---- exclusivos (amizade nível 5) ----
  'lenco_capi': ({'p': '#F07FA8', 'w': '#FFFFFF'}, [
    '###########',
    '#ppwppwppp#',
    '.#ppppwpp#.',
    '..#pwppp#..',
    '...#ppw#...',
    '....#p#....',
    '.....#.....']),
  'bandana_xadrez': ({'r': '#D93B3B', 'w': '#FFF1E6'}, [
    '###########',
    '#rwrwrwrwr#',
    '.#wrwrwrw#.',
    '..#rwrwr#..',
    '...#wrw#...',
    '....#r#....',
    '.....#.....']),
  'guizo_dourado': ({'r': '#2F8F83', 'y': '#F2B632', 'S': '#FFF4C2'}, [
    '#########',
    '#rrrrrrr#',
    '.##yyy##.',
    '..#ySy#..',
    '..#yyy#..',
    '...###...']),
  'gorrinho_la': ({'r': '#E46A8C', 'R': '#FFFFFF', 'w': '#FFFFFF'}, [
    '...www...',
    '...#w#...',
    '.##rrr##.',
    '#rrrrrrr#',
    '#RRRRRRR#',
    '#rrrrrrr#',
    '#########']),
  'chapeu_marinheiro': ({'w': '#FFFFFF', 'b': '#2F7FD9'}, [
    '...#####...',
    '..#wwwww#..',
    '..#bbbbb#..',
    '.#wwwwwww#.',
    '###########']),
  'touca_dormir': ({'b': '#5AB4E8', 'y': '#FFC93C', 'w': '#FFFFFF'}, [
    '........yy.',
    '.......#y#.',
    '.....##bb#.',
    '...##bbbb#.',
    '.##bbbbbb#.',
    '#wwwwwwwww#',
    '###########']),
  'coroa_folhas': ({'g': '#3FA34D', 'G': '#7BD389'}, [
    '.g...g...g.',
    'gGg.gGg.gGg',
    '#ggggggggg#',
    '###########']),
  'boia_patinho': ({'y': '#FFD43B', 'r': '#F07F3C', 'o': '#F07F3C'}, [
    '........##..',
    '.......#yy#.',
    '.#######yy#o',
    '#ryryryryry#',
    '#yryryryryr#',
    '.##########.']),
  'cachecol_listrado': ({'r': '#E5484D', 'w': '#FFFFFF'}, [
    '############',
    '#rwrwrwrwrw#',
    '############',
    '.......#rw#.',
    '.......#wr#.',
    '.......####.']),
  'capa_rainha': ({'p': '#8E44AD', 'y': '#F2B632'}, [
    '....########....',
    '...#yyyyyyyy#...',
    '..#pppppppppp#..',
    '.#pppppppppppp#.',
    '.#pppppppppppp#.',
    '#pppppppppppppp#',
    '#yyyyyyyyyyyyyy#',
    '.##############.']),
  # ---- sazonais (RF-V1-07) ----
  'gorro_noel': ({'r': '#D93B3B', 'w': '#FFFFFF'}, [
    '..........ww',
    '........##ww',
    '......##rr#.',
    '....##rrrr#.',
    '..##rrrrrr#.',
    '.#rrrrrrrr#.',
    '#wwwwwwwwww#',
    '############']),
  'chapeu_caipira': ({'o': '#E9C46A', 'r': '#E5484D', 'b': '#2F7FD9'}, [
    '....####....',
    '...#oooo#...',
    '..#oroooo#..',
    '.##oooobo##.',
    '#oooooooooo#',
    '.#oooooooo#.',
    '..########..']),
  'bone_helice': ({'r': '#E5484D', 'y': '#FFC93C', 'b': '#2F7FD9', 'g': '#3FA34D'}, [
    '.rrrr#bbbb..',
    '.....#......',
    '...######...',
    '..#rrybbg#..',
    '.#rrryybbg#.',
    '.###########']),
}


def grid_png(palette, rows):
    w = len(rows[0])
    for r in rows:
        assert len(r) == w, (rows, r)
    im = Image.new('RGBA', (w, len(rows)), (0, 0, 0, 0))
    pal = dict(palette)
    pal['#'] = OUTLINE
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            c = pal[ch].lstrip('#')
            im.putpixel((x, y), (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255))
    return im


def b64(im):
    buf = io.BytesIO()
    im.save(buf, 'PNG', optimize=True)
    return base64.b64encode(buf.getvalue()).decode()


def pet_sheet(im):
    """RF-V1-04: 4 quadros por pet (2 parado + 2 feliz), derivados do quadro original.
    q0 parado · q1 respirando (tronco desce 1 px) · q2 pulo (sobe 2 px) · q3 pouso (achatado)."""
    w, h = im.size
    H = h + 2
    sheet = Image.new('RGBA', (w * 4, H), (0, 0, 0, 0))
    base = im.copy()
    # respirando: as linhas de cima descem 1 px, as 3 últimas (patas) ficam
    breath = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    legs = max(2, h // 5)
    breath.paste(im.crop((0, 0, w, h - legs - 1)), (0, 1))
    breath.paste(im.crop((0, h - legs - 1, w, h)), (0, h - legs - 1), im.crop((0, h - legs - 1, w, h)))
    # pouso: achata 1 linha no meio
    squash = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    mid = h // 2
    squash.paste(im.crop((0, 0, w, mid)), (0, 1))
    squash.paste(im.crop((0, mid + 1, w, h)), (0, mid + 1))
    sheet.paste(base, (0, 2))
    sheet.paste(breath, (w, 2))
    sheet.paste(base, (w * 2, 0))
    sheet.paste(squash, (w * 3, 2))
    return sheet, w, H


PETS = ['capi', 'caramelo', 'mingau', 'bolinha', 'bicudo', 'soneca', 'dourado', 'rosinha', 'guara', 'pintada']


def build_css():
    lines = []
    for f in sorted(os.listdir(ART)):
        if not f.endswith('.png'):
            continue
        name = f[:-4]
        im = Image.open(os.path.join(ART, f)).convert('RGBA')
        lines.append('.sp-%s{--w:%d;--h:%d;background-image:url(data:image/png;base64,%s)}' % (name, im.size[0], im.size[1], b64(im)))
    for name, (pal, rows) in GRIDS.items():
        im = grid_png(pal, rows)
        lines.append('.sp-%s{--w:%d;--h:%d;background-image:url(data:image/png;base64,%s)}' % (name, im.size[0], im.size[1], b64(im)))
    return '\n'.join(lines)


def main():
    css = build_css()
    html = open(INDEX, encoding='utf-8').read()
    start, end = '/* @@SPRITES-START */', '/* @@SPRITES-END */'
    pat = re.compile(re.escape(start) + r'.*?' + re.escape(end), re.S)
    if not pat.search(html):
        sys.exit('marcadores de sprites não encontrados no index.html')
    html = pat.sub(lambda m: start + '\n' + css + '\n' + end, html)
    font = open(os.path.join(ART, 'font-ninja-adventure.ttf.b64')).read().strip()
    fs, fe = '/* @@FONT-START */', '/* @@FONT-END */'
    face = '@font-face{font-family:"NA";src:url(data:font/ttf;base64,%s) format("truetype");font-display:block}' % font
    html = re.sub(re.escape(fs) + r'.*?' + re.escape(fe), lambda m: fs + face + fe, html, flags=re.S)
    open(INDEX, 'w', encoding='utf-8').write(html)
    print('sprites:', css.count('.sp-'), 'quadros de pets:', css.count('.pa-'), 'bytes:', len(css))


if __name__ == '__main__':
    main()
