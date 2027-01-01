# Gente do jogo, parte 4: monta cada personagem, as jaquetas e as texturas. Uso: python gente_monta.py [previa nome | tudo]
import sys, os, math, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy; from PIL import Image
import mh, monta, gente as G, gente_tex as X; from gente import *; from gente_pecas import *; from assa import malha, ativa, modo
D = mh.D; RAIZ = os.path.abspath(os.path.dirname(__file__) + '/../..'); T = '/tmp/w/c/'; rn = np.random.default_rng(3)
FR = A3(0, 0, -1)
def ilhas(v): # número da ilha do mapa por face
    U, FU = v['UV'], v['FU']; p = np.arange(len(U))
    while True:
        q = p.copy(); m = p[FU].min(1); [np.minimum.at(p, FU[:, k], m) for k in range(FU.shape[1])]
        if (p == q).all(): break
    L = p[FU[:, 0]]; return np.unique(L, return_inverse=True)[1].reshape(-1)
def parte(v, quais, g, cor, sup, cam, t='', **k): # parte de uma roupa do MakeHuman
    i = v.setdefault('il', ilhas(v)); m = np.isin(i, list(quais)); F, FU = X.tri(v['F'][m], v['FU'][m]); U = v['UV'][FU].copy(); U[..., 1] = 1 - U[..., 1]; p = peca(g, v['P'].copy(), F, v['PW'].copy(), cor, sup, U, cam, t, **k); return compacta(p)
def filtra(p, m): q = dict(p); q['P'], q['W'] = p['P'].copy(), p['W'].copy(); q['F'] = p['F'][m]; q['U'] = None if p['U'] is None else p['U'][m]; return compacta(q)
def corta(p, f): # fica com f < 0, cortando os triângulos na linha exata
    P, W, U = p['P'], p['W'], p['U']; f = np.where(abs(f) < 1e-7, 1e-7, f); np_, nw, nf, nu, ja = [], [], [], [], {}; n = len(P)
    def meio(a, b):
        k = (min(a, b), max(a, b)); t = f[k[0]] / (f[k[0]] - f[k[1]])
        if k not in ja: ja[k] = n + len(np_); np_.append(P[k[0]] * (1 - t) + P[k[1]] * t); nw.append(W[k[0]] * (1 - t) + W[k[1]] * t)
        return ja[k], (t if a == k[0] else 1 - t)
    for j, t in enumerate(p['F']):
        d = f[t] < 0
        if d.all(): nf.append(t); nu.append(None if U is None else U[j]); continue
        if not d.any(): continue
        po, pu = [], []
        for i in range(3):
            a, b = t[i], t[(i + 1) % 3]; ua, ub = (None, None) if U is None else (U[j][i], U[j][(i + 1) % 3])
            if d[i]: po.append(a); pu.append(ua)
            if d[i] != d[(i + 1) % 3]: q, k = meio(a, b); po.append(q); pu.append(None if U is None else ua * (1 - k) + ub * k)
        for i in range(1, len(po) - 1): nf.append([po[0], po[i], po[i + 1]]); nu.append(None if U is None else [pu[0], pu[i], pu[i + 1]])
    q = dict(p); q['P'] = np.vstack([P, np_]) if np_ else P.copy(); q['W'] = np.vstack([W, nw]) if nw else W.copy(); q['F'] = np.array(nf, int).reshape(-1, 3); q['U'] = None if U is None else np.array(nu, float).reshape(-1, 3, 2); return compacta(q)
def so_fora(L): # só o lado de fora das peças de duas faces
    o = []
    for p in L: q = dict(p); q['F'] = p['F'][:len(p['F']) // 2] if p.get('duplo') else p['F']; o.append(q)
    return o
def recolhe(p, S, folga=.006, alcance=.030, vezes=2): # o que está por baixo de outra peça vai um pouco para dentro; folga: metros, ou um valor por vértice
    p['P'] = p['P'].copy(); fo = np.broadcast_to(folga, len(p['P']))
    for i in list(range(len(p['P']))) * vezes:
        q = p['P'][i]
        a, nn, t, d = S['b'].find_nearest(Vector(q), alcance)
        if a is None: continue
        a, nn = np.array(a), np.array(nn); h = (q - a) @ nn
        if h > -fo[i] and np.linalg.norm(q - a - nn * h) < .001 + fo[i]: p['P'][i] = q - nn * (h + fo[i])
    return p
def sob(R, ca, co): # camisa por baixo do colete: no peito só encosta, na manga recua mais, para não furar a cava quando o braço desce
    S = bvh(so_fora(co))
    for q in ca[:2]:
        P0 = q['P'].copy(); axila = np.minimum(*[np.linalg.norm(P0 - R.Rd[x][2] - A3(g * -.02, -.11, 0), axis=1) for x, g in (('R', 1), ('L', -1))]); recolhe(q, S, .006 + np.maximum(.010 * ss(.10, .45, q['W'][:, list(BR)].sum(1)), .014 * ss(.12, .05, axila)), .05, 3); D = q['P'] - P0; k, inv = np.unique(np.round(P0 / 1e-4).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); m = len(k); d = np.zeros((m, 3)); d[inv] = D; fixo = np.linalg.norm(d, axis=1) > 1e-6; E = inv[np.concatenate([q['F'][:, [0, 1]], q['F'][:, [1, 2]], q['F'][:, [2, 0]]])]
        for _ in range(4): s_ = np.zeros((m, 3)); c = np.zeros(m); np.add.at(s_, E[:, 0], d[E[:, 1]]); np.add.at(s_, E[:, 1], d[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); d = np.where(fixo[:, None], d, s_ / np.maximum(c, 1)[:, None] * 1.05) # o pano mergulha aos poucos antes da beirada do colete
        q['P'] = P0 + d[inv]
    for q in ca[:2]: mesmos_ossos(q, co)
    for l, g, br in (('R', 1, 4), ('L', -1, 7)): # forro: fecha a fresta entre a manga e o colete na axila
        m = ca[1]; A = R.Rd[l][2]; V, F = tubo([A + A3(g * x, y, 0) for x, y in ((-.090, -.030), (-.078, -.040), (-.055, -.058), (-.030, -.078), (-.006, -.098), (.012, -.116), (.020, -.126))], (.012, .036, .046, .046, .038, .022, .006), 9); w = np.zeros((len(V), NO)); k = ss(-.045, .020, g * (V[:, 0] - A[0])) * .7 + .1; w[:, br] = k; w[:, 2] = 1 - k
        j = np.argmin(np.linalg.norm(centro(m) - (A + A3(0, -.1, 0)), axis=1)); u = np.broadcast_to(m['U'][j], (len(F), 3, 2)); n = len(m['P']); m['F'] = np.concatenate([m['F'], F + n]); m['U'] = np.concatenate([m['U'], u]); m['P'] = np.concatenate([m['P'], V]); m['W'] = np.concatenate([m['W'], w])
    some_debaixo(ca[0], co, .06, fica=lambda P: np.minimum(*[np.linalg.norm(P - R.Rd[x][2] - A3(g * -.02, -.11, 0), axis=1) for x, g in (('R', 1), ('L', -1))]) < .115)
def beirada_de(L): # pontos da beirada aberta das peças
    from mathutils.kdtree import KDTree; B = []
    for q in L:
        k, inv = np.unique(np.round(q['P'] / 2e-4).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); v = np.concatenate([q['F'][:, [0, 1]], q['F'][:, [1, 2]], q['F'][:, [2, 0]]]); s = np.sort(inv[v], 1); _, i, c = np.unique(s, axis=0, return_index=True, return_counts=True); e = v[i[c == 1]]; [B.append(q['P'][e[:, 0]] * (1 - t) + q['P'][e[:, 1]] * t) for t in (0, .5)]
    B = np.concatenate(B); kd = KDTree(len(B)); [kd.insert(b, i) for i, b in enumerate(B)]; kd.balance(); return kd
def mesmos_ossos(p, co, alcance=.030): # o pano coberto pelo colete se mexe igual a ele: nenhum passa na frente do outro quando o braço desce
    L = so_fora(co); S = bvh(L); kd = beirada_de(L); W = p['W'].copy(); K = np.zeros(len(W)); D = W.copy()
    for i, q in enumerate(p['P']):
        a, nn, t, d = S['b'].find_nearest(Vector(q), alcance)
        if a is None: continue
        a, nn = np.array(a), np.array(nn); h = (q - a) @ nn
        if h > .004 or np.linalg.norm(q - a - nn * h) > .004: continue
        T = S['F'][t]; x = S['P'][T]; m = np.linalg.lstsq(np.vstack([x.T, np.ones(3)]), np.append(a, 1.), rcond=None)[0]; m = np.clip(m, 0, 1); D[i] = (S['W'][T] * (m / m.sum())[:, None]).sum(0); K[i] = ss(-.004, .014, kd.find(Vector(a))[2])
    K = macio(p, K, 3) * (K > 0); p['W'] = W * (1 - K[:, None]) + D * K[:, None]; return p
def macio(p, v, vezes=25): # espalha um valor por vértice pelos vizinhos: o corte sai redondo, sem dentes
    k, inv = np.unique(np.round(p['P'] / 1e-4).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); m = len(k); c = np.zeros(m); s = np.zeros(m); np.add.at(c, inv, 1); np.add.at(s, inv, v); v = s / c; E = inv[np.concatenate([p['F'][:, [0, 1]], p['F'][:, [1, 2]], p['F'][:, [2, 0]]])]; c = np.ones(m); np.add.at(c, E.reshape(-1), 1)
    for _ in range(vezes): s = v.copy(); np.add.at(s, E[:, 0], v[E[:, 1]]); np.add.at(s, E[:, 1], v[E[:, 0]]); v = s / c
    return v[inv]
def cava(R, p, sobra=.0, desce=.16): # cava sem manga: corte reto do ombro até debaixo do braço
    P, W = p['P'], p['W']
    for s, sg in (('R', 1), ('L', -1)): A = R.Rd[s][2]; b = macio(p, W[:, list((4, 5, 6, 16) if sg > 0 else (7, 8, 9, 17))].sum(1)); f = np.minimum(sg * P[:, 0] - (sg * A[0] + sobra) - .30 * np.maximum(0, A[1] - .045 - P[:, 1]), b - .02); p = corta(p, f); P, W = p['P'], p['W']
    return p
def centro(p): return p['P'][p['F']].mean(1)
def pw(p, ossos): return p['W'][p['F']].mean(1)[:, list(ossos)].sum(1)
BR = (4, 5, 6, 7, 8, 9, 16, 17)
def justa(R, p, f, folga=.004, suave=8): # roupa de gente magra: a distância até o corpo encolhe (f), as dobras ficam
    if not hasattr(R, 'so_corpo'): F = X.tri(R.c['F'], R.c['FU'])[0]; R.so_corpo = BVHTree.FromPolygons([tuple(q) for q in R.P], [tuple(int(i) for i in t) for t in F if (t < 13380).all()])
    n = len(p['P']); D = np.zeros((n, 3))
    for i in range(n):
        q = p['P'][i]; a, nn, t, d = R.so_corpo.find_nearest(Vector(q)); a = np.array(a); s = (q - a) @ np.array(nn)
        if s > 0 and d > folga: D[i] = (a - q) / d * (d - folga) * (1 - f)
    k, inv = np.unique(np.round(p['P'] / 1e-4).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); m = len(k); c = np.bincount(inv, minlength=m)[:, None]; d = np.stack([np.bincount(inv, D[:, j], m) for j in range(3)], 1) / c; E = inv[np.concatenate([p['F'][:, [0, 1]], p['F'][:, [1, 2]], p['F'][:, [2, 0]]])]
    for _ in range(suave): s = np.zeros((m, 3)); c = np.zeros(m); np.add.at(s, E[:, 0], d[E[:, 1]]); np.add.at(s, E[:, 1], d[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); d = d * .4 + s / np.maximum(c, 1)[:, None] * .6
    p['P'] = p['P'] + d[inv]; return p
def afasta(p, S, off, suave=3, geral=0): # geral: alisa a própria peça antes (colete não copia as dobras da camisa) # empurra a peça para fora da superfície S
    n = len(p['P']); viz = [[] for _ in range(n)]; E = np.unique(np.sort(np.concatenate([p['F'][:, [0, 1]], p['F'][:, [1, 2]], p['F'][:, [2, 0]]]), 1), axis=0)
    for it in range(3):
        d = np.zeros((n, 3))
        if geral and it: # desliza para a média dos vizinhos, menos na beirada
            bo = np.zeros(n, bool); u_, c_ = np.unique(np.sort(np.concatenate([p['F'][:, [0, 1]], p['F'][:, [1, 2]], p['F'][:, [2, 0]]]), 1), axis=0, return_counts=True); bo[u_[c_ == 1].reshape(-1)] = 1
            for _ in range(geral): s = np.zeros((n, 3)); c = np.zeros(n); np.add.at(s, E[:, 0], p['P'][E[:, 1]]); np.add.at(s, E[:, 1], p['P'][E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); k = ~bo & (c > 0); p['P'] = p['P'].copy(); p['P'][k] = p['P'][k] * .45 + (s[k] / c[k][:, None]) * .55
        for i, q in enumerate(p['P']):
            a, nn, t, dist = S['b'].find_nearest(Vector(q)); a, nn = np.array(a), np.array(nn); h = (q - a) @ nn
            if h < off and dist < .09: d[i] = nn * (off - h)
        for _ in range(suave):
            s = d.copy(); c = np.ones(n); np.add.at(s, E[:, 0], d[E[:, 1]]); np.add.at(s, E[:, 1], d[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); s /= c[:, None]; k = np.linalg.norm(s, axis=1) > np.linalg.norm(d, axis=1); d[k] = s[k]
        p['P'] = p['P'] + d
    return p
def nos_dois_lados(p, esp=.003): # avesso do pano, um pouco para dentro
    N = normais(p['P'], p['F']); q = dict(p, duplo=1); n = len(p['P']); q['P'] = np.vstack([p['P'], p['P'] - N * esp]); q['W'] = np.vstack([p['W']] * 2); q['F'] = np.vstack([p['F'], p['F'][:, ::-1] + n]); q['U'] = None if p['U'] is None else np.concatenate([p['U'], p['U'][:, ::-1]]); return q
def geo(g, VF, S, cor, sup, W=None, t='', **k): V, F = VF; return peca(g, V, F, pesos_perto(S, V) if W is None else np.broadcast_to(W, (len(V), NO)).copy() if np.ndim(W) == 1 else W, cor, sup, t=t, **k)
def um(**k): w = np.zeros(NO); [w.__setitem__(int(a[1:]), b) for a, b in k.items()]; return w / w.sum()
COURO = (.17, .068, .028); LATAO = (.60, .40, .14); PRATA = (.48, .47, .45)
def cinturao(S, cor, y=.992, incl=.035, balas=14, fiv=LATAO, larg=.046, a0=.3): # cinto de balas caído para o lado do coldre
    u = un(A3(1, -incl / .18, 0)); c = A3(0, y, .012); C, Dd, r = volta(S, c, u, A3(0, 0, -1), 72, .005); cima = un(np.cross(A3(0, 0, -1), u)) * -1; cima = cima if cima[1] > 0 else -cima; w0 = um(o0=1); L = [geo('cinturao', tira(C, Dd, larg, .0045, True)[:2], S, cor, 4, w0)]
    b = []; la = []; n = 72
    for i in range(balas):
        a = math.pi * (1.02 + i * .052) if i < balas // 2 else math.pi * (.02 + (i - balas // 2) * .052 - .9); k = (a / (2 * math.pi) * n) % n; j = int(k); f = k - j; p = C[j] * (1 - f) + C[(j + 1) % n] * f; d = Dd[j]; p = p + d * .0098; b.append(torno([(-.020, .0), (-.020, .0060), (-.018, .0060), (-.0178, .0050), (.006, .0050), (.0072, .0046), (.013, .0040), (.018, .0022), (.0192, 0)], p + cima * .004, cima, 8)); la.append(caixa(p - d * .001, np.stack([np.cross(cima, d), cima, d], 1), (.0068, .0075, .0062), .5, 1))
    if b: L.append(geo('balas', junta_geo(b), S, LATAO, 1, w0)); L.append(geo('presilhas', junta_geo(la), S, tuple(v * .8 for v in cor), 4, w0))
    j = int(.25 * n); p = C[j] + Dd[j] * .008; d = un(Dd[j]); h = un(np.cross(cima, d)); q = [(-1, -1), (-1, 1), (1, 1), (1, -1)]; anel = []
    for i in range(4):
        a, b_ = A3(*q[i]), A3(*q[(i + 1) % 4])
        for f in np.linspace(.12, .88, 4): v = a * (1 - f) + b_ * f; anel.append(p + h * v[0] * .027 + cima * v[1] * .028 + d * (.003 - .004 * abs(v[0])))
    L.append(geo('fivela', junta_geo([tubo(anel, .0036, 6, True), tubo([p + h * -.026 + d * .004, p + h * .026 + d * .005], .0022, 5)]), S, fiv, 1, w0)); return L, (C, Dd, cima)
def cinto(S, y, cor, larg=.034, fiv=LATAO):
    C, Dd, _ = volta(S, A3(0, y, .005), A3(1, 0, 0), A3(0, 0, -1), 64, .003); cima = A3(0, 1, 0); w = um(o0=.6, o1=.4); L = [geo('cinto', tira(C, Dd, larg, .0035, True)[:2], S, cor, 4, w)]; p = C[16] + Dd[16] * .006; h = A3(1, 0, 0); d = Dd[16]; q = [(-1, -1), (-1, 1), (1, 1), (1, -1)]; an = []
    for i in range(4):
        for f in np.linspace(.12, .88, 3): v = A3(*q[i]) * (1 - f) + A3(*q[(i + 1) % 4]) * f; an.append(p + h * v[0] * .022 + cima * v[1] * .0215)
    L.append(geo('fivela2', junta_geo([tubo(an, .0030, 5, True), tubo([p - h * .021 + d * .003, p + h * .021 + d * .004], .0018, 4)]), S, fiv, 1, w)); return L
def coldre(S, cb, cor, lado=1, arma=True): # coldre na coxa, com cabo do revólver aparecendo
    C, Dd, cima = cb; n = len(C); j = 0 if lado > 0 else n // 2; p0 = C[j] + Dd[j] * .004; d = un(Dd[j] * A3(1, 0, 1)); fr = un(np.cross(d, A3(0, 1, 0)) * 1.); fr = fr if fr[2] < 0 else -fr; W = um(o0=.62, **{'o%d' % (10 if lado > 0 else 13): .38}); L = []
    ys = np.linspace(.035, -.235, 12); secs = []
    for y in ys:
        k = (.035 - y) / .27; lw = np.interp(k, [0, .16, .3, .6, 1], [.050, .049, .042, .031, .021]); le_ = np.interp(k, [0, .2, 1], [.018, .020, .013]); cz = np.interp(k, [0, 1], [.006, -.022]); q = p0 + A3(0, y, 0); h = raio(S, A3(0, q[1], .012), d); base_ = A3(0, q[1], .012) + d * ((h or .17) + .004 + le_) ; a = np.arange(18) / 18 * 2 * np.pi; c_, s_ = np.cos(a), np.sin(a); secs.append(base_ + fr * cz + fr * (np.sign(c_) * abs(c_) ** .8 * lw)[:, None] + d * (np.sign(s_) * abs(s_) ** .8 * le_)[:, None])
    P = np.array(secs); V, F = malha_grade(P, roda_v=True); cen = P.mean(1); F = orienta(V, F, lambda c: c - cen[np.argmin(np.linalg.norm(c[:, None] - cen[None], axis=2), 1)]); k = len(V); V = np.vstack([V, cen[-1] - A3(0, .006, 0)]); F2 = [(k, 11 * 18 + i, 11 * 18 + (i + 1) % 18) for i in range(18)]; n_ = np.cross(V[F2[0][1]] - V[k], V[F2[0][2]] - V[k]); F2 = F2 if n_[1] < 0 else [f[::-1] for f in F2]; L.append(geo('coldre', (V, np.vstack([F, F2])), S, cor, 4, W))
    boca = [P[0].mean(0) + (P[0][i] - P[0].mean(0)) * 1.03 for i in range(18)]; faixas = [tubo(boca, .0032, 5, True)]
    for i in (4, 7): q = P[i].mean(0); faixas.append(tubo([q + (x - q) * 1.05 for x in P[i]], .0045, 5, True))
    L.append(geo('coldreborda', junta_geo(faixas), S, tuple(v * .72 for v in cor), 4, W))
    lc = [C[j] + Dd[j] * .007 + cima * .026, P[0].mean(0) + d * .021 + A3(0, .012, 0), P[2].mean(0) + d * .0225]; L.append(geo('coldrealca', tira(np.array(lc), np.repeat(d[None], 3, 0), .05, .004)[:2], S, cor, 4, W))
    if arma: L.append(revolver_guardado(P[1].mean(0), fr, d, W))
    return L
def revolver_guardado(c, fr, d, W): # cabo, cão e armação do revólver do jogo, com a textura dele
    b = open(RAIZ + '/assets/armas.bin', 'rb').read(); l = int.from_bytes(b[:4], 'little'); h = [h for h in json.loads(b[4:4 + l]) if h['m'] == 'rev_cano_longo_1'][0]; o = 4 + l; q = lambda k, t, n: np.frombuffer(b, t, h['n'] * n, o + h[k]).reshape(-1, n).astype(float); P = q('p', np.int16, 3) / h['e']; U = q('u', np.uint16, 2) / 65535; cor = q('c', np.uint8, 4); F = np.arange(len(P)).reshape(-1, 3); m = (P[F][..., 2].max(1) > -.10); F = F[m]
    R = np.stack([d, un(fr * .97 + A3(0, .22, 0)), un(A3(0, 1, 0) - fr * .22)], 1); V = (P - A3(0, .03, -.045)) @ np.diag([1, 1, 1]) @ R.T + c + A3(0, .012, 0) # cano para baixo, cabo para trás
    p = peca('cabo', V, F, np.broadcast_to(um(o18=1), (len(V), NO)).copy(), (1, 1, 1), 0, U[F], 2); p['vcor'] = np.column_stack([X.lin(cor[:, :3] / 255), cor[:, 3]]); nn = np.cross(R[:, 0], R[:, 1]) @ R[:, 2]
    if nn < 0: p['F'] = p['F'][:, ::-1]; p['U'] = p['U'][:, ::-1]
    return compacta(p)
def bandoleira(S, cor, ombro=-1, balas=True, larg=.044): # atravessada no peito: do ombro até o quadril do outro lado
    c = A3(0, 1.235, .0); a = A3(ombro * .105, 1.47, .012); u = un(a - c); C, Dd, _ = volta(S, c, u, FR, 84, .006); L = [geo('bandol', tira(C, Dd, larg, .0045, True)[:2], S, cor, 4, None, 'bandoleira')]; b, la = [], []
    if balas:
        tg = un(np.roll(C, -1, 0) - np.roll(C, 1, 0))
        for i in range(84):
            if Dd[i] @ FR > -.15 and C[i][1] < 1.47 and i % 2 == 0: lad = un(np.cross(tg[i], Dd[i])); lad = lad if lad[1] > 0 else -lad; p = C[i] + Dd[i] * .0098; b.append(torno([(-.018, 0), (-.018, .0058), (-.0165, .0058), (-.0163, .0050), (.006, .0050), (.0072, .0046), (.012, .0040), (.0165, .0022), (.0175, 0)], p, lad, 7)); la.append(caixa(p - Dd[i] * .001, np.stack([tg[i], lad, Dd[i]], 1), (.0066, .0070, .0060), .5, 1))
        L.append(geo('bandolb', junta_geo(b), S, LATAO, 1, None, 'bandoleira')); L.append(geo('bandolp', junta_geo(la), S, tuple(v * .8 for v in cor), 4, None, 'bandoleira'))
    return L
def lenco(S, cor, y0=1.555, y1=1.535, bico=.235, off=.008, larg=1.): # lenço no pescoço com o bico caído no peito
    rn2 = np.random.default_rng(7); f = rn2.uniform(0, 6.28, 6); ys = np.linspace(y0, 1.20, 30); cen = lambda y: A3(0, y, np.interp(y, [1.2, 1.40, 1.50, 1.56], [.01, .0, .012, .006])); na = 72
    a = np.arange(na) / na * 2 * np.pi; R = []
    for y in ys: _, _, r = volta(S, cen(y), A3(1, 0, 0), FR, 72, 0); R.append(r)
    R = np.array(R)
    for i in range(1, len(R)): R[i] = np.maximum(R[i], np.minimum(R[i - 1] * .97, R[i] + .05))
    nk = 15; P = np.zeros((nk, na, 3)); fr = np.cos(a - np.pi / 2)
    for i in range(nk):
        k = i / (nk - 1); baixo_ = y1 - bico * np.clip(fr, 0, 1) ** 6 * larg - .004 * np.clip(-fr, 0, 1); topo = y0 - .018 * np.clip(fr, 0, 1); y = topo + (baixo_ - topo) * k
        for j in range(na):
            r = min(np.interp(-y[j], -ys, R[:, j]), .088 + .10 * max(fr[j], 0) ** 2); dob = .0075 * np.sin(k * 15 + 1.6 * np.sin(a[j] * 2 + f[0]) + f[1]) * (1 - k * .55) + .006 * np.sin(a[j] * 7 + k * 5 + f[2]) * (.35 + k) + .004 * np.sin(a[j] * 13 + k * 9 + f[3]) * k; enr = .018 * math.exp(-((k - .30) / .26) ** 2); P[i, j] = cen(y[j]) + A3(math.cos(a[j]), 0, -math.sin(a[j])) * (r + off + enr + dob)
    V, F = malha_grade(P, roda_v=True); F = orienta(V, F, lambda c: (c - A3(0, 0, .01)) * A3(1, 0, 1)); p = geo('lenco', (V, F), S, cor, 5); p = nos_dois_lados(p, .0035); no = junta_geo([caixa(A3(-.012, 1.50, .085), np.eye(3), (.020, .014, .014), .8, 2)]); return [p, geo('lenco', no, S, cor, 5)]
def mascara(S, cor): # lenço do fora da lei: do nariz ao peito
    ys = np.linspace(1.675, 1.20, 34); cen = lambda y: A3(0, y, np.interp(y, [1.2, 1.40, 1.50, 1.58, 1.68], [.01, .0, .010, -.004, -.012])); na = 80; a = np.arange(na) / na * 2 * np.pi; R = []
    for y in ys: _, _, r = volta(S, cen(y), A3(1, 0, 0), FR, 72, 0); R.append(np.interp(a, np.arange(73) / 72 * 2 * np.pi, np.r_[r, r[0]]))
    R = np.array(R); fr = np.cos(a - np.pi / 2)
    for i in range(1, len(R)): R[i] = np.maximum(R[i], np.minimum(R[i - 1] * (.955 + .02 * np.clip(fr, 0, 1) - .02 * np.clip(-fr, 0, 1)), R[i] + .030))
    nk = 22; P = np.zeros((nk, na, 3))
    for i in range(nk):
        k = i / (nk - 1); topo = 1.662 - .030 * np.clip(1 - fr, 0, 2) ** .8 * .9; topo += .010 * np.exp(-((a - np.pi / 2) / .16) ** 2); baixo_ = 1.512 - .225 * np.clip(fr, 0, 1) ** 5; y = topo + (baixo_ - topo) * k
        for j in range(na): r = min(np.interp(-y[j], -ys, R[:, j]), .125 + .07 * max(fr[j], 0)); dob = (.0045 * np.sin(k * 17 + 2.1 * np.sin(a[j] * 2 + 1)) + .005 * np.sin(a[j] * 8 + k * 6)) * ss(.06, .5, k) + .004 * np.sin(a[j] * 15 - k * 8) * ss(.3, 1, k); P[i, j] = cen(y[j]) + A3(math.cos(a[j]), 0, -math.sin(a[j])) * (r + .0095 + .008 * math.exp(-((k - .62) / .2) ** 2) + dob)
    V, F = malha_grade(P, roda_v=True); F = orienta(V, F, lambda c: (c - A3(0, 0, .01)) * A3(1, 0, 1)); return [nos_dois_lados(geo('mascara', (V, F), S, cor, 5), .003)]
def dobra_manga(R, manga, lado, t, cor, sup=5): # manga arregaçada: dois rolos de pano em volta do antebraço (t: metros depois do cotovelo; negativo fica no braço)
    d1, d2, A, B, C = R.Rd[lado]; o, d = (B + d2 * t, d2) if t > 0 else (B + d1 * t, d1); u = un(np.cross(d, A3(0, 0, 1))); v = np.cross(d, u); S = bvh([manga]); L = []; n = 30; a = np.arange(n) / n * 2 * np.pi; r = np.array([raio(S, o - d * .012, u * math.cos(x) + v * math.sin(x), .14) or .05 for x in a]); r = (r + np.roll(r, 1) + np.roll(r, -1)) / 3; P = []
    for k, (h, e) in enumerate([(-.030, .001), (-.029, .0055), (-.016, .0085 ), (-.003, .0075), (.002, .0045), (.004, .0095), (.018, .0105), (.030, .0080), (.034, .003), (.030, -.004), (.010, -.007)]): q = r + e + .0016 * np.sin(a * 5 + k * 1.3) + .0012 * np.sin(a * 9 + k); P.append(o + d * (h + .0035 * np.sin(a * 2 + 1))[:, None] + (u * np.cos(a)[:, None] + v * np.sin(a)[:, None]) * q[:, None])
    V, F = malha_grade(np.array(P), roda_v=True); F = orienta(V, F, lambda c: (c - o) - d * ((c - o) @ d)[:, None]); return peca('dobra', V, F, pesos_perto(S, V), cor, sup, t='dobra')
def corta_manga(R, p, lado, t): # tira o que passa do corte
    d1, d2, A, B, C = R.Rd[lado]; c = p['P']; e = p['W'][:, list((4, 5, 6, 16) if lado == 'R' else (7, 8, 9, 17))].sum(1); return corta(p, np.minimum((c - B) @ d2 - t if t > 0 else (c - B) @ d1 - t, e - .5))
def sobe_barra(p, y0, y1, yh): # encurta a peça: y abaixo de y0 é espremido até a barra ficar em y1 (estava em yh)
    y = p['P'][:, 1]; k = (y0 - y1) / (y0 - yh); p['P'][:, 1] = np.where(y < y0, y0 + (y - y0) * k, y); return p
def colete_rancho(R, S, cor, yb=1.045, bolsos=(4, 5, 7, 8, 10, 11, 13, 14)): # de couro, aberto, com bolsos: tronco da jaqueta
    v = R.roupa['male_casualsuit05']; p = parte(v, bolsos + (2, 3, 9), 'colete', cor, 4, 'casaco', 'casaco'); p = justa(R, cava(R, p), .30); sobe_barra(p, 1.30, yb, p['P'][:, 1].min()); return [nos_dois_lados(afasta(p, S, .007, 10, 2), .004)]
def tapa(p, maximo=.45): # fecha buracos pequenos da malha (o bolso do paletó é um furo)
    k, inv = np.unique(np.round(p['P'] / 2e-4).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); D = {}
    for t, f in enumerate(p['F']):
        for a in range(3): D[(inv[f[a]], inv[f[(a + 1) % 3]])] = (t, a)
    livre = {a: (b, t, c) for (a, b), (t, c) in D.items() if (b, a) not in D}; feito = set(); nf, nu, np_, nw = [], [], [], []; n = len(p['P'])
    for a0 in list(livre):
        if a0 in feito: continue
        L = []; a = a0
        while a in livre and a not in feito and len(L) < 4000: feito.add(a); b, t, c = livre[a]; L.append((t, c)); a = b
        if a != a0 or len(L) < 3: continue
        iv = [p['F'][t][c] for t, c in L]; Q = p['P'][iv]; per = np.linalg.norm(Q - np.roll(Q, 1, 0), axis=1).sum()
        if per > maximo: continue
        uv = np.array([p['U'][t][c] for t, c in L]); w = p['W'][iv].mean(0); np_.append(Q.mean(0)); nw.append(w); ce = n + len(np_) - 1; m = len(L); print('   tapou', m, round(per, 3), Q.mean(0).round(2))
        for i in range(m): j = (i + 1) % m; nf.append((iv[j], iv[i], ce)); nu.append((uv[j], uv[i], uv.mean(0)))
    if nf: p['P'] = np.concatenate([p['P'], np_]); p['W'] = np.concatenate([p['W'], nw]); p['F'] = np.concatenate([p['F'], np.array(nf)]); p['U'] = np.concatenate([p['U'], np.array(nu)])
    return p
def some_debaixo(p, L, margem=.028, alcance=.034, fica=None): # tira da peça o que fica coberto por L longe da beirada: não fura a roupa de cima quando o braço desce
    from mathutils.kdtree import KDTree; L = so_fora([q for q in (L if isinstance(L, list) else [L])]); S = bvh(L); B = []
    for q in L:
        k, inv = np.unique(np.round(q['P'] / 2e-4).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); v = np.concatenate([q['F'][:, [0, 1]], q['F'][:, [1, 2]], q['F'][:, [2, 0]]]); s = np.sort(inv[v], 1); _, i, c = np.unique(s, axis=0, return_index=True, return_counts=True); e = v[i[c == 1]]; [B.append(q['P'][e[:, 0]] * (1 - t) + q['P'][e[:, 1]] * t) for t in (0, .5)]
    B = np.concatenate(B); kd = KDTree(len(B)); [kd.insert(b, i) for i, b in enumerate(B)]; kd.balance(); dentro = np.zeros(len(p['P']), bool)
    for i, q in enumerate(p['P']):
        a, nn, t, d = S['b'].find_nearest(Vector(q), alcance)
        if a is None: continue
        a, nn = np.array(a), np.array(nn); h = (q - a) @ nn
        if h < .001 and (np.linalg.norm(q - a - nn * h) < .004 or kd.find(Vector(a))[2] > margem) and kd.find(Vector(q))[2] > margem: dentro[i] = 1
    if fica: dentro &= ~fica(p['P'])
    m = ~dentro[p['F']].all(1); print('   debaixo', p['g'], len(m), '->', m.sum()); q = filtra(p, m); o = dict(p); p.clear(); p.update(q); p['cheia'] = o; return p
def abre(p, vao): # abre a frente: some a faixa do meio, |x| < vao(y)
    P = p['P']; return corta(p, np.where(P[:, 2] < .01, vao(P[:, 1]) - abs(P[:, 0]), -1.))
def colete_aberto(R, S, cor, yb=1.035, sup=4): # de couro liso, aberto na frente
    v = R.roupa['male_elegantsuit01']; p = tapa(parte(v, (2, 4, 5), 'colete', cor, sup, 'terno', 'casaco')); p = justa(R, cava(R, p, -.006), .30); y = p['P'][:, 1]; sobe_barra(p, 1.30, yb, np.percentile(y, 1)); p = abre(p, lambda y: np.interp(y, [1.0, 1.10, 1.30, 1.42, 1.50], [.088, .066, .056, .062, .045])); return [nos_dois_lados(afasta(p, S, .0065, 10, 3), .004)]
def bolso(S, x, y, cor, larg=.062, alt=.020): # aba de bolso na altura do quadril
    o = A3(0, y, .01); d = un(A3(x, 0, -math.sqrt(max(1 - x * x, .01)))); r = raio(S, o, d); la = un(np.cross(A3(0, 1, 0), d)); C = np.array([o + d * ((raio(S, o + la * t, d) or r) + .004) + la * t for t in np.linspace(-larg, larg, 7)]); return geo('presilhas', tira(C, np.tile(d, (7, 1)), alt * 2, .004)[:2], S, tuple(v * .82 for v in cor), 5, None, 'casaco')
def colete_fino(R, S, cor, sx='male', yb=1.02, sup=5, f=.30): # fechado, de alfaiate
    v = R.roupa['male_elegantsuit01']; p = tapa(parte(v, (2, 4, 5), 'colete', cor, sup, 'terno', 'casaco')); p = justa(R, cava(R, p, -.006), f); y = p['P'][:, 1]; yh = np.percentile(y, 1); sobe_barra(p, 1.30, yb, yh); return [afasta(p, S, .0065, 12, 5)]
def casaco(R, S, cor, y_fim, sup=5, folhas=1., gola=True, so_manga=False, liso=False, ombros=False): # casaco aberto; a barra desce até y_fim. liso: tronco de alfaiate, sem bolsos no peito
    v = R.roupa['male_casualsuit05']; il = (2, 3, 9, 7, 8, 13, 14, 4, 5, 10, 11); tr = parte(v, il, 'casaco', cor, sup, 'casaco', 'casaco'); mg = parte(v, (6, 12), 'manga', cor, sup, 'casaco', 'casaco'); lp = parte(v, (0, 1), 'golacasaco', cor, sup, 'casaco', 'casaco'); 
    if liso: # tronco e mangas do mesmo paletó: uma peça só, sem emenda no ombro
        q = tapa(parte(R.roupa['male_elegantsuit01'], (2, 4, 5, 7, 8, 9, 10), 'casaco', cor, sup, 'terno', 'casaco')); q = abre(justa(R, q, .32), lambda y: np.interp(y, [.95, 1.10, 1.30, 1.42, 1.50], [.10, .082, .070, .068, .045])); tr = afasta(q, S, .0085, 10, 3); cp = capa(R, [tr], cor) if ombros else []; L = []
        if y_fim: cs = 1.085; so = sem_bracos(tr); L.append(saia(R, bvh([so, sem_bracos(dict(P=S['P'], F=S['F'], W=S['W'], U=None))]), cor, sup, cs, y_fim, so)); br = tr['W'][:, [4, 5, 6, 7, 8, 9, 16, 17]].sum(1); tr = corta(tr, np.minimum(cs - .018 - tr['P'][:, 1], .30 - br))
        return [nos_dois_lados(tr, .004)] + L + cp
    tr, mg, lp = (afasta(justa(R, p, .32), S, .0085 if p is not lp else .014) for p in (tr, mg, lp)); L = [nos_dois_lados(tr, .004), nos_dois_lados(mg, .003), nos_dois_lados(lp, .003)]
    if y_fim: L.append(saia(R, bvh([tr, sem_bracos(dict(P=S['P'], F=S['F'], W=S['W'], U=None))]), cor, sup, tr['P'][:, 1].min() + .062, y_fim))
    return L
def saia(R, S, cor, sup, y0, y1, tr=None): # barra comprida do casaco: abre na frente e em fendas atrás, acompanha as coxas
    nl = max(6, int((y0 - y1) / .05)); ys = np.linspace(y0, y1, nl); ab = .62 if tr else .40; P, a = pano_volta(S, A3(0, 0, .01), ys, 58, .0035 if tr else .0150, lambda x, k: (.0045 * ss(0, .10, k) if tr else 0) + (k * (.024 + .010 * math.sin(x * 9 + 1) + .006 * math.sin(x * 17)) if tr else k * (.046 + .012 * math.sin(x * 9 + 1) + .008 * math.sin(x * 17))) + .008 * k * math.sin(x * 5 + k * 3), math.pi / 2 + ab, math.pi / 2 + 2 * math.pi - ab, False, .992); V, F = malha_grade(P); F = orienta(V, F, lambda c: c * A3(1, 0, 1)); W = np.zeros((len(V), NO)); k = ss(.98, .55, V[:, 1]); d = ss(-.10, .10, V[:, 0]); fr = ss(.10, -.10, V[:, 2]); c = k * ((.78 + .14 * fr) if tr else (.42 + .30 * fr)); W[:, 10] = c * d; W[:, 13] = c * (1 - d); W[:, 0] = 1 - c
    if tr: m = ss(y0 - .11, y0 - .01, V[:, 1])[:, None]; W = W * (1 - m) + pesos_perto(bvh([tr]), V) * m # costura da cintura: dobra junto com o tronco
    v = R.roupa['male_casualsuit05']; m = v.setdefault('il', ilhas(v)) == 2; s, d_ = ATL[('male_casualsuit05', 2)]; q = v['UV'][v['FU'][m]].reshape(-1, 2).copy(); q[:, 1] = 1 - q[:, 1]; q = q * s + d_; a_, b_ = q.min(0), q.max(0); h = b_ - a_; onda = lambda t: abs((t + 1) % 2 - 1) # a mesma fazenda das costas do casaco, espelhada em volta
    j = np.arange(len(V)) % P.shape[1]; i = np.arange(len(V)) // P.shape[1]; uu = a_[0] + h[0] * (.17 + .66 * onda(j / (P.shape[1] - 1) * 4)); vv = b_[1] - h[1] * (.07 + .60 * onda((y0 - ys[i]) / .635 / .60)); U = np.stack([uu, vv], 1)[F]
    return nos_dois_lados(peca('aba', V, F, W, cor, sup, U, 'casaco', 'casaco', fl=(y0, y1)), .004)
def capa(R, L, cor): # capa curta dos ombros: segunda camada do próprio casaco, mexe junto com ele e não é furada pelo braço
    o = []; S = bvh(L)
    for p in L:
        q = dict(p, P=p['P'].copy()); P, W = q['P'], q['W']; f = 1.300 - P[:, 1]
        for lado, sg in (('R', 1), ('L', -1)):
            d1, d2, A, B, C = R.Rd[lado]; e = W[:, list((4, 5, 6, 16) if sg > 0 else (7, 8, 9, 17))].sum(1); k = ss(.25, .75, e); f = f * (1 - k) + ((P - A) @ d1 - .165) * k
        f = np.maximum(f, .062 - np.minimum(*[np.linalg.norm(P - R.Rd[x][2] + A3(0, .105, 0), axis=1) for x in 'RL'])); N = normais(P, q['F']); q['P'] = P + N * (.0085 + .0145 * ss(-.17, 0, f))[:, None]; q = corta(q, f); q['g'] = 'capa'; o.append(nos_dois_lados(q, .004))
    return o
def afina(R, p, y1, k=.80): # a calça entra no cano: perna mais fina daí para baixo
    p['P'] = p['P'].copy()
    for s, sg in (('R', 1), ('L', -1)): A, B = R.j('lowerleg01.' + s), R.j('foot.' + s); m = p['P'][:, 0] * sg > 0; q = p['P'][m]; e = B + (A - B) * ((q[:, 1] - B[1]) / (A[1] - B[1]))[:, None]; f = 1 - (1 - k) * ss(y1 + .05, y1 - .03, q[:, 1])[:, None]; v = q - e; v[:, 1] = 0; p['P'][m] = q - v * (1 - f)
    return p
def cano_bota(R, S, lado, cor, y1=.40, y0=.085, off=.007, bico=.035): # cano da bota por fora da calça
    d1, d2 = un(R.j('foot.' + lado) - R.j('lowerleg01.' + lado)), None; A, B = R.j('lowerleg01.' + lado), R.j('foot.' + lado); eixo = lambda y: B + (A - B) * (y - B[1]) / (A[1] - B[1]); n = 32; ys = np.linspace(y0, y1, 13); a = np.arange(n) / n * 2 * np.pi; R_ = []
    for y in ys: _, _, r = volta(S, eixo(y), A3(1, 0, 0), FR, 32, off, longe=.14); R_.append(r)
    R_ = np.array(R_); R_ = np.maximum(R_, np.maximum.accumulate(R_[::1], 0) * .93); P = []
    for i in range(13):
        k = i / 12; corte = bico * (np.cos(2 * (a - np.pi / 2)) * .5 - .5) * ss(.75, 1, k); y = ys[i] + corte; enr = .0035 * np.sin(k * 21 + np.sin(a * 2) * 1.5) * ss(.55, .1, k); P.append(np.array([eixo(y[j]) + A3(math.cos(a[j]), 0, -math.sin(a[j])) * (R_[i][j] + enr[j]) for j in range(n)]))
    bor_ = np.array(P[-1]); P.append(bor_ + un((bor_ - bor_.mean(0)) * A3(1, 0, 1)) * -.006); V, F = malha_grade(np.array(P), roda_v=True); cen = lambda c: c - np.array([eixo(y) for y in c[:, 1]]); F = orienta(V, F, lambda c: cen(c) * A3(1, 0, 1)); w = np.zeros((len(V), NO)); o1, o2 = (11, 12) if lado == 'R' else (14, 15); k = ss(.15, .09, V[:, 1]); w[:, o2] = k * .85; w[:, o1] = 1 - w[:, o2]; cst = [tubo(bor_ + A3(0, .001, 0), .0028, 5, True)]; L = [peca('botas', V, F, w, cor, 4)]; v2, f2 = junta_geo(cst); ww = np.zeros((len(v2), NO)); ww[:, o1] = 1; L.append(peca('botas', v2, f2, ww, tuple(c * .6 for c in cor), 4)); return L
def salto(R, S, lado, cor): # salto de bota de montaria
    c = R.j('foot.' + lado); z = S['P'][(S['P'][:, 0] > 0) == (c[0] > 0)]; z = z[z[:, 1] < .05]; zm = z[:, 2].max(); cx = z[z[:, 2] > zm - .05][:, 0].mean(); return []
# ---------------------------------------------------------------- camadas de textura
CAMADAS = {'casaco': 12, 'terno': 13, 'camisa': 14, 'calca': 15, 'cabelo': 16, 'pele_cowboy': 17, 'pele_xerife': 18, 'pele_foradalei': 19, 'pele_cowgirl': 20, 'pele_jaqueta': 21}
ATL = {} # (roupa, ilha) -> escala e deslocamento do mapa velho para o novo (v para baixo)
def imagem(v, tipo, modo='RGB'): f = [x for x in os.listdir(v['dir']) if tipo in x and x.endswith('.png')]; f = f or ([x for x in os.listdir(v['dir']) if x.endswith('.png')] if tipo == 'diffuse' else []); return X.le(v['dir'] + f[0], modo) if f else None
def faz_camada(R, nome, itens, **k): # itens: (roupa, ilhas ou None, peso)
    pc, ch = [], []
    if nome == 'cabelo':
        for r, il, pe in itens: v = R.roupa[r]; i = v.setdefault('il', ilhas(v)); F, FU, k = tri_il(v['F'], v['FU'], i); U = v['UV'][FU].copy(); U[..., 1] = 1 - U[..., 1]; pc.append((U, imagem(v, 'diffuse', 'RGBA'), imagem(v, 'normal'), pe)); ch.append((r, k))
        return camada_cabelo(pc, ch)
    for r, il, pe in itens:
        v = R.roupa[r]; i = v.setdefault('il', ilhas(v)); im = imagem(v, 'diffuse', 'RGBA' if nome == 'cabelo' else 'RGB'); nm = imagem(v, 'normal')
        for q in (il if il is not None else np.unique(i)): m = i == q; F, FU = X.tri(v['F'][m], v['FU'][m]); U = v['UV'][FU].copy(); U[..., 1] = 1 - U[..., 1]; pc.append((U, im, nm, pe)); ch.append((r, int(q)))
    novo, c, med = X.camada(pc, **k); guarda(pc, novo, ch); return c
def tri_il(F, FU, i): # triângulos com o número da ilha
    n = len(F); T_ = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); TU = np.concatenate([FU[:, [0, 1, 2]], FU[:, [0, 2, 3]]]); k = np.r_[i, i]; m = (T_[:, 0] != T_[:, 1]) & (T_[:, 1] != T_[:, 2]) & (T_[:, 0] != T_[:, 2]); T_, TU, k = T_[m], TU[m], k[m]; _, j = np.unique(np.sort(T_, 1), axis=0, return_index=True); j.sort(); return T_[j], TU[j], k[j]
def guarda(pc, novo, ch):
    for p, n, c in zip(pc, novo, ch): a, b = p[0].reshape(-1, 2), n.reshape(-1, 2); s = (b.max(0) - b.min(0)) / np.maximum(a.max(0) - a.min(0), 1e-6); ATL[c] = (s, b.min(0) - a.min(0) * s)
def camada_cabelo(pc, ch): # cabelo: cor cinza por fio e cobertura no canal do brilho; botina: couro com brilho normal
    novo = X.empacota([p[0] for p in pc], [p[3] for p in pc], margem=3); N = X.N; [guarda([(p[0][k == q],)], [n[k == q]], [(r, int(q))]) for p, n, (r, k) in zip(pc, novo, ch) for q in np.unique(k)]; C = np.full((N, N, 3), .5); NM = np.full((N, N, 2), .5); Rg = np.zeros((N, N)); MT = np.zeros((N, N), bool); hh = np.full((N, N), .5)
    for (u, im, nm, _), nv, (r, _i) in zip(pc, novo, ch):
        e = lambda q: abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1])).sum(); k = math.sqrt(e(u) / max(e(nv), 1e-9)) * im.shape[0] / N; A, M, _ = X.raster(nv, u); q = X.amostra(X.reduz(im, k), A[..., 0], A[..., 1]); c = X.lin(q[..., :3]); MT |= M
        if r.startswith('shoes'): c = c.mean(-1, keepdims=True) * np.ones(3); c = c / np.median(c[M]); C[M] = np.clip(.5 * c, 0, 1)[M]; Rg[M] = np.clip(.5 - (c.mean(-1) - 1) * .1, .3, .8)[M]; n = X.amostra(X.reduz(nm[..., :2], k), A[..., 0], A[..., 1]); NM[M] = n[M]
        else: l = c.mean(-1); al = q[..., 3] if q.shape[2] > 3 else np.ones_like(l); md = np.median(l[M & (al > .5)]); l = np.clip(.5 * (l / md) ** .8, .04, 1); C[M] = l[M][:, None]; Rg[M] = al[M]; hh[M] = l[M]
    gx = X.normal(np.clip(hh, 0, 1), .9); m2 = Rg > 0; NM = np.where((abs(NM - .5).sum(-1) < 1e-6)[..., None], gx, NM); D, _ = X.dilata(np.dstack([C, NM]), MT); return X.enc(D[..., :3], D[..., 3:5], Rg)
_parte = parte
def parte(v, quais, g, cor, sup, cam, t='', nome=None, **k): # já no mapa novo
    nome = nome or os.path.basename(v['dir'].rstrip('/')); L = []; i = v.setdefault('il', ilhas(v)); quais = np.unique(i) if quais is None else quais
    for q in quais: p = _parte(v, (q,), g, cor, sup, cam, t, **k); s, d = ATL[(nome, int(q))]; p['U'] = p['U'] * s + d; L.append(p)
    return une(L)
def une(L): # peças com o mesmo corpo viram uma
    n = 0; P, F, W, U = [], [], [], []
    for p in L: P.append(p['P']); F.append(p['F'] + n); W.append(p['W']); U.append(p['U']); n += len(p['P'])
    q = dict(L[0]); P, W = np.concatenate(P), np.concatenate(W); _, ix, inv = np.unique(np.round(P, 6), axis=0, return_index=True, return_inverse=True); q['P'], q['W'], q['F'], q['U'] = P[ix], W[ix], inv.reshape(-1)[np.concatenate(F)], None if U[0] is None else np.concatenate(U); return q
# ---------------------------------------------------------------- pele: rosto, mãos e braços
OLHO = 'eyes/high-poly'
# ---------------------------------------------------------------- pele: rosto, pescoço, mãos e braços, olhos
OLHO = 'eyes/low-poly'
def pele_pedacos(R): # lista de (chave, faces do corpo, peso no mapa)
    c = R.c; k = np.nonzero(np.array(['body' in R.g[i] for i in c['G']]))[0]; v = dict(UV=c['UV'], FU=c['FU'][k]); il = ilhas(v); Q = R.P[c['F'][k]].mean(1); W = R.W[c['F'][k]].mean(1); L = []
    lado = {}; 
    for q in range(il.max() + 1):
        m = il == q; n = m.sum(); y = Q[m][:, 1].mean(); x = Q[m][:, 0].mean()
        if n > 3000 and y > 1.5: L.append(('rosto', k[m], 1.28))
        elif 1500 < n < 1700 and abs(x) > .4: L.append(('mao' + 'RL'[int(x < 0)], k[m], .50))
        elif n > 3000:
            L.append(('pescoco', k[m & (Q[:, 1] > R.j('neck02')[1] - .21) & (abs(Q[:, 0]) < .14)], .62)); ab = W[:, [5, 6, 8, 9]].sum(1) > .35
            for s in 'RL': L.append(('braco' + s, k[m & ab & ((Q[:, 0] > 0) == (s == 'R'))], .50))
    return L
def marcos(R): # pontos do rosto: olho, nariz, boca, queixo
    e = R.roupa[OLHO]['P']; o = e[e[:, 0] > 0].mean(0); k = np.array(['body' in R.g[i] for i in R.c['G']]); V = R.P[np.unique(R.c['F'][k])]; m = V[abs(V[:, 0]) < .012]; nz = m[(m[:, 1] > o[1] - .07) & (m[:, 1] < o[1])]; nz = nz[nz[:, 2].argmin()]; b = m[(m[:, 1] < o[1] - .08) & (m[:, 1] > o[1] - .16)]; qx = b[b[:, 2].argmin()]; j = lambda n: R.J[n] if n in R.J else None; bc = [R.J[mh.osso(n)['head']] for n in mh._r['bones'] if n.startswith('oris')]; boca = np.mean(bc, 0) if bc else A3(0, nz[1] - .035, nz[2] + .01); return dict(olho=o, nariz=nz, boca=boca, queixo=qx)
def camada_pele(R, nome, png, olho, barba=0., cor_barba=(.05, .035, .028), sujo=.0, sem=.5): # sem: semente
    K = pele_pedacos(R); im = X.le(D + 'skins/textures/' + png); oi = X.le(D + 'eyes/materials/' + olho); c = R.c; pc = []; rg = np.random.default_rng(int(sem * 100)); R.marco = m = marcos(R); R.K = K
    for n, f, pe in K: F, FU = X.tri(c['F'][f], c['FU'][f]); U = c['UV'][FU].copy(); U[..., 1] = 1 - U[..., 1]; pc.append([n, F, U, pe])
    v = R.roupa[OLHO]; F, FU = X.tri(v['F'], v['FU']); U = v['UV'][FU].copy(); U[..., 1] = 1 - U[..., 1]; pc.append(['olho', F, U, .30]); novo = X.empacota([p[2] for p in pc], [p[3] for p in pc]); N = X.N; C = np.full((N, N, 3), .5); Rg = np.full((N, N), .55); H = np.zeros((N, N)); MT = np.zeros((N, N), bool); ref = None; R.pele = {}
    for (n, F, U, pe), nv in zip(pc, novo):
        pos = (v['P'] if n == 'olho' else R.P)[F]; e = lambda q: abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1])).sum(); I = oi if n == 'olho' else im; k = math.sqrt(e(U) / max(e(nv), 1e-9)) * I.shape[0] / N; A, M, _ = X.raster(nv, np.concatenate([U, pos], 2)); q = X.lin(X.amostra(X.reduz(I, k), A[..., 0], A[..., 1])); R.pele[n] = (F, nv); print('   pele', n, 'escala', round(k, 2))
        if n == 'olho': C[M] = np.clip(q * .5, 0, 1)[M]; Rg[M] = .10; MT |= M; H[M] = .5; continue
        x, y, z = A[..., 2], A[..., 3], A[..., 4]
        if ref is None: fr = M & (z < m['nariz'][2] + .05) & (y < m['olho'][1] + .05) & (y > m['queixo'][1]); ref = np.median(q[fr], 0); print('   pele mediana', ref.round(3))
        if n == 'pescoco': yb = y[M].max(); fx = M & (y > yb - .03); q = q * np.clip(med_p / np.median(q[fx], 0), .6, 1.2) # o pescoço é outro pedaço do mapa: mesma cor do rosto na emenda
        elif n == 'rosto': yb = y[M].min(); fx = M & (y < yb + .03); med_p = np.median(q[fx], 0); print('   emenda', yb.round(3), med_p.round(3))
        t = q / ref; g = t.mean(-1, keepdims=True); t = g + (t - g) * 1.12; rug = .52 + .10 * np.clip(1 - g[..., 0], -.5, 1)
        if n == 'rosto' and barba > 0: # sombra de barba: pontinhos no queixo, bigode e maxilar
            ax = abs(x); dy = y - m['boca'][1]; lab = (x / .028) ** 2 + ((dy) / .0115) ** 2 < 1; topo = .010 + .046 * ss(.030, .072, ax); d = ss(.012, -.006, dy - topo) * ss(-.100, -.055, dy) * ss(.045, .015, z); d = np.where(lab, 0, d); d *= 1 - .75 * ss(.020, .0, abs(dy - .016)) * ss(.006, .0, ax) * 0; ru = rg.random((N, N)); ru = (ru + np.roll(ru, 1, 0) * .6 + np.roll(ru, 2, 0) * .3) / 1.9; p = np.clip(ss(.38, .75, X.bor(ru, .6) * 1.15 - .05) * .42 + .46, 0, 1) * np.clip(d, 0, 1) * barba; cb = np.array(cor_barba) / .5 * 1.; t = t * (1 - p[..., None]) + cb * 1.1 * p[..., None]; rug = rug + .15 * p
        if sujo: s_ = X.bor(rg.normal(0, 1, (N, N)), 14); s_ = s_ / s_.std(); t *= (1 - sujo * np.clip(.35 + .3 * s_, 0, 1))[..., None] * np.array([1, .96, .9]) ** (sujo * 2)
        C[M] = np.clip(.5 * t, 0, 1)[M]; Rg[M] = rug[M]; MT |= M; H[M] = np.clip(g[..., 0], .2, 1.8)[M] * .5
    h = H - X.bor(np.where(MT, H, .5), 5); nm = X.normal(h, 2.2); D_, _ = X.dilata(np.dstack([C, nm, Rg]), MT); return X.enc(D_[..., :3], D_[..., 3:5], D_[..., 5])
def pele(R, cor, nome, bracos=True, rosto=True): # geometria da pele, já no mapa da camada
    L = []
    for n, (F, nv) in R.pele.items():
        if n == 'olho': v = R.roupa[OLHO]; p = compacta(peca('olhos', v['P'].copy(), F, v['PW'].copy(), (.80, .78, .75), 6, nv, nome)); L.append(p); continue
        if n.startswith('braco') and not bracos: continue
        p = compacta(peca({'r': 'rosto', 'p': 'rosto', 'm': 'bracos', 'b': 'bracos'}[n[0]], R.P.copy(), F, R.W.copy(), cor, 6, nv, nome)); p['n'] = n
        L.append(p)
    return L
# ---------------------------------------------------------------- redução e prévia
def para_blender(p, nome='p'):
    o = malha(nome, p['P'], p['F'], None, 0, None if p['U'] is None else np.stack([p['U'].reshape(-1, 2)[:, 0], 1 - p['U'].reshape(-1, 2)[:, 1]], 1)); return o
def de_blender(o, p):
    m = o.data; m.calc_loop_triangles(); k = len(m.loop_triangles); a = np.zeros(k * 3, int); m.loop_triangles.foreach_get('vertices', a); b = np.zeros(k * 3, int); m.loop_triangles.foreach_get('loops', b); c = np.zeros(len(m.vertices) * 3); m.vertices.foreach_get('co', c); q = dict(p); q['P'] = c.reshape(-1, 3); q['F'] = a.reshape(-1, 3)
    if p['U'] is not None: u = np.zeros(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2)[b]; q['U'] = np.stack([u[:, 0], 1 - u[:, 1]], 1).reshape(-1, 3, 2)
    bpy.data.objects.remove(o); bpy.context.view_layer.update(); return q
def reduz_peca(p, alvo):
    if len(p['F']) <= alvo: return p
    S = bvh([p]); N0 = normais(p['P'], p['F']); o = para_blender(p); modo(o, 'DECIMATE', ratio=alvo / len(p['F']), use_symmetry=False); q = de_blender(o, p); q['W'] = pesos_perto(S, q['P']); q.pop('N', None); return compacta(q)
def previa(pecas, arq, vistas, cams, res=(480, 760), am=10):
    import runpy; V = runpy.run_path('/tmp/w/p/prev.py'); mats = {}; L = []; imgs = {}
    for o in list(bpy.data.objects):
        if o.type == 'MESH': bpy.data.objects.remove(o)
    for c, d in cams.items():
        for t in ('a', 'n'):
            a = d[t]; a = np.dstack([a, np.full(a.shape[:2], 255, np.uint8)]) if t == 'n' else a; al = d['r'] if c in ('cabelo', 'mechas') and t == 'a' else None; im = Image.fromarray(a); im.putalpha(Image.fromarray(al)) if al is not None else None; f = '/tmp/w/p/pv%d_%s_%s.png' % (os.getpid(), c, t); im.save(f); imgs[c, t] = f
    for i, p in enumerate(pecas):
        cam = p.get('cam'); cam = {2: None}.get(cam, cam); ch = (cam, tuple(np.round(p['cor'], 3)), p['sup'])
        if ch not in mats:
            m = bpy.data.materials.new('m%d' % i); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = {1: .35, 4: .6, 6: .5, 8: .55}.get(p['sup'], .85); b.inputs['Metallic'].default_value = 1. if p['sup'] == 1 else 0.; b.inputs['Base Color'].default_value = (*p['cor'], 1)
            if cam in cams:
                t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(imgs[cam, 'a']); x = n.nodes.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = [v * 2 for v in p['cor']]; n.links.new(t.outputs[0], x.inputs[0]); n.links.new(x.outputs[0], b.inputs['Base Color']); q = n.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(imgs[cam, 'n']); q.image.colorspace_settings.name = 'Non-Color'; w = n.nodes.new('ShaderNodeNormalMap'); n.links.new(q.outputs[0], w.inputs[1]); n.links.new(w.outputs[0], b.inputs['Normal'])
                if cam in ('cabelo', 'mechas') and p['sup'] == 8: mt = n.nodes.new('ShaderNodeMath'); mt.operation = 'GREATER_THAN'; mt.inputs[1].default_value = .35; n.links.new(t.outputs[1], mt.inputs[0]); n.links.new(mt.outputs[0], b.inputs['Alpha'])
            mats[ch] = m
        o = para_blender(p); o.data.materials.append(mats[ch]); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); L.append(o)
        if p['U'] is None: pass
    I = []
    for cam, lente in vistas: V['render'](None, '/tmp/w/p/q%d.png' % os.getpid(), cam, lente, res, am); I.append(Image.open('/tmp/w/p/q%d.png' % os.getpid()).convert('RGB'))
    Z = Image.new('RGB', (res[0] * len(I), res[1])); [Z.paste(m, (i * res[0], 0)) for i, m in enumerate(I)]; Z.save(arq)
def fundo_mechas(): d = np.load(T + 'camadas_cavalo.npz'); return dict(a=d['10a'], n=d['10n'], r=d['10r'])
VISTAS = [((.9, 1.35, -4.2, 0, .92, 0), 70), ((-3.4, 1.35, 2.6, 0, .92, 0), 70), ((.25, 1.70, -1.15, 0, 1.66, -.04), 70)]
# ---------------------------------------------------------------- cabelo, barba e sobrancelha
def chapeu_y(R): return R.marco['olho'][1] + .052 # altura em que o chapéu assenta
def cabelo(R, nome, cor, aperta=True, corta=None): # cabelo do MakeHuman; o que fica debaixo do chapéu encolhe para dentro da copa
    v = R.roupa[nome]; p = parte(v, None, 'cabelo', cor, 8, 'cabelo', 'cabelo', nome); y0 = chapeu_y(R) - .012; c = A3(0, y0, -.062)
    if aperta: d = p['P'] - c; h = d[:, 1]; k = ss(-.01, .025, h)[:, None]; r = np.linalg.norm(d * A3(1 / .0888, 1 / .091, 1 / .1123), axis=1)[:, None]; alvo = np.minimum(1, 1.0 / np.maximum(r, 1e-3)); p['P'] = c + d * (1 - k + k * alvo)
    if corta: p = filtra(p, corta(centro(p)))
    return p
def fios_no(R, n_faixas, pos, larg, comp, direcao, cor, curva=.3, solta=.004, grupo='barba', segs=3, dupla=True, S=None, rg=None): # tufos da camada das mechas presos na pele
    S = S or bvh([p for p in R.peca_rosto]); rg = rg or np.random.default_rng(9); V, F, U, tom = [], [], [], []; k = 0
    for q in pos:
        a, nn, t, dist = S['b'].find_nearest(Vector(q)); a, nn = np.array(a), un(np.array(nn)); d = direcao(a, nn); d = un(d - nn * (d @ nn) * .8); la = un(np.cross(d, nn)); w = larg * rg.uniform(.8, 1.25) / 2; L = comp(a) if callable(comp) else comp; L *= rg.uniform(.8, 1.15); tf = rg.integers(5); u0 = (tf + .10) / 5; u1 = (tf + .90) / 5; um_ = rg.uniform(.80, .97); pt = a - nn * .002; dd = un(d + nn * curva); linhas = []
        for i in range(segs + 1):
            f = i / segs; linhas.append((pt.copy(), f)); dd = un(dd - nn * curva * .55 + A3(0, -.12, 0)); pt = pt + dd * L / segs; h = S['b'].find_nearest(Vector(pt)); s_ = (pt - np.array(h[0])) @ np.array(h[1]); pt = pt + np.array(h[1]) * max(0, solta * (1 - f * .3) - s_)
        for i, (c, f) in enumerate(linhas): ww = w * (1 - .35 * f); V += [c - la * ww, c + nn * ww * .35, c + la * ww]; U += [(u0, f * um_), ((u0 + u1) / 2, f * um_), (u1, f * um_)]
        for i in range(segs):
            for j in range(2): a0 = k + i * 3 + j; F += [(a0, a0 + 1, a0 + 4), (a0, a0 + 4, a0 + 3)]
        k += 3 * (segs + 1)
    V, F, U = np.array(V), np.array(F), np.array(U); N_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); c = V[F].mean(1); fora = np.array([S['b'].find_nearest(Vector(x))[1] for x in c]); m = (N_ * fora).sum(1) < 0; F[m] = F[m][:, ::-1]; W = np.zeros((len(V), NO)); W[:, 3] = 1; return peca(grupo, V, F, W, cor, 8, U[F], 'mechas', 'cabelo')
def espalha(R, teste, n, rg): # pontos na pele do rosto onde teste(p) deixa
    P = np.concatenate([p['P'][p['F']] for p in R.peca_rosto]); a = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1); m = teste(P.mean(1)); a = a * m; i = rg.choice(len(P), n, p=a / a.sum()); r = np.sqrt(rg.random(n)); s = rg.random(n); return P[i, 0] * (1 - r)[:, None] + P[i, 1] * (r * (1 - s))[:, None] + P[i, 2] * (r * s)[:, None]
def bigode(R, cor, n=70, comp=.034): # pontas caídas
    b = R.marco['boca']; nz = R.marco['nariz']; rg = np.random.default_rng(4); y0 = b[1] + .5 * (nz[1] - b[1]) - .002; L = []
    for s in (1, -1):
        for i in range(n // 2): x = rg.uniform(.001, .027); L.append(A3(s * x, y0 + rg.uniform(-.005, .006) - x * .12, b[2] - .01))
    return fios_no(R, 0, L, .012, lambda a: comp * (.75 + .5 * ss(0, .025, abs(a[0]))), lambda a, n_: A3(np.sign(a[0]) * (.9 if abs(a[0]) > .006 else .5), -.62 - .8 * ss(.014, .03, abs(a[0])), 0), cor, .35, .004, 'bigode', 3, rg=rg)
def barba(R, cor, n=420, comp=.030, baixo_=.0): # cobre queixo e maxilar
    b = R.marco['boca']; rg = np.random.default_rng(5)
    def t(c): ax = abs(c[:, 0]); dy = c[:, 1] - b[1]; topo = -.014 + .062 * ss(.030, .070, ax); return (dy < topo) & (dy > -.058) & (c[:, 2] < .0) & ~((ax < .030) & (abs(dy) < .012)) & (c[:, 2] < b[2] + .092)
    L = espalha(R, t, n, rg); return fios_no(R, 0, L, .0078, lambda a: comp * (1 - .30 * ss(.03, .07, abs(a[0]))), lambda a, n_: A3(a[0] * .8, -1, -.10), cor, .05, .0016, 'barba', 2, rg=rg)
def cilios(R, cor, k=.5): # cílios curtos: encolhem para a pálpebra
    p = parte(R.roupa['eyelashes/eyelashes01'], None, 'sobrancelha', cor, 8, 'cabelo', 'cabelo', 'eyelashes/eyelashes01'); S = bvh(R.peca_rosto[:1]); p['P'] = np.array([np.array(a := S['b'].find_nearest(Vector(q))[0]) * (1 - k) + q * k for q in p['P']]) + A3(0, 0, -.0004); return p
def sobrancelha(R, nome, cor, grossa=1.): v = R.roupa[nome]; p = parte(v, None, 'sobrancelha', cor, 8, 'cabelo', 'cabelo', nome); y = p['P'][:, 1]; m = np.array([y[abs(p['P'][:, 0] - x) < .006].mean() for x in p['P'][:, 0]]); p['P'] = p['P'] + A3(0, 1, 0) * ((y - m) * (grossa - 1))[:, None] + A3(0, 0, -1) * (abs(y - m) * (grossa - 1) * .25)[:, None]; N = normais(p['P'], p['F']); p['P'] = p['P'] + A3(0, 0, -.0012); return p
# ---------------------------------------------------------------- bota e bolsas
def botina(R, cor, y=.125): p = parte(R.roupa['shoes01'], None, 'botas', cor, 4, 'cabelo', '', 'shoes01'); return corta(p, p['P'][:, 1] - y)
def mochila(S, cor=(.16, .070, .030), rolo=(.20, .05, .035)): # nas costas: saco de couro com aba, fivelas, bolso e cobertor enrolado
    zc = max(raio(S, A3(x, y, 0), A3(0, 0, 1)) or 0 for x in (-.06, .06) for y in (1.2, 1.3, 1.38)); z = zc + .068; W = um(o1=.25, o2=.75); I = np.eye(3); L = []; esc = tuple(v * .7 for v in cor)
    v, f = caixa(A3(0, 1.255, z), I, (.128, .150, .066), .62, 5); k = ss(.12, -.15, v[:, 1] - 1.255); v[:, 0] *= .88 + .14 * k; v[:, 2] = z + (v[:, 2] - z) * (.82 + .22 * k); v[:, 2] += .006 * np.sin(v[:, 0] * 55) * np.sin(v[:, 1] * 40); L.append(geo('mochila', (v, f), S, cor, 4, W)); v, f = caixa(A3(0, 1.345, z + .008), I, (.126, .074, .068), .55, 4); v[:, 1] -= .010 * ss(.05, .12, abs(v[:, 0])) ; L.append(geo('mochila', (v, f), S, tuple(c * .86 for c in cor), 4, W)); v, f = caixa(A3(0, 1.185, z + .066), I, (.078, .052, .026), .6, 3); L.append(geo('mochila', (v, f), S, tuple(c * .92 for c in cor), 4, W)); 
    for x in (-.062, .062):
        C = np.array([A3(x, 1.40, z + .060), A3(x, 1.35, z + .078), A3(x, 1.29, z + .078), A3(x, 1.235, z + .074)]); L.append(geo('mochilat', tira(C, np.array([[0, .4, 1.], [0, .1, 1], [0, 0, 1], [0, 0, 1]]), .020, .004)[:2], S, esc, 4, W)); q = [A3(x + a * .013, 1.265 + b * .013, z + .084) for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1))]; L.append(geo('mochilaf', tubo(q, .0024, 5, True), S, LATAO, 1, W))
    a = np.linspace(-.158, .158, 15); C = np.stack([a, np.full(15, 1.445) + .004 * np.cos(a * 20), np.full(15, z - .004)], 1); v, f = tubo(C, .050 + .002 * np.sin(a * 60), 16); L.append(geo('rolo', (v, f), S, rolo, 5, W))
    for s in (1, -1): # ponta do cobertor em espiral
        t = np.linspace(0, 15, 40); r = .046 * (1 - t / 17); L.append(geo('rolo', tubo(np.stack([np.full(40, s * .159), 1.445 + r * np.sin(t), z - .004 + r * np.cos(t)], 1), .0042, 4), S, tuple(v * .8 for v in rolo), 5, W))
    for x in (-.085, .085): t = np.arange(20) / 20 * 6.2832; C = np.stack([np.full(20, x), 1.445 + .055 * np.sin(t), z - .004 + .055 * np.cos(t)], 1); D_ = np.stack([np.zeros(20), np.sin(t), np.cos(t)], 1); L.append(geo('mochilat', tira(C, D_, .020, .004, True)[:2], S, esc, 4, W))
    return L
def alcas(S, cor, x=.118): # alças da mochila: por cima do ombro e por baixo do braço
    L = []
    for s in (1, -1): c = A3(s * x, 1.335, .02); C, Dd, r = volta(S, c, A3(s * .12, .99, 0), A3(0, 0, -1), 48, .005); L.append(geo('alcas', tira(C, Dd, .034, .005, True)[:2], S, cor, 4))
    return L
def juntas_braco(R, lado): return R.Rd[lado]
def camisa(R, S0, cor, lados='RL', t=None, gola=True): # camisa do suit01: tronco, mangas (arregaçadas quando t) e dobras
    v = R.roupa['male_casualsuit01']; p = justa(R, parte(v, (0, 1, 4, 5), 'camisa', cor, 5, 'camisa', '', 'male_casualsuit01'), .42); m = pw(p, BR) > .5; L = []; tr = filtra(p, ~m); mg = filtra(p, m); mg['g'] = 'manga'; L.append(tr)
    if t is not None:
        for s in lados: mg = corta_manga(R, mg, s, t)
        L.append(mg)
        for s in lados: L.append(dobra_manga(R, mg, s, t, tuple(c * 1.12 for c in cor)))
    else: L.append(mg)
    return L
def calca(R, cor, f=.50): return justa(R, parte(R.roupa['male_casualsuit01'], (2, 3), 'calca', cor, 5, 'calca', '', 'male_casualsuit01'), f)
def barras(S, R, cor, y=.115, alt=.055): # barra da calça dobrada
    L = []
    for s, o in (('R', 11), ('L', 14)):
        A, B = R.j('lowerleg01.' + s), R.j('foot.' + s); n = 30; a = np.arange(n) / n * 2 * np.pi; P = []; cs = [(-.5, .003), (-.5, .010), (-.2, .0125), (.2, .0115), (.46, .0105), (.5, .007), (.5, .000)]; c0 = B + (A - B) * (y - B[1]) / (A[1] - B[1]); rs = [volta(S, c0 + A3(0, k * alt, 0), A3(1, 0, 0), FR, n, 0, longe=.13)[2] for k in (-.5, 0, .5)]; r0 = np.maximum(np.maximum(rs[0], rs[1]), rs[2])
        for k, e in cs: P.append(c0 + A3(0, k * alt, 0) + (A - B) * 0 + np.stack([np.cos(a), np.zeros(n), -np.sin(a)], 1) * (r0 + e + .0012 * np.sin(a * 5 + k * 3))[:, None])
        V, F = malha_grade(np.array(P), roda_v=True); F = orienta(V, F, lambda c: (c - c0) * A3(1, 0, 1)); w = np.zeros(NO); w[o] = .75; w[o + 1] = .25; L.append(geo('barra', (V, F), S, cor, 5, w))
    return L
def vivas(*L): # achata listas
    o = []; [o.extend(vivas(*x)) if isinstance(x, (list, tuple)) else o.append(x) for x in L if x is not None]; return o
# ---------------------------------------------------------------- chapéus: feltro de uma peça só, com vinco, beliscões e aba curvada; origem no centro da base da copa
def chapeu(cor, fita, estrela=0, top=.128, w=.208, l=.224, c=.060, vinco=.020, mole=0., frente=.018, couro=0, fiv=1, rx=.0935, rz=.1150, chato=0):
    na = 60; a = np.arange(na) / na * 2 * np.pi; cx, cz = np.cos(a), np.sin(a); L = []; w3 = um(o3=1); ond = mole * (.006 * np.sin(a * 3 + 1) + .004 * np.sin(a * 5 + 2)); P = []
    def copa(t, q=1.): # t: altura 0..1; q: recuo para o centro no topo
        k = 1 - .15 * t ** 1.6; x = cx * rx * k * q; z = cz * rz * k * q; y = np.full(na, top * t); return x, y, z
    def molda(x, y, z, t): # vinco do topo, beliscões da frente, frente mais alta
        h = ss(.35, 1, y / top); y = y + h * (-.014 * z / rz + .004) ; y = y - h * (0 if chato else 1) * vinco * 1.35 * np.exp(-(x / .021) ** 2) * ss(-.112, -.06, z * 1) * (1 - .35 * ss(.02, .1, z)) if not chato else y - h * .004 * (1 - np.hypot(x / rx, z / rz)); b = np.exp(-(((z + .068) / .030) ** 2)) * ss(.45, .95, y / top) * (0 if chato else 1); x = x - np.sign(x) * b * frente * ss(.012, .05, abs(x)); y = y + mole * .004 * np.sin(x * 60 + z * 40) * h; return np.stack([x, y, z], 1)
    # por baixo: forro, aba de baixo, beirada, aba de cima, copa
    def aba(k, lado): # k 0 na copa, 1 na beirada
        W_, L_ = w, l; R = np.hypot(cx * rx, cz * rz); r0 = np.stack([cx * rx, cz * rz], 1); r1 = np.stack([cx * W_, cz * L_], 1); p = r0 * (1 - k) + r1 * k; s = np.clip((abs(p[:, 0]) - .075) / (w - .075), 0, 1.3); y = c * s ** 1.9 * ss(0, .6, k) - .026 * np.clip((abs(p[:, 1]) - .09) / (l - .09), 0, 1.2) ** 1.5 * (1 - s) + ond * k ** 1.5; x = p[:, 0] * (1 - .05 * s ** 2); return np.stack([x, y + lado * .0024 + .0035 * (1 - k) ** 8 * (lado > 0), p[:, 1]], 1)
    P.append(np.stack([cx * rx * .93, np.full(na, .035), cz * rz * .93], 1)); P.append(np.stack([cx * rx * .96, np.full(na, .004), cz * rz * .96], 1)); ks = [.03, .2, .42, .65, .85, .97]; P += [aba(k, -1) for k in ks]; bd = aba(1, 0); ce = un(bd * A3(1, 0, 1)); P += [aba(1, -1.35) + ce * .0008, bd + ce * .0028, aba(1, 1.35) + ce * .0008]; P += [aba(k, 1) for k in ks[::-1]]
    for t, q in [(.03, 1.006), (.07, 1.), (.2, 1), (.36, 1), (.52, 1), (.68, 1), (.80, 1), (.89, .99), (.955, .965), (.99, .915), (1.0, .84), (1.0, .70), (1.0, .52), (1.0, .34), (1.0, .17)]: P.append(molda(*copa(t, q), t))
    V, F = malha_grade(np.array(P), roda_v=True); k = len(V); V = np.vstack([V, P[-1].mean(0), P[0].mean(0) + A3(0, .03, 0)]); m = (len(P) - 1) * na; F = np.vstack([F, [(k, m + j, m + (j + 1) % na) for j in range(na)], [(k + 1, (j + 1) % na, j) for j in range(na)]]); n_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); top_ = V[F].mean(1)[:, 1] > top * .9; F = F if n_[top_][:, 1].sum() > 0 else F[:, ::-1]; W = np.broadcast_to(w3, (len(V), NO)).copy(); L.append(peca('chapeu', V, F, W, cor, 4 if couro else 10))
    # fita com nó ou fivela
    fx = [molda(*copa(t), t) * A3(1, 1, 1) + np.stack([cx, np.zeros(na), cz], 1) * e for t, e in ((.035, .0012), (.045, .0038), (.13, .0042), (.215, .0038), (.225, .0008))]; V, F = malha_grade(np.array(fx), roda_v=True); F = orienta(V, F, lambda q: q * A3(1, 0, 1)); L.append(peca('fita', V, F, np.broadcast_to(w3, (len(V), NO)).copy(), fita, 4 if couro or fiv else 5)); py = top * .13
    if estrela: L.append(peca('estr', *estrela_geo(A3(0, py + .006, -rz - .009), A3(0, .12, -1), .027), None, (.62, .42, .13), 1))
    if fiv: q = A3(rx + .006, py, .012); L.append(peca('fiv', *junta_geo([tubo([q + A3(0, b * .013, d_ * .012) for b, d_ in ((-1, -1), (-1, 1), (1, 1), (1, -1))], .0022, 5, True), caixa(q + A3(-.001, 0, .026), np.eye(3), (.002, .010, .012), .5, 1)]), None, LATAO, 1))
    else: q = A3(-rx - .005, py, .010); L.append(peca('fita', *junta_geo([caixa(q, np.eye(3), (.005, .012, .009), .7, 2), caixa(q + A3(0, .004, .021), G.gira((1, 0, 0), .35), (.003, .010, .018), .6, 2), caixa(q + A3(0, -.006, .018), G.gira((1, 0, 0), -.45), (.003, .009, .016), .6, 2)]), None, fita, 5))
    for p in L:
        if p['W'] is None or p['W'].ndim == 0 or len(p['W'].shape) < 2: p['W'] = np.broadcast_to(w3, (len(p['P']), NO)).copy()
    return L
def estrela_geo(c, n, r, pontas=5, esp=.004): # estrela em relevo, com bolinha nas pontas
    n = un(A3(*n)); u = un(np.cross(A3(0, 1, 0), n)); v = np.cross(n, u); m = pontas * 2; a = np.arange(m) / m * 2 * np.pi + np.pi / 2; rr = np.where(np.arange(m) % 2 == 0, r, r * .46); B = c + (u * np.cos(a)[:, None] + v * np.sin(a)[:, None]) * rr[:, None]; V = [c + n * esp * 1.5]; V += list(B + n * esp * .35); V += list(B - n * esp * .6); F = [];
    for i in range(m): j = (i + 1) % m; F += [(0, 1 + i, 1 + j), (1 + i, 1 + m + i, 1 + m + j), (1 + i, 1 + m + j, 1 + j)]
    V, F = np.array(V), np.array(F); V2 = V[F].reshape(-1, 3); F2 = np.arange(len(V2)).reshape(-1, 3); q = V2[F2].mean(1) - (c - n * esp); nn = np.cross(V2[F2[:, 1]] - V2[F2[:, 0]], V2[F2[:, 2]] - V2[F2[:, 0]]); F2[(nn * q).sum(1) < 0] = F2[(nn * q).sum(1) < 0][:, ::-1]; L = [(V2, F2)]
    for i in range(0, m, 2): L.append(caixa(B[i], np.stack([u, v, n], 1), (.0032,) * 3, 1., 1))
    return junta_geo(L)
CH = {'cowboy': dict(cor=(.20, .083, .034), fita=(.055, .022, .011)), 'rancheiro': dict(cor=(.155, .110, .062), fita=(.022, .016, .012), top=.120, w=.205, c=.085, mole=1, fiv=0), 'apostador': dict(cor=(.145, .020, .020), fita=(.012, .008, .008), top=.100, w=.180, l=.195, c=.022, chato=1, fiv=0), 'barao': dict(cor=(.020, .017, .021), fita=(.60, .40, .10), estrela=1, top=.150, w=.200, c=.050), 'mariachi': dict(cor=(.72, .62, .44), fita=(.36, .030, .022), top=.170, w=.272, l=.285, c=.060, vinco=.014, fiv=0), 'vaqueiro': dict(cor=(.42, .255, .098), fita=(.13, .05, .02), top=.135, w=.195, c=.070), 'pistoleiro': dict(cor=(.072, .033, .020), fita=(.030, .013, .009), top=.112, w=.190, c=.055, couro=1, mole=.7), 'xerife': dict(cor=(.030, .022, .018), fita=(.010, .008, .007), estrela=1, top=.122, c=.055), 'fazendeiro': dict(cor=(.60, .49, .30), fita=(.145, .068, .028), top=.140, w=.215, l=.225, c=.075, fiv=0)}
def no_lugar(L, d): # copia as peças deslocadas
    o = []
    for p in L: q = dict(p); q['P'] = p['P'] + d; o.append(q)
    return o
# ---------------------------------------------------------------- acessórios de cada um
def estrela_peito(S, x=-.098, y=1.365, r=.040, cor=(.66, .43, .12)):
    h = raio(S, A3(x, y, 0), FR); c = A3(x, y, 0) + FR * h; n = S['b'].find_nearest(Vector(c))[1]; n = un(A3(*n)); n = n if n[2] < 0 else -n; v, f = junta_geo([estrela_geo(c + n * .006, n, r, 6, .006), torno([(-.002, 0), (-.002, r * .44), (.0045, r * .42), (.0068, r * .34), (.0078, 0)], c + n * .006, n, 16)]); return geo('estrela', (v, f), S, cor, 1)
def faixa(S, cor, y=1.005, alt=.092): # faixa de pano na cintura, com nó e duas pontas caídas do lado esquerdo
    n = 72; ys = np.linspace(y + alt / 2, y - alt / 2, 11); P, a = pano_volta(S, A3(0, 0, .008), ys, n, .010, lambda x, k: .0042 * math.sin(k * 21 + 1.3 * math.sin(x * 2 + .6)) + .0022 * math.sin(x * 9 + k * 4) + .006 * math.sin(math.pi * k), seguir=.5); P[:, :, 1] += (.016 * np.cos(a + .5))[None]; P[0] += (P[1] - P[0]) * .0; V, F = malha_grade(P, roda_v=True); F = orienta(V, F, lambda c: c * A3(1, 0, 1)); w = um(o0=.8, o1=.2); L = [nos_dois_lados(geo('faixa', (V, F), S, cor, 5, w), .008)]
    j = int((math.pi * .80) / (2 * math.pi) * n); c = P[5, j]; d = un(c * A3(1, 0, 1)); la = un(np.cross(A3(0, 1, 0), d)); no = [caixa(c + d * .012, np.stack([la, A3(0, 1, 0), d], 1), (.026, .030, .018), .9, 3)]; L.append(geo('faixa', junta_geo(no), S, cor, 5, w))
    for s, L_, g in ((-1, .36, .10), (1, .29, -.06)):
        m = 15; t = np.linspace(0, 1, m); C = []
        for k in t: y_ = c[1] - .015 - k * L_; h = raio(S, A3(0, y_, .01), un(d + la * (g * k + .02 * s))) or .15; C.append(A3(0, y_, .01) + un(d + la * (g * k + .02 * s)) * (max(h, .145 if k > .3 else h) + .016 + .004 * math.sin(k * 7 + s)))
        C = np.array(C); q = np.linspace(-1, 1, 7); lg = .030 + .018 * t; Q = np.stack([C + la * (x * lg)[:, None] + d * (.005 * np.sin(x * 4.5 + t * 6 + s))[:, None] + A3(0, -1, 0) * (.022 * (x * s) * t ** 4)[:, None] for x in q], 1); V, F = malha_grade(Q); F = orienta(V, F, lambda c: c * A3(1, 0, 1)); W = np.zeros((len(V), NO)); k = np.repeat(t, 7); W[:, 13] = .15 + .55 * k; W[:, 0] = 1 - W[:, 13]; L.append(nos_dois_lados(peca('faixaponta', V, F, W, cor, 5, fl=(c[1] - .03, c[1] - L_)), .003))
    return L
def luvas(R, cor): # couro preto sem dedos, com punho e presilha
    L = []
    for s, m, o in (('R', 6, 16), ('L', 9, 17)):
        k = np.array([n for n in range(len(R.K)) if R.K[n][0] == 'mao' + s]); F = X.tri(R.c['F'][R.K[k[0]][1]], R.c['FU'][R.K[k[0]][1]])[0]; kb = [n for n in range(len(R.K)) if R.K[n][0] == 'braco' + s][0]; F = np.vstack([F, X.tri(R.c['F'][R.K[kb][1]], R.c['FU'][R.K[kb][1]])[0]]); p = compacta(peca('luvas', R.P.copy(), F, R.W.copy(), cor, 4)); d1, d2, A, B, C = R.Rd[s]; pu, f, a, n_ = R.palma[s]; N = normais(p['P'], p['F']); x = (p['P'] - C) @ d2; dd = (p['P'] - pu) @ f; lat = (p['P'] - pu) @ a; g = np.maximum(-.062 - x, dd - .105 + .9 * np.maximum(lat - .028, 0)); p['P'] = p['P'] + N * .0030; p = corta(p, g); L.append(nos_dois_lados(p, .0022)); S = bvh([p]); c0 = C - d2 * .020; u = un(np.cross(d2, n_)); CC, Dd, _ = volta(S, c0, u, n_, 28, .003, longe=.1); L.append(geo('luvas', tira(CC, Dd, .020, .0035, True)[:2], S, tuple(v * 1.5 for v in cor), 4))
    return L
def faixas_bota(S, R, cor, alturas, grupo='botas'): # tiras de pano e couro enroladas no cano
    L = []; rg = np.random.default_rng(12)
    for s, o in (('R', 11), ('L', 14)):
        A, B = R.j('lowerleg01.' + s), R.j('foot.' + s)
        for i, y in enumerate(alturas):
            c0 = B + (A - B) * (y - B[1]) / (A[1] - B[1]); u = un(A3(1, rg.uniform(-.16, .16), 0)); v = un(A3(0, rg.uniform(-.16, .16), -1)); C, Dd, _ = volta(S, c0, u, v, 30, .0025 + .0015 * (i % 2), longe=.14); k = rg.uniform(.75, 1.3); w = np.zeros(NO); w[o] = 1; L.append(geo(grupo, tira(C, Dd, rg.uniform(.020, .030), .0042, True)[:2], S, tuple(x * k for x in cor[i % len(cor)]), 5 if i % len(cor) else 4, w))
    return L
def presilha_coxa(S, R, cor, y=.80): # tira do coldre na perna direita
    A, B = R.j('upperleg01.R'), R.j('lowerleg01.R'); c = B + (A - B) * (y - B[1]) / (A[1] - B[1]); C, Dd, _ = volta(S, c, A3(1, 0, 0), un(A3(0, .05, -1)), 32, .003, longe=.16); return geo('coldrealca', tira(C, Dd, .020, .0035, True)[:2], S, cor, 4, um(o10=1))
def punhos(R, S, cor, t=.232, larg=.020): # punho da camisa aparecendo na manga do casaco
    L = []
    for s, o in (('R', 5), ('L', 8)):
        d1, d2, A, B, C = R.Rd[s]; q = B + d2 * t; u = un(np.cross(d2, A3(0, 0, 1))); v = np.cross(d2, u); n = 26; a = np.arange(n) / n * 2 * np.pi; r = np.array([raio(S, q, u * math.cos(x) + v * math.sin(x), .12) or .035 for x in a]); P = [q + d2 * h + (u * np.cos(a)[:, None] + v * np.sin(a)[:, None]) * (r + e)[:, None] for h, e in ((-larg, .0005), (-larg * .5, .0025), (larg * .6, .0040), (larg, .0032), (larg, .0002))]; V, F = malha_grade(np.array(P), roda_v=True); F = orienta(V, F, lambda c: (c - q) - d2 * ((c - q) @ d2)[:, None]); L.append(geo('punho', (V, F), S, cor, 5))
    return L
def gravata(S, cor): # laço fino de fita no colarinho
    c = A3(0, 1.487, 0); h = raio(S, c, FR); c = c + FR * (h + .010); L = [caixa(c, np.eye(3), (.008, .008, .006), .9, 2)]
    for s in (1, -1): L.append(caixa(c + A3(s * .024, .001, .003), G.gira((0, 0, 1), s * .12), (.019, .011, .004), .9, 2)); t = np.linspace(0, 1, 7); C = np.stack([s * (.006 + .016 * t), 1.482 - .085 * t, np.array([-(raio(S, A3(s * (.006 + .016 * k), 1.482 - .085 * k, 0), FR) or .1) - .006 for k in t])], 1); L.append(tira(C, np.repeat(FR[None], 7, 0), .011, .003)[:2])
    return geo('gravata', junta_geo(L), S, cor, 5)
# ---------------------------------------------------------------- personagens
def velho(k): return [(n.replace('-young', '-' + i), q * v) for i, v in (('young', 1 - k), ('old', k)) for n, q in G.MASC if 'macrodetails' in n] + [(n, q) for n, q in G.MASC if 'macrodetails' not in n]
def lr(n, k): return [(n.replace('/', '/' + s, 1), k) for s in ('l-', 'r-')]
FIRME = [('chin/chin-prominent-incr', .45), ('chin/chin-width-incr', .5), ('chin/chin-bones-incr', .45), ('head/head-square', .45), ('eyebrows/eyebrows-trans-down', .7), ('eyebrows/eyebrows-trans-forward', .5), ('mouth/mouth-scale-horiz-incr', .3), ('mouth/mouth-upperlip-volume-decr', .5), ('head/head-fat-decr', .5), ('eyebrows/eyebrows-angle-down', .45)] + lr('cheek/cheek-bones-incr', .6) + lr('cheek/cheek-inner-decr', .3)
GENTE = {
  'cowboy': dict(rosto=velho(.15) + FIRME, pele=(.53, .305, .195), tex='young_lightskinned_male_diffuse2.png', olho='brownlight_eye.png', barba=.42),
  'xerife': dict(rosto=velho(.38) + FIRME + [('head/head-square', .3), ('nose/nose-scale-horiz-incr', .35), ('nose/nose-hump-incr', .4), ('mouth/mouth-angles-down', .4)], pele=(.46, .262, .168), tex='middleage_lightskinned_male_diffuse2.png', olho='brown_eye.png', barba=.62),
  'foradalei': dict(rosto=G.MASC + FIRME + [('eyebrows/eyebrows-angle-down', .6), ('eyes/l-eye-height2-decr', .5), ('eyes/r-eye-height2-decr', .5)], pele=(.42, .235, .15), tex='young_lightskinned_male_diffuse3.png', olho='brown_eye.png', barba=.5),
  'cowgirl': dict(corpo=G.FEM, rosto=None, pele=(.56, .35, .255), tex='young_lightskinned_female_diffuse2.png', olho='green_eye.png', barba=0),
  'jaqueta': dict(rosto=velho(.62) + FIRME + [('head/head-rectangular', .35), ('nose/nose-hump-incr', .5), ('mouth/mouth-angles-down', .6), ('eyebrows/eyebrows-trans-down', .4)], pele=(.50, .295, .20), tex='old_lightskinned_male_diffuse2.png', olho='grey_eye.png', barba=1.)}
ROUPAS = ('male_casualsuit01', 'male_casualsuit05', 'male_elegantsuit01', 'shoes01', 'short02', 'short04', 'long01', OLHO, 'eyebrows/eyebrow001', 'eyebrows/eyebrow010', 'eyelashes/eyelashes01')
def prepara(n): # corpo, pele e superfície do rosto
    g = GENTE[n]; R = base(g.get('corpo', G.MASC), ROUPAS, rosto=g['rosto']); cb = {'jaqueta': (.20, .295, .36)}.get(n, (.045, .030, .024)); cam = camada_pele(R, 'pele_' + n, g['tex'], g['olho'], g['barba'], cb, sem=len(n) * .1); pe = pele(R, g['pele'], 'pele_' + n); R.peca_rosto = [p for p in pe if p['g'] == 'rosto']; return R, cam, pe
def cowboy(R, pe):
    az = (.055, .13, .24); ca = camisa(R, None, az, t=.035); cl = calca(R, (.42, .33, .20)); tr = ca[0]; S = bvh([tr, cl] + R.peca_rosto[1:]); ci = cinto(S, 1.045, (.15, .06, .025)); co = colete_aberto(R, bvh([tr, cl, ca[1]] + R.peca_rosto[1:] + (ci if isinstance(ci, list) else [ci])), (.19, .075, .03)); sob(R, ca, co); cb, cbi = cinturao(bvh([cl, tr] + co), COURO); cd = coldre(bvh([cl]), cbi, (.20, .082, .034)); S3 = bvh(co + ca)
    return [ca, cl, co, cb, ci, cd, geo2(mochila(S3), t='casaco'), geo2(alcas(S3, (.13, .05, .022)), t='casaco'), geo2(bandoleira(S3, COURO, balas=False, larg=.034), t='casaco'), botina(R, (.16, .07, .032)), barras(bvh([cl]), R, (.36, .28, .17)), cabelo(R, 'short02', (.075, .036, .018)), sobrancelha(R, 'eyebrows/eyebrow001', (.05, .025, .014), 1.8), cilios(R, (.03, .02, .015))]
def geo2(L, **k): [p.update(k) for p in L]; return L
def xerife(R, pe):
    cs = (.24, .125, .055); ca = camisa(R, None, (.55, .47, .34)); tr = ca[0]; cl = calca(R, (.095, .050, .030)); S = bvh([tr, cl, ca[1]] + R.peca_rosto[1:]); S0 = bvh([tr, cl] + R.peca_rosto[1:]); cb, cbi = cinturao(bvh([cl, tr]), COURO, balas=0); ci = cinto(S0, 1.05, (.15, .06, .025)); cz = casaco(R, bvh([tr, cl, ca[1]] + R.peca_rosto[1:] + cb + [ci] if isinstance(ci, dict) else [tr, cl, ca[1]] + R.peca_rosto[1:] + cb + ci), cs, .56, liso=True); some_debaixo(cl, [cz[1]], .020, .15); # a coxa não fura o sobretudo na corrida
    [some_debaixo(recolhe(q, bvh(so_fora(cz[:1]))), cz[:1], .028, .07) for q in ca[:2]]; cd = coldre(bvh(so_fora(cz)), cbi, (.20, .082, .034)); Sz = bvh(so_fora(cz[:1]))
    return [tr, cl, cz, punhos(R, bvh([ca[1].get('cheia', ca[1])]), (.55, .47, .34)), cb, ci, cd, lenco(bvh([tr] + R.peca_rosto[1:] + so_fora(cz[:1])), (.15, .060, .032), y0=1.565, off=.010), estrela_peito(Sz), botina(R, (.19, .080, .036)), barras(bvh([cl]), R, (.085, .043, .025)), cabelo(R, 'short02', (.035, .019, .012)), bigode(R, (.040, .022, .014)), sobrancelha(R, 'eyebrows/eyebrow001', (.03, .016, .010), 2.), cilios(R, (.02, .014, .01))]
def foradalei(R, pe):
    pr = (.022, .021, .023); vm = (.33, .018, .014); ca = camisa(R, None, pr, t=.02); tr = ca[0]; cl = afina(R, calca(R, (.055, .050, .046), .40), .36, .74); S = bvh([tr, cl] + R.peca_rosto[1:]); co = colete_fino(R, S, (.040, .030, .030)); sob(R, ca, co); S1 = bvh([cl, tr] + co); fx = faixa(S1, vm); cb, cbi = cinturao(bvh([cl]), COURO, y=.955); cd = coldre(bvh([cl]), cbi, (.20, .075, .032)); bs = bvh(co + [tr, cl]); cn = [cano_bota(R, bvh([cl]), s, (.17, .070, .034), .36) for s in 'RL']; Sb = bvh([p for c in cn for p in c] + [cl]); bd = bandoleira(bs, (.19, .072, .030), ombro=-1)
    return [ca, cl, co, frisos(bvh(co), vm), fx, cb, cd, bd, mascara(bvh([tr] + co + bd + R.peca_rosto), vm), botina(R, (.11, .052, .028)), cn, faixas_bota(Sb, R, [(.15, .070, .036), (.13, .095, .062)], [.115, .138, .160, .255, .300, .322]), luvas(R, (.022, .019, .018)), cabelo(R, 'short04', (.020, .014, .012)), sobrancelha(R, 'eyebrows/eyebrow001', (.02, .013, .010), 2.), cilios(R, (.02, .014, .01))]
def frisos(S, cor): # risquinhos vermelhos na frente do colete
    L = []
    for x in (-.115, -.085, -.055, .055, .085, .115):
        C = [];
        for y in np.linspace(1.40, 1.08, 14): h = raio(S, A3(x, y, 0), FR); C.append(A3(x, y, -(h or .1) - .0006)) if h else None
        if len(C) > 3: L.append(tira(np.array(C), np.repeat(FR[None], len(C), 0), .0035, .0012)[:2])
    return geo('frisos', junta_geo(L), S, cor, 5, None, 'casaco')
def cowgirl(R, pe):
    bl = (.62, .56, .46); ca = camisa(R, None, bl, t=.01); tr = ca[0]; cl = afina(R, calca(R, (.050, .10, .19), .30), .43, .72); S = bvh([tr, cl] + R.peca_rosto[1:]); co = colete_fino(R, S, (.15, .060, .026), sup=4, yb=.965); sob(R, ca, co); tr.update(corta(tr, .90 - tr['P'][:, 1])); recolhe(tr, bvh([cl]), .004, .05, 3); cb, cbi = cinturao(bvh([cl] + co), COURO, y=.965); cd = coldre(bvh([cl]), cbi, (.20, .082, .034)); cn = [cano_bota(R, bvh([cl]), s, (.20, .065, .028), .43) for s in 'RL']
    return [ca, cl, co, cb, cd, presilha_coxa(bvh([cl]), R, COURO, .70), botina(R, (.20, .065, .028)), cn, afasta(cabelo(R, 'long01', (.26, .050, .016)), bvh(so_fora(co) + [tr]), .008), sobrancelha(R, 'eyebrows/eyebrow010', (.13, .035, .016)), cilios(R, (.02, .012, .01), .9)]
def jaqueta(R, pe):
    cs = (.040, .030, .026); ca = camisa(R, None, (.60, .58, .53)); tr = ca[0]; cl = calca(R, (.036, .030, .028)); S0 = bvh([tr, cl] + R.peca_rosto[1:]); co = geo2(colete_fino(R, S0, (.055, .044, .038)), t=''); sob(R, ca, co); S = bvh([tr, cl, ca[1]] + co + R.peca_rosto[1:]); cb, cbi = cinturao(bvh([cl]), COURO, balas=0); cz = casaco(R, bvh([tr, cl, ca[1]] + co + R.peca_rosto[1:] + cb), cs, .34, liso=True); [some_debaixo(recolhe(q, bvh(so_fora(cz[:1]))), cz[:1], .028, .07) for q in co + ca[:1]]; [q.update(corta(q, np.minimum(np.maximum(abs(q['P'][:, 0]) - w, q['P'][:, 2] + .02), 1.43 - q['P'][:, 1]))) for q, w in [(c_, .104) for c_ in co] + [(tr, .088)]]; cd = coldre(bvh(so_fora(cz[:2])), cbi, (.20, .082, .034))
    return [tr, cl, co, cz, punhos(R, bvh([ca[1].get('cheia', ca[1])]), (.60, .58, .53)), cb, cd, botina(R, (.085, .042, .025)), cabelo(R, 'short02', (.22, .205, .19)), barba(R, (.25, .215, .18), 1500, .021), bigode(R, (.27, .25, .23), 80, .030), sobrancelha(R, 'eyebrows/eyebrow001', (.14, .12, .10), 2.), cilios(R, (.03, .025, .02))]
# ---------------------------------------------------------------- saída: redução, sombra de contato, poeira, arquivo
ALVO = dict(rosto=2600, pescoco=260, mao=1000, braco=170, camisa=1500, manga=1000, dobra=420, calca=2300, colete=1500, casaco=3800, golacasaco=520, aba=900, capa=700, botas=1000, canobota=230, barra=260, cabelo=2600, chapeu=1700, fita=200, cinturao=420, balas=1000, presilhas=420, fivela=150, cinto=360, fivela2=90, coldre=330, coldreborda=320, cabo=700, mochila=520, rolo=300, alcas=420, bandol=520, bandolb=900, bandolp=420, lenco=1500, mascara=1900, faixa=900, faixaponta=420, luvas=900, punho=240, sobrancelha=368, bigode=10 ** 6, barba=10 ** 6, estrela=400, frisos=200)
LEVE = dict(rosto=620, pescoco=70, mao=130, braco=40, camisa=330, manga=240, dobra=90, calca=520, colete=300, casaco=800, golacasaco=110, aba=200, capa=150, botas=230, canobota=44, barra=50, cabelo=620, chapeu=380, fita=50, cinturao=80, balas=0, presilhas=0, fivela=24, cinto=60, fivela2=0, coldre=80, coldreborda=0, cabo=110, mochila=130, mochilat=40, mochilaf=0, rolo=90, alcas=90, bandol=110, bandolb=120, bandolp=0, lenco=300, mascara=380, faixa=170, faixaponta=80, luvas=170, punho=50, sobrancelha=0, bigode=420, barba=1700, estrela=60, frisos=0, olhos=60, estr=40, fiv=0, gravata=40, coldrealca=24)
_rum = np.random.default_rng(21); _rd = _rum.normal(0, 1, (24, 3)); _rf = _rum.uniform(0, 6.28, 24)
def ruido(P, e): return np.sin(P @ _rd.T * e + _rf).sum(1) / math.sqrt(12)
def nome_alvo(p): return p['n'].rstrip('RL') if p.get('n') else 'canobota' if p['g'] == 'botas' and p['U'] is None else p['g']
def perto(S, Q, N0): # pesos e normais do ponto mais perto na malha cheia
    W, N = np.zeros((len(Q), NO)), np.zeros((len(Q), 3))
    for i, q in enumerate(Q): a, n, t, d = S['b'].find_nearest(Vector(q)); f = S['F'][t]; A, B, C = S['P'][f]; v0, v1, v2 = B - A, C - A, np.array(a) - A; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = d00 * d11 - d01 * d01 + 1e-15; v = (d11 * d20 - d01 * d21) / k; w = (d00 * d21 - d01 * d20) / k; b = np.clip(A3(1 - v - w, v, w), 0, 1); b /= b.sum(); W[i] = b @ S['W'][f]; N[i] = b @ N0[f]
    return W, N
DURO = {'caixa', 'estrela', 'estr', 'fiv', 'mochila', 'mochilaf', 'balas', 'bandolb', 'presilhas', 'bandolp', 'fivela', 'fivela2', 'cabo', 'mochilat'}
def para_fora(p): # peça fechada com as faces viradas para dentro: vira (um pedaço solto de cada vez)
    P, F = p['P'], p['F']; r = np.arange(len(P)); _, q = np.unique(np.round(P, 5), axis=0, return_inverse=True); q = q.reshape(-1); G_ = q[F]; r = np.arange(q.max() + 1)
    while True:
        m = r[G_].min(1); a = r.copy(); [np.minimum.at(r, G_[:, k], m) for k in range(3)]; r = r[r]
        if (a == r).all(): break
    c = r[G_[:, 0]]; E = np.sort(np.concatenate([G_[:, [0, 1]], G_[:, [1, 2]], G_[:, [2, 0]]]), 1); ce = np.concatenate([c, c, c]); _, ix, n = np.unique(E, axis=0, return_index=True, return_counts=True); aberto = set(ce[ix[n == 1]].tolist()); F = F.copy(); U = None if p['U'] is None else p['U'].copy(); v = 0
    for k in np.unique(c):
        if k in aberto: continue
        m = c == k; T_ = P[F[m]]; T_ = T_ - T_.reshape(-1, 3).mean(0); vol = np.einsum('ij,ij->i', T_[:, 0], np.cross(T_[:, 1], T_[:, 2])).sum()
        if vol < 0: F[m] = F[m][:, ::-1]; v += 1; U.__setitem__(m, U[m][:, ::-1]) if U is not None else None
    if v: print('   virou', p['g'], v); p['F'], p['U'] = F, U
    return p
def leve(p, alvo): # peça reduzida, com normais e pesos da cheia
    N0 = normais(p['P'], p['F'])
    if alvo is None or len(p['F']) <= alvo * 1.03: q = dict(p); q['N'] = N0; return q
    if p['g'] in ('bigode', 'barba'): k = max(1, round(len(p['F']) / alvo)); t = 6; i = np.arange(len(p['F'])) // t; q = filtra(p, i % k == 0); c = q['P'][q['F']].mean(1); q['N'] = normais(q['P'], q['F']); return q
    if p.get('duplo'): # lado de fora e avesso reduzidos juntos, cada um na sua malha
        m = len(p['F']) // 2; L = []
        for a, b in ((0, m), (m, 2 * m)): h = dict(p); h.pop('duplo'); h['F'] = p['F'][a:b]; h['U'] = None if p['U'] is None else p['U'][a:b]; h = compacta({k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in h.items()}); L.append(leve(h, int(alvo * (.64 if a == 0 else .36))))
        q = dict(L[0]); n = len(L[0]['P']); q['P'] = np.vstack([x['P'] for x in L]); q['W'] = np.vstack([x['W'] for x in L]); q['N'] = np.vstack([x['N'] for x in L]); q['F'] = np.vstack([L[0]['F'], L[1]['F'] + n]); q['U'] = None if p['U'] is None else np.concatenate([x['U'] for x in L]); return q
    S = bvh([p]); o = para_blender(p); modo(o, 'DECIMATE', ratio=alvo / len(p['F']), use_symmetry=False); q = compacta(de_blender(o, p)); q.pop('vcor', None) if p.get('vcor') is None else None; W, N = perto(S, q['P'], N0); q['W'] = W; q['N'] = normais(q['P'], q['F']) if p['g'] in DURO else N
    if p.get('vcor') is not None: T_ = kdtree.KDTree(len(p['P'])); [T_.insert(v, i) for i, v in enumerate(p['P'])]; T_.balance(); q['vcor'] = p['vcor'][[T_.find(v)[1] for v in q['P']]]
    return q
_g = (np.arange(26) + .5) / 26; _az = np.arange(26) * 2.39996; RAIOS = np.stack([np.sqrt(_g) * np.cos(_az), np.sqrt(_g) * np.sin(_az), np.sqrt(1 - _g)], 1)
def sombra(L, alcance=.28, so=None): # luz do céu que chega a cada vértice: escurece dobras, debaixo do chapéu, por dentro do casaco
    S = bvh([p for p in L if p['g'] not in ('sobrancelha', 'barba', 'bigode')])['b']
    for p in (so or L):
        N = un(p['N']); A = np.ones(len(N)); u = un(np.cross(N, np.where(abs(N[:, [1]]) > .9, [[1., 0, 0]], [[0, 1., 0]]))); v = np.cross(N, u)
        for i in range(len(N)):
            o = Vector(p['P'][i] + N[i] * .0035); D_ = RAIOS[:, [0]] * u[i] + RAIOS[:, [1]] * v[i] + RAIOS[:, [2]] * N[i]; s = 0.
            for d in D_: h = S.ray_cast(o, Vector(d), alcance); s += 1 if h[0] is None else min(1, (h[3] / alcance)) ** .7
            A[i] = s / len(D_)
        p['ao'] = A
def cor_final(p): # tinta x sombra de contato x poeira da barra e da bota
    n = len(p['P']); c = np.broadcast_to(np.array(p['cor'], float), (n, 3)).copy(); al = np.full(n, 255 - 20 * p['sup'] if p['sup'] else 255.)
    if p.get('vcor') is not None: c = p['vcor'][:, :3].copy(); al = p['vcor'][:, 3]
    a = .26 + .74 * p['ao'] ** 1.15
    if p['g'] not in ('rosto', 'bracos', 'olhos', 'cabelo', 'sobrancelha', 'barba', 'bigode', 'balas', 'chapeu', 'fita'): k = (np.clip(ss(.50, .0, p['P'][:, 1]) * (.42 + .22 * ruido(p['P'], 14.)), 0, .62) * (.5 if p['g'] == 'botas' else 1))[:, None]; c = c * (1 - k) + np.array([.30, .205, .125]) * k; c *= (1 + .07 * ruido(p['P'], 9.))[:, None]
    elif p['g'] in ('chapeu',): c *= ((1 + .09 * ruido(p['P'], 16.)) * (1 - .38 * ss(.1, -.7, p['N'][:, 1])))[:, None]
    return np.column_stack([np.clip(c * a[:, None], 0, 1), al])
def firma(p): # nenhuma normal zerada: quem sobrou chato usa a da própria face
    N = p['N']; z = np.linalg.norm(N, axis=1) < .5
    if z.any():
        P, F = p['P'], p['F']; n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); c = P[F].mean(1); g = P.mean(0)
        for i in np.nonzero(z)[0]: f = np.nonzero((F == i).any(1))[0]; f = f[np.argsort(-np.linalg.norm(n[f], axis=1))[:1]]; q = un(n[f].sum(0)) if len(f) else A3(0, 0, -1); N[i] = q if np.linalg.norm(q) > .5 else un(P[i] - g + A3(0, 1e-3, 0))
    return p
def pacote(R, L, desloca=None): # peças -> grupos prontos para o arquivo
    o = []
    for p in L:
        if not len(p['F']): continue
        firma(p); W = p['W']; P = p['P'] if desloca is not None else encaixa(R, p['P'], W); P = P if desloca is None else P
        if desloca is None: e = 1e-4; P2 = encaixa(R, p['P'] + p['N'] * .002, W); N = un(P2 - P); z = np.linalg.norm(P2 - P, axis=1) < 1e-4; N[z] = p['N'][z]
        else: N = p['N']
        i = np.argsort(-W, 1)[:, :4]; v = np.take_along_axis(W, i, 1); v = np.round(v / v.sum(1)[:, None] * 255).astype(int); v[:, 0] += 255 - v.sum(1); C = cor_final(p); F = p['F'].reshape(-1)
        if p['U'] is None: u = None; V = np.arange(len(P)); ix = F
        else: U = np.round(np.clip(p['U'].reshape(-1, 2), 0, 1) * 65535).astype(int); k = np.column_stack([F, U]); _, pr, ix = np.unique(k, axis=0, return_index=True, return_inverse=True); ix = ix.reshape(-1); V = F[pr]; u = U[pr]
        o.append(dict(g=p['g'], t=p['t'], p=P[V], n=N[V], c=C[V], u=u, ix=ix, si=i[V], sw=v[V], f=None if p.get('fl') is None else ss(*p['fl'], p['P'][V][:, 1]), l=0 if p['U'] is None else p['cam'] if isinstance(p['cam'], int) else CAMADAS[p['cam']] if p['cam'] != 'mechas' else 10))
    return o
def exporta(n): # uma pessoa: leve, mais leve e camada da pele
    import pickle; R, cam, pe = prepara(n); P = vivas(pe, globals()[n](R, pe)); saida = {}
    P = [para_fora(p) if p['U'] is None and not p.get('duplo') else p for p in P]; cheia = [leve(p, ALVO.get(nome_alvo(p))) for p in P]; ch = [leve(q, 1500) for q in no_lugar(chapeu(**CH['cowboy']), A3(0, chapeu_y(R), -.062))[:1]]; sombra(cheia + ch, so=cheia); saida[n] = pacote(R, cheia); fraca = []
    for p in P:
        a = LEVE.get(nome_alvo(p), ALVO.get(nome_alvo(p), 200) // 4)
        if a: q = leve(p, a); fraca.append(q)
    sombra(fraca + ch, so=fraca); saida[n + '_1'] = pacote(R, fraca); o = encaixa(R, np.array([A3(0, chapeu_y(R), -.062), R.marco['olho'] * A3(0, 1, 1)]), np.broadcast_to(um(o3=1), (2, NO))); pickle.dump(dict(m=saida, cam=cam, chapeu=o[0].round(4).tolist(), olho=o[1].round(4).tolist(), inv=inversos(R), ossos=[[a, *b.round(4).tolist()] for a, b in zip([h[0] for h in HB], [A3(*h[1:]) for h in HB])]), open('/tmp/w/c/gente_%s.pkl' % n, 'wb')); print(n, {k: sum(len(g['ix']) // 3 for g in v) for k, v in saida.items()}, 'chapéu', o[0].round(3), 'olho', o[1].round(3)); return saida
JAQ = {'couro': dict(cor=(.20, .080, .032), y=None, sup=4), 'guarda_po': dict(cor=(.50, .37, .22), y=.40, sup=5), 'la': dict(cor=(.115, .070, .045), y=.66, sup=5)}
def jaquetas(fem): # as três jaquetas da loja, no corpo de homem ou de mulher
    import pickle; R = base(G.FEM if fem else G.MASC, ROUPAS); ca = camisa(R, None, (.5, .5, .5)); cl = calca(R, (.4, .3, .2)); S = bvh(ca + [cl]); S0 = bvh([ca[0], cl]); saida = {}
    for n, j in JAQ.items():
        L = casaco(R, S, j['cor'], j['y'], j['sup']); nm = 'jq_' + n + ('_f' if fem else '')
        if n == 'la': L.append(gola_pelo(bvh(so_fora(L[:1] + L[2:3])), L[2]))
        if n == 'couro': L += cinto_jaqueta(bvh(so_fora(L[:1])), j['cor'])
        for sf, T_ in (('', ALVO), ('_1', LEVE)): q = [leve(p, T_.get(p['g'], 200)) for p in L if T_.get(p['g'], 200)]; sombra(q + [leve(ca[0], 600)] if 0 else q, so=q); saida[nm + sf] = pacote(R, q)
    pickle.dump(saida, open('/tmp/w/c/gente_jaq%d.pkl' % fem, 'wb')); print({k: sum(len(g['ix']) // 3 for g in v) for k, v in saida.items()})
def gola_pelo(S, lp): # gola e frente de pele de carneiro: a gola engrossada, felpuda
    q = {k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in lp.items()}; m = len(q['F']) // 2; q.pop('duplo', None); q['F'] = q['F'][:m]; q['U'] = None; q = compacta(q); N = normais(q['P'], q['F']); q['P'] = q['P'] + N * (.0085 + .0035 * np.clip(ruido(q['P'], 45.), -1, 1))[:, None]; q.update(cor=(.52, .43, .30), sup=10, g='golacasaco', cam=None); return q
def cinto_jaqueta(S, cor): # barra da jaqueta de couro: cós com fivelas dos lados
    y = S['P'][:, 1].min() + .022; C, Dd, _ = volta(S, A3(0, y, .01), A3(1, 0, 0), FR, 64, .003); k = [i for i in range(64) if not (Dd[i] @ FR > .93)]; i0 = [i for i in range(64) if Dd[i] @ FR > .93]; a = i0[-1] + 1; o = [(a + i) % 64 for i in range(64 - len(i0))]; return [geo('aba', tira(C[o], Dd[o], .046, .004)[:2], S, tuple(v * .8 for v in cor), 4, None, 'casaco')]
def chapeus():
    import pickle; saida = {}
    for n, c in CH.items():
        L = [para_fora(p) for p in chapeu(**c)]; cab = [peca('molde', *caixa(A3(0, -.02, 0), np.eye(3), (.082, .07, .10), .9, 3), np.zeros((1, NO)), (0, 0, 0), 0)]; cab[0]['W'] = np.broadcast_to(um(o3=1), (len(cab[0]['P']), NO)).copy()
        for sf, T_ in (('', ALVO), ('_1', LEVE)): q = [leve(p, T_.get(p['g'], 150)) for p in L if T_.get(p['g'], 150)]; sombra(q + [leve(x, 400) for x in cab], so=q); saida['hat_' + n + sf] = pacote(None, q, 0)
    pickle.dump(saida, open('/tmp/w/c/gente_ch.pkl', 'wb')); print({k: sum(len(g['ix']) // 3 for g in v) for k, v in saida.items()})
def grava(saida, f, extra=None): # .bin com índice: cada vértice entra uma vez só
    h, b, ja = [], bytearray(), {}; E = 30000
    def bota(a):
        d = a.tobytes(); k = hash(d)
        if k not in ja: b.extend(b'\0' * (-len(b) % 4)); ja[k] = len(b); b.extend(d)
        return ja[k]
    for m, L in saida.items():
        for g in L:
            n = len(g['p']); c = np.clip(np.column_stack([X.L8(g['c'][:, :3]) * 255, g['c'][:, 3]]) + .5, 0, 255).astype(np.uint8); q = np.zeros((n, 4), np.int8); q[:, :3] = np.round(un(g['n']) * 127); nt = len(g['ix']) // 3; ix = g['ix'].astype(np.uint16); assert n < 65536
            d = dict(m=m, g=g['g'], t=g['t'], n=n, e=E, p=bota(np.round(g['p'] * (E // 2 if 0 else E)).astype(np.int32).clip(-65535, 65535).astype(np.int16) if abs(g['p']).max() * E < 32760 else np.round(g['p'] * 15000).astype(np.int16)), nr=bota(q), c=bota(c), ix=bota(ix), ni=len(ix), si=bota(g['si'].astype(np.uint8)), sw=bota(g['sw'].astype(np.uint8)))
            if abs(g['p']).max() * E >= 32760: d['e'] = 15000
            if g['u'] is not None: d['u'] = bota(g['u'].astype(np.uint16)); d['l'] = g['l']
            if g['f'] is not None: d['f'] = bota((np.clip(g['f'], 0, 1) * 255).astype(np.uint8))
            h.append(d)
    j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); d = len(j).to_bytes(4, 'little') + j + bytes(b); open(f, 'wb').write(d); print(f, len(d) // 1024, 'KB')
def empacota_tudo(): # .bin das pessoas e js/esqueleto.js
    import pickle; cams = {}; J = {}
    for n in GENTE: d = pickle.load(open('/tmp/w/c/gente_%s.pkl' % n, 'rb')); grava(d['m'], RAIZ + '/assets/p_%s.bin' % n); cams['pele_' + n] = d['cam']; J[n] = dict(chapeu=d['chapeu'], olho=d['olho'], inv='f' if n == 'cowgirl' else 'm'); inv = J.setdefault('_inv', {}); inv['f' if n == 'cowgirl' else 'm'] = d['inv']; oss = d['ossos']
    s = {}; [s.update(pickle.load(open('/tmp/w/c/gente_%s.pkl' % k, 'rb'))) for k in ('jaq0', 'jaq1', 'ch')]; grava(s, RAIZ + '/assets/p_roupas.bin'); inv = J.pop('_inv')
    z = np.load(T + 'gente_roupas.npz'); cab = np.load(T + 'gente_cabelo.npz'); o = {}
    for k, i in CAMADAS.items():
        for a in 'anr': o['%d%s' % (i, a)] = cams[k][a] if k in cams else cab[a] if k == 'cabelo' else z[k + '_' + a]
    np.savez_compressed(T + 'camadas_gente.npz', **o); open(RAIZ + '/js/esqueleto.js', 'w').write('// Feito por tools/blender/gente_monta.py: ossos do personagem, o inverso de cada um na pose de montagem (homem e mulher) e onde o chapéu e os olhos ficam.\nexport const HB = ' + json.dumps(oss, separators=(',', ':')) + ';\nexport const INV = ' + json.dumps(inv, separators=(',', ':')) + ';\nexport const ROSTO = ' + json.dumps(J, separators=(',', ':')) + ';\n')
# ---- linha de comando, nesta ordem (os passos do meio podem rodar juntos):
#   cabelo | tecidos | pessoa <nome> (uma vez por personagem) | jaquetas 0 | jaquetas 1 | chapeus | pacote | e por fim "monta.py junta"
def faz_cabelo():
    import pickle; r = G.MASC + [('chin/chin-prominent-incr', .35), ('chin/chin-width-incr', .35), ('head/head-square', .35), ('eyebrows/eyebrows-trans-down', .5), ('cheek/l-cheek-bones-incr', .5), ('cheek/r-cheek-bones-incr', .5)]
    R = base(G.MASC, ROUPAS, rosto=r); c = faz_camada(R, 'cabelo', [('short02', None, 1.), ('short04', None, .5), ('long01', None, .8), ('shoes01', None, 1.1), ('eyebrows/eyebrow001', None, .55), ('eyebrows/eyebrow010', None, .55), ('eyelashes/eyelashes01', None, .5)])
    np.savez_compressed(T + 'gente_cabelo.npz', **c); pickle.dump(ATL, open(T + 'gente_atl_cabelo.pkl', 'wb'))
def faz_tecidos():
    import pickle; R = base(G.MASC, ROUPAS[:8]); o = {}
    o['camisa'] = faz_camada(R, 'camisa', [('male_casualsuit01', (0, 1, 4, 5), 1)], rug=.86, cinza=.85); o['calca'] = faz_camada(R, 'calca', [('male_casualsuit01', (2, 3), 1)], rug=.84, cinza=.8, gama=.62)
    o['casaco'] = faz_camada(R, 'casaco', [('male_casualsuit05', tuple(range(15)), 1)], rug=.8, cinza=.9, mn=.5); o['terno'] = faz_camada(R, 'terno', [('male_elegantsuit01', (2, 4, 5), 1), ('male_elegantsuit01', (7, 8, 9, 10), .75)], rug=.8, cinza=.9, mn=.5)
    np.savez_compressed(T + 'gente_roupas.npz', **{k + '_' + a: v[a] for k, v in o.items() for a in 'anr'}); ATL.update(pickle.load(open(T + 'gente_atl_cabelo.pkl', 'rb'))); pickle.dump(ATL, open(T + 'gente_atl.pkl', 'wb'))
if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] != 'nada':
    m, *r = sys.argv[1:]; bpy.ops.wm.read_factory_settings(use_empty=True)
    if m in ('pessoa', 'jaquetas', 'chapeus'):
        import pickle; ATL.update(pickle.load(open(T + 'gente_atl.pkl', 'rb'))); z = np.load(T + 'gente_roupas.npz'); cams = {k: {a: z[k + '_' + a] for a in 'anr'} for k in ('camisa', 'calca', 'casaco', 'terno')}; z = np.load(T + 'gente_cabelo.npz'); cams['cabelo'] = {a: z[a] for a in 'anr'}; cams['mechas'] = fundo_mechas()
    dict(cabelo=faz_cabelo, tecidos=faz_tecidos, pessoa=exporta, jaquetas=lambda f: jaquetas(int(f)), chapeus=chapeus, pacote=empacota_tudo)[m](*r)
