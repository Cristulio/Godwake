# Part of render.py: an old wooden staff whose top grows around a crystal, all in one piece. It takes the place of a staff's mesh, so the hand holds it the same way.
# It lies along x, in the lengths of `greatstaff`: the top is at -8, the foot at 8.6, and the hand holds it near 0.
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


def old_staff(spec):
    WOOD, DARK, BRASS, STONE = [Vector(c) for c in (spec.get('wood', (.5, .39, .26)), (.24, .18, .12), (.55, .44, .22), spec.get('stone', (.12, .42, .9)))]
    pts, faces, colors, glow = [], [], [], []
    def put(bit, color, lit=False):
        base = len(pts); pts.extend(bit[0]); faces.extend(tuple(base + i for i in f) for f in bit[1]); colors.extend(tuple(color * s) for s in bit[2]); glow.extend([lit] * len(bit[1]))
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
    me = bpy.data.meshes.new('staff'); me.from_pydata([tuple(p) for p in pts], [], faces); me.update()
    paint = me.vertex_colors.new('paint').data
    for q in me.polygons:
        q.use_smooth = not glow[q.index]; q.material_index = int(glow[q.index])
        for i in q.loop_indices: paint[i].color = [min(1, c) for c in colors[me.loops[i].vertex_index]]
    for name, emit in (('wood', 0), ('stone', spec.get('glow', .55))):
        m = bpy.data.materials.new(name); m.use_vertex_color_paint = True; m.diffuse_intensity = 1; m.specular_intensity = .05 if name == 'wood' else .5; m.emit = emit; me.materials.append(m)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    return me
