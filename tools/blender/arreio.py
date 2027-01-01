# Sela de faroeste completa: manta tecida, saias, assento, cabeça e pito, loros, estribos, barrigueira, peitoral, cabeçada, rédeas, laço e rolo de lona.
# Metade direita modelada sobre o corpo do cavalo, espelhada depois de assar. Uso: python arreio.py [previa] -> /tmp/w/c/arreio.npz e camadas_y.npz (camada 11)
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from PIL import Image, ImageFilter
from assa import limpa, malha, modo, ativa; import monta
RAIZ = os.path.abspath(os.path.dirname(__file__) + '/../..'); T = '/tmp/w/c/'; A3 = lambda *v: np.array(v, float); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); N = 1024; rn = np.random.default_rng(5)
def le(f, m, g, esc=8000):
    b = open(f, 'rb').read(); l = int.from_bytes(b[:4], 'little'); h = next(h for h in json.loads(b[4:4 + l]) if h['m'] == m and h['g'] == g); o = 4 + l; q = lambda k, t, c: np.frombuffer(b, t, h['n'] * c, o + h[k]).reshape(-1, c).copy(); return q('p', np.int16, 3) / h.get('e', esc), q('si', np.uint8, 4), q('sw', np.uint8, 4)
CP, CI, CW = le(RAIZ + '/assets/cavalos.bin', 'cav_baio', 'corpo'); RP, RI, RW = le(T + 'cavalos_0030.bin', 'cav_baio', 'redea')
def denso(i, w, n=24): d = np.zeros((len(i), n)); [np.add.at(d, (np.arange(len(i)), i[:, k]), w[:, k] / 255.) for k in range(4)]; return d / d.sum(1)[:, None]
CD, RD = denso(CI, CW), denso(RI, RW); BV = BVHTree.FromPolygons([tuple(map(float, p)) for p in CP], [(i, i + 1, i + 2) for i in range(0, len(CP), 3)])
# ---- corpo em coordenadas de pano: s = caminho do dorso para baixo, z = ao longo do cavalo
ZG, TG = np.arange(-.60, .62, .01), np.radians(np.arange(0, 181, 2)); YC = 1.2; RR = np.zeros((len(ZG), len(TG)))
for i, z in enumerate(ZG):
    for j, a in enumerate(TG): h = BV.ray_cast(Vector((0, YC, float(z))), Vector((math.sin(a), math.cos(a), 0))); RR[i, j] = h[3] if h[0] else .3
for _ in range(3): Q = np.pad(RR, 1, mode='edge'); Q[:, 0] = Q[:, 2]; RR = np.maximum(RR, .5 * RR + .125 * (Q[2:, 1:-1] + Q[:-2, 1:-1] + Q[1:-1, 2:] + Q[1:-1, :-2])) # pano passa por cima dos vincos
GP = np.stack([RR * np.sin(TG), YC + RR * np.cos(TG), np.broadcast_to(ZG[:, None], RR.shape)], 2); du = np.gradient(GP, axis=1); dv = np.gradient(GP, axis=0); GN = np.cross(dv, du); GN /= np.linalg.norm(GN, axis=2)[..., None]; GN *= np.sign((GN * (GP - A3(0, YC, 0) * 1.)).sum(2) - (GN[..., 2] * GP[..., 2]))[..., None]; GN[:, 0, 0] = 0; AR = np.concatenate([np.zeros((len(ZG), 1)), np.cumsum(np.linalg.norm(np.diff(GP, axis=1), axis=2), axis=1)], 1)
def pano(s, z, off):
    s, z = np.broadcast_arrays(np.asarray(s, float), np.asarray(z, float)); sh = s.shape; s, z = s.reshape(-1), z.reshape(-1); off = np.broadcast_to(off, sh).reshape(-1); fi = np.clip((z - ZG[0]) / .01, 0, len(ZG) - 1.001); i = fi.astype(int); f = fi - i; out = np.zeros((len(s), 3)); nn = np.zeros((len(s), 3))
    for ii, k in ((i, 1 - f), (i + 1, f)):
        for q in np.unique(ii): m = ii == q; t = np.interp(np.abs(s[m]), AR[q], np.arange(len(TG))); j = np.clip(t.astype(int), 0, len(TG) - 2); g = (t - j)[:, None]; out[m] += k[m, None] * (GP[q, j] * (1 - g) + GP[q, j + 1] * g); nn[m] += k[m, None] * (GN[q, j] * (1 - g) + GN[q, j + 1] * g)
    nn /= np.linalg.norm(nn, axis=1)[:, None]; return (out + nn * off[:, None]).reshape(*sh, 3), nn.reshape(*sh, 3)
def perto(P): # ponto do corpo mais perto, com a normal
    o = np.zeros((len(P), 3)); n = np.zeros((len(P), 3))
    for i, p in enumerate(P): h = BV.find_nearest(Vector(p)); o[i] = h[0]; n[i] = h[1]
    return o, n
def spl(P, n):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, n); i = np.minimum(t.astype(int), len(P) - 2); f = (t - i)[:, None]; g = lambda k: P[np.clip(k, 0, len(P) - 1)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); R = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=1))]); u = np.linspace(0, L[-1], n); return np.stack([np.interp(u, L, R[:, k]) for k in range(R.shape[1])], 1)
L = [] # peças
def grade(nome, P, uv, bo, lo, zona, osso=0, roda=False):
    m, n = P.shape[:2]; V = P.reshape(-1, 3); F = []; I = np.arange(m * n).reshape(m, n)
    for i in range(m - 1):
        for j in range(n if roda else n - 1): a, b, c, d = I[i, j], I[i, (j + 1) % n], I[i + 1, (j + 1) % n], I[i + 1, j]; F.append((a, b, c, d)); 
    o = malha(nome, V, F, None, 0); me = o.data; U = np.zeros((len(me.loops), 2)); lv = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', lv); uu = np.asarray(uv, float).reshape(-1, 2)
    U = uu[lv]
    if roda: # a costura da volta usa a coordenada cheia
        per = uu.reshape(m, n, 2)[:, :, 0].max(1) + (uu.reshape(m, n, 2)[:, 1, 0] - uu.reshape(m, n, 2)[:, 0, 0]); q = U.reshape(-1, 4, 2); r = lv.reshape(-1, 4); col = r % n; seam = col.max(1) - col.min(1) > 1
        for f in np.nonzero(seam)[0]:
            for k in range(4):
                if col[f, k] == 0: q[f, k, 0] = per[r[f, k] // n]
        U = q.reshape(-1, 2)
    if bpy.app.version: me.uv_layers.new(name='UVMap').data.foreach_set('uv', U.astype(np.float32).reshape(-1)); me.uv_layers.new(name='metro').data.foreach_set('uv', U.astype(np.float32).reshape(-1))
    for a, v in (('borda', bo), ('longo', lo)): at = me.attributes.new(a, 'FLOAT', 'POINT'); at.data.foreach_set('value', np.broadcast_to(v, (m, n)).astype(np.float32).reshape(-1))
    for a, v in (('zona', zona), ('peca', osso)): at = me.attributes.new(a, 'INT', 'FACE'); at.data.foreach_set('value', [int(v)] * len(me.polygons))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update(); L.append(o); return o
# painel de couro ou lã: contorno por faixas de s, com beirada arredondada. osso: 0 rígido, -1 pesos do corpo, -2 pesos das rédeas
def painel(nome, s0, s1, z0, z1, r, off, esp, zona, ns, nz, osso=0, fundo=None, topo=False, onda=0., f=None):
    b = np.linspace(0, 1, ns); s = s0 + (s1 - s0) * (1 - (1 - b) ** 1.35); zc, hw = (z0 + z1) / 2, (z1 - z0) / 2; e = esp; k = np.clip((s - (s1 - r)) / r, 0, 1); W = hw - r + r * np.sqrt(np.maximum(0, 1 - k ** 2)) if fundo is None else fundo(s)
    a = np.linspace(-1, 1, nz); S, AA = np.meshgrid(s, a, indexing='ij'); Z = zc + AA * W[:, None]; bl = W[:, None] * (1 - np.abs(AA)); bb = s1 - S; bo = np.minimum(bl, bb); lo = np.where(bb < bl, Z, S); nf = lambda S_, Z_: off + e + onda * np.sin(Z_ * 31 + S_ * 9) * np.sin(S_ * 23 + 1.3) * ss(s0, s1, S_)
    H = lambda S_, Z_, h: pano(S_, Z_, nf(S_, Z_) - e + h)[0] if f is None else f(S_, Z_, nf(S_, Z_) - e + h)
    # anéis da beirada: recuo e altura
    i0 = .9 * e; Sg = np.minimum(S, s1 - i0); Zg = zc + AA * np.maximum(W[:, None] - i0, .002); P = H(Sg, Zg, e); uv = np.stack([Z, S], 2); grade(nome, P, uv, np.maximum(bo, i0), lo, zona, osso)
    per = [(ns_, 0) for ns_ in range(ns)] + [(ns - 1, j) for j in range(1, nz)] + [(i, nz - 1) for i in range(ns - 2, -1, -1)]; per = np.array(per); A, B, W1 = S[per[:, 0], per[:, 1]], Z[per[:, 0], per[:, 1]], W[per[:, 0]]; ang = AA[per[:, 0], per[:, 1]]; an = []; UVb = []
    for rec, h in ((i0, e), (.35 * e, .86 * e), (0., .5 * e), (.12 * e, .05 * e), (.3 * e, -.006)): an.append(H(np.minimum(A, s1 - rec), zc + ang * np.maximum(W1 - rec, .002), h)); UVb.append(rec)
    an = np.stack(an, 1); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(an[:, 1], axis=0), axis=1))]); w = np.concatenate([np.zeros((len(d), 1)), np.cumsum(np.linalg.norm(np.diff(an, axis=1), axis=2), axis=1)], 1); uv = np.stack([w, np.broadcast_to(d[:, None], w.shape)], 2); grade(nome + 'b', an[:, ::-1] if 0 else an, uv, .0005, d[:, None], zona, osso)
# correia chata: linha de centro, normal de fora e largura
def correia(nome, C, Nn, w, esp, zona, osso=0, sobe=0., fecha=False):
    C, Nn = np.asarray(C, float), np.asarray(Nn, float); tg = np.gradient(C, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]; Nn = Nn - tg * (Nn * tg).sum(1)[:, None]; Nn /= np.linalg.norm(Nn, axis=1)[:, None]; la = np.cross(tg, Nn); w = np.broadcast_to(w, len(C))[:, None]; e = esp; d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); pr = [(-.5, 0, -.004 * (osso == -1)), (-.5, 0, .55), (-.5, .3, 1), (0, 0, 1.12), (.5, -.3, 1), (.5, 0, .55), (.5, 0, -.004 * (osso == -1))]
    P = np.stack([C + la * (w * a + b * e) + Nn * ((h if abs(h) >= .05 or h == 0 else h / e) * e + sobe) for a, b, h in pr], 1); x = np.stack([(w[:, 0] * a + b * e + k) for (a, b, h), k in zip(pr, (-e, -.5 * e, 0, 0, 0, .5 * e, e))], 1); uv = np.stack([x, np.broadcast_to(d[:, None], x.shape)], 2); bo = np.maximum(w / 2 - np.abs(x), .0003); return grade(nome, P, uv, bo, d[:, None], zona, osso)
def tubo(nome, C, r, zona, osso=0, n=8, seca=None, tampa=True, ex=(1., 1.), up=None):
    C = np.asarray(C, float); tg = np.gradient(C, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]; r = np.broadcast_to(r, len(C)).astype(float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); u = np.asarray(up if up is not None else (A3(0, 1, 0) if abs(tg[0][1]) < .8 else A3(1, 0, 0)), float); R1 = []
    for t in tg: u = u - t * (u @ t); u /= np.linalg.norm(u); R1.append(u)
    R1 = np.array(R1); R2 = np.cross(tg, R1); a = np.arange(n) / n * 2 * np.pi; c, s = np.cos(a), np.sin(a)
    if tampa: C = np.concatenate([C[:1], C[:1], C, C[-1:], C[-1:]]); R1 = np.concatenate([R1[:1]] * 2 + [R1] + [R1[-1:]] * 2); R2 = np.concatenate([R2[:1]] * 2 + [R2] + [R2[-1:]] * 2); f = .0; r = np.concatenate([[r[0] * .02, r[0] * .8], r, [r[-1] * .8, r[-1] * .02]]); d = np.concatenate([[d[0] - r[2], d[0] - .25 * r[2]], d, [d[-1] + .25 * r[-3], d[-1] + r[-3]]]); q = np.zeros(len(C)); q[1] = q[0] = -.12 * r[2]; q[-1] = q[-2] = .12 * r[-3]; TT = np.concatenate([tg[:1]] * 2 + [tg] + [tg[-1:]] * 2); C = C + TT * q[:, None]
    P = C[:, None] + R1[:, None] * (c[None, :, None] * r[:, None, None] * ex[0]) + R2[:, None] * (s[None, :, None] * r[:, None, None] * ex[1]); per = r.mean() * 2 * np.pi * (ex[0] + ex[1]) / 2; uv = np.stack([np.broadcast_to(a / (2 * np.pi) * per, (len(C), n)), np.broadcast_to(d[:, None], (len(C), n))], 2); return grade(nome, P, uv, .03, d[:, None], zona, osso, True)
def torno(nome, perf, c, eixo, zona, osso=0, n=20, ref=A3(1, 0, 0)):
    e = A3(*eixo); e /= np.linalg.norm(e); u = ref - e * (ref @ e); u /= np.linalg.norm(u); v = np.cross(e, u); a = np.arange(n) / n * 2 * np.pi; perf = np.array(perf, float); h, r = perf[:, 0], np.maximum(perf[:, 1], 1e-4); d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(h), np.diff(r)))]); P = A3(*c) + e * h[:, None, None] + (u * np.cos(a)[:, None] + v * np.sin(a)[:, None])[None] * r[:, None, None]; per = r.max() * 2 * np.pi; uv = np.stack([np.broadcast_to(a / (2 * np.pi) * per, (len(h), n)), np.broadcast_to(d[:, None], (len(h), n))], 2); return grade(nome, P, uv, np.broadcast_to(r[:, None], (len(h), n)), (np.broadcast_to(a, (len(h), n))), zona, osso, True)
def concho(nome, c, n, r, zona=5, osso=0, lados=18): return torno(nome, [(.0002, r), (.0022, r * .97), (.0030, r * .80), (.0024, r * .70), (.0046, r * .45), (.0058, r * .18), (.0060, 0)], c, n, zona, osso, lados)
# ---------------------------------------------------------------- peças. zonas: 1 couro liso, 2 couro trabalhado, 3 lã, 4 correia, 5 prata, 6 corda, 7 madeira, 8 lona, 9 couro cru
LV = 0
def peitoral_():
    C = spl([(.262, 1.345, -.33), (.285, 1.285, -.47), (.262, 1.215, -.62), (.165, 1.165, -.76), (.07, 1.145, -.84), (0, 1.14, -.86)], 26); p, n = perto(C)
    for _ in range(4): n[1:-1] = n[1:-1] * .5 + .25 * (n[2:] + n[:-2]); p[1:-1] = p[1:-1] * .6 + .2 * (p[2:] + p[:-2])
    n /= np.linalg.norm(n, axis=1)[:, None]; n[-1, 0] = 0; correia('peitoral', p + n * .006, n, .044, .005, 2, -1); q = len(p) - 1; concho('pc', p[q] + n[q] * .0125, n[q], .028, 5, -1, 20)
    for i in (7, 15): concho('pc2', p[i] + n[i] * .0125, n[i], .014, 5, -1, 14)
    b = spl([p[-1], (0, 1.02, -.80), (0, .93, -.66), (0, .875, -.42), (0, .86, -.20)], 14); bp, bn = perto(b); bp[:, 0] = 0; bn[:, 0] = 0; bn /= np.linalg.norm(bn, axis=1)[:, None]; correia('tirante', bp + bn * .006, bn, .026, .004, 4, -1)
def tudo():
    # manta, com a barra dobrada
    painel('manta', 0, .500, -.365, .300, .035, .004, .013, 3, 20, 26, -1, onda=.0035)
    # barrigueira de cordas de crina: corre por baixo da barriga
    s = np.linspace(.47, AR[int((-.17 + .60) / .01)][-1], 24); p, n = pano(s, np.full(24, -.17), .007); p[-1, 0] = 0; n[-1, 0] = 0; correia('barriga', p, n, .105, .007, 6, -1)
    s = np.linspace(.40, AR[int((.17 + .60) / .01)][-1], 20); p, n = pano(s, np.full(20, .165), .007 + .010 * ss(.55, .9, s)); p[-1, 0] = 0; n[-1, 0] = 0; correia('barriga2', p, n, .048, .005, 4, -1)
    # saia de couro trabalhado e as jaquetas por cima
    painel('saia', .02, .345, -.285, .275, .085, .019, .0055, 2, 13, 20)
    painel('jaq_t', .10, .262, .035, .262, .060, .0255, .0045, 2, 8, 12); painel('jaq_f', .10, .272, -.262, -.060, .060, .0255, .0045, 2, 8, 12)
    # assento: da cabeça até a patilha, caindo para os lados até encostar na saia
    nt, na = 22, 13; t = np.linspace(0, 1, nt); z = -.150 + .372 * t; yc = np.interp(t, [0, .1, .25, .42, .58, .72, .84, .93, 1], [1.592, 1.566, 1.530, 1.518, 1.519, 1.530, 1.562, 1.607, 1.652]); yc = np.convolve(np.pad(yc, 2, mode='edge'), [.1, .22, .36, .22, .1], 'valid'); a = np.linspace(0, 1, na); P = np.zeros((nt, na, 3)); W = np.interp(t, [0, .2, .5, .8, 1], [.075, .088, .128, .165, .172]); sf = np.interp(t, [0, .25, .5, .75, 1], [.205, .225, .235, .225, .195])
    for i in range(nt):
        x = W[i] * np.minimum(a / .62, 1.25); q = x / W[i]; borda_alta = ss(.45, 1., t[i]); y = yc[i] - (1 - borda_alta) * .040 * q ** 2.2 + borda_alta * (.014 * q ** 2 - .105 * np.maximum(q - .30, 0) ** 2.1); dp, _ = pano(np.maximum(a * sf[i], .01), np.full(na, z[i] - .012 * borda_alta), .031); k = ss(.50, .97, a); P[i] = np.stack([x, y, z[i] - .035 * borda_alta * q ** 2], 1) * (1 - k)[:, None] + dp * k[:, None]
    P[:, 0, 0] = 0; d = np.concatenate([np.zeros((nt, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), axis=1)], 1); uv = np.stack([d, np.broadcast_to(np.concatenate([[0], np.cumsum(np.hypot(np.diff(z), np.diff(yc)))])[:, None], d.shape)], 2); bo = d[:, -1:] - d; grade('assento', P, uv, bo, uv[..., 1], 1); aba = P[:, -1]; ab = aba - np.array([pano(np.array([.24]), np.array([v]), 0)[1][0] for v in z]) * .006; grade('assentob', np.stack([aba, ab], 1), np.stack([np.broadcast_to([0, .006], (nt, 2)), np.broadcast_to(uv[:, -1:, 1], (nt, 2))], 2), .0005, uv[:, -1:, 1], 1)
    # patilha: rolo de couro na beirada e as costas
    R = P[-1]; C = spl(np.concatenate([R[:10] + A3(0, .002, .004)]), 18); C[0, 0] = 0; tubo('rolo', C, np.interp(np.linspace(0, 1, 18), [0, .6, 1], [.0125, .0115, .007]), 9, 0, 9, tampa=False)
    q = np.linspace(0, 1, 6); B = []
    for i in range(18): dp = pano(np.array([max(.012, C[i, 0] * 1.06)]), np.array([.268]), .026)[0][0]; B.append(C[i] * (1 - q[:, None]) + dp * q[:, None] + A3(0, 0, .016) * np.sin(q * np.pi)[:, None])
    B = np.array(B); B[0, :, 0] = 0; d = np.concatenate([np.zeros((18, 1)), np.cumsum(np.linalg.norm(np.diff(B, axis=1), axis=2), axis=1)], 1); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); grade('costas', B, np.stack([np.broadcast_to(l[:, None], d.shape), d], 2), np.minimum(d, d[:, -1:] - d) + .002, l[:, None], 2)
    # cabeça da sela: dois ombros, pescoço e pito
    nu, nv = 18, 12; U = np.linspace(0, np.pi, nu); V_ = np.linspace(0, 1, nv); P = np.zeros((nu, nv, 3))
    for j, v in enumerate(V_):
        x = .128 * math.sin(v * np.pi / 2 * .98) ** .92; f = (1 - v ** 3.2) ** .42; alt = .070 * f * (1 - .18 * math.sin(v * np.pi)) + .004; pr = .058 * f + .003; cy = 1.528 - .030 * v ** 2; cz = -.198 + .020 * v ** 2
        P[:, j] = np.stack([np.full(nu, x + .012 * v), cy + np.where(np.sin(U) > 0, np.abs(np.sin(U)) ** .8, 0) * alt - .030 * np.abs(np.cos(U)) ** 3, cz - np.sign(np.cos(U)) * np.abs(np.cos(U)) ** .8 * pr - .012 * np.sin(U)], 1)
    P[:, 0, 0] = 0; du = np.concatenate([np.zeros((1, nv)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), axis=0)]); dv = np.concatenate([np.zeros((nu, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), axis=1)], 1); grade('cabeca', P, np.stack([dv, du], 2), np.broadcast_to(np.abs(du - du[-1:] / 2) + .002, P.shape[:2]), dv, 1)
    e = A3(0, .93, -.36); e /= np.linalg.norm(e); b0 = A3(0, 1.580, -.200); torno('pescoco', [(0, .030), (.012, .0215), (.030, .0180), (.052, .0175), (.066, .0205)], b0, e, 9, 0, 16); e2 = A3(0, .985, -.17); torno('pito', [(0, .016), (.001, .030), (.005, .0365), (.011, .0385), (.017, .0365), (.0205, .030), (.021, .015), (.021, 0)], b0 + e * .063, e2, 1, 0, 24)
    # loro: aba larga que desce por cima da saia e vira correia até o estribo
    m = 20; b = np.linspace(0, 1, m); zc = np.interp(b, [0, .4, 1], [-.010, -.030, -.048]); s = .165 + b * .40; p, n = pano(np.minimum(s, .40), zc, .034); E_ = A3(.352, .985, -.048); k = ss(.30, .95, b)[:, None]; i0 = np.argmin(abs(s - .36)); C = p * (1 - k) + (pano(np.array([.30]), np.array([-.03]), .034)[0][0] * (1 - b[:, None]) + E_ * b[:, None]) * k; C[:, 1] = np.linspace(p[0, 1], E_[1], m); nn = n * (1 - k) + A3(1, .05, 0) * k; correia('loro', C, nn, np.interp(b, [0, .12, .45, .72, .85, 1], [.145, .168, .172, .112, .060, .050]), .0055, 2, 0)
    f = 15; correia('fivela_c', C[f:f + 3] + nn[f:f + 3] * .006, nn[f:f + 3], .066, .004, 4); q = C[f + 1] + nn[f + 1] / np.linalg.norm(nn[f + 1]) * .014; w = .026; Y = (C[f + 2] - C[f]); Y /= np.linalg.norm(Y); Zz = np.cross(Y, nn[f + 1]); Zz /= np.linalg.norm(Zz); an = np.linspace(0, 2 * np.pi, 21); tubo('fivela', [q + Zz * np.sign(math.cos(i)) * abs(math.cos(i)) ** .5 * .029 + Y * np.sign(math.sin(i)) * abs(math.sin(i)) ** .5 * .019 for i in an], .0028, 5, 0, 6, tampa=False)
    # estribo em sino: madeira forrada de couro, piso largo
    an = np.linspace(-np.pi / 2 - .62, 3 * np.pi / 2 + .62 - np.pi * 0, 30); arco = [(.352 + .0, .790)]; cam = spl([(.352, .788), (.398, .790), (.413, .806), (.411, .850), (.398, .905), (.376, .950), (.352, .962), (.328, .950), (.306, .905), (.293, .850), (.291, .806), (.306, .790), (.352, .788)], 34); wl = np.interp(cam[:, 1], [.79, .81, .90, .96], [.060, .060, .046, .036]); cn = cam - A3(.352, .872); cn /= np.linalg.norm(cn, axis=1)[:, None]; C3 = np.stack([cam[:, 0], cam[:, 1], np.full(34, -.045)], 1); N3 = np.stack([cn[:, 0], cn[:, 1], np.zeros(34)], 1); tg = np.gradient(C3, axis=0); tg[0] = tg[-1] = tg[1] * A3(1, 0, 0); tg /= np.linalg.norm(tg, axis=1)[:, None]; N3 = np.cross(tg, A3(0, 0, 1)); N3 *= np.sign((N3[:, :2] * cn).sum(1))[:, None]
    e = .0055; an = np.stack([C3 + N3 * (e * h) + A3(0, 0, 1) * (wl[:, None] / 2 * zz) for h, zz in ((1, -.86), (1, 0), (1, .86), (.6, 1), (-.6, 1), (-1, .86), (-1, 0), (-1, -.86), (-.6, -1), (.6, -1))], 1); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C3, axis=0), axis=1))]); x = np.cumsum(np.concatenate([[0], np.linalg.norm(np.diff(an[0], axis=0), axis=1)])); grade('estribo', an, np.stack([np.broadcast_to(x, (34, 10)), np.broadcast_to(d[:, None], (34, 10))], 2), .03, d[:, None], 7, 0, True)
    correia('piso', np.stack([np.linspace(.303, .401, 8), np.full(8, .7945), np.full(8, -.045)], 1), np.tile(A3(0, 1, 0), (8, 1)), .064, .004, 4); torno('passador', [(-.034, .003), (-.034, .0085), (.034, .0085), (.034, .003)], (.352, .972, -.045), (0, 0, 1), 5, 0, 10)
    # argolas da barrigueira e o látego
    for z_, s_, r_ in ((-.17, .385, .031), (.165, .365, .022)): c, n = pano(np.array([s_]), np.array([z_]), .030); an = np.linspace(0, 2 * np.pi, 25); c, n = c[0], n[0]; d_ = pano(np.array([s_ + .02]), np.array([z_]), .03)[0][0] - c; d_ /= np.linalg.norm(d_); tubo('argola', [c + d_ * math.cos(i) * r_ + A3(0, 0, 1) * math.sin(i) * r_ for i in an], .0042, 5, 0, 7, tampa=False); s = np.linspace(s_ - .11, s_ - r_, 6); p, n = pano(s, np.full(6, z_), .030); correia('latego', p, n, .040 if r_ > .03 else .030, .0045, 4); s = np.linspace(s_ + r_ - .002, s_ + r_ + .09, 7); p, n = pano(s, np.full(7, z_), np.interp(np.arange(7), [0, 6], [.030, .0165])); correia('latego2', p, n, .038 if r_ > .03 else .030, .0045, 4)
    # medalhas com tentos de couro
    for s_, z_, r_ in ((.235, .215, .017), (.150, .232, .015), (.235, -.225, .017), (.165, -.235, .014)):
        c, n = pano(np.array([s_]), np.array([z_]), .0305); c, n = c[0], n[0]; torno('roseta', [(0, r_ * 1.5), (.0035, r_ * 1.45), (.0042, r_ * 1.1)], c, n, 4, 0, 14); concho('medalha', c + n * .004, n, r_, 5, 0, 16)
        for k, dz in enumerate((-.006, .006)): L_ = (.16, .135)[k]; s = np.linspace(s_, s_ + L_, 7); p, nn = pano(s, z_ + dz * (1 + np.linspace(0, 1, 7) * 2.2) + .004 * np.sin(np.linspace(0, 4, 7) + k), np.interp(np.linspace(0, 1, 7), [0, .25, .5, 1], [.036, .033, .030, .027])); correia('tento', p, nn, .0055, .0022, 4)
    peitoral_()
    # rolo de lona atrás da patilha, com duas correias, e as costas dele
    n = 12; x = np.linspace(0, .255, n); C = np.stack([x, 1.617 - .55 * x ** 2 - .6 * np.maximum(x - .12, 0) ** 2, .330 - .05 * x ** 2 + 0 * x], 1); r = .058 * np.ones(n); r[-1] = .056; a = np.arange(20) / 20 * 2 * np.pi; esp_ = .004 * np.sin(a * 5 + .7)[None] * np.linspace(.4, 1, n)[:, None]; tg = np.gradient(C, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]; u = np.cross(tg, A3(0, 0, 1)); u /= np.linalg.norm(u, axis=1)[:, None]; u = np.where(u[:, 1:2] < 0, -u, u); v = np.cross(tg, u); ap = 1 - .10 * np.exp(-((x - .135) / .022) ** 2); RA = (r * ap)[:, None] + esp_; P = C[:, None] + (u[:, None] * np.cos(a)[None, :, None] + v[:, None] * np.sin(a)[None, :, None]) * RA[..., None]; P[0, :, 0] = 0; d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); grade('lona', P, np.stack([np.broadcast_to(a * .058, (n, 20)), np.broadcast_to(d[:, None], (n, 20))], 2), .04, d[:, None], 8, 0, True)
    c, T_ = C[-1], tg[-1]; rr = np.array([.056, .050, .043, .036, .029, .022, .014, .006, .0005]); h = np.array([0, .005, .001, .005, .001, .005, .001, .004, .003]); P = np.stack([c + T_ * hh + (u[-1] * np.cos(a)[:, None] + v[-1] * np.sin(a)[:, None]) * ((q + esp_[-1] * (q / .056) + .0035 * (a / (2 * np.pi) - .5) * (q > .01))[:, None]) for hh, q in zip(h, rr)]); grade('lona_t', P, np.stack([P[..., 1] - 1.6, P[..., 2]], 2)[:, :] * 1., .04, rr[:, None], 8, 0, False) if 0 else grade('lona_t', P, np.stack([(u[-1] @ A3(0, 1, 0)) * 0 + np.cos(a)[None] * rr[:, None], np.sin(a)[None] * rr[:, None]], 2), .04, rr[:, None], 8, 0, 2)
    i = np.interp(.135, x, np.arange(n)); c = C[int(round(i))]; an = np.linspace(0, 2 * np.pi, 26); k = int(round(i)); q = np.array([u[k] * math.cos(w) + v[k] * math.sin(w) for w in an]); correia('cinta', c + q * .0545, q, .022, .004, 4); concho('fiv2', c + (u[k] * .5 + v[k] * (-.86 if v[k][2] < 0 else .86)) * .060, u[k] * .5 + v[k] * (-.86 if v[k][2] < 0 else .86), .011, 5, 0, 12)
    # laço de corda enrolado do lado da cabeça
    for k in range(5):
        an = np.linspace(0, 2 * np.pi, 30) + k; r0 = .112 + .006 * math.sin(k * 2.1); cz, cs = -.205 + .006 * math.cos(k * 1.7), .262 + .007 * math.sin(k * 2.7); q, nq = pano(cs + np.cos(an) * r0 * 1.02, cz + np.sin(an) * r0 * .78, .036 + .0062 * (k % 3) + .004 * np.sin(an * 2 + k)); tubo('laco', q, .0052, 6, 0, 6, tampa=False)
    q, nq = pano(np.linspace(.115, .175, 6), np.full(6, -.205), .050 + .006 * np.sin(np.linspace(0, np.pi, 6))); correia('presilha', q, nq, .020, .004, 4)
    # cabeçada: faceira, testeira, focinheira, sub-queixo
    def faixa(nome, pts, w, n_, osso=-1, fim0=True, sobe=.0035):
        C = spl(pts, n_); p, n = perto(C)
        for _ in range(3): n[1:-1] = n[1:-1] * .5 + .25 * (n[2:] + n[:-2]); p[1:-1] = p[1:-1] * .6 + .2 * (p[2:] + p[:-2])
        for i in (0, -1):
            if abs(C[i, 0]) < 1e-6: p[i, 0] = 0; n[i, 0] = 0
        n /= np.linalg.norm(n, axis=1)[:, None]; correia(nome, p + n * sobe, n, w, .0034, 4, osso); return p, n
    p, n = faixa('faceira', [(0, 2.065, -.875), (.06, 2.035, -.885), (.125, 1.945, -.935), (.150, 1.850, -1.02), (.105, 1.745, -1.165), (.066, 1.640, -1.310)], .021, 26); concho('mc', p[11] + n[11] * .0075, n[11], .017, 5, -1, 16)
    faixa('testeira', [(0, 1.985, -1.085), (.055, 1.975, -1.070), (.105, 1.945, -1.010), (.130, 1.925, -.950)], .021, 12, sobe=.005); faixa('focinheira', [(0, 1.800, -1.290), (.045, 1.785, -1.265), (.080, 1.735, -1.215), (.060, 1.670, -1.180), (0, 1.648, -1.165)], .021, 14, sobe=.005); faixa('garganta', [(.130, 1.925, -.945), (.140, 1.82, -.925), (.10, 1.70, -.930), (0, 1.640, -.950)], .013, 14)
    an = np.linspace(0, 2 * np.pi, 21); tubo('argola_f', [A3(.072, 1.603 + math.sin(i) * .024, -1.338 + math.cos(i) * .024) for i in an], .0034, 5, 2, 7, tampa=False); tubo('haste', spl([(.072, 1.640, -1.318), (.076, 1.603, -1.338), (.080, 1.555, -1.322), (.084, 1.515, -1.290), (.082, 1.492, -1.298)], 12), .0042, 5, 2, 7); tubo('bocado', [(0, 1.606, -1.318), (.03, 1.606, -1.320), (.072, 1.603, -1.336)], .006, 5, 2, 7, tampa=False)
    C = spl([(.082, 1.497, -1.297), (.100, 1.478, -1.20), (.128, 1.452, -1.08), (.140, 1.442, -.95), (.148, 1.438, -.84), (.172, 1.442, -.75), (.200, 1.468, -.645), (.178, 1.522, -.544), (.108, 1.585, -.455), (.046, 1.628, -.349), (.010, 1.642, -.262)], 40); correia('redea', C, np.tile(A3(1, .25, 0), (40, 1)), .013, .0036, 4, -2)
S = limpa(); tudo(); print('peças', len(L), 'tris', sum(len(o.data.polygons) for o in L) * 2)
ob = L[0]; ativa(ob); [o.select_set(True) for o in L]; bpy.ops.object.join(); me = ob.data
mt = bpy.data.materials.new('m'); mt.use_nodes = True; me.materials.clear(); me.materials.append(mt); me.polygons.foreach_set('material_index', [0] * len(me.polygons))
me.uv_layers.active = me.uv_layers['UVMap']; ativa(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', margin=3 / N, margin_method='FRACTION', shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
nl = len(me.loops); g = lambda n: (lambda a: (me.uv_layers[n].data.foreach_get('uv', a), a.reshape(-1, 2))[1])(np.zeros(nl * 2)); UA, UM = g('UVMap'), g('metro'); me.calc_loop_triangles(); nt = len(me.loop_triangles); tl, tv, tp = (np.zeros(k, int) for k in (nt * 3, nt * 3, nt)); me.loop_triangles.foreach_get('loops', tl); me.loop_triangles.foreach_get('vertices', tv); me.loop_triangles.foreach_get('polygon_index', tp)
P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); NV = np.zeros(nl * 3); me.corner_normals.foreach_get('vector', NV); NV = NV.reshape(-1, 3); zf = np.zeros(len(me.polygons), int); me.attributes['zona'].data.foreach_get('value', zf); pf = zf * 0; me.attributes['peca'].data.foreach_get('value', pf)
# normal para fora: nas peças que envolvem o corpo a grade pode sair virada
e = lambda U, t: (U[t[1::3]] - U[t[0::3]], U[t[2::3]] - U[t[0::3]]); a, b = e(UA, tl); ar = np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum() / 2; a, b = e(P, tv); am = np.linalg.norm(np.cross(a, b), axis=1).sum() / 2; PM = N * math.sqrt(ar / am); print('uso do quadro', round(ar, 3), 'px por metro', round(PM), 'triângulos', nt)
np.savez(T + 'arreio_g.npz', P=P[tv], NN=NV[tl], UA=UA[tl], zona=zf[tp], peca=pf[tp]); bpy.ops.wm.save_as_mainfile(filepath=T + 'arreio.blend', compress=True)
