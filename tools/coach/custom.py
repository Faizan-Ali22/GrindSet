"""The movements the library doesn't have, made by changing ones it has: another stance, other equipment, or the arms of
one movement on the body of another. Angles in degrees, places in metres; the body looks towards +z, its right hand is at -x
(called L in the library)."""
import numpy as np

from library import AT, pivot

BLUE, PAD, FRAME, DARK, BAND, STRAP = 0x6F93B8, 0x2B2F36, 0xB4BBBF, 0x3A4048, 0xD9A441, 0x2B2F36
SIDES = ((-1, 'L'), (1, 'R'))
ARM = ('upper', 'fore0', 'fore1', 'fore2', 'grip')
Z = np.array([0, 0, 1.])


def unit(v):
    return v / np.linalg.norm(v)


def about_x(deg):
    """Positive tips the top of the body forward."""
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def about(axis, deg):
    a, t = unit(np.asarray(axis, float)), np.radians(deg)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


def frame(a, front):
    a = unit(a)
    f = unit(front - a * (front @ a))
    return np.stack([a, f, np.cross(a, f)], 1)


def turn(a0, a, front):
    """The turn that takes a bone from a0 (kneecap or toes to the front) to a, with its front towards `front`."""
    return frame(a, front) @ frame(a0, Z).T


def rest(joint):
    return pivot(joint)


def set_leg(c, i, k, ankle, pole, foot=None):
    """Two bones from the hip to the ankle, the knee towards `pole`. Returns how far the ankle is out of reach."""
    hip0, knee0, ankle0 = AT['hip' + k], AT['knee' + k], AT['ankle' + k]
    a, b = np.linalg.norm(knee0 - hip0), np.linalg.norm(ankle0 - knee0)
    hip = c.P[i, c.j('thigh' + k)]
    d = ankle - hip
    L = np.linalg.norm(d)
    far = (a + b) * .9985
    if L > far:
        ankle, L, over = hip + d * far / L, far, L - far
    else:
        over = 0.
    u = unit(ankle - hip)
    p = unit(pole - u * (pole @ u))
    x = (a * a - b * b + L * L) / (2 * L)
    knee = hip + u * x + p * np.sqrt(max(0, a * a - x * x))
    c.R[i, c.j('thigh' + k)] = turn(knee0 - hip0, knee - hip, pole)
    c.R[i, c.j('shin' + k)] = turn(ankle0 - knee0, ankle - knee, pole)
    c.P[i, c.j('shin' + k)] = knee
    c.P[i, c.j('foot' + k)] = ankle
    if foot is not None:
        c.R[i, c.j('foot' + k)] = foot
    return over


def swing(c, i, names, centre, R):
    """Turns joints as one piece about a point."""
    for n in names:
        j = c.j(n)
        c.P[i, j] = centre + R @ (c.P[i, j] - centre)
        c.R[i, j] = R @ c.R[i, j]


def resample(a, keys):
    """The same loop with another number of key poses."""
    x = np.linspace(0, len(a) - 1, keys)
    k = np.minimum(x.astype(int), len(a) - 2)
    t = (x - k).reshape((-1,) + (1,) * (a.ndim - 1))
    return a[k] * (1 - t) + a[k + 1] * t


def square(R):
    """The nearest turn to a blend of two turns."""
    U, _, V = np.linalg.svd(R)
    return U @ V


def graft_arms(c, src):
    """Arms of another movement, as they stand to its chest."""
    names = [n + k for n in ARM for k in 'LR']
    R0, P0 = square(resample(src.R, c.keys)), resample(src.P, c.keys)
    a, b = src.j('chest'), c.j('chest')
    for n in names:
        s, t = src.j(n), c.j(n)
        M = c.R[:, b] @ R0[:, a].transpose(0, 2, 1)
        c.R[:, t] = M @ R0[:, s]
        c.P[:, t] = c.P[:, b] + np.einsum('kab,kb->ka', M, P0[:, s] - P0[:, a])
    return M


def still(c, keys, at=0):
    """One pose of a movement, held for a number of keys."""
    c.R, c.P = np.repeat(c.R[at:at + 1], keys, 0), np.repeat(c.P[at:at + 1], keys, 0)
    c.keys = keys


def bare(c, pieces=False):
    """Without what moves with the body."""
    c.prop = c.held = c.bar = None
    c.moving, c.ends = [], np.zeros((c.keys, 0, 6))
    c.rigid, c.ways = [], np.zeros((c.keys, 0, 7))
    if not pieces:
        c.pieces, c.fixed = [], []


def add(c, shape, w, d, color, a, b):
    """A moving shape from a to b, both (keys, 3)."""
    c.moving = [*c.moving, [shape, round(w, 4), round(d, 4), color]]
    c.ends = np.concatenate([c.ends, np.concatenate([np.broadcast_to(a, (c.keys, 3)), np.broadcast_to(b, (c.keys, 3))], 1)[:, None]], 1)


def box(c, lo, hi, color):
    """A block that stands still, from one corner to the other."""
    lo, hi = np.array(lo, float), np.array(hi, float)
    m = (lo + hi) / 2
    c.fixed = [*c.fixed, [1, hi[0] - lo[0], hi[2] - lo[2], color, m[0], lo[1], m[2], m[0], hi[1], m[2]]]


def cross_bench(c, top, z, deep=.36, wide=1.1):
    """A flat bench that stands across."""
    box(c, [-wide / 2, top - .08, z - deep / 2], [wide / 2, top, z + deep / 2], PAD)
    for s in (-1, 1):
        x = s * wide * .36
        box(c, [x - .025, .04, z - .025], [x + .025, top - .08, z + .025], FRAME)
        box(c, [x - .025, 0, z - .2], [x + .025, .04, z + .2], FRAME)


def room(c, lo, hi):
    c.bounds = [list(map(float, lo)), list(map(float, hi))]


def mids(c):
    (a, _), (b, _) = c.grip('L'), c.grip('R')
    return (a + b) / 2


# ---------- legs ----------

def leg_press_high(lib):
    """Feet higher on the plate and wider apart."""
    c = lib.clip('machine-leg-press')
    n, up = np.array([0, -.7071, -.7071]), np.array([0, .7071, -.7071])
    for i in range(c.keys):
        for go in range(3):
            over = 0.
            for s, k in SIDES:
                f = c.j('foot' + k)
                if go == 0:
                    c.P[i, f] = c.P[i, f] + up * .115 + np.array([s * .085, 0, 0])
                    c.R[i, f] = about(n, s * -14) @ c.R[i, f]
                over = max(over, set_leg(c, i, k, c.P[i, f].copy(), np.array([s * .62, 1, -.30])))
            if not over:
                break
            # out of reach: the plate stays a little closer
            c.ways[i, :, :3] += n * over * .9
    return c


def flat_walk(lib, deck, lean):
    """The walk up the incline, laid flat: the feet follow a level floor and the body stands taller."""
    c = lib.clip('incline-treadmill-walk')
    slope = 8.53
    t = np.tan(np.radians(slope))
    bare(c)
    upper = ['pelvis', 'chest', 'head'] + [n + k for n in ARM for k in 'LR']
    hips = (c.P[:, c.j('thighL')] + c.P[:, c.j('thighR')]) / 2
    for i in range(c.keys):
        feet = {k: (c.P[i, c.j('foot' + k)].copy(), c.R[i, c.j('foot' + k)].copy()) for k in 'LR'}
        swing(c, i, [*upper, 'thighL', 'thighR'], hips[i], about_x(lean - 9))
        for s, k in SIDES:
            p, R = feet[k]
            p[1] -= t * p[2]
            set_leg(c, i, k, p, np.array([s * .10, .15, 1]), about_x(slope) @ R)
    r = lib.rig(c.rig)
    m = (r.weight[:, r.joints.index('footL')] > .5) | (r.weight[:, r.joints.index('footR')] > .5)
    low = min(sum(r.weight[m, j:j + 1] * ((r.rest[m] - pivot(n)) @ c.R[i, j].T + c.P[i, j]) for j, n in enumerate(r.joints))[:, 1].min() for i in range(0, c.keys, 2))
    c.P[:, :, 1] += deck - low
    room(c, [-.4, 0, -.6], [.4, 1.9 + deck, .6])
    c.shadows = [[x * .1, z * .1, .22, .05] for x in (-1, 0, 1) for z in range(-4, 5)]
    c.view = [.8, .2, .75]
    return c


def easy_treadmill(lib):
    run = lib.clip('treadmill-run')
    c = flat_walk(lib, .203, 3)
    c.pieces, c.fixed, c.shadows, c.view = run.pieces, run.fixed, run.shadows, run.view
    c.bounds = run.bounds
    return c


def rest_walk(lib):
    return flat_walk(lib, 0, 2)


def cable_leg_ext(lib):
    """One leg straightens against a cable that comes from behind, under a bench that stands across."""
    c = lib.clip('dumbbell-seated-lateral-raises')
    cable = lib.clip('bayesian-curl')
    n = cable.keys
    still(c, n)
    bare(c)
    k = 'L'
    bend = 84 - 76 * (1 - np.cos(np.linspace(0, 2 * np.pi, n))) / 2
    thigh, shin, foot = (c.j(x + k) for x in ('thigh', 'shin', 'foot'))
    knee = c.P[0, shin]
    along = unit(knee - c.P[0, thigh])
    length = np.linalg.norm(AT['ankle' + k] - AT['knee' + k])
    for i, b in enumerate(bend):
        s = about([1, 0, 0], b) @ along
        front = np.cross([1, 0, 0], s) * -1
        front = front if front @ np.array([0, .3, 1]) > 0 else -front
        R = turn(AT['ankle' + k] - AT['knee' + k], s, front)
        c.R[i, shin], c.R[i, foot], c.P[i, foot] = R, R @ about_x(4), knee + s * length
    seat = .47
    hips = c.P[0, c.j('pelvis')]
    cross_bench(c, hips[1] - .105, hips[2] + .03, deep=.40)
    # the cable column of the curl stands 95 cm behind its body: move it behind this one
    hand = cable.grip('L')[0]
    at = np.array([-.13 - cable.pieces[0][1], 0, hips[2] - .95 - cable.pieces[0][3] - .35])
    c.pieces = [[p[0], p[1] + at[0], p[2], p[3] + at[2], *p[4:]] for p in cable.pieces]
    c.rigid, c.ways = cable.rigid, cable.ways + np.pad(at, (0, 4))
    c.moving, c.ends = cable.moving, cable.ends + np.tile(at, 2)
    strap = c.point('shin' + k, AT['knee' + k] * .10 + AT['ankle' + k] * .90)
    hand = hand + at
    keep = []
    for j in range(len(c.moving)):
        near = [np.linalg.norm(c.ends[:, j, h:h + 3] - hand, axis=1).max() for h in (0, 3)]
        if max(near) < .2:
            continue  # the handle
        if min(near) < .2:
            h = 0 if near[0] < near[1] else 3
            c.ends[:, j, h:h + 3] = strap
        keep.append(j)
    c.moving, c.ends = [c.moving[j] for j in keep], c.ends[:, keep]
    add(c, 0, .125, .125, STRAP, c.point('shin' + k, AT['knee' + k] * .17 + AT['ankle' + k] * .83), c.point('shin' + k, AT['knee' + k] * .04 + AT['ankle' + k] * .96))
    room(c, [-.6, 0, hips[2] - .9], [.6, 1.5, .9])
    c.view = [-1, .22, .62]
    return c


def reverse_nordic(lib):
    """From kneeling tall, one straight line from the knees to the head leans back."""
    c = lib.clip('nordic-hamstring-curl')
    still(c, 67)
    bare(c)
    c.seconds = 4.4
    knees = (c.P[0, c.j('shinL')] + c.P[0, c.j('shinR')]) / 2
    moved = [n for n in c.joints if not n.startswith(('shin', 'foot'))]
    for i, a in enumerate(46 * (1 - np.cos(np.linspace(0, 2 * np.pi, c.keys))) / 2):
        swing(c, i, moved, knees, about_x(-a))
        swing(c, i, ['head'], c.P[i, c.j('head')], about_x(a * .3))
    box(c, [-.36, 0, knees[2] - .85], [.36, .03, knees[2] + .28], BLUE)
    c.P[:, :, 1] += .012
    room(c, [-.5, 0, -1.5], [.5, 1.5, .5])
    c.view = [1, .2, .45]
    return c


def heels_up_squat(lib):
    """The heel-raised squat with one dumbbell held at the chest."""
    c, g = lib.clip('heel-elevated-dumbbell-front-squat'), lib.clip('dumbbell-goblet-squat')
    graft_arms(c, g)
    off = resample(g.bar - mids(g), c.keys)
    c.prop, c.held, c.bar = g.prop, None, mids(c) + off
    return c


# ---------- hips ----------

def smith_hip_thrust(lib):
    """The barbell hip thrust with the bar on the rails of the Smith machine."""
    c, m = lib.clip('barbell-hip-thrust'), lib.clip('smith-machine-squat')
    bar = c.bar
    # the machine's parts move in a straight line with the height of its bar
    hands = mids(m)[:, 1]
    hi, lo = hands.argmax(), hands.argmin()
    per = (m.ways[hi] - m.ways[lo]) / (hands[hi] - hands[lo])
    ways = m.ways[lo] + per * (bar[:, 1] - hands[lo])[:, None, None]
    bar_part = [j for j, r in enumerate(m.rigid) if r.endswith('-1')][0]
    # where the squat's bar is at this height, against where the hips have it
    z = mids(m)[lo, 2] + (bar[:, 1] - hands[lo]) * per[bar_part, 2]
    shift = np.array([0, 0, (bar[:, 2] - z).mean()])
    slip = bar[:, 2] - z - shift[2]
    ways = ways + np.pad(shift, (0, 4))
    ways[:, bar_part, 2] += slip
    c.pieces = c.pieces + [[p[0], p[1], p[2], p[3] + shift[2], *p[4:]] for p in m.pieces]
    c.rigid, c.ways, c.prop, c.bar = m.rigid, ways, None, None
    ends = np.repeat(m.ends[lo:lo + 1], c.keys, 0) + (m.ends[hi] - m.ends[lo]) / (hands[hi] - hands[lo]) * (bar[:, 1] - hands[lo])[:, None, None]
    c.moving, c.ends = [*c.moving, *m.moving], np.concatenate([c.ends, ends + np.tile(shift, 2)], 1)
    c.fixed = c.fixed + [[*p[:6], p[6] + shift[2], p[7], p[8], p[9] + shift[2]] for p in m.fixed]
    c.bounds = [np.minimum(c.bounds[0], m.bounds[0]).tolist(), np.maximum(c.bounds[1], m.bounds[1]).tolist()]
    c.slip = np.abs(slip).max()
    return c


def glute_bridge(lib):
    """The bridge from the floor with one dumbbell across the hips."""
    c, d = lib.clip('barbell-glute-bridge'), lib.clip('dumbbell-feet-elevated-glute-bridge')
    pieces, fixed = c.pieces, c.fixed
    bare(c)
    c.pieces, c.fixed = pieces, fixed
    graft_arms(c, d)
    R, P, E = square(resample(d.R, c.keys)), resample(d.P, c.keys), resample(d.ends, c.keys)
    a, b = d.j('pelvis'), c.j('pelvis')
    M = c.R[:, b] @ R[:, a].transpose(0, 2, 1)
    ends = np.einsum('kab,kjhb->kjha', M, E.reshape(c.keys, -1, 2, 3) - P[:, a][:, None, None]) + c.P[:, b][:, None, None]
    c.moving, c.ends = d.moving, ends.reshape(c.keys, -1, 6)
    return c


# ---------- arms and back ----------

def band_pull_apart(lib):
    """Standing, with the arms of the reverse pec deck and a band between the hands."""
    c, arms = lib.clip('dumbbell-lateral-raise'), lib.clip('reverse-pec-deck')
    still(c, arms.keys)
    bare(c)
    graft_arms(c, arms)
    (l, Rl), (r, Rr) = c.grip('L'), c.grip('R')
    add(c, 1, .032, .006, BAND, l, r)
    for p, R in ((l, Rl), (r, Rr)):
        x = R[:, :, 0]
        add(c, 1, .030, .012, BAND, p - x * .06, p + x * .06)
    room(c, [-1, 0, -.3], [1, 1.9, .8])
    c.view = [.55, .24, 1]
    return c


def seated_ez_oh_ext(lib):
    c = lib.clip('dumbbell-seated-overhead-tricep-extension')
    c.prop, c.held, c.bar = 'ez', None, mids(c)
    return c


def reverse_curl(lib):
    c = lib.clip('reverse-grip-barbell-curl')
    c.prop, c.bar = 'ez', mids(c)
    return c


# ---------- core ----------

def bench_plank(lib):
    """The plank with the forearms on a bench: the body turns up about the ankles, the upper arms stay upright."""
    c = lib.clip('front-plank-on-elbows')
    bare(c)
    top = .43
    body = [n for n in c.joints if not n.startswith('foot')]
    for i in range(c.keys):
        ankles = (c.P[i, c.j('footL')] + c.P[i, c.j('footR')]) / 2
        arm = c.P[i, c.j('upperL')] - ankles
        # the shoulders have to rise by the height of the bench
        reach, now = np.hypot(arm[1], arm[2]), np.arctan2(arm[1], abs(arm[2]))
        a = np.degrees(np.arcsin((arm[1] + top - .012) / reach) - now)
        swing(c, i, body, ankles, about_x(-a))
        for k in 'LR':
            swing(c, i, [n + k for n in ARM], c.P[i, c.j('upper' + k)], about_x(a))
    elbow, wrist = c.P[0, c.j('fore0L')], c.P[0, c.j('gripL')]
    cross_bench(c, top, (elbow[2] + wrist[2]) / 2 + .02, deep=.42)
    room(c, [-.5, 0, -1.5], [.5, 1.2, .6])
    return c


MAKE = {f.__name__: f for f in (leg_press_high, easy_treadmill, rest_walk, cable_leg_ext, reverse_nordic, heels_up_squat, smith_hip_thrust, glute_bridge, band_pull_apart, seated_ez_oh_ext, reverse_curl, bench_plank)}
TOUCH = {}
