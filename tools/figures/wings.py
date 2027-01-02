# Part of render.py: a pair of bat wings that grow from between the shoulders and beat with every move. They go through the same steps as a cape.
class Wings(Cape):
    # The tips of the four fingers, outwards and up from the root, in the wing's own size, and how deep the skin between them is cut.
    TIPS = ((.62, 1.02), (1.42, .52), (1.24, -.34), (.5, -.62)); CUT = .3; STEPS = 6

    def __init__(self, spec):
        self.spec = spec; self.x = None; n = self.STEPS; rows = len(self.TIPS) - 1; self.objects = []; self.skins, self.bones = [], []
        for side in (1, -1):
            faces = [(0, 1 + r * (n + 1) + i, 2 + r * (n + 1) + i) for r in range(rows) for i in range(n)]
            self.skins.append(self.add('wing', 1 + rows * (n + 1), faces, spec['skin']))
            _, tubes, _ = tube([(0, 0, 0), (1, 0, 0), (2, 0, 0), (3, 0, 0)], [.1] * 4, sides=6, rough=0); self.bones.append([self.add('finger', 24, tubes, spec['bone']) for _ in self.TIPS])

    def add(self, name, points, faces, color):
        me = bpy.data.meshes.new(name); me.from_pydata([(0, 0, 0)] * points, [], [tuple(f) for f in faces]); me.update(); o = bpy.data.objects.new(name, me); S.objects.link(o); o.layers = [True] * 20
        m = bpy.data.materials.new(name); m.diffuse_color = color; m.specular_intensity = .05; m.diffuse_intensity = 1; me.materials.append(m)
        for q in me.polygons: q.use_smooth = name == 'finger'
        self.objects.append(o); return o

    def fall(self, go, phase, wind=1, steps=6):
        size = self.spec.get('size', .8); self.x = True; up = Vector((0, 0, 1)); limp = getattr(beast, 'limp', 0)
        if beast: root, across, front, lean, up = beast.shoulders()
        else:
            L, R = at('Upperarm.Left').copy(), at('Upperarm.Right').copy(); across = R - L; across.z = 0; across.normalize(); front = up.cross(across)
            lean = at('Back', True) - at('Back'); lean.normalize(); root = (L + R) / 2 - front * self.spec.get('back', .16) - lean * .12
        # Down fast, up slowly, and the tips come after.
        beat = lambda late: math.sin(2 * math.pi * self.spec.get('beats', 1) * phase - late + .5 * math.sin(2 * math.pi * self.spec.get('beats', 1) * phase - late))
        for k, side in enumerate((1, -1)):
            def spot(u, w):
                a = math.radians(self.spec.get('rest', 14) + self.spec.get('beat', 34) * wind * beat(.7 * u)) * (1 - limp); out = across * side * math.cos(a) + up * math.sin(a)
                p = root + (out * u + (lean * math.cos(a) - across * side * math.sin(a) * .5) * w - front * (.42 * u + .1 * abs(w))) * size
                if limp: p.z = max(p.z, .015)
                return p
            base = root + across * side * .05; points = [base]
            for (u0, w0), (u1, w1) in zip(self.TIPS, self.TIPS[1:]):
                for i in range(self.STEPS + 1): t = i / float(self.STEPS); cut = 1 - self.CUT * math.sin(math.pi * t); points.append(spot((u0 + (u1 - u0) * t) * cut, (w0 + (w1 - w0) * t) * cut))
            for v, p in zip(self.skins[k].data.vertices, points): v.co = p
            self.skins[k].data.update()
            for (u, w), o in zip(self.TIPS, self.bones[k]):
                # Every finger bends a little on its way out.
                path = [base.lerp(spot(u, w), t) + up * .07 * size * math.sin(math.pi * t) for t in (0, .33, .68, 1)]; ring, _, _ = tube(path, [.045 * size, .034 * size, .024 * size, .008 * size], sides=6, rough=0)
                for v, p in zip(o.data.vertices, ring): v.co = p
                o.data.update()


class Sails(Wings):
    """A dragon's wings: an arm with an elbow and a wrist, four fingers that open from the wrist, and skin down to the flank. Each place is outwards, up and back from the shoulder, in the wing's own size."""
    ELBOW, WRIST, FLANK = (.2, .3, .26), (.44, .74, .1), (.02, -.1, .78); TIPS = ((1.02, 1.3, .5), (1.32, .78, .84), (1.12, .24, 1.12), (.6, -.08, 1.2)); CUT = .24; STEPS = 8; RINGS = 6
    # Folded against the floor, once it is dead.
    FALLEN = {'elbow': (.3, .12, .2), 'wrist': (.62, .1, -.05), 'tips': ((1.25, .04, .5), (1.2, .02, .8), (1.0, .01, 1.0), (.66, .01, 1.1)), 'flank': (.1, 0, .75)}

    def __init__(self, spec):
        self.spec = spec; self.objects = []; self.skins, self.bones = [], []; n, R = self.STEPS + 1, self.RINGS + 1; panels = len(self.TIPS); noise = random.Random(4)
        for side in (1, -1):
            cell = lambda p, r, i: p * R * n + r * n + i; faces = [(cell(p, r, i), cell(p, r, i + 1), cell(p, r + 1, i + 1), cell(p, r + 1, i)) for p in range(panels) for r in range(R - 1) for i in range(n - 1)] + [(panels * R * n, cell(panels - 1, r, n - 1), cell(panels - 1, r + 1, n - 1)) for r in range(R - 1)]
            o = self.add('wing', panels * R * n + 1, faces, spec['skin']); self.skins.append(o); paint = []
            # Thin and bright in the middle of each panel, dark at the torn edge and next to the fingers, with veins and old stains.
            stain = [noise.uniform(.82, 1.14) for _ in range(panels * R * n + 1)]; tint = lambda q: 1.2 if q == panels * R * n else (1.28 - .62 * (q // n % R / float(R - 1)) ** 2) * (.72 + .4 * math.sin(math.pi * (q % n) / (n - 1.))) * (.86 if (q % n) % 3 == 1 else 1.04) * stain[q]
            for f in o.data.polygons: paint += [min(1, c * tint(q)) for q in f.vertices for c in spec['skin']]
            o.data.vertex_colors.new('paint').data.foreach_set('color', paint); o.data.materials[0].use_vertex_color_paint = True
            for f in o.data.polygons: f.use_smooth = True
            _, tubes, _ = tube([(i, 0, 0) for i in range(4)], [.1] * 4, sides=6, rough=0); self.bones.append([self.add('finger', 24, tubes, spec['bone']) for _ in range(len(self.TIPS) + 3)])

    def fall(self, go, phase, wind=1, steps=6):
        size = self.spec['size']; limp = getattr(beast, 'limp', 0); root, across, front, _, up = beast.shoulders(); beats = self.spec.get('beats', 1); up = up.lerp(Vector((0, 0, 1)), limp).normalized(); wide = self.spec.get('apart', .13); mix = lambda a, b: [x + (y - x) * limp for x, y in zip(a, b)]
        beat = lambda late: math.sin(2 * math.pi * beats * phase - late + .5 * math.sin(2 * math.pi * beats * phase - late))
        for k, side in enumerate((1, -1)):
            def spot(p):
                a = math.radians(self.spec.get('rest', 4) + self.spec.get('beat', 16) * wind * beat(.8 * p[0])) * (1 - limp); out = across * side; q = root - up * .1 * size * (1 - limp) + out * wide * size + (out * math.cos(a) + up * math.sin(a)) * p[0] * size + (up * math.cos(a) - out * math.sin(a) * .5) * p[1] * size - front * p[2] * size
                if limp: q.z = q.z + (max(.02 + p[1] * .6 * size, .02) - q.z) * limp * min(1, p[0] * 2)
                q.z = max(q.z, .02); return q
            elbow, wrist, flank = [spot(mix(p, self.FALLEN[n])) for p, n in ((self.ELBOW, 'elbow'), (self.WRIST, 'wrist'), (self.FLANK, 'flank'))]; tips = [spot(mix(p, q)) for p, q in zip(self.TIPS, self.FALLEN['tips'])]; base = spot((0, 0, 0)); ends = tips + [flank]; points = []
            for a, b in zip(ends, ends[1:]):
                face = (a - wrist).cross(b - wrist).normalized() * side
                for r in range(self.RINGS + 1):
                    for i in range(self.STEPS + 1):
                        t, u = i / float(self.STEPS), r / float(self.RINGS); arch = math.sin(math.pi * t); edge = a.lerp(b, t); edge = wrist + (edge - wrist) * (1 - self.CUT * arch); points.append(wrist.lerp(edge, u) + face * .07 * size * arch * u * (1 - .7 * limp))
            points.append(base)
            for v, p in zip(self.skins[k].data.vertices, points): v.co = p
            self.skins[k].data.update(); paths = [[wrist.lerp(p, t) + up * .05 * size * math.sin(math.pi * t) * (1 - limp) for t in (0, .33, .68, 1)] for p in tips] + [[base.lerp(elbow, t) for t in (0, .33, .68, 1)], [elbow.lerp(wrist, t) for t in (0, .33, .68, 1)], [wrist + (wrist - elbow) * t + front * .1 * t * size for t in (0, .1, .22, .34)]]
            thick = [(.032, .026, .018, .006)] * len(tips) + [(.075, .06, .048, .042), (.046, .04, .036, .034), (.03, .025, .016, .004)]
            for path, wide_, o in zip(paths, thick, self.bones[k]):
                ring, _, _ = tube(path, [w * size for w in wide_], sides=6, rough=0)
                for v, p in zip(o.data.vertices, ring): v.co = p
                o.data.update()


class Drift(Beast):
    """A small thing with no bones that hangs in the air: it bobs, tips and darts whole. Its wings are apart. `path` in a move: [[frame, height, how far the nose points down in degrees, roll], ...].
    `trail` is what hangs from it, and sways: [how much of it is behind, how much below, where it begins from 0 in the middle to 1 at the end, how far it swings]. `throb` is how much it swells with each beat, `crumple` how tall what is left of it is once dead."""
    def __init__(self, spec):
        self.spec = spec; d = np.load(ART + '/' + spec['drift']); v = d['v'].astype(float); low, high = v.min(0), v.max(0); long = (high - low).max()
        # The drawing is a side view looking left: its x is the length. The figure looks along -y.
        self.rest = np.c_[-(v[:, 1] - (low[1] + high[1]) / 2), v[:, 0] - (low[0] + high[0]) / 2, v[:, 2] - (low[2] + high[2]) / 2] * spec['size'] / long
        self.objects = [painted('drift', self.rest, d, spec)]; self.turn = Matrix()

    def pose(self, move, k):
        m = FIG['moves'][move]; path = m['path']; high, tip, roll = [float(np.interp(k, [q[0] for q in path], [q[i] for q in path])) for i in (1, 2, 3)]
        turn = Matrix.Rotation(math.radians(tip), 4, 'X') * Matrix.Rotation(math.radians(roll), 4, 'Y'); self.limp = 0
        if move == 'death':  # However it falls, it ends on the floor and not in it.
            u = self.limp = curve(k, (3, 0), (9, 1)); turn = Matrix.Scale(1 + (self.spec.get('crumple', 1) - 1) * u, 4, (0, 0, 1)) * turn; lies = max(0, high - path[-1][1]) - self.rest.dot(np.array(turn)[:3, :3].T)[:, 2].min(); high += (lies - high) * u
        self.turn = Matrix.Translation((0, 0, high + .04 * math.sin(2 * math.pi * self.round(k, m)) * (high > .3) * (1 - self.limp))) * turn
        self.objects[0].matrix_world = self.turn; self.hang(k, m); S.update(); self.head = self.turn * Vector((0, -.3 * self.spec['size'], .1 * self.spec['size'])); self.paws = [self.turn * Vector((0, 0, 0))] * 2
        keys = m.get('go'); return 0 if not keys else float(np.interp(k, [q[0] for q in keys], [q[1] for q in keys]))

    @staticmethod
    def round(k, m): return k * max(1, round(m['frames'] / 14.)) / float(m['frames']) if m.get('loop') else k / 14.  # A loop ends where it began.

    def hang(self, k, m):
        trail, throb = self.spec.get('trail'), self.spec.get('throb', 0)
        if not trail and not throb: return
        v, t = self.rest.copy(), 2 * math.pi * self.round(k, m); S_ = self.spec['size']
        if throb and not self.limp: v *= 1 + throb * max(0, math.sin(2 * t)) ** 3 + .6 * throb * max(0, math.sin(2 * t - 1.1)) ** 3
        if trail:
            back, down, begins, much = trail; much *= 1 - self.limp; big = np.abs(self.rest).max(0); u = np.clip((back * v[:, 1] / big[1] - down * v[:, 2] / big[2] - begins) / (1.02 - begins), 0, 1.3); u *= u; late = 3.2 * u + 1.5 * np.sign(v[:, 0])
            v[:, 0] += much * S_ * u * np.sin(t - late); v[:, 1] += much * S_ * u * (.5 * np.sin(t - late - 1) + (.9 if m is FIG['moves'].get('run') else 0)); v[:, 2] += .35 * much * S_ * u * np.sin(t - late - 2)
        me = self.objects[0].data; me.vertices.foreach_set('co', v.ravel()); me.update()

    def shoulders(self):
        r = self.turn.to_3x3(); x, y, z = self.spec.get('wings_at', [0, -.05, .2]); size = self.spec['size']; return self.turn * Vector((x * size, y * size, z * size)), r * Vector((-1, 0, 0)), r * Vector((0, -1, 0)), r * Vector((0, 0, 1)), r * Vector((0, 0, 1))
