import sys; sys.path.insert(0, 'tools/art')
from sculpt import *; from rig import *
def goblin(pose):
    c = Canvas(84, 60, 3); g = Mat('#6f9436', dither=.5); s = Fig(c, 47, 57, H=46, f=-1, pose=pose, w=.95, hunch=.55, head=1.45, stance=1.2)
    s.legs(g, bare=True, digi=False, claws='#d8caa0', r=3); s.skirt('leather', 7, 1.2, hem=1, seed=2)
    s.torso(Mat('#6f9436')); s.c.ball(*s.chest, 8, 8, 'leather', 2, rz=6); s.belt()
    s.ears(g, 11, .35); s.skull(g, jaw=1.15); x, y = s.head
    c.limb([(x - 5, y + 1, 2, 11), (x - 10, y + 3, 1.3, 11)], g)
    eyes(c, x + 1, y - 2, -1, '#ffd23a', gap=5, glow=.5, brow='#2a3a14'); c.art(x - 9, y + 5, ['#w#w#w##'], {'#': '#2a1414', 'w': '#efe2b8'})
    s.arm('b', 'low', g); h = s.arm('f', 'ready', g, strike='thrust', cuff='darkleather'); sword(c, h, -1, 70 if pose != 'strike' else 5, L=20, w=2, curve=3, hilt='iron')
    return c.render()
def skeleton(pose):
    c = Canvas(94, 76, 5); b = 'bone'; s = Fig(c, 54, 73, H=62, f=-1, pose=pose)
    k = s.k
    for foot, z, o in ((s.foot_b, -4, -2), (s.foot_f, 3, 2)):
        h = (s.hip[0] - o, s.hip[1] + 1); kn = ((h[0] + foot[0]) / 2 - 2, (h[1] + foot[1]) / 2)
        c.limb([(*h, 1.8, z), (*kn, 1.3, z)], b); c.ball(*kn, 2.2, 2, b, z + 1); c.limb([(*kn, 1.5, z), (foot[0], foot[1] - 2, 1.1, z)], b); c.ball(foot[0] - 2, foot[1] - 1.4, 3.6, 1.4, b, z + 1)
    c.ball(s.hip[0], s.hip[1] - .5, 5.4, 3, b, 1); c.limb([(*s.hip, 1.6, -1), (*s.chest, 1.6, -1), (*s.neck, 1.6, 0), (s.head[0] + 1, s.head[1] + 3, 1.5, 0)], b)
    x, y = s.chest
    for i in range(5):
        w = [6.5, 7.4, 7.2, 6.4, 4.8][i]; yy = y - 5 + i * 3
        c.limb([(x - w, yy + 1.4, 1, 3), (x - w * .4, yy + 2.4, 1.05, 6), (x + w * .5, yy + 1, 1.05, 5), (x + w, yy, 1, 0)], b)
    c.limb([(x - 7, y - 6.5, 1.2, 4), (x + 7, y - 6.5, 1.2, 4)], b)
    s.skull(b, jaw=.9, neck=False); hx, hy = s.head
    for ex in (hx - 4, hx + 1): c.ball(ex, hy, 2, 2, Mat('#140c10', dither=0, ramp_=[(14, 8, 12)] * 7), 13, rz=.3); c.px(ex - .5, hy - .3, '#ff9a3a'); c.glow(ex, hy, 4, '#ff8a2a', .7)
    c.px(hx - 5, hy + 3, '#2a1a18'); c.art(hx - 7, hy + 5, ['#w#w#w#'], {'#': '#2a1a18', 'w': '#e8d8ae'})
    s.arm('b', 'low', b, r=1.5); h = s.arm('f', 'ready', b, r=1.5, strike='swing'); sword(c, h, -1, 75 if pose != 'strike' else -5, L=25, w=2, blade='rust', hilt='iron')
    return c.render()
def fanatic(pose):
    c = Canvas(88, 78, 7); s = Fig(c, 50, 75, H=64, f=-1, pose=pose); r = Mat('#8c2229'); d = Mat('#4a3038')
    s.robe(d, 1.55, hem=1.5, seed=1); s.robe(r, .62, z=5, waist=.55, seed=2, folds=1.5, to=4); s.belt('gold', None, z=12, r=1.1); s.hood(r, eye='#ffcf4a', peak=5)
    x, y = s.chest; c.ball(x - 1, y + 3, 2.4, 2.4, 'gold', 14); c.px(x - 2, y + 2, '#c02020')
    s.arm('b', 'cast', 'paleskin', sleeve=d, wide=3, strike='fwd'); h = s.arm('f', 'high', 'paleskin', sleeve=d, wide=4, strike='thrust'); dagger(c, h, -1, 100 if pose != 'strike' else 10, L=14, curve=2, hilt='gold')
    return c.render()
def fighter(pose):
    c = Canvas(104, 86, 9); s = Fig(c, 42, 82, H=66, f=1, pose=pose, w=1.12, stance=1.15)
    s.cape('red', L=38); s.legs('darksteel', 'steel', knee='steel', r=3.5); s.skirt('navy', 11, 1.25, seed=1); s.torso('darksteel'); s.plate('steel', trim='gold'); s.belt()
    s.helm('steel', trim='gold', plume='red')
    h2 = s.arm('b', 'guard', 'steel', z=2, strike='grip'); 
    h = s.arm('f', 'ready', 'darksteel', pad='steel', padr=5.4, cuff='steel', glove='darkleather', strike='thrust', hurt='low'); sword(c, h, 1, 72 if pose != 'strike' else 4, L=30, w=2.5)
    shield(c, (h2[0] + 1, h2[1] + 1), 'kite', 8.5, z=6 if pose != 'hurt' else 8, face='navy', rim='steel')
    return c.render()
fr = [sheet([fn(p) for p in POSES]) for fn in (fighter, goblin, skeleton, fanatic)]
W = max(f.width for f in fr); H = sum(f.height for f in fr); o = Image.new('RGBA', (W, H), (34, 27, 30, 255)); y = 0
for f in fr: o.alpha_composite(f, (0, y)); y += f.height
o.resize((W * 4, H * 4), 0).convert('RGB').save(sys.argv[1])
