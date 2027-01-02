# Part of render.py: an animal from a .glb file. Blender 2.79 can't read those, so this does it with numpy.
import struct
import numpy as np


def painted(name, points, d, spec):
    """A body in one piece with its color on its points."""
    me = bpy.data.meshes.new(name); me.from_pydata(points.tolist(), [], d['f'].tolist()); me.update(); o = bpy.data.objects.new(name, me); S.objects.link(o); o.layers = [True] * 20
    for q in me.polygons: q.use_smooth = True
    me.vertex_colors.new('paint').data.foreach_set('color', np.clip(tone(d['color'][d['f'].ravel()], spec), 0, 1).astype('float32').ravel())
    m = bpy.data.materials.new('coat'); m.use_vertex_color_paint = True; m.diffuse_intensity = 1; m.specular_intensity = spec.get('shine', .05); me.materials.append(m); return o


class Beast:
    TYPE = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
    WIDE = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

    def __init__(self, spec):
        raw = open(ART + '/../' + spec['glb'], 'rb').read(); size = struct.unpack('<I', raw[12:16])[0]
        self.j = json.loads(raw[20:20 + size].decode()); self.bin = raw[28 + size:]; self.spec = spec; j = self.j
        self.clips = {a['name'].split('|')[-1]: [(c['target']['node'], c['target']['path'], self.read(a['samplers'][c['sampler']]['input'])[:, 0], self.read(a['samplers'][c['sampler']]['output'])) for c in a['channels'] if 'node' in c['target']] for a in j['animations']}
        self.up = {kid: i for i, n in enumerate(j['nodes']) for kid in n.get('children', [])}
        skin = j['skins'][0]; self.joints = skin['joints']; self.bind = self.read(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
        self.parts, self.objects = [], []
        if 'body' in spec: return self.wear(spec)
        for n, p in enumerate(j['meshes'][0]['primitives']):
            a = {k: self.read(v) for k, v in p['attributes'].items()}; tri = self.read(p['indices']).reshape(-1, 3).astype(int)
            seen_at, first, back = {}, [], []
            for i, key in enumerate(map(tuple, np.round(a['POSITION'], 7))):
                if key not in seen_at: seen_at[key] = len(first); first.append(i)
                back.append(seen_at[key])
            first, back = np.array(first), np.array(back)
            self.parts.append((a['POSITION'][first], a['JOINTS_0'][first].astype(int), a['WEIGHTS_0'][first])); faces = [f for f in back[tri].tolist() if len(set(f)) == 3]
            me = bpy.data.meshes.new('beast'); me.from_pydata([(0, 0, 0)] * len(first), [], faces); me.update()
            o = bpy.data.objects.new('beast', me); S.objects.link(o); o.layers = [True] * 20
            for q in me.polygons: q.use_smooth = True
            me.materials.append(self.coat(spec['coats'][n])); o.modifiers.new('s', 'SUBSURF').render_levels = 1
            if spec['coats'][n].get('shag'):
                t = bpy.data.textures.new('shag', 'CLOUDS'); t.noise_scale = .07; t.noise_depth = 2; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = spec['coats'][n]['shag']; d.mid_level = .5
            self.objects.append(o)

    def wear(self, spec):
        """Another animal's body on this skeleton, from `fitbeast.py`. Its color is on its points."""
        d = np.load(ART + '/' + spec['body']); o = painted('beast', d['v'], d, spec)
        self.own = {n: d[n] for n in ('v', 'bones', 'weights', 'start', 'tip', 'joints', 'parent', 'hip')}; self.objects.append(o); self.ready()

    def coat(self, c):
        m = bpy.data.materials.new('coat'); m.diffuse_color = c['color']; m.specular_intensity = c.get('shine', .04); m.diffuse_intensity = 1; m.emit = c.get('glow', 0)
        for col, scale, much in c.get('patches', []):
            t = bpy.data.textures.new('patch', 'CLOUDS'); t.noise_scale = scale; t.noise_depth = 2; t.contrast = 2.6; s = m.texture_slots.add(); s.texture = t; s.texture_coords = 'ORCO'; s.color = col; s.diffuse_color_factor = much; s.use_rgb_to_intensity = True
        return m

    def read(self, i):
        a = self.j['accessors'][i]; v = self.j['bufferViews'][a['bufferView']]; n = self.WIDE[a['type']]; kind = np.dtype(self.TYPE[a['componentType']]); start = v.get('byteOffset', 0) + a.get('byteOffset', 0); step = v.get('byteStride', n * kind.itemsize)
        return np.ndarray((a['count'], n), kind, self.bin, start, (step, kind.itemsize)).astype(np.float64)

    def world(self, clip, t):
        local = [{'translation': np.array(n.get('translation', [0, 0, 0]), float), 'rotation': np.array(n.get('rotation', [0, 0, 0, 1]), float), 'scale': np.array(n.get('scale', [1, 1, 1]), float)} for n in self.j['nodes']]
        for node, path, times, values in self.clips[clip]:
            k = int(np.clip(np.searchsorted(times, t) - 1, 0, len(times) - 2)) if len(times) > 1 else 0
            if len(times) == 1: local[node][path] = values[0]; continue
            u = np.clip((t - times[k]) / (times[k + 1] - times[k]), 0, 1); a, b = values[k], values[k + 1]
            if path == 'rotation' and a.dot(b) < 0: b = -b
            v = a + (b - a) * u; local[node][path] = v / np.linalg.norm(v) if path == 'rotation' else v
        done = {}
        def full(i):
            if i in done: return done[i]
            p = local[i]; x, y, z, w = p['rotation']; m = np.eye(4)
            m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * p['scale']
            m[:3, 3] = p['translation']; done[i] = full(self.up[i]).dot(m) if i in self.up else m; return done[i]
        return full

    def ready(self):
        """A tail hangs or curls as it was drawn. To swing like the wolf's it starts from where the wolf's is. `wag` under 1 is for a heavy one, that swings less."""
        o = self.own; self.rest = None; self.bend = {}; self.names = [self.j['nodes'][self.joints[j]].get('name') for j in o['joints']]; self.lay = np.array([np.eye(3)] * len(self.names)); home = lambda n: np.linalg.inv(self.bind[next(i for i, j in enumerate(self.joints) if self.j['nodes'][j].get('name') == n)])[:3, 3]
        self.tail = [self.names.index(n) for n in ('Tail2', 'Tail4', 'Tail6', 'Tail8') if n in self.names]; self.loose = sum([(o['weights'] * (o['bones'] == i)).sum(1) for i in self.tail], np.zeros(len(o['v']))) > .02
        for i, n, then in zip(self.tail, ('Tail2', 'Tail4', 'Tail6', 'Tail7'), ('Tail4', 'Tail6', 'Tail8', 'Tail8')):
            a, b = [q / np.linalg.norm(q) for q in (o['tip'][i] - o['start'][i], home(then) - home(n))]; self.lay[i] = self.swing(a, b, 1.3)  # Further than that, a curl would be wrung.

    @staticmethod
    def swing(a, b, most=math.pi):
        """The turn that takes one direction to another, or as far as `most`."""
        k = np.cross(a, b); s = np.linalg.norm(k)
        if s < 1e-6: return np.eye(3)
        t = min(most, math.atan2(s, a.dot(b))); x, y, z = k / s; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K.dot(K)

    def turned(self, full):
        """The animal's own bones, each turned as the wolf's is now. As high over the floor as the wolf is, and never under it."""
        o = self.own; m = [full(self.joints[j]).dot(self.bind[j]) for j in o['joints']]; big = np.linalg.det(m[0][:3, :3]) ** (1 / 3.); turn = np.array([q[:3, :3] / np.linalg.det(q[:3, :3]) ** (1 / 3.) for q in m]); at = np.zeros((len(m), 3)); back = turn[self.names.index('Back')]
        for i in self.tail: s, u, t = np.linalg.svd(back + (turn[i] - back) * self.spec.get('wag', 1)); turn[i] = s.dot(t)
        nod = {}  # What a move adds to the wolf's: a neck that rears and comes down. Whatever hangs from a bone goes with it.
        for i in sorted(range(len(m)), key=self.deep):
            if self.names[i].startswith(('Torso', 'Neck')): a = math.radians(self.bend.get(self.names[i], 0)); q = nod.get(o['parent'][i], np.eye(3)).dot([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); nod[i] = q; turn[i] = q.dot(turn[i])
        turn = np.array([q.dot(c) for q, c in zip(turn, self.lay)]) * big
        def place(i): q = o['parent'][i]; at[i] = m[i].dot(np.r_[o['hip'], 1])[:3] if q < 0 else at[q] + turn[q].dot(o['start'][i] - o['start'][q])
        order = sorted(range(len(m)), key=self.deep)
        for i in order: place(i)
        def skin(v, who):
            v[who] = 0
            for n in range(o['bones'].shape[1]): b = o['bones'][who, n]; v[who] += o['weights'][who, n, None] * (at[b] + np.einsum('vij,vj->vi', turn[b], o['v'][who] - o['start'][b]))
        v = np.zeros_like(o['v'], dtype=float); skin(v, np.ones(len(v), bool)); low = min(full(i)[1, 3] for i, n in enumerate(self.j['nodes']) if n.get('name') in ('FF.L', 'FF.R', 'FFB.L', 'FFB.R', 'Head', 'Torso', 'Tail1'))
        if self.rest is None: self.rest = low
        floor = v[~self.loose, 1].min(); up = np.array([0, max(0, low - self.rest) - floor, 0])
        # A long tail lies on the floor instead of going through it, or of lifting the whole animal.
        for i in self.tail:
            place(i); way = turn[i].dot(o['tip'][i] - o['start'][i]); long = np.linalg.norm(way); mine = self.loose & (o['bones'][:, 0] == i); thick = .5 * np.ptp(o['v'][mine][:, 0]) * big if mine.any() else 0; want = (-up[1] + thick - at[i, 1]) / long
            if way[1] / long < want: flat = np.array([way[0], 0, way[2]]); flat /= np.linalg.norm(flat); h = np.clip(want, -1, .5); turn[i] = self.swing(way / long, flat * math.sqrt(1 - h * h) + [0, h, 0]).dot(turn[i])
        if self.tail: skin(v, self.loose)
        up[1] = max(up[1], -v[:, 1].min()); self.turns, self.at = turn / big, at + up; self.tips = self.at + np.einsum('vij,vj->vi', turn, o['tip'] - o['start']); return v + up

    def deep(self, i):
        q = self.own['parent'][i]; return 0 if q < 0 else 1 + self.deep(q)

    def shoulders(self):
        """Where wings grow, on top of the back, and which way is which there."""
        size = self.spec['size']; own = lambda p: Vector((p[0] * size, -p[2] * size, p[1] * size)); names = self.names; chest, back, neck = [names.index(n) for n in ('Torso2', 'Back', 'Neck1')]
        front = (own(self.at[chest]) - own(self.at[back])).normalized(); across = front.cross(Vector((0, 0, 1))).normalized(); up = across.cross(front); return own(self.at[chest]).lerp(own(self.at[neck]), .6) + up * self.spec.get('withers', .22) * size, across, front, up, up

    def pose(self, move, k):
        m = FIG['moves'][move]; clip = m['clip']; self.limp = curve(k, (3, 0), (10, 1)) if move == 'death' else 0; self.bend = {n: curve(k, *keys) for n, keys in m.get('bend', {}).items()}; long = max(c[2][-1] for c in self.clips[clip]); a, b = m.get('part', [0, 1]); full = self.world(clip, long * (a + (b - a) * k / float(m['frames'])))
        bones = np.array([full(j).dot(self.bind[i]) for i, j in enumerate(self.joints)]); size = self.spec['size']
        own = hasattr(self, 'own')
        for i, o in enumerate(self.objects):
            if own: v = self.turned(full)
            else: pos, who, much = self.parts[i]; p = np.c_[pos, np.ones(len(pos))]; v = (np.einsum('vkij,vj->vki', bones[who], p) * much[..., None]).sum(1)[:, :3]
            # The file has y up; Blender has z up. The figure looks along -y, like the others.
            for vert, (x, y, z) in zip(o.data.vertices, v): vert.co = (x * size, -z * size, y * size)
            o.data.update()
        def joint(name): x, y, z, _ = full(next(i for i, n in enumerate(self.j['nodes']) if n.get('name') == name)).dot([0, 0, 0, 1]); return Vector((x * size, -z * size, y * size))
        self.head = joint('Head'); self.paws = [joint(n) for n in ('FF.L', 'FF.R', 'FFB.L', 'FFB.R')]
        if own:
            names = self.names; there = lambda n: Vector((self.tips[names.index(n)] * [size, size, size])[[0, 2, 1]]) * 1; flip = lambda q: Vector((q.x, -q.y, q.z))
            self.head = flip((there('Neck1') + there('Neck3')) / 2); self.paws = [flip(there(n)) for n in ('FF.L', 'FF.R', 'FFB.L', 'FFB.R')]
        keys = m.get('go'); return 0 if not keys else float(np.interp(k, [q[0] for q in keys], [q[1] for q in keys]))
