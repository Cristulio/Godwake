# Part of render.py: a cloth of 9 by 12 knots that hangs from the shoulders, falls over the legs and lags behind a charge.
class Cape:
    NX, NY = 9, 12

    def __init__(self, spec):
        nx, ny = self.NX, self.NY; self.long = spec['long']; self.x = None; self.front = None; random.seed(5)
        cut = [ny - 1 - int(abs(random.gauss(0, spec.get('torn', 1)))) for _ in range(nx - 1)]
        faces = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1) if j < max(4, cut[i])]
        me = bpy.data.meshes.new('cape'); me.from_pydata([(0, 0, 0)] * (nx * ny), [], faces); me.update()
        o = bpy.data.objects.new('cape', me); S.objects.link(o); o.layers = [True] * 20
        m = bpy.data.materials.new('cape'); m.diffuse_color = spec['color']; m.specular_intensity = .03; m.diffuse_intensity = 1; me.materials.append(m)
        for p in me.polygons: p.use_smooth = True
        o.modifiers.new('s', 'SUBSURF').render_levels = 1; self.objects = [o]

    def fall(self, go, phase, wind=1, steps=6):
        nx, ny, up = self.NX, self.NY, Vector((0, 0, 1))
        L, R = at('Upperarm.Left').copy(), at('Upperarm.Right').copy(); side = R - L; side.z = 0; side.normalize()
        # Where the body faces, not the shoulders: those twist with every swing.
        if self.front is None: self.front = up.cross(side)
        front = self.front; mid = (L + R) / 2; off = front * go * .55
        pins = [L.lerp(R, i / (nx - 1.) * .86 + .07) - front * (.13 + .05 * math.sin(math.pi * i / (nx - 1.))) + up * .05 + off for i in range(nx)]
        seg = self.long / (ny - 1)
        if self.x is None: self.x = [pins[i] - up * (seg * j) - front * .12 * j / (ny - 1) for j in range(ny) for i in range(nx)]; self.v = [p.copy() for p in self.x]
        x, v = self.x, self.v; gaps = [(pins[i + 1] - pins[i]).length for i in range(nx - 1)]; dt = 1 / 16. / steps
        body = [(at(n) + off, r) for n, r in (('Hip', .2), ('Thigh.Right', .19), ('Thigh.Left', .19), ('Shin.Right', .15), ('Shin.Left', .15), ('Foot.Right', .13), ('Foot.Left', .13), ('Back', .22), ('Upperarm.Right', .1), ('Upperarm.Left', .1))] + [((at('Back') + at('Back', True)) / 2 + off, .21)]
        for s in range(steps):
            for k in range(nx, nx * ny):
                j, i = divmod(k, nx); blow = -front * (8.2 + 3.2 * math.sin(2 * math.pi * (phase + s / steps / 14.) - j * .42 + i * .35)) + Vector((-front.y, front.x, 0)) * .9 * math.sin(4 * math.pi * phase - j * .5 + i)
                d = (x[k] - v[k]) * .94; d = d if d.length < .05 else d * (.05 / d.length); v[k] = x[k].copy(); x[k] = x[k] + d + (up * -8.5 + blow * wind) * dt * dt
            for _ in range(14):
                for i in range(nx): x[i] = pins[i].copy(); v[i] = x[i].copy()
                for j in range(ny):
                    for i in range(nx):
                        k = j * nx + i
                        if j:
                            d = x[k] - x[k - nx]; c = d * ((d.length - seg) / (d.length or 1e-6)); x[k] = x[k] - (c if j == 1 else c * .5)
                            if j > 1: x[k - nx] = x[k - nx] + c * .5
                        if i < nx - 1 and j:
                            d = x[k + 1] - x[k]; c = d * ((d.length - gaps[i] * (1 + .11 * j)) / (d.length or 1e-6) * .5); x[k] = x[k] + c; x[k + 1] = x[k + 1] - c
                for k in range(nx, nx * ny):
                    for q, r in body:
                        d = x[k] - q
                        if d.length < r: x[k] = q + d.normalized() * r
                    if x[k].z < .04: x[k].z = .04
                    back, room = (x[k] - off - mid).dot(front), .1 + .1 * (k // nx) / ny
                    if back > -room: x[k] = x[k] - front * (back + room)
        me = self.objects[0].data
        for k, vert in enumerate(me.vertices): vert.co = x[k] - off
        me.update()
