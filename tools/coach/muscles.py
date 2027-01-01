"""Which triangles of the skin belong to which muscle.

The limits are those of motions/muscles.py in talktofit-3d-exercises (MIT, Mustafa Cihat Aykaş), set by hand from surface
anatomy. Added here: the upper chest and the lower abs, because GrindSet's plan trains them by name. They are parts of
Chest and Core: an exercise that lists both lights the part on its own share.
Heights are shares of the body's height.
"""
import numpy as np

from library import AT, HEIGHT


def areas(rig):
    P = rig.rest[rig.tri]
    c = P.mean(1)
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    w = rig.weight[rig.tri].mean(1)
    J = {j: i for i, j in enumerate(rig.joints)}
    W = lambda *names: sum(w[:, J[x]] for x in names)
    u, v, z = np.abs(c[:, 0]) / HEIGHT, c[:, 1] / HEIGHT, c[:, 2] / HEIGHT
    nx, nz = n[:, 0] * np.sign(c[:, 0]), n[:, 2]
    trunk = W('chest', 'pelvis') > .5
    thigh = W('thighL', 'thighR') > .5
    shin = W('shinL', 'shinR') > .5
    # along and around the upper arm: 90 in front, 0 outside, -90 behind
    t, front, lateral = np.zeros(len(c)), np.zeros(len(c)), np.zeros(len(c))
    for s, k in ((-1, 'L'), (1, 'R')):
        m = c[:, 0] * s > 0
        a = AT['shoulder' + k]
        d = AT['elbow' + k] - a
        L = np.linalg.norm(d)
        d = d / L
        q = c[m] - a
        t[m] = q @ d / L
        r = q - np.outer(q @ d, d)
        out = np.array([s, 0, 0.]) - d * (d[0] * s)
        front[m], lateral[m] = r[:, 2], r @ (out / np.linalg.norm(out))
    ang = np.degrees(np.arctan2(front, lateral))
    arm = W('upperL', 'upperR') > .5
    delt = (W('upperL', 'upperR') > .12) & (t > -.32) & (t < .47 - .0011 * np.abs(ang)) & (lateral > -.012)
    A = {}
    A['Side Delts'] = delt & (np.abs(ang) <= 38)
    A['Front Delts'] = delt & (ang > 38) & (ang < 125)
    A['Rear Delts'] = delt & (ang < -38)
    A['Biceps'] = arm & (t > .28) & (t < .97) & (ang > 25) & (ang < 165)
    A['Triceps'] = arm & (t > .22) & (t < .95) & ((ang <= 5) | (ang >= 172))
    A['Forearms'] = W('fore0L', 'fore0R', 'fore1L', 'fore1R') > .5
    A['Chest'] = trunk & (nz > .05) & (v > .705) & (v < .815) & (z > -.02)
    A['Core'] = trunk & (nz > .1) & (v > .515) & (v < .705) & (u < .052)
    A['Obliques'] = trunk & (v > .55) & (v < .69) & (u >= .052) & (nz > -.45)
    A['Glutes'] = (trunk | thigh) & (nz < .15) & (v > .465) & (v < .565) & (z < .012) & ~(nx < -.75)
    A['Lower Back'] = trunk & (nz < -.1) & (v >= .565) & (v < .665) & (u < .05)
    A['Lats'] = trunk & (nz < .25) & (v >= .60) & (v < .76) & (u >= .035) & (z < .02) & ~((v > .70) & (u < .055))
    A['Upper Back'] = trunk & (nz < 0) & (v >= .665) & (v < .79) & (u < .085)
    A['Traps'] = trunk & (v >= .79) & (z < .0) & (n[:, 1] + -nz > .2)
    inner = nx < -.45
    A['Quads'] = thigh & (v > .305) & (v < .515) & (nz > -.15) & ~(inner & (v > .36)) & (z > -.028)
    A['Adductors'] = thigh & (v > .36) & (v < .50) & inner
    A['Hamstrings'] = thigh & (v > .30) & (v < .475) & (nz < 0)
    around = np.degrees(np.arctan2(z + .040, u - .077))
    behind = np.where(around < -90, around + 360, around)
    level = [.13, .16, .17, .18, .20, .22, .24, .26, .275, .285]
    inside = np.interp(v, level, [175, 175, 155, 132, 120, 116, 125, 145, 165, 180])
    outside = np.interp(v, level, [-20, -5, -2, 2, 8, 18, 22, 30, 22, 10])
    A['Calves'] = shin & (v > .13) & (v < .285) & ((behind > inside) | (behind < outside))
    A['Abductors'] = (trunk | thigh) & (nx > .35) & (v > .475) & (v < .575)
    A['Hip Flexors'] = (trunk | thigh) & (nz > .3) & (v > .455) & (v < .545) & (u > .015)
    A['Upper Chest'] = A['Chest'] & (v > .765)
    A['Lower Abs'] = A['Core'] & (v < .605)
    return A
