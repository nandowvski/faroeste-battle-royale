# Gente do jogo, parte 3: peças de faroeste modeladas sobre o corpo vestido (cinto, coldre, lenço, colete, casaco, botas, barba...).
# Tudo no espaço do corpo antes do encaixe. Cada peça: dict(g nome, t tipo, P vértices, F triângulos, U mapa por canto ou None, W pesos por vértice, cam camada, cor tinta linear, sup código da superfície, flex vento)
import numpy as np, math
from mathutils import Vector; from mathutils.bvhtree import BVHTree; from mathutils import kdtree
from gente import A3, ss, un, gira, NO
def peca(g, P, F, W, cor, sup, U=None, cam=None, t='', **k): return dict(g=g, t=t, P=np.asarray(P, float), F=np.asarray(F, int), W=np.asarray(W, float), cor=cor, sup=sup, U=U, cam=cam, **k)
def compacta(p): # joga fora vértices sem uso
    u, i = np.unique(p['F'], return_inverse=True); p['P'], p['W'], p['F'] = p['P'][u], p['W'][u], i.reshape(-1, 3)
    for k in ('ao', 'vcor'):
        if p.get(k) is not None: p[k] = p[k][u]
    return p
def bvh(pecas): # superfície de fora de várias peças, com os pesos
    P, F, W, n = [], [], [], 0
    for p in pecas: P.append(p['P']); F.append(p['F'] + n); W.append(p['W']); n += len(p['P'])
    P, F, W = np.concatenate(P), np.concatenate(F), np.concatenate(W); return dict(b=BVHTree.FromPolygons(P.tolist(), F.tolist()), P=P, F=F, W=W)
def sem_bracos(p, lim=.35): w = p['W'][:, [4, 5, 6, 7, 8, 9, 16, 17]].sum(1); k = (w[p['F']] < lim).all(1); q = dict(p); q['F'] = p['F'][k]; return q
def normais(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, k], n) for k in range(3)]; return un(N)
def pesos_perto(S, Q, suave=.03): # pesos do ponto mais perto da superfície
    O = np.zeros((len(Q), NO))
    for i, q in enumerate(Q):
        a, n, t, d = S['b'].find_nearest(Vector(q)); f = S['F'][t]; A, B, C = S['P'][f]; v0, v1, v2 = B - A, C - A, np.array(a) - A; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = d00 * d11 - d01 * d01 + 1e-15; v = (d11 * d20 - d01 * d21) / k; w = (d00 * d21 - d01 * d20) / k; b = np.clip(A3(1 - v - w, v, w), 0, 1); b /= b.sum(); O[i] = b @ S['W'][f]
    return O
def raio(S, o, d, longe=.9): # de fora para dentro: a primeira batida é a superfície de fora
    d = un(A3(*d)); h = S['b'].ray_cast(Vector(A3(*o) + d * longe), Vector(-d), longe); return longe - h[3] if h[0] is not None else None
def volta(S, c, u, v, n=64, off=.006, min_=.03, conv=True, longe=.9): # anel em volta de um eixo, no plano (u, v)
    a = np.arange(n) / n * 2 * np.pi; D = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v; r = np.array([raio(S, c, d, longe) or np.nan for d in D]); k = np.isnan(r); r[k] = np.interp(np.nonzero(k)[0], np.nonzero(~k)[0], r[~k]) if k.any() and (~k).any() else r[k]
    if conv: # pano e couro não entram nos vincos: casca convexa
        Q = np.stack([np.cos(a) * r, np.sin(a) * r], 1); H = casca(Q); R2 = []
        for x in a: R2.append(corta_casca(H, x))
        r = np.maximum(r, np.array(R2) * .999)
    return c + D * (r + off)[:, None], D, r + off
def casca(Q):
    Q = Q[np.lexsort((Q[:, 1], Q[:, 0]))]; X = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); L, U = [], []
    for p in Q:
        while len(L) > 1 and X(L[-2], L[-1], p) <= 0: L.pop()
        L.append(p)
    for p in Q[::-1]:
        while len(U) > 1 and X(U[-2], U[-1], p) <= 0: U.pop()
        U.append(p)
    return np.array(L[:-1] + U[:-1])
def corta_casca(H, a):
    d = A3(math.cos(a), math.sin(a)); m = 0
    for p, q in zip(H, np.roll(H, -1, 0)):
        e = q - p; k = d[0] * e[1] - d[1] * e[0]
        if abs(k) < 1e-12: continue
        t = (p[0] * e[1] - p[1] * e[0]) / k; s = (p[0] * d[1] - p[1] * d[0]) / k
        if t > 0 and -1e-6 <= s <= 1 + 1e-6: m = max(m, t)
    return m
def malha_grade(P, roda_u=False, roda_v=False): # m x n pontos -> triângulos
    m, n = P.shape[:2]; I = np.arange(m * n).reshape(m, n); F = []
    for i in range(m if roda_u else m - 1):
        for j in range(n if roda_v else n - 1): a, b, c, d = I[i, j], I[i, (j + 1) % n], I[(i + 1) % m, (j + 1) % n], I[(i + 1) % m, j]; F += [(a, b, c), (a, c, d)]
    return P.reshape(-1, 3), np.array(F)
def orienta(P, F, fora): # triângulos virados para fora (fora: função do centro -> direção)
    c = P[F].mean(1); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); s = (n * fora(c)).sum(1); return F[:, ::-1] if (s * np.linalg.norm(n, axis=1)).sum() < 0 else F
def tira(C, Nf, larg, esp, fecha=False, lado=None): # correia: linha de centro C, normais para fora Nf; seção com beirada redonda
    C, Nf = np.asarray(C, float), un(np.asarray(Nf, float)); tg = un(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if fecha else un(np.gradient(C, axis=0)); la = un(np.cross(tg, Nf)) if lado is None else un(lado - tg * (lado * tg).sum(1)[:, None]); Nf = un(np.cross(la, tg)) * np.sign((np.cross(la, tg) * Nf).sum(1))[:, None]; w = np.broadcast_to(larg, len(C))[:, None] / 2; e = esp
    pr = [(-1, .0, 0), (-1, -.0, .55), (-1, .25, 1), (0, 0, 1.06), (1, -.25, 1), (1, 0, .55), (1, 0, 0)]; P = np.stack([C + la * (w * a + b * e) + Nf * (h * e) for a, b, h in pr], 1); V, F = malha_grade(P, roda_u=fecha); return V, orienta(V, F, lambda c: np.repeat(Nf, len(pr), 0)[F[:, 0]] + 1e-3), P
def tubo(C, r, n=8, fecha=False, tampa=True, up=A3(0, 1, 0)):
    C = np.asarray(C, float); tg = un(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if fecha else un(np.gradient(C, axis=0)); r = np.broadcast_to(r, len(C)).astype(float); u = up if abs(tg[0] @ up) < .9 else A3(1, 0, 0); U = []
    for t in tg: u = un(u - t * (u @ t)); U.append(u)
    U = np.array(U); B = np.cross(tg, U); a = np.arange(n) / n * 2 * np.pi; P = C[:, None] + (U[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]) * r[:, None, None]; V, F = malha_grade(P, roda_u=fecha, roda_v=True); F = F[:, ::-1]
    if tampa and not fecha: k = len(V); V = np.vstack([V, C[0], C[-1]]); m = len(C); F = np.vstack([F, [(k, (j + 1) % n, j) for j in range(n)], [(k + 1, (m - 1) * n + j, (m - 1) * n + (j + 1) % n) for j in range(n)]])
    c0 = V[F].mean(1); nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); d = c0 - C[np.argmin(np.linalg.norm(c0[:, None] - C[None], axis=2), 1)]; F = F if (nn * d).sum() > 0 else F[:, ::-1]; return V, F
def torno(perf, c, e, n=14): # perfil [(altura, raio)] em volta do eixo e
    e = un(A3(*e)); u = un(np.cross(e, A3(.3, 1, .2))); v = np.cross(e, u); a = np.arange(n) / n * 2 * np.pi; pf = np.array(perf, float); P = A3(*c) + e * pf[:, 0][:, None, None] + (u * np.cos(a)[:, None] + v * np.sin(a)[:, None])[None] * np.maximum(pf[:, 1], 1e-5)[:, None, None]; V, F = malha_grade(P, roda_v=True); nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); d = V[F].mean(1) - A3(*c); d -= e * (d @ e)[:, None] * .5; return V, (F if (nn * d).sum() > 0 else F[:, ::-1])
def caixa(c, R, h, arred=.25, nv=3): # caixa de cantos redondos: centro, base (colunas), meias medidas
    g = np.linspace(-1, 1, nv * 2 + 2); P, F = [], []
    for ax in range(3):
        for s in (1, -1):
            a, b = np.meshgrid(g, g, indexing='ij'); q = np.zeros(a.shape + (3,)); q[..., ax] = s; q[..., (ax + 1) % 3] = a; q[..., (ax + 2) % 3] = b; v, f = malha_grade(q); k = len(P) and sum(len(x) for x in P); P.append(v); F.append((f if s > 0 else f[:, ::-1]) + k)
    q = np.concatenate(P); h = A3(*h); r = arred * h.min(); i = np.clip(q * h, -(h - r), h - r); d = q * h - i; q = i + un(d) * r * (np.linalg.norm(d, axis=1)[:, None] > 1e-9); V, ix = np.unique(np.round(q, 6), axis=0, return_inverse=True); F = ix.reshape(-1)[np.concatenate(F)]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; return V @ np.asarray(R).T + A3(*c), F
def junta_geo(L):
    P, F, n = [], [], 0
    for v, f in L: P.append(v); F.append(np.asarray(f) + n); n += len(v)
    return np.concatenate(P), np.concatenate(F)
def pano_volta(S, c, ys, n, off, dobras, ang0=0., ang1=2 * math.pi, fecha=True, seguir=.85, mn=None): # pano em volta do corpo: uma linha por altura; dobras(a, k) em metros
    a = np.linspace(ang0, ang1, n, endpoint=not fecha); R = []; C = [c(y) if callable(c) else A3(c[0], y, c[2]) for y in ys]
    for y, o in zip(ys, C): _, _, r = volta(S, o, A3(1, 0, 0), A3(0, 0, -1), 72, 0, conv=True); R.append(np.interp(a % (2 * np.pi), np.arange(73) / 72 * 2 * np.pi, np.r_[r, r[0]]))
    R = np.array(R)
    if mn is not None: R = np.maximum(R, mn[:, None])
    for i in range(1, len(R)): R[i] = np.maximum(R[i], R[i - 1] * seguir) # o pano cai, não volta para dentro
    R = R + off + np.array([[dobras(x, i / (len(ys) - 1)) for x in a] for i in range(len(ys))]); P = np.array(C)[:, None] + np.stack([np.cos(a)[None] * R, np.zeros_like(R), -np.sin(a)[None] * R], 2); return P, a
