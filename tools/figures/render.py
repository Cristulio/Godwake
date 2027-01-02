"""Runs inside Blender 2.79: renders one figure piece by piece, every frame as color, surface direction and distance.

blender -b -Y <models>/plate_armor.blend -P tools/figures/render.py -- <figure> <out folder> [piece,piece] [move,move]

A frame is SIDE x SIDE art pixels, rendered SS times larger without smoothing; `pack.py` brings it down to pixels.
Which pieces exist, and how each figure moves, is in figures.json.
"""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Euler, Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1])).replace('\\', '/')
ART = os.path.dirname(bpy.data.filepath).replace('\\', '/')
args = sys.argv[sys.argv.index('--') + 1:]
exec(open(HERE + '/book.py').read())
DATA = load(HERE + '/figures.json')
FIG = DATA['figures'][args[0]]
OUT = os.path.abspath(args[1]).replace('\\', '/')
PIECES = args[2].split(',') if len(args) > 2 and args[2] != '-' else list(FIG['pieces'])
MOVES = args[3].split(',') if len(args) > 3 else list(FIG['moves'])
SIDE, SS, SPAN, FAR = FIG.get('side', DATA['side']), DATA['ss'], DATA['span'] * FIG.get('side', DATA['side']) / DATA['side'], DATA['far']  # A dragon needs a bigger picture. Its pixels and its floor are everybody's.
S = bpy.context.scene
S.layers = [True] * 20
SKIP = ('Camera', 'RenderPlat', 'Shadow', 'Sun', 'Lamp', 'MaleArm', 'FemaleArm', 'UCord', 'HumanFemale', 'Plane')

arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
ARM_AT_REST = arm.matrix_world.copy()
OWN = {n for p in FIG['pieces'].values() for n in p.get('own', [])}
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name not in OWN: bpy.data.objects.remove(o, True)
    elif o.type not in ('ARMATURE', 'CAMERA', 'MESH'): o.hide_render = True


def camera(yaw, pitch):
    r = S.render
    r.engine = 'BLENDER_RENDER'; r.alpha_mode = 'TRANSPARENT'; r.resolution_x = r.resolution_y = SIDE * SS; r.resolution_percentage = 100
    r.use_antialiasing = False; r.use_compositing = True; r.use_sequencer = False; r.threads_mode = 'FIXED'; r.threads = 3
    c = S.camera; c.parent = None; c.data.type = 'ORTHO'; c.data.ortho_scale = SPAN; c.data.clip_end = 60
    y, p = math.radians(yaw), math.radians(pitch); d = Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)))
    c.location = Vector(DATA['target']) - Vector((0, 0, (SPAN - DATA['span']) / 2 / math.cos(p))) + d * 12; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    turn = c.rotation_euler.to_matrix()
    # Soft, mostly from above and in front: the game's own torches do the rest.
    for way, energy, shadow in (((-.25, .85, .6), .85, True), ((.2, .1, 1), .5, False), ((.8, -.1, .3), .12, False)):
        data = bpy.data.lamps.new('soft', 'SUN'); data.energy = energy; data.shadow_method = 'RAY_SHADOW' if shadow else 'NOSHADOW'; data.shadow_soft_size = .08
        o = bpy.data.objects.new('soft', data); S.objects.link(o); o.layers = [True] * 20; o.rotation_euler = (-(turn * Vector(way))).to_track_quat('-Z', 'Y').to_euler()


def outputs():
    """Color, direction and distance of every frame go to three pictures."""
    layer = S.render.layers[0]; layer.use_pass_z = layer.use_pass_normal = layer.use_pass_combined = True
    S.use_nodes = True; t = S.node_tree; t.nodes.clear(); src = t.nodes.new('CompositorNodeRLayers')
    out = t.nodes.new('CompositorNodeOutputFile'); out.base_path = OUT; out.file_slots.clear()
    for name in ('color', 'way', 'far'): out.file_slots.new(name)
    for slot in out.file_slots: slot.use_node_format = False; slot.format.file_format = 'PNG'; slot.format.color_mode = 'RGBA'; slot.format.color_depth = '8'
    out.file_slots[1].format.color_mode = 'RGB'; out.file_slots[1].format.color_depth = '16'; out.file_slots[2].format.color_mode = 'BW'; out.file_slots[2].format.color_depth = '16'
    t.links.new(src.outputs['Image'], out.inputs[0])
    half = t.nodes.new('CompositorNodeMixRGB'); half.blend_type = 'MULTIPLY'; half.inputs[0].default_value = 1; half.inputs[2].default_value = (.5, .5, .5, 1)
    up = t.nodes.new('CompositorNodeMixRGB'); up.blend_type = 'ADD'; up.inputs[0].default_value = 1; up.inputs[2].default_value = (.5, .5, .5, 1)
    t.links.new(src.outputs['Normal'], half.inputs[1]); t.links.new(half.outputs[0], up.inputs[1]); t.links.new(up.outputs[0], out.inputs[1])
    near = t.nodes.new('CompositorNodeMapRange'); near.use_clamp = True
    for i, v in enumerate((12 - FAR, 12 + FAR, 0, 1)): near.inputs[1 + i].default_value = v
    t.links.new(src.outputs['Z' if 'Z' in src.outputs else 'Depth'], near.inputs[0]); t.links.new(near.outputs[0], out.inputs[2])
    # Data, not a picture: no curve may bend these numbers.
    S.view_settings.view_transform = 'Default'
    return out


def strip(o, low, high):
    """Leave out the loose bits of a model that fit whole inside a box: spikes, rivets."""
    b = bmesh.new(); b.from_mesh(o.data); seen, gone = set(), []
    for v in b.verts:
        if v in seen: continue
        bit, todo = [], [v]; seen.add(v)
        while todo:
            q = todo.pop(); bit.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in seen: seen.add(w); todo.append(w)
        if all(low[i] <= q.co[i] <= high[i] for q in bit for i in range(3)): gone += bit
    bmesh.ops.delete(b, geom=gone, context=1); b.to_mesh(o.data); b.free()


def tone(color, spec):
    """`gamma` under 1 lifts what is dark and leaves the rest. It works on the brightness, so no color turns grey."""
    c = np.clip(np.asarray(color, float), 0, 1); y = np.maximum(c.mean(-1, keepdims=True), .004); return c * y ** (spec.get('gamma', 1) - 1) * spec.get('light', 1)


def body(spec):
    """A whole body in one piece, made from a drawing and already fitted to this skeleton (see `styles/fit.py` next to the models). Its color is on its points."""
    import numpy as np
    d = np.load(ART + '/' + spec['body']); v, f = d['v'], d['f']
    me = bpy.data.meshes.new('body'); me.from_pydata(v.tolist(), [], f.tolist()); me.update()
    for q in me.polygons: q.use_smooth = True
    paint = tone(d['color'], spec)[f.ravel()]
    if spec.get('mute'): grey = paint.mean(1, keepdims=True); paint = grey + (paint - grey) * spec['mute']
    if spec.get('tint'):  # Only cloth: white hair and steel have no color to change.
        full = np.clip((paint.max(1) - paint.min(1)) / np.maximum(paint.max(1), .02) * 2.5 - .3, 0, 1)[:, None]; paint = paint * (1 - full + full * np.array(spec['tint']))
    me.vertex_colors.new('paint').data.foreach_set('color', np.clip(paint, 0, 1).astype('float32').ravel())
    o = bpy.data.objects.new('body', me); S.objects.link(o); o.layers = [True] * 20
    m = bpy.data.materials.new('body'); m.use_vertex_color_paint = True; m.diffuse_intensity = 1; m.specular_intensity = spec.get('shine', .08); m.specular_hardness = 30; me.materials.append(m)
    for i, n in enumerate(d['names']):
        g = o.vertex_groups.new(str(n))
        step = np.round((d['weights'] * (d['bones'] == i)).sum(1) * 64).astype(int)  # In 64 steps: adding points one by one takes minutes.
        for w in range(1, 65):
            mine = np.nonzero(step == w)[0]
            if len(mine): g.add(mine.tolist(), w / 64., 'REPLACE')
    bend = o.modifiers.new('a', 'ARMATURE'); bend.object = arm; bend.show_viewport = False  # Poses are measured on the skeleton: this many points only move when they are drawn.
    return [o]


def bring(spec):
    """Load one model from its file, dress the skeleton with it, and return what came in."""
    if 'body' in spec: return body(spec)
    f, alt = spec['file'], spec.get('alt'); got = []
    with bpy.data.libraries.load(ART + '/' + f + '.blend') as (s, t):
        t.objects = [n for n in s.objects if not n.startswith(SKIP) and (('_alt' not in n) if alt is None else n.endswith('_alt%d' % alt) or '_alt' not in n) and (not spec.get('only') or n in spec['only'])]
    for o in t.objects:
        if o.type != 'MESH' or (spec.get('bone') and o.name.startswith('HumanMale')): continue
        if f.startswith('cloth') and o.name.startswith('MaleHead'): continue
        S.objects.link(o); o.layers = [True] * 20; o.hide_render = False
        gone = [i for i, m in enumerate(o.material_slots) if m.material and m.material.name.startswith('Invis')]
        if gone or all(m.material is None for m in o.material_slots):
            b = bmesh.new(); b.from_mesh(o.data); faces = [q for q in b.faces if q.material_index in gone]
            if faces: bmesh.ops.delete(b, geom=faces, context=5)
            b.to_mesh(o.data); b.free()
        if spec.get('without'): strip(o, *spec['without'])
        if 'grown' in spec: kind = spec['grown'].get('kind', 'staff'); o.data = GROWN[kind](spec['grown']); o.modifiers.clear(); o['staff'] = kind == 'staff'
        for m in o.modifiers:
            if m.type == 'ARMATURE': m.object = arm
        if spec.get('bone'):
            inv = o.matrix_parent_inverse.copy(); o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = spec['bone']; o.matrix_parent_inverse = inv; o.scale *= spec.get('scale', 1)
            if spec.get('turn'): o.rotation_mode = 'XYZ'; o.rotation_euler = (o.rotation_euler.to_matrix() * Euler([math.radians(r) for r in spec['turn']]).to_matrix()).to_euler()
        for m in o.material_slots:
            for key, col in spec.get('tint', {}).items():
                if m.material and key.lower() in ('*', m.material.name.split('.')[0].lower()):
                    m.material.diffuse_color = col; m.material.specular_intensity *= spec.get('shine', 1)
                    # A picture on the surface would hide the new color. Bumps can stay.
                    m.material.use_textures = [not (t and t.use_map_color_diffuse) for t in m.material.texture_slots]
        got.append(o)
    return got


def extra(spec):
    """A simple shape that is part of a bone: an ear, a horn, a beard, an eye. Placed on the resting body, which looks along -y, in lengths of that bone."""
    bone = arm.data.bones[spec['bone']]; base = arm.matrix_world * bone.head_local; long = bone.length
    spot = lambda v: base + Vector((v[0], -v[1], v[2])) * long
    if 'at' in spec:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, size=spec['wide'] * long); o = bpy.context.object; place = Matrix.Translation(spot(spec['at']))
    else:
        a, z = spot(spec['from']), spot(spec['to']); bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=spec['wide'] * long, radius2=spec.get('end', .02) * long, depth=1); o = bpy.context.object
        place = Matrix.Translation((a + z) / 2) * (z - a).to_track_quat('Z', 'Y').to_matrix().to_4x4() * Matrix.Scale((z - a).length, 4, (0, 0, 1)) * Matrix.Scale(spec.get('flat', 1), 4, (0, 1, 0))
    o.matrix_world = Matrix(); o.data.transform(place); o.layers = [True] * 20
    m = bpy.data.materials.new('extra'); m.diffuse_color = spec['color']; m.specular_intensity = .05; m.emit = spec.get('glow', 0); o.data.materials.append(m)
    for q in o.data.polygons: q.use_smooth = True
    o.vertex_groups.new(spec['bone']).add(range(len(o.data.vertices)), 1, 'REPLACE'); o.modifiers.new('a', 'ARMATURE').object = arm
    return [o]


SIZE = [1, 1, 1]
POSES = {}
for f in range(1, 33):
    S.frame_set(f); POSES[f] = {b.name: b.matrix_basis.decompose() for b in arm.pose.bones}
arm.animation_data.action = None
EASE = {'io': lambda t: t * t * (3 - 2 * t), 'in': lambda t: t * t, 'out': lambda t: 1 - (1 - t) ** 2.4, 'lin': lambda t: t}


def between(a, b, t):
    out = {}
    for n in POSES[a]:
        (la, qa, sa), (lb, qb, _) = POSES[a][n], POSES[b][n]
        if qa.dot(qb) < 0: qb = -qb
        out[n] = (la.lerp(lb, t), qa.slerp(qb, min(1, max(0, t))), sa)
    return out


def part(bone): return 'legs' if bone.startswith(('Hip', 'Thigh', 'Shin', 'Foot', 'Toes')) else 'right' if bone.endswith('Right') else 'left' if bone.endswith('Left') else 'core'


def breathe(ps, phase, amp):
    a, b = math.sin(phase * 2 * math.pi), math.sin(phase * 2 * math.pi - .9)
    sway = {'Back': (2.2 * a, 0, b), 'Head': (-2.6 * b, 0, 0), 'Upperarm': (2.6 * b, 0, 1.6 * a), 'Forearm': (3 * math.sin(phase * 2 * math.pi - 1.5), 0, 0)}
    for bone in arm.pose.bones:
        l, q, _ = ps[bone.name]; e = sway.get(bone.name.split('.')[0])
        if e: q = q * Euler([math.radians(v * amp) for v in e]).to_quaternion()
        bone.matrix_basis = Matrix.Translation(l) * q.to_matrix().to_4x4()
    S.update()


def at(bone, tail=False): b = arm.pose.bones[bone]; return arm.matrix_world * (b.tail if tail else b.head)


HOME = {}


def turn(bone, start, now, then):
    """Swing a bone around its start so that what is at `now` points to `then`."""
    q = (now - start).rotation_difference(then - start).to_matrix().to_4x4(); b = arm.pose.bones[bone]
    b.matrix = Matrix.Translation(start) * q * Matrix.Translation(-start) * b.matrix; S.update()


def plant(z, feet):
    """The feet stay where the move began and the knees follow the hips. Without this, whoever breathes skates."""
    arm.location.z = z; S.update()
    for side, (foot, toes) in feet.items():
        thigh, shin = arm.pose.bones['Thigh.' + side], arm.pose.bones['Shin.' + side]; hip, knee, ankle = thigh.head.copy(), shin.head.copy(), foot.to_translation()
        a, b = (knee - hip).length, (shin.tail - knee).length; reach = ankle - hip; d = min(reach.length, (a + b) * .999); way = reach.normalized()
        along = (a * a - b * b + d * d) / (2 * d); out = (knee - hip) - way * (knee - hip).dot(way)
        turn('Thigh.' + side, hip, knee, hip + way * along + out.normalized() * math.sqrt(max(0, a * a - along * along)))
        turn('Shin.' + side, shin.head.copy(), shin.tail.copy(), ankle)
        arm.pose.bones['Foot.' + side].matrix = foot; S.update(); arm.pose.bones['Toes.' + side].matrix_basis = toes; S.update()


def lean_on(spec, k):
    """The right hand rests on a staff that stands on the floor. `hand`: side, forward and height of the grip. `tip`: how the top leans, to the side and forward.
    `share`: [[frame, how much], ...] for moves that lift it off the floor and put it back."""
    share = spec.get('share', [[0, 1]]); much = share[-1][1]
    for (t0, a), (t1, b) in zip(share, share[1:]):
        if k <= t1: u = max(0, (k - t0) / float(t1 - t0)); much = a + (b - a) * u * u * (3 - 2 * u); break
    if much <= 0: return
    names = ['Upperarm.Right', 'Forearm.Right', 'Hand.Right']; upper, fore, hand = [arm.pose.bones[n] for n in names]; was = [q.matrix_basis.copy() for q in (upper, fore, hand)]
    if 'axis' not in GRIP:
        o = next(q for p in parts.values() if isinstance(p, list) for q in p if q.type == 'MESH' and spec['of'] in q.name.lower()); to = (arm.matrix_world * hand.matrix).inverted()
        ends = [to * (o.matrix_world * v.co) for v in o.data.vertices]; far = max(ends, key=lambda q: q.length); GRIP['axis'] = far.normalized() * spec.get('sign', 1)
        hold = arm.matrix_world * hand.matrix; o.matrix_world = hold * Matrix.Rotation(math.radians(spec.get('spin', 0)), 4, GRIP['axis']) * hold.inverted() * o.matrix_world; S.update()  # Its good side to the player.
    side, front, high = spec['hand']; to = arm.matrix_world.inverted(); goal = to * Vector((-side, -front, high)); shoulder, elbow = upper.head.copy(), fore.head.copy()
    a, b = (elbow - shoulder).length, (hand.head - elbow).length; reach = goal - shoulder; d = min(reach.length, (a + b) * .995); way = reach.normalized(); along = (a * a - b * b + d * d) / (2 * d)
    back = to.to_3x3() * Vector((-.55, .8, -.35)); out = back - way * back.dot(way)
    turn(names[0], shoulder, elbow, shoulder + way * along + out.normalized() * math.sqrt(max(0, a * a - along * along))); turn(names[1], fore.head.copy(), hand.head.copy(), shoulder + way * d)
    tip = spec.get('tip', [0, 0]); up = (to.to_3x3() * Vector((-tip[0], -tip[1], 1))).normalized(); here = hand.head.copy(); turn(names[2], here, here + hand.matrix.to_3x3() * GRIP['axis'], here + up)
    for q, old in zip((upper, fore, hand), was):
        (l0, q0, _), (l1, q1, _) = old.decompose(), q.matrix_basis.decompose(); q.matrix_basis = Matrix.Translation(l0.lerp(l1, much)) * q0.slerp(q1, much).to_matrix().to_4x4()
    S.update()


GRIP, parts = {}, {}


def pose(move, k):
    """Put the skeleton where frame k of a move wants it. Returns how far the figure has traveled, in its own lengths."""
    m = FIG['moves'][move]; go = 0; planted = bool(m.get('stand') or m.get('plant'))
    if planted and move not in HOME:
        HOME[move] = None; pose(move, 0)
        HOME[move] = (arm.location.z, {s: (arm.pose.bones['Foot.' + s].matrix.copy(), arm.pose.bones['Toes.' + s].matrix_basis.copy()) for s in ('Right', 'Left')})
    if m.get('stand'):
        phase = k / float(m['frames']); u = .5 - .5 * math.cos(2 * math.pi * phase)
        sets = {p: between(v[0], v[1], v[2] + (v[3] if len(v) > 3 else 0) * u) for p, v in m['stand'].items()}
        breathe({b.name: sets.get(part(b.name), sets['core'])[b.name] for b in arm.pose.bones}, phase, m.get('amp', 1.4))
    else:
        for (t0, a, g0, _), (t1, b, g1, ease) in zip(m['keys'], m['keys'][1:]):
            if k <= t1:
                u = EASE[ease](max(0, (k - t0) / float(t1 - t0))); ps = between(a, b, u); go = g0 + (g1 - g0) * u
                for p, v in m.get('hold', {}).items():
                    fixed = between(*v); ps.update({n: fixed[n] for n in ps if part(n) == p})
                breathe(ps, k / 14., .7); break
    for b in arm.pose.bones if m.get('straight') else []:  # How far each part goes back to standing straight: not everybody fights in a swordsman's lunge.
        s = m['straight'].get(part(b.name))
        if s: l, q, _ = b.matrix_basis.decompose(); b.matrix_basis = Matrix.Translation(l * (1 - s)) * q.slerp(Quaternion(), s).to_matrix().to_4x4()
    S.update()
    for n, e in FIG.get('bend', {}).items():
        b = arm.pose.bones[n]; b.matrix_basis = b.matrix_basis * Euler([math.radians(x) for x in e]).to_matrix().to_4x4()
    for n, k2 in FIG.get('grow', {}).items(): b = arm.pose.bones[n]; b.matrix_basis = b.matrix_basis * Matrix.Scale(k2, 4)
    S.update()
    if planted and HOME[move]: plant(*HOME[move])
    elif m.get('ground', True):
        low = min(at(n, t).z for n in ('Foot.Right', 'Foot.Left') for t in (True, False)); arm.location.z += (.09 - low) / SIZE[2]; S.update()
    if not m.get('carry'): let_go()
    if m.get('staff') and parts: lean_on(m['staff'], k)
    for side, way in sorted(m.get('arms', {}).items()): hang(side, *way)
    for p, how in sorted(m.get('carry', {}).items()):
        if isinstance(parts.get(p), list): carry(p, how)
    fly = m.get('fly', FIG.get('fly'))  # How high it hangs in the air, or [[frame, height], ...] when that changes.
    if fly:
        high = fly if not isinstance(fly, list) else next((a + (b - a) * (k - t0) / float(t1 - t0) for (t0, a), (t1, b) in zip(fly, fly[1:]) if t0 <= k <= t1), fly[-1][1])
        arm.location.z += (high + .05 * high * math.sin(2 * math.pi * k / 14.)) / SIZE[2]; S.update()
    return go


def seen(p):
    from bpy_extras.object_utils import world_to_camera_view
    q = world_to_camera_view(S, S.camera, p); return [round(q.x * SIDE, 2), round((1 - q.y) * SIDE, 2)]


exec(open(HERE + '/cape.py').read())
exec(open(HERE + '/staff.py').read())
exec(open(HERE + '/stand.py').read())
exec(open(HERE + '/beast.py').read())
exec(open(HERE + '/wings.py').read())
exec(open(HERE + '/crawl.py').read())
exec(open(HERE + '/heap.py').read())
camera(FIG['yaw'], DATA['pitch']); slots = outputs()
if 'keys' in FIG['moves'][FIG['rest']] or 'stand' in FIG['moves'][FIG['rest']]: pose(FIG['rest'], 0)
parts = {}
for p in PIECES:
    spec = FIG['pieces'][p]
    parts[p] = Cape(spec['cape']) if 'cape' in spec else (Sails if spec['wings'].get('arm') else Wings)(spec['wings']) if 'wings' in spec else (Heap if spec.get('heap') else Drift)(spec) if 'drift' in spec else Beast(spec) if 'glb' in spec else Crawler(spec) if 'crawl' in spec else [bpy.data.objects[n] for n in spec.get('own', [])] + [o for one in spec.get('models', []) for o in bring(one)] + [o for one in spec.get('extras', []) for o in extra(one)]
for o in S.objects: o.layers = [True] * 20
# A bigger or smaller body: everything hangs from one scaled point, so skin and skeleton shrink together.
SIZE = FIG.get('size', [1, 1, 1]); root = bpy.data.objects.new('root', None); S.objects.link(root); root.scale = SIZE
loose = [arm] + [o for v in parts.values() if isinstance(v, list) for o in v if o.parent is None]
arm.parent = root
# What is worn goes where the skeleton goes. Left behind, it tears as soon as the hips come down to a floor that isn't where it was.
for o in loose[1:]: o.parent = arm; o.matrix_parent_inverse = ARM_AT_REST.inverted()
S.update(); HOME.clear()
beast = next((p for p in parts.values() if isinstance(p, Beast)), None)
capes = [c for c in parts.values() if isinstance(c, Cape)]
things = {p: v if isinstance(v, list) else v.objects for p, v in parts.items()}
ONLY_MARKS = bool(os.environ.get('MARKS'))
ONLY = {tuple(q.split(':')) for q in os.environ.get('FRAMES', '').split(',') if q}  # `idle:0,attack:9` draws just those, for a quick look.


def blade(objs):
    """The point of a weapon and the middle of its length: what draws the trail of a swing."""
    held = [o for o in objs if o.parent_bone == 'Hand.Right']
    if not held: return None
    grip = at('Hand.Right', True); staff = [o for o in held if o.get('staff')]  # Its foot is further from the hand than its head, and strikes nobody.
    far = min(((o, v.co) for o in staff for v in o.data.vertices), key=lambda q: q[1].x) if staff else max(((o, v.co) for o in held for v in o.data.vertices), key=lambda q: (q[0].matrix_world * q[1] - grip).length)
    return far[0], far[1].copy()


pose(FIG['rest'], 0) if not beast else None
blades = {p: b for p, b in ((p, blade(o)) for p, o in things.items()) if b}
info = {}
for move in MOVES:
    m = FIG['moves'][move]; frames = m['frames'] if m.get('stand') or m.get('loop') else m['frames'] + 1; info[move] = []
    for cape in [] if ONLY_MARKS else [c for c in capes if not isinstance(c, Wings)]:
        cape.x = None; before = move if m.get('stand') else FIG['rest']  # A loop opens with the cape already hanging as it does in it.
        for k in range(42): (beast.pose if beast else pose)(before, k % 14); cape.fall(0, k / 14., m.get('wind', 1))
    for k in range(frames):
        go = beast.pose(move, k) if beast else pose(move, k)
        for cape in [] if ONLY_MARKS else capes: cape.fall(go, Drift.round(k, m) if isinstance(cape, Wings) else k / 14., m.get('wind', 1))
        marks = {'head': beast.head} if beast else {'head': at('Head'), 'hand': at('Hand.Right'), 'off': at('Hand.Left'), 'chest': at('Back', True)}
        info[move].append(dict({n: seen(p) for n, p in marks.items()}, go=round(go, 3)))
        if move == 'run': info[move][-1]['feet'] = [[seen(p)[0], round(p.z, 3)] for p in (beast.paws if beast else [at('Foot.Right', True), at('Foot.Left', True)])]
        if blades and m.get('swing'):
            path = {p: [] for p in blades}
            for part4 in range(4):
                pose(move, max(0, k - .75 + part4 * .25))
                for p, (o, co) in blades.items(): tip = o.matrix_world * co; path[p].append(seen(tip) + seen(tip.lerp(at('Hand.Right', True), .55)))
            info[move][-1]['blade'] = path
            if not ONLY_MARKS: pose(move, k)
        if ONLY_MARKS or ONLY and (move, str(k)) not in ONLY: continue
        for p in PIECES:
            for q, objs in things.items():
                for o in objs: o.hide_render = q != p
            for i, name in enumerate(('color', 'way', 'far')): slots.file_slots[i].path = '%s/%s_%s_%02d_%s_' % (args[0], p, move, k, name)
            S.frame_current = 0
            bpy.ops.render.render()
json.dump(info, open('%s/%s/%s%s.json' % (OUT, args[0], 'marks' if ONLY_MARKS else 'moves', os.environ.get('PART', '')), 'w'))
print('FIGURE DONE', args[0], PIECES, MOVES)
