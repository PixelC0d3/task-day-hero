"""What the kids put in the homes of the pets (RF-CAS-02) and the plants and animals of the habitats, registered in tools/art.py."""
from art import INK, R, fill, heart_shape, rect, star_shape
from props import BROWN, GREEN, PAW, prop

R.update({'cactus': ['#C6E58A', '#86BF5A', '#5A9A48', '#3A6E3E'], 'dry': ['#F2D9A0', '#D9B26A', '#B58645', '#83592F'], 'water': ['#EAFBFF', '#A9E4F5', '#62BEE2', '#3A8FBF'], 'clay': ['#F2B083', '#D98A5C', '#B5653F', '#83452E']})


# ================================================================ on the floor
@prop('pet_bowl', 24, 14)
def _(a):
    fill(a, a.ell(12, 4.8, 8.6, 3.8), ['#D9A066', '#B97C4C', '#96603A', '#6B4228'])
    for x, y in ((7, 4), (10.6, 2), (14, 1.8), (17, 4), (12.4, 4.4)):
        fill(a, a.ell(x, y, 1.6, 1.4), ['#EDBE84', '#D09A5C', '#B07A42', '#80532C'], line='#6B4228')
    b = fill(a, a.blob([(1.4, 5.6), (22.6, 5.6), (22, 9), (20, 13.4), (4, 13.4), (2, 9)], 5), 'red', line=R['red'][3], ball=(9, 6, 14, 9))
    a.stamp(['ww..ww', '.wwww.', 'ww..ww'], 10, 9, {'w': '#FFFFFF'}, b)


@prop('play_ball', 16, 16)
def _(a):
    b = fill(a, a.ell(8, 8, 7.4), 'pale', ball=(6, 5, 10, 10))
    fill(a, a.blob([(8, 0.6), (13.4, 2), (15.6, 8), (9.4, 8.4)], 8), 'red', inside=b, ball=(6, 5, 10, 10))
    fill(a, a.blob([(0.6, 6), (6.6, 6), (8, 8.6), (5, 15), (0.6, 11)], 8), 'blue', inside=b, ball=(6, 5, 10, 10))
    fill(a, a.blob([(9, 9.6), (15.4, 10), (12.6, 15), (7.6, 15.4)], 8), 'gold', inside=b, ball=(6, 5, 10, 10))


@prop('pet_bed', 48, 22)
def _(a):
    fill(a, a.blob([(2, 12), (6, 4), (24, 1.4), (42, 4), (46, 12), (43, 18), (24, 20.4), (5, 18)]), 'teal', ball=(17, 5, 28, 16))
    fill(a, a.ell(24, 10.4, 16.4, 5), 'cream', line=R['teal'][3], ball=(19, 9, 20, 7))
    f = fill(a, a.blob([(1.4, 11), (10, 14.4), (24, 15.6), (38, 14.4), (46.6, 11), (46, 18), (40, 21), (24, 21.6), (8, 21), (2, 18)]), 'teal', line=R['teal'][3], ball=(17, 13, 28, 10))
    a.stamp(PAW, 21, 16, {'w': R['teal'][0]}, f)


@prop('scratcher', 30, 46)
def _(a):
    fill(a, a.blob([(1, 41), (15, 38.6), (29, 41), (29, 44), (15, 45.6), (1, 44)]), 'purple', ball=(11, 40, 18, 5))
    post = fill(a, rect(a, 11, 14, 19, 42), 'straw', line=R['straw'][3], ball=(13, 26, 6, 26))
    for y in range(17, 41, 3):
        fill(a, a.limb([(10, y + 1), (20, y - .6)], 0.45), R['straw'][3], inside=post)
    fill(a, a.limb([(24, 12), (24.4, 20)], 0.45), '#8A6A7A')
    fill(a, a.ell(24.4, 22.4, 2.6), 'pink')
    fill(a, a.blob([(2, 9), (4, 4), (15, 2), (26, 4), (28, 9), (26, 13), (15, 14.6), (4, 13)]), 'purple', line=R['purple'][3], ball=(11, 5, 17, 9))
    fill(a, a.ell(15, 7.4, 9, 2.8), 'cream', line=R['purple'][3])


@prop('guitar', 22, 46)
def _(a):
    fill(a, a.limb([(14.6, 4), (10.6, 28)], 1.7), 'brown', line=BROWN)
    fill(a, a.poly([(12.4, 6), (13.4, 0.6), (18, 1.4), (17, 7)]), 'wood')
    b = fill(a, a.blob([(9, 20), (15.6, 21), (16.4, 27), (18.6, 34), (16, 42.6), (8, 45), (1.4, 41), (1.4, 33), (5, 27), (5, 22)], 8), 'orange', ball=(6, 29, 12, 16))
    fill(a, a.ell(9.8, 30.6, 3.2), '#5A2F20', inside=b)
    fill(a, rect(a, 5, 38, 13, 40), 'wood', line=BROWN, inside=b)
    for x in (-1, 0.6):
        fill(a, a.limb([(14.6 + x, 6), (9 + x, 38)], 0.28), '#FFF3D0')


@prop('hammock', 72, 40)
def _(a):
    for x, s in ((5, 1), (67, -1)):
        fill(a, a.limb([(x, 39), (x + s * 2, 3)], 1.8), 'wood', line=BROWN)
        fill(a, a.limb([(x - s * 3, 39), (x + s * 8, 39)], 1.1), 'wood', line=BROWN)
    for x, s in ((7, 1), (65, -1)):
        for dy in (0, 3, 6):
            fill(a, a.limb([(x, 8), (x + s * 9, 12 + dy)], 0.4), '#8A6A5A')
    back = fill(a, a.blob([(14, 12), (24, 20), (36, 22.4), (48, 20), (58, 12), (56, 20), (36, 27), (16, 20)], 8), 'cream', line=R['cream'][3])
    cloth = fill(a, a.blob([(14, 13), (22, 22), (36, 25), (50, 22), (58, 13), (57, 22), (49, 31), (36, 34), (23, 31), (15, 22)], 8), 'red', line=R['red'][3], ball=(30, 20, 30, 18))
    for x, c in ((21, 'gold'), (29, 'teal'), (37, 'gold'), (45, 'teal'), (52, 'gold')):
        fill(a, a.limb([(x, 10), (x + (36 - x) * .1, 36)], 1.2), R[c][1], inside=cloth)
    for x in range(20, 54, 4):
        y = 31.6 - abs(36 - x) * .18 + (2 if 26 < x < 46 else 0)
        fill(a, a.limb([(x, y), (x, y + 3)], 0.4), '#FFF3D0')


@prop('fish_tank', 38, 38)
def _(a):
    for x in (5, 31):
        fill(a, rect(a, x, 30, x + 3, 37.4), 'wood')
    fill(a, rect(a, 2, 27, 36, 31), 'wood', ball=(13, 27, 26, 4))
    w = fill(a, rect(a, 3, 5, 35, 27), 'water', line='#4A7A96', ball=(13, 8, 26, 26), levels=(.97, .8, .2))
    fill(a, rect(a, 3, 5, 35, 8), '#D8F6FF', inside=w)
    fill(a, a.blob([(3, 27), (3, 24), (12, 22.4), (24, 24), (35, 22), (35, 27)]), 'sand', inside=w)
    for x, y in ((8, 14), (11, 17)):
        fill(a, a.limb([(x, 25), (x + 1.6, 20), (x, y)], 1), 'green', inside=w)
    for x, y, c, s in ((22, 13, 'orange', 1), (27, 19, 'pink', -1)):
        fill(a, a.poly([(x - s * 3, y), (x - s * 6.6, y - 3), (x - s * 6.6, y + 3)]), c, inside=w)
        fill(a, a.ell(x, y, 4, 2.8), c, line=R[c][3], inside=w)
        a.dot(*[round(v) for v in a.T(x + s * 1.6 - .5, y - 1)], INK)
    for x, y in ((16, 10), (17.6, 14), (31, 12)):
        fill(a, a.ell(x, y, 1), '#FFFFFF', inside=w)
    fill(a, rect(a, 1.6, 2, 36.4, 6), 'dark', ball=(13, 2, 26, 4))


@prop('sofa', 60, 34)
def _(a):
    for x in (7, 50):
        fill(a, rect(a, x, 29, x + 4, 33.4), 'wood')
    fill(a, a.blob([(7, 22), (6, 8), (12, 2), (30, 1), (48, 2), (54, 8), (53, 22)], 6), 'teal', ball=(24, 6, 32, 20))
    fill(a, a.limb([(30, 3), (30, 18)], 0.5), R['teal'][3])
    fill(a, a.blob([(9, 17), (30, 16), (51, 17), (51, 26), (9, 26)], 6), 'teal', line=R['teal'][3], ball=(24, 15, 28, 11))
    fill(a, rect(a, 8, 24, 52, 30.4), 'teal', line=R['teal'][3], ball=(24, 22, 34, 9))
    for x0, x1 in ((1, 11), (49, 59)):
        fill(a, a.blob([(x0, 30.4), (x0, 16), (x0 + 5, 12.4), (x1, 16), (x1, 30.4)], 6), 'teal', line=R['teal'][3], ball=(x0 + 4, 17, 7, 13))
    p = fill(a, a.blob([(14, 18), (15, 9), (24, 8), (25.6, 17), (20, 19.4)], 6), 'gold', line=R['gold'][3])
    fill(a, heart_shape(a, 20, 13.8, .5), 'red', inside=p)


@prop('mini_pool', 64, 24)
def _(a):
    fill(a, a.ell(32, 9, 31, 8.4), 'blue', ball=(24, 6, 36, 11))
    w = fill(a, a.ell(32, 9.4, 26, 5.8), 'water', line=R['blue'][3], ball=(24, 6, 32, 9))
    for x, y in ((18, 8), (40, 7), (30, 11.6), (46, 10.6)):
        fill(a, a.limb([(x, y), (x + 5, y)], 0.45), '#FFFFFF', inside=w)
    f = fill(a, a.blob([(1, 9), (12, 15), (32, 17.4), (52, 15), (63, 9), (62, 16), (54, 21), (32, 23.6), (10, 21), (2, 16)]), 'blue', line=R['blue'][3], ball=(24, 14, 38, 12))
    for i, x in enumerate((7, 18, 30, 42, 54)):
        fill(a, star_shape(a, x, 17.4 + (2.4 if 1 <= i <= 3 else 0), 2.6), R['gold'][1], inside=f)
    # the rubber duck
    fill(a, a.blob([(24, 8), (30, 5), (36, 6), (38, 3.6), (38.6, 8), (34, 11), (27, 11)]), 'gold', line=R['gold'][3])
    fill(a, a.ell(27, 4, 3.6), 'gold', line=R['gold'][3])
    fill(a, a.poly([(24.4, 3.6), (20.6, 5), (24.4, 6)]), 'orange', line=R['orange'][3])
    a.dot(*[round(v) for v in a.T(25.6, 3)], INK)


@prop('treasure', 36, 32)
def _(a):
    fill(a, a.blob([(3, 14), (4, 4), (18, 1), (32, 4), (33, 14)], 6), 'brown', ball=(13, 5, 21, 12))
    fill(a, a.blob([(6, 14), (7, 6), (18, 4), (29, 6), (30, 14)], 6), '#4A2C2A', line=BROWN)
    heap = fill(a, a.blob([(4, 17), (8, 11.6), (14, 9), (20, 8), (27, 10.6), (32, 17)]), 'gold', line=R['gold'][3], ball=(14, 9, 18, 10))
    for x, y in ((10, 13), (16, 11.4), (22, 11), (27, 14), (19, 14.6)):
        fill(a, a.ell(x, y, 2, 1.5), 'gold', line=R['gold'][3], inside=heap)
    fill(a, a.poly([(12, 9.6), (15, 7), (18, 9.6), (15, 13)]), 'pink', line=R['pink'][3])
    fill(a, a.poly([(22.4, 8.6), (25, 6), (27.6, 8.6), (25, 11.6)]), 'teal', line=R['teal'][3])
    fill(a, rect(a, 2, 16, 34, 31.4), 'brown', line=BROWN, ball=(13, 18, 24, 15))
    for x in (6, 27):
        fill(a, rect(a, x, 16, x + 3, 31.4), 'gold', line=R['gold'][3])
    fill(a, rect(a, 2, 16, 34, 18.4), 'gold', line=R['gold'][3], ball=(13, 16, 24, 3))
    fill(a, rect(a, 15, 18, 21, 24, 1), 'gold', line=BROWN)
    fill(a, rect(a, 17.4, 20, 18.6, 22.4), INK)


@prop('fountain', 48, 50, '#5B5570')
def _(a):
    for s in (-1, 1):  # the water comes down on both sides
        fill(a, a.limb([(24, 4), (24 + s * 6, 5), (24 + s * 9, 12)], 1.3), 'water', line='#62BEE2')
        fill(a, a.limb([(24 + s * 10, 20), (24 + s * 14, 24), (24 + s * 15, 35)], 1.4), 'water', line='#62BEE2')
    fill(a, a.limb([(24, 8), (24, 40)], 2.8), 'stone', ball=(22, 24, 5, 24))
    fill(a, a.ell(24, 14.6, 8.4, 2.8), 'stone', line=R['stone'][3])
    fill(a, a.ell(24, 13.6, 6.6, 1.6), '#A9E4F5')
    fill(a, a.ell(24, 5, 2.4, 2.8), 'water')
    fill(a, a.ell(24, 22, 13.4, 3.6), 'stone', line=R['stone'][3], ball=(19, 20, 16, 5))
    fill(a, a.ell(24, 20.8, 11, 2.2), '#A9E4F5')
    fill(a, a.ell(24, 38, 23, 5), 'stone', ball=(18, 36, 26, 7))
    w = fill(a, a.ell(24, 37.6, 19.6, 3.4), 'water', line=R['stone'][3])
    for x in (12, 22, 32):
        fill(a, a.limb([(x, 38), (x + 4, 38)], 0.4), '#FFFFFF', inside=w)
    f = fill(a, a.blob([(1, 38), (10, 42), (24, 43.4), (38, 42), (47, 38), (46, 45), (38, 48.4), (24, 49.6), (10, 48.4), (2, 45)]), 'stone', line=R['stone'][3], ball=(18, 41, 28, 9))
    for x in (9, 17, 24, 31, 39):
        fill(a, a.limb([(x, 41), (x, 50)], 0.4), R['stone'][3], inside=f)


@prop('gold_statue', 30, 50, '#7A4B1E')
def _(a):
    fill(a, rect(a, 3, 40, 27, 49.4), 'stone', line='#5B5570', ball=(11, 41, 18, 9))
    fill(a, rect(a, 6, 35, 24, 41), 'stone', line='#5B5570', ball=(12, 35, 13, 6))
    a.stamp(PAW, 11, 42, {'w': '#FFFFFF'})
    # a puppy sitting, looking up
    fill(a, a.limb([(23, 33), (28, 29), (26.4, 23)], 1.6), 'gold', line=R['gold'][3])
    fill(a, a.blob([(9, 34.6), (9.4, 24), (13, 18), (19, 19), (24, 27), (24.4, 34.6)]), 'gold', ball=(13, 24, 11, 14))
    fill(a, a.limb([(11, 24), (10.4, 34)], 2), 'gold', line=R['gold'][3])
    fill(a, a.blob([(3, 12), (6, 5), (13, 2.4), (20, 5), (21.6, 12), (18, 19), (9, 19.4)]), 'gold', line=R['gold'][3], ball=(10, 8, 11, 11))
    fill(a, a.blob([(17, 4), (22, 4), (24.4, 11), (21, 16), (18.6, 11)]), 'gold', line=R['gold'][3])
    fill(a, a.ell(5.6, 13.6, 3.6, 3), 'gold', line=R['gold'][3])
    fill(a, a.ell(3.4, 12.2, 1.6, 1.3), '#7A4B1E')
    a.stamp(['kk', 'kk'], 11, 10, {'k': '#7A4B1E'})


# ================================================================ hanging in the air
@prop('balloons', 32, 46)
def _(a):
    for x, y in ((8, 20), (17, 14), (25, 22)):
        fill(a, a.limb([(x, y), ((x + 16) / 2, 32), (16, 45)], 0.35), '#8A6A7A')
    for x, y, c in ((8, 11, 'red'), (25, 13, 'blue'), (16.6, 8, 'gold')):
        fill(a, a.poly([(x - 1.6, y + 10.6), (x + 1.6, y + 10.6), (x, y + 7)]), c)
        fill(a, a.blob([(x - 6.4, y), (x - 4.4, y - 6), (x, y - 7.6), (x + 4.4, y - 6), (x + 6.4, y), (x + 3.4, y + 6), (x, y + 8.4), (x - 3.4, y + 6)]), c, line=R[c][3], ball=(x - 1.6, y - 2, 8, 9))
        a.stamp(['w.', 'ww'], *[round(v) for v in a.T(x - 3.6, y - 5)], {'w': '#FFFFFF'})


@prop('kite', 26, 42)
def _(a):
    k = fill(a, a.poly([(15, 0.6), (25.4, 11), (11, 26), (2, 9)]), 'red', ball=(11, 8, 16, 17))
    fill(a, a.poly([(15, 0.6), (25.4, 11), (13.4, 10)]), 'gold', inside=k)
    fill(a, a.poly([(13.4, 10), (11, 26), (2, 9)]), 'blue', inside=k)
    fill(a, a.limb([(15, 1), (11, 25)], 0.4) | a.limb([(2.4, 9), (25, 11)], 0.4), '#FFF3D0', inside=k)
    fill(a, a.limb([(11, 26), (7, 31), (11, 36), (7, 41)], 0.4), '#8A6A7A')
    for x, y, c in ((8, 30.4, 'gold'), (10, 35, 'pink'), (8, 39.6, 'teal')):
        fill(a, a.poly([(x, y), (x - 3, y - 2), (x - 3, y + 2)]) | a.poly([(x, y), (x + 3, y - 2), (x + 3, y + 2)]), c)


@prop('light_string', 72, 18, None)
def _(a):
    fill(a, a.limb([(0, 1), (18, 6), (36, 8), (54, 6), (72, 1)], 0.6), '#5E4A5E')
    for x, y, c in ((6, 3, 'gold'), (16, 5.8, 'pink'), (26, 7.4, 'teal'), (36, 8, 'gold'), (46, 7.4, 'orange'), (56, 5.8, 'blue'), (66, 3, 'gold')):
        fill(a, a.ell(x, y + 5.6, 4, 4.4), R[c][0])
        fill(a, rect(a, x - 1.4, y, x + 1.4, y + 2.6), '#5E4A5E')
        fill(a, a.blob([(x - 2.4, y + 5), (x, y + 2), (x + 2.4, y + 5), (x, y + 9.4)]), c, line=R[c][2])


@prop('rainbow', 76, 42, None)
def _(a):
    for r, c in ((34, '#F2604F'), (30.4, '#FFA648'), (26.8, '#FFE066'), (23.2, '#7DCB5A'), (19.6, '#6BB9F5'), (16, '#A98CE0')):
        fill(a, a.ell(38, 38, r) & rect(a, 0, 0, 76, 38), c)
    a.px = {q: c for q, c in a.px.items() if (q[0] - 38.5) ** 2 + (q[1] - 38.5) ** 2 > 12.4 ** 2}
    for x in (10, 66):
        fill(a, a.ell(x - 5, 36, 5, 4) | a.ell(x + 1, 33, 6, 5.6) | a.ell(x + 6, 37, 4, 3.4) | rect(a, x - 9, 36, x + 9, 41, 1.6), ['#FFFFFF', '#FFFFFF', '#E6F3FB', '#C9E2F2'], ball=(x - 1, 32, 12, 9), levels=(2, .5, -.1))


# ================================================================ rugs
@prop('paw_rug', 76, 20)
def _(a):
    fill(a, a.ell(38, 10, 37.4, 9.4), 'pink', ball=(28, 8, 48, 14))
    fill(a, a.ell(38, 9.6, 32, 7.4), 'cream', ball=(28, 8, 42, 12))
    fill(a, a.ell(38, 12, 7.4, 3.2), R['pink'][1])
    for x, y in ((27, 9), (33.6, 5.4), (42.4, 5.4), (49, 9)):
        fill(a, a.ell(x, y, 3.4, 1.8), R['pink'][1])


@prop('star_rug', 76, 20)
def _(a):
    fill(a, a.ell(38, 10, 37.4, 9.4), 'gold', ball=(28, 8, 48, 14))
    n = fill(a, a.ell(38, 9.6, 33, 7.6), 'blue', ball=(28, 8, 42, 12))
    a.T = lambda x, y: (x + 1, (y - 10) * .52 + 10.6)
    fill(a, star_shape(a, 38, 9.4, 12), 'gold', inside=n, ball=(34, 6, 16, 9))
    for x, y in ((14, 8), (22, 15), (56, 5), (60, 13)):
        fill(a, star_shape(a, x, y, 3), R['gold'][0], inside=n)


@prop('picnic_rug', 80, 20)
def _(a):
    cloth = fill(a, a.poly([(12, 0.6), (68, 0.6), (79.4, 17), (0.6, 17)]), 'pale', ball=(30, 4, 52, 20))
    for i in range(0, 8, 2):
        x0, x1 = 12 + i * 7, 12 + (i + 1) * 7
        fill(a, a.poly([(x0, 0), (x1, 0), ((x1 - 40) * 1.41 + 40, 18), ((x0 - 40) * 1.41 + 40, 18)]), '#F58A8A', inside=cloth)
    for y0, y1 in ((3.6, 7.2), (11.6, 17)):
        band = (a.poly([(0, y0), (80, y0), (80, y1), (0, y1)])).pixels()
        for q in band & cloth:
            a.px[q] = (214, 59, 63) if a.px[q] == (245, 138, 138) else (245, 138, 138)
    fill(a, a.poly([(0.6, 17), (79.4, 17), (79, 19.4), (1, 19.4)]), 'red', line=R['red'][3])


# ================================================================ the habitats
@prop('reeds', 26, 46, GREEN)
def _(a):
    for p in ([(13, 45), (8, 30), (3, 18)], [(13, 45), (17, 28), (23, 16)], [(12, 45), (11, 26), (13, 10)], [(14, 45), (20, 36), (25, 30)], [(12, 45), (5, 38), (1, 33)]):
        fill(a, a.limb(p, 1.3, .5), 'leaf', line=R['leaf'][3])
    for x, y, h in ((8, 9, 10), (18, 4, 10)):
        fill(a, a.limb([(x, y - 4), (x + (13 - x) * .3, y + 20), (13, 45)], .6), 'leaf', line=R['leaf'][3])
        fill(a, a.limb([(x, y), (x, y + h)], 1.9), 'brown', line=BROWN)


@prop('mandacaru', 36, 62, '#28502F')
def _(a):
    for p in ([(18, 40), (7, 39), (6, 24)], [(18, 34), (29, 33), (30, 16)]):
        c = fill(a, a.limb(p, 3.6), 'cactus', line=R['cactus'][3])
    t = fill(a, a.limb([(18, 61), (18, 7)], 4.8), 'cactus', line=R['cactus'][3], ball=(15, 28, 8, 40))
    for x in (15.6, 20):
        fill(a, a.limb([(x, 6), (x, 60)], .4), R['cactus'][3], inside=t)
    for x, y in ((18, 3), (6, 20.6), (30, 12.4)):
        fill(a, a.ell(x, y, 2.8, 2), 'pink', line=R['pink'][3])
        a.dot(*[round(v) for v in a.T(x - .5, y - 1)], '#FFFFFF')
    for y in range(12, 58, 6):
        a.dot(*[round(v) for v in a.T(17.4, y)], '#F6FBD8')
        a.dot(*[round(v) for v in a.T(22, y + 3)], '#F6FBD8')


@prop('ipe', 62, 68, '#8A5A1E')
def _(a):
    fill(a, a.blob([(27, 67), (29, 50), (24, 38), (36, 38), (33, 50), (37, 67)], 6), 'wood', line=BROWN)
    fill(a, a.limb([(30, 46), (18, 34)], 1.6), 'wood', line=BROWN)
    fill(a, a.limb([(32, 48), (44, 34)], 1.6), 'wood', line=BROWN)
    crown = a.ell(31, 22, 20, 17)
    for x, y, r in ((12, 28, 10), (17, 14, 11), (31, 9, 10), (46, 14, 11), (51, 28, 9), (38, 34, 9), (22, 35, 9)):
        crown = crown | a.ell(x, y, r, r * .85)
    c = fill(a, crown, ['#FFF6A8', '#FFDF52', '#F5BC2E', '#C98A1E'], ball=(24, 16, 32, 26), levels=(.95, .7, .2))
    for x, y in ((14, 24), (28, 14), (44, 22), (24, 30), (38, 30), (50, 28), (20, 12)):
        fill(a, a.limb([(x, y), (x + 3, y + 1.4), (x + 6, y)], 0.5), '#C98A1E', inside=c)
    for x, y in ((10, 20), (33, 6), (48, 12), (32, 24), (18, 32), (43, 33)):
        fill(a, a.ell(x, y, 1.6), '#FFFBD0', inside=c)


@prop('mound', 34, 34, '#6B3524')
def _(a):
    m = fill(a, a.blob([(1, 33.4), (5, 22), (9, 14), (13, 3), (18, 1), (22, 6), (25, 13), (30, 22), (33, 33.4)]), 'clay', ball=(13, 14, 18, 24))
    for x, y in ((13, 12), (20, 18), (10, 24), (23, 27), (16, 30)):
        fill(a, a.ell(x, y, 1.8, 1.3), R['clay'][3], inside=m)


@prop('rock', 38, 20, '#4E475E')
def _(a):
    fill(a, a.blob([(1, 19.4), (3, 10), (11, 3), (20, 5), (24, 12), (24, 19.4)], 5), 'stone', ball=(9, 7, 16, 14))
    fill(a, a.blob([(18, 19.4), (21, 11), (29, 8), (36, 13), (37, 19.4)], 5), 'stone', line=R['stone'][3], ball=(26, 11, 12, 10))
    fill(a, a.ell(8, 18.4, 5, 1.6) | a.ell(30, 18.8, 4, 1.2), 'leaf')


@prop('jabiru', 30, 44)
def _(a):
    """The jabiru (tuiuiu), the big bird of the Pantanal."""
    for p in ([(13, 26), (12.4, 43)], [(17, 26), (18, 42.4)]):
        fill(a, a.limb(p, .7), 'dark')
    fill(a, a.blob([(6, 22), (10, 15), (19, 15), (28, 24), (22, 28.4), (11, 28)]), 'white', ball=(13, 18, 14, 10))
    fill(a, a.limb([(11, 19), (9, 13), (10, 8)], 2.3, 2), 'dark')
    fill(a, a.limb([(10.4, 16), (11, 18.4)], 2.8), 'red', line=R['red'][3])
    fill(a, a.ell(10, 6.4, 3.2), 'dark')
    fill(a, a.poly([(8, 4.6), (8, 8.4), (-0.4, 9.6)]), 'dark')
    a.dot(*[round(v) for v in a.T(9, 5)], '#FFFFFF')
