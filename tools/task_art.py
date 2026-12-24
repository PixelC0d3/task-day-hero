"""Task pictures (RF-TAR-08), 28 x 28, drawn with the engine of tools/pixelart.py in the colors of tools/art.py.

One function per emoji of the tasks in src/js/content.js. tools/task_icons.py puts them in the sheet of the app:
    python3 tools/task_icons.py                      the sheet
    python3 tools/task_icons.py --preview out.png 4  enlarged contact sheet, writes nothing else"""
import math

from art import INK, R, fill, heart_shape, rect, star_shape
from pixelart import Art

SIZE = 28
DRAW = {}


def task(emoji, outline=True):
    def deco(fn):
        def make():
            a = Art(SIZE, SIZE)
            fn(a)
            if outline:
                a.outline(INK)
            return a.image()
        DRAW[emoji] = make
        return fn
    return deco


def shine(a, x, y, rows=('w',), c='#FFFFFF'):
    a.stamp(list(rows), x, y, {'w': c})


def lines(a, pts, c, r=0.45, inside=None):
    for p in pts:
        fill(a, a.limb(p, r), c, inside=inside)


# ---------------------------------------------------------------- the kid's room and clothes
@task('🛏')
def _(a):
    fill(a, rect(a, 1.6, 6, 5.4, 25.4, 1.2), 'brown')
    fill(a, rect(a, 23, 12.6, 26.4, 25.4, 1.2), 'brown')
    fill(a, rect(a, 4.4, 18.6, 24, 23), 'brown', line=R['brown'][3])
    fill(a, rect(a, 4.6, 14.6, 23.6, 20), 'white', line=R['gray'][3])
    fill(a, a.ell(8.8, 13, 4, 2.8, power=2.6), 'white', line=R['gray'][3])
    b = fill(a, a.blob([(12, 12.6), (17, 11.4), (22.4, 12), (24, 14.4), (23.8, 20.6), (12.4, 20.6), (10.8, 16)], 6), 'blue', line=R['blue'][3], ball=(16, 13, 9, 9))
    fill(a, a.poly([(10, 11), (15, 11), (14.4, 21), (11, 21)]), 'cream', inside=b, ball=(12, 13, 4, 9))
    for x, y in ((18, 15), (21, 18), (17, 19)):
        shine(a, x, y, c=R['gold'][1])


@task('🧸')
def _(a):
    for x in (7.6, 20.4):
        fill(a, a.ell(x, 5.4, 3.2), 'brown')
        fill(a, a.ell(x, 5.8, 1.5), R['cream'][2])
    fill(a, a.ell(14, 19, 7.4, 6.6), 'brown')
    fill(a, a.ell(14, 19.6, 4.6, 4.6), 'cream', ball=(13, 18, 5.6, 5.6))
    for s in (-1, 1):
        fill(a, a.limb([(14 + s * 6.4, 15.6), (14 + s * 9.6, 19.4)], 2.3), 'brown', line=R['brown'][3])
        fill(a, a.ell(14 + s * 6, 23.8, 3.5, 2.9), 'brown', line=R['brown'][3])
        fill(a, a.ell(14 + s * 6.2, 24, 1.7, 1.4), R['cream'][2])
    fill(a, a.ell(14, 9.4, 8, 6.6), 'brown', line=R['brown'][3])
    fill(a, a.ell(14, 12, 3.8, 2.7), 'cream', ball=(13, 11, 4.6, 3.6))
    a.stamp(['k......k', 'k......k'], 10, 8, {'k': INK})
    a.stamp(['kk', 'kk'], 13, 11, {'k': INK})
    fill(a, a.poly([(14, 16.6), (10, 14.8), (10, 18.6)]) | a.poly([(14, 16.6), (18, 14.8), (18, 18.6)]), 'red', line=R['red'][3])


def shirt(a, ramp, k=0):
    return fill(a, a.poly([(9, 3.6), (4.4, 6.4), (1.4, 12.4), (5.8, 15), (7.4, 12.8), (7.4 - k, 25), (20.6 + k, 25), (20.6, 12.8), (22.2, 15), (26.6, 12.4), (23.6, 6.4), (19, 3.6), (16.8, 6), (14, 7), (11.2, 6)]), ramp, ball=(11, 10, 14, 15))


@task('👕')
def _(a):
    s = shirt(a, 'teal')
    lines(a, [[(7.4, 12.6), (8.4, 9.6)], [(20.6, 12.6), (19.6, 9.6)]], R['teal'][3], inside=s)
    fill(a, a.limb([(9.4, 4), (11.6, 7), (14, 8), (16.4, 7), (18.6, 4)], 0.8), R['teal'][3], inside=s)
    fill(a, star_shape(a, 14, 15.4, 4.4), 'gold', line=R['teal'][3])


@task('👚')
def _(a):
    s = shirt(a, 'pink', 2.4)
    lines(a, [[(7.4, 12.6), (8.4, 9.6)], [(20.6, 12.6), (19.6, 9.6)], [(14, 9), (14, 25)]], R['pink'][3], inside=s)
    for i in range(6):
        fill(a, a.ell(6 + i * 3.2, 24.6, 1.8), 'white', line=R['pink'][3])
    for x in (-1, 1):
        fill(a, a.poly([(14, 8.6), (14 + x * 5, 3.4), (14 + x * 6.4, 7), (14 + x * 3.6, 10.6)]), 'white', line=R['pink'][3])
    for y in (12, 16, 20):
        a.stamp(['ww', 'ww'], 15, y, {'w': '#FFFFFF'})


@task('🧦')
def _(a):
    for x, ramp, mid in ((10.4, 'orange', 'blue'), (0, 'blue', 'gold')):
        sock = fill(a, a.blob([(x + 6, 3), (x + 13, 3), (x + 13, 14), (x + 13.6, 20), (x + 11, 24), (x + 4, 25.4), (x + 1.6, 22.6), (x + 3, 19), (x + 6, 16)], 5), ramp, line=INK, ball=(x + 7, 10, 9, 15))
        fill(a, a.ell(x + 3.4, 23.4, 3.6, 3.4) | a.ell(x + 13, 20.6, 3, 3.6), mid, inside=sock, ball=(x + 5, 20, 9, 6))
        fill(a, rect(a, x + 4, 7.6, x + 15, 10), R[mid][1], inside=sock)
        fill(a, rect(a, x + 5.4, 2.4, x + 13.6, 6), 'white', line=R[ramp][3], ball=(x + 8, 3, 7, 4))


@task('👟')
def _(a):
    s = fill(a, a.blob([(3, 8), (9.4, 7), (11.4, 11), (15, 14), (21, 15), (25.6, 17.6), (26, 21.4), (3, 21.4), (2, 14)], 6), 'red', ball=(9, 11, 15, 11))
    fill(a, a.blob([(18, 15), (23, 15.4), (26.4, 18), (26.4, 22), (18, 22)], 6), 'white', line=R['red'][3], inside=s)
    fill(a, a.blob([(2, 7), (6.6, 6), (6, 14), (2, 15)], 6), 'white', line=R['red'][3], inside=s)
    fill(a, rect(a, 1.6, 20.4, 26.6, 24, 1), 'white', line=INK, ball=(10, 20, 18, 5))
    lines(a, [[(10.6, 13.6), (13, 10.4)], [(13, 16), (15.4, 12.6)], [(15.6, 17.4), (18, 14)]], '#FFFFFF', 0.8)
    lines(a, [[(5.6, 18), (10, 17), (13, 19)]], '#FFFFFF', 0.7, s)


@task('🌙')
def _(a):
    fill(a, a.ell(13, 14.4, 10.8) - a.ell(18.6, 10.6, 9), 'gold', ball=(10, 10, 14, 16))
    fill(a, star_shape(a, 20.4, 9.4, 4.6), 'gold')


@task('☀')
def _(a):
    for i in range(8):
        t = math.radians(i * 45 + 22.5)
        c, s = math.cos(t), math.sin(t)
        fill(a, a.poly([(14 + c * 13, 14 + s * 13), (14 + c * 8 - s * 3.2, 14 + s * 8 + c * 3.2), (14 + c * 8 + s * 3.2, 14 + s * 8 - c * 3.2)]), 'orange')
    fill(a, a.ell(14, 14, 7.8), 'gold', line=R['orange'][3])
    a.stamp(['k....k', 'k....k', '......', '.k..k.', '..kk..'], 11, 12, {'k': R['orange'][3]})


# ---------------------------------------------------------------- washing
@task('🪥')
def _(a):
    fill(a, a.limb([(3, 23.4), (12, 20.4), (25, 16.8)], 2.2, 1.7), 'blue')
    b = fill(a, a.poly([(14.4, 18), (13, 11.6), (23.6, 8.6), (25.4, 15)]), 'white', line=R['blue'][3], ball=(17, 11, 8, 7))
    lines(a, [[(15.6 + i * 2.7, 12.4 - i * 0.7), (16.6 + i * 2.7, 17 - i * 0.7)] for i in range(4)], R['gray'][1], inside=b)
    fill(a, a.blob([(12.4, 11.6), (12.6, 8), (16, 7.8), (17, 5.4), (20.4, 5.6), (21.4, 3), (24, 4.4), (24, 8.6), (18, 11)], 6), 'pink', ball=(16, 6, 9, 6))
    shine(a, 14, 9)
    shine(a, 18, 7)


@task('🧼')
def _(a):
    fill(a, a.blob([(3, 17), (6, 13.4), (19, 11), (24.6, 13), (25, 18.6), (21, 22.6), (8, 25), (3.4, 22.6)], 8), 'pink', ball=(11, 15, 14, 9))
    fill(a, a.ell(13.6, 16.4, 7, 3, -9), R['pink'][2])
    fill(a, a.ell(13.4, 16.8, 6, 2.2, -9), R['pink'][1])
    for x, y, r in ((7, 7.4, 3.6), (15, 5, 2.6), (21.6, 7.4, 2.2)):
        fill(a, a.ell(x, y, r), ['#FFFFFF', '#E4F6FF', '#BFE2F5', '#8FBEDC'])
        shine(a, int(x - r / 2), int(y - r / 2))


@task('🚿', False)
def _(a):
    fill(a, a.limb([(4, 25.4), (4, 7), (4.6, 4.4), (7, 3.4), (16, 3.4)], 1.4), 'gray')
    fill(a, rect(a, 1.6, 17, 6.6, 20), 'red', line=R['gray'][3])
    fill(a, a.limb([(16, 3), (16, 6)], 1.8), 'gray')
    fill(a, a.poly([(12.4, 5.6), (19.6, 5.6), (24.4, 10.4), (24.4, 12), (7.8, 12), (7.8, 10.4)]), 'gray', line=R['gray'][3], ball=(14, 7, 11, 7))
    a.outline(INK)
    for x, y in ((9, 14), (16, 14), (23, 14), (12, 17), (19, 17), (9, 20), (16, 20), (23, 20), (12, 23), (19, 23)):
        a.stamp(['l.', 'bb', 'bd'], x, y, {'l': R['blue'][1], 'b': R['blue'][1], 'd': R['blue'][2]})


@task('🛁')
def _(a):
    fill(a, a.limb([(4.6, 14), (4.6, 5), (7, 3), (9.4, 5)], 1), 'gray')
    for x, y, r in ((9, 12, 2.8), (13.4, 11, 3.2), (23, 12.4, 2.2)):
        fill(a, a.ell(x, y, r), 'white')
    fill(a, a.ell(18.6, 11.4, 3.6, 2.8), 'gold')
    fill(a, a.ell(17, 7.6, 2.6), 'gold', line=R['gold'][3])
    fill(a, a.poly([(14.8, 7.4), (12.6, 8.4), (14.8, 9)]), 'orange')
    a.dot(16, 7, INK)
    fill(a, a.blob([(3, 14), (25, 14), (24.6, 19), (21, 23.4), (7, 23.4), (3.4, 19)], 6), 'white', line=R['gray'][3], ball=(10, 14, 16, 11))
    fill(a, rect(a, 1.6, 12.8, 26.4, 15.8, 1), 'white', line=R['gray'][3])
    for x in (7, 21):
        fill(a, a.ell(x, 24.6, 1.7), 'gold', line=INK)


@task('🦷')
def _(a):
    fill(a, a.blob([(14, 6), (18.6, 3.6), (23.4, 6), (24, 12), (21.4, 18), (20, 24.4), (17.4, 25), (15.6, 18.4), (14, 17), (12.4, 18.4), (10.6, 25), (8, 24.4), (6.6, 18), (4, 12), (4.6, 6), (9.4, 3.6)], 5), ['#FFFFFF', '#FFFFFF', '#DCEBF7', '#A9C3DA'], ball=(11, 10, 13, 15))
    a.stamp(['..b..', '.bwb.', 'bwwwb', '.bwb.', '..b..'], 19, 1, {'b': R['blue'][1], 'w': '#FFFFFF'})


@task('💧')
def _(a):
    fill(a, a.blob([(14, 2), (18, 9), (22.4, 16), (20.6, 23), (14, 26), (7.4, 23), (5.6, 16), (10, 9)], 6), 'blue', ball=(11.4, 15, 11, 14))
    a.stamp(['.ww', 'ww.', 'ww.', 'w..'], 9, 14, {'w': '#FFFFFF'})


@task('🧺')
def _(a):
    fill(a, a.blob([(15, 14), (16.4, 7.6), (20, 5.4), (23.8, 7.4), (25, 14)], 6), 'blue', ball=(18, 6, 7, 8))
    t = fill(a, a.poly([(7.6, 1.8), (3.6, 4), (0.8, 9.2), (4.2, 11.4), (5.8, 9.4), (5.8, 16), (15.4, 16), (15.4, 9.4), (17, 11.4), (20.4, 9.2), (17.6, 4), (13.6, 1.8), (12.4, 3.8), (10.6, 4.4), (8.8, 3.8)]), 'red', line=INK, ball=(8, 6, 12, 10))
    fill(a, a.limb([(7.8, 2.4), (10.6, 5), (13.4, 2.4)], 0.6), R['red'][3], inside=t)
    lines(a, [[(6, 10), (7.4, 6)], [(15.2, 10), (13.8, 6)]], R['red'][3], 0.45, t)
    b = fill(a, a.poly([(2.6, 13), (25.4, 13), (22.8, 26), (5.2, 26)]), [R['teal'][1]] * 2 + [R['teal'][2]] * 2, line=INK, ball=(9, 14, 20, 14))
    for y, xs in ((16.6, (5.6, 9.4, 13.2, 17, 20.8, 23.6)), (21.4, (7.2, 10.6, 14, 17.4, 20.8))):
        for x in xs:
            fill(a, a.limb([(x, y), (x + (14 - x) * 0.04, y + 1.8)], 0.8), R['teal'][3], inside=b)
    fill(a, rect(a, 1.4, 11, 26.6, 14, 1.4), 'teal', line=R['teal'][3], ball=(9, 11, 18, 4))
    k = fill(a, a.poly([(17.4, 9.4), (22.8, 9.4), (22.8, 18.6), (19.8, 23), (15, 23), (13.8, 20), (17.4, 17.6)]), 'white', line=INK, ball=(18, 12, 9, 11))
    fill(a, rect(a, 16, 11, 24, 12.6), 'pink', inside=k)
    fill(a, rect(a, 16, 14.6, 24, 16.2), 'pink', inside=k)
    fill(a, a.ell(14.6, 21.6, 2, 2), 'pink', inside=k)


# ---------------------------------------------------------------- the house
@task('🏠')
def _(a):
    fill(a, rect(a, 19, 3.4, 22.6, 11), 'red')
    fill(a, rect(a, 4.6, 12, 23.4, 25.4), 'cream')
    fill(a, a.poly([(14, 2), (27, 13.4), (25, 15.6), (3, 15.6), (1, 13.4)]), 'red', line=R['cream'][3], ball=(10, 7, 15, 10))
    fill(a, rect(a, 11, 17.4, 17, 25.4), 'brown', line=INK)
    a.dot(15, 21, R['gold'][1])
    for x in (6.4, 18.8):
        fill(a, rect(a, x, 18, x + 3, 21.4), R['blue'][1], line=INK)


@task('🍽')
def _(a):
    fill(a, a.ell(15, 14, 7.8), 'white', ball=(12, 10, 10, 12))
    fill(a, a.ell(15, 14, 5), R['gray'][1])
    fill(a, a.ell(15.4, 14.4, 4.6), 'white')
    a.stamp(['g.g.g'] * 6 + ['ggggg', 'ggggd', '.ggd.', '.ggd.'] + ['..g..'] * 5 + ['.ggd.'] * 6, 1, 3, {'g': R['gray'][0], 'd': R['gray'][2]})
    a.stamp(['.gd', 'ggd', 'ggd', 'ggd', 'ggd', 'ggd', 'ggd', 'ggd', 'ggd', 'ggd', '.gd'] + ['.g.'] * 4 + ['bbn'] * 6, 24, 3, {'g': R['gray'][0], 'd': R['gray'][2], 'b': R['brown'][1], 'n': R['brown'][3]})


@task('🧽')
def _(a):
    # the sponge of the dishes: soft and yellow on top, rough and green below
    fill(a, rect(a, 2.4, 14, 25.6, 23, 2.6), [R['green'][0], R['green'][1], R['green'][1], R['green'][2]], line=R['green'][3], ball=(14, -2, 40, 25))
    fill(a, rect(a, 2.4, 6, 25.6, 17, 3), [R['gold'][0], R['gold'][1], R['gold'][1], R['gold'][2]], line=R['gold'][3], ball=(14, -8, 44, 25))
    for x, y in ((5, 9), (9, 12), (14, 8), (18, 11), (22, 9), (6, 14), (14, 14), (21, 14)):
        a.stamp(['d'], x, y, {'d': R['gold'][3]})
    for x, y in ((9, 8), (17, 14), (23, 12), (12, 11)):
        a.stamp(['dd'], x, y, {'d': R['gold'][3]})
    for x, y in ((12, 19), (16, 21), (20, 19), (23, 21), (17, 18)):
        a.stamp(['d'], x, y, {'d': R['green'][3]})
    foam = ['#FFFFFF', '#F2FBFF', '#CDEBF8', '#9CC9E2']
    for x, y, r in ((4.4, 22.6, 3), (9.4, 24, 2.5)):
        fill(a, a.ell(x, y, r), foam, line=foam[3])
    for x, y, rows in ((20, 0, ('.bbb.', 'bwbbb', 'bbbbs', 'bbbss', '.bss.')), (14, 2, ('.b.', 'bws', '.s.')), (4, 0, ('.bb.', 'bwbb', 'bbbs', '.ss.'))):
        a.stamp(list(rows), x, y, {'w': '#FFFFFF', 'b': '#D9F2FC', 's': '#9CC9E2'})


@task('🧹')
def _(a):
    fill(a, a.limb([(25, 2.6), (13.4, 14.4)], 1.4), 'brown')
    s = fill(a, a.blob([(11.4, 12), (16, 16.4), (14.6, 21.4), (9, 26), (5, 25), (2.6, 21.6), (2, 18), (6.6, 13.2)], 5), 'straw', ball=(8, 16, 9, 9))
    lines(a, [[(12, 15.4), (4.4, 19.4)], [(13, 16.4), (6, 23.4)], [(14, 17), (10, 24.4)]], R['straw'][3], 0.4, s)
    fill(a, a.limb([(10.6, 12.2), (15.8, 17.4)], 1.6), 'red', line=R['straw'][3])
    a.stamp(['g..', '.g.'], 20, 22, {'g': R['straw'][2]})


@task('🗑')
def _(a):
    c = fill(a, a.poly([(5.6, 9), (22.4, 9), (20.8, 26), (7.2, 26)]), 'teal', ball=(11, 14, 11, 14))
    lines(a, [[(10, 12.4), (10.6, 23)], [(14, 12.4), (14, 23)], [(18, 12.4), (17.4, 23)]], R['teal'][3], 0.7, c)
    fill(a, a.limb([(11, 4.4), (11.6, 2.4), (16.4, 2.4), (17, 4.4)], 1), 'teal')
    fill(a, rect(a, 3.6, 4.4, 24.4, 9, 1.4), 'teal', line=R['teal'][3], ball=(10, 5, 15, 5))


@task('🪣')
def _(a):
    fill(a, a.limb([(4.6, 11), (6, 4), (14, 1.8), (22, 4), (23.4, 11)], 0.8), 'gray')
    for x, y, r in ((8, 9.4, 2.6), (12.4, 7.6, 3), (17.6, 8, 2.8), (21, 9.8, 2)):
        fill(a, a.ell(x, y, r), ['#FFFFFF', '#FFFFFF', '#D5EEFB', '#9CC8E4'])
    fill(a, a.poly([(4.6, 11), (23.4, 11), (21, 26), (7, 26)]), 'blue', line=INK, ball=(10, 15, 13, 13))
    fill(a, rect(a, 3, 10, 25, 13.4, 1), 'blue', line=R['blue'][3])
    fill(a, a.blob([(14, 15.4), (16.6, 19), (16.4, 22), (14, 23.4), (11.6, 22), (11.4, 19)], 5), R['blue'][0])


@task('🪟')
def _(a):
    fill(a, rect(a, 3, 2.4, 25, 23.6, 1), 'brown')
    for x in (5.4, 14.8):
        for y in (4.8, 13.6):
            g = fill(a, rect(a, x, y, x + 7.8, y + 7.4), R['blue'][1], line=R['brown'][3])
            lines(a, [[(x + 1.6, y + 5), (x + 5.4, y + 1.2)], [(x + 4, y + 6.4), (x + 6.4, y + 4)]], '#E8F8FF', 0.6, g)
    fill(a, rect(a, 1.4, 22.8, 26.6, 26.2, 1), 'cream', line=INK)


@task('🚪')
def _(a):
    fill(a, rect(a, 5, 1.8, 23, 26), 'cream')
    fill(a, rect(a, 7.4, 4.2, 20.6, 26), 'red', line=INK, ball=(12, 11, 11, 18))
    for y0, y1 in ((6.8, 13), (16, 23.6)):
        for x in (9.6, 14.8):
            fill(a, rect(a, x, y0, x + 3.6, y1), R['red'][3])
            fill(a, rect(a, x + 0.8, y0 + 0.9, x + 3.6, y1), R['red'][1])
    fill(a, a.ell(18.6, 14.6, 1.2), 'gold', line=R['red'][3])


@task('🪴')
def _(a):
    for pts in ([(14, 16), (9, 13), (2.4, 12.6), (4.4, 8), (10, 9)], [(14, 16), (19, 13), (25.6, 12.6), (23.6, 8), (18, 9)], [(14, 17), (8.4, 9), (8, 3.4), (12.6, 5)], [(14, 17), (19.6, 9), (20, 3.4), (15.4, 5)]):
        leaf = fill(a, a.blob(pts, 6), 'green', line=R['green'][3])
        lines(a, [[pts[0], ((pts[1][0] + pts[-1][0]) / 2, (pts[1][1] + pts[-1][1]) / 2)]], R['green'][3], 0.35, leaf)
    fill(a, a.blob([(14, 17), (11, 9), (14, 2), (17, 9)], 6), 'green', line=R['green'][3])
    fill(a, a.poly([(7.4, 18), (20.6, 18), (18.8, 26.2), (9.2, 26.2)]), 'orange', line=INK, ball=(11, 20, 9, 7))
    fill(a, rect(a, 6, 15.6, 22, 19.2, 1), 'orange', line=R['orange'][3])


@task('🌱')
def _(a):
    fill(a, a.limb([(14, 24), (14, 17), (13.6, 12)], 1.2), 'green')
    fill(a, a.blob([(13.8, 13.6), (9, 13.4), (4, 10), (2.4, 4.4), (8, 4.4), (12.4, 7.4)], 6), 'green', line=R['green'][3])
    fill(a, a.blob([(14, 12), (15, 6), (19.6, 2.6), (25.6, 2.8), (24, 8.4), (19.6, 11.6)], 6), 'green', line=R['green'][3])
    fill(a, a.blob([(3, 26), (5.4, 22), (10, 21), (14, 19.8), (18.6, 21), (22.6, 22), (25, 26)], 6), 'brown', line=INK)
    for x, y in ((8, 24), (13, 23), (18, 24), (21, 25)):
        a.dot(x, y, R['brown'][0])


# ---------------------------------------------------------------- pets
@task('🐶')
def _(a):
    face = ['#F2B66E', '#DE9446', '#BE7434', '#8C5026']
    fill(a, a.ell(14, 14, 9.6, 9.4), face, ball=(11, 10, 12, 12))
    fill(a, a.ell(14, 18.6, 5.8, 5), 'cream', ball=(12, 16, 7, 6))
    for s in (-1, 1):
        fill(a, a.blob([(14 + s * 6, 4.6), (14 + s * 10, 5), (14 + s * 12.4, 10), (14 + s * 12, 17), (14 + s * 9.4, 18.6), (14 + s * 7.6, 14)], 6), ['#C98246', '#A96434', '#844A2A', '#5E3420'], line=INK)
    a.stamp(['kk....kk', 'kw....kw', 'kk....kk'], 10, 11, {'k': INK, 'w': '#FFFFFF'})
    a.stamp(['.kkkk.', '.kkkk.', '..kk..'], 11, 16, {'k': INK})
    a.stamp(['k..k..k', '.kkkkk.', '..rrr..', '..rrr..'], 11, 19, {'k': '#8C5026', 'r': '#F07F86'})


@task('🐱')
def _(a):
    for s in (-1, 1):
        fill(a, a.poly([(14 + s * 2.6, 7), (14 + s * 10.6, 1.8), (14 + s * 11, 13)]), 'gray')
        fill(a, a.poly([(14 + s * 5.8, 7), (14 + s * 9.6, 4.6), (14 + s * 9.8, 11)]), R['pink'][1])
    f = fill(a, a.ell(14, 15.4, 11, 9.8, power=2.3), 'gray', ball=(11, 11, 13, 13), line=R['gray'][3])
    lines(a, [[(14, 5), (14, 9.4)], [(10.4, 5.6), (10.8, 9)], [(17.6, 5.6), (17.2, 9)], [(2.6, 15), (6, 15.6)], [(25.4, 15), (22, 15.6)], [(3, 19), (6.4, 18.6)], [(25, 19), (21.6, 18.6)]], R['gray'][3], 0.6, f)
    fill(a, a.ell(14, 20, 5.4, 3.8), 'white', ball=(12, 18, 7, 5))
    a.stamp(['kk.....kk', 'kw.....kw', 'gk.....gk', 'kk.....kk'], 9, 12, {'k': INK, 'w': '#FFFFFF', 'g': '#4BA346'})
    a.stamp(['ppp', '.p.'], 13, 17, {'p': '#EE5F93'})
    a.stamp(['k..k..k', '.kk.kk.'], 11, 20, {'k': '#667088'})


@task('🐾')
def _(a):
    for cx, cy, k in ((9.4, 18.4, 1), (19.4, 8.8, 0.92)):
        for dx, dy in ((-5, -2.6), (-1.9, -5.4), (1.9, -5.4), (5, -2.6)):
            fill(a, a.ell(cx + dx * k, cy + dy * k, 1.7 * k, 2.2 * k), 'orange')
        fill(a, a.blob([(cx, cy - 1.8 * k), (cx + 3 * k, cy + 1 * k), (cx + 3.8 * k, cy + 4 * k), (cx + 1.4 * k, cy + 5 * k), (cx - 1.4 * k, cy + 5 * k), (cx - 3.8 * k, cy + 4 * k), (cx - 3 * k, cy + 1 * k)], 6), 'orange')


# ---------------------------------------------------------------- school and play
@task('📚')
def _(a):
    for x0, x1, y, ramp in ((2, 23.6, 19.4, 'blue'), (4.4, 26, 12.6, 'gold'), (3, 22.6, 5.8, 'red')):
        fill(a, rect(a, x0, y, x1, y + 6.6, 0.8), ramp, line=INK, ball=(x0 + 6, y + 1, 16, 7))
        fill(a, rect(a, x0 + 5.6, y + 1.6, x1 + 0.4, y + 5), 'white', line=R[ramp][3], ball=(12, y, 16, 6))
        lines(a, [[(x0 + 7, y + 3.4), (x1, y + 3.4)]], R['gray'][1], 0.4)
        fill(a, rect(a, x0 + 1.8, y + 0.6, x0 + 3.2, y + 6), R[ramp][0])


@task('📖')
def _(a):
    fill(a, rect(a, 1.4, 6.4, 26.6, 24, 1), 'red')
    for s in (-1, 1):
        p = fill(a, a.poly([(14, 7), (14 + s * 4, 4.4), (14 + s * 10.8, 4.8), (14 + s * 10.8, 21.4), (14 + s * 4, 21), (14, 23)]), 'white', line=R['red'][3], ball=(14 + s * 5 - 3, 8, 11, 17))
        lines(a, [[(14 + s * 3.4, y), (14 + s * 8.6, y)] for y in (9, 12, 15, 18)], R['gray'][2], 0.45, p)
    lines(a, [[(14, 7), (14, 23)]], R['gray'][3], 0.5)
    fill(a, a.poly([(18.6, 3.6), (22, 3.6), (22, 12), (20.3, 10.4), (18.6, 12)]), 'blue', line=R['gray'][3])


@task('🎒')
def _(a):
    fill(a, a.limb([(10.4, 5), (11, 2.4), (17, 2.4), (17.6, 5)], 1), 'red')
    for x in (4.2, 23.8):
        fill(a, rect(a, x - 2, 15, x + 2, 24, 1.4), 'orange')
    fill(a, a.blob([(5.4, 12), (6.6, 6.4), (10.4, 3.8), (17.6, 3.8), (21.4, 6.4), (22.6, 12), (22.6, 24), (21, 26), (7, 26), (5.4, 24)], 5), 'red', line=INK, ball=(11, 11, 12, 17))
    fill(a, rect(a, 7.6, 15.6, 20.4, 24.4, 1.4), 'red', line=R['red'][3], ball=(11, 16, 10, 9))
    lines(a, [[(9, 18.4), (19, 18.4)]], R['gold'][1])
    fill(a, a.limb([(16, 18.6), (16, 20.6)], 0.8), 'gold')
    for x in (10, 18):
        fill(a, a.limb([(x, 7), (x, 12.6)], 0.9), 'gold', line=R['red'][3])
    lines(a, [[(7, 12), (21, 12)]], R['red'][3])
    fill(a, heart_shape(a, 14, 9.4, 0.42), 'white')


@task('✏')
def _(a):
    fill(a, a.poly([(4.6, 17), (18.4, 3.2), (24.8, 9.6), (11, 23.4)]), 'gold', ball=(12, 10, 13, 13))
    lines(a, [[(7, 19.2), (20.6, 5.6)], [(9, 21.4), (22.8, 7.6)]], R['gold'][3])
    fill(a, a.poly([(17, 4.6), (19, 2.6), (25.4, 9), (23.4, 11)]), 'gray', line=R['gold'][3])
    fill(a, a.poly([(19, 2.6), (21.4, 1.4), (26.6, 6.6), (25.4, 9)]), 'pink', line=R['gray'][3])
    fill(a, a.poly([(4.6, 17), (11, 23.4), (1.8, 26.2)]), 'cream', line=R['gold'][3])
    fill(a, a.poly([(2.8, 22.8), (5.2, 25.2), (1.4, 26.6)]), INK)


@task('🎨')
def _(a):
    fill(a, a.blob([(12, 4), (21, 5), (26, 11), (24.6, 17), (19, 17), (17, 20), (18.6, 24), (13, 26), (5, 23), (1.8, 16), (4, 8)], 8) - a.ell(8.4, 20, 1.8), ['#F3CD9C', '#DDA96E', '#BC8248', '#8A5730'], ball=(10, 11, 16, 16))
    for x, y, c in ((7, 13.6, 'red'), (10.6, 8.8, 'gold'), (16, 8, 'green'), (21, 11, 'blue'), (13, 20.6, 'purple')):
        fill(a, a.ell(x, y, 2.2, 1.9), c)
    fill(a, a.limb([(26, 2.6), (15.6, 15.4)], 0.9), 'brown', line=INK)
    fill(a, a.blob([(16.6, 13), (17.6, 14), (14.6, 18), (12.6, 18.4), (13.6, 16)], 4), 'pink', line=INK)


@task('🎹')
def _(a):
    fill(a, rect(a, 1.6, 5, 26.4, 24, 1.4), 'dark')
    for i in range(5):
        fill(a, rect(a, 3.4 + i * 4.3, 9.4, 7.3 + i * 4.3, 22.4), 'white', ball=(5 + i * 4.3, 12, 4, 13))
    for i in (0, 1, 3):
        fill(a, rect(a, 6 + i * 4.3, 9, 8.8 + i * 4.3, 16.8), 'dark', line=INK)
    for x, c in ((4, 'red'), (7, 'gold'), (10, 'green')):
        a.stamp(['cc'], x, 7, {'c': R[c][1]})
    lines(a, [[(16, 7.4), (24, 7.4)]], R['dark'][0])


@task('🧩')
def _(a):
    s = rect(a, 2.6, 8.4, 21, 26.2, 0.8) | a.ell(11.8, 6, 3.7) | rect(a, 10, 6, 13.6, 10) | a.ell(23.4, 17.4, 3.4) | rect(a, 19, 15.6, 23, 19.2)
    s = s - a.ell(5.2, 17.4, 3) - rect(a, 1, 15.8, 4, 19) - a.ell(11.8, 23.8, 3) - rect(a, 10.2, 24, 13.4, 28)
    fill(a, s, 'purple', ball=(9, 12, 16, 18))
    shine(a, 5, 11, ('www', 'w..'))
    shine(a, 10, 5, ('ww',))


@task('⚽')
def _(a):
    b = fill(a, a.ell(14, 14, 11.6), 'white', ball=(11, 10, 14, 15))
    pent = lambda x, y, r, t: a.poly([(x + math.cos(math.radians(t + i * 72)) * r, y + math.sin(math.radians(t + i * 72)) * r) for i in range(5)])
    for i in range(5):
        t = math.radians(-90 + i * 72)
        lines(a, [[(14 + math.cos(t) * 3, 14 + math.sin(t) * 3), (14 + math.cos(t) * 9, 14 + math.sin(t) * 9)]], INK, 0.5, b)
        fill(a, pent(14 + math.cos(t) * 11, 14 + math.sin(t) * 11, 4.2, 90 + i * 72), 'dark', inside=b)
    fill(a, pent(14, 14, 4.2, -90), 'dark')


@task('🚲', False)
def _(a):
    for x in (6.6, 21.4):
        fill(a, a.ell(x, 18.6, 6.2), INK)
        w = fill(a, a.ell(x, 18.6, 4.5), '#E9EDF5')
        lines(a, [[(x - 4, 18.6), (x + 4, 18.6)], [(x, 14), (x, 23)]], R['gray'][2], 0.5, w)
    frame = [[(6.6, 18.6), (10.4, 10)], [(10.4, 10), (18.8, 9.6)], [(18.8, 9.6), (13.6, 18.6)], [(13.6, 18.6), (6.6, 18.6)], [(13.6, 18.6), (9.6, 7.4)], [(21.4, 18.6), (18, 5.6)]]
    lines(a, frame, R['red'][3], 1.35)
    lines(a, [[(x, y - 0.5) for x, y in p] for p in frame], R['red'][1], 0.85)
    fill(a, a.limb([(6.6, 6.6), (12.4, 6.6)], 1.5), INK)
    lines(a, [[(7, 6), (11.6, 6)]], R['brown'][1], 0.6)
    fill(a, a.limb([(17, 4.8), (21.4, 3.8), (23.4, 6)], 1.2), INK)
    lines(a, [[(17.4, 4.4), (21, 3.6)]], R['gray'][1], 0.5)
    fill(a, a.ell(13.6, 18.6, 2.2), INK)
    fill(a, a.ell(13.6, 18.6, 1.2), R['gold'][1])


@task('📅')
def _(a):
    fill(a, rect(a, 4.6, 6.6, 25.4, 26, 1.4), R['gray'][2])
    p = fill(a, a.poly([(3, 4.4), (24, 4.4), (24, 19.6), (18.8, 24.8), (3, 24.8)]), 'white', line=R['gray'][3], ball=(10, 12, 17, 18))
    fill(a, rect(a, 3, 4.4, 24, 10, 1), 'red', line=R['red'][3], ball=(9, 5, 17, 7))
    fill(a, a.poly([(18.8, 24.8), (18.8, 19.6), (24, 19.6)]), 'gray', line=R['gray'][3])
    for x in (8, 19):
        fill(a, a.limb([(x, 2.6), (x, 6.4)], 1.3), 'gray', line=INK)
    a.stamp(['ddddddd', 'ddddddd', '.....dd', '....ddd', '....dd.', '...ddd.', '...dd..', '..ddd..', '..dd...'], 9, 13, {'d': INK})


# ---------------------------------------------------------------- food
@task('🥛')
def _(a):
    g = fill(a, a.poly([(6.4, 2.6), (21.6, 2.6), (19.6, 26), (8.4, 26)]), ['#FFFFFF', '#E4F6FF', '#C6E6F7', '#94C3DF'], ball=(10, 8, 12, 19))
    fill(a, a.poly([(6.8, 8), (21.2, 8), (19.4, 25), (8.6, 25)]), 'white', inside=g, ball=(11, 13, 9, 15))
    fill(a, a.ell(14, 8.4, 7, 1.7), '#FFFFFF', inside=g)
    lines(a, [[(9.6, 11), (10.4, 21)]], '#FFFFFF', 0.7, g)
    lines(a, [[(8.6, 9.8), (14, 10.8), (19.4, 9.8)]], R['white'][3], 0.45, g)


@task('🧃')
def _(a):
    fill(a, a.limb([(16, 8), (18, 2.6), (22, 2.2)], 0.9), 'red')
    fill(a, a.poly([(6, 8), (9, 5.4), (22, 5.4), (22, 23.4), (19, 26), (6, 26)]), 'orange')
    fill(a, rect(a, 6, 8, 18.8, 26), 'orange', line=R['orange'][3], ball=(10, 12, 11, 15))
    fill(a, rect(a, 6, 8, 18.8, 11), 'white')
    fill(a, a.ell(12.4, 18.2, 4.4), 'gold', line=R['orange'][3])
    fill(a, a.blob([(12.4, 14), (14, 11.6), (17, 11.8), (15.4, 14)], 5), 'green')


@task('🥪')
def _(a):
    fill(a, a.poly([(1.6, 14.4), (21.4, 5), (26.4, 9), (26.4, 20), (3, 23)]), 'straw')
    fill(a, a.poly([(1.6, 14.4), (21.4, 5), (26.4, 9), (5, 16.4)]), 'cream', line=R['straw'][3], ball=(14, 8, 14, 8))
    fill(a, a.poly([(3, 19.4), (26.4, 14), (26.4, 20), (3.4, 23.6)]), 'cream', line=R['straw'][3])
    fill(a, a.blob([(2.4, 18.4), (7, 16.6), (12, 16.4), (17, 14), (22, 13.6), (26.8, 11.6), (26.6, 14.4), (21, 16.4), (16, 17), (10, 19.6), (5, 20)], 5), 'green', line=R['green'][3])
    fill(a, a.poly([(3, 16.4), (26.4, 9.8), (26.4, 12), (3, 18.4)]), 'gold')
    fill(a, a.poly([(3, 15), (26.4, 8.4), (26.4, 10.4), (3, 17)]), 'red')


@task('🥗')
def _(a):
    for x, y, r in ((7, 11, 4.4), (12.4, 7.6, 4.8), (19, 8.4, 4.6), (22.4, 12, 3.6)):
        fill(a, a.ell(x, y, r, r * 0.92), 'green', line=R['green'][3])
    for x, y in ((9.4, 11), (18, 12)):
        fill(a, a.ell(x, y, 2.9), 'red', line=R['red'][3])
        shine(a, int(x) - 2, int(y) - 2)
    fill(a, a.blob([(12.4, 13.6), (13.6, 8.6), (16, 10), (15.4, 14)], 5), 'orange', line=R['orange'][3])
    fill(a, a.blob([(2.4, 14), (25.6, 14), (24, 20.4), (19, 25), (9, 25), (4, 20.4)], 5), 'blue', line=INK, ball=(10, 15, 15, 12))
    fill(a, rect(a, 1.6, 13, 26.4, 15.8, 1), 'white', line=R['blue'][3])


@task('🍎')
def _(a):
    fill(a, a.blob([(14, 8.4), (19, 6.4), (24.6, 9.6), (25, 16), (21, 23.6), (17, 26), (14, 24.8), (11, 26), (7, 23.6), (3, 16), (3.4, 9.6), (9, 6.4)], 6), 'red', ball=(10.4, 13, 14, 14))
    fill(a, a.limb([(14, 9), (13.4, 5), (15, 2.4)], 0.9), 'brown')
    fill(a, a.blob([(15, 6.4), (17.6, 2.4), (23, 2), (21.4, 6), (18, 7.4)], 6), 'green')
    a.stamp(['.ww', 'ww.', 'w..'], 7, 11, {'w': '#FFFFFF'})


@task('🥕')
def _(a):
    for pts in ([(19, 9), (17, 5), (18.6, 1.6)], [(19.6, 8.6), (23, 5.4), (25.8, 3)], [(20, 9.6), (24, 10), (26.4, 8.6)]):
        fill(a, a.limb(pts, 1.6, 1.1), 'green', line=R['green'][3])
    c = fill(a, a.blob([(15.6, 6.8), (19.4, 7), (21.8, 10), (21, 13), (13, 21), (4.6, 26), (2, 25.6), (2.6, 22.6), (8.6, 13)], 6), 'orange', line=R['green'][3], ball=(12, 12, 13, 13))
    lines(a, [[(13, 9), (16, 11.6)], [(9.6, 13.6), (12.4, 16.4)], [(17.6, 15.4), (15.6, 13.6)], [(6.6, 18.6), (8.6, 20.6)]], R['orange'][3], 0.45, c)


@task('🍳')
def _(a):
    fill(a, a.limb([(18.6, 18.6), (25.6, 25.6)], 1.8), 'brown')
    fill(a, a.ell(11.8, 11.8, 10.4), 'dark', ball=(9, 8, 14, 14))
    fill(a, a.ell(11.8, 11.8, 8.2), R['dark'][3])
    fill(a, a.blob([(6, 9), (10, 5.4), (15, 6), (18.4, 10), (17.4, 15), (13, 17.8), (8.4, 17), (7.4, 13.4)], 6), 'white', ball=(10, 9, 9, 9))
    fill(a, a.ell(12.4, 11.8, 3.3), 'gold', ball=(11.6, 11, 4, 4), line=R['white'][3])
    shine(a, 11, 10)
