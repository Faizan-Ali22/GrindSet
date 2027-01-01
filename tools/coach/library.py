"""Reads the body, clips and equipment of talktofit-3d-exercises (its docs/FORMAT.md describes the files).

A clip becomes two arrays that are easy to edit and to blend: the turn of every joint and the place of its centre,
for every key pose. Only the data files are read; none of the library's own code runs here.
"""
import json
import struct
from pathlib import Path

import numpy as np

HEIGHT = 1.82


def centres():
    """Joint centres of the male body in its rest pose, and the turn of the fists (from the library's rig.py and body.py)."""
    at, turn = {}, {}
    for s, k in ((-1, 'L'), (1, 'R')):
        p = lambda x, y, z: np.array([s * x, y, z]) * HEIGHT
        at['shoulder' + k], at['elbow' + k], at['wrist' + k] = p(.106, .782, -.029), p(.162, .641, -.032), p(.212, .52, -.004)
        at['hip' + k], at['knee' + k], at['ankle' + k] = np.array([s * .092, .955, -.015]), np.array([s * .126, .53, -.045]), np.array([s * .145, .085, -.066])
    at['waist'], at['neck'] = np.array([0, 1.10, -.02]), np.array([0, 1.525, -.055])
    at['hips'] = (at['hipL'] + at['hipR']) / 2
    return at


AT = centres()


def fist(k, open_):
    """Turn and middle of a fist (or an open hand) in the rest pose."""
    s = -1 if k == 'L' else 1
    along = np.array([s * (.38 if open_ else .35), -1, .12 if open_ else .1])
    along /= np.linalg.norm(along)
    side = np.cross(along, [0, 0, -1 if open_ else 1])
    side /= np.linalg.norm(side)
    R = np.stack([side, along, np.cross(side, along)], 1)
    return R, AT['wrist' + k] + R @ np.array([0, .09, 0 if open_ else .015])


def pivot(joint):
    """The point a joint turns about, in the rest pose. Fists turn about the wrist."""
    for start, name in (('pelvis', 'hips'), ('chest', 'waist'), ('head', 'neck')):
        if joint == start:
            return AT[name]
    for start, name in (('thigh', 'hip'), ('shin', 'knee'), ('foot', 'ankle'), ('upper', 'shoulder'), ('fore', 'elbow'), ('grip', 'wrist'), ('carp', 'wrist')):
        if joint.startswith(start):
            return AT[name + joint[-1]]
    raise ValueError(joint)


class Library:
    def __init__(self, folder):
        self.data = Path(folder) / 'data'

    def _pair(self, folder, name):
        h = json.loads((self.data / folder / f'{name}.json').read_text())
        raw = (self.data / folder / f'{name}.bin').read_bytes()
        return h, lambda k, t: np.frombuffer(raw[h['layout'][k][0]:sum(h['layout'][k])], t)

    def rig(self, name):
        return Rig(name, *self._pair('rigs', name))

    def mesh(self, name):
        h, a = self._pair('equipment', name)
        v, n, i = a('positions', '<f4').reshape(-1, 3), a('normals', '<f4').reshape(-1, 3), a('indices', '<u2').astype(int)
        return v, n, i, h['counts'], h['colors']

    def clip(self, name):
        raw = (self.data / 'clips' / f'{name}-male.bin').read_bytes()
        start = struct.unpack('<I', raw[4:8])[0]
        h = json.loads(raw[8:start])
        a = lambda k, t='<f4': np.frombuffer(raw[start + h['layout'][k][0]:start + sum(h['layout'][k])], t).astype(float)
        return Clip(h, a, json.loads((self.data / 'rigs' / f"{h['rig']}.json").read_text())['joints'])


class Rig:
    def __init__(self, name, h, a):
        self.name, self.joints, self.open = name, h['joints'], '-palm-' in name
        self.weld, self.uv, self.indices = a('weld', '<u2'), a('uv', '<u2').reshape(-1, 2), a('indices', '<u2')
        spans, bones, bind = a('spans', 'u1').astype(int), a('bones', 'u1').astype(int), a('bind', '<f4').reshape(-1, 4).astype(float)
        owner = np.repeat(np.arange(len(spans)), spans)
        part = bind[:, :3].copy()
        for i, n in enumerate(self.joints):
            if n.startswith('grip'):
                R, c = fist(n[-1], self.open)
                m = bones == i
                part[m] = bind[m, :3] @ R.T + bind[m, 3:] * c
        self.rest = np.zeros((len(spans), 3))
        np.add.at(self.rest, owner, part)
        self.weight = np.zeros((len(spans), len(self.joints)))
        np.add.at(self.weight, (owner, bones), bind[:, 3])
        # arms are bent with dual quaternions, which keeps shoulders and elbows round
        soft = np.array([n.startswith(('upper', 'fore')) for n in self.joints])
        self.arm = (spans > 1) & (self.weight[:, soft] > 0).any(1)
        self.tri = self.weld[self.indices].astype(int).reshape(-1, 3)

    def normals(self):
        p = self.rest
        t = p[self.tri]
        f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        n = np.zeros_like(p)
        for c in range(3):
            np.add.at(n, self.tri[:, c], f)
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


class Clip:
    """R[key, joint]: turn from the rest pose. P[key, joint]: where the joint's centre is. Keys run once round the loop, the last equals the first."""

    def __init__(self, h, a, joints):
        self.h, self.joints, self.rig = h, list(joints), h['rig']
        M = a('good').reshape(-1, len(joints), 3, 4)
        self.R, self.P = M[..., :3].copy(), np.zeros(M.shape[:2] + (3,))
        for j, n in enumerate(joints):
            at, t = pivot(n), M[:, j, :, 3]
            if n.startswith('grip'):
                B, c = fist(n[-1], '-palm-' in self.rig)
                self.R[:, j] = M[:, j, :, :3] @ B.T
                self.P[:, j] = t + np.einsum('kab,b->ka', self.R[:, j], at - c)
            else:
                self.P[:, j] = t + np.einsum('kab,b->ka', M[:, j, :, :3], at)
        self.keys = len(M)
        self.seconds = len(a('depth')) / h['fps']
        self.prop, self.held = h.get('prop'), h.get('propJoints')
        self.bar = a('goodBar').reshape(-1, 3) if self.prop and not self.held else None
        self.pieces = [[p[0], *p[1:]] for p in h.get('pieces', [])] + ([[h['stationary'], 0, 0, 0, 0, 0, 0, 1]] if 'stationary' in h else [])
        self.rigid = list(h.get('rigid', []))
        self.ways = a('goodRigid').reshape(self.keys, -1, 7) if self.rigid else np.zeros((self.keys, 0, 7))
        self.moving = [p for p in h.get('parts', []) if len(p) == 4]
        self.fixed = [p for p in h.get('parts', []) if len(p) > 4]
        self.ends = a('goodParts').reshape(self.keys, -1, 6) if self.moving else np.zeros((self.keys, 0, 6))
        self.shadows, self.bounds, self.view = h.get('shadows', []), h['bounds'], h['camera']['from']

    def j(self, name):
        return self.joints.index(name)

    def grip(self, k):
        """The middle of a fist at every key, and the turn that a held thing takes there."""
        R, c = fist(k, '-palm-' in self.rig)
        j = self.j('grip' + k)
        return self.P[:, j] + self.R[:, j] @ (c - AT['wrist' + k]), self.R[:, j] @ R

    def point(self, name, p):
        """A point given in the rest pose, carried along by a joint."""
        j = self.j(name)
        return self.P[:, j] + self.R[:, j] @ (np.asarray(p, float) - pivot(name))
