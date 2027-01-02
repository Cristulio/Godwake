# Reads figures.json. render.py runs this inside Blender, so it has to stay plain.
import json


def load(path):
    """`like` is another figure whose settings a figure starts from. Moves are changed one by one; a move set to null is left out.
    Nobody gets `stand`, a hero at ease, from somebody else."""
    data = json.load(open(str(path))); all_ = data['figures']
    def full(name):
        own = dict(all_[name]); base = own.pop('like', None)
        if not base: return own
        out = dict(full(base)); moves = dict(out['moves']); moves.pop('stand', None); moves.update(own.pop('moves', {})); out.pop('grow', None); out.pop('bend', None); out.update(own); out['moves'] = {m: v for m, v in moves.items() if v}; return out
    data['figures'] = {n: full(n) for n in all_}; return data
