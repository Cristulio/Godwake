# Part of render.py. Somebody at ease: both arms hang, and what they hold points at the floor or stands on it.
HELD, LIFTED, GRIPS = {}, {}, {}


def let_go():
    """Everything back in the hands as it was made, for the moves that come after somebody stood at ease."""
    for o, was in GRIPS.values(): o.matrix_basis = was.copy()


def hang(side, way, much=.97):
    """One arm at ease. `way`: outward, forward and up, from the shoulder to the hand. `much`: 1 is a straight arm."""
    names = [n + '.' + side for n in ('Upperarm', 'Forearm', 'Hand')]; upper, fore, hand = [arm.pose.bones[n] for n in names]
    sign = -1 if side == 'Right' else 1; to = arm.matrix_world.inverted().to_3x3(); aim = lambda v: (to * Vector((sign * v[0], -v[1], v[2]))).normalized()
    shoulder, elbow = upper.head.copy(), fore.head.copy(); a, b = (elbow - shoulder).length, (hand.head - elbow).length; d = (a + b) * much; way = aim(way)
    along = (a * a - b * b + d * d) / (2 * d); back = aim((.35, -1, -.1)); out = back - way * back.dot(way)
    turn(names[0], shoulder, elbow, shoulder + way * along + out.normalized() * math.sqrt(max(0, a * a - along * along))); turn(names[1], fore.head.copy(), hand.head.copy(), shoulder + way * d)


def carry(piece, spec):
    """Turns what a hand holds without moving the hand. `point`: to the right, forward and up, for the far end of it. `floor`: it slides through the hand until it stands on the floor. `spin`: its good side to the player. `ahead`: that much further from the body."""
    objs = [o for o in parts[piece] if o.type == 'MESH' and (o.parent_bone or '').startswith(('Hand', 'Forearm')) and spec.get('of', '') in o.name.lower()]
    for o in objs:
        hand = arm.pose.bones[o.parent_bone]; hold = arm.matrix_world * hand.matrix
        if o.name not in HELD: HELD[o.name] = hold.inverted() * o.matrix_world; GRIPS[o.name] = o, o.matrix_basis.copy()
        here = hold * HELD[o.name]; grip = hold * Vector((0, hand.length * .6, 0)); ends = [here * v.co for v in o.data.vertices]; far = max(ends, key=lambda q: (q - grip).length); axis = (far - grip).normalized() * spec.get('sign', 1)
        side, front, up = spec['point']; up = LIFTED.get(o.name, up)
        while True:
            to = Vector((-side, -front, up)).normalized()
            move = Matrix.Translation(grip) * Matrix.Rotation(math.radians(spec.get('spin', 0)), 4, to) * axis.rotation_difference(to).to_matrix().to_4x4() * Matrix.Translation(-grip) * here; low = min((move * v.co).z for v in o.data.vertices)
            if spec.get('floor') or o.name in LIFTED or low > .06: break
            up += .04  # A long blade would go into the floor.
        LIFTED[o.name] = up
        if spec.get('floor'): move = Matrix.Translation(to * ((.02 - low) / to.z)) * move
        o.matrix_world = Matrix.Translation(Vector((0, -spec.get('ahead', 0), 0))) * move
    S.update()
