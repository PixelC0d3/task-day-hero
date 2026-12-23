"""Pictures of the scenes (src/js/ui/scenery.js) and of the games, registered in tools/art.py. The ones that stay far
have a soft outline of their own color, so the characters in front of them stand out."""
from art import INK, R, art, fill, heart_shape, rect, star_shape

R.update({
    'leaf': ['#B9E07A', '#7DBB55', '#4F9247', '#33693F'], 'far': ['#A9D8A8', '#8CC79A', '#74B48D', '#62A080'],
    'wood': ['#E3B27E', '#C48A57', '#9C643D', '#734630'], 'pale': ['#FFFFFF', '#FBF3E6', '#E9DAC4', '#CDB59A'],
    'sand': ['#FFF3CF', '#F9E0A6', '#EAC57F', '#CFA05E'], 'dusk': ['#6C7FB8', '#4C5D98', '#374579', '#27315C'],
    'stone': ['#E2DDE6', '#BFB8C9', '#978FA6', '#716983'], 'terra': ['#F7A779', '#DE7B52', '#B85A40', '#8C4036'],
})
BROWN, GREEN = '#5E3A2C', '#2C5A3C'


def prop(name, w, h, line=BROWN):
    return art('scene/' + name, w + 2, h + 2, 1, 1, outline=line)


# ================================================================ the house
@prop('window', 46, 38, '#7A4B3A')
def _(a):
    """The panes are open: the app paints the sky of the time of the day behind them."""
    fill(a, rect(a, 7, 3, 39, 34), 'pale', ball=(18, 14, 24, 22))
    for x in (10, 24):
        for y in (6, 20):
            fill(a, rect(a, x, y, x + 12, y + 11.5), '#00FFFF')
    fill(a, rect(a, 4, 33, 42, 37), 'pale', line='#C4A98C')
    for s in (0, 1):
        c = a.blob([(1, 3), (13, 3), (12.6, 12), (8.6, 21), (6, 27), (8, 35), (1, 36)], 6) if not s else a.blob([(45, 3), (33, 3), (33.4, 12), (37.4, 21), (40, 27), (38, 35), (45, 36)], 6)
        skin = fill(a, c, 'red', line=R['red'][3], ball=(3 if not s else 38, 14, 10, 24))
        for x in ((4, 8) if not s else (42, 38)):
            fill(a, a.limb([(x, 5), (x - (1 if not s else -1), 18), (x - (1.6 if not s else -1.6), 34)], 0.45), R['red'][3], inside=skin)
        fill(a, a.limb([(1.4, 26.6), (7, 26)] if not s else [(44.6, 26.6), (39, 26)], 1.0), 'gold')
    fill(a, a.limb([(1, 1.8), (45, 1.8)], 1.3), 'wood', line='#7A4B3A')


@prop('frame', 18, 16)
def _(a):
    fill(a, rect(a, 0.6, 0.6, 17.4, 15.4), 'wood', ball=(6, 5, 13, 11))
    pic = fill(a, rect(a, 3, 3, 15, 13), '#CDEBF5', line=R['wood'][3])
    fill(a, a.ell(6, 14, 5, 4) | a.ell(13, 14.6, 5, 5), 'leaf', inside=pic)
    fill(a, heart_shape(a, 9, 7.4, 0.52), 'pink', inside=pic)


@prop('shelf', 34, 24)
def _(a):
    fill(a, rect(a, 0.6, 18, 33.4, 21), 'wood', ball=(12, 18, 24, 4))
    for x in (5, 29):
        fill(a, a.poly([(x - 1, 21), (x + 1, 21), (x, 24)]), 'wood')
    for x, w, h, c in ((3, 3, 11, 'red'), (6, 3, 13, 'blue'), (9, 4, 10, 'gold'), (13, 3, 12, 'green')):
        b = fill(a, rect(a, x, 18 - h, x + w, 18), c, line=R[c][3])
        fill(a, rect(a, x, 18 - h + 2, x + w, 18 - h + 3), '#FFF6E2', inside=b)
    fill(a, a.poly([(22, 13), (30, 13), (29, 18), (23, 18)]), 'terra')
    for x0, x1, y in ((26, 21, 7), (26, 31, 6.4), (26, 25.6, 3)):
        fill(a, a.blob([(x0, 13.4), (x0 + (x1 - x0) * .2 - 1.6, 9), (x1, y), (x0 + (x1 - x0) * .6 + 1.6, 10)]), 'leaf', line=R['leaf'][3])


@prop('plant', 28, 44, '#4A3A34')
def _(a):
    for p in ([(14, 30), (6, 24), (1, 14), (6, 13), (12, 21)], [(14, 30), (22, 24), (27, 15), (22, 13), (16, 21)], [(14, 30), (9, 16), (9, 5), (13, 3), (15, 14)],
              [(14, 30), (18, 17), (20, 7), (23, 7), (21, 18)], [(14, 31), (8, 28), (3, 25), (4, 29), (10, 32)]):
        b = fill(a, a.blob(p), 'leaf', line=R['leaf'][3])
    fill(a, a.poly([(6, 32), (22, 32), (20, 43.4), (8, 43.4)]), 'terra', line=R['terra'][3], ball=(11, 35, 10, 9))
    fill(a, rect(a, 5, 29.6, 23, 33), 'terra', line=R['terra'][3], ball=(11, 30, 12, 4))


@prop('lamp', 22, 56, '#4A3A34')
def _(a):
    fill(a, a.limb([(11, 16), (11, 53)], 1), 'wood')
    fill(a, a.ell(11, 53.6, 7, 2), 'wood', ball=(8, 53, 8, 3))
    fill(a, a.poly([(6, 1), (16, 1), (21.4, 17), (0.6, 17)]), 'gold', ball=(8, 7, 11, 13))
    fill(a, a.limb([(1.4, 16.4), (20.6, 16.4)], 0.9), R['orange'][2])


@prop('toys', 30, 22)
def _(a):
    for x, y, c in ((1, 12, 'blue'), (11, 12, 'red'), (6, 2.6, 'gold')):
        fill(a, rect(a, x, y, x + 9.6, y + 9.4, 0.6), c, line=INK, ball=(x + 3.6, y + 3, 6.6, 6.6))
    fill(a, star_shape(a, 10.8, 7.2, 2.6), '#FFFFFF')
    fill(a, heart_shape(a, 5.8, 17, 0.36), '#FFFFFF')
    b = fill(a, a.ell(25, 16.8, 4.6), 'green')
    fill(a, a.limb([(21, 15), (29, 18)], 0.8), '#FFFFFF', inside=b)


@prop('bed', 62, 40, '#6B4A3C')
def _(a):
    fill(a, a.blob([(54, 38), (54, 6), (57, 2), (61, 6), (61.4, 38)], 4), 'wood')
    fill(a, a.blob([(1, 38), (1, 22), (3.4, 19), (6, 22), (6.4, 38)], 4), 'wood')
    fill(a, rect(a, 5, 26, 56, 34), 'wood', ball=(20, 27, 32, 8))
    fill(a, a.blob([(41, 22), (43, 15), (52, 14), (55, 20), (54, 25), (43, 25)], 6), 'pale', line=R['pale'][3])
    b = fill(a, a.blob([(5, 27), (6, 20), (12, 17), (30, 17.6), (42, 19), (44, 26), (43, 32), (20, 33), (5, 32)], 6), 'purple', line=R['purple'][3], ball=(18, 21, 26, 12))
    for x, y in ((12, 22), (22, 26), (32, 22), (38, 27), (15, 29), (28, 30)):
        fill(a, star_shape(a, x, y, 1.9), '#FFE680', inside=b)
    fill(a, a.limb([(36, 18.6), (41, 22), (42, 31)], 1.6), 'pale', inside=b)


@prop('flags', 64, 14, None)
def _(a):
    fill(a, a.limb([(0, 1), (16, 4.4), (32, 5.6), (48, 4.4), (64, 1)], 0.5), '#8A6A7A')
    for i, (x, y) in enumerate(((5, 2), (15, 4.2), (26, 5.4), (37, 5.4), (48, 4.2), (58, 2.4))):
        c = ('pink', 'gold', 'blue', 'green', 'purple', 'orange')[i]
        fill(a, a.poly([(x - 3.6, y), (x + 3.6, y), (x, y + 8)]), c, line=None)


# ================================================================ outside
@prop('puff', 38, 16, None)
def _(a):
    fill(a, a.ell(10, 11, 8, 4.4) | a.ell(18, 7.4, 8, 6.6) | a.ell(28, 10.4, 8, 5) | rect(a, 6, 10, 32, 15), ['#FFFFFF', '#FFFFFF', '#E6F3FB', '#C9E2F2'], ball=(16, 6, 20, 9), levels=(2, .5, -.1))


@prop('tree', 52, 62, GREEN)
def _(a):
    fill(a, a.blob([(22, 61), (24, 48), (22, 38), (30, 38), (29, 48), (32, 61)], 6), 'wood', line=BROWN)
    crown = a.ell(26, 22, 18, 17)
    for x, y, r in ((10, 26, 9), (15, 13, 10), (27, 8, 9), (39, 14, 10), (43, 27, 8), (33, 35, 8), (19, 36, 8)):
        crown = crown | a.ell(x, y, r, r * .9)
    c = fill(a, crown, 'leaf', ball=(21, 17, 26, 25), levels=(.95, .7, .2))
    for x, y in ((14, 22), (28, 14), (36, 26), (22, 32), (30, 22)):
        fill(a, a.limb([(x, y), (x + 3, y + 1.6), (x + 6, y)], 0.5), R['leaf'][3], inside=c)
    for x, y in ((12, 16), (24, 24), (40, 20), (33, 32), (18, 30)):
        fill(a, a.ell(x, y, 2), 'red', inside=c)


@prop('bush', 34, 17, GREEN)
def _(a):
    b = a.ell(9, 11.6, 8.4, 5.8) | a.ell(18, 8, 8.6, 7.6) | a.ell(26, 11.6, 7.6, 5.8) | rect(a, 4, 12, 31, 16.6)
    c = fill(a, b, 'leaf', ball=(15, 8, 18, 10), levels=(.95, .66, .1))
    for x, y in ((8, 9), (18, 5), (25, 10), (14, 12)):
        fill(a, a.ell(x, y, 1.2), '#FFB9D0', inside=c)


@prop('fence', 16, 22, '#A98A6C')
def _(a):
    for y in (9, 16):
        fill(a, rect(a, -2, y, 18, y + 2.4), 'pale', levels=(2, .5, 0))
    for x in (4, 12):
        fill(a, a.poly([(x - 2.8, 22), (x - 2.8, 4.6), (x, 1), (x + 2.8, 4.6), (x + 2.8, 22)]), 'pale', line='#CDB59A', ball=(x - 1, 9, 4, 14))


@prop('flower', 10, 14, GREEN)
def _(a):
    fill(a, a.limb([(5, 7), (5, 13.4)], 0.5), 'leaf')
    fill(a, a.blob([(5, 13), (1.4, 11.6), (1, 9), (4, 10.4)]), 'leaf')
    for dx, dy in ((-2.6, 0), (2.6, 0), (0, -2.6), (0, 2.6)):
        fill(a, a.ell(5 + dx, 4.4 + dy, 1.8), 'white', line=None)
    fill(a, a.ell(5, 4.4, 1.4), 'gold')


@prop('kennel', 38, 34)
def _(a):
    fill(a, rect(a, 5, 14, 33, 33.4), 'wood', ball=(13, 18, 20, 18))
    for y in (20, 26):
        fill(a, a.limb([(5.6, y), (32.4, y)], 0.4), R['wood'][3])
    fill(a, a.ell(19, 27, 7.4, 8) | rect(a, 11.6, 27, 26.4, 33.4), '#4A2C2A')
    fill(a, a.poly([(19, 0.6), (37.4, 14.6), (35, 18), (3, 18), (0.6, 14.6)]), 'red', line=R['red'][3], ball=(13, 6, 22, 13))
    for y in (8, 12.6):
        fill(a, a.limb([(19 - y * 1.2, y + 2), (19 + y * 1.2, y + 2)], 0.45), R['red'][3])


@prop('palm', 56, 74, GREEN)
def _(a):
    t = fill(a, a.limb([(18, 73), (22, 52), (31, 30), (33, 18)], 3.4, 2.2), 'wood', line=BROWN, ball=(22, 40, 12, 44))
    for y in range(24, 72, 5):
        fill(a, a.limb([(12, y + 1), (40, y - 1)], 0.45), R['wood'][3], inside=t)
    for p in ([(32, 18), (22, 8), (10, 8), (2, 18), (12, 14), (22, 15)], [(33, 18), (40, 6), (50, 7), (55, 17), (46, 13), (38, 15)], [(32, 17), (28, 6), (32, 1), (40, 1), (37, 7), (35, 13)],
              [(32, 18), (20, 17), (10, 26), (9, 35), (17, 27), (27, 22)], [(33, 18), (43, 18), (50, 27), (50, 35), (43, 27), (35, 22)]):
        f = fill(a, a.blob(p), 'leaf', line=R['leaf'][3])
    for x, y in ((29, 20), (34, 21.4)):
        fill(a, a.ell(x, y, 2.6), 'wood', line=BROWN)


@prop('parasol', 44, 52)
def _(a):
    fill(a, a.limb([(22, 4), (24, 51)], 1), 'pale')
    top = fill(a, a.blob([(1, 21), (6, 10), (21, 3), (37, 9), (43, 20), (34, 18), (22, 20), (10, 18.6)]), 'red', ball=(16, 11, 24, 13))
    for p in ([(21, 2), (14, 20), (6, 22), (8, 8)], [(21, 2), (30, 20), (22, 22)], [(21, 2), (44, 22), (37, 20), (34, 6)]):
        fill(a, a.poly(p), 'white', inside=top, ball=(16, 11, 24, 13))
    fill(a, a.ell(21, 2.6, 1.5), 'gold')


@prop('castle', 32, 24, '#A9793F')
def _(a):
    for x, y, w in ((3, 9, 7), (22, 9, 7), (11.4, 4, 9)):
        fill(a, rect(a, x, y, x + w, 23.4), 'sand', line=R['sand'][3])
        for k in range(3):
            fill(a, rect(a, x + k * (w - 2) / 2, y - 2, x + k * (w - 2) / 2 + 2, y), 'sand')
    fill(a, rect(a, 1, 17, 31, 23.6), 'sand', line=R['sand'][3], ball=(11, 18, 18, 7))
    fill(a, a.ell(16, 21, 2.6, 3.4), R['sand'][3])
    fill(a, a.limb([(16, 2), (16, -2)], 0.4), BROWN)


@prop('starfish', 12, 12, '#B4502F')
def _(a):
    fill(a, star_shape(a, 6, 6.4, 6, 0.46), 'orange')


@prop('shell', 12, 10, '#B4709A')
def _(a):
    s = fill(a, a.blob([(6, 9.4), (0.8, 5), (3, 1.4), (6, 0.6), (9, 1.4), (11.2, 5)]), 'pink')
    for x in (3.6, 6, 8.4):
        fill(a, a.limb([(6, 9), (x, 2)], 0.35), R['pink'][3], inside=s)


@prop('boat', 24, 24, '#5E5A78')
def _(a):
    fill(a, a.poly([(12, 0.6), (12, 15), (3, 15)]), 'pale')
    fill(a, a.poly([(13.4, 3), (13.4, 15), (21, 15)]), 'red')
    fill(a, a.poly([(1, 17), (23, 17), (19, 23), (5, 23)]), 'blue')


# ---------------- forest and night
@prop('jungle', 34, 84, '#2A4F43')
def _(a):
    t = fill(a, a.blob([(12, 0), (22, 0), (21, 30), (23, 60), (31, 83), (22, 79), (17, 84), (11, 79), (2, 83), (11, 60), (13, 30)], 6), ['#A9875F', '#86684A', '#654B3C', '#4A3832'], ball=(13, 40, 11, 50))
    for y in (14, 34, 52):
        fill(a, a.limb([(14, y), (17, y + 4), (16, y + 10)], 0.5), '#4A3832', inside=t)
    for pts in ([(20, 0), (27, 20), (24, 40), (30, 58)], [(13, 0), (6, 16), (9, 34), (4, 46)]):
        fill(a, a.limb(pts, 0.8), 'leaf', line=R['leaf'][3])
    for x, y in ((26, 12), (25, 30), (28, 50), (7, 12), (8, 28), (5, 42)):
        fill(a, a.ell(x, y, 2.6, 1.6, 30), 'leaf', line=R['leaf'][3])


@prop('fern', 36, 26, GREEN)
def _(a):
    for p in ([(18, 25), (9, 17), (1, 17), (0.6, 21), (8, 21.4)], [(18, 25), (12, 10), (5, 5), (3.6, 9), (9, 15)], [(18, 25), (17, 10), (19, 1), (22, 6), (21, 15)],
              [(18, 25), (25, 11), (32, 7), (33, 11), (27, 17)], [(18, 25), (27, 18), (35.4, 18), (35, 22), (27, 22)]):
        f = fill(a, a.blob(p), 'leaf', line=R['leaf'][3])


@prop('lily', 26, 12, GREEN)
def _(a):
    fill(a, a.ell(13, 8, 12, 3.6), 'leaf', ball=(9, 6.6, 14, 5))
    fill(a, a.ell(13, 7.4, 9.6, 2.2), R['leaf'][1])
    for x, y in ((16, 5), (19.4, 5), (17.6, 2.8)):
        fill(a, a.ell(x, y, 2, 2.4), 'pink', line=R['pink'][3])


@prop('mushrooms', 18, 15)
def _(a):
    for x, y, k in ((6, 5, 1), (13.4, 8.6, .68)):
        fill(a, rect(a, x - 1.6 * k, y, x + 1.6 * k, 14.6), 'pale')
        c = fill(a, a.blob([(x - 5.4 * k, y + 1), (x - 4 * k, y - 3 * k), (x, y - 4.6 * k), (x + 4 * k, y - 3 * k), (x + 5.4 * k, y + 1), (x, y + 2)]), 'red')
        fill(a, a.ell(x - 2 * k, y - 1.4 * k, 1) | a.ell(x + 2 * k, y - 1.6 * k, 1), '#FFFFFF', inside=c)


@prop('fullmoon', 24, 24, None)
def _(a):
    m = fill(a, a.ell(12, 12, 11.4), ['#FFFDEB', '#FFF3C4', '#F1DA97', '#D9B871'], ball=(9.6, 9.6, 13, 13), levels=(.97, .74, .1))
    for x, y, r in ((8, 8, 2.4), (15, 14, 3), (9, 16, 1.6), (16, 6.6, 1.4)):
        fill(a, a.ell(x, y, r), '#E6CB86', inside=m)


@prop('pine', 28, 44, '#1E2A50')
def _(a):
    fill(a, rect(a, 12, 38, 16, 43.4), ['#5A4660'] * 3 + ['#40324A'])
    for y, r in ((40, 13.4), (31, 11), (22, 8.6), (14, 6)):
        fill(a, a.poly([(14, y - 13), (14 + r, y), (14 - r, y)]), ['#5F8F9A', '#457684', '#335B70', '#26455C'], line='#26455C', ball=(10, y - 8, 12, 11))


@prop('tent', 52, 34, '#3A2440')
def _(a):
    fill(a, a.poly([(18, 1), (38, 1), (51.4, 33.4), (31, 33.4)]), 'orange', ball=(28, 6, 24, 30))
    f = fill(a, a.poly([(18, 1), (31, 33.4), (0.6, 33.4)]), 'gold', line=R['orange'][3], ball=(10, 12, 18, 24))
    fill(a, a.poly([(17.6, 10), (23.4, 33.4), (10, 33.4)]), '#5A2F3E', inside=f)
    fill(a, a.poly([(17.6, 10), (12.6, 24), (8, 33.4), (11.6, 33.4)]), '#FFE9A8', inside=f)


def campfire(k):
    def draw(a):
        for p in ([(2, 17), (17, 14)], [(3, 14), (18, 17)]):
            fill(a, a.limb(p, 1.8), 'wood', line=BROWN)
        top = (10 + k * 1.6, 0.6 + k)
        fill(a, a.blob([top, (14, 6), (15.6, 11), (13, 15), (7, 15), (4.4, 11), (5.6, 6 - k), (8, 7)]), ['#FFB04A', '#FA7A34', '#E4472F', '#A92E3A'], ball=(9, 9, 7, 8))
        fill(a, a.blob([(10 - k, 6), (12.4, 10), (11.4, 14), (8.4, 14), (7.4, 10.6)]), ['#FFFDE0', '#FFE27A', '#FFC23C', '#F59A2C'])
    return draw


prop('campfire', 20, 20)(campfire(0))
prop('campfire2', 20, 20)(campfire(1))


# ================================================================ the games (RF-JOG-01..05)
def game(name, w, h, line=INK):
    return art('games/' + name, w + 2, h + 2, 1, 1, outline=line)


PAW = ['.w...w.', 'ww.w.ww', 'w..w..w', '..www..', '.wwwww.', '.ww.ww.']
HEART = ['.ww.ww.', 'wwwwwww', 'wwwwwww', '.wwwww.', '..www..', '...w...']


def disc(a, x, y, rx, ry, tall, ramp, mark=None):
    """A round piece seen from above: its side, the top and the picture on it."""
    c = R[ramp]
    side = fill(a, a.ell(x, y + tall, rx, ry) | rect(a, x - rx, y, x + rx, y + tall), c[3], line=INK)
    fill(a, rect(a, x - rx, y, x - rx * .2, y + tall + ry), c[2], inside=side)
    top = fill(a, a.ell(x, y, rx, ry), c[1], line=INK)
    fill(a, a.ell(x, y, rx * .8, ry * .78), c[2], inside=top)
    fill(a, a.ell(x - .6, y - .6, rx * .94, ry * .94) - a.ell(x + .9, y + .9, rx * .94, ry * .94), c[0], inside=top)
    if mark:
        a.stamp(mark, round(x) - 3, round(y) - 2, {'w': c[0]}, top)
    return top


for side, ramp in (('a', 'teal'), ('b', 'orange')):
    for king in (False, True):
        def piece(a, side=side, ramp=ramp, king=king):
            disc(a, 9, 13, 8.8, 7.4, 3, ramp, None if king else HEART if side == 'a' else PAW)
            if king:
                fill(a, a.poly([(2.6, 3), (6, 7), (9, 1), (12, 7), (15.4, 3), (14.4, 13), (3.6, 13)]), 'gold', line=INK, ball=(7, 6, 9, 9))
                a.stamp(['rr', 'rr'], 8, 9, {'r': R['red'][1]})
        game('ck_' + side + ('k' if king else ''), 18, 25)(piece)


@game('tub', 112, 40, '#3E6E86')
def _(a):
    """The front of the bathtub: the pet and the foam go behind it."""
    for x in (24, 88):
        fill(a, a.blob([(x - 6, 32), (x + 6, 32), (x + 4, 37), (x + 7, 40), (x - 7, 40), (x - 4, 37)], 6), 'gold', line=R['gold'][3])
    fill(a, a.blob([(5, 5), (107, 5), (103, 22), (92, 34), (70, 36.4), (42, 36.4), (20, 34), (9, 22)], 8), ['#FFFFFF', '#F4FBFF', '#D3E9F5', '#A3C6DE'], ball=(44, 8, 66, 34))
    fill(a, rect(a, 0.6, 0.6, 111.4, 6.4, 3), ['#C8F7F2', '#7CDCD6', '#47B6BC', '#2F8E9E'], line='#6FA6C0', ball=(40, 1, 74, 8))
    fill(a, heart_shape(a, 56, 20, .9), 'pink', line=R['pink'][3])


@game('circus', 74, 66, '#7A2F3C')
def _(a):
    for i in range(8):
        x0, x1 = 6 + i * 7.75, 6 + (i + 1) * 7.75
        fill(a, a.poly([(x0, 28), (x1, 28), (x1, 65), (x0, 65)]), 'red' if i % 2 else 'pale', ball=(30, 40, 42, 40))
        fill(a, a.poly([(37, 7), (x0 * 1.09 - 4, 30), (x1 * 1.09 - 4, 30)]), 'pale' if i % 2 else 'red', ball=(30, 20, 44, 26))
    for i in range(9):
        fill(a, a.ell(5 + i * 8, 30, 4.2, 3.4), 'gold' if i % 2 else 'teal', line='#7A2F3C')
    fill(a, a.blob([(37, 38), (46, 48), (46, 66), (28, 66), (28, 48)], 6), 'dark', line='#7A2F3C')
    fill(a, a.limb([(37, 8), (37, 1)], .7), 'wood')
    fill(a, a.poly([(37.6, 0.4), (48, 3), (37.6, 6)]), 'gold', line='#7A4B1E')


@game('g_bubbles', 32, 30, '#2C6E9A')
def _(a):
    for x, y, r in ((13, 17, 12), (26.6, 7, 5), (27, 24, 3.6)):
        b = fill(a, a.ell(x, y, r), ['#F4FDFF', '#CFF3FF', '#9ADBF7', '#6DBBE8'], line='#2C6E9A', ball=(x + r * .2, y + r * .2, r * 1.15, r * 1.15))
        fill(a, a.ell(x - r * .44, y - r * .46, r * .22, r * .18), '#FFFFFF', inside=b)
    fill(a, heart_shape(a, 13, 17.4, 1.02), 'pink', line=R['pink'][3])


@game('g_memory', 32, 28)
def _(a):
    back = fill(a, rect(a, 0, 0.6, 16, 22, 1.4), 'teal', ball=(5, 7, 16, 20))
    fill(a, rect(a, 2, 2.6, 14, 20) - rect(a, 3, 3.6, 13, 19), R['teal'][0], inside=back)
    a.stamp(PAW, 5, 8, {'w': '#FFFFFF'})
    fill(a, rect(a, 14, 5.6, 31, 28, 1.4), 'pale', line=INK, ball=(20, 12, 18, 22))
    fill(a, heart_shape(a, 22.6, 16.8, .92), 'pink', line=R['pink'][3])


@game('g_ttt', 32, 28)
def _(a):
    fill(a, rect(a, 0.6, 0.6, 31.4, 27.4, 1), 'wood', ball=(10, 6, 26, 24))
    board = fill(a, rect(a, 3, 3, 29, 25), ['#5E9C82', '#427C68', '#336353', '#264C42'], line=R['wood'][3], ball=(12, 8, 24, 22))
    for q in ([(12, 5), (12, 23)], [(20.4, 5), (20.4, 23)], [(5, 10), (27, 10)], [(5, 17.6), (27, 17.6)]):
        fill(a, a.limb(q, .5), '#E8F6EC', inside=board)
    for q in ([(5.4, 4.6), (9, 8)], [(9, 4.6), (5.4, 8)], [(14.6, 12), (18, 15.6)], [(18, 12), (14.6, 15.6)]):
        fill(a, a.limb(q, .8), '#FFC4D8', inside=board)
    fill(a, a.ell(24.4, 6.6, 2.5) - a.ell(24.4, 6.6, 1.2), '#FFD84F', inside=board)
    fill(a, a.ell(7.4, 21, 2.4) - a.ell(7.4, 21, 1.1), '#FFD84F', inside=board)


@game('g_blocks', 30, 30)
def _(a):
    for x, y, c in ((0, 20, 'purple'), (10, 20, 'purple'), (20, 20, 'gold'), (0, 10, 'teal'), (10, 10, 'pink'), (20, 10, 'gold'), (10, 0, 'pink')):
        r = R[c]
        cell = fill(a, rect(a, x, y, x + 10, y + 10), r[2], line=INK)
        fill(a, rect(a, x, y, x + 10, y + 2), r[1], inside=cell)
        fill(a, rect(a, x, y + 8, x + 10, y + 10), r[3], inside=cell)
        fill(a, rect(a, x + 3, y + 3.4, x + 7, y + 6.6), r[1], inside=cell)
        fill(a, rect(a, x + 1, y + 1, x + 3, y + 2), '#FFFFFF', inside=cell)


@game('g_volley', 32, 30)
def _(a):
    sky = fill(a, rect(a, 0, 0, 32, 30, 2), '#A5DEF7')
    fill(a, rect(a, 0, 23, 32, 30), '#F6DDA2', inside=sky)
    for y in (8, 13, 18, 23):
        fill(a, rect(a, 0, y, 32, y + 1), '#FFFFFF', inside=sky)
    for x in range(2, 32, 5):
        fill(a, rect(a, x, 4, x + 1, 24), '#FFFFFF', inside=sky)
    fill(a, rect(a, 0, 3, 32, 6), R['red'][1], inside=sky)
    ball = fill(a, a.ell(16, 18, 10.6), 'pale', line=INK, ball=(13, 14, 15, 15))
    fill(a, a.blob([(16, 6), (23, 10), (27.6, 18), (19, 18)], 8), 'gold', inside=ball)
    fill(a, a.blob([(5, 15), (13, 14), (16, 18), (11, 28), (4, 23)], 8), 'blue', inside=ball)
    fill(a, a.blob([(17, 20), (28, 20), (24, 29), (16, 30)], 8), 'red', inside=ball)
    a.stamp(['ww', 'w.'], 11, 11, {'w': '#FFFFFF'})


@game('g_checkers', 32, 30)
def _(a):
    board = fill(a, rect(a, 0, 0, 32, 30, 2), R['cream'][1])
    for i in range(16):
        if (i + i // 4) % 2:
            fill(a, rect(a, i % 4 * 8, i // 4 * 7.6, i % 4 * 8 + 8, i // 4 * 7.6 + 7.6), R['wood'][1], inside=board)
    disc(a, 22, 19, 8.6, 7.2, 3, 'orange', PAW)
    disc(a, 10, 9.6, 8.6, 7.2, 3, 'teal', HEART)


@art('ui/moon_s', 14, 14, 1, 1)
def _(a):
    fill(a, a.ell(5.5, 5.5, 5.4) - a.ell(7.7, 4.0, 4.0), 'gold', ball=(4, 4, 7, 7))


@art('ui/cup_s', 13, 12, outline=False)
def _(a):
    a.stamp(['..KKKKKKKKK..', '.KKWYYYYOOKK.', 'KYKWYYYYOOKOK', 'KYKYYYYYOOKOK', '.KKYYYYYOOKK.', '...KYYYOOK...', '....KKYKK....',
             '.....KOK.....', '...KKBBBKK...', '...KBBBBDK...', '...KKKKKKK...'], 0, 0,
            {'K': '#2E1D29', 'W': '#FFF6C4', 'Y': '#FFD84F', 'O': '#EF9F2B', 'B': '#A8693F', 'D': '#7A4526'})


# ================================================================ big arrows: the buttons of the games and whose turn it is
@art('ui/go', 22, 20, 1, 1)
def _(a):
    fill(a, a.poly([(1, 5.6), (9.4, 5.6), (9.4, 0.6), (19.4, 9), (9.4, 17.4), (9.4, 12.4), (1, 12.4)]), 'white', ball=(8, 6, 14, 13))


@art('ui/spin', 21, 21, 1, 1)
def _(a):
    fill(a, a.ell(9, 10.4, 8.2) - a.ell(9, 10.4, 4.2) - a.poly([(9, 10.4), (9, -2), (24, -2), (24, 10.4)]), 'white', ball=(6, 7, 14, 14))
    fill(a, a.poly([(8.6, -0.4), (17.4, 4.4), (8.6, 9.4)]), 'white', ball=(10, 3, 8, 7))


@art('ui/land', 20, 23, 1, 1)
def _(a):
    fill(a, a.poly([(5.6, 0.6), (12.4, 0.6), (12.4, 7), (17.4, 7), (9, 15.6), (0.6, 7), (5.6, 7)]), 'white', ball=(6, 5, 12, 12))
    fill(a, rect(a, 0.6, 17.6, 17.4, 20.6, 1), 'white')


@art('ui/turn', 18, 15, 1, 1)
def _(a):
    fill(a, a.poly([(5, 0.4), (11, 0.4), (11, 4.4), (15.4, 4.4), (8, 12.6), (0.6, 4.4), (5, 4.4)]), 'gold', ball=(6, 4, 10, 9))
