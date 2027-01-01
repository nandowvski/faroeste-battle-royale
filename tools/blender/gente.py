# Gente do jogo, parte 1: corpo do MakeHuman (CC0) no esqueleto do jogo. Tudo em metros, y para cima, rosto em -z, lado direito em +x.
# Pose de montagem: braços abertos como no MakeHuman; o inverso dos ossos nessa pose vai para js/esqueleto.js, então a malha não passa duas vezes pelos pesos.
import numpy as np, math, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh
A3 = lambda *v: np.array(v, float); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); un = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
# osso: pai e posição de descanso (js/models.js HB); 16 e 17 dobram os quatro dedos; 18 é o revólver guardado (encolhe quando está na mão)
HB = [(-1, 0, .95, 0), (0, 0, .12, 0), (1, 0, .2, 0), (2, 0, .3, 0), (2, .178, .180, 0), (4, 0, -.29, 0), (5, 0, -.26, 0), (2, -.178, .180, 0), (7, 0, -.29, 0), (8, 0, -.26, 0), (0, .095, -.03, 0), (10, 0, -.44, 0), (11, 0, -.42, 0), (0, -.095, -.03, 0), (13, 0, -.44, 0), (14, 0, -.42, 0), (6, 0, -.095, 0), (9, 0, -.095, 0), (0, .095, -.03, 0)]
NO = len(HB); ESC = 1.035; CAB = 1.09
MAPA = {'root': {0: 1}, 'pelvis': {0: 1}, 'spine05': {0: .55, 1: .45}, 'spine04': {1: 1}, 'spine03': {1: .6, 2: .4}, 'spine02': {2: 1}, 'spine01': {2: 1}, 'breast': {2: 1}, 'clavicle': {2: 1}, 'shoulder01': {2: .72, 4: .28}, 'neck01': {2: .75, 3: .25}, 'neck02': {2: .4, 3: .6}, 'neck03': {2: .12, 3: .88},
        'upperarm01': {4: 1}, 'upperarm02': {4: 1}, 'lowerarm01': {5: 1}, 'lowerarm02': {5: .88, 6: .12}, 'wrist': {6: 1}, 'metacarpal': {6: 1}, 'finger1': {6: 1}, 'finger': {16: 1}, 'upperleg01': {10: .9, 0: .1}, 'upperleg02': {10: 1}, 'lowerleg': {11: 1}, 'foot': {12: 1}, 'toe': {12: 1}}
ESQ = {4: 7, 5: 8, 6: 9, 10: 13, 11: 14, 12: 15, 16: 17}
def mapa(n):
    b = n.split('.')[0]; l = '.L' in n; c = [k for k in MAPA if b.startswith(k)]
    if not c: return {3: 1}
    r = MAPA[max(c, key=len)]; return {ESQ.get(k, k) if l else k: v for k, v in r.items()}
class Base: pass
def gira(eixo, a): e = un(np.asarray(eixo, float)); K = A3([0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def minimo(a, b): return mh.gira(a, b)
def base(alvos, roupas=(), esc=ESC, rosto=None): # rosto: outra lista de alvos, só do pescoço para cima (o corpo segue igual, e as jaquetas servem em todos)
    c = mh.corpo(alvos); P = c['P'] * esc; P[:, 1] -= P[:13380, 1].min()
    if rosto: Q = mh.corpo(rosto)['P'] * esc; a, b = (mh.juntas(x)[mh.osso('neck02')['head']] for x in (P, Q)); k = ss(a[1] + .005, a[1] + .06, P[:, 1])[:, None]; P = P * (1 - k) + (Q - b + a) * k
    o = mh.juntas(P)[mh.osso('neck02')['head']]; P = o + (P - o) * (1 + (CAB - 1) * ss(o[1] - .005, o[1] + .05, P[:, 1]))[:, None] # cabeça um pouco maior, como nas imagens de referência
    J = mh.juntas(P); WM = mh.pesos(len(P)); W = np.zeros((len(P), NO))
    for n, w in WM.items():
        for k, v in mapa(n).items(): W[:, k] += w * v
    sem = W.sum(1) < 1e-6; W[sem, 3] = 1; W /= W.sum(1)[:, None]; R = Base(); vira = A3(-1, 1, -1); R.c = c; R.g = mh.grupos(c); R.roupa = {n: mh.veste(n, P) for n in roupas}
    R.P = P * vira; R.J = {k: v * vira for k, v in J.items()}; R.W = W; R.WM = WM; j = lambda b: R.J[mh.osso(b)['head']]; R.j = j
    for v in R.roupa.values(): v['P'] = v['P'] * vira; v['PW'] = np.array([sum(W[i] * k for i, k in w) for w in v['W']]); v['PW'] = np.clip(v['PW'], 0, None); v['PW'] /= v['PW'].sum(1)[:, None]
    # dedos: mão aberta do MakeHuman vira mão solta, dobrada nas três juntas
    R.palma = {}
    for s in 'RL':
        pu = j('wrist.' + s); f = un(j('finger3-1.' + s) - pu); ind = j('finger2-1.' + s) - j('finger5-1.' + s); a = un(ind - f * (ind @ f)); n = np.cross(f, a) if s == 'L' else np.cross(a, f) # para onde a palma olha
        R.palma[s] = (pu, f, a, n); eixo = np.cross(f, n); Q = R.P.copy()
        for d, an in ((2, (.30, .50, .30)), (3, (.40, .58, .34)), (4, (.46, .62, .36)), (5, (.50, .64, .38))):
            T = np.eye(4)
            for i in (1, 2, 3):
                o = R.J[mh.osso('finger%d-%d.%s' % (d, i, s))['head']]; G = np.eye(4); G[:3, :3] = gira(eixo, an[i - 1]); G[:3, 3] = o - G[:3, :3] @ o; T = T @ G; w = WM['finger%d-%d.%s' % (d, i, s)][:, None]; Q += w * (R.P @ T[:3, :3].T + T[:3, 3] - R.P)
        T = np.eye(4)
        for i, an in ((1, .10), (2, .22), (3, .30)): o = R.J[mh.osso('finger1-%d.%s' % (i, s))['head']]; G = np.eye(4); e2 = un(np.cross(R.J[mh.osso('finger1-3.' + s)['head']] - R.J[mh.osso('finger1-1.' + s)['head']], n + a * -.5)); G[:3, :3] = gira(e2, an); G[:3, 3] = o - G[:3, :3] @ o; T = T @ G; w = WM['finger1-%d.%s' % (i, s)][:, None]; Q += w * (R.P @ T[:3, :3].T + T[:3, 3] - R.P)
        R.P = Q
    # encaixe: cada osso do MakeHuman leva seu trecho para o osso do jogo, com o comprimento do jogo
    def R3(x, y, z): return np.stack([x, y, z], 1)
    M = [None] * NO; N = [None] * NO; E = [np.eye(3)] * NO; baixo = A3(0, -1, 0); rest = []
    for p, *o in HB: rest.append(A3(*o) + (rest[p] if p >= 0 else 0))
    for i, b in ((0, None), (1, 'spine04'), (2, 'spine02'), (3, 'neck02')): N[i] = (np.eye(3), A3(0, j('upperleg01.R')[1] + .03, 0) if i == 0 else A3(0, rest[i][1] + 0, 0)); M[i] = (np.eye(3), rest[i].copy())
    N[1] = (np.eye(3), A3(0, rest[1][1] + (N[0][1][1] - rest[0][1]) * .62, 0)); N[2] = (np.eye(3), A3(0, j('upperarm01.R')[1] - .180, 0)); N[3] = (np.eye(3), A3(0, rest[3][1] + (N[2][1][1] - rest[2][1]), 0))
    R.Rd = {}
    for s, (b, ca, pn, mn, L1, L2) in {'R': ((4, 5, 6, 16), 'upperarm01.R', 'lowerarm01.R', 'wrist.R', .29, .26), 'L': ((7, 8, 9, 17), 'upperarm01.L', 'lowerarm01.L', 'wrist.L', .29, .26)}.items():
        A, B_, C = j(ca), j(pn), j(mn); d1, d2 = un(B_ - A), un(C - B_); R1 = minimo(baixo, d1); q = R1.T @ d2; R1 = R1 @ gira(A3(0, 1, 0), math.atan2(-q[0], -q[2])); q = R1.T @ d2; R2 = R1 @ gira(A3(1, 0, 0), math.atan2(-q[2], -q[1])); pu, f, a, n = R.palma[s]; R3_ = R3(np.cross(-f, -a), -f, -a)
        ja = rest[b[0]]; jb = ja + d1 * L1; jc = jb + d2 * L2; M[b[0]], M[b[1]], M[b[2]] = (R1, ja), (R2, jb), (R3_, jc); N[b[0]], N[b[1]], N[b[2]] = (R1, A), (R2, B_), (R3_, C); E[b[0]] = np.diag([1, L1 / np.linalg.norm(B_ - A), 1]); E[b[1]] = np.diag([1, L2 / np.linalg.norm(C - B_), 1]); M[b[3]] = (R3_, jc + R3_ @ A3(0, -.095, 0)); N[b[3]] = (R3_, C + R3_ @ A3(0, -.095, 0)); R.Rd[s] = (d1, d2, A, B_, C)
    for s, b in (('R', (10, 11, 12)), ('L', (13, 14, 15))):
        A, B_, C = j('upperleg01.' + s), j('lowerleg01.' + s), j('foot.' + s); d1, d2 = un(B_ - A), un(C - B_); R1 = minimo(baixo, d1); q = R1.T @ d2; R2 = R1 @ minimo(baixo, q); ja = rest[b[0]]; jb = ja + d1 * .44; jc = jb + d2 * .42
        M[b[0]], M[b[1]], M[b[2]] = (R1, ja), (R2, jb), (np.eye(3), jc); N[b[0]], N[b[1]], N[b[2]] = (R1, A), (R2, B_), (np.eye(3), C); E[b[0]] = np.diag([1, .44 / np.linalg.norm(B_ - A), 1]); E[b[1]] = np.diag([1, .42 / np.linalg.norm(C - B_), 1]); R.pe = C[1]
    M[18] = (np.eye(3), rest[18].copy()); N[18] = (np.eye(3), rest[18] + N[0][1] - M[0][1]); R.M, R.N, R.E, R.rest = M, N, E, rest; return R
def encaixa(R, P, W): # do MakeHuman para a pose de montagem do jogo
    o = np.zeros_like(P)
    for i in range(NO):
        m = W[:, i] > 0
        if m.any(): r, a = R.N[i]; r2, b = R.M[i]; o[m] += W[m, i][:, None] * ((P[m] - a) @ r @ R.E[i].T @ r2.T + b)
    return o
def inversos(R): # matriz inversa de cada osso na pose de montagem, por colunas como o three.js espera
    L = []
    for r, t in R.M: m = np.eye(4); m[:3, :3] = r; m[:3, 3] = t; L.append(np.linalg.inv(m).T.reshape(-1).round(6).tolist())
    return L
def posa(R, P, W, rot={}): # pose do jogo: giros por osso (para conferir aqui mesmo)
    G = [None] * NO
    for i, (p, *o) in enumerate(HB): m = np.eye(4); m[:3, :3] = rot.get(i, np.eye(3)); m[:3, 3] = o; G[i] = m if p < 0 else G[p] @ m
    out = np.zeros_like(P)
    for i in range(NO):
        r, t = R.M[i]; m = np.eye(4); m[:3, :3] = r; m[:3, 3] = t; K = G[i] @ np.linalg.inv(m); out += W[:, i][:, None] * (P @ K[:3, :3].T + K[:3, 3])
    return out
lados = lambda n, k: [(n % s, k) for s in 'lr']
MAGRO = [('measure/measure-waist-circ-decr', .55), ('measure/measure-hips-circ-decr', .35), ('measure/measure-neck-height-incr', .35), ('torso/torso-vshape-incr', .35)] + lados('armslegs/%s-upperleg-fat-decr', .5) + lados('armslegs/%s-upperarm-fat-decr', .5)
MASC = [('macrodetails/caucasian-male-young', 1.), ('macrodetails/universal-male-young-averagemuscle-averageweight', .15), ('macrodetails/universal-male-young-maxmuscle-averageweight', .15), ('macrodetails/universal-male-young-averagemuscle-minweight', .35), ('macrodetails/universal-male-young-maxmuscle-minweight', .35)] + MAGRO
FEM = [('macrodetails/caucasian-female-young', 1.), ('macrodetails/universal-female-young-averagemuscle-averageweight', .6), ('macrodetails/universal-female-young-averagemuscle-minweight', .4), ('measure/measure-waist-circ-decr', .5), ('measure/measure-neck-height-incr', .3)]
