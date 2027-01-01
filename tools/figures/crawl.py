# Part of render.py: whoever has more than four legs, alone or under half a person. Nobody recorded moves for these, so they are worked out here:
# each move says where the body and every foot are, and the legs bend to reach. Bodies come from `rigspider.py`.
def curve(k, *keys):
    """A value that goes from key to key, slow at both ends."""
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if k <= b: u = np.clip((k - a) / float(b - a), 0, 1); return x + (y - x) * u * u * (3 - 2 * u)
    return keys[-1][1]


def spun(pitch=0, roll=0, yaw=0):
    """Nose down, towards its left, and turning to its left, in degrees. It looks along -y."""
    p, r, y = [math.radians(q) for q in (pitch, roll, yaw)]; c, s = math.cos, math.sin
    return np.array([[c(y), -s(y), 0], [s(y), c(y), 0], [0, 0, 1]]).dot([[c(r), 0, s(r)], [0, 1, 0], [-s(r), 0, c(r)]]).dot([[1, 0, 0], [0, c(p), -s(p)], [0, s(p), c(p)]])


def frame(way, side): way = way / np.linalg.norm(way); side = side - way * side.dot(way); side = side / np.linalg.norm(side); return np.stack([way, np.cross(side, way), side], 1)


class Crawler(Beast):
    def __init__(self, spec):
        d = np.load(ART + '/' + spec['crawl']); self.load(spec, d); self.objects = [painted('crawler', self.v, d, spec)]

    def load(self, spec, d):
        n = spec['size']; self.spec = spec; self.size = n; turn = lambda q: np.asarray(q, float)[..., [0, 2, 1]] * n
        self.v, self.start, self.tip, self.parent, self.names = turn(d['v']), turn(d['start']), turn(d['tip']), d['parent'], [str(q) for q in d['names']]; self.bones, self.weights = d['bones'], d['weights']; self.half = 'waist' in self.names
        self.legs = []
        for i, q in enumerate(self.names):
            if q.startswith('femur'): self.legs.append((i, i + 1, i + 2))
        # Every second leg of a side steps while the others stand, and the other side does it the other way round.
        self.beat, self.rank = np.zeros(len(self.legs)), np.zeros(len(self.legs), int)
        for side in (1, -1):
            mine = sorted((j for j, q in enumerate(self.legs) if self.tip[q[2], 0] * side > 0), key=lambda j: self.tip[self.legs[j][2], 1])
            for r, j in enumerate(mine): self.rank[j] = r; self.beat[j] = ((r + (side < 0)) % 2) * .5
        self.sole = np.array([self.tip[q[2]] for q in self.legs]); soft = lambda *names: (self.weights * np.array([q.startswith(names) for q in self.names])[self.bones]).sum(1) < .2; self.stiff, self.firm = soft('palp'), soft('palp', 'belly'); self.belly = self.v[(self.weights * (self.bones < 2)).sum(1) > .8, 2].min()

    def act(self, move, k):
        """What the body does (slide, lift, pitch, roll, yaw), the turns of its other bones, where every foot is in the room, how far each leg is folded under the body, and if it may leave the floor."""
        n = float(FIG['moves'][move]['frames']); t = k / n; S = self.size; wave = lambda times=1, late=0: math.sin(2 * math.pi * times * t - late); feet = self.sole.copy(); fold = np.zeros(len(feet)); front, second = self.rank == 0, self.rank == 1; out = np.sign(feet[:, 0]); b = dict(slide=0, lift=0, pitch=0, roll=0, yaw=0, falls=False); j = {}; feel = lambda a: [j.__setitem__(q, (a * (1 if i % 2 else -1) if move == 'idle' else a, 0, 0)) for i, q in enumerate(x for x in self.names if x.startswith('palp'))]
        arm = lambda pitch, wide=0, bend=0, hand=0: [j.update({'upper.' + s: (pitch, wide * w, 0), 'fore.' + s: (bend, 0, 0), 'hand.' + s: (hand, 0, 0)}) for s, w in (('L', 1), ('R', -1))]
        if move == 'idle':
            b.update(lift=.012 * S * wave(), pitch=1.2 * wave(1, .9), yaw=1.4 * wave(1, .5)); j.update(belly=(3.5 * wave(1, 1.2), 0, 1.5 * wave(1, .4)), waist=(1.6 * wave(1, .4), 0, 1.5 * wave(1, 1)), chest=(-2 * wave(1, .9), 0, 2 * wave(1, .6)), head=(-1.5 * wave(1, 1.5), 0, 7 * wave(1, 1.1))); arm(3 * wave(1, 1.3), 2 * wave(1, .8), 4 * wave(1, 1.8)); feel(9 * wave(2))
            # It can't keep all its feet still: first one of the front ones feels the floor ahead, then the other.
            for side, begins in ((1, .1), (-1, .58)): u = math.sin(math.pi * np.clip((t - begins) / .3, 0, 1)); who = front & (out == side); feet[who, 2] += .08 * S * u; feet[who, 1] -= .035 * S * u
        elif move == 'run':
            stride, high = .2 * S, .075 * S; b.update(lift=.01 * S * (wave(2, .6) - .6), pitch=3, yaw=2.5 * wave(), roll=1.5 * wave(1, .8)); j.update(belly=(3 * wave(2, 1), 0, -5 * wave(1, .5)), waist=(9 + 2 * wave(2, .8), 0, -4 * wave()), chest=(3, 0, 3 * wave(1, .5)), head=(-8, 0, 0)); arm(-14 + 9 * wave(1, .4), 6, -18 + 6 * wave(1, .9)); feel(8 * wave(2))
            for i, late in enumerate(self.beat):
                u = (t + late) % 1
                if u < .5: feet[i, 1] += (2 * u - .5) * stride
                else: w = 2 * u - 1; feet[i, 1] += (.5 - w * w * (3 - 2 * w)) * stride; feet[i, 2] += high * math.sin(math.pi * w)
        elif move in ('attack', 'cast'):
            bite = move == 'attack'; last = n
            if bite: rear = curve(k, (0, 0), (4.5, 1), (6, 1), (8.4, 0)); hit = curve(k, (6.2, 0), (8.6, 1), (11.5, 1), (16, 0)); hop = math.sin(math.pi * np.clip((k - 5.8) / 3., 0, 1)) + .6 * math.sin(math.pi * np.clip((k - 12.) / 4.5, 0, 1))
            else: rear = curve(k, (0, 0), (7, 1), (11.6, 1.06), (13.2, 0)); hit = curve(k, (11.8, 0), (13.4, 1), (15.5, 1), (20, 0)); hop = 0
            b.update(slide=(.07 * rear - .07 * hit) * S, lift=(.05 * rear - .025 * hit + .09 * hop) * S, pitch=-17 * rear + 12 * hit); j['belly'] = ((8 * rear - 6 * hit) if bite else (38 * rear - 10 * hit + 3 * rear * wave(6)), 0, 0); feel(-25 * rear + 20 * hit)
            j.update(waist=(-14 * rear + (30 if not bite or 'upper.L' in self.names else 40) * hit, 0, 0), chest=(-8 * rear + 10 * hit, 0, 0), head=(10 * rear - 34 * hit, 0, 0)); arm(-105 * rear - 52 * hit, 16 * rear - 6 * hit, -38 * rear - 8 * hit, -10 * rear)
            for who, much in ((front, 1), (second, .55 if bite else .2)):
                feet[who, 2] += .3 * S * rear * much; feet[who, 1] -= (.02 * rear + .13 * hit) * S * much; feet[who, 0] *= 1 - .22 * hit * much
            feet[:, 2] += .1 * S * hop; feet[:, :2] *= 1 - .1 * min(1, hop)
        elif move == 'hurt':
            u = curve(k, (0, 0), (1.8, 1), (4, .8), (n, 0)); b.update(slide=.06 * S * u, lift=-.02 * S * u, pitch=-11 * u, roll=8 * u, yaw=-5 * u); j.update(belly=(-10 * u, 0, 6 * u), waist=(-16 * u, 9 * u, 8 * u), chest=(-6 * u, 4 * u, 0), head=(14 * u, 8 * u, -12 * u)); arm(-46 * u, 14 * u, -40 * u); feel(-30 * u); feet[front, 2] += .17 * S * u; feet[front, 0] *= 1 - .3 * u; feet[second, 2] += .05 * S * u
        elif move == 'weak':
            shake = .5 * wave(5) + .4 * wave(3, 1); b.update(lift=(-.05 + .008 * wave()) * S, pitch=6 + 1.5 * wave(1, .8) + .4 * shake, roll=4 + shake); j.update(belly=(-7 + 2 * wave(1, 1.1), 0, 0), waist=(20 + 3 * wave(1, .6), 5, 0), chest=(9 + 2 * wave(1, 1), 0, 0), head=(6 - 2 * wave(1, 1.5), 6, 0)); arm(-16 + 2 * wave(1, 1.2), -3, 8 + shake); feel(12 + 3 * shake); drag = front & (out > 0); feet[drag, 1] += .05 * S; feet[drag, 0] *= .8; feet[~front, :2] *= 1.05
        elif move == 'death' and not self.half:
            jolt = curve(k, (0, 0), (2, 1), (4, 0)); over = curve(k, (2.5, 0), (9.5, 1)); b.update(falls=.11 * S * math.sin(math.pi * np.clip((k - 2.5) / 7., 0, 1)) + .03 * S * math.sin(math.pi * np.clip((k - 9.5) / 2.5, 0, 1)), pitch=-14 * jolt + 5 * over, roll=168 * over + 7 * math.sin(math.pi * np.clip((k - 9.5) / 4., 0, 1)), slide=.05 * S * jolt); j['belly'] = (-9 * over, 0, 0); feel(40 * over)
            fold[:] = curve(k, (2, 0), (8, .78), (12, .82), (n, .9)); fold += [.1 * math.sin(k * 2.2 + 1.7 * i) * (11 < k < n - 2) for i in range(len(fold))]
        else:
            # It can't roll over with half a person on top: the legs give way, the belly hits the floor and the person falls over it.
            jolt = curve(k, (0, 0), (2, 1), (5, 0)); sink = curve(k, (2.5, 0), (7, 1)) - .12 * math.sin(math.pi * np.clip((k - 7) / 2.5, 0, 1)); drop = curve(k, (4, 0), (7, .2), (11, 1)); knock = math.sin(math.pi * np.clip((k - 11) / 2.5, 0, 1)); b.update(lift=-self.belly * sink, pitch=-10 * jolt + 4 * sink, roll=7 * sink, slide=.05 * S * jolt)
            j.update(belly=(-5 * sink, 0, 9 * sink), waist=(-22 * jolt + 58 * drop - 5 * knock, -8 * jolt + 12 * drop, 14 * drop), chest=(-8 * jolt + 22 * drop - 3 * knock, 8 * drop, 0), head=(18 * jolt + 12 * drop + 8 * knock, 14 * drop, 10 * drop)); arm(-60 * jolt - 48 * drop, 18 * jolt + 12 * drop, -30 * jolt + 10 * drop)
            for i, much in enumerate((.72, 1.06, .84, .66, 1.1, .78, .95, .7, 1.04, .8)[:len(feet)]): feet[i, :2] *= 1 + (much - 1) * sink
        return b, j, feet, np.clip(fold, 0, 1)

    def bent(self, move, k):
        b, j, feet, fold = self.act(move, k); m = len(self.names); turn = np.zeros((m, 3, 3)); at = np.zeros((m, 3)); S = self.size; falls = b['falls'] is not False
        turn[0] = spun(b['pitch'], b['roll'], b['yaw']); hang = self.start[0] * [1, 1, 0] + [0, 0, np.mean([self.start[q[0], 2] for q in self.legs])]; at[0] = hang + [0, b['slide'], b['lift'] + (0 if falls or move == 'weak' else max(0, .03 * S - self.belly))] + turn[0].dot(self.start[0] - hang)
        for i in range(1, m):
            if self.names[i].startswith(('femur', 'shin', 'foot')): continue
            q = self.parent[i]; at[i] = at[q] + turn[q].dot(self.start[i] - self.start[q]); turn[i] = turn[q].dot(spun(*j.get(self.names[i], (0, 0, 0))))
        up = turn[0][:, 2]
        for (a, c, e), goal, u in zip(self.legs, feet, fold):
            hip, knee, sole = self.start[a], self.start[c], self.tip[e]; here = at[0] + turn[0].dot(hip - self.start[0]); reach = sole - hip; pole = knee - hip; pole = pole - reach * pole.dot(reach) / reach.dot(reach); pole /= np.linalg.norm(pole)
            # Folded, the knees stick out and the feet meet under the belly.
            away = (hip - self.start[0]) * [1, 1, 0]; away /= np.linalg.norm(away); under = at[0] + turn[0].dot(away * .05 * S + [0, 0, -.2 * S]); goal = goal + (under - goal) * u; bend = turn[0].dot(pole * (1 - .95 * u) + away * .7 * u - [0, 0, .75 * u])
            long, low = np.linalg.norm(knee - hip), np.linalg.norm(sole - knee); way = goal - here; d = np.clip(np.linalg.norm(way), abs(long - low) + .02 * S, (long + low) * .999); way /= np.linalg.norm(way); bend = bend - way * bend.dot(way); bend /= np.linalg.norm(bend)
            x = (long * long - low * low + d * d) / (2 * d); joint = here + way * x + bend * math.sqrt(max(0, long * long - x * x)); side, was = np.cross(way, bend), np.cross(reach, pole)
            at[a], at[c] = here, joint; turn[a] = frame(joint - here, side).dot(frame(knee - hip, was).T); turn[c] = frame(here + way * d - joint, side).dot(frame(sole - knee, was).T); at[e] = joint + turn[c].dot(self.start[e] - knee)
            r = -.9 * u; s = side / np.linalg.norm(side); K = np.array([[0, -s[2], s[1]], [s[2], 0, -s[0]], [-s[1], s[0], 0]]); turn[e] = (np.eye(3) + math.sin(r) * K + (1 - math.cos(r)) * K.dot(K)).dot(turn[c])
        v = np.zeros_like(self.v)
        for n in range(self.bones.shape[1]): q = self.bones[:, n]; v += self.weights[:, n, None] * (at[q] + np.einsum('vij,vj->vi', turn[q], self.v - self.start[q]))
        deep = -v[self.stiff if falls else self.firm, 2].min(); u = min(1, fold.max() / .3) if falls else 0; shift = np.array([0, 0, max(0, deep) * (1 - u) + (deep + b['falls']) * u]); self.soles = [at[e] + turn[e].dot(self.tip[e] - self.start[e]) + shift for _, _, e in self.legs]; top = self.names.index('head') if self.half else 0; self.face = at[top] + turn[top].dot((self.tip[top] - self.start[top]) * (.5 if self.half else 1)) + shift; v += shift; v[:, 2] = np.maximum(v[:, 2], 0); return v

    def pose(self, move, k):
        v = self.bent(move, k); me = self.objects[0].data; me.vertices.foreach_set('co', v.ravel()); me.update(); self.head = Vector(self.face); self.paws = [Vector(q) for q in self.soles]
        keys = FIG['moves'][move].get('go'); return 0 if not keys else float(np.interp(k, [q[0] for q in keys], [q[1] for q in keys]))
