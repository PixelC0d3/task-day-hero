#!/usr/bin/env python3
"""Small pixel-art engine used by the art generators (tools/pets.py, tools/art.py). Requires only Pillow.

Shapes are drawn as smooth outlines on a large grid (SS times the final size) and then cut to whole pixels, so
curves come out clean and no edge is ever blurred. Each layer gets its volume from an invisible ball under a light
that comes from the top left: the ramp has 4 tones, from the highlight to the shadow. Layers drawn in front leave a
dark line (and, when asked, a soft shadow) over what is behind them; the outline closes the silhouette at the end."""
import math

from PIL import Image, ImageChops, ImageDraw

SS = 8
LIGHT = (-0.44, -0.70, 0.56)


def rgb(c):
    if isinstance(c, tuple):
        return c
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, k):
    a, b = rgb(a), rgb(b)
    return tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))


def spline(pts, closed=True, n=10):
    """Catmull-Rom curve through the points."""
    out, m = [], len(pts)
    rng = range(m) if closed else range(m - 1)
    at = (lambda i: pts[i % m]) if closed else (lambda i: pts[max(0, min(m - 1, i))])
    for i in rng:
        p0, p1, p2, p3 = at(i - 1), at(i), at(i + 1), at(i + 2)
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    if not closed:
        out.append(tuple(pts[-1]))
    return out


class Shape:
    """An area on the large grid. Shapes join with |, cut with - and cross with &."""

    def __init__(self, art, im):
        self.art, self.im = art, im

    def __or__(self, o):
        return Shape(self.art, ImageChops.lighter(self.im, o.im))

    def __sub__(self, o):
        return Shape(self.art, ImageChops.subtract(self.im, o.im))

    def __and__(self, o):
        return Shape(self.art, ImageChops.darker(self.im, o.im))

    def pixels(self):
        px = self.im.reduce(SS).load()
        return {(x, y) for y in range(self.art.h) for x in range(self.art.w) if px[x, y] >= 127}


class Art:
    """A picture w x h. T is the current transform (x, y) -> (x, y), used for poses (squash, lean, offsets)."""

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = {}
        self.T = lambda x, y: (x, y)

    # ----- shapes -----
    def poly(self, pts):
        im = Image.new('L', (self.w * SS, self.h * SS), 0)
        q = [self.T(x, y) for x, y in pts]
        ImageDraw.Draw(im).polygon([(x * SS, y * SS) for x, y in q], fill=255)
        return Shape(self, im)

    def blob(self, pts, n=10):
        return self.poly(spline(pts, True, n))

    def ell(self, cx, cy, rx, ry=None, rot=0, power=2.0):
        """Ellipse; power > 2 squares it up (superellipse), rot in degrees."""
        ry = rx if ry is None else ry
        c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        pts = []
        for i in range(48):
            a = math.pi * 2 * i / 48
            ca, sa = math.cos(a), math.sin(a)
            x = math.copysign(abs(ca) ** (2 / power), ca) * rx
            y = math.copysign(abs(sa) ** (2 / power), sa) * ry
            pts.append((cx + x * c - y * s, cy + x * s + y * c))
        return self.poly(pts)

    def limb(self, pts, r0, r1=None):
        """A thick stroke through the points, its radius going from r0 to r1 (legs, tails, arms)."""
        r1 = r0 if r1 is None else r1
        line = spline(pts, False, 8) if len(pts) > 2 else [(pts[0][0] + (pts[-1][0] - pts[0][0]) * k / 8, pts[0][1] + (pts[-1][1] - pts[0][1]) * k / 8) for k in range(9)]
        im = Image.new('L', (self.w * SS, self.h * SS), 0)
        d = ImageDraw.Draw(im)
        m = len(line) - 1
        prev = None
        for i, (x, y) in enumerate(line):
            r = (r0 + (r1 - r0) * i / m) * SS
            x, y = self.T(x, y)
            x, y = x * SS, y * SS
            d.ellipse([x - r, y - r, x + r, y + r], fill=255)
            if prev:
                px, py, pr = prev
                a = math.atan2(y - py, x - px) + math.pi / 2
                d.polygon([(px + math.cos(a) * pr, py + math.sin(a) * pr), (x + math.cos(a) * r, y + math.sin(a) * r),
                           (x - math.cos(a) * r, y - math.sin(a) * r), (px - math.cos(a) * pr, py - math.sin(a) * pr)], fill=255)
            prev = (x, y, r)
        return Shape(self, im)

    def none(self):
        return Shape(self, Image.new('L', (self.w * SS, self.h * SS), 0))

    # ----- painting -----
    def layer(self, shape, ramp, ball=None, levels=(0.93, 0.66, 0.10), line=None, cast=None, inside=None, light=LIGHT):
        """Paints a shape. ramp: highlight, light, base, shadow (or a single color).
        ball: (cx, cy, rx, ry) of the invisible ball that gives the volume (default: the box around the shape).
        line: color of the edge over what is behind. cast: (dx, dy, k) darkens what is behind, k of the way to its line.
        inside: set of pixels the layer cannot leave (markings on a body)."""
        area = shape.pixels() if isinstance(shape, Shape) else set(shape)
        if inside is not None:
            area &= inside
        if not area:
            return area
        if cast:
            dx, dy, k = cast
            for x, y in area:
                q = (x + dx, y + dy)
                if q in self.px and q not in area:
                    self.px[q] = mix(self.px[q], line or '#2B2028', k)
        if line:
            for x, y in area:
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if q not in area and q in self.px:
                        self.px[q] = rgb(line)
        if isinstance(ramp, (str, tuple)):
            for q in area:
                self.px[q] = rgb(ramp)
            return area
        tones = [rgb(c) for c in ramp]
        if ball is None:
            xs, ys = [x for x, _ in area], [y for _, y in area]
            x0, x1, y0, y1 = min(xs), max(xs) + 1, min(ys), max(ys) + 1
            ball = ((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 * 1.04, (y1 - y0) / 2 * 1.04)
        cx, cy, rx, ry = ball
        lx, ly, lz = light
        for x, y in area:
            nx, ny = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            d = nx * nx + ny * ny
            if d > 1:
                k = 1 / math.sqrt(d)
                nx, ny, nz = nx * k, ny * k, 0
            else:
                nz = math.sqrt(1 - d)
            lam = nx * lx + ny * ly + nz * lz
            self.px[(x, y)] = tones[0 if lam >= levels[0] else 1 if lam >= levels[1] else 2 if lam >= levels[2] else 3]
        return area

    def stamp(self, rows, x, y, pal, only=None):
        """Hand-placed pixels: rows of letters, '.' = leave as it is."""
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch == '.':
                    continue
                q = (x + i, y + j)
                if only is not None and q not in only:
                    continue
                if 0 <= q[0] < self.w and 0 <= q[1] < self.h:
                    self.px[q] = rgb(pal[ch])

    def dot(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[(x, y)] = rgb(c)

    def outline(self, color, below=None):
        """Closes the silhouette with one dark pixel around it (diagonals stay open, so corners look round)."""
        ring = {q for x, y in self.px for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
                if q not in self.px and 0 <= q[0] < self.w and 0 <= q[1] < self.h}
        for q in ring:
            self.px[q] = rgb(color)

    def clean(self):
        """Takes away loose pixels: one that has no neighbour at all."""
        for x, y in [q for q in self.px]:
            if not any((x + i, y + j) in self.px for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j):
                del self.px[(x, y)]

    def image(self):
        im = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        p = im.load()
        for (x, y), c in self.px.items():
            p[x, y] = c + (255,)
        return im


def save_indexed(im, path):
    """Saves an RGBA picture with at most 256 colors as the smallest indexed PNG, transparent = index 0."""
    colors = sorted({p[:3] for p in im.getdata() if p[3]})
    index = {c: i + 1 for i, c in enumerate(colors)}
    out = Image.new('P', im.size, 0)
    out.putdata([index[p[:3]] if p[3] else 0 for p in im.getdata()])
    pal = [0, 0, 0] + [v for c in colors for v in c]
    out.putpalette(pal)
    n = len(colors) + 1
    bits = 1 if n <= 2 else 2 if n <= 4 else 4 if n <= 16 else 8
    out.save(path, 'PNG', optimize=True, transparency=0, bits=bits)
    return n


def sheet(frames, cols=None, gap=0, bg=(0, 0, 0, 0)):
    cols = cols or len(frames)
    w, h = frames[0].size
    rows = (len(frames) + cols - 1) // cols
    out = Image.new('RGBA', (cols * (w + gap) - gap, rows * (h + gap) - gap), bg)
    for i, f in enumerate(frames):
        out.paste(f, ((i % cols) * (w + gap), (i // cols) * (h + gap)), f if bg[3] else None)
    return out
