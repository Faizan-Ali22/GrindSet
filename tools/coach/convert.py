"""Makes public/coach/ (the 3D body, movements and equipment) from a checkout of talktofit-3d-exercises.

  python3 -I tools/coach/convert.py <checkout> [exercise ...]

Needs numpy and Pillow. exercises.json says which movement of the library belongs to which exercise; custom.py changes
library movements into the ones it doesn't have. Every file name carries a hash of its content, so a phone that has a
file never downloads it again. See docs/adr/0009-anatomical-coach.md.
"""
import gzip
import hashlib
import io
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import custom  # noqa: E402
import muscles  # noqa: E402
from library import Library, pivot  # noqa: E402

ROOT = HERE.parents[1]
OUT = ROOT / 'public/coach'
LIB = Library(sys.argv[1])
ONLY = set(sys.argv[2:])
UNIT = 8192  # steps per metre: places fit into 16 bits up to 4 m away
files = {}


def save(name, blob, ext='bin'):
    f = f'{name}.{hashlib.sha256(blob).hexdigest()[:8]}.{ext}'
    (OUT / f).write_bytes(blob)
    files[f] = len(blob)
    return f


def pack(head, arrays):
    """One file: the length of the header, the header, then the arrays, all gzipped."""
    layout, out = {}, b''
    for k, a in arrays.items():
        layout[k] = [len(out), int(a.size), a.dtype.str[1:]]
        out += a.tobytes()
        out += b'\0' * (-len(out) % 4)
    text = json.dumps({**head, 'layout': layout}, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    return gzip.compress(len(text).to_bytes(4, 'little') + text + out, 9, mtime=0)


def small(a, scale):
    return np.clip(np.round(np.asarray(a, float) * scale), -32767, 32767).astype('<i2')


def tracks(a):
    """Keys first -> one run per number, each key as the step from the last: such runs gzip to about half."""
    a = a.reshape(len(a), -1).T
    return np.diff(a, axis=1, prepend=np.zeros((len(a), 1), a.dtype)).astype('<i2')


def quats(R):
    """Turns as x, y, z, w, without a change of sign from one key to the next."""
    R = R.reshape(-1, 3, 3)
    m = [R[:, i, i] for i in range(3)]
    q = np.sqrt(np.maximum(1e-12, np.stack([1 + m[0] - m[1] - m[2], 1 - m[0] + m[1] - m[2], 1 - m[0] - m[1] + m[2], 1 + m[0] + m[1] + m[2]], 1))) / 2
    big = q.argmax(1)
    d = [R[:, 2, 1] - R[:, 1, 2], R[:, 0, 2] - R[:, 2, 0], R[:, 1, 0] - R[:, 0, 1]]
    s = [R[:, 0, 1] + R[:, 1, 0], R[:, 0, 2] + R[:, 2, 0], R[:, 1, 2] + R[:, 2, 1]]
    out = np.stack([
        np.stack([4 * q[:, 0] ** 2, s[0], s[1], d[0]], 1), np.stack([s[0], 4 * q[:, 1] ** 2, s[2], d[1]], 1),
        np.stack([s[1], s[2], 4 * q[:, 2] ** 2, d[2]], 1), np.stack([d[0], d[1], d[2], 4 * q[:, 3] ** 2], 1)], 1)[np.arange(len(R)), big]
    return out / np.linalg.norm(out, axis=1, keepdims=True)


def smooth_signs(q):
    """q[key, thing, 4]"""
    q = q.copy()
    for i in range(1, len(q)):
        q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    return q


RIGS, MESHES = {}, {}


def rig(name):
    if name not in RIGS:
        r = LIB.rig(name)
        order = np.argsort(-r.weight, axis=1)[:, :4]
        w = np.take_along_axis(r.weight, order, 1)
        w = np.round(w / w.sum(1, keepdims=True) * 255)
        w[:, 0] += 255 - w.sum(1)
        head = dict(joints=r.joints, pivots=[np.round(pivot(n), 5).tolist() for n in r.joints])
        RIGS[name] = save(name.replace('-male', ''), pack(head, dict(
            rest=small(r.rest, UNIT).T, normal=np.round(r.normals() * 127).astype('i1').T, joint=np.where(w > 0, order, 0).astype('u1').T, weight=w.astype('u1').T, arm=r.arm.astype('u1'))))
    return RIGS[name]


def base():
    """What all bodies share: how the skin is drawn, and which triangles belong to which muscle."""
    r = LIB.rig('body-grip-male')
    areas = muscles.areas(r)
    # neighbours in the list are neighbours on the skin, so the steps between them are small
    steps = np.diff(r.indices.astype(int), prepend=0).astype('<i2')
    return save('body', pack(dict(muscles=list(areas), counts=[int(a.sum()) for a in areas.values()]), dict(
        weld=np.diff(r.weld.astype(int), prepend=0).astype('<i2'), uv=r.uv.astype('<u2').T, index=steps,
        faces=np.concatenate([np.diff(np.nonzero(a)[0], prepend=0) for a in areas.values()]).astype('<u2'))))


def skin():
    """The picture of the skin is grey, so one channel at half the size does."""
    im = Image.open(LIB.data / 'skins/male.jpg').convert('L').resize((1024, 1024), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=82, method=6)
    return save('skin', b.getvalue(), 'webp')


def mesh(name):
    if name not in MESHES:
        v, n, idx, counts, colors = LIB.mesh(name)
        out_i, pos, nor, col, made = [], [], [], [], {}
        start = 0
        for count, color in zip(counts, colors):
            color = TINT.get(color, color)
            for i in idx[start:start + count]:
                key = (i, color)
                if key not in made:
                    made[key] = len(pos)
                    pos.append(v[i])
                    nor.append(n[i])
                    col.append([(color >> s) & 255 for s in (16, 8, 0)])
                out_i.append(made[key])
            start += count
        pos, nor = np.array(pos, float), np.array(nor, float)
        lo, hi = pos.min(0), pos.max(0)
        size = np.maximum(hi - lo, 1e-6)
        assert len(pos) < 65536, name
        MESHES[name] = save('gear-' + name.replace('gym-', ''), pack(dict(lo=np.round(lo, 5).tolist(), size=np.round(size, 5).tolist()), dict(
            at=np.diff(np.round((pos - lo) / size * 32767).astype(int), axis=0, prepend=0).astype('<i2').T, normal=np.round(nor * 127).astype('i1').T, color=np.array(col, 'u1').T,
            index=np.diff(np.array(out_i), prepend=0).astype('<i4' if len(pos) > 32767 else '<i2'))))
    return MESHES[name]


def stops(c, spec):
    """Where the phases of a rep are on the loop, and how far along each way is at equal shares of its length.

    The app sets its own rhythm (a second up, three down), so the library's timing is taken out: `warp` has 17 places
    for every way from one stop to the next."""
    still = np.linalg.norm(np.diff(c.P, axis=0), axis=2).mean(1)
    n = c.keys - 1
    far = np.linalg.norm(c.P - c.P[0], axis=2).mean(1)
    at = spec.get('stops') or [0, int(np.argmax(far)) / n]
    warp = []
    for a, b in zip(at, [*at[1:], 1]):
        i, j = round(a * n), round(b * n)
        step = np.maximum(still[i:j] - still[i:j].max() * .02, 1e-9)
        s = np.concatenate([[0], np.cumsum(step)]) / step.sum()
        warp.append(np.round(np.interp(np.linspace(0, 1, 17), s, np.arange(i, j + 1) / n), 4).tolist())
    return warp


def frame(c):
    """The box the camera keeps in view: the whole body, most of a bar, and the near part of a machine."""
    r = BODY_POINTS.setdefault(c.rig, LIB.rig(c.rig))
    some = slice(0, None, 29)
    rest, w = r.rest[some], r.weight[some]
    pivots = np.array([pivot(n) for n in r.joints])
    lo, hi = np.full(3, 9.), np.full(3, -9.)
    for k in range(0, c.keys, max(1, c.keys // 16)):
        p = sum(w[:, j:j + 1] * ((rest - pivots[j]) @ c.R[k, j].T + c.P[k, j]) for j in range(len(r.joints)))
        lo, hi = np.minimum(lo, p.min(0)), np.maximum(hi, p.max(0))
    far_lo, far_hi = np.array(c.bounds[0]), np.array(c.bounds[1])
    more = np.array([.55 if c.bar is not None else .2, .2, .2])
    return [np.round(np.maximum(lo - more, np.minimum(far_lo, lo)), 3).tolist(), np.round(np.minimum(hi + more, np.maximum(far_hi, hi)), 3).tolist()]


BODY_POINTS = {}
# a calmer blue for mats and balls, and cables light enough to see on GrindSet's dark themes
CABLE = 0x9AA3AD
TINT = {0x6F93B8: 0x54708F}


def clip(key, spec):
    c = custom.MAKE[key](LIB) if spec['from'] == 'custom' else LIB.clip(spec['from'])
    if key in custom.TOUCH:
        custom.TOUCH[key](c)
    head = dict(rig=rig(c.rig), kind=spec.get('kind', 'rep'), seconds=round(c.seconds, 3), keys=c.keys, view=spec.get('view') or c.view, bounds=frame(c))
    if head['kind'] == 'rep':
        head['warp'] = stops(c, spec)
        head['first'] = spec['first']
    q = smooth_signs(quats(c.R).reshape(c.keys, -1, 4))
    arrays = dict(turn=tracks(small(q, 32767)), at=tracks(small(c.P, UNIT)))
    if c.prop:
        head['prop'] = mesh(c.prop)
        if c.held:
            at, turn = zip(*(c.grip(g[-1]) for g in c.held))
            w = np.concatenate([np.stack(at, 1), smooth_signs(np.stack([quats(t) for t in turn], 1))], 2)
        else:
            w = np.concatenate([c.bar[:, None], np.tile([0, 0, 0, 1.], (c.keys, 1, 1))], 2)
        head['held'] = w.shape[1]
        arrays['held'] = tracks(np.concatenate([small(w[..., :3], UNIT), small(w[..., 3:], 32767)], 2))
    head['pieces'] = [[mesh(p[0]), *[round(float(x), 4) for x in p[1:]]] for p in c.pieces]
    if c.rigid:
        head['rigid'] = [mesh(r) for r in c.rigid]
        arrays['rigid'] = tracks(np.concatenate([small(c.ways[..., :3], UNIT), small(smooth_signs(c.ways[..., 3:]), 32767)], 2))
    head['moving'] = [[a, w, d, TINT.get(t, t) if w > .01 else CABLE] for a, w, d, t in c.moving]
    head['fixed'] = [[round(float(x), 4) for x in (*p[:3], TINT.get(p[3], p[3]), *p[4:])] for p in c.fixed]
    if c.moving:
        arrays['ends'] = tracks(small(c.ends, UNIT))
    head['shadows'] = [[round(x, 2), round(z, 2), r, o] for x, z, r, o in c.shadows]
    return save(key, pack(head, arrays))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    table = json.loads((HERE / 'exercises.json').read_text())
    listing = ROOT / 'src/three/files.json'
    old = json.loads(listing.read_text()) if listing.exists() else {'clips': {}}
    done = {k: clip(k, s) for k, s in table.items() if not ONLY or k in ONLY}
    clips = {**{k: v for k, v in old['clips'].items() if k in table}, **done}
    listing.write_text(json.dumps({'body': base(), 'skin': skin(), 'clips': dict(sorted(clips.items()))}, indent=1) + '\n')
    if not ONLY:
        for f in OUT.iterdir():
            if f.name not in files and f.suffix in ('.bin', '.webp'):
                f.unlink()
    kind = lambda f: 'rigs' if f.startswith('body') else 'equipment' if f.startswith('gear-') else 'clips'
    sums = {}
    for f, n in files.items():
        sums.setdefault(kind(f), []).append(n)
    print({k: (len(v), sum(v) // 1000) for k, v in sums.items()}, 'kB, total', sum(files.values()) // 1000)
    print(sorted(((n // 1000, f) for f, n in files.items()), reverse=True)[:14])


main()
