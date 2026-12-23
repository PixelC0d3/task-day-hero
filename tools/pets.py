#!/usr/bin/env python3
"""The 10 pets, drawn and animated (RF-V1-04). Each pet is a function that builds the animal from shapes for a pose;
POSES has the poses of every state and each pose becomes one frame of the sheet art/pets/<pet>.png.

    python3 tools/pets.py                          every pet, then run tools/sprites.py
    python3 tools/pets.py capi guara               only these
    python3 tools/pets.py --preview out.png capi   enlarged picture of the frames, writes nothing else

To retouch by hand, open the sheet in the Pixel Studio; running this script again draws it anew."""
import json
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor

from PIL import Image

from pixelart import Art, save_indexed, sheet

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art', 'pets')
W, H = 52, 48     # frame, in art pixels (2 art pixels = 1 sprite pixel of the app)
GY = 42           # the ground in the drawing space, 48 x 44; Pet._body adds the margins
INK = '#2E1D29'
ROUND = (-0.36, -0.52, 0.775)  # a light more from the front: the shadow is a crescent that follows the edge

REST = dict(b=0, hx=0, hy=0, hr=0, bx=0, by=0, sx=1.0, sy=1.0, lean=0.0, tail=0.0, ear=0, legs=((0, 0),) * 4,
            eyes='open', mouth='smile', arm=0, wing=0, lie=0, roll=None, fx=0, go=None, leap=0, pool=22.4)

EYES = {  # near eye (5 x 6) and far eye (4 x 6): K dark, W shine, c iris
    'open': (['.KKK.', 'KWWKK', 'KWWKK', 'KKKcK', 'KcccK', '.KKK.'], ['.KK.', 'KWKK', 'KWKK', 'KKcK', 'KccK', '.KK.']),
    'half': (['.....', '.....', 'KKKKK', 'KWWKK', 'KcccK', '.KKK.'], ['....', '....', 'KKKK', 'KWKK', 'KccK', '.KK.']),
    'closed': (['.....', '.....', '.....', 'K...K', '.KKK.', '.....'], ['....', '....', '....', 'K..K', '.KK.', '....']),
    'happy': (['.....', '.....', '.KKK.', 'K...K', 'K...K', '.....'], ['....', '....', '.KK.', 'K..K', 'K..K', '....']),
    'sad': (['KKK..', 'KWWK.', 'KWWKK', 'KKKcK', 'KWccK', '.KKK.'], ['..KK', '.KWK', 'KKWK', 'KKcK', 'KWcK', '.KK.']),
}
CALM = dict(EYES, open=(['.KK.', 'KWWK', 'KWKK', 'KKcK', '.KK.'], ['KK.', 'WKK', 'KKK', 'KcK', '.K.']),
            half=(['....', '....', 'KKKK', 'KWcK', '.KK.'], ['...', '...', 'KKK', 'WcK', '.K.']),
            closed=(['....', '....', 'K..K', '.KK.', '....'], ['...', '...', 'K.K', '.K.', '...']),
            sad=(['KK..', 'KWK.', 'KWKK', 'KccK', '.KK.'], ['.KK', '.WK', 'KKK', 'KcK', '.K.']))
MOUTHS = {  # K line, R tongue
    'smile': ['..K..', 'K.K.K', '.K.K.'], 'open': ['K...K', 'KKKKK', '.KRK.', '.KRK.', '..K..'], 'sad': ['.KKK.', 'K...K'],
    'chew': ['.KKK.'], 'none': ['.....'], 'pant': ['K...K', 'KKKKK', '.RRR.', '.RRR.', '..R..'], 'yawn': ['.KKK.', 'KRRRK', 'KRRRK', '.KKK.'],
}
BLUSH = ['.RRR.', 'RRRRR', '.RRR.']


def around(area):
    return {q for x, y in area for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))} - area


class Pet(Art):
    """A picture with a pose: body space (squash, lean, offset) and head space (offset and turn on top of it)."""

    def __init__(self, pose):
        super().__init__(W, H)
        self.p = dict(REST, **pose)
        self.anchors = {}
        self.low = None
        self.over = set()
        self.on_body()

    def _body(self, x, y):
        p = self.p
        return (26 + p['bx'] + (x - 24) * p['sx'] + p['lean'] * (GY - y), GY + 4 + (y - GY) * p['sy'] + p['by'] * max(0, min(1, (GY - y) / 6)))

    def on_body(self):
        self.T = self._body
        self.heading = False

    def on_head(self, pivot):
        p, (px, py) = self.p, pivot
        c, s = math.cos(math.radians(p['hr'])), math.sin(math.radians(p['hr']))

        def head(x, y):
            dx, dy = x - px, y - py
            bx, by = self._body(px, py)
            return bx + dx * c - dy * s + p['hx'], by + dx * s + dy * c + p['hy']
        self.T = head
        self.heading = True

    def layer(self, shape, ramp, ball=None, **kw):
        """The ball that gives the volume moves with the pose, so the light stays on the head when it goes down."""
        if ball:
            cx, cy, rx, ry = ball
            ball = self.T(cx, cy) + (rx * self.p['sx'], ry * self.p['sy'])
        area = super().layer(shape, ramp, ball, **kw)
        if self.heading:
            self.over |= area
            if kw.get('line'):
                self.over |= {q for q in around(area) if q in self.px}
        return area

    def at(self, x, y):
        x, y = self.T(x, y)
        return round(x), round(y)

    def put(self, rows, cx, cy, pal, only=None):
        """A stamp centered on a point of the current space."""
        x, y = self.T(cx, cy)
        self.stamp(rows, round(x - len(rows[0]) / 2), round(y - len(rows) / 2), pal, only)

    def eyes(self, near, far, iris='#7A5262', kinds=EYES, lid='#24141F'):
        near_art, far_art = kinds[self.p['eyes']]
        pal = {'K': '#24141F', 'W': '#FFFFFF', 'c': iris, 'l': lid}
        self.put(near_art, near[0], near[1], pal)
        if far:
            self.put(far_art, far[0], far[1], pal)

    def mouth(self, x, y, line='#6B4030', tongue='#F07F86'):
        self.put(MOUTHS[self.p['mouth']], x, y + (len(MOUTHS[self.p['mouth']]) - 3) / 2, {'K': line, 'R': tongue})

    def leg(self, i, top, foot, r, ramp, line, sock=None):
        """Leg i of the pose (near front, far front, near back, far back). sock: (height, color) of the foot."""
        if self.p['lie']:
            return set()
        dx, up = self.p['legs'][i]
        x1, y1 = foot[0] + dx, foot[1] - up
        shape = self.limb([top, (x1, y1 - r)], r) | self.ell(x1 - 0.5, y1 - r * 0.8, r * 1.1, r * 0.84)
        area = self.layer(shape, ramp, line=line, levels=(2, 0.75, 0.0))
        if sock:
            h, c = sock
            fy = self._body(x1, y1)[1]
            self.layer({q for q in area if q[1] >= fy - h}, c)
        return area

    def paws(self, near, far, ramp, line):
        """Lying down: only the front paws show, under the chin."""
        if self.p['lie']:
            self.low = (-2, -8)
            self.T = lambda x, y: (x + 2, y + 3)
            for x, y, rx in (far, near):
                self.layer(self.ell(x, y, rx, 2.4), ramp, line=line, levels=(2, 0.6, -0.2))
            self.on_body()

    def done(self, head, neck, back):
        """Outline and the points where accessories go: top of the head, chest and back, in frame pixels."""
        before = set(self.px)
        self.outline(INK)
        self.over |= {q for q in around(self.over) if q in self.px and q not in before}
        bx, by = self._body(*back)
        if self.p['lie']:  # the chin is on the ground: what goes around the neck stays behind the cheek (the state "over")
            neck = (max(x for x, y in self.over if y > GY - 8) + self.low[0], GY + self.low[1]) if self.low else (neck[0], min(neck[1], GY - 8))
        self.anchors = {'head': head, 'neck': neck, 'back': (round(bx), round(by))}
        return self

    def head_only(self):
        a = Art(W, H)
        a.px = {q: self.px[q] for q in self.over if q in self.px}
        a.anchors = self.anchors
        return a


def lying(a, dy=6):
    """Sleeping four-legged pets: the body sits lower."""
    if a.p['lie']:
        a.p['by'] += dy


# ---------------------------------------------------------------- capybara
CAPI_EYES = {  # small and high, under a soft lid that is always a little down (l = lid)
    'open': (['.lll.', 'lKKKl', 'KWKKK', 'KWKcK', '.KKK.'], ['....']), 'half': (['.....', '.lll.', 'lKKKl', 'KWKcK', '.KKK.'], ['....']),
    'closed': (['.....', '.....', '.....', 'K...K', '.KKK.'], ['....']), 'happy': (['.....', '.....', '.KKK.', 'K...K', '.....'], ['....']),
    'sad': (['ll...', 'KKll.', 'KWKKl', 'KWccK', '.KKK.'], ['....']),
}


def capi(pose):
    a = Pet(pose)
    p = a.p
    lying(a, 5)
    fur, far = ['#EDBC82', '#D2955A', '#B27240', '#895336'], ['#A0653A', '#935B37', '#895336', '#74462F']
    line, foot = '#5B3426', '#54362F'
    a.leg(3, (37, 34), (36, GY - 1), 2.8, far, line, (2, foot))
    a.leg(1, (21, 34), (19, GY - 1), 2.7, far, line, (2, foot))
    b = p['b']
    skin = a.layer(a.blob([(14, 30), (17, 20.5 - b), (26, 16.6 - b), (36, 16.8 - b), (43, 20.6), (46, 27), (45.6, 34), (40, 38.8), (26, 39.4), (16, 38.4)]), fur,
                   line=line, ball=(29.5, 27, 17.5, 13.4), light=ROUND, levels=(0.97, 0.74, 0.18))
    a.leg(2, (40, 35), (41, GY), 3.1, fur, line, (2, foot))
    a.leg(0, (23.5, 35), (24, GY), 3.0, fur, line, (2, foot))
    a.paws((21, 40.4, 3.4), (13, 40.4, 3), fur, line)
    a.on_head((24, 26))
    e = p['ear']
    a.layer(a.ell(24, 5.4 - e, 2.5, 2.6, power=2.6), far, line=line)
    skull = a.blob([(2, 13.6), (8, 10.6), (16, 8), (23.6, 6.8), (30, 9), (33.4, 15), (33, 22), (28.4, 27.6), (18, 30), (8, 30.4), (2.6, 28.8), (1.2, 21)])
    head = a.layer(skull, fur, line=line, cast=(1, 2, 0.35), ball=(17.4, 18.4, 17.4, 13), light=ROUND, levels=(0.97, 0.76, 0.2))
    a.layer(a.ell(30.4, 8.2 - e, 2.5, 2.8, 16), fur, line=line)
    a.layer(a.ell(30.2, 8.7 - e, 1.0, 1.2), '#74462F')
    a.layer(a.blob([(0.6, 13.6), (4.6, 11.2), (9.8, 11), (11.4, 13.6), (9.6, 16.8), (4.6, 17.8), (0.6, 17)]), ['#8A5A50', '#6B4038', '#54302D', '#432526'], inside=head, levels=(0.94, 0.8, 0.0))
    a.put(['KK', '.K'], 8, 14.4, {'K': '#2A151A'})
    a.put(['KK', 'K.'], 3.2, 14.8, {'K': '#2A151A'})
    mouth, lip = p['mouth'], '#74432F'
    if mouth in ('open', 'pant', 'yawn'):
        a.layer(a.blob([(3.4, 21.6), (8, 22.4), (13.6, 21.4), (11.4, 26), (7, 27.8), (4, 26)]), '#5A2630', inside=head)
        a.layer(a.ell(7.6, 26, 2.6, 1.5), '#F07F86', inside=head)
    elif mouth != 'none':
        up = {'sad': -1.6, 'chew': 0.2}.get(mouth, 1.4)
        a.layer(a.limb([(4.6, 24 - up * 0.4), (8.4, 24.6 + up * 0.3), (12.6, 24.4 - up)], 0.55), lip, inside=head)
    a.layer(a.limb([(4.8, 18), (4.8, 21.8)], 0.5), lip, inside=head)
    for x, y in ((9.6, 20), (12.6, 19.4), (12, 21.6)):
        a.dot(*a.at(x, y), '#8F5836')
    a.put(BLUSH, 25, 20, {'R': '#E58A72'}, head)
    a.eyes((21, 14), None, '#8A5A3E', CAPI_EYES, '#8F5836')
    return a.done(a.at(22.6, 7.2), a.at(20, 31), (36, 18 - b))


# ---------------------------------------------------------------- caramel mutt
def caramelo(pose):
    a = Pet(pose)
    p = a.p
    lying(a)
    fur, far = ['#FFD892', '#F3B260', '#DD8F40', '#B06834'], ['#C67A38', '#BC7034', '#AE6430', '#96542C']
    cream, white = ['#FFF3D6', '#FCE0B4', '#EFC68C', '#D09A62'], ['#FFFFFF', '#FFF6E2', '#F0DDBE', '#CFAF8A']
    ear, line = ['#E2A05A', '#CC8240', '#B06A34', '#8C4E2C'], '#6B3826'
    b, tw, e = p['b'], p['tail'], p['ear']
    a.layer(a.limb([(39, 27), (44 + tw, 22), (44 + tw * 2.2, 15), (40 + tw * 3, 12.5)], 2.6, 1.9), fur, line=line, levels=(2, 0.6, 0.0))
    a.leg(3, (35, 31), (33.5, GY - 1), 2.4, far, line, (2, '#EBCB9C'))
    a.leg(1, (21, 31), (18.5, GY - 1), 2.4, far, line, (2, '#EBCB9C'))
    skin = a.layer(a.blob([(15, 27), (20, 21 - b), (29, 20.5 - b), (37, 21.5 - b), (42, 26), (42, 33), (37, 37), (27, 37.5), (18, 38), (14.5, 33)]), fur, line=line, ball=(27, 29, 17, 11.5))
    a.layer(a.blob([(11, 27), (20, 26), (23, 31), (21, 37), (17, 40), (11, 38)]), white, inside=skin, ball=(17, 31, 8, 9))
    a.leg(2, (37, 32), (38.5, GY), 2.8, fur, line, (3, '#FFF6E2'))
    a.leg(0, (22, 32), (22.5, GY), 2.8, fur, line, (3, '#FFF6E2'))
    a.paws((20, 40.4, 3.2), (12.5, 40.4, 2.8), white, line)
    a.on_head((20, 26))
    a.layer(a.blob([(8.5, 8), (4.5, 7), (1.6, 10), (1.6, 15.5 + e), (4, 17.5 + e), (7.5, 14)]), ear, line=line)
    skull = a.blob([(6, 12), (11, 6), (19, 4.4), (26, 6.5), (30.5, 13), (30, 21), (25.5, 26.5), (16, 28.5), (8, 27), (4.5, 20)])
    head = a.layer(skull, fur, line=line, cast=(1, 2, 0.35), ball=(17, 17, 14.5, 13))
    a.layer(a.ell(11.6, 22, 7.8, 5.6, power=2.3), cream, inside=head, ball=(11, 22, 9.4, 7.4))
    a.layer(a.blob([(23, 6), (28, 4), (33.6, 6.6), (36, 13 + e), (34.6, 19 + e), (31, 20.5 + e), (28.4, 15), (25.6, 10.5)]), ear, line=line, ball=(29, 11, 7, 11))
    a.layer(a.ell(9.4, 19.2, 3.2, 2.2, power=2.4), ['#7B5A66', '#4A323E', '#35212C', '#241420'], levels=(0.95, 0.86, 0.1))
    a.mouth(10.2, 23.8, '#7A4A34')
    a.put(BLUSH, 24, 20.6, {'R': '#F08F72'}, head)
    a.eyes((20, 14.6), (8.4, 13.4), '#8A5230')
    return a.done(a.at(17.5, 5), a.at(16.5, 29.5), (35, 22 - b))


# ---------------------------------------------------------------- gray tabby kitten
def mingau(pose):
    a = Pet(pose)
    p = a.p
    lying(a)
    fur, far = ['#E9EDF6', '#C3CADA', '#9CA5BC', '#717992'], ['#8E96AE', '#838BA4', '#717992', '#5D647E']
    white, stripe, line = ['#FFFFFF', '#FAFAFF', '#E0E3F0', '#B7BDD2'], '#646C88', '#454B66'
    b, tw, e = p['b'], p['tail'], p['ear']
    tail = a.layer(a.limb([(38, 30), (44, 29), (45.5 - tw * 0.6, 22), (42 + tw * 1.6, 16), (44 + tw * 2.2, 10.5)], 2.3, 1.9), fur, line=line, levels=(2, 0.6, 0.0))
    for q in tail:
        if q[1] < a._body(0, 13)[1] or (q[1] // 2) % 4 == 1 and q[1] < a._body(0, 27)[1]:
            a.px[q] = tuple(int(stripe[i:i + 2], 16) for i in (1, 3, 5))
    a.leg(3, (34.5, 32), (33, GY - 1), 2.3, far, line, (2, '#C9CEDD'))
    a.leg(1, (21, 32), (18.5, GY - 1), 2.3, far, line, (2, '#C9CEDD'))
    skin = a.layer(a.blob([(15, 28), (20, 22 - b), (29, 21.5 - b), (37, 23 - b), (41, 28), (41, 34), (36, 37.5), (27, 38), (18, 38), (14.5, 33)]), fur, line=line, ball=(27, 30, 16, 11.5))
    for x in (28, 32.5, 37):
        a.layer(a.limb([(x, 20 - b), (x + 1.4, 24 - b), (x + 0.6, 28)], 1.1, 0.5), stripe, inside=skin)
    a.layer(a.blob([(11, 27), (20, 26), (23, 31), (21, 37), (17, 40), (11, 38)]), white, inside=skin, ball=(17, 31, 8, 9))
    a.leg(2, (36.5, 33), (37.8, GY), 2.7, fur, line, (2, '#FAFAFF'))
    a.leg(0, (22, 33), (22.5, GY), 2.6, fur, line, (3, '#FAFAFF'))
    a.paws((20, 40.4, 3.2), (12.5, 40.4, 2.8), white, line)
    a.on_head((20, 27))
    a.layer(a.poly([(5, 13), (4.6 - e, 1.4 + e), (13, 6.4)]), fur, line=line)
    a.layer(a.poly([(6.6, 10), (6 - e, 4.4 + e), (10.4, 7.4)]), '#F4A6B0')
    skull = a.blob([(4.5, 14), (9, 7.6), (17, 5.6), (25.5, 7.6), (31, 14), (31, 21), (26, 27), (16, 29), (8, 27), (3.6, 20.5)])
    head = a.layer(skull, fur, line=line, cast=(1, 2, 0.35), ball=(17, 18, 15.5, 12.5))
    a.layer(a.poly([(21, 7), (30 + e, 0.8 + e), (31.6, 13.5)]), fur, line=line, ball=(26, 9, 7, 9))
    a.layer(a.poly([(24.6, 7.2), (29.2 + e, 3.6 + e), (30, 10.6)]), '#F4A6B0')
    for pts in ([(16, 5), (16, 10)], [(12, 6), (12.8, 9.6)], [(20, 6), (19.2, 9.6)], [(31.5, 17), (27.5, 17.6)], [(31, 21), (27.5, 21)]):
        a.layer(a.limb(pts, 1.0, 0.5), stripe, inside=head)
    a.layer(a.ell(12.4, 23, 6.8, 4.6, power=2.2), white, inside=head, ball=(12, 23, 8.4, 6))
    a.put(['KKK', '.K.'], 11.4, 20.6, {'K': '#E8788C'})
    a.mouth(11.4, 23.4, '#5A5470')
    a.put(BLUSH, 25, 22, {'R': '#F2A3AE'}, head)
    a.eyes((20.6, 16), (8, 15.4), '#4FB06A')
    return a.done(a.at(17, 6), a.at(16.5, 30), (32, 23 - b))


# ---------------------------------------------------------------- three-banded armadillo
def bolinha(pose):
    a = Pet(pose)
    p = a.p
    shell, plate, shine = ['#FBDDA0', '#E0AE66', '#B98245', '#855833'], '#6F4527', '#F0C482'
    skinc, line = ['#FFF0E0', '#FCDCC4', '#EDBBA2', '#C08C7E'], '#5E3A30'
    b, tw, e = p['b'], p['tail'], p['ear']
    if p['roll'] is not None:  # curled up: a ball with the bands turning
        r, cy = 14.5, GY - 14.5
        area = a.layer(a.ell(24, cy, r, r), shell, line=line, ball=(24, cy, r * 1.04, r * 1.04))
        for k in range(-2, 3):
            ang = math.radians(p['roll'] + k * 24)
            dx, dy = math.cos(ang), math.sin(ang)
            pts = [(24 + dx * r * 0.95 * t - dy * k * 0.6, cy + dy * r * 0.95 * t + dx * k * 0.6) for t in (0.18, 0.5, 0.98)]
            a.layer(a.limb(pts, 0.6), plate, inside=area)
        hx, hy = 24 + math.cos(math.radians(p['roll'] + 180)) * 5, cy + math.sin(math.radians(p['roll'] + 180)) * 5
        a.layer(a.ell(hx, hy, 5.6, 5.2), skinc, line=line, inside=area)
        a.put(['.K..K.', 'K.KK.K', '......', 'B.NN.B'], hx, hy, {'K': '#24141F', 'N': '#6B434C', 'B': '#F29A8E'})
        return a.done(a.at(24, cy - r), (0, 0), (24, cy - r))
    lying(a, 4)
    a.layer(a.limb([(41, 34), (45, 35.5), (47 + tw * 0.4, 33.5 - tw)], 2.0, 0.7), skinc, line=line, levels=(2, 0.6, 0.0))
    a.leg(3, (34, 35), (33, GY - 1), 2.2, ['#C99A80', '#BC8C74', '#B07F6C', '#96695A'], line)
    a.leg(1, (20, 35), (18, GY - 1), 2.2, ['#C99A80', '#BC8C74', '#B07F6C', '#96695A'], line)
    dome = a.blob([(12.5, 34), (14, 25 - b), (20, 18 - b), (28.5, 15.4 - b), (37, 18 - b), (43, 25), (44.4, 33), (42.6, 37), (28, 38), (14, 37)])
    skin = a.layer(dome, shell, line=line, ball=(28, 29, 17.5, 15))
    for x in (23.6, 27.8, 32, 36.2):  # three bands between two shields
        a.layer(a.limb([(x + 1.0, 13 - b), (x + 1.8, 24), (x + 1.0, 39)], 0.6), shine, inside=skin)
        a.layer(a.limb([(x, 13 - b), (x + 0.8, 24), (x, 39)], 0.62), plate, inside=skin)
    for x, y in ((17, 25), (20.4, 21.6), (17, 30), (20.6, 27), (20.4, 33), (39.6, 23.4), (42, 28.4), (39.4, 29.6), (42, 33.6)):
        a.put(['KK', '.K'], x, y - (b if y < 25 else 0), {'K': plate}, skin)
    a.layer(a.blob([(12, 36.4), (28, 36), (45, 36.2), (42, 39), (28, 40), (14, 39)]), skinc, line=None, levels=(2, 2, 0.1))
    a.leg(2, (36, 36), (37, GY), 2.5, skinc, line)
    a.leg(0, (22, 36), (22.4, GY), 2.5, skinc, line)
    a.paws((18, 40.4, 3), (10.5, 40.4, 2.6), skinc, line)
    a.on_head((18, 28))
    a.layer(a.blob([(8.6, 14), (6.6 - e, 9.4), (8.4 - e, 6), (11.8, 8.6), (13, 13)]), skinc, line=line)
    skull = a.blob([(6.5, 17), (11, 11.6), (18, 10.4), (24, 13), (26.6, 19), (24.6, 25.4), (18, 29), (10, 29.6), (4, 28), (1.6, 25.2), (3.4, 21.4)])
    head = a.layer(skull, skinc, line=line, cast=(1, 2, 0.35), ball=(15, 20.5, 13.5, 11))
    a.layer(a.blob([(8, 15.4), (11, 10), (18, 9), (25, 11.6), (27.6, 18), (22.6, 15.8), (15, 14)]), shell, inside=head, ball=(17, 14, 12, 9), levels=(0.93, 0.5, -0.1))
    a.layer(a.limb([(8, 15.6), (15, 14.2), (22.6, 16), (27.4, 18.6)], 0.55), plate, inside=head)
    for x, y in ((12.4, 12.8), (16.2, 11.6), (20.2, 12.6), (24, 15)):
        a.put(['KK', '.K'], x, y, {'K': plate}, head)
    a.layer(a.blob([(17.6, 13), (19 + e, 6.4), (23 + e, 4), (26.4 + e, 7.4), (25, 14)]), skinc, line=line)
    a.layer(a.blob([(20.4, 11.4), (21.4 + e, 7.8), (23.2 + e, 6.4), (24.4 + e, 8.4), (23.2, 12)]), '#EE9F98')
    a.layer(a.ell(4.2, 24.2, 2.4, 1.9), ['#8A5A62', '#6B434C', '#553240', '#432533'], levels=(0.94, 0.8, 0.0))
    a.mouth(8.4, 27, '#9A6656')
    a.put(BLUSH, 21.4, 24.2, {'R': '#F29A8E'}, head)
    a.eyes((17.2, 19.6), (7.4, 18.8), '#7A5A8A')
    return a.done(a.at(16, 9.6), a.at(16, 31), (32, 17 - b))


# ---------------------------------------------------------------- toucan
def bicudo(pose):
    a = Pet(pose)
    p = a.p
    coat, white = ['#6E7A9E', '#474E6B', '#30344B', '#211F31'], ['#FFFFFF', '#FFFBEE', '#F3E4C6', '#D0B994']
    beak, line = ['#FFF0A0', '#FFCB4A', '#FA9A2C', '#D8641F'], '#171422'
    foot, b, tw, wg = ['#8FB6D8', '#6C95BE', '#4F76A2', '#3B587F'], p['b'], p['tail'], p['wing']
    if p['lie']:
        p['by'] += 3
    a.layer(a.blob([(35, 30), (44, 33 + tw), (47, 37.6 + tw), (44, 39.4 + tw), (34, 38)]), coat, line=line)
    a.layer(a.ell(37.6, 36.4, 3.6, 2.4, 20), '#E2483F')
    if not p['lie']:
        for i, x in ((1, 25.4), (0, 32)):
            dx, up = p['legs'][i]
            a.layer(a.limb([(x, 36), (x + dx, GY - 1.6 - up)], 1.1), foot[2], line=line)
            a.layer(a.ell(x + dx - 1.2, GY - 1.2 - up, 3.4, 1.4), foot, line=line, levels=(2, 0.4, -0.3))
    if wg:  # far wing, only when it is open
        a.layer(a.blob([(20, 24), (15, 20 - wg * 2), (11, 14 - wg * 3), (15, 14 - wg * 2), (22, 20)]), coat, line=line)
    body = a.blob([(19, 13), (24, 7 - b), (31, 6 - b), (37, 10 - b), (39.4, 18), (41, 28), (38, 36), (31, 39), (23, 38), (18, 31), (17.4, 21)])
    skin = a.layer(body, coat, line=line, ball=(29, 23, 13, 18), levels=(0.96, 0.8, 0.2))
    a.layer(a.blob([(16, 16), (24, 14.6), (30.6, 17), (31, 24), (26.4, 30.4), (20, 30), (15, 24)]), white, inside=skin, ball=(23, 21, 10.5, 11), levels=(0.9, 0.2, -0.45))
    if wg:
        a.layer(a.blob([(30, 21), (36, 16 - wg * 2), (43, 8 - wg * 3), (46.6, 8.6 - wg * 3), (45, 17 - wg), (40, 26), (33, 30)]), coat, line=line, ball=(38, 18, 10, 13))
    else:
        a.layer(a.blob([(31.6, 20 - b), (37, 19 - b), (41, 25), (41.6, 33), (39, 36.4), (34, 32.6), (31, 27)]), coat, line=line, ball=(36, 27, 7, 11), levels=(0.97, 0.72, 0.0))
    a.on_head((28, 20))
    a.layer(a.ell(27.4, 12.6, 5.6, 5.2), ['#FFC46A', '#FBA03C', '#EE842C', '#C8622A'], levels=(0.95, 0.6, 0.0))
    a.layer(a.ell(27.6, 12.6, 4.2, 4.4), '#58BDEB')
    gap = {'open': 3.2, 'pant': 3.2, 'yawn': 4}.get(p['mouth'], 0)
    if gap:
        a.layer(a.blob([(22, 17), (22, 21.6 + gap * 0.3), (13, 21.6 + gap), (4.6, 21 + gap * 1.3), (7, 19 + gap * 0.7)]), ['#FBA03C', '#EE842C', '#D8641F', '#B04A1E'], line=line)
        a.layer(a.blob([(20.6, 17.6), (20.6, 19.8 + gap * 0.3), (10, 20.4 + gap * 0.8), (11, 17.8)]), '#C93F4C')
    upper = a.blob([(22.6, 7.6), (22.6, 18.6), (14, 19.4), (7.6, 20.2), (4.6, 23), (1.6, 21), (1.6, 15), (6, 9.4), (14, 6.4)])
    bk = a.layer(upper, beak, line=line, cast=(0, 1, 0.3), ball=(13, 14.5, 12, 8), levels=(0.9, 0.55, 0.0))
    a.layer(a.blob([(0, 13), (6, 12.4), (7, 17), (5, 20), (4.6, 24), (0, 24)]), ['#5C5570', '#3C3650', '#29243A', '#1D1829'], inside=bk)
    a.layer(a.blob([(20.6, 6), (24, 6), (24, 20), (20.4, 20), (21.4, 13)]), '#29243A', inside=bk)
    if p['mouth'] == 'smile' and not gap:
        a.layer(a.limb([(20, 16.4), (13, 17), (7.4, 17.6)], 0.5), '#C2571E', inside=bk)
    a.eyes((28, 12.6), None, '#2E6FA8')
    return a.done(a.at(30, 6), a.at(24, 27), (37, 22 - b))


# ---------------------------------------------------------------- sloth
def soneca(pose):
    a = Pet(pose)
    p = a.p
    fur, far = ['#E6D5B4', '#C6AF8B', '#A08665', '#745B48'], ['#9A8061', '#8E7558', '#7E654D', '#664F40']
    cream, line, claw = ['#FFF8E8', '#FCE9CB', '#EBCDA2', '#C6A47C'], '#4F3A33', '#F7E6C8'
    b, arm = p['b'], p['arm']
    if p['lie']:
        p['by'] += 4

    def claws(x, y, down=True):
        for k in (-2.2, 0, 2.2):
            a.layer(a.limb([(x + k, y), (x + k - 0.4, y + (2.8 if down else -2.8))], 0.75, 0.5), claw, line=None)

    if p['go'] is not None:  # crawling: a long arm goes ahead and pulls while the other comes back; the belly slides
        near, up, far_x, far_up = [(-7, 0, 9, 0), (0, 0, 3, 5), (8, 0, -5, 0), (2, 5, 2, 0)][p['go']]
        a.layer(a.limb([(20, 29), (13 + far_x * 0.6, 32 - far_up), (9 + far_x, GY - 3 - far_up)], 2.8, 2.3), far, line=line, levels=(2, 0.8, 0.0))
        claws(7.8 + far_x, GY - 1.8 - far_up)
        a.layer(a.limb([(39, 34), (43 - far_x * 0.2, 38), (45 - far_x * 0.4, GY - 2.4)], 2.8, 2.4), far, line=line, levels=(2, 0.8, 0.0))
        skin = a.layer(a.blob([(15, 31), (21, 22 - b), (30, 19.4 - b), (39, 22.6 - b), (45, 29.6), (45.6, 36), (41, 40.6), (30, 41.4), (20, 39)]), fur, line=line, ball=(29, 30, 17, 13))
        a.layer(a.limb([(36, 33), (39 - near * 0.3, 37), (38.6 - near * 0.5, GY - 3)], 3.6, 2.8), fur, line=line, levels=(2, 0.62, -0.1))
        claws(37.4 - near * 0.5, GY - 1.8)
        a.layer(a.limb([(25, 30), (17 + near * 0.6, 33.4 - up), (10 + near, GY - 2.8 - up)], 3.1, 2.7), fur, line=line, levels=(2, 0.62, -0.1))
        claws(8.8 + near, GY - 1.4 - up)
    else:  # sitting: far arm, legs, body
        a.layer(a.limb([(18, 28), (12, 33), (11, GY - 4)], 3.0, 2.6), far, line=line, levels=(2, 0.8, 0.0))
        claws(10.6, GY - 2.6)
        for x, y in ((18, GY - 3), (36, GY - 3)):
            a.layer(a.ell(x, y, 5, 3.4), fur, line=line)
            claws(x - 1.6, y + 1.2)
        skin = a.layer(a.blob([(15, 33), (18, 24 - b), (26, 20.5 - b), (34, 23 - b), (39, 31), (39, 38), (33, 41), (21, 41), (15, 38)]), fur, line=line, ball=(27, 31, 14, 12))
        a.layer(a.ell(24, 34.6, 6.6, 6), cream, inside=skin, ball=(24, 34, 8, 8), levels=(2, 0.7, 0.0))
        # near arm: rests, waves (1, 2) or goes up (3)
        ends = {0: [(35, 28), (41, 33), (41.4, GY - 4.6)], 1: [(35, 28), (43, 25), (44, 16)], 2: [(35, 28), (42, 23), (40.6, 14)], 3: [(34, 27), (42, 20), (43, 9)]}[arm]
        a.layer(a.limb(ends, 3.4, 2.9), fur, line=line, levels=(2, 0.62, -0.1))
        claws(ends[-1][0] - 0.2, ends[-1][1] + (1.8 if arm == 0 else -1.8), arm == 0)
    a.on_head((24, 26))
    skull = a.blob([(8, 15), (11, 8), (18, 4.4), (26, 4.4), (33, 8), (36, 15), (35, 22), (29.6, 27.4), (21, 29), (13, 27), (8.4, 22)])
    head = a.layer(skull, fur, line=line, cast=(1, 2, 0.35), ball=(22, 17, 15, 13))
    a.layer(a.poly([(18, 5.6), (20, 2), (22, 5), (24.6, 1.6), (26, 5.8)]), fur[1], line=None)
    face = a.layer(a.ell(19.6, 17.8, 10.4, 8.6, power=2.3), cream, inside=head, ball=(19, 18, 12.6, 11), levels=(0.95, 0.62, 0.0))
    a.layer(a.blob([(23, 14.6), (27.6, 14), (31, 17.6), (32.4, 22), (28.4, 21), (24, 19.6)]), '#7A5646', inside=face | {q for q in head if q[0] > 26})
    a.layer(a.blob([(15.4, 14.2), (11, 13.6), (8.6, 17), (8, 21.4), (11.4, 20.4), (15, 19)]), '#7A5646', inside=head)
    a.layer(a.ell(18.4, 19.6, 3.2, 2.2, power=2.4), ['#80606A', '#51393F', '#3A262C', '#291A20'], levels=(0.95, 0.84, 0.1))
    if p['mouth'] == 'smile':
        a.put(['K.......K', '.K.....K.', '..KKKKK..'], 18.6, 23.4, {'K': '#7A5646'})
    else:
        a.mouth(18.6, 23.8, '#7A5646')
    a.put(BLUSH, 27, 22.6, {'R': '#F0A083'}, face)
    a.put(BLUSH, 11.6, 22.6, {'R': '#F0A083'}, face)
    pale = {k: v for k, v in EYES.items()}
    if p['eyes'] in ('closed', 'happy'):  # light lids show on the dark mask
        near, farr = pale[p['eyes']]
        a.put(near, 25.6, 17, {'K': '#FFF3DC'})
        a.put(farr, 12.6, 16.6, {'K': '#FFF3DC'})
    else:
        a.eyes((25.6, 17), (12.6, 16.6), '#A98A6C')
    return a.done(a.at(22, 4.6), a.at(22, 30), (35, 25 - b))


# ---------------------------------------------------------------- golden lion tamarin
def dourado(pose):
    a = Pet(pose)
    p = a.p
    gold, far = ['#FFE994', '#FFC24A', '#F5952B', '#C2621F'], ['#D87A25', '#C86C22', '#B85E20', '#9A4B1E']
    face, line = ['#FFE4D2', '#F3C6B2', '#DDA294', '#AD7478'], '#7A3518'
    b, tw, arm = p['b'], p['tail'], p['arm']
    if p['lie']:
        p['by'] += 4

    def hand(x, y, up=False):
        a.layer(a.ell(x, y, 2.9, 2.3), face, line=line, levels=(2, 0.5, -0.2))
        a.put(['K.K'], x - 0.4, y + (-1.4 if up else 1.4), {'K': '#AD7478'})

    if p['go'] is not None:  # on four legs, with the tail up
        a.layer(a.limb([(38, 29), (43.6, 27), (46 + tw * 0.6, 19), (43 + tw * 1.4, 12), (45.4 + tw * 2, 8)], 2.0, 1.6), gold, line=line, levels=(2, 0.5, -0.1))
        a.leg(3, (35, 32), (34, GY - 1), 2.1, far, line, (2, face[2]))
        a.leg(1, (21, 32), (17.6, GY - 1), 2.1, far, line, (2, face[2]))
        a.layer(a.blob([(14, 30), (20, 23.4 - b), (29, 22.6 - b), (37, 24.4 - b), (41, 29.6), (40, 35), (34, 37.6), (25, 38), (17, 37), (13.6, 33.4)]), gold, line=line, ball=(27, 30, 15.5, 11))
        a.leg(2, (36.4, 33), (37.6, GY), 2.4, gold, line, (2, face[1]))
        a.leg(0, (22.6, 33), (22.6, GY), 2.4, gold, line, (2, face[1]))
    else:
        a.layer(a.limb([(33, 38), (41, 39), (45, 33), (43 + tw, 25), (45.6 + tw * 1.4, 18), (42.6 + tw * 1.6, 14.6)], 2.0, 1.6), gold, line=line, levels=(2, 0.5, -0.1))
        a.layer(a.limb([(18, 30), (13, 34), (13.4, GY - 3)], 2.3, 2.0), far, line=line)
        a.layer(a.ell(12.8, GY - 1.8, 2.6, 1.7), face[2], line=line)
        skin = a.layer(a.blob([(16, 34), (18, 27 - b), (25, 24 - b), (32, 27 - b), (36, 34), (35.6, 39.6), (28, 41.6), (19, 41), (15.6, 38.6)]), gold, line=line, ball=(26, 33, 11.5, 10.5))
        a.layer(a.ell(23, 36, 4.8, 5), '#FFDD80', inside=skin)
        for x in (18.6, 32.6):
            a.layer(a.ell(x, GY - 1.6, 4, 1.9), face, line=line, levels=(2, 0.5, -0.2))
    ends = {0: [(32, 30), (37.4, 34), (36.4, GY - 3.4)], 1: [(32, 30), (40, 28), (39.6, 20)], 2: [(32, 30), (41, 27), (42, 18.6)], 3: [(32, 29), (41, 23), (43, 11)]}[arm]
    a.on_head((23, 26))
    for x, inner in ((4.8, 5.6), (39.2, 38.4)):  # the ears come out of the mane
        a.layer(a.ell(x, 15.4, 3.5, 4.0), face, line=line)
        a.layer(a.ell(inner, 15.6, 1.8, 2.4), '#DDA294')
    mane = []
    for i in range(22):
        an = math.pi * 2 * i / 22 - math.pi / 2
        r = 1.0 if i % 2 else 0.88
        mane.append((22 + math.cos(an) * 16.4 * r, 16.2 + math.sin(an) * 14.6 * r + (1.2 if math.sin(an) > 0.4 else 0)))
    head = a.layer(a.blob(mane, 5), gold, line=line, cast=(1, 2, 0.35), ball=(22, 16.6, 17.2, 15.2), light=ROUND, levels=(0.97, 0.76, 0.2))
    for x0, y0, x1, y1 in ((9, 9, 12.4, 11.6), (15, 4.4, 16.4, 7.6), (28.6, 4.4, 27.4, 7.6), (35, 9.6, 31.6, 11.6), (37, 18, 33, 18), (34, 25.4, 30.6, 23), (8.4, 24, 11.6, 22)):
        a.layer(a.limb([(x0, y0), (x1, y1)], 0.6), '#D9771F', inside=head)
    fc = a.layer(a.blob([(12, 14), (15.6, 9.6), (20, 12), (24.4, 9.6), (29, 13.4), (29.4, 19), (25.4, 24.4), (19.6, 26), (14, 23.6), (11.4, 19)]), face, inside=head, line=None, ball=(20, 17, 10.5, 10), levels=(0.95, 0.62, 0.0))
    a.layer({(x, y) for x, y in fc if any(q in head and q not in fc for q in ((x, y - 1),))}, '#D9771F')
    a.put(['K.K'], 18.4, 20.2, {'K': '#7E4A50'})
    a.mouth(18.6, 22.8, '#7E4A50')
    a.put(BLUSH, 26.6, 21, {'R': '#F08A7C'}, fc)
    a.eyes((24.4, 16.6), (14.8, 16.2), '#A5562A')
    top, chest = a.at(22, 3.4), a.at(22, 31)
    if p['go'] is None:
        a.on_body()
        a.layer(a.limb(ends, 2.6, 2.1), gold, line=line, levels=(2, 0.55, -0.1))
        hand(ends[-1][0], ends[-1][1] + (1 if arm == 0 else -1), arm > 0)
    return a.done(top, chest, (35, 28 - b))


# ---------------------------------------------------------------- pink river dolphin
def rosinha(pose):
    a = Pet(pose)
    p = a.p
    pink, belly = ['#FFE3EA', '#FFBCD0', '#F492B6', '#C96C9A'], ['#FFF8F9', '#FFE8EE', '#FBC9D8', '#DDA0BC']
    water, line = ['#E4FAFF', '#9FE3F7', '#5CC3EA', '#358FC8'], '#8E3F6E'
    b, tw, wv, arm = p['b'], p['tail'], p['fx'], p['arm']
    low = 4 if p['lie'] else 0
    pool = lambda x, y: (x + 2, y + 4)
    a.T = pool
    if p['leap']:
        if p['leap'] != 2:
            a.layer(a.ell(24, 37.2, 22.4, 5.2, power=2.2), water, ball=(24, 34, 26, 9), levels=(2, 0.86, 0.2))
            for x, y, n in ((8, 38, 6), (17, 40.4, 8), (31, 38.8, 7), (20, 35.4, 9)):
                a.layer(a.limb([(x, y), (x + n, y)], 0.5), '#F2FDFF')
        if p['leap'] == 3:
            return a.done((26, 20), (26, 30), (26, 24))
        dy = 0 if p['leap'] == 1 else 11  # alone, her belly is on the line of the feet
        a.T = lambda x, y: (x + 2, y + 4 + dy)
        a.layer(a.blob([(37, 19), (42, 16), (47, 17.4), (46.6, 21), (43.6, 22.6), (45.6, 26.4), (43, 29.4), (39.6, 28), (36.4, 23.6)]), pink, line=line)
        a.layer(a.blob([(21, 5), (27, -1.4), (31.6, -1.6), (33.4, 6), (30, 10)]), pink, line=line, levels=(0.95, 0.4, -0.1))
        skin = a.layer(a.blob([(8, 14), (11, 7.6), (18, 3.4), (27, 3.4), (35, 8), (40, 15.6), (42, 23.6), (37.6, 24.4), (31, 24.6), (22, 27.4), (13, 26), (8, 21)]), pink, line=line, ball=(22, 14, 18, 14), light=ROUND, levels=(0.97, 0.76, 0.16))
        a.layer(a.blob([(7, 20.4), (16, 19.6), (25, 21), (34, 23), (30, 28), (20, 30), (8, 27)]), belly, inside=skin, ball=(18, 23, 14, 9), levels=(0.95, 0.5, 0.0))
        a.layer(a.blob([(14, 17), (14.6, 21), (8, 22.6), (2.8, 21.8), (4.6, 18.6)]), belly, line=line)
        a.layer(a.blob([(13.6, 16.6), (13, 19), (6.8, 20.2), (7.6, 16.8)]), '#D9526E')
        a.layer(a.blob([(15, 12), (10, 12.6), (3.2, 13), (0.8, 14.6), (2.2, 16.8), (8, 17.8), (15, 19.4)]), pink, line=line, ball=(11, 14.4, 12.4, 5), levels=(0.9, 0.42, -0.2))
        a.layer(a.blob([(12.6, 9.6), (17, 8.6), (19, 18.6), (14, 19.4), (11.4, 14.6)]), pink[1], inside=skin)
        a.put(BLUSH, 25.6, 17, {'R': '#FF8FA6'}, skin)
        a.eyes((20.6, 11.4), None, '#7A4A8A')
        a.layer(a.limb([(24, 22), (26, 27.4), (30.4, 31)], 3.0, 1.5), pink, line=line, levels=(2, 0.6, 0.0))
        return a.done(a.at(20, 3.6), a.at(18, 26), a.at(30, 5))
    a.layer(a.ell(24, 36.6, p['pool'], 5.4, power=2.2), water, ball=(24, 33, 26, 9), levels=(2, 0.9, 0.2))
    a.p['by'] += low
    a.on_head((24, 40))
    a.layer(a.limb([(34, 33), (39.6, 27), (42 + tw * 0.4, 20)], 4.0, 2.0), pink, line=line, levels=(2, 0.5, -0.1))
    a.layer(a.blob([(42 + tw * 0.4, 21.6), (38 + tw, 19), (34.6 + tw, 14), (36.4 + tw, 11.6), (41.4 + tw, 14.6), (45.4 + tw, 10.4), (47 + tw, 13), (45.6 + tw, 18)]), pink, line=line)
    a.layer(a.blob([(23, 12 - b), (27.4, 6.6 - b), (31.4, 7.6 - b), (35, 14 - b), (30, 18)]), pink, line=line, levels=(0.95, 0.4, -0.1))
    skin = a.layer(a.blob([(8.6, 26), (9.6, 16 - b), (15.6, 9.6 - b), (24, 8.8 - b), (32, 13 - b), (37.6, 20), (40, 28), (38, 38), (24, 42), (11, 40)]), pink, line=line, ball=(23.4, 24.4, 16.6, 17), light=ROUND, levels=(0.97, 0.76, 0.16))
    a.layer(a.blob([(7, 25.4), (16, 25), (25, 28.4), (32, 34), (33, 42), (8, 42)]), belly, inside=skin, ball=(18, 32, 14, 12), levels=(0.95, 0.5, 0.0))
    # long beak with the dolphin smile, and the round forehead over it
    op = {'open': 2.6, 'pant': 2.6, 'yawn': 3}.get(p['mouth'], 0)
    if op:
        a.layer(a.blob([(14, 22), (14.6, 26), (8, 25.8 + op), (2.6, 24.4 + op), (4.6, 22.6 + op * 0.6)]), belly, line=line)
        a.layer(a.blob([(13.6, 21.6), (13, 24), (6.6, 23.6 + op * 0.7), (7.6, 21.6)]), '#D9526E')
    a.layer(a.blob([(15, 17.4), (10, 18.4), (3, 19.4), (0.8, 21), (2.4, 23), (8, 23.8), (15, 25)]), pink, line=line, ball=(11, 20, 12.4, 5), levels=(0.9, 0.42, -0.2))
    a.layer(a.blob([(12.6, 15), (17, 14), (19, 24.4), (14, 25), (11.4, 20)]), pink[1], inside=skin)
    if not op:
        a.layer(a.limb([(2.6, 22), (9, 22.8), (14.6, 23.4), (18.6, 21.6)], 0.55), '#A84E7E')
    a.put(BLUSH, 25.6, 22.4, {'R': '#FF8FA6'}, skin)
    a.eyes((20.6, 16.8), None, '#7A4A8A')
    fl = {0: [(24, 30), (20.6, 34.4), (15.4, 36)], 1: [(24, 30), (18.6, 31.4), (13, 29)], 2: [(24, 30), (18.6, 29.4), (13.4, 25)], 3: [(27, 27), (33, 24), (38, 18)]}[arm]
    a.layer(a.limb(fl, 3.4, 1.5), pink, line=line, levels=(2, 0.6, 0.0))
    head, neck = a.at(21, 9 - b), a.at(19, 31)
    if wv >= 4:  # water spout (the "act" state)
        h = (wv - 3) * 2.2
        a.layer(a.limb([(25, 7 - b), (25, 7 - b - h)], 0.9, 1.3), water[1])
        for sx in (-1, 1):
            a.layer(a.limb([(25, 7 - b - h), (25 + sx * 2.6, 5.6 - b - h), (25 + sx * 4.2, 8 - b - h * 0.6)], 0.9, 0.7), water[1])
    a.T = pool
    rim = a.ell(24, 37.2, p['pool'], 5.2, power=2.2).pixels()
    for q in [q for q in a.px if q[1] >= 41 and q not in rim]:
        del a.px[q]  # nothing of the body below the water
    top = [(50 - i * 4, 36.2 + (0.9 if (i + wv) % 2 else -0.6)) for i in range(14)]
    pond = a.layer(a.ell(24, 37.6, p['pool'], 4.9, power=2.2) - a.poly([(-2, 0), (50, 0)] + top), water, ball=(24, 34, 26, 10), levels=(2, 0.78, 0.15))
    k = wv % 4
    for x, y, n in ((7 + k, 38, 5), (19 - k, 40, 7), (33 + k, 38.6, 6), (28 - k, 41.4, 4)):
        a.layer(a.limb([(x, y), (x + n, y)], 0.5), '#F2FDFF', inside=pond)
    if p['lie']:
        a.over = set()  # upright: what she wears stays in front
    return a.done(head, neck, (34, 15 - b))


# ---------------------------------------------------------------- maned wolf
def guara(pose):
    a = Pet(pose)
    p = a.p
    fur, sock = ['#FFCB8A', '#F79B52', '#DF7234', '#A84A2C'], ['#6E5D6C', '#4C3C49', '#362833', '#271C25']
    white, line = ['#FFFFFF', '#FFF3E4', '#F2D9C2', '#CFA58E'], '#6A2A20'
    b, tw, e = p['b'], p['tail'], p['ear']
    dark, black = ['#43343F', '#382A34', '#2E212A', '#241A21'], '#1E141B'
    if p['lie']:
        a.low = (-5, -11)
        p['hy'] += 12
        tail = a.layer(a.limb([(39, 35), (45, 36), (45.6, 40), (39, 40.4)], 2.2, 2.4), fur, line=line, levels=(2, 0.6, 0.0))
        a.layer(a.ell(38.6, 40.4, 3.2, 2.6), white, line=None, inside=tail)
        a.layer(a.limb([(20, 38), (9, 39.4)], 1.7), dark, line=black)
        skin = a.layer(a.blob([(17, 35), (21, 29.6 - b), (29, 27 - b), (37, 28.6 - b), (41.6, 33.4), (41, 39), (36, 41.6), (22, 41.8), (17, 40)]), fur, line=line, ball=(29, 34, 14.5, 9.4), light=ROUND, levels=(0.96, 0.72, 0.16))
        a.layer(a.blob([(18, 29 - b), (25, 26.6 - b), (33, 27.6 - b), (30, 31), (25, 32), (19.6, 32)]), sock, line=None, ball=(25, 29, 8, 6), inside=skin)
        a.layer(a.limb([(38.4, 38.6), (33, 40.6), (25, 40.9)], 1.5), sock, line=black)  # the hind leg, folded under the body
        a.layer(a.ell(36.6, 36, 4.6, 3.8, 20), fur, line=line, ball=(35, 34, 7, 6))
        a.layer(a.limb([(20, 40.4), (6.4, 40.9)], 1.7), sock, line=black)
    else:
        tip = (45 + tw * 0.6, 26.6 - tw * 2)
        tail = a.layer(a.limb([(38, 18.6), (43, 20.6 - tw), tip], 1.7, 2.6), fur, line=line, levels=(2, 0.6, 0.0))
        a.layer(a.ell(tip[0] + 0.2, tip[1] + 1.2, 2.6, 2.4), white, line=None, inside=tail)
        a.leg(3, (35, 22), (33.6, GY - 1), 1.3, dark, black)
        a.leg(1, (22.6, 22), (20, GY - 1), 1.3, dark, black)
        skin = a.layer(a.blob([(17, 18), (21, 14.4 - b), (29, 14.6 - b), (36.4, 15 - b), (40.4, 18.6), (39.6, 23.4), (34.6, 25), (27, 24.4), (21, 26), (17, 23.4)]), fur, line=line, ball=(28.6, 19.4, 13.4, 7.6), light=ROUND, levels=(0.96, 0.72, 0.16))
        a.leg(2, (37.4, 22), (38.6, GY), 1.5, sock, black)
        a.leg(0, (23, 22), (23.6, GY), 1.5, sock, black)
        # the red coat over the top of the black legs
        a.layer(a.ell(36.8, 20.6, 3.2, 3.6), fur, line=None, ball=(35, 19, 7, 7))
        a.layer(a.ell(23, 21, 2.8, 3), fur, line=None, ball=(22, 19, 7, 7))
        a.layer(a.blob([(13, 17), (19, 17), (21.6, 21.6), (19.6, 26), (15.6, 25.4), (13, 22)]), white, inside=skin, ball=(17, 21, 6, 6))
        a.layer(a.blob([(18, 13 - b), (25, 12 - b), (33, 14.4 - b), (30, 17), (25, 19), (19.6, 19)]), sock, line=None, ball=(25, 14, 8, 6), inside=skin)
    a.on_head((20, 17.6))
    a.layer(a.blob([(8, 8.4), (4.4 - e, 3 + e), (4.6 - e, -1.4 + e), (9.6, 0), (13.4, 5)]), fur, line=line)
    a.layer(a.blob([(8.8, 6.8), (6 - e, 2.8 + e), (6.2 - e, 0 + e), (9.2, 1.8), (11.2, 5.4)]), white[1])
    a.layer(a.blob([(20, 4), (25.6, 5), (28.6, 10), (28.6, 17), (25, 21), (21, 14)]), sock, line='#1E141B', ball=(22, 11, 8, 10))
    skull = a.blob([(8, 8), (13, 4.4), (19, 4), (24.4, 6.4), (26.6, 11), (25, 16.6), (19.6, 20.4), (11, 21.6), (4.4, 21.2), (1.4, 18.6), (2.6, 15.4), (6, 12.6)])
    head = a.layer(skull, fur, line=line, cast=(1, 2, 0.35), ball=(15, 12.4, 13, 10.4), light=ROUND, levels=(0.97, 0.74, 0.16))
    a.layer(a.blob([(18.6, 5.8), (21.4 + e, -0.6 + e), (26.8 + e, -2 + e), (29.8 + e, 2.2 + e), (28, 9.2), (23.6, 9.2)]), fur, line=line, ball=(24, 2, 7, 9))
    a.layer(a.blob([(21.2, 5.6), (23.2 + e, 1 + e), (26.4 + e, -0.4 + e), (27.8 + e, 2.4 + e), (26.4, 7.2), (23.4, 7.6)]), white[1])
    a.layer(a.blob([(0, 16.6), (8, 16), (15, 16.6), (19.6, 19.4), (13, 23), (2, 23)]), white, inside=head, ball=(10, 18, 10, 6))
    a.layer(a.ell(3.6, 16, 2.6, 2.0, power=2.4), ['#7B5A66', '#4A323E', '#35212C', '#241420'], levels=(0.95, 0.86, 0.1))
    a.mouth(7, 19.6, '#7A4A44')
    a.put(BLUSH, 20.4, 15.4, {'R': '#F58A6C'}, head)
    a.eyes((16.6, 11), (8.8, 10.6), '#B06A24', CALM)
    return a.done(a.at(16.6, 4.4), a.at(22, 22.4), (33, (29 if p['lie'] else 16) - b))


# ---------------------------------------------------------------- jaguar (legendary)
def pintada(pose):
    a = Pet(pose)
    p = a.p
    lying(a)
    fur, far = ['#FFEFA8', '#FFCF5C', '#F0A836', '#BE7728'], ['#CF8B2E', '#C27F2A', '#B47128', '#965A26']
    white, spot, core, line = ['#FFFFFF', '#FFF8E8', '#F3E0C2', '#CDAF8C'], '#4A2A2C', '#D9832B', '#5E3322'
    b, tw, e = p['b'], p['tail'], p['ear']
    tail = a.layer(a.limb([(39, 30), (45, 28), (45 + tw * 0.6, 20), (41.6 + tw * 1.4, 14.6), (43.6 + tw * 2, 9.6)], 2.4, 2.1), fur, line=line, levels=(2, 0.6, 0.0))
    top = a._body(0, 13)[1]
    a.layer({q for q in tail if q[1] < top or q[1] in (round(top) + 4, round(top) + 5, round(top) + 9, round(top) + 10)}, spot)
    a.leg(3, (35, 31), (33.6, GY - 1), 2.7, far, line)
    a.leg(1, (20.6, 31), (18, GY - 1), 2.7, far, line)
    skin = a.layer(a.blob([(14, 28), (19, 21 - b), (29, 20 - b), (38, 21.4 - b), (42.6, 27), (42.4, 34), (37, 38), (27, 38.4), (18, 38.4), (13.6, 33.6)]), fur, line=line, ball=(27, 29.5, 17, 12))
    a.layer(a.blob([(10, 27), (20, 26), (22.6, 31), (20.6, 37), (17, 40), (10, 38)]), white, inside=skin, ball=(17, 31, 8, 9))
    ring, small = ['.KKK.', 'KoooK', 'KooK.', '.KK..'], ['KK', 'K.']
    for x, y in ((27, 24.6), (34, 24.4), (31.4, 30.6), (39.6, 29)):
        a.put(ring, x, y - (b if y < 26 else 0), {'K': spot, 'o': core}, skin)
    for x, y in ((30.4, 21.4), (38.6, 23.4), (26.4, 30.6), (35, 34.6), (29, 35.6)):
        a.put(small, x, y - (b if y < 26 else 0), {'K': spot}, skin)
    a.leg(2, (37.4, 32), (38.8, GY), 3.1, fur, line, (3, '#FFF8E8'))
    a.leg(0, (22.4, 32), (22.8, GY), 3.1, fur, line, (3, '#FFF8E8'))
    if not p['lie']:
        for i, x in ((0, 22.6), (2, 38.4)):
            dx, up = p['legs'][i]
            a.put(['K.', 'KK'], x + dx * 0.6 - 0.6, 34.6 - up * 0.6, {'K': spot})
    a.paws((20.4, 40.2, 3.8), (12, 40.2, 3.2), white, line)
    a.on_head((20, 27))
    a.layer(a.ell(8, 7.2 - e, 3.4, 3.4), spot, line=line)
    a.layer(a.ell(8.4, 8 - e, 1.8, 1.8), white[1])
    skull = a.blob([(4.4, 14), (9, 7.4), (17, 5), (25.5, 7), (31, 13.6), (31.4, 21), (26.6, 27), (16.6, 29.4), (7.4, 28), (3, 21)])
    head = a.layer(skull, fur, line=line, cast=(1, 2, 0.35), ball=(17, 17.5, 15.5, 13))
    a.layer(a.ell(27.4, 7.4 - e, 4.0, 3.9), spot, line=line)
    a.layer(a.ell(27, 8 - e, 2.2, 2.1), white[1])
    a.layer(a.ell(11.6, 23.4, 8, 5.4, power=2.4), white, inside=head, ball=(11, 23, 9.6, 7))
    for x, y, kind in ((17, 7.4, small), (13, 8.6, small), (21.4, 8.2, small), (15.6, 11.4, ['K']), (19.4, 11.6, ['K']), (28.4, 14.4, small), (29, 19, small), (26, 24.2, small), (25, 11.4, ['KK'])):
        a.put(kind, x, y, {'K': spot}, head)
    a.layer(a.ell(9.6, 19.8, 3.2, 1.9, power=2.4), ['#F0A0A0', '#D9767E', '#B85566', '#8E3C50'], levels=(0.95, 0.75, 0.0))
    a.mouth(10.4, 23.8, '#6B3C34')
    for x, y in ((15.6, 22.6), (17, 24.4), (5.6, 23)):
        a.dot(*a.at(x, y), '#B98F70')
    a.put(BLUSH, 24.4, 20.8, {'R': '#F5946A'}, head)
    a.eyes((20.4, 15.2), (8.2, 14.4), '#4FA86A')
    return a.done(a.at(17.5, 5.6), a.at(16.5, 30.4), (33, 21 - b))


PETS = {'capi': capi, 'caramelo': caramelo, 'mingau': mingau, 'bolinha': bolinha, 'bicudo': bicudo,
        'soneca': soneca, 'dourado': dourado, 'rosinha': rosinha, 'guara': guara, 'pintada': pintada}

# Poses of each state, in the order of the sheet. A frame's name is state + number; the app's player (src/js/ui/petplay.js)
# holds the order, the timing and the height of each frame, so a jump needs no extra frames.
W0, W1, W2, W3 = ((-3, 0), (3, 0), (3, 0), (-3, 0)), ((0, 0), (1, 3), (0, 3), (-1, 0)), ((3, 0), (-3, 0), (-3, 0), (3, 0)), ((1, 3), (0, 0), (-1, 0), (0, 3))
LEAP = ((-5, 2), (-4, 1), (3, 1), (4, 2))
POSES = {
    'idle': [dict(), dict(b=1, tail=0.6), dict(b=1, hy=-1, tail=1), dict(hy=-1, tail=0.4)],
    'blink': [dict(eyes='half'), dict(eyes='closed')],
    'act': [dict(ear=1, hr=5, tail=-1), dict(ear=0, hr=5, tail=1, mouth='pant'), dict(ear=1, hr=5, eyes='happy', mouth='pant')],
    'happy': [dict(sy=0.88, sx=1.05, hy=2, eyes='happy', tail=-1), dict(sy=1.05, sx=0.97, hy=-1, eyes='happy', mouth='open', tail=1),
              dict(legs=LEAP, hy=-1, eyes='happy', mouth='open', tail=1, ear=-1), dict(sy=0.9, sx=1.04, hy=2, eyes='happy', mouth='open', tail=0)],
    'sad': [dict(hy=4, hr=-6, eyes='sad', mouth='sad', tail=-2.4, ear=2), dict(b=1.4, sy=1.02, hy=2, hr=-4, eyes='sad', mouth='sad', tail=-1.4, ear=1), dict(hy=4, hr=-6, eyes='closed', mouth='sad', tail=-2.4, ear=2)],
    'sleep': [dict(lie=1, hy=6, eyes='closed', mouth='none', ear=1), dict(lie=1, b=1, hy=5, eyes='closed', mouth='none', ear=1)],
    'party': [dict(lean=0.07, bx=-1, hr=-9, hy=-1, eyes='happy', mouth='open', tail=0.6, legs=((-4, 5), (0, 0), (0, 0), (0, 0))), dict(sy=0.92, sx=1.03, hy=1, eyes='happy', tail=0),
              dict(lean=-0.10, hr=9, hy=-1, eyes='happy', mouth='open', tail=-1.4, legs=((0, 0), (-4, 5), (0, 0), (0, 0)))],
    'walk': [dict(legs=W0, tail=0.4), dict(legs=W1, b=1, hy=-1, tail=0.8), dict(legs=W2, tail=0.4), dict(legs=W3, b=1, hy=-1, tail=0)],
    'eat': [dict(hy=4, hr=-6, mouth='yawn'), dict(hy=2, eyes='happy', mouth='chew')],
}


def own(state, *poses):
    return {state: [dict(p) for p in poses]}


EXTRA = {  # what each pet does in its own way
    'capi': {
        'act': [dict(ear=1, mouth='chew'), dict(ear=0, eyes='closed'), dict(ear=1, eyes='closed', mouth='chew')],
        'party': [dict(lean=0.07, bx=-1, hr=-8, hy=-1, eyes='happy', mouth='open', legs=((0, 0), (-4, 4), (0, 0), (0, 0))), dict(sy=0.92, sx=1.03, hy=1, eyes='happy'),
                  dict(lean=-0.09, hr=8, hy=-1, eyes='happy', mouth='open', legs=((0, 0), (0, 0), (3, 3), (0, 0)))],
    },
    'mingau': own('act', dict(legs=((-5, 13), (0, 0), (0, 0), (0, 0)), eyes='closed', tail=1), dict(legs=((-6, 16), (0, 0), (0, 0), (0, 0)), eyes='closed', mouth='yawn', tail=1.6), dict(ear=1, tail=-1)),
    'bolinha': {
        'act': [dict(hx=4, hy=3, eyes='half'), dict(hx=8, hy=5, eyes='closed'), dict(hx=2, hy=1, ear=1)],
        'happy': [dict(sy=0.88, sx=1.05, hy=2, eyes='happy'), dict(roll=-20), dict(roll=-50), dict(sy=0.9, sx=1.04, hy=2, eyes='happy', mouth='open')],
        'sleep': [dict(lie=1, hy=6, eyes='closed', mouth='none'), dict(lie=1, b=1, hy=5, eyes='closed', mouth='none')],
        'party': [dict(roll=-10), dict(roll=-34), dict(lean=0.1, hr=-8, hy=-1, eyes='happy', mouth='open', legs=((-3, 4), (0, 0), (0, 0), (0, 0)))],
    },
    'bicudo': {
        'idle': [dict(), dict(b=1), dict(b=1, hy=-1, tail=-1), dict(hy=-1, tail=-0.6)],
        'act': [dict(mouth='open', hr=-4), dict(mouth='smile', hr=-4), dict(mouth='open', hr=6)],
        'happy': [dict(sy=0.9, sx=1.05, hy=1, eyes='happy'), dict(sy=1.03, wing=2, hy=-1, eyes='happy', mouth='open'), dict(wing=1, legs=((0, 3), (0, 3), (0, 0), (0, 0)), eyes='happy', mouth='open'), dict(sy=0.92, sx=1.04, hy=1, eyes='happy', mouth='open')],
        'sad': [dict(hy=4, hr=-15, eyes='sad', mouth='none', tail=2), dict(b=1.4, sy=1.02, hy=2, hr=-12, eyes='sad', mouth='none', tail=1), dict(hy=4, hr=-15, eyes='closed', mouth='none', tail=2)],
        'sleep': [dict(lie=1, hy=3, hr=-12, eyes='closed'), dict(lie=1, b=1, hy=2, hr=-12, eyes='closed')],
        'party': [dict(lean=0.05, bx=-1, hr=-8, wing=2, eyes='happy', mouth='open'), dict(sy=0.93, sx=1.03, hy=1, eyes='happy'), dict(lean=-0.08, hr=8, wing=2, eyes='happy', mouth='open')],
        'walk': [dict(legs=((-3, 0), (3, 0), (0, 0), (0, 0)), hx=-1), dict(legs=((0, 0), (0, 3), (0, 0), (0, 0)), b=1, hy=-1), dict(legs=((3, 0), (-3, 0), (0, 0), (0, 0)), hx=-1), dict(legs=((0, 3), (0, 0), (0, 0), (0, 0)), b=1, hy=-1)],
        'eat': [dict(hy=3, hr=-16, mouth='yawn'), dict(hr=6, eyes='happy', mouth='smile')],
    },
    'soneca': {
        'act': [dict(arm=1, hr=3), dict(arm=2, hr=3), dict(arm=1, hr=3, eyes='closed')],
        'happy': [dict(sy=0.9, sx=1.04, hy=1, eyes='happy'), dict(sy=1.03, arm=3, hy=-1, eyes='happy', mouth='open'), dict(arm=3, hy=-1, eyes='happy', mouth='open', hr=4), dict(sy=0.92, sx=1.03, hy=1, eyes='happy')],
        'sad': [dict(hy=4, hr=-6, eyes='sad', mouth='sad'), dict(b=1.6, sy=1.03, hy=2, hr=-4, eyes='sad', mouth='sad'), dict(hy=4, hr=-6, eyes='closed', mouth='sad')],
        'sleep': [dict(lie=1, hy=3, hr=-9, eyes='closed'), dict(lie=1, b=1, hy=2, hr=-9, eyes='closed')],
        'party': [dict(lean=0.1, hr=-8, arm=3, eyes='happy', mouth='open'), dict(sy=0.94, sx=1.02, hy=1, eyes='happy'), dict(lean=-0.1, hr=8, arm=2, eyes='happy', mouth='open')],
        'walk': [dict(go=0, hx=-2, hy=2, hr=-4), dict(go=1, hy=1, b=1), dict(go=2, hx=-2, hy=2, hr=4), dict(go=3, hy=1, b=1)],
        'eat': [dict(hy=1, mouth='yawn', arm=1), dict(eyes='happy', mouth='chew')],
    },
    'dourado': {
        'act': [dict(arm=2, hr=8), dict(arm=1, hr=8, tail=1), dict(arm=2, hr=8, eyes='happy', tail=1)],
        'happy': [dict(sy=0.88, sx=1.05, hy=1, eyes='happy', tail=-1), dict(sy=1.04, arm=3, hy=-1, eyes='happy', mouth='open', tail=0.4), dict(arm=3, hy=-1, eyes='happy', mouth='open', tail=1), dict(sy=0.9, sx=1.04, hy=1, eyes='happy', mouth='open')],
        'sad': [dict(hy=4, hr=-6, eyes='sad', mouth='sad', tail=-1), dict(b=1.6, sy=1.03, hy=2, hr=-4, eyes='sad', mouth='sad', tail=0), dict(hy=4, hr=-6, eyes='closed', mouth='sad', tail=-1)],
        'sleep': [dict(lie=1, hy=4, hr=-8, eyes='closed', mouth='none'), dict(lie=1, b=1, hy=3, hr=-8, eyes='closed', mouth='none')],
        'party': [dict(lean=0.06, hr=-9, arm=3, eyes='happy', mouth='open', tail=0), dict(sy=0.93, sx=1.03, hy=1, eyes='happy'), dict(lean=-0.08, hr=9, arm=2, eyes='happy', mouth='open', tail=-1)],
        'walk': [dict(go=0, legs=W0, hx=-3, hy=1, tail=0.4), dict(go=1, legs=W1, b=1, hx=-3, tail=0.8), dict(go=2, legs=W2, hx=-3, hy=1, tail=0.4), dict(go=3, legs=W3, b=1, hx=-3, tail=0)],
        'eat': [dict(hy=1, mouth='yawn', arm=1), dict(eyes='happy', mouth='chew')],
    },
    'rosinha': {
        'idle': [dict(), dict(b=1, tail=0.6, fx=1), dict(b=1, hy=-1, tail=1, fx=2), dict(hy=-1, tail=0.5, fx=3)],
        'blink': [dict(eyes='half'), dict(eyes='closed')],
        'act': [dict(fx=4, eyes='closed'), dict(fx=5, eyes='happy'), dict(fx=6, eyes='happy')],
        'happy': [dict(sy=0.9, hy=2, eyes='happy', fx=1), dict(by=-5, hr=4, eyes='happy', mouth='open', arm=2, fx=2), dict(leap=1, eyes='happy'), dict(sy=0.9, hy=2, eyes='happy', mouth='open', arm=1, fx=1)],
        'sad': [dict(hy=4, hr=-6, eyes='sad', tail=-1), dict(b=1.4, sy=1.02, hy=2, hr=-4, eyes='sad', tail=0, fx=1), dict(hy=4, hr=-6, eyes='closed', tail=-1)],
        'sleep': [dict(lie=1, hy=2, eyes='closed'), dict(lie=1, b=1, hy=1, eyes='closed', fx=1)],
        'party': [dict(hr=-7, by=-4, arm=2, eyes='happy', mouth='open', tail=1.4), dict(hy=1, eyes='happy', arm=1, fx=1), dict(hr=6, hx=-1, by=-5, arm=2, eyes='happy', mouth='open', tail=-1, fx=2)],
        'walk': [dict(arm=0, tail=1), dict(b=1, hy=-1, arm=1, tail=0, fx=1), dict(arm=2, tail=-0.6, fx=2), dict(b=1, hy=-1, arm=1, tail=0.4, fx=3)],
        'eat': [dict(hy=1, mouth='yawn'), dict(eyes='happy', hr=5, fx=1)],
    },
    'guara': {
        'act': [dict(hr=12, hy=2, eyes='closed', mouth='yawn'), dict(hr=16, hy=2, eyes='closed', mouth='yawn', tail=1), dict(ear=1, tail=-1)],
        'happy': [dict(sy=0.9, sx=1.04, hy=2, eyes='happy', tail=-1), dict(sy=1.02, hy=1, eyes='happy', mouth='open', tail=1),
                  dict(legs=LEAP, hy=1, eyes='happy', mouth='open', tail=1), dict(sy=0.92, sx=1.03, hy=2, eyes='happy', mouth='open')],
        'party': [dict(lean=0.06, bx=-1, hr=-8, hy=1, eyes='happy', mouth='open', tail=0.6, legs=((-4, 5), (0, 0), (0, 0), (0, 0))), dict(sy=0.94, sx=1.02, hy=1, eyes='happy'),
                  dict(lean=-0.08, hr=7, hy=1, eyes='happy', mouth='open', tail=-1.4, legs=((0, 0), (-4, 5), (0, 0), (0, 0)))],
    },
    'pintada': own('act', dict(hr=8, eyes='closed', mouth='yawn'), dict(hr=10, eyes='closed', mouth='yawn', tail=1), dict(ear=1, tail=-1.4)),
}
STATES = ['idle', 'blink', 'act', 'happy', 'sad', 'sleep', 'party', 'walk', 'eat']
# "over" is the head of each frame of "sleep": the app puts it above what the pet wears around the neck
# "air" (dolphin): her jump without the water, and the water alone. GROUND: the app does not lift these pets
AIR = {'rosinha': [dict(leap=2, eyes='happy'), dict(leap=3)]}
GROUND = ('rosinha',)
# "card": the whole animal in 40 x 43, the head over the body and the tail close to it, for the narrow cards of the memory game
SIDE = dict(hx=8, bx=-4)
CARD = {'caramelo': dict(SIDE, tail=-0.6), 'bolinha': dict(SIDE, hx=9), 'soneca': {}, 'dourado': dict(SIDE, bx=-5, tail=-1.4), 'rosinha': dict(hr=10, tail=-6, pool=19.5), 'guara': dict(hx=9, bx=-4, hy=3, tail=-1.4)}
FPS = {'over': 1, 'card': 1, 'air': 1, 'idle': 4, 'blink': 12, 'act': 5, 'happy': 9, 'sad': 1.5, 'sleep': 1, 'party': 6, 'walk': 8, 'eat': 5}


def poses(pet):
    table = dict(POSES, **EXTRA.get(pet, {}))
    return [(st, table[st]) for st in STATES]


def draw(pet):
    states = [(st, [PETS[pet](p) for p in ps]) for st, ps in poses(pet)]
    states.append(('over', [a.head_only() for a in dict(states)['sleep']]))
    states.append(('card', [PETS[pet](CARD.get(pet, SIDE))]))
    return states + ([('air', [PETS[pet](p) for p in AIR[pet]])] if pet in AIR else [])


def save(pet):
    os.makedirs(OUT, exist_ok=True)
    states, arts = {}, []
    for st, frames in draw(pet):
        states[st] = {'row': 0, 'start': len(arts), 'frames': len(frames), 'fps': FPS[st]}
        arts += frames
    im = sheet([a.image() for a in arts])
    path = os.path.join(OUT, pet + '.png')
    colors = save_indexed(im, path)
    half = lambda v: v // 2 if v % 2 == 0 else v / 2
    meta = {'frame': [W, H], 'density': 2, 'states': states,
            'anchors': {k: [half(arts[0].anchors[k][0]), half(arts[0].anchors[k][1])] for k in ('head', 'neck', 'back')},
            'moves': {k: [[half(a.anchors[k][0]), half(a.anchors[k][1])] for a in arts] for k in ('head', 'neck', 'back')}}
    if pet in GROUND:
        meta['ground'] = True
    text = json.dumps(meta, ensure_ascii=False)
    open(os.path.join(OUT, pet + '.json'), 'w', encoding='utf-8').write(text + '\n')
    return '%-9s %d frames, %d colors, %d bytes' % (pet, len(arts), colors, os.path.getsize(path))


def preview(out, pets, scale=3):
    rows = [[a.image() for _, frames in draw(p) for a in frames] for p in pets]
    im = Image.new('RGBA', (len(rows[0]) * (W + 2) * scale, len(rows) * (H + 2) * scale), (236, 222, 196, 255))
    for r, fr in enumerate(rows):
        for c, f in enumerate(fr):
            im.alpha_composite(f.resize((W * scale, H * scale), Image.NEAREST), (c * (W + 2) * scale, r * (H + 2) * scale))
    im.convert('RGB').save(out)


if __name__ == '__main__':
    args = sys.argv[1:]
    if args[:1] == ['--preview']:
        preview(args[1], args[2:] or list(PETS))
    else:
        with ProcessPoolExecutor(max_workers=6) as pool:
            print('\n'.join(pool.map(save, args or list(PETS))))
