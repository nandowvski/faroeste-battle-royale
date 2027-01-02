# O dorminhoco do cabaré: rosto, mãos e mangas das peças livres do jogo; pernas e pés do MakeHuman (CC0); cabelo, camisolão listrado e tatuagens feitos aqui.
# uso: MHREPO=<clone de github.com/makehumancommunity/makehuman> python tools/dorminhoco.py   ->  assets/p_dorminhoco.bin
import sys, os, json, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); src = open(AQ + '/vendedor.py').read().split('PRETO, COLETE')[0]; exec(src)
D = os.environ.get('MHREPO', '/tmp/as/mh/mhgit') + '/makehuman/data/'; os.environ['MH'] = D; sys.path.insert(0, AQ + '/blender'); import mh
import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
def corpo_obj(alvos):
    P, F, G, g = [], [], [], ''
    for l in open(D + '3dobjs/base.obj'):
        w = l.split()
        if not w: continue
        if w[0] == 'v': P.append([float(x) for x in w[1:4]])
        elif w[0] == 'g': g = w[1]
        elif w[0] == 'f': F.append([int(x.split('/')[0]) - 1 for x in w[1:5]]); G.append(g)
    P = np.array(P)
    for n, k in alvos:
        for l in open(D + 'targets/' + n + '.target'):
            w = l.split()
            if len(w) == 4 and w[0][0] != '#': P[int(w[0])] += np.array([float(x) for x in w[1:]]) * k
    return dict(P=P * .1, F=np.array([f if len(f) == 4 else f + f[-1:] for f in F]), G=np.array(G), b=None)
mh.corpo = corpo_obj; mh.grupos = lambda c: []; import gente as G
ok = lambda L: [(n, k) for n, k in L if os.path.exists(D + 'targets/' + n + '.target')]; B0 = G.base(ok(G.MASC)); CP = G.encaixa(B0, B0.P, B0.W); F0, G0 = B0.c['F'], B0.c['G']
def normais(P, T): n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); o = np.zeros_like(P); [np.add.at(o, T[:, k], n) for k in range(3)]; return o / (np.linalg.norm(o, axis=1)[:, None] + 1e-12)
def quatro(W): i = np.argsort(-W, 1)[:, :4]; v = np.take_along_axis(W, i, 1); v = np.round(v / v.sum(1)[:, None] * 255).astype(int); v[:, 0] += 255 - v.sum(1); return i, v
def grupo(g, P, T, N, W, C, sup, t=''): si, sw = quatro(W); c = np.zeros((len(P), 4)); c[:, :3] = srgb(np.clip(np.broadcast_to(np.asarray(C, float), (len(P), 3)), 0, 1)) * 255 + .5; c[:, 3] = 255 - 20 * sup; return dict(m='dorminhoco', g=g, t=t, l=None, p=P, nr=N, c=np.clip(c, 0, 255).astype(np.uint8), si=si, sw=sw, u=None, f=None, ix=T)
L = []; TRI = {}; cb = le('p_cowboy.bin'); xe = le('p_xerife.bin'); ja = le('p_jaqueta.bin'); PELE = (1.30, 1.27, 1.26)
def tinge(g, k): c = lin(g['c'][:, :3] / 255.) * k; g['c'][:, :3] = np.clip(srgb(np.clip(c, 0, 1)) * 255, 0, 255)
for g in cb:
    if g['m'] != 'cowboy': continue
    if g['g'] in ('rosto', 'bracos'):
        if g['g'] == 'rosto' and len(g['p']) < 400: fica(g, g['p'][:, 1] > 1.492) # o resto do pescoço vem com o peito
        if len(g['p']) < 400: cor(g, MED, None, .45)
        else: tinge(g, PELE); MED = MED if g['g'] == 'bracos' and 'MED' in globals() and False else np.median(lin(g['c'][:, :3] / 255.), 0)
        g['m'] = 'dorminhoco'; L.append(g)
    if g['g'] == 'olhos': OL = g
PRET = (.030, .019, .013)
# pernas e pés nus
an_ = B0.W[F0][:, :, [5, 6, 8, 9, 16, 17]].sum(2).mean(1); m = (G0 == 'body') & (CP[F0][:, :, 1].max(1) < 1.545) & (an_ < .62) & ((CP[F0][:, :, 1].mean(1) < .86) | (CP[F0][:, :, 1].mean(1) > 1.10)); Fq = F0[m]; T = np.concatenate([Fq[:, [0, 1, 2]], Fq[:, [0, 2, 3]]]); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; us, inv = np.unique(T, return_inverse=True); T = inv.reshape(-1, 3); P = CP[us]; W = B0.W[us]; N = normais(P, T)
ce = P - np.stack([np.sign(P[:, 0]) * .13, P[:, 1], np.full(len(P), .01)], 1)
if (N * ce).sum(1).mean() < 0: T = T[:, ::-1]; N = -N
P = P - N * .0016 * (((P[:, 1] > 1.47) | ((P[:, 1] < 1.30) & (P[:, 1] > .95)))[:, None]); pele = np.median(lin(next(g for g in L if g['g'] == 'bracos' and len(g['p']) > 500)['c'][:, :3] / 255.), 0) * (.80, .69, .62); rn = np.random.default_rng(2); C = pele * (1 + .10 * np.sin(P @ np.array([31., 17, 23]))[:, None]) * np.where(P[:, 1:2] < .05, (1.06, .93, .9), 1.) * np.where(P[:, 1:2] > 1.1, .96, 1.); L.append(grupo('pernas', P, T, N, W, C, 6)); PERNA = (P, T, W)
# camisolão listrado: anel de pano que segue a camisa até a cintura e cai reto até os joelhos
bq = F0[(G0 == 'body') & (B0.W[F0][:, :, [4, 5, 6, 7, 8, 9, 16, 17]].sum(2).max(1) < .55) & (CP[F0][:, :, 1].min(1) > .86)]; TC = np.concatenate([bq[:, [0, 1, 2]], bq[:, [0, 2, 3]]]); Sc = BVHTree.FromPolygons([tuple(p) for p in CP], [tuple(int(i) for i in t) for t in TC]); Wc = B0.W; nu, nv = 112, 44; ys = np.concatenate([np.linspace(1.43, 1.02, 24), np.linspace(1.0, .50, 20)]); BAR = np.array([.008 * np.sin(j / nu * 2 * np.pi * 5) for j in range(nu)]); TOPO = lambda a: 1.385 + .030 * max(0, -np.cos(a)) ** 4; Y_ = lambda i, j: (TOPO(j / nu * 2 * np.pi) + (1.02 - TOPO(j / nu * 2 * np.pi)) * i / 23) if i < 24 else 1.0 + (.50 + BAR[j] - 1.0) * (i - 24) / 19; Q = np.zeros((nv, nu, 3)); WQ = np.zeros((nv, nu, 19))
def raio_cam(y, a):
    o = Vector((0, y, -.01)); d = Vector((np.sin(a), 0, -np.cos(a))); r = Sc.ray_cast(o + d * .6, -d, .6); return None if r[0] is None else (.6 - r[3] + .012, r[2])
for i, yy in enumerate(ys):
    for j in range(nu):
        yy = Y_(i, j); a = j / nu * 2 * np.pi; h = raio_cam(max(yy, 1.02), a); r = h[0] if h else .11; el = lambda a_, b_: 1 / np.hypot(np.sin(a) / a_, np.cos(a) / b_); ba = np.exp(-((yy - 1.10) / .17) ** 2); r = np.clip(r, el(.172, .125), el(.205, .140)) + .012 + .078 * ba * max(0, np.cos(a)) ** 1.3 + .020 * ba; k = np.clip((1.02 - yy) / .5, 0, 1); dob = .012 * np.sin(a * 9 + 1) * (.35 + k) + .006 * np.sin(a * 17); R0 = np.hypot(.215 * np.sin(a), .165 * np.cos(a)); rr = (r + .012) * (1 - k ** .6) + (R0 + .035 * k) * k ** .6 + dob; Q[i, j] = (np.sin(a) * rr, yy, -.01 - np.cos(a) * rr)
        if h: t = TC[h[1]]; WQ[i, j] = Wc[t].mean(0)
        else: WQ[i, j, 2] = 1
        if yy < 1.02: q = ss(1.02, .55, yy); e = .5 + .5 * np.clip(Q[i, j, 0] / .12, -1, 1); w = np.zeros(19); w[0] = 1 - q * .9; w[10] = q * .9 * e; w[13] = q * .9 * (1 - e); WQ[i, j] = w
for _ in range(3): Q[1:-1] = (Q[:-2] + Q[2:] + 2 * Q[1:-1] + np.roll(Q, 1, 1)[1:-1] + np.roll(Q, -1, 1)[1:-1]) / 6; WQ = (np.roll(WQ, 1, 1) + np.roll(WQ, -1, 1) + 2 * WQ) / 4
AZUL, PRE_, BRA_ = np.array((.030, .135, .50)), np.array((.012, .012, .014)), np.array((.80, .79, .75)); FAIXA = lambda i, j: (PRE_ if i >= nv - 3 else BRA_) if i >= nv - 5 else PRE_ if j % 8 == 0 else BRA_ if j % 8 == 1 else AZUL
def listra(P, T, N, W, v, cor_): # corta cada triângulo em 16 e pinta por faixas
    for _ in range(2): a, b, c = T.T; n = len(P); m = len(T); P = np.concatenate([P, (P[a] + P[b]) / 2, (P[b] + P[c]) / 2, (P[c] + P[a]) / 2]); N = np.concatenate([N, N[a] + N[b], N[b] + N[c], N[c] + N[a]]); W = np.concatenate([W, (W[a] + W[b]) / 2, (W[b] + W[c]) / 2, (W[c] + W[a]) / 2]); v = np.concatenate([v, (v[a] + v[b]) / 2, (v[b] + v[c]) / 2, (v[c] + v[a]) / 2]); i = np.arange(m); ab, bc, ca = n + i, n + m + i, n + 2 * m + i; T = np.concatenate([np.stack(q, 1) for q in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))])
    k = T.reshape(-1); C = np.repeat(np.array([cor_(x) for x in v[T].mean(1)]), 3, 0); N = N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9); q, i1, inv = np.unique(np.round(np.concatenate([P[k], C], 1), 5), axis=0, return_index=True, return_inverse=True); k = k[i1]; return P[k], inv.reshape(-1, 3), N[k], W[k], C[i1]
Pv, Tv, Cv, Wv = [], [], [], []; i4 = lambda i, j: (i, j % nu)
Nq = np.cross(np.roll(Q, -1, 1) - np.roll(Q, 1, 1), np.gradient(Q, axis=0)); Nq /= np.linalg.norm(Nq, axis=2)[..., None] + 1e-9
if (Nq * (Q - Q.mean(1, keepdims=True))).sum() < 0: Nq = -Nq
Nv = []
for i in range(nv - 1):
    for j in range(nu):
        b = len(Pv)
        for a_, b_ in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)): q = i4(a_, b_); Pv.append(Q[q]); Nv.append(Nq[q]); Wv.append(WQ[q]); Cv.append(FAIXA(i, j) * (.90 + .10 * np.sin(b_ * 9 / nu * 2 * np.pi + 1) * min(1, a_ / 24)))
        Tv += [[b, b + 1, b + 2], [b, b + 2, b + 3]]
Pv, Nv, Cv, Wv, Tv = map(np.array, (Pv, Nv, Cv, Wv, Tv)); fn = np.cross(Pv[Tv[:, 1]] - Pv[Tv[:, 0]], Pv[Tv[:, 2]] - Pv[Tv[:, 0]])
if (fn * Nv[Tv[:, 0]]).sum() < 0: Tv = Tv[:, ::-1]
L.append(grupo('camisola', Pv, Tv, Nv, Wv, Cv, 5)); L.append(grupo('camisola', Pv - Nv * .004, Tv[:, ::-1], -Nv, Wv, Cv * .45, 5))
from scipy.spatial import cKDTree
_b = CP[np.unique(F0[(G0 == 'body')])]; _n = _b[(_b[:, 1] > 1.49) & (_b[:, 1] < 1.53) & (abs(_b[:, 0]) < .03)]; ZC = (_n[:, 2].min() + _n[:, 2].max()) / 2; print('pescoço', ZC, _n[:, 2].min(), _n[:, 2].max())
# ombros e mangas curtas, verdes, com o punho amarelo
Nb = normais(CP, np.concatenate([F0[:, [0, 1, 2]], F0[:, [0, 2, 3]]])); cb_ = CP[F0].mean(1); wa = B0.W[F0][:, :, [4, 7]].sum(2).mean(1); wf = B0.W[F0][:, :, [5, 6, 8, 9, 16, 17]].sum(2).mean(1); ma = (G0 == 'body') & (((cb_[:, 1] > 1.335) & (np.hypot(cb_[:, 0], cb_[:, 2] - ZC) > .118) & (cb_[:, 1] < 1.53)) | (wa > .5)) & (wf < .22); q_ = F0[ma]; T = np.concatenate([q_[:, [0, 1, 2]], q_[:, [0, 2, 3]]]); us, inv = np.unique(T, return_inverse=True); T = inv.reshape(-1, 3); sg = np.sign((Nb[us] * (CP[us] - np.array([0, 1.3, 0]))).sum()); wv = B0.W[us][:, [5, 6, 8, 9, 16, 17]].sum(1); P = CP[us] + Nb[us] * sg * (.020 + .008 * ss(.0, .2, wv))[:, None]
SB = BVHTree.FromPolygons([tuple(p) for p in CP], [tuple(int(i) for i in t) for q in F0[(G0 == 'body') & (CP[F0][:, :, 1].max(1) < 1.56)] for t in (q[[0, 1, 2]], q[[0, 2, 3]])])
def gola(a, rr=.096):
    while True:
        h = SB.ray_cast(Vector((np.sin(a) * rr, 1.60, ZC - np.cos(a) * rr)), Vector((0, -1, 0)), .4)
        if h[0] is not None and h[0][1] > 1.415: return np.array(h[0]) + np.array([0, .016, 0])
        rr -= .004
N = normais(P, T)
if (N * Nb[us] * sg).sum() < 0: T = T[:, ::-1]; N = -N
ab_ = np.abs(P[:, 0]) * .72 + (1.5 - P[:, 1]) * .69; CO = np.tile(AZUL * .4, (len(P), 1)); L.append(grupo('camisola', P - N * .004, T[:, ::-1], -N, B0.W[us], CO, 5)); PUNHO = np.percentile(ab_[wv > .09], 35); L.append(grupo('camisola', *(lambda q: (q[0], q[1], q[2], q[3], q[4], 5))(listra(P, T, N, B0.W[us], ab_, lambda x: AZUL if x > PUNHO else PRE_ if int((PUNHO - x) / .030) % 2 else BRA_))))
ng, mg = 72, 8; kn = 14; FO = np.zeros((kn, ng, 3))
for j in range(ng): # do pescoço até onde o ombro começa a cair
    a = j / ng * 2 * np.pi; g0 = gola(a, .088); r0 = np.hypot(g0[0], g0[2] - ZC); hs = []
    for rr in np.linspace(r0, .165, 30):
        h = SB.ray_cast(Vector((np.sin(a) * rr, 1.60, ZC - np.cos(a) * rr)), Vector((0, -1, 0)), .4)
        if h[0] is None or h[0][1] < 1.335: break
        hs.append(np.array(h[0]) + np.array(h[1]) * np.sign(h[1][1]) * .0245)
    hs = np.array(hs if len(hs) > 1 else [g0, g0 + np.array([np.sin(a) * .012, -.012, -np.cos(a) * .012])]); FO[:, j] = np.stack([np.interp(np.linspace(0, len(hs) - 1, kn), np.arange(len(hs)), hs[:, c]) for c in range(3)], 1)
for _ in range(5): FO = (np.roll(FO, 1, 1) + np.roll(FO, -1, 1) + 2 * FO) / 4
P = FO.reshape(-1, 3); T = np.array([t for i in range(kn - 1) for j in range(ng) for a, b, c, d in [(i * ng + j, i * ng + (j + 1) % ng, (i + 1) * ng + (j + 1) % ng, (i + 1) * ng + j)] for t in ([a, b, c], [a, c, d])]); N = normais(P, T)
if N[:, 1].sum() < 0: T = T[:, ::-1]; N = -N
wi = cKDTree(CP[:len(B0.W)]).query(P, 4)[1]; w = B0.W[wi].mean(1); ab_ = np.abs(P[:, 0]) * .72 + (1.5 - P[:, 1]) * .69; L.append(grupo('camisola', *(lambda q: (q[0], q[1], q[2], q[3], q[4], 5))(listra(P, T, N, w, ab_, lambda x: PRE_ if int((PUNHO - x) / .030) % 2 else BRA_)))); L.append(grupo('camisola', P - N * .004, T[:, ::-1], -N, w, AZUL * .4, 5)); yg = FO[0]
P = np.array([yg[i] + np.array([np.sin(i / ng * 2 * np.pi), 0, -np.cos(i / ng * 2 * np.pi)]) * np.cos(b) * .013 + np.array([0, 1, 0]) * np.sin(b) * .013 for i in range(ng) for b in np.arange(mg) / mg * 2 * np.pi]); N = (P - np.repeat(yg, mg, 0)) / .013; T = np.array([t for i in range(ng) for j in range(mg) for a, b, c, d in [(i * mg + j, i * mg + (j + 1) % mg, (i + 1) % ng * mg + (j + 1) % mg, (i + 1) % ng * mg + j)] for t in ([a, b, c], [a, c, d])])
if (np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ N[T[0, 0]]) < 0: T = T[:, ::-1]
w = np.zeros((len(P), 19)); w[:, 2] = 1; L.append(grupo('camisola', P, T, N, w, AZUL, 5))
# cabelo curto e cheio, e sobrancelhas: fio por fio, na superfície da cabeça
ro = next(g for g in L if g['g'] == 'rosto' and len(g['p']) > 400); CAB = BVHTree.FromPolygons([tuple(p) for p in ro['p']], [tuple(int(i) for i in t) for t in ro['ix']]); C0 = np.array([0, 1.755, -.050]); rc = np.random.default_rng(7)
def na_cabeca(d): h = CAB.ray_cast(Vector(C0 + d * .35), Vector(-d), .35); return None if h[0] is None else (np.array(h[0]), np.array(h[1]) * np.sign(np.array(h[1]) @ d))
LX = np.radians([0, 25, 45, 58, 68, 74, 88, 94, 118, 132, 155, 180]); LY = [1.812, 1.813, 1.806, 1.786, 1.765, 1.716, 1.706, 1.752, 1.748, 1.690, 1.655, 1.648]
def borda(p): a = abs(np.arctan2(p[0], -(p[2] - C0[2]))); return p[1] - np.interp(a, LX, LY)
from scipy.spatial import cKDTree; ARV = cKDTree(ro['p']); RC = lin(ro['c'][:, :3] / 255.); pele_em = lambda p: RC[ARV.query(p, 6)[1]].mean(0)
na, nb = 120, 62; K = {}; PP, NN, CC = [], [], []
for i in range(nb + 1):
    for j in range(na): e = np.pi / 2 - i / nb * 2.35; a = j / na * 2 * np.pi; d = np.array([np.sin(a) * np.cos(e), np.sin(e), -np.cos(a) * np.cos(e)]); h = na_cabeca(d); K[i, j] = (h, borda(h[0]) if h else -1)
IDX = {}; Tc = []
def vert(i, j):
    j %= na
    if (i, j) not in IDX: h, b = K[i, j]; IDX[i, j] = len(PP); alto = ss(1.74, 1.83, h[0][1]); PP.append(h[0] + h[1] * ((.004 + .009 * alto) * ss(-.004, .022, b) + .0008 + .0018 * rc.random())); q = ss(-.001, .020, b) ** .6 * .97; CC.append(np.array(PRET) * rc.uniform(.7, 1.25) * q + pele_em(h[0]) * (1 - q))
    return IDX[i, j]
for i in range(nb):
    for j in range(na):
        q = [(i, j), (i, (j + 1) % na), (i + 1, (j + 1) % na), (i + 1, j)]
        if any(K[k][0] is None for k in q) or max(K[k][1] for k in q) < 0: continue
        v = [vert(*k) for k in q]; Tc += [[v[0], v[1], v[2]], [v[0], v[2], v[3]]]
PP, Tc = np.array(PP), np.array(Tc); N = normais(PP, Tc)
if (N * (PP - C0)).sum() < 0: Tc = Tc[:, ::-1]; N = -N
def so_cabeca(n): w = np.zeros((n, 19)); w[:, 3] = 1; return w
L.append(grupo('cabelo', PP, Tc, N, so_cabeca(len(PP)), np.array(CC), 8))
def fios(L_): # (raiz, normal, direção, comprimento, largura, tom)
    P, N, C, T = [], [], [], []
    for p, n, d, c, l, k in L_:
        l_ = np.cross(d, n); l_ /= np.linalg.norm(l_) + 1e-9; b = len(P); m_ = p + d * c * .55 + n * c * .10; f = p + d * c; P += [p - l_ * l, p + l_ * l, m_ - l_ * l * .8, m_ + l_ * l * .8, f]; N += [n] * 5; C += [np.array(PRET) * k * x for x in (.7, .7, 1, 1, 1.3)]; T += [[b, b + 1, b + 3], [b, b + 3, b + 2], [b + 2, b + 3, b + 4]]
    P, N, C, T = map(np.array, (P, N, C, T)); fn = (np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]) * N[T[:, 0]]).sum(1) < 0; T[fn] = T[fn][:, ::-1]; return P, T, N, so_cabeca(len(P)), C, 8
LF = []
while len(LF) < 3600:
    d = rc.normal(0, 1, 3); d /= np.linalg.norm(d)
    if d[1] < -.75: continue
    h = na_cabeca(d)
    if not h or borda(h[0]) < .004 + .006 * rc.random(): continue
    p, n = h; alto = ss(1.77, 1.83, p[1]); b = ss(0, .025, borda(p)); fl = np.array([.35 * np.sign(p[0] + .02) * (1 - alto) * 0 + .35 * alto, -.95 * (1 - alto), -.9 * alto]) + rc.normal(0, .22, 3); fl -= n * (fl @ n); fl /= np.linalg.norm(fl) + 1e-9; d2 = fl + n * (.16 + .18 * alto); d2 /= np.linalg.norm(d2); LF.append((p + n * (.002 + (.003 + .008 * alto) * b), n, d2, (.0055 + .0125 * alto) * (.45 + .55 * b) * rc.uniform(.8, 1.2), .0014, rc.uniform(.8, 1.9)))
L.append(grupo('cabelo', *fios(LF)))
LF = []
for s_ in (1, -1):
    for _ in range(230):
        t = rc.random(); x = .017 + .046 * t; y = 1.7385 + .0065 * np.sin(min(1, t * 1.25) * np.pi * .62) - .010 * max(0, t - .6) + rc.normal(0, .0017) * (1 - .55 * t); h = CAB.ray_cast(Vector((x * s_, y, -.35)), Vector((0, 0, 1)), .5)
        if h[0] is None: continue
        n = np.array(h[1]); n *= -np.sign(n[2]); d = np.array([s_ * .95, .32 * (1 - 1.7 * t), 0.]); d -= n * (d @ n); d = d / np.linalg.norm(d) + n * .08; LF.append((np.array(h[0]) + n * .0008, n, d, .0085 * rc.uniform(.8, 1.15), .0006, rc.uniform(.8, 1.3)))
L.append(grupo('sobrancelha', *fios(LF)))
# bigode aparado e cavanhaque ralo: sombra na pele e fios curtos
def na_cara(x, y): h = CAB.ray_cast(Vector((x, y, -.35)), Vector((0, 0, 1)), .5); return None if h[0] is None else (np.array(h[0]), np.array(h[1]) * -np.sign(h[1][2]))
def pelo(x, y):
    x = abs(x); b = ss(.0068, .0030, abs(y - (1.6490 - .34 * max(0, x - .008)))) * ss(.036, .029, x); q = ss(.030, .016, x) * ss(1.583, 1.588, y) * ss(1.611, 1.603, y); m = ss(.0065, .003, x) * ss(1.600, 1.604, y) * ss(1.618, 1.614, y); l = ss(.0048, .002, abs(x - .0335)) * ss(1.590, 1.598, y) * ss(1.640, 1.632, y); return b, max(q * .80, m * .8, l * .45)
nx, ny = 52, 52; P, C, mm_ = [], [], []
for i in range(ny + 1):
    for j in range(nx + 1): x, y = (j / nx - .5) * .092, 1.566 + .096 * i / ny; h_ = na_cara(x, y); h = h_ or (np.array([x, y, 1. + i]), np.array([0, 0, -1.])); k = max(pelo(x, y)); mm_.append(k); P.append(h[0] + h[1] * .0007); C.append(pele_em(h[0]) * (1 - .78 * k) + np.array(PRET) * .78 * k)
T = np.array([t for i in range(ny) for j in range(nx) for a, b, c, d in [(i * (nx + 1) + j, i * (nx + 1) + j + 1, (i + 1) * (nx + 1) + j + 1, (i + 1) * (nx + 1) + j)] if max(mm_[a], mm_[b], mm_[c], mm_[d]) > .02 and np.ptp([P[q][2] for q in (a, b, c, d)]) < .005 for t in ([a, b, c], [a, c, d])]); P = np.array(P); N = normais(P, T)
if N[T[:, 0], 2].sum() > 0: T = T[:, ::-1]; N = -N
us, inv = np.unique(T, return_inverse=True); L.append(grupo('bigode', P[us], inv.reshape(-1, 3), N[us], so_cabeca(len(us)), np.array(C)[us], 6)); LF = []
while len(LF) < 900:
    x, y = rc.uniform(-.045, .045), rc.uniform(1.568, 1.66); b, q = pelo(x, y)
    if rc.random() > max(b, q * .55): continue
    h = na_cara(x, y)
    if not h: continue
    n = h[1]; d = np.array([np.sign(x) * .55 * (b > q), -1, 0]) + rc.normal(0, .18, 3); d -= n * (d @ n); d = d / np.linalg.norm(d) + n * .22; d /= np.linalg.norm(d); LF.append((h[0] + n * .0006, n, d, (.0062 if b > q else .0042) * rc.uniform(.7, 1.2), .00055, rc.uniform(.8, 1.6)))
L.append(grupo('bigode', *fios(LF)))
# olhos fechados: pálpebra por cima do olho e a linha dos cílios
for s_ in (1, -1):
    o_ = OL['p'][OL['p'][:, 0] * s_ > 0]; c = (o_.min(0) + o_.max(0)) / 2; R_ = (o_[:, 0].max() - o_[:, 0].min()) / 2 * 1.10; nn, mm = 26, 24; P, C_ = [], []; tp = np.median(lin([g for g in L if g['g'] == 'rosto'][0]['c'][:, :3] / 255.), 0) * (.86, .74, .69)
    for i in range(nn + 1):
        for j in range(mm + 1): u_ = (i / nn - .5) * 2.1; v_ = (j / mm - .5) * 2.5; P.append(c + np.array([np.sin(v_) * np.cos(u_), np.sin(u_), -np.cos(v_) * np.cos(u_)]) * R_); vo = v_ * s_; li = np.exp(-((u_ + .46 - .16 * v_ * v_ + .05 * vo) / .075) ** 2) * ss(1.12, .9, abs(v_)); do = np.exp(-((u_ - .42 + .20 * v_ * v_) / .07) ** 2) * ss(1.1, .6, abs(v_)); C_.append(tp * (1 - .90 * li) * (1 - .45 * do))
    P = np.array(P); T = np.array([t for i in range(nn) for j in range(mm) for a, b, c2, d in [(i * (mm + 1) + j, i * (mm + 1) + j + 1, (i + 1) * (mm + 1) + j + 1, (i + 1) * (mm + 1) + j)] for t in ([a, b, c2], [a, c2, d])]); N = normais(P, T)
    if (N * (P - c)).sum() < 0: T = T[:, ::-1]; N = -N
    w = np.zeros((len(P), 19)); w[:, 3] = 1; L.append(grupo('palpebra', P, T, N, w, np.array(C_), 6))
# tatuagens: desenho próprio, quadradinho por quadradinho, colado na pele
from PIL import Image, ImageDraw, ImageFont
def tinta(n):
    W_, H_ = 480, 560; im = Image.new('L', (W_, H_), 0); d = ImageDraw.Draw(im); est = lambda x, y, r, c=255: d.polygon([(x + np.sin(i * np.pi / 5) * (r if i % 2 == 0 else r * .42), y - np.cos(i * np.pi / 5) * (r if i % 2 == 0 else r * .42)) for i in range(10)], fill=c); faixa = lambda y, h: d.rectangle((0, y, W_, y + h), fill=255)
    def dentes(y, h, n_, inv=False): [d.polygon([(W_ / n_ * i, y if inv else y + h), (W_ / n_ * (i + 1), y if inv else y + h), (W_ / n_ * (i + .5), y + h if inv else y)], fill=255) for i in range(n_)]
    def losangos(y, h, n_): faixa(y, h); [(d.polygon([(W_ / n_ * (i + .5), y + 8), (W_ / n_ * (i + .9), y + h / 2), (W_ / n_ * (i + .5), y + h - 8), (W_ / n_ * (i + .1), y + h / 2)], fill=0), d.polygon([(W_ / n_ * (i + .5), y + h * .32), (W_ / n_ * (i + .68), y + h / 2), (W_ / n_ * (i + .5), y + h * .68), (W_ / n_ * (i + .32), y + h / 2)], fill=255)) for i in range(n_)]
    def corda(y, n_): [d.line((W_ / n_ * i, y + 22, W_ / n_ * (i + 1), y), fill=255, width=12) for i in range(-1, n_)]
    def montes(y, h): d.polygon([(0, y + h)] + [(x, y + (0 if (x // 60) % 3 == 0 else h * .45 if (x // 60) % 3 == 1 else h * .2)) for x in range(0, W_ + 1, 30)] + [(W_, y + h)], fill=255); [d.line((0, y + h - 14 - 16 * q, W_, y + h - 14 - 16 * q), fill=0, width=5) for q in range(2)]
    def roda(x, y, r): d.ellipse((x - r, y - r, x + r, y + r), fill=255); d.ellipse((x - r * .78, y - r * .78, x + r * .78, y + r * .78), fill=0); [d.line((x, y, x + np.cos(a) * r * .85, y + np.sin(a) * r * .85), fill=255, width=9) for a in np.arange(8) * np.pi / 4]; d.ellipse((x - r * .25, y - r * .25, x + r * .25, y + r * .25), fill=255)
    def cacto(x, y, h): w = h * .11; d.rounded_rectangle((x - w, y, x + w, y + h), int(w), fill=255); d.line((x, y + h * .62, x - h * .3, y + h * .62, x - h * .3, y + h * .3), fill=255, width=int(w * 1.6), joint='curve'); d.line((x, y + h * .5, x + h * .3, y + h * .5, x + h * .3, y + h * .16), fill=255, width=int(w * 1.6), joint='curve')
    if n == 0: dentes(0, 40, 12); faixa(40, 14); losangos(70, 90, 6); corda(172, 16); [roda(x, 262, 54) for x in (80, 240, 400)]; [est(x, 262, 24) for x in (160, 320)]; faixa(330, 10); montes(350, 90); dentes(456, 44, 10, True); faixa(512, 18); faixa(540, 10)
    elif n == 1: faixa(0, 20); corda(30, 14); [cacto(x, 66, 120) for x in (70, 230, 390)]; [est(x, 120, 28) for x in (150, 310, 465)]; faixa(196, 12); losangos(220, 100, 5); dentes(330, 46, 9); faixa(378, 12); [roda(x, 446, 42) for x in (60, 180, 300, 420)]; corda(500, 16); faixa(536, 16)
    else: dentes(0, 46, 10); losangos(50, 84, 6); [cacto(x, 148, 130) for x in (110, 370)]; roda(240, 214, 62); [est(x, 170, 26) for x in (30, 450)]; montes(286, 90); faixa(388, 12); corda(408, 15); [est(x, 462, 26) for x in range(40, 480, 80)]; dentes(496, 40, 12, True); faixa(544, 12)
    return (np.asarray(im.resize((96, 112), Image.LANCZOS)) > 118)[:, ::-1]
def tatua(P0, T0, W0, osso, y0, y1, ang, abre_, des): # em volta do osso, entre y0 e y1 metros abaixo da junta
    S = BVHTree.FromPolygons([tuple(p) for p in P0], [tuple(int(i) for i in t) for t in T0]); m = M[osso]; o, ax = m[:3, 3], -m[:3, 1]; ex, ez = m[:3, 0], m[:3, 2]; H, L_ = des.shape; Pn, Tn, Nn, Wn = [], [], [], []
    def pt(i, j):
        a = ang + (j / L_ - .5) * abre_; d = ex * np.sin(a) - ez * np.cos(a); c = o + ax * (y0 + (y1 - y0) * i / H); h = S.ray_cast(Vector(c + d * .2), Vector(-d), .2); return None if h[0] is None else (np.array(h[0]) + np.array(h[1]) * .0012, np.array(h[1]), W0[T0[h[2]]].mean(0))
    K = {}
    for i in range(H):
        j = -1
        while j < L_ - 1:
            j += 1
            if not des[i, j]: continue
            j0 = j
            while j + 1 < L_ and j + 1 - j0 < 4 and des[i, j + 1]: j += 1
            q = [K[k] if k in K else K.setdefault(k, pt(*k)) for k in ((i, j0), (i, j + 1), (i + 1, j + 1), (i + 1, j0))]
            if any(x is None for x in q): continue
            b = len(Pn); [(Pn.append(x[0]), Nn.append(x[1]), Wn.append(x[2])) for x in q]; f = np.cross(q[1][0] - q[0][0], q[2][0] - q[0][0]) @ q[0][1]; Tn += [[b, b + 1, b + 2], [b, b + 2, b + 3]] if f > 0 else [[b, b + 2, b + 1], [b, b + 3, b + 2]]
    print('tatuagem', osso, len(Tn)); return grupo('tatuagem', np.array(Pn), np.array(Tn), np.array(Nn), np.array(Wn), (.070, .072, .082), 6)
br = [g for g in L if g['g'] == 'bracos' and len(g['p']) < 300]
for g in br: o = 5 if g['p'][:, 0].mean() > 0 else 8; L.append(tatua(g['p'], g['ix'], pesos(g), o, .035, .225, 0., 5.0, tinta(0 if o == 5 else 1)))
L.append(tatua(*PERNA[:2], PERNA[2], 11, .05, .37, 0., 4.2, tinta(2)))
for g in L: g['nr'] = np.nan_to_num(g['nr'])
L.append({**L[0], 'm': 'dorminhoco_1'}); print({g['g']: len(g['ix']) for g in L}); grava(L, 'p_dorminhoco.bin')
