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
        size = self.spec.get('size', .8); self.x = True; up = Vector((0, 0, 1))
        if beast: root, across, front, lean, up = beast.shoulders()
        else:
            L, R = at('Upperarm.Left').copy(), at('Upperarm.Right').copy(); across = R - L; across.z = 0; across.normalize(); front = up.cross(across)
            lean = at('Back', True) - at('Back'); lean.normalize(); root = (L + R) / 2 - front * self.spec.get('back', .16) - lean * .12
        # Down fast, up slowly, and the tips come after.
        beat = lambda late: math.sin(2 * math.pi * self.spec.get('beats', 1) * phase - late + .5 * math.sin(2 * math.pi * self.spec.get('beats', 1) * phase - late))
        for k, side in enumerate((1, -1)):
            def spot(u, w):
                a = math.radians(self.spec.get('rest', 14) + self.spec.get('beat', 34) * wind * beat(.7 * u)); out = across * side * math.cos(a) + up * math.sin(a)
                return root + (out * u + (lean * math.cos(a) - across * side * math.sin(a) * .5) * w - front * (.42 * u + .1 * abs(w))) * size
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


class Drift(Beast):
    """A small thing with no bones that hangs in the air: it bobs, tips and darts whole. Its wings are apart. `path` in a move: [[frame, height, how far the nose points down in degrees, roll], ...]."""
    def __init__(self, spec):
        self.spec = spec; d = np.load(ART + '/' + spec['drift']); v = d['v'].astype(float); low, high = v.min(0), v.max(0); long = (high - low).max()
        # The drawing is a side view looking left: its x is the length. The figure looks along -y.
        self.rest = np.c_[-(v[:, 1] - (low[1] + high[1]) / 2), v[:, 0] - (low[0] + high[0]) / 2, v[:, 2] - (low[2] + high[2]) / 2] * spec['size'] / long
        me = bpy.data.meshes.new('drift'); me.from_pydata(self.rest.tolist(), [], d['f'].tolist()); me.update(); o = bpy.data.objects.new('drift', me); S.objects.link(o); o.layers = [True] * 20
        for q in me.polygons: q.use_smooth = True
        me.vertex_colors.new('paint').data.foreach_set('color', np.clip(d['color'][d['f'].ravel()] * spec.get('light', 1), 0, 1).astype('float32').ravel())
        m = bpy.data.materials.new('coat'); m.use_vertex_color_paint = True; m.diffuse_intensity = 1; m.specular_intensity = spec.get('shine', .05); me.materials.append(m); self.objects = [o]; self.turn = Matrix()

    def pose(self, move, k):
        m = FIG['moves'][move]; path = m['path']; high, tip, roll = [float(np.interp(k, [q[0] for q in path], [q[i] for q in path])) for i in (1, 2, 3)]
        self.turn = Matrix.Translation((0, 0, high + .04 * math.sin(2 * math.pi * k / 14.) * (high > .3))) * Matrix.Rotation(math.radians(tip), 4, 'X') * Matrix.Rotation(math.radians(roll), 4, 'Y')
        self.objects[0].matrix_world = self.turn; S.update(); self.head = self.turn * Vector((0, -.3 * self.spec['size'], .1 * self.spec['size'])); self.paws = [self.turn * Vector((0, 0, 0))] * 2
        keys = m.get('go'); return 0 if not keys else float(np.interp(k, [q[0] for q in keys], [q[1] for q in keys]))

    def shoulders(self):
        r = self.turn.to_3x3(); x, y, z = self.spec.get('wings_at', [0, -.05, .2]); size = self.spec['size']; return self.turn * Vector((x * size, y * size, z * size)), r * Vector((-1, 0, 0)), r * Vector((0, -1, 0)), r * Vector((0, 0, 1)), r * Vector((0, 0, 1))
