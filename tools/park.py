"""Pictures of the park (RF-PAR) and of the games of 1.9: boxes, snake, fishing and race, registered in tools/art.py."""
from art import INK, R, fill, flower, rect, star_shape, ui
from props import BROWN, GREEN, game
import homes  # noqa: F401  (its ramps)

R.update({'grass': ['#C6EE8A', '#9BDA66', '#77C050', '#4E9440'], 'crate': ['#FFD79A', '#E9AE68', '#C98646', '#8A5630'], 'night': ['#8FB4F0', '#5D86D8', '#3F62B4', '#2B4486']})


def post(a, x0, y0, x1, y1, r, ramp):
    fill(a, a.limb([(x0, y0), (x1, y1)], r), ramp, line=R[ramp][3])


# ================================================================ the toys of the park
@game('pk_swing', 128, 92, BROWN)
def _(a):
    for x, s in ((13, 1), (115, -1)):
        post(a, x, 5, x + s * 9, 87, 1.9, 'teal')
        post(a, x, 5, x - s * 10, 91, 2.2, 'teal')
        post(a, x - s * 6.4, 58, x + s * 5.6, 56, 1.3, 'gold')
    fill(a, a.limb([(5, 5), (123, 5)], 3), 'red', line=R['red'][3], ball=(50, 4, 90, 6))
    for x in (5, 123):
        fill(a, a.ell(x, 5, 4), 'gold', line=R['gold'][3])
    for x in (29, 55, 73, 99):
        fill(a, rect(a, x - 2, 3, x + 2, 10), 'gold', line=R['gold'][3])


@game('pk_slide', 122, 88, BROWN)
def _(a):
    for x in (28, 40):
        post(a, x, 30, x + (1 if x > 30 else 0), 87, 1.7, 'blue')
    post(a, 84, 62, 84, 87, 1.6, 'blue')
    for y in range(37, 86, 8):
        post(a, 9 - (y - 30) * .06, y, 21 - (y - 30) * .06, y, 1.2, 'gold')
    for x in (8, 21):
        post(a, x, 12, x - 4, 87, 1.8, 'blue')
    fill(a, rect(a, 5, 28, 46, 33), 'orange', line=R['orange'][3], ball=(18, 28, 34, 5))
    for x in (30, 42):
        post(a, x, 14, x, 28, 1.3, 'blue')
    post(a, 20, 13, 43, 13, 1.7, 'red')
    fill(a, a.limb([(42, 25), (54, 32), (68, 48), (84, 68), (98, 77), (118, 78)], 3.4), 'gold', line=R['gold'][3], ball=(66, 34, 60, 44))
    fill(a, a.limb([(43, 30), (54, 37), (68, 53), (84, 73), (98, 81.6), (119, 82)], 3), 'red', line=R['red'][3], ball=(66, 44, 66, 44))


@game('pk_seesaw', 34, 26)
def _(a):
    fill(a, a.poly([(12, 4), (22, 4), (32, 25), (2, 25)]), 'purple', ball=(14, 12, 18, 16))
    fill(a, a.poly([(15, 12), (19, 12), (23, 22), (11, 22)]), R['purple'][3])
    fill(a, a.ell(17, 5, 4.4), 'gold', line=R['gold'][3])


@game('pk_trampoline', 104, 32)
def _(a):
    for x in (12, 34, 70, 92):
        post(a, x, 12, x + (2 if x < 52 else -2), 31, 1.7, 'gray')
    fill(a, a.ell(52, 11, 51, 10), 'blue', ball=(38, 7, 60, 12))
    for i in range(12):
        fill(a, a.ell(8 + i * 8, 11 + (3.4 if 2 < i < 9 else 1.6), .8), R['blue'][0])
    fill(a, a.ell(52, 9.6, 41, 6.6), 'dark', line=R['blue'][3], ball=(40, 5, 52, 9))


@game('pk_shower', 74, 90, '#7A2F3C')
def _(a):
    fill(a, a.blob([(31, 30), (43, 30), (42, 60), (46, 89), (28, 89), (32, 60)], 6), 'cream', ball=(34, 56, 9, 40), line=R['cream'][3])
    fill(a, a.ell(37, 30, 26, 5), 'pink', line=R['pink'][3])
    cap = fill(a, a.blob([(1, 29), (5, 14), (20, 3), (37, 0.8), (54, 3), (69, 14), (73, 29), (60, 33), (37, 34.6), (14, 33)]), 'red', ball=(26, 14, 46, 28), line=R['red'][3])
    for x, y, r in ((18, 15, 5), (38, 9, 4.4), (56, 17, 5.4), (36, 24, 4), (8, 26, 3), (66, 28, 2.6)):
        fill(a, a.ell(x, y, r, r * .84), 'pale', inside=cap)


@game('pk_carousel', 156, 54, '#7A2F3C')
def _(a):
    fill(a, a.limb([(78, 1), (78, 10)], .8), 'gold')
    fill(a, a.poly([(79, 0.6), (91, 4), (79, 7.6)]), 'gold')
    roof = fill(a, a.blob([(78, 6), (96, 16), (126, 28), (155, 36), (155, 41), (1, 41), (1, 36), (30, 28), (60, 16)], 5), 'pale', ball=(60, 26, 92, 30), line=R['red'][3])
    n = 9
    for i in range(0, n, 2):
        x0, x1 = 1 + 154 * i / n, 1 + 154 * (i + 1) / n
        fill(a, a.poly([(78, 6), (x1, 41), (x0, 41)]), 'red', inside=roof, ball=(60, 26, 92, 30))
    for i in range(n):
        x = 1 + 154 * (i + .5) / n
        fill(a, a.ell(x, 42, 8.6, 6.4), 'red' if i % 2 == 0 else 'pale', line=R['red'][3])
    fill(a, rect(a, 1, 37, 155, 41), 'gold', line=R['gold'][3], ball=(50, 38, 110, 5))
    for x in range(7, 154, 11):
        fill(a, a.ell(x, 39, 1.2), '#FFFDEB')


@game('pk_pony', 42, 38, '#8A6A8A')
def _(a):
    for p in ([(13, 24), (8, 29), (5, 36)], [(17, 26), (17, 31), (12, 36)], [(29, 26), (32, 31), (30, 37)], [(32, 23), (38, 28), (38, 35)]):
        fill(a, a.limb(p, 2.2, 1.8), 'pale', line=R['pale'][3])
        fill(a, a.ell(p[2][0], p[2][1], 2.2, 1.6), 'gold')
    fill(a, a.limb([(34, 18), (40, 20), (40.6, 29)], 2.4, 1.2), 'pink', line=R['pink'][3])
    fill(a, a.blob([(10, 19), (16, 15.6), (28, 16), (36, 18), (36, 25), (26, 28), (14, 27)]), 'pale', line=R['pale'][3], ball=(20, 18, 20, 11))
    fill(a, a.blob([(9, 22), (7, 12), (9, 5), (15, 3), (19, 9), (20, 19), (15, 23)]), 'pale', line=R['pale'][3])
    fill(a, a.blob([(9, 5), (4, 9), (1, 14), (3, 17), (8, 15.4), (12, 11)], 8), 'pale', line=R['pale'][3])
    for x, y in ((14, 3), (17.4, 7), (19.4, 12), (20.4, 17)):
        fill(a, a.ell(x, y, 2.6, 3), 'pink', line=R['pink'][3])
    fill(a, a.poly([(10, 5), (11, 0.6), (14, 4)]), 'pale', line=R['pale'][3])
    a.dot(8, 9, INK), a.dot(8, 10, INK)
    s = fill(a, a.blob([(21, 14), (30, 14), (31.6, 23), (20.4, 23)], 6), 'purple', line=R['purple'][3])
    fill(a, star_shape(a, 26, 19, 3), 'gold', inside=s)


@game('pk_gate', 108, 84)
def _(a):
    for x in (3, 91):
        fill(a, rect(a, x, 26, x + 14, 83), 'terra', ball=(x + 4, 50, 12, 40))
        for y in range(34, 82, 8):
            fill(a, rect(a, x, y, x + 14, y + 1), R['terra'][3])
        fill(a, rect(a, x - 2, 76, x + 16, 83.4), 'stone', line=R['stone'][3])
        fill(a, rect(a, x - 2, 22, x + 16, 28), 'stone', line=R['stone'][3])
        fill(a, a.ell(x + 7, 16.4, 6), 'gold', line=R['gold'][3])
    arch = a.ell(54, 34, 43, 30) - a.ell(54, 38, 33, 23) - rect(a, 0, 34, 108, 84)
    fill(a, arch, 'red', line=R['red'][3], ball=(40, 14, 50, 26))
    sign = fill(a, a.blob([(35, 3), (54, 0.6), (73, 3), (74, 21), (54, 23.4), (34, 21)], 4), 'wood', line=R['wood'][3], ball=(48, 8, 28, 17))
    fill(a, a.ell(54, 14.6, 5.4, 4.2), 'gold', inside=sign)
    for x, y in ((47, 10), (51.6, 6.4), (56.6, 6.4), (61, 10)):
        fill(a, a.ell(x, y, 2, 2.3), 'gold', inside=sign)


@game('pk_bench', 46, 24)
def _(a):
    for x in (6, 38):
        post(a, x, 4, x, 23, 1.2, 'dark')
    for y in (3, 8):
        fill(a, a.limb([(2, y), (44, y)], 1.6), 'wood', line=R['wood'][3])
    fill(a, rect(a, 1, 13, 45, 17), 'wood', line=R['wood'][3], ball=(16, 13, 34, 4))


@game('pk_cart', 46, 54)
def _(a):
    for x in (12, 36):
        fill(a, a.ell(x, 47, 6), 'dark')
        fill(a, a.ell(x, 47, 2.4), 'gold')
    fill(a, rect(a, 6, 28, 42, 44), 'red', ball=(20, 32, 28, 14))
    for x in (11, 21, 31):
        fill(a, rect(a, x, 29, x + 5, 44), R['pale'][1])
    glass = fill(a, rect(a, 8, 12, 40, 28), '#CFF2FF', line=R['red'][3])
    for i, (x, y) in enumerate(((11, 26), (16, 24), (21, 26), (26, 23), (31, 25), (36, 26), (14, 21), (24, 19.6), (33, 21))):
        fill(a, a.ell(x, y, 3.2, 2.8), 'pale' if i % 3 else 'gold', inside=glass, line=R['cream'][3])
    fill(a, a.blob([(3, 13), (8, 4), (23, 1), (38, 4), (43, 13)], 5), 'red', line=R['red'][3], ball=(17, 6, 28, 11))
    for x in (9, 21, 33):
        fill(a, a.poly([(23 + (x - 23) * .5, 1), (23 + (x + 5 - 23) * .5, 1), (x + 5, 13.6), (x, 13.6)]), R['pale'][1], inside=a.px.keys())
    fill(a, a.limb([(2, 13.4), (44, 13.4)], 1), 'gold')


# ================================================================ pushing boxes: 20 px a square, seen from above
@game('bx_box', 20, 24, '#5A331F')
def _(a):
    fill(a, rect(a, 0, 15, 20, 23.6), 'crate', ball=(6, 14, 18, 8), levels=(2, 1.4, .1))
    for x in (6, 13):
        fill(a, rect(a, x, 17, x + 1, 24), R['crate'][3])
    fill(a, rect(a, 0, 0, 20, 17), R['crate'][1])
    fill(a, rect(a, 3, 3, 17, 14), R['crate'][2])
    fill(a, a.limb([(4, 4), (16, 13)], 1.5), R['crate'][1], line=R['crate'][3])
    fill(a, a.limb([(16, 4), (4, 13)], 1.5), R['crate'][1], line=R['crate'][3])
    fill(a, rect(a, 0, 0, 20, 1), R['crate'][0]), fill(a, rect(a, 0, 0, 1, 17), R['crate'][0])
    for x, y in ((1, 1), (17, 1), (1, 14), (17, 14)):
        fill(a, rect(a, x, y, x + 2, y + 2), R['crate'][3])


@game('bx_done', 20, 24, '#7A4A12')
def _(a):
    fill(a, rect(a, 0, 15, 20, 23.6), 'gold', ball=(6, 14, 18, 8), levels=(2, 1.4, .1))
    for x in (6, 13):
        fill(a, rect(a, x, 17, x + 1, 24), R['gold'][3])
    fill(a, rect(a, 0, 0, 20, 17), R['gold'][1])
    b = fill(a, rect(a, 2, 2, 18, 15), R['gold'][2])
    fill(a, a.ell(10, 10.6, 3.6, 2.8), '#FFFDEB', inside=b)
    for x, y in ((5, 7.6), (8.2, 5), (11.8, 5), (15, 7.6)):
        fill(a, a.ell(x, y, 1.4, 1.6), '#FFFDEB', inside=b)
    fill(a, rect(a, 0, 0, 20, 1), R['gold'][0]), fill(a, rect(a, 0, 0, 1, 17), R['gold'][0])


@game('bx_tree', 20, 34, GREEN)
def _(a):
    fill(a, rect(a, 8, 26, 12, 33.6), 'wood')
    fill(a, rect(a, 1, 2, 19, 27, 2.6), 'leaf', ball=(7, 8, 13, 18))
    for x, y in ((5, 6), (12, 9), (7, 15), (14, 18), (5, 22)):
        a.stamp(['l.l', '.l.'], x, y, {'l': R['leaf'][0]})
        a.stamp(['d'], x + 1, y + 3, {'d': R['leaf'][3]})


@game('bx_hedge', 20, 20, GREEN)
def _(a):
    fill(a, rect(a, 0.6, 1, 19.4, 19, 3), 'leaf', ball=(7, 6, 14, 13))
    for x, y, c in ((5, 5, 'pink'), (13, 8, 'gold'), (7, 13, 'pink')):
        flower(a, x, y, c)


# ================================================================ the snake
def fruit(name, ramp):
    @game(name, 17, 18, R[ramp][3])
    def _(a):
        fill(a, a.limb([(8.6, 5), (9.6, 1)], .8), 'brown')
        fill(a, a.blob([(10, 3), (13, .8), (16, 1.6), (13, 4.4)], 6), 'green')
        fill(a, a.blob([(8.5, 4.4), (13, 3.4), (16.4, 7.6), (15, 14), (11, 17.4), (8.5, 16.6), (6, 17.4), (2, 14), (.6, 7.6), (4, 3.4)]), ramp, ball=(6, 8, 11, 11))


fruit('sn_red', 'red')
fruit('sn_gold', 'gold')


@game('sn_stone', 17, 15, '#5E5870')
def _(a):
    fill(a, a.blob([(1, 10), (3, 4), (9, 1), (14, 4), (16.4, 10), (14, 14), (3, 14)], 6), 'stone', ball=(7, 5, 11, 10))
    fill(a, a.ell(5, 13, 3, 1.4), 'leaf')


# ================================================================ fishing
def swimmer(kind, ramp, spots):
    @game('fs_' + kind, 26, 17)
    def _(a):
        fill(a, a.poly([(18, 8.4), (25.4, 2), (24, 8.4), (25.4, 14.8)]), ramp, line=R[ramp][3])
        fill(a, a.blob([(8, 4), (12, .6), (17, 1), (18, 5)], 6), ramp, line=R[ramp][3])
        b = fill(a, a.blob([(1, 9), (5, 4), (12, 2.6), (19, 6.4), (20.6, 8.6), (18, 11.4), (11, 15), (5, 13.6)]), ramp, line=R[ramp][3], ball=(9, 6, 13, 9))
        for x in spots:
            fill(a, a.limb([(x, 2), (x + 1.4, 9), (x, 16)], .9), R[ramp][0], inside=b)
        fill(a, a.poly([(9, 10), (13.6, 9.4), (12, 13.6)]), ramp, line=R[ramp][3])
        fill(a, a.ell(5.4, 7.6, 1.7), '#FFFFFF', inside=b)
        a.dot(6, 8, INK)


for one in (('red', 'red', (11.4, 15.4)), ('yellow', 'gold', ()), ('blue', 'blue', (13,)), ('purple', 'purple', (11, 14, 17))):
    swimmer(*one)


@game('fs_boot', 20, 20)
def _(a):
    fill(a, a.blob([(4, 1.4), (13, 1.4), (13, 10), (19, 13), (19, 17.6), (3, 17.6)], 5), 'brown', ball=(8, 7, 12, 12))
    fill(a, rect(a, 2.4, 16.4, 19.4, 19.4), 'dark')
    fill(a, rect(a, 3, .8, 14, 3.6), 'cream')


@game('fs_raft', 120, 22)
def _(a):
    for i in range(6):
        x = 2 + i * 19.4
        fill(a, a.limb([(x + 9, 5), (x + 9, 15)], 8.4), 'wood', line=R['wood'][3], ball=(x + 6, 5, 11, 14))
        fill(a, a.ell(x + 9, 14.6, 6.6, 5), 'cream', line=R['wood'][3])
        fill(a, a.ell(x + 9, 14.6, 3.6, 2.6), R['cream'][2]), fill(a, a.ell(x + 9, 14.6, 1.6, 1.1), R['cream'][1])
    for y in (3.6,):
        fill(a, a.limb([(3, y), (117, y)], 1.3), 'straw', line=R['straw'][3])


@game('fs_sail', 52, 76)
def _(a):
    post(a, 8, 2, 8, 75, 1.8, 'wood')
    s = fill(a, a.blob([(10, 6), (28, 10), (46, 24), (51, 44), (47, 56), (28, 52), (10, 54), (13, 30)], 7), 'red', ball=(24, 22, 34, 34))
    for y in (18, 34, 50):
        fill(a, a.limb([(9, y - 4), (28, y), (54, y + 6)], 1.5), 'pale', inside=s)
    fill(a, a.poly([(8, 0.6), (20, 4), (8, 7.6)]), 'gold', line=R['gold'][3])


@game('fs_cabin', 66, 48, '#4A3A44')
def _(a):
    fill(a, rect(a, 44, 4, 51, 20), 'stone')
    fill(a, rect(a, 8, 22, 58, 47), 'wood', ball=(24, 30, 36, 20))
    for y in range(26, 47, 5):
        fill(a, rect(a, 8, y, 58, y + 1), R['wood'][3])
    roof = fill(a, a.poly([(14, 6), (52, 6), (65, 24), (1, 24)]), 'red', ball=(26, 10, 40, 18), line=R['red'][3])
    for y in (12, 18):
        fill(a, rect(a, 0, y, 66, y + 1), R['red'][3], inside=roof)
    fill(a, rect(a, 15, 29, 27, 40), '#FFE9A0', line=R['pale'][1])
    fill(a, rect(a, 20.6, 29, 21.6, 40), R['wood'][3]), fill(a, rect(a, 15, 34, 27, 35), R['wood'][3])
    fill(a, rect(a, 38, 29, 49, 47.4), 'terra', line=R['wood'][3])
    a.dot(47, 39, '#FFD84F')


# ================================================================ the race
def hurdle(i, ramp):
    @game('rc_fence' + str(i), 16, 26)
    def _(a):
        for x, y in ((12.6, 0), (3.4, 6)):
            post(a, x, y + 2, x, y + 18, 1.4, 'pale')
        for y in (3, 9):
            fill(a, a.poly([(13.4, y), (13.4, y + 3.8), (2.6, y + 10), (2.6, y + 6)]), ramp, line=R[ramp][3])
            fill(a, a.poly([(9.6, y + 2), (9.6, y + 6), (6.6, y + 8), (6.6, y + 4)]), '#FFFFFF')


for n, c in enumerate(('red', 'blue', 'gold', 'purple')):
    hurdle(n, c)


@game('rc_cup', 30, 34)
def _(a):
    for x, s in ((6, -1), (24, 1)):
        fill(a, a.ell(x, 9, 5.4, 6) - a.ell(x, 9, 2.6, 3.2), 'gold')
    fill(a, a.blob([(6, 2), (24, 2), (23, 12), (17.6, 19), (12.4, 19), (7, 12)], 5), 'gold', ball=(12, 7, 13, 14), line=R['gold'][3])
    fill(a, rect(a, 13, 18, 17, 25), 'gold', line=R['gold'][3])
    fill(a, rect(a, 7, 24, 23, 33), 'wood')
    fill(a, star_shape(a, 15, 9.4, 4.4), '#FFFDEB')


# ================================================================ the icons
def tile(a, c, w=32, h=30):
    return fill(a, rect(a, 0, 0, w, h, 2), c)


@game('g_park', 40, 34)
def _(a):
    t = tile(a, '#A5DEF7', 40, 34)
    fill(a, a.ell(8, 30, 16, 9) | a.ell(32, 31, 16, 8), '#8CCF93', inside=t)
    fill(a, rect(a, 0, 27, 40, 34), '#83C95C', inside=t)
    for x, y in ((20, 13), (9.6, 12), (30.4, 12), (12.6, 4.6), (27.4, 4.6), (20, 1.8), (12.6, 20), (27.4, 20)):
        fill(a, a.limb([(20, 13), (x, y)], .5), '#FFFFFF', inside=t)
    fill(a, (a.ell(20, 13, 12.4) - a.ell(20, 13, 9.8)), R['red'][2], inside=t)
    for i, (x, y) in enumerate(((20, 2), (30.6, 7), (30.6, 19), (20, 25), (9.4, 19), (9.4, 7))):
        c = ('gold', 'pink', 'teal', 'orange', 'purple', 'blue')[i]
        fill(a, rect(a, x - 2, y - 1, x + 2.4, y + 3), c, line=R[c][3], inside=t)
    for s in (-1, 1):
        fill(a, a.limb([(20, 13), (20 + s * 8, 31)], .9), 'white', line=R['blue'][3])
    fill(a, a.ell(20, 13, 2.4), 'gold', line=R['gold'][3])


@game('g_boxes', 32, 30)
def _(a):
    t = tile(a, '#EFC9A6')
    for x in range(0, 32, 8):
        for y in range(0, 30, 8):
            fill(a, rect(a, x, y, x + 7, y + 7), '#F7DDBE', inside=t)
    fill(a, a.ell(25, 24, 4.6, 3.6), 'pink', inside=t)
    fill(a, rect(a, 4, 18, 22, 25), R['crate'][3], line=INK)
    fill(a, rect(a, 4, 5, 22, 20), R['crate'][1], line=INK)
    fill(a, rect(a, 6, 7, 20, 18), R['crate'][2])
    for p in ([(7, 8), (19, 17)], [(19, 8), (7, 17)]):
        fill(a, a.limb(p, 1.4), R['crate'][1], line=R['crate'][3])
    fill(a, a.poly([(24, 9), (24, 6), (30.6, 12), (24, 18), (24, 15)]), 'red', line=INK)


@game('g_snake', 32, 30)
def _(a):
    t = tile(a, '#8FD069')
    for x in range(0, 32, 8):
        for y in range(0, 30, 8):
            if (x + y) // 8 % 2:
                fill(a, rect(a, x, y, x + 8, y + 8), '#A3DC7C', inside=t)
    body = fill(a, a.limb([(3, 25), (13, 26), (17, 20), (9, 15), (10, 7), (19, 6)], 3.6), 'blue', line=INK, inside=t)
    for x, y in ((8, 25.6), (16, 22), (10.6, 15), (9.6, 9)):
        fill(a, a.ell(x, y, 1.6), R['blue'][0], inside=body)
    fill(a, a.ell(20.6, 8, 6, 5.6), 'blue', line=INK, inside=t)
    for x in (18.6, 23.4):
        fill(a, a.ell(x, 6.6, 1.9, 2.2), '#FFFFFF')
        a.dot(int(x) + 1, 7, INK)
    fill(a, a.ell(25.6, 20, 5.2, 5), 'red', line=INK)
    fill(a, a.limb([(25.6, 15), (26.6, 12.6)], .7), 'brown')


@game('g_fishing', 32, 30)
def _(a):
    t = tile(a, '#BDEBF5')
    fill(a, rect(a, 0, 11, 32, 30), 'water', inside=t, ball=(10, 12, 28, 24), levels=(1.4, .8, .1))
    fill(a, rect(a, 0, 11, 32, 12), '#FFFFFF', inside=t)
    fill(a, a.limb([(1, 9), (12, 3), (24, 2)], .9), 'wood', inside=t, line=BROWN)
    fill(a, a.limb([(24, 2), (24, 15)], .4), '#FFFFFF', inside=t)
    fill(a, a.poly([(9, 21), (2, 15.6), (3, 21), (2, 26.4)]), 'orange', line=INK, inside=t)
    b = fill(a, a.blob([(7, 21), (13, 15.6), (20, 15.4), (26.4, 20), (20, 26.4), (13, 26.4)]), 'orange', line=INK, inside=t)
    fill(a, a.ell(21.6, 19.4, 2), '#FFFFFF', inside=b)
    a.dot(22, 19, INK)
    fill(a, a.limb([(15.6, 16), (14.6, 21), (15.6, 26)], 1), R['orange'][0], inside=b)


@game('g_race', 32, 30)
def _(a):
    t = tile(a, '#F09C6C')
    for y in (0, 10, 20):
        fill(a, rect(a, 0, y, 32, y + 1), '#FFE3C4', inside=t)
    for y in range(0, 30, 5):
        for k in range(2):
            fill(a, rect(a, 22 + k * 4, y, 26 + k * 4, y + 5), '#FFFFFF' if (y // 5 + k) % 2 else '#3A2E46', inside=t)
    fill(a, a.ell(12, 20, 7, 5.6), 'gold', line=INK)
    for x, y in ((4, 12), (9, 7.6), (15, 7.6), (20, 12)):
        fill(a, a.ell(x, y, 2.6, 3), 'gold', line=INK)


@ui('brush')
def _(a):
    fill(a, a.limb([(13.6, 1.6), (7.4, 8.4)], 1.5), 'orange')
    fill(a, a.limb([(8, 7.4), (6.4, 9.4)], 1.9), 'gray')
    fill(a, a.blob([(7, 8), (8.4, 10.6), (6, 14), (1, 14.6), (3, 12), (3.4, 9)], 6), 'pink')


# ================================================================ the buttons of the toys
@ui('t_swing', 26, 20)
def _(a):
    for x, s in ((4, 1), (20, -1)):
        fill(a, a.limb([(x, 2), (x - s * 2.4, 17)], 1), 'teal')
        fill(a, a.limb([(x, 2), (x + s * 2.4, 16)], .8), 'teal')
    fill(a, a.limb([(2.4, 2), (21.6, 2)], 1.5), 'red')
    for x in (9, 15):
        fill(a, a.limb([(x, 3), (x, 12)], .4), '#8A6A5A')
    fill(a, rect(a, 7.4, 11.4, 16.8, 13.8), 'gold')


@ui('t_slide', 26, 20)
def _(a):
    for x in (3, 7.4):
        fill(a, a.limb([(x, 2), (x, 17)], .9), 'blue')
    for y in (6, 10, 14):
        fill(a, a.limb([(3, y), (7.4, y)], .6), 'gold')
    fill(a, a.limb([(7, 4), (13, 7), (17, 14), (23, 15)], 1.9), 'red')


@ui('t_sandbox', 26, 20)
def _(a):
    fill(a, a.limb([(17, 1.6), (20, 9)], .9), 'wood')
    fill(a, a.blob([(18, 8), (22.6, 8), (23, 14), (20.4, 16.6), (17.4, 13)], 5), 'blue')
    fill(a, a.limb([(3, 6), (7.6, 1.6), (12.4, 6)], .6), 'gray')
    fill(a, a.ell(7.6, 6, 5.4, 3), 'sand')
    fill(a, a.poly([(1.6, 6), (13.8, 6), (12, 16.6), (3.4, 16.6)]), 'red')


@ui('t_seesaw', 28, 18)
def _(a):
    fill(a, a.poly([(12.6, 7), (17.4, 14.8), (7.8, 14.8)]), 'purple')
    fill(a, a.limb([(1.6, 11.4), (23.6, 4)], 1.5), 'gold')
    for x, y in ((4, 7), (21, 1.8)):
        fill(a, a.limb([(x, y), (x, y + 3)], .7), 'red')


@ui('t_trampoline', 26, 20)
def _(a):
    for x in (4, 19):
        fill(a, a.limb([(x, 11), (x, 17)], .8), 'gray')
    fill(a, a.ell(11.6, 12, 11, 3.6), 'blue')
    fill(a, a.ell(11.6, 11.6, 7.6, 1.8), 'dark')
    fill(a, a.poly([(11.6, .4), (16, 5), (13.2, 5), (13.2, 8.6), (10, 8.6), (10, 5), (7.2, 5)]), 'gold')


@ui('t_splash', 24, 20)
def _(a):
    fill(a, rect(a, 8.6, 8, 12.4, 17), 'cream')
    cap = fill(a, a.blob([(.6, 8.4), (4, 2), (10.5, .4), (17, 2), (20.4, 8.4), (10.5, 9.8)], 6), 'red')
    for x, y in ((5.6, 5), (11, 3), (15.6, 6)):
        fill(a, a.ell(x, y, 1.5, 1.3), '#FFFFFF', inside=cap)
    for x, y in ((2.6, 12), (5.6, 14.6), (15.6, 12), (18.6, 15)):
        fill(a, a.ell(x, y, 1, 1.6), 'blue')


@ui('t_carousel', 26, 20)
def _(a):
    for x in (4, 11, 18):
        fill(a, a.limb([(x, 7), (x, 14)], .7), 'gold')
    fill(a, a.ell(11.4, 15, 10.4, 2.4), 'purple')
    roof = fill(a, a.poly([(11.4, .4), (22.4, 8), (.4, 8)]), 'pale')
    for x in (.4, 9.2, 18):
        fill(a, a.poly([(11.4, .4), (x + 4.6, 8), (x, 8)]), 'red', inside=roof)
