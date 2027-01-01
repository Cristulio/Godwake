# Part of render.py: a heap of flesh or jelly that never leaves the floor. It has no bones: the points themselves are squeezed, leaned and stretched, and what it gains in width it loses in height.
class Heap(Drift):
    def __init__(self, spec):
        Drift.__init__(self, spec); self.settle(np.load(ART + '/' + spec['drift']))

    def settle(self, d):
        v = self.rest; v[:, 2] -= v[:, 2].min(); self.tall = v[:, 2].max(); self.long = np.abs(v[:, :2]).max(0); self.h = v[:, 2] / self.tall; self.ahead = -v[:, 1] / self.long[1]; self.round = np.arctan2(v[:, 0] / self.long[0], -v[:, 1] / self.long[1])
        # Lumps of its own, so that no two sides move or fall alike.
        q = v / self.spec['size'] * 9; self.lump = np.sin(q[:, 0] * 1.3 + 1) * np.sin(q[:, 1] * 1.7 + 2) + .5 * np.sin(q[:, 0] * 2.9 - q[:, 1] * 2.3 + 4); self.hard = [(mine, d['hold'][mine, None]) for i in np.unique(d['bits']) if i for mine in [np.nonzero((d['bits'] == i) & (d['hold'] > 0))[0]]]

    def bent(self, move, k):
        n = float(FIG['moves'][move]['frames']); t = k / n; S = self.spec['size']; wave = lambda times=1, late=0: np.sin(2 * math.pi * times * t - late); maw = self.spec.get('maw', False); v = self.rest.copy(); h, ahead = self.h, self.ahead
        low, lean, tilt, arm, shiver, rear, roll, flat, slide = 1, 0, 0, 0, .012, 0, 0, 0, 0
        if move == 'idle': low = 1 + .035 * wave(); lean = .02 * wave(1, 1); rear = 2.5 * wave(1, .7); tilt = .015 * wave(1, .3); shiver = .02
        elif move == 'run': low = 1 - .075 * wave(1, -.4); lean = .1 + .09 * wave(1, .6); rear = 5 * wave(1, 1.1); shiver = .018
        elif move in ('attack', 'cast'):
            back = curve(k, (0, 0), (5, 1), (6.5, 1), (8.5, 0)); hit = curve(k, (6.5, 0), (8.8, 1), (11, 1), (n - 1, 0)); low = 1 - .2 * back + .12 * hit - .22 * math.exp(-((k - 11.5) / 1.6) ** 2); lean = -.16 * back + .34 * hit; arm = (0 if maw else .62) * hit ** 1.5 if move == 'attack' else 0; rear = 34 * back - 8 * hit; shiver = .012 + .035 * back + (.03 * back * math.sin(k * 2.6) if move == 'cast' else 0)
        elif move == 'hurt': u = curve(k, (0, 0), (1.5, 1), (4, .35), (n, 0)); low = 1 - .14 * u + .05 * math.sin(k * 1.9) * u; lean = -.24 * u; tilt = .1 * u; rear = 16 * u; shiver = .012 + .05 * u
        elif move == 'weak': low = .84 + .03 * wave(); lean = .05 + .02 * wave(1, .8); tilt = .05; rear = -3 + 2 * wave(1, .5); shiver = .016 + .006 * wave(5)
        elif move == 'death':
            jolt = curve(k, (0, 0), (2.5, 1), (5.5, 0)); flat = curve(k, (3.5, 0), (8, .8), (11, .94), (n, 1)) + .05 * math.sin(math.pi * np.clip((k - 8) / 3., 0, 1)); low = 1 + .14 * jolt; lean = -.12 * jolt + .1 * flat; rear = 26 * jolt * (1 - flat); shiver = .012 + .04 * jolt * (1 - flat); roll = (13 if maw else 0) * flat
        wide = low ** -.5; shape = 1 + shiver * np.sin(2 * math.pi * t * (1 if FIG['moves'][move].get('loop') else n / 14.) * (2 if move == 'weak' else 1) - 5 * h + 2 * self.lump) * np.clip(h * 3, 0, 1)
        if maw and rear:  # Its front end goes up and comes down on somebody.
            reach = np.clip((ahead - .05) / .75, 0, 1); a = np.radians(rear) * reach * reach * (3 - 2 * reach); y0, z0 = -.05 * self.long[1], .25 * self.tall; y, z = v[:, 1] - y0, v[:, 2] - z0; on = np.clip(h * 4, 0, 1); a = a * (.25 + .75 * on); v[:, 1], v[:, 2] = y0 + y * np.cos(a) + z * np.sin(a), z0 + z * np.cos(a) - y * np.sin(a)
        v[:, 0] *= wide * shape; v[:, 1] *= wide * shape; v[:, 2] *= low * (1 + (shape - 1) * .5)
        if arm:  # A limb of its own flesh that shoots out of the front, as far as the target, and goes back in.
            side, high = self.spec.get('limb', [0, .6]); g = np.exp(-(((self.round - side) / .4) ** 2 + ((h - high) / .22) ** 2) ** 1.5) * (ahead > 0); v[:, 1] -= arm * S * g; v[:, 2] += arm * S * g * g * curve(k, (7, .3), (9.6, -.12)); v[:, [0, 2]] += (v[g > .5][:, [0, 2]].mean(0) - v[:, [0, 2]]) * [.72, .5] * g[:, None] * min(1, arm * 2)
        v[:, 1] -= lean * self.tall * h ** 1.4 * (1 if not maw else .45); v[:, 0] += tilt * self.tall * h
        if move == 'run':  # Like a slug: the front goes ahead while the rear holds, then the rear catches up.
            step = .11 * S; share = np.clip(.5 + .5 * ahead, 0, 1); hold = lambda late: -math.cos(2 * math.pi * (t + late)); v[:, 1] += step * (share * hold(0) + (1 - share) * hold(.5)) * (1 - .35 * h); self.track = [np.array([0, step * (4 * ((t + late) % 1) - 1), 0 if (t + late) % 1 < .5 else .1]) for late in (0, .5)]
        else: self.track = [np.zeros(3)] * 2
        if flat:  # It gives way from the top and spreads, more on some sides than on others.
            left = self.spec.get('remains', .3); spread = 1 + flat * (.3 + .09 * self.lump) * (1 - .5 * h) * (1 if not maw else .4); v[:, 0] *= spread; v[:, 1] *= spread; z = v[:, 2] / self.tall; v[:, 2] = self.tall * (z * (1 - flat) + flat * left * z ** .72 * (1 + .16 * self.lump))
        if roll: a = math.radians(roll); v[:, 0], v[:, 2] = v[:, 0] * math.cos(a) + v[:, 2] * math.sin(a), v[:, 2] * math.cos(a) - v[:, 0] * math.sin(a)
        for mine, hold in self.hard: was = self.rest[mine]; v[mine] += (was + (v[mine] * hold).sum(0) / hold.sum() - (was * hold).sum(0) / hold.sum() - v[mine]) * hold; v[mine, 2] += max(0, -v[mine, 2].min())
        v[:, 2] = np.maximum(v[:, 2] - (v[:, 2].min() if roll else 0), 0); return v

    def pose(self, move, k):
        v = self.bent(move, k); me = self.objects[0].data; me.vertices.foreach_set('co', v.ravel()); me.update(); face = np.argmax(self.ahead * 1.2 + self.h * (self.ahead > 0)); self.head = Vector(v[face]); self.paws = [Vector(q) for q in self.track]
        keys = FIG['moves'][move].get('go'); return 0 if not keys else float(np.interp(k, [q[0] for q in keys], [q[1] for q in keys]))
