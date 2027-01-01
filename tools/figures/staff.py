# Part of render.py: weapons made here. Each takes the place of the mesh of `greatstaff`, so the hand holds it the same way.
# They lie along x in its lengths: the top is at -8, the foot at 8.6, and the hand is near 0.
def tube(path, wide, sides=9, rough=.07, seed=1):
    """Points and faces of a branch along `path`, `wide` at each point, closed at both ends."""
    dice = random.Random(seed); path = [Vector(p) for p in path]; pts, faces, shade = [], [], []; n = len(path); side = Vector((0, .3, 1))
    for i, p in enumerate(path):
        way = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized(); side = (side - way * side.dot(way)).normalized(); up = way.cross(side)
        for k in range(sides):
            a = 2 * math.pi * k / sides; groove = dice.uniform(-1, 1); r = wide[i] * (1 + rough * groove + .06 * math.cos(3 * a + i * .35))
            pts.append(p + (side * math.cos(a) + up * math.sin(a)) * r); shade.append(.86 + .17 * groove + .1 * math.cos(3 * a + i * .35))
    for i in range(n - 1):
        for k in range(sides): faces.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
    faces += [tuple(range(sides))[::-1], tuple((n - 1) * sides + k for k in range(sides))]
    return pts, faces, shade


def smooth(points, n):
    """A curve through the points."""
    p = [Vector(q) for q in points]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; out = []
    for j in range(n):
        t = j / (n - 1.) * (len(p) - 3); i = min(int(t), len(p) - 4); u = t - i; a, b, c, d = p[i:i + 4]
        out.append((b * 2 + (c - a) * u + (a * 2 - b * 5 + c * 4 - d) * u * u + (b * 3 - a - c * 3 + d) * u * u * u) * .5)
    return out


class Pile:
    """Bits of a thing, each with its own color, that end up as one mesh."""
    def __init__(self): self.pts, self.faces, self.colors, self.glow = [], [], [], []

    def put(self, bit, color, lit=False):
        base = len(self.pts); self.pts.extend(bit[0]); self.faces.extend(tuple(base + i for i in f) for f in bit[1]); self.colors.extend(tuple(Vector(color) * s) for s in bit[2]); self.glow.extend([lit] * len(bit[1]))


def finish(pile, spec):
    pts, faces, colors, glow = pile.pts, pile.faces, pile.colors, pile.glow
    me = bpy.data.meshes.new('staff'); me.from_pydata([tuple(p) for p in pts], [], faces); me.update()
    paint = me.vertex_colors.new('paint').data
    for q in me.polygons:
        q.use_smooth = not glow[q.index]; q.material_index = int(glow[q.index])
        for i in q.loop_indices: paint[i].color = [min(1, c) for c in colors[me.loops[i].vertex_index]]
    for name, emit in (('wood', 0), ('stone', spec.get('glow', .55))):
        m = bpy.data.materials.new(name); m.use_vertex_color_paint = True; m.diffuse_intensity = 1; m.specular_intensity = .05 if name == 'wood' else .5; m.emit = emit; me.materials.append(m)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    return me


def old_staff(spec):
    """An old wooden staff whose top grows around a crystal, all in one piece."""
    WOOD, DARK, BRASS, STONE = [Vector(c) for c in (spec.get('wood', (.5, .39, .26)), (.24, .18, .12), (.55, .44, .22), spec.get('stone', (.12, .42, .9)))]
    pile = Pile(); put = pile.put
    ease = lambda n, *stops: [stops[min(int(i / (n - 1.) * (len(stops) - 1)), len(stops) - 2)] * (1 - (i / (n - 1.) * (len(stops) - 1)) % 1 if i < n - 1 else 0) + stops[min(int(i / (n - 1.) * (len(stops) - 1)) + 1, len(stops) - 1)] * ((i / (n - 1.) * (len(stops) - 1)) % 1 if i < n - 1 else 1) for i in range(n)]
    # The shaft is straight where the hand holds it and bends a little above, as a branch does.
    put(tube(smooth([(8.2, 0, 0), (5, .05, 0), (2, 0, 0), (-1, 0, 0), (-2.6, .1, .03), (-3.9, -.07, -.03), (-4.9, 0, 0)], 44), ease(44, .27, .31, .33, .34, .36, .4, .62), seed=3), WOOD)
    put(tube([(8.65, 0, 0), (8.45, 0, 0), (7.7, 0, 0), (7.66, 0, 0)], [.17, .33, .36, .3], rough=0), BRASS)
    for x in (-3.55, -3.85): put(tube([(x + .1, 0, 0), (x + .07, 0, 0), (x - .07, 0, 0), (x - .1, 0, 0)], [.4, .47, .47, .4], rough=0), BRASS)
    # Three branches close around the stone. One goes on over it and curls.
    put(tube(smooth([(-4.5, .2, 0), (-5.2, .82, .1), (-6.1, 1.12, .12), (-7.1, .98, .05), (-7.95, .42, 0), (-8.15, -.28, 0), (-7.75, -.66, 0), (-7.4, -.42, 0)], 30), ease(30, .42, .33, .3, .26, .22, .17, .12, .06), seed=5), WOOD)
    put(tube(smooth([(-4.5, -.2, 0), (-5.15, -.8, .05), (-5.95, -1.05, 0), (-6.75, -.86, -.05), (-7.05, -.52, 0)], 20), ease(20, .4, .31, .26, .18, .07), seed=7), WOOD)
    put(tube(smooth([(-4.6, 0, -.25), (-5.2, .1, -.68), (-6, .05, -.8), (-6.7, 0, -.55)], 14), ease(14, .32, .26, .2, .07), seed=9), DARK)
    ring = lambda x, r: [Vector((x, r * math.cos(a), r * math.sin(a))) for a in [2 * math.pi * k / 6 + .3 for k in range(6)]]
    stone = [Vector((-7.35, .04, 0))] + ring(-6.75, .44) + ring(-5.75, .5) + [Vector((-5.0, 0, 0))]
    sides = [(0, 1 + (k + 1) % 6, 1 + k) for k in range(6)] + [(1 + k, 1 + (k + 1) % 6, 7 + (k + 1) % 6, 7 + k) for k in range(6)] + [(7 + k, 7 + (k + 1) % 6, 13) for k in range(6)]
    # Every face with points of its own, so that each keeps its own blue.
    for i, f in enumerate(sides): put(([stone[q] for q in f], [tuple(range(len(f)))], [(.62, 1.25, .85, 1.05, .7, 1.4)[i % 6]] * len(f)), STONE, True)
    return finish(pile, spec)

def spear(spec):
    """A shaft and a flat point, bound with cord. `wood`, `tip`, `cord`: colors. `blade`: how long the point is."""
    pile = Pile(); long, wide = spec.get('blade', 1.9), spec.get('broad', .42); wood, tip, cord = spec.get('wood', (.3, .21, .13)), spec.get('tip', (.55, .5, .4)), spec.get('cord', (.2, .13, .08)); neck = -7.4 + long
    pile.put(tube(smooth([(7.6, 0, 0), (3, .06, .02), (-2, -.05, 0), (neck, 0, 0)], 24), [.24] * 24, seed=11), wood)
    for i in range(5): pile.put(tube([(neck + .1 + i * .2, 0, 0), (neck + .2 + i * .2, 0, 0)], [.33, .33], rough=.03, seed=i), cord)
    # Two edges, a ridge on each side, and a point.
    shape = [(neck, 0, .12), (neck, 0, -.12)]; mid = neck - long * .3; pts = [Vector((neck, 0, 0)), Vector((mid, wide, 0)), Vector((-7.4 - .9, 0, 0)), Vector((mid, -wide, 0)), Vector((mid, 0, .16)), Vector((mid, 0, -.16))]
    for i, f in enumerate([(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)]): pile.put(([pts[q] for q in f], [(0, 1, 2)], [(1.15, .8, 1.0, .7)[i % 4]] * 3), tip)
    return finish(pile, spec)


def club(spec):
    """A tree root with iron spikes, held by the thin end."""
    pile = Pile(); path = smooth([(1.7, 0, 0), (0, .04, 0), (-2.2, -.1, .05), (-4.4, .1, -.05), (-6.1, 0, 0)], 30); wide = [.27 + .62 * max(0, i / 29. - .25) ** .8 for i in range(30)]; wide[-1] *= .55
    pile.put(tube(path, wide, sides=11, rough=.12, seed=4), spec.get('wood', (.2, .13, .085))); dice = random.Random(3)
    for i in range(13):
        k = 17 + i * 11 // 13; a = i * 2.4; way = Vector((0, math.cos(a), math.sin(a))); p = path[k]; pile.put(tube([p + way * wide[k] * .7, p + way * (wide[k] + .22), p + way * (wide[k] + .62)], [.15, .11, .015], sides=6, rough=0), spec.get('iron', (.34, .32, .31)))
    pile.put(tube([(.95, 0, 0), (-.6, 0, 0)], [.34, .34], rough=.05, seed=2), (.12, .08, .06))
    return finish(pile, spec)


def flat(bit, much):
    """The same branch pressed flat, for blades and boards."""
    for p in bit[0]: p.z *= much
    return bit


def rapier(spec):
    pile = Pile(); steel, brass = (.62, .63, .66), (.45, .34, .15)
    pile.put(flat(tube([(-.9, 0, 0), (-3, 0, 0), (-7.6, 0, 0), (-8.6, 0, 0)], [.17, .15, .1, .01], sides=6, rough=0), .6), steel)
    pile.put(tube([(1, 0, 0), (-.8, 0, 0)], [.17, .2], rough=.03), (.1, .06, .05)); pile.put(tube([(1.35, 0, 0), (1.2, 0, 0), (1, 0, 0)], [.1, .3, .16], rough=0), brass)
    pile.put(tube([(-.95, 0, 0), (-.8, 0, 0), (-.7, 0, 0)], [.2, .72, .6], sides=12, rough=0), brass); pile.put(tube(smooth([(-.8, .66, 0), (0, .95, 0), (.9, .5, 0), (1.15, .1, 0)], 10), [.07] * 10, sides=5, rough=0), brass); pile.put(tube([(-.8, -1.2, 0), (-.8, 1.2, 0)], [.08, .08], sides=5, rough=0), brass)
    return finish(pile, spec)


def sickle(spec):
    pile = Pile(); path = smooth([(-1.5, 0, 0), (-2.3, .75, 0), (-3.6, 1.1, 0), (-4.8, .6, 0), (-5.2, -.6, 0), (-4.7, -1.6, 0)], 24)
    pile.put(tube(smooth([(1.6, 0, 0), (0, .05, 0), (-1.7, 0, 0)], 12), [.25, .27] * 6, seed=6), (.3, .2, .11)); pile.put(flat(tube(path, [.3 + .14 * math.sin(math.pi * i / 23.) - .26 * (i / 23.) ** 3 for i in range(24)], sides=8, rough=0), .3), spec.get('steel', (.58, .58, .55)))
    return finish(pile, spec)


def lute(spec):
    """Held by the neck, like a club."""
    pile = Pile(); path = [(-2.6 - 4.4 * i / 19., 0, 0) for i in range(20)]; wide = [.3 + 1.5 * math.sin(math.pi * (i / 19.) ** .8) ** .8 for i in range(20)]; wide[-1] = .3
    pile.put(flat(tube(path, wide, sides=18, rough=0), .5), (.42, .2, .08)); pile.put(tube([(1.9, 0, .12), (-3.4, 0, .16)], [.24, .3], sides=6, rough=0), (.16, .09, .05)); pile.put(tube([(1.8, 0, .1), (2.5, .1, -.5)], [.3, .26], sides=6, rough=0), (.2, .11, .06))
    for z in (1, -1): pile.put(tube([(-4.4, 0, z * .84), (-4.4, 0, z * .9)], [.55, .52], sides=16, rough=0), (.05, .03, .02))
    for y in (-.12, 0, .12): pile.put(tube([(1.6, y, .42), (-6, y * 2, .95)], [.025, .025], sides=4, rough=0), (.8, .74, .55))
    return finish(pile, spec)


def whip(spec):
    """A stiff handle, and a lash that hangs in a loose curl."""
    pile = Pile(); hide = spec.get('hide', (.16, .09, .06))
    pile.put(tube([(1.3, 0, 0), (-1.5, 0, 0)], [.26, .2], sides=7, rough=.02), hide); pile.put(tube([(1.5, 0, 0), (1.2, 0, 0)], [.14, .32], sides=7, rough=0), (.4, .32, .18))
    path = smooth([(-1.5, 0, 0), (-3.4, .5, .1), (-5, -.4, .3), (-5.4, -2.2, .1), (-4, -3.2, -.2), (-2.9, -2.4, -.3), (-3.6, -1.5, 0), (-5.6, -3.4, .3), (-7.4, -5, .2)], 46); pile.put(tube(path, [.19 - .15 * i / 45. for i in range(46)], sides=6, rough=.03, seed=4), hide)
    for i in range(int(spec.get('barbs', 0))): x, y, z = path[-3 - i * 4]; pile.put(tube([(x, y, z), (x - .3, y + (.34 if i % 2 else -.34), z + .1)], [.09, .01], sides=4, rough=0), (.55, .55, .52))
    return finish(pile, spec)


def saw(spec):
    pile = Pile(); steel = (.55, .55, .53); n = 16
    pile.put(tube([(1.3, 0, 0), (-.7, 0, 0)], [.26, .22], sides=7, rough=.02), (.22, .13, .08)); pile.put(flat(tube([(-.6, .1, 0), (-1.2, .35, 0), (-5.8, .3, 0), (-6.3, .1, 0)], [.2, .62, .5, .1], sides=8, rough=0), .14), steel)
    for i in range(n): x = -1.4 - i * .29; pile.put(tube([(x, -.2, 0), (x - .08, -.52, 0)], [.13, .01], sides=4, rough=0), steel)
    return finish(pile, spec)


def crossbow(spec):
    """Points along the arm that holds it."""
    pile = Pile(); wood, steel = spec.get('wood', (.2, .12, .08)), (.45, .45, .47)
    pile.put(tube([(1.8, 0, 0), (.6, 0, 0), (-4.6, 0, 0)], [.42, .3, .32], sides=6, rough=.02), wood); arc = smooth([(-3.4, -3, 0), (-4.3, -1.6, 0), (-4.5, 0, 0), (-4.3, 1.6, 0), (-3.4, 3, 0)], 16); pile.put(tube(arc, [.1 + .14 * math.sin(math.pi * i / 15.) for i in range(16)], sides=6, rough=0), steel)
    pile.put(tube([(-3.4, -3, 0), (-1.2, 0, .3), (-3.4, 3, 0)], [.04] * 3, sides=4, rough=0), (.75, .7, .6)); pile.put(tube([(-1.2, 0, .4), (-5.6, 0, .4)], [.08, .06], sides=5, rough=0), (.6, .5, .3))
    return finish(pile, spec)


def flail(spec):
    """A handle, a chain and what hangs from it: a spiked ball, or a censer with coals inside."""
    pile = Pile(); iron = spec.get('iron', (.4, .4, .42)); pile.put(tube([(1.6, 0, 0), (-2.4, 0, 0)], [.24, .22], sides=7, rough=.02), spec.get('wood', (.22, .13, .08)))
    line = smooth([(-2.4, 0, 0), (-3.4, .5, 0), (-4.4, .2, 0), (-5.2, -.5, 0)], 9)
    for i in range(8): q, r = line[i], line[i + 1]; pile.put(tube([q, (q + r) * .5, r], [.05, .16, .05], sides=5, rough=0), iron)
    c = line[-1] + Vector((-.7, -.3, 0)); ball = [c + Vector((.8 - 1.6 * i / 8., 0, 0)) for i in range(9)]; pile.put(tube(ball, [max(.08, .82 * math.sqrt(max(0, 1 - ((i - 4) / 4.) ** 2))) for i in range(9)], sides=10, rough=0), iron)
    if spec.get('coals'): pile.put(tube([c + Vector((.3, 0, 0)), c, c - Vector((.3, 0, 0))], [.7, .88, .7], sides=10, rough=0), spec['coals'], True)
    else:
        for k in range(8): u = 2 * math.pi * k / 8; w = Vector((.35 * (-1) ** k, math.cos(u), math.sin(u))); pile.put(tube([c + w * .7, c + w * 1.35], [.17, .01], sides=4, rough=0), iron)
    return finish(pile, spec)


def crook(spec):
    pile = Pile(); hue = spec.get('wood', (.34, .24, .15)); path = smooth([(7.6, 0, 0), (2, .08, 0), (-3.6, 0, 0), (-5.6, .2, 0), (-7, 1, 0), (-7.4, 2.1, 0), (-6.6, 2.9, 0), (-5.7, 2.5, 0), (-5.8, 1.8, 0)], 60)
    pile.put(tube(path, [.3 - .12 * max(0, i - 40) / 19. for i in range(60)], sides=8, rough=.05, seed=8), hue)
    if spec.get('hot'): pile.put(tube(path[36:], [.33 - .12 * i / 23. for i in range(24)], sides=8, rough=.05, seed=8), spec['hot'], True)
    return finish(pile, spec)


def scepter(spec):
    pile = Pile(); hue = spec.get('metal', (.5, .4, .16)); pile.put(tube([(2.2, 0, 0), (2, 0, 0), (-3.6, 0, 0)], [.1, .26, .2], sides=8, rough=0), hue)
    for k in range(4): u = math.pi * k / 2; w = Vector((0, math.cos(u), math.sin(u))); pile.put(tube(smooth([Vector((-3.4, 0, 0)), Vector((-4.2, 0, 0)) + w * .8, Vector((-5.2, 0, 0)) + w * .7, Vector((-5.8, 0, 0)) + w * .15], 9), [.14] * 8 + [.05], sides=5, rough=0), hue)
    pile.put(tube([(-3.8, 0, 0), (-4.6, 0, 0), (-5.4, 0, 0)], [.1, .52, .1], sides=6, rough=0), spec.get('stone', (.8, .08, .08)), True); return finish(pile, spec)


def scimitar(spec):
    pile = Pile(); steel = spec.get('steel', (.55, .56, .62)); path = smooth([(-.9, 0, 0), (-3, .25, 0), (-5, .1, 0), (-6.8, -.6, 0), (-8, -1.6, 0)], 26)
    pile.put(flat(tube(path, [.34 + .16 * math.sin(math.pi * (i / 25.) ** 1.3) - .3 * (i / 25.) ** 5 for i in range(26)], sides=8, rough=0), .22), steel); pile.put(tube([(1.2, 0, 0), (-.8, 0, 0)], [.2, .22], rough=.03), (.09, .07, .09)); pile.put(tube([(-.85, -.9, 0), (-.85, .9, 0)], [.13, .13], sides=6, rough=0), spec.get('guard', (.42, .4, .45)))
    return finish(pile, spec)


def made(spec):
    """A weapon or a shield from `bodies/arms.py`, with its color on its points. `of`: which one. `tint` colors it, `light` and `gamma` are as in a body."""
    import numpy as np
    d = np.load(ART + '/arms/' + spec['of'] + '.npz'); f = d['f']; me = bpy.data.meshes.new('staff'); me.from_pydata((d['v'] * spec.get('size', 1)).tolist(), [], f.tolist()); me.update()
    for q in me.polygons: q.use_smooth = True
    paint = tone(d['color'], dict({'gamma': .72, 'light': 1.05}, **spec)) * np.array(spec.get('tint', (1, 1, 1))); me.vertex_colors.new('paint').data.foreach_set('color', np.clip(paint, 0, 1)[f.ravel()].astype('float32').ravel())
    m = bpy.data.materials.new('made'); m.use_vertex_color_paint = True; m.diffuse_intensity = 1; m.specular_intensity = spec.get('shine', .25); m.specular_hardness = 40; me.materials.append(m); return me


GROWN = {'staff': old_staff, 'spear': spear, 'club': club, 'rapier': rapier, 'sickle': sickle, 'lute': lute, 'whip': whip, 'saw': saw, 'crossbow': crossbow, 'flail': flail, 'crook': crook, 'scepter': scepter, 'scimitar': scimitar, 'made': made}
