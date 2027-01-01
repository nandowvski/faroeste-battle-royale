# Cantil, dinamite, bandagem e bife: superfícies por fórmula, cada uma com o seu retângulo no mapa, pintadas com fotos de couro, lã e linho (Poly Haven, CC0).
# Uso: python petrechos.py [previa] -> assets/petrechos.bin e /tmp/w/c/camadas_petrechos.npz (camadas 22 e 23). Depois: monta.py junta
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from PIL import Image, ImageDraw, ImageFont
from monta import Bin, SUP
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); T = '/tmp/w/c/'; F = '/tmp/as/ph/tx/'; N = 1024; PI = math.pi; rn = np.random.default_rng(11); CAM0 = 22
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); L8 = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
H = lambda s: lin(np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)]) / 255.); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t; A3 = lambda *v: np.array(v, float); st = lambda *v: np.stack(np.broadcast_arrays(*v), -1)
def spl(P, n):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, max(n, 200)); i = np.minimum(t.astype(int), len(P) - 2); f = (t - i)[:, None]; g = lambda k: P[np.clip(k, 0, len(P) - 1)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); R = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=1))]); u = np.linspace(0, L[-1], n); return np.stack([np.interp(u, L, R[:, k]) for k in range(R.shape[1])], 1), L[-1]
# ---- ruído que repete, em metros
_r = {}
def ruido(u, v, esc, k=0, am=8): # esc: tamanho do grão em metros
    if (k, am) not in _r: n = 512; f = np.fft.fftfreq(n) * n; r2 = f[:, None] ** 2 + f[None, :n // 2 + 1] ** 2; a = np.fft.irfft2(np.fft.rfft2(np.random.default_rng(k + 50).standard_normal((n, n))) * np.exp(-r2 / (2 * am * am)), (n, n)); _r[k, am] = a / a.std()
    return bil(_r[k, am][..., None], u / (esc * am * 2), v / (esc * am * 2))[..., 0]
def bil(im, u, v): h, w = im.shape[:2]; x, y = (u % 1) * w - .5, (v % 1) * h - .5; i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = (x - i)[..., None], (y - j)[..., None]; i0, i1, j0, j1 = i % w, (i + 1) % w, j % h, (j + 1) % h; return (im[j0, i0] * (1 - f) + im[j0, i1] * f) * (1 - g) + (im[j1, i0] * (1 - f) + im[j1, i1] * f) * g
_f = {}
def foto(nome, u, v, tam, corte=None, red=1): # tam: lado da foto em metros; devolve cor relativa (mediana 1), relevo xy e brilho
    if (nome, red) not in _f:
        L = []
        for s in 'dnr': a = np.asarray(Image.open(F + nome + '_%s.jpg' % s).convert('RGB'), float) / 255; a = lin(a) if s == 'd' else a; n, o = a.shape[0] // red, a.shape[1] // red; L.append(a[:n * red, :o * red].reshape(n, red, o, red, 3).mean((1, 3)))
        L[0] = L[0] / np.median(L[0].reshape(-1, 3), 0); _f[nome, red] = L
    d, n, r = _f[nome, red]; u, v = u / tam, v / tam
    if corte: u = corte[0] + (np.abs((u % 2) - 1)) * (corte[1] - corte[0])
    return bil(d, u, v), bil(n, u, v)[..., :2] * 2 - 1, bil(r, u, v)[..., 0]
# ---- peças: f(U, V) -> pontos. Vista de fora, U vai para a direita e V para baixo. tex: peças com o mesmo nome dividem a pintura
P_ = []
class Peca:
    def __init__(s, m, tex, f, tam, res, res1, sup, base, M=None, dens=1., roda=False, var=0, so=None): s.__dict__.update(m=m, tex=tex, f=f, tam=tam, res=res, res1=res1, sup=sup, base=np.asarray(base, float), M=M, dens=dens, roda=roda, var=var, so=so); P_.append(s)
def pedacos(k, m, tex, f, tam, res, res1, sup, base, igual=True, **o): # peça comprida em k pedaços, com a mesma pintura ou cada um com a sua
    for i in range(k): Peca(m, tex if igual else tex + str(i), (lambda i: lambda U, V: f((U + i) / k, V))(i), (tam[0] / k, tam[1]), (res[0] // k, res[1]), res1 and (res1[0] // k, res1[1]), sup, base, **o)
def dv(f, U, V, e=2e-4):
    a, b = np.clip(U - e, 0, 1), np.clip(U + e, 0, 1); c, d = np.clip(V - e, 0, 1), np.clip(V + e, 0, 1); du = (f(b, V) - f(a, V)) / (b - a)[..., None]; dw = (f(U, d) - f(U, c)) / (d - c)[..., None]; n = np.cross(du, -dw); l = np.linalg.norm(n, axis=-1)[..., None]; return du, dw, n / np.maximum(l, 1e-12)
def normais(f, U, V, roda): # anda um pouco para dentro nas pontas, onde a fórmula fecha
    e = 2e-3; return dv(f, U if roda else np.clip(U, e, 1 - e), np.clip(V, e, 1 - e))[2]
def disco(R, h, c=(0, 0, 0), ex='z', gira=0): # disco virado para +ex; R: raio ou (rx, ry); h(rho, x, y): altura
    R = (R, R) if np.isscalar(R) else R; cg, sg = math.cos(gira), math.sin(gira)
    def f(U, V):
        a, b = 2 * U - 1, 1 - 2 * V; x, y = a * np.sqrt(1 - b * b / 2), b * np.sqrt(1 - a * a / 2); rho = np.sqrt(x * x + y * y); q = h(rho, x, y); x, y = (x * cg - y * sg) * R[0], (x * sg + y * cg) * R[1]
        return st(*{'z': (x, y, q), '-z': (-x, y, -q), 'y': (x, q, -y), '-y': (x, -q, y), 'x': (q, y, -x)}[ex]) + A3(*c)
    return f
def torno(pf, c=(0, 0, 0), ang=(0, 2 * PI), ond=None): # em volta de y; pf [(y, r)] de cima para baixo
    Q, L = spl([(p[0], p[1]) for p in pf], 300); t = np.linspace(0, 1, 300)
    def f(U, V): a = mix(ang[0], ang[1], U); y, r = np.interp(V, t, Q[:, 0]), np.interp(V, t, Q[:, 1]); r = r + (ond(a, V) if ond else 0); return st(np.sin(a) * r, y, np.cos(a) * r) + A3(*c)
    return f, L
def duro(pf, c=(0, 0, 0), ond=None): # perfil com quinas: pontos ligados por retas, quinas levemente quebradas
    pf = np.array(pf, float); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pf, axis=0), axis=1))]); t = np.linspace(0, s[-1], 800); q = np.stack([np.interp(t, s, pf[:, k]) for k in (0, 1)], 1); k = max(1, int(.0006 / (s[-1] / 800))); ke = np.ones(2 * k + 1) / (2 * k + 1); q2 = np.stack([np.convolve(np.pad(q[:, j], k, mode='edge'), ke, 'valid') for j in (0, 1)], 1); tt = np.linspace(0, 1, 800)
    def f(U, V): a = 2 * PI * U; y, r = np.interp(V, tt, q2[:, 0]), np.interp(V, tt, q2[:, 1]); r = r + (ond(a, V) if ond else 0); return st(np.sin(a) * r, y, np.cos(a) * r) + A3(*c)
    return f, s[-1], s / s[-1]
def tubo(pts, r, fecha=False, up=None, oval=1, n=300): # U ao longo, V em volta
    Q, L = (spl(pts, n) if not fecha else (np.array(pts, float), 0)); m = len(Q); r = np.broadcast_to(r, 2) if np.ndim(r) < 2 and np.size(r) <= 2 else np.asarray(r)
    if fecha: s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([Q, Q[:1]]), axis=0), axis=1))]); L = s[-1]; u = np.linspace(0, L, n); Q = np.stack([np.interp(u, s, np.append(Q[:, k], Q[0, k])) for k in range(3)], 1)
    Tg = np.gradient(Q, axis=0); 
    if fecha: Tg[0] = Tg[-1] = Q[1] - Q[-2]
    Tg /= np.linalg.norm(Tg, axis=1)[:, None]
    if up is not None: N1 = np.cross(np.broadcast_to(up, Tg.shape), Tg); N1 /= np.linalg.norm(N1, axis=1)[:, None]
    else:
        N1 = np.zeros_like(Q); a = A3(0, 1, 0) if abs(Tg[0][1]) < .9 else A3(1, 0, 0); v = np.cross(a, Tg[0]); N1[0] = v / np.linalg.norm(v)
        for i in range(1, n): v = N1[i - 1] - Tg[i] * (N1[i - 1] @ Tg[i]); N1[i] = v / np.linalg.norm(v)
    N2 = np.cross(Tg, N1); t = np.linspace(0, 1, n); I = lambda A, U: st(*[np.interp(U, t, A[:, k]) for k in range(3)])
    def f(U, V): a = -2 * PI * V; rr = mix(r[0], r[1], U) if len(r) == 2 else np.interp(U, np.linspace(0, 1, len(r)), r); return I(Q, U) + (I(N1, U) * np.cos(a)[..., None] + I(N2, U) * np.sin(a)[..., None] * oval) * rr[..., None]
    return f, L
def giro(rx=0, ry=0, rz=0, t=(0, 0, 0)):
    a = lambda c, s, i, j: (lambda M: (M.__setitem__((i, i), c), M.__setitem__((j, j), c), M.__setitem__((i, j), -s), M.__setitem__((j, i), s), M)[-1])(np.eye(3)); R = a(math.cos(ry), -math.sin(ry), 0, 2) @ a(math.cos(rx), math.sin(rx), 1, 2) @ a(math.cos(rz), math.sin(rz), 0, 1); return np.column_stack([R, t])
COURO, COURO2, LATAO, PELTRE, LA, CORDA = H('7a4a2a'), H('4e2c19'), A3(.56, .36, .135), A3(.27, .25, .225), H('9a7048'), H('b9945c')
# ================= cantil
YC, RX, RY, TZ = -.0175, .104, .0975, .060; pz = lambda rho: TZ * np.clip(1 - rho ** 3, 0, 1) ** .55; zrho = lambda z: np.clip(1 - np.clip(np.abs(z) / TZ, 0, 1) ** (1 / .55), 0, 1) ** (1 / 3)
RF = float(zrho(.0235)); cara = lambda rho, x, y: pz(rho * RF) - .0022 * np.exp(-((rho * RF - .70) / .022) ** 2) + .0008 * np.exp(-((rho * RF - .76) / .03) ** 2)
def cinta(zz, of, w): # cinta de couro na beirada do cantil
    def f(U, V): a = -PI / 2 + 2 * PI * U; z = w * (1 - 2 * V); q = np.abs(2 * V - 1); o = of * (1 - q ** 10) - .004 * q ** 24; k = zrho(z); return st((RX * k + o) * np.cos(a), YC + (RY * k + o) * np.sin(a), z)
    return f
for m, aberto in (('cantil', 0), ('cantil_aberto', 1)):
    Peca(m, 'frente', disco((RX * RF, RY * RF), cara, (0, YC, 0)), (.2, .19), (18, 18), (7, 7), 'pano', LA); Peca(m, 'costas', disco((RX * RF, RY * RF), cara, (0, YC, 0), '-z'), (.2, .19), (14, 14), (6, 6), 'pano', LA, dens=.75)
    pedacos(4, m, 'cinta', cinta(0, .0042, .029), (.645, .062), (56, 8), (16, 3), 'couro', COURO2, roda=True)
    f, L = torno([(.1005, .0166), (.0995, .0182), (.0975, .0184), (.0958, .0168), (.0905, .0165), (.0855, .0178), (.0815, .0240), (.0775, .0300), (.071, .0335), (.064, .0345)]); Peca(m, 'gargalo', f, (.13, L), (24, 14), (9, 5), 'metal', PELTRE, roda=True)
    Peca(m, 'boca', disco(.0168, lambda r, x, y: .1004 - .006 * (1 - r ** 6), (0, 0, 0), 'y'), (.03, .03), (6, 6), None, 'metal', PELTRE)
    M = giro(0, .5, 2.55, (-.071, .066, .046)) @ np.vstack([np.column_stack([np.eye(3), A3(0, -.1325, 0)]), [0, 0, 0, 1]]) if aberto else None # destampado: a tampa fica pendurada na corrente
    f, L, s = duro([(.1305, .0135), (.1285, .0172), (.1265, .0184), (.1065, .0190), (.1055, .0202), (.1020, .0202), (.1008, .0185)], ond=lambda a, V: .00045 * np.cos(a * 22) * (ss(.18, .26, V) - ss(.62, .68, V))); Peca(m, 'tampa', f, (.125, L), (44, 9), (9, 3), 'metal', LATAO, M, roda=True)
    Peca(m, 'tampa_topo', disco(.0137, lambda r, x, y: .1305 + .0022 * (1 - r ** 2), (0, 0, 0), 'y'), (.028, .028), (7, 7), (3, 3), 'metal', LATAO, M); f, L = torno([(.1012, .0190), (.1008, .0150), (.0930, .0140), (.0900, .0125), (.0896, .0002)]); Peca(m, 'rolha', f, (.1, L), (16, 8), None, 'madeira', H('b98a58'), M, dens=.6, roda=True)
    a = np.linspace(0, 2 * PI, 40, endpoint=False); f, L = tubo(st(.0068 * np.cos(a), .1378 + .0068 * np.sin(a), a * 0), .0015, True); Peca(m, 'arame', f, (.05, .009), (16, 6), None, 'metal', LATAO, M, roda=True)
    a = np.linspace(0, 2 * PI, 40, endpoint=False); f, L = tubo(st(.0192 * np.cos(a), .0925 + 0 * a, .0192 * np.sin(a)), .0016, True); Peca(m, 'arame', f, (.05, .009), (28, 6), None, 'metal', LATAO, roda=True)
    # corrente: elos alternados entre o aro da tampa e o aro do gargalo
    C = [(-.0200, .0925, .004), (-.0290, .0850, .010), (-.0420, .0870, .024), (-.0560, .0960, .036), (-.0660, .0830, .044)] if aberto else [(-.0195, .0925, .003), (-.0285, .0850, .009), (-.0330, .0980, .016), (-.0270, .1230, .016), (-.0130, .1405, .006), (-.0060, .1420, 0)]
    Q, L = spl(C, 400); ne = int(round(L / .0066)); 
    for i in range(ne):
        u = (i + .5) / ne * 399; c = Q[int(u)]; t = Q[min(399, int(u) + 6)] - Q[max(0, int(u) - 6)]; t /= np.linalg.norm(t); b = np.cross(t, A3(.3, .2, .93)); b /= np.linalg.norm(b); b2 = np.cross(t, b); b = b if i % 2 else b2; a = np.linspace(0, 2 * PI, 24, endpoint=False); f, _ = tubo(c + t * (.0047 * np.cos(a))[:, None] + b * (.0026 * np.sin(a))[:, None], .00085, True); Peca(m, 'arame', f, (.05, .009), (10, 4), None, 'metal', LATAO * .9, roda=True)
    # presilhas de couro com argola de cada lado e a alça que passa por trás
    for lado in (-1, 1):
        an = PI / 2 - lado * .95; c = A3((RX + .0055) * math.cos(an), YC + (RY + .0055) * math.sin(an), 0); ou = A3(math.cos(an), math.sin(an), 0); tg = A3(-math.sin(an), math.cos(an), 0); a = np.linspace(0, 2 * PI, 40, endpoint=False)
        f, _ = tubo(c + ou * (.0085 + .0115 * np.sin(a))[:, None] + A3(0, 0, 1) * (.0165 * np.cos(a))[:, None], .0021, True); Peca(m, 'arame', f, (.05, .009), (22, 6), (7, 3), 'metal', LATAO, roda=True)
        a = np.linspace(0, 2 * PI, 60, endpoint=False); q = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .7; f = (lambda c, ou, tg: lambda U, V: c + ou * (-.0005 + .0062 * np.cos(2 * PI * U))[..., None] + tg * (.0125 * np.sin(2 * PI * U) * (1 - .25 * np.clip(np.cos(2 * PI * U), 0, 1)))[..., None] + A3(0, 0, 1) * (.0115 * (1 - 2 * V))[..., None])(c, ou, tg); Peca(m, 'presilha', f, (.066, .023), (16, 3), (6, 1), 'couro', COURO, roda=True)
        for z in (-.0235, .0235): r = c - ou * .0016 + A3(0, 0, z); B = np.column_stack([tg * lado, -np.cross(ou, tg * lado) * -1, ou]); Peca(m, 'rebite', disco(.0044, lambda r, x, y: .0026 * np.sqrt(np.clip(1 - r * r, 0, 1))), (.012, .012), (5, 5), None, 'metal', LATAO, np.column_stack([np.column_stack([np.cross(A3(0, 0, 1), ou), A3(0, 0, 1), ou]), r]))
    sl = [(.1115, .0620, -.002), (.1250, .0300, -.018), (.1230, -.0250, -.046), (.0900, -.0880, -.064), (.0300, -.1210, -.066), (-.0300, -.1210, -.066), (-.0900, -.0880, -.064), (-.1230, -.0250, -.046), (-.1250, .0300, -.018), (-.1115, .0620, -.002)]
    Q, L = spl(sl, 300); Tg = np.gradient(Q, axis=0); Tg /= np.linalg.norm(Tg, axis=1)[:, None]; fo = Q - A3(0, -.02, 0); fo -= Tg * (fo * Tg).sum(1)[:, None]; fo /= np.linalg.norm(fo, axis=1)[:, None]; la = np.cross(Tg, fo); tt = np.linspace(0, 1, 300)
    def alca(U, V, Q=Q, fo=fo, la=la): I = lambda A: st(*[np.interp(U, tt, A[:, k]) for k in range(3)]); a = 2 * PI * V; c, s = np.cos(a), np.sin(a); return I(Q) + I(la) * (np.sign(c) * np.abs(c) ** .55 * .0095)[..., None] + I(fo) * (-np.sign(s) * np.abs(s) ** .8 * .0016)[..., None]
    if not aberto: pedacos(3, m, 'alca', alca, (L, .042), (33, 8), (9, 4), 'couro', COURO, dens=.7, roda=True)
    zc = float(pz(np.zeros(1))[0]); Peca(m, 'medalha', disco(.0350, lambda r, x, y: pz(r * .35) + .0032 * (1 - r ** 12) ** .5 - .001, (0, YC, 0)), (.075, .075), (12, 12), (5, 5), 'couro', COURO, dens=1.3); Peca(m, 'estrela', disco(.0185, lambda r, x, y: zc + .0016 + .0034 * (1 - r ** 4) ** .5, (0, YC, 0)), (.042, .042), (10, 10), (4, 4), 'metal', A3(.62, .58, .50), dens=1.5)
    if aberto: M = giro(0, PI, 0); Peca(m, 'medalha', disco(.0350, lambda r, x, y: pz(r * .35) + .0032 * (1 - r ** 12) ** .5 - .001, (0, YC, 0)), (.075, .075), (12, 12), None, 'couro', COURO, M, dens=1.3); Peca(m, 'estrela', disco(.0185, lambda r, x, y: zc + .0016 + .0034 * (1 - r ** 4) ** .5, (0, YC, 0)), (.042, .042), (10, 10), None, 'metal', A3(.62, .58, .50), M, dens=1.5)
# ================= dinamite
RS = .0180; PS = [(0, 0)] + [(math.cos(i * PI / 3 + .2) * .0365, math.sin(i * PI / 3 + .2) * .0365) for i in range(6)]; PAPEL = H('a92b20')
for i, (x, z) in enumerate(PS):
    d = (i % 3 - 1) * .0035 if i else .003; an = 0 if not i else PI + math.atan2(x, z) + (.0, .5, -.4, .2, -.6, .4)[i - 1]; M = giro(0, an, 0, (x, d, z)); f, L, s = duro([(.1000, .0135), (.1003, .0158), (.0985, .0176), (.0960, RS), (-.0960, RS), (-.0985, .0176), (-.1003, .0158), (-.1000, .0135)])
    Peca('dinamite', 'banana%d' % (i % 3), f, (2 * PI * RS, .2), (12, 9) if i else (8, 5), (6, 3) if i else (4, 3), 'pano', PAPEL, M, roda=True, so=s if i else None); Peca('dinamite', 'ponta', disco(.0138, lambda r, x, y: .1000 - .0022 * (1 - r ** 3), (0, 0, 0), 'y', i * 1.3), (.030, .030), (5, 5), (2, 2), 'pano', PAPEL, M, dens=1.4); Peca('dinamite', 'ponta', disco(.0138, lambda r, x, y: .1000 - .0022 * (1 - r ** 3), (0, 0, 0), '-y', i * 1.3), (.030, .030), (4, 4), (2, 2), 'pano', PAPEL, M, dens=1.4)
    if i: f, L = tubo([(x, .094, z), (x * .96, .111, z * .96), (x * .58, .127 + (i % 2) * .005, z * .58), (x * .14, .133, z * .14 + .003)], .0027); Peca('dinamite', 'pavio', f, (.06, .018), (8, 6), None, 'pano', H('8f7c5e'), roda=False)
f, L = tubo([(0, .096, .002), (.001, .125, .003), (.004, .146, .004), (-.002, .168, -.008), (-.014, .184, -.026), (-.030, .188, -.044), (-.044, .181, -.057)], [.0042, .0038, .0036, .0036, .0036, .0037]); Peca('dinamite', 'pavio_grande', f, (.13, .024), (26, 8), (7, 3), 'pano', H('8f7c5e'))
for i in range(9): a = i * .7; f, L = tubo([(-.0425, .1822, -.0555), (-.047 + math.cos(a) * .0025, .1795 + math.sin(a) * .003, -.0605), (-.0505 + math.cos(a) * .007, .1772 + math.sin(a) * .008, -.0655 - (i % 3) * .002)], [.0009, .0003]); Peca('dinamite', 'fiapo', f, (.01, .004), (3, 3), None, 'pano', H('c9b48c'))
f, L = tubo([(x * 1, .129, z * 1) for x, z in [(.0075 * math.cos(t), .0075 * math.sin(t) + .002) for t in np.linspace(0, 2 * PI, 30, endpoint=False)]], .0024, True, (0, 1, 0), 2.2); Peca('dinamite', 'barbante', f, (.06, .016), (14, 6), None, 'pano', CORDA, roda=True)
# barbante: três voltas juntas, seguindo o contorno do feixe
q = np.concatenate([[(x + math.cos(t) * (RS + .0021), z + math.sin(t) * (RS + .0021)) for t in np.linspace(0, 2 * PI, 90, endpoint=False)] for x, z in PS[1:]]); q = q[np.lexsort((q[:, 1], q[:, 0]))]
def casco(p):
    def meia(p):
        h = []
        for a in p:
            while len(h) > 1 and (h[-1] - h[-2])[0] * (a - h[-2])[1] - (h[-1] - h[-2])[1] * (a - h[-2])[0] <= 0: h.pop()
            h.append(a)
        return h[:-1]
    return np.array(meia(p) + meia(p[::-1]))
import warnings; warnings.filterwarnings('ignore'); HC = casco(q)[::-1]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([HC, HC[:1]]), axis=0), axis=1))]); LB = s[-1]; u = np.linspace(0, LB, 241); HC = np.stack([np.interp(u, s, np.append(HC[:, k], HC[0, k])) for k in (0, 1)], 1); HN = np.roll(HC[:-1], -1, 0) - np.roll(HC[:-1], 1, 0); HN = np.stack([-HN[:, 1], HN[:, 0]], 1); HN = np.vstack([HN, HN[:1]]); HN /= np.linalg.norm(HN, axis=1)[:, None]; HN *= np.sign((HN * HC).sum(1))[:, None]
def faixa(y0, k=3, r=.0023): # rolinhos lado a lado
    def f(U, V): x, z = np.interp(U, np.linspace(0, 1, 241), HC[:, 0]), np.interp(U, np.linspace(0, 1, 241), HC[:, 1]); nx, nz = np.interp(U, np.linspace(0, 1, 241), HN[:, 0]), np.interp(U, np.linspace(0, 1, 241), HN[:, 1]); w = (V * k) % 1; w = np.where(V >= 1 - 1e-9, 1, w); o = r * np.sqrt(np.clip(1 - (2 * w - 1) ** 2, 0, 1)) - r * .55; o = np.where((V < 1e-9) | (V > 1 - 1e-9), -r * 1.2, o); y = y0 + k * r * (1 - 2 * V) + .0008 * np.sin(2 * PI * U * 2 + y0 * 50); return st(x + nx * o, y, z + nz * o)
    return f
SB = np.array([(HC[40:200:1, 1] > 0).sum() * 0]); 
for y in (-.052, .048): Peca('dinamite', 'faixa', faixa(y), (LB, .0145), (40, 12), (12, 1), 'pano', CORDA, roda=True)
zn = float(HC[:, 1].max()); kx = float(HC[HC[:, 1].argmax(), 0])
for pts in ([(-.004, .050, 0), (-.012, .060, .004), (-.024, .058, .005), (-.026, .048, .004), (-.014, .044, .004), (-.002, .047, .001)], [(.004, .050, 0), (.012, .058, .004), (.023, .054, .005), (.024, .044, .004), (.013, .042, .004), (.002, .047, .001)], [(0, .047, .002), (-.006, .034, .005), (-.010, .018, .003), (-.008, .004, .004)], [(0, .047, .002), (.007, .036, .005), (.009, .024, .003), (.014, .012, .004)], [(-.006, .0445, .002), (-.002, .0485, .0055), (.003, .0520, .0055), (.007, .0500, .002)]): f, L = tubo([(kx + a, b, zn + c + .001) for a, b, c in pts], .0020); Peca('dinamite', 'barbante', f, (.06, .016), (12, 6), None, 'pano', CORDA)
# ================= bandagem
RB, RH = .0515, .0190; LINHO = H('efe6d2'); ond = lambda a, V: .0006 * np.sin(a * 3 + V * 4) + .0004 * np.sin(a * 7 + 1)
f, L, s = duro([(.0462, .0490), (.0450, .0513), (.0160, .0517), (.0150, .0508), (-.0168, .0509), (-.0178, .0517), (-.0450, .0513), (-.0462, .0490)], ond=ond); Peca('bandagem', 'rolo', f, (.323, .097), (36, 9), (12, 2), 'pano', LINHO, roda=True, so=s)
def anel(U, V, k=1): a = 2 * PI * U * k; r = mix(RH, .0490, V if k > 0 else V) ; r = r + ond(2 * PI * U, 0) * V; y = .0462 + .0009 * np.sin(V * 40 + 2 * PI * U) * np.sin(V * PI); return st(np.sin(a) * r, y * k, np.cos(a) * r)
Peca('bandagem', 'topo', disco(1, lambda r, x, y: 0 * r), (.104, .104), (9, 9), (4, 4), 'pano', LINHO); P_.pop()
for k in (1, -1): Peca('bandagem', 'topo', (lambda k: lambda U, V: anel(U, V, k))(k), (.22, .031), (30, 4), (10, 1), 'pano', LINHO, roda=True)
Peca('bandagem', 'furo', lambda U, V: st(-np.sin(2 * PI * U) * RH, .0455 * (1 - 2 * V), np.cos(2 * PI * U) * RH), (.12, .09), (16, 2), (7, 1), 'pano', LINHO * .8, dens=.5, roda=True)
SP, LT = spl([(.0150, 0, .0478), (.0225, 0, .0468), (.0310, 0, .0425), (.0430, 0, .0352), (.0570, -.002, .0262), (.0720, -.009, .0195), (.0880, -.0225, .0205), (.1040, -.0345, .0285), (.1200, -.0415, .0350), (.1330, -.0430, .0340)], 200); tw = np.linspace(0, 1, 200)
def cauda(U, V, k=1, e=.0005): # espelhada: a ponta solta sai para a esquerda, longe da mão
    return cauda_(1 - U, V, k, e) * A3(-1, 1, 1)
def cauda_(U, V, k=1, e=.0005):
    I = lambda A: np.interp(U, tw, A); t = ss(.25, 1, U) * 1.05; hh = mix(.0445, .0300, ss(.1, .8, U)); s_ = (1 - 2 * V); dobra = .0010 * np.sin(s_ * 6 + U * 3) * ss(.15, .6, U); x, y, z = I(SP[:, 0]) + s_ * np.sin(t) * hh * .55, I(SP[:, 1]) + s_ * np.cos(t) * hh * mix(1, .75, U), I(SP[:, 2]) + s_ * np.sin(t) * hh * .8; gx, gz = np.gradient(SP[:, 0]), np.gradient(SP[:, 2]); l = np.hypot(gx, gz); nx, nz = I(-gz / l), I(gx / l); o = (dobra + e * k); return st(x + nx * o, y, z + nz * o)
Peca('bandagem', 'cauda', lambda U, V: cauda(U, V), (LT, .078), (18, 7), (6, 2), 'pano', LINHO); Peca('bandagem', 'cauda', lambda U, V: cauda(1 - U, V, -1), (LT, .078), (18, 7), (6, 2), 'pano', LINHO * .93)
for i in range(16): # fiapos na ponta e nas beiradas
    if i < 9: v = (i + .5) / 9; p = cauda(np.array([0.]), np.array([v]))[0]; q = p - cauda(np.array([.04]), np.array([v]))[0]; q /= np.linalg.norm(q); l = .006 + .007 * rn.random(); pts = [p - q * .002, p + q * l * .5 + A3(0, -.001, .001 * (i % 3 - 1)), p + q * l + A3(0, -.004 * rn.random() - .001, .003 * rn.normal())]
    else: uu = .2 + .1 * (i - 9); v = float(i % 2); p = cauda(np.array([1 - uu]), np.array([v]))[0]; pts = [p, p + A3(-.003, .002 - .006 * v, .001), p + A3(-.008, .003 - .008 * v, .003 * rn.normal())]
    f, L = tubo(pts, [.0006, .0003]); Peca('bandagem', 'fiapo', f, (.01, .004), (3, 3), None, 'pano', LINHO)
def naroda(a, y, r=.0536): return (math.sin(a) * r, y, math.cos(a) * r)
f, L = tubo([naroda(1.35 - .30 * t, .030 + .0035 * math.sin(t * PI), .0532 + .0012 * math.sin(t * PI)) for t in np.linspace(0, 1, 6)], .0008); Peca('bandagem', 'arame', f, (.05, .009), (8, 5), None, 'metal', A3(.55, .54, .52)); f, L = tubo([naroda(1.35 - .30 * t, .0295 - .0035 * math.sin(t * PI), .0532) for t in np.linspace(0, 1, 6)], .0008); Peca('bandagem', 'arame', f, (.05, .009), (8, 5), None, 'metal', A3(.55, .54, .52)); Peca('bandagem', 'rebite', disco(.0042, lambda r, x, y: .0022 * np.sqrt(np.clip(1 - r * r, 0, 1))), (.012, .012), (5, 5), None, 'metal', LATAO, giro(0, 1.37, 0, naroda(1.37, .0298, .0525)))
def voltas(U, V, k=7, h=.030, p=.0165): # U ao longo da fita, V na largura
    a = 2 * PI * U * k; y = (U * k * p - k * p / 2) + (.5 - V) * h; r = 1 + .05 * (U * k % 1) * 0 + .030 * (1 - V) + .010 * np.sin(a * 2 + V * 3) * .5 + .012 * np.exp(-((V - .04) / .05) ** 2); return st(np.sin(a) * r * .05, y, np.cos(a) * r * .05)
for i in range(7): Peca('enfaixe', 'faixa_braco', (lambda i: lambda U, V: voltas((U + i) / 7, V))(i), (.31, .030), (18, 4), None, 'pano', LINHO, roda=True)
# ================= bife: bisteca com osso em T. mordidas: 0, 1 e 2
CT = np.array([[-.105, .01], [-.098, .052], [-.066, .085], [-.02, .094], [.03, .084], [.072, .055], [.1, .012], [.094, -.03], [.064, -.052], [.034, -.056], [.012, -.082], [-.03, -.092], [-.07, -.066], [-.096, -.03]]); q, _ = spl(np.vstack([CT[-2:], CT, CT[:3]]), 1700); ang = np.unwrap(np.arctan2(q[:, 1], q[:, 0])); rr = np.hypot(q[:, 0], q[:, 1]); ok = (ang < ang[0] - 2 * PI + 3) | True; AA = np.linspace(-PI, PI, 721); w = np.arctan2(q[:, 1], q[:, 0]); o = np.argsort(w); RR = np.interp(AA, w[o], rr[o], period=2 * PI); RR = np.convolve(np.r_[RR[-9:-1], RR, RR[1:9]], np.ones(17) / 17, 'valid')
MORD = [[], [(-.020, -.090, .030), (.022, -.080, .024)], [(-.034, -.072, .036), (.016, -.064, .034), (.050, -.050, .021)]] # círculos da dentada
def raio(a, n):
    r = np.interp(a, AA, RR, period=2 * PI)
    for x, y, k in MORD[n]: c, s = np.cos(a), np.sin(a); b = x * c + y * s; d = b * b - (x * x + y * y - k * k); q = np.where((d > 0) & (b > 0), b - np.sqrt(np.maximum(d, 0)), 9); r = np.minimum(r, np.maximum(q, .01))
    return r
def osso(x, y): # travessa na beirada de trás, haste que vai afinando até o meio
    t = np.clip((x + .09) / .125, 0, 1); b = np.hypot(x - (-.09 + .125 * t), y + .002 + .010 * t ** 2) - mix(.0098, .0048, t); k = np.hypot(x + .0935 - .9 * np.maximum(np.abs(y - .006) - .02, 0) ** 1.4, np.maximum(np.abs(y - .006) - .040, 0)) - .0085; j = np.hypot(x + .078, (y - .001) * .85) - .0155; q = np.minimum(np.minimum(b, k), j); return q - .0022 * np.clip(1 - np.abs(b - k) / .012, 0, 1)
borda = lambda x, y: np.interp(np.arctan2(y, x), AA, RR, period=2 * PI) - np.hypot(x, y); gord = lambda x, y: .0035 + .0100 * ss(-.03, .05, y) + .0012 * ruido(x, y, .012, 3)
def alto(x, y, n=0): d = raio(np.arctan2(y, x), n) - np.hypot(x, y); o = osso(x, y); g = borda(x, y) - gord(x, y); return .0275 + .0075 * ss(0, .016, d) ** .6 + .0028 * np.sin(np.clip((y + .1) / .2, 0, 1) * PI) - .0022 * np.exp(-(g / .0022) ** 2) * (d > .004) - .0016 * np.exp(-(np.maximum(o, 0) / .0022) ** 2) + .0006 * ruido(x, y, .008, 4) + .0012 * ss(.001, -.003, o)
def tampo(n, k):
    def f(U, V): a, b = 2 * U - 1, 1 - 2 * V; x, y = a * np.sqrt(1 - b * b / 2), b * np.sqrt(1 - a * a / 2); rho = np.hypot(x, y); t = np.arctan2(y, x); r = raio(t, n) * rho; x, y = np.cos(t) * r, np.sin(t) * r; h = alto(x, y, n) if k > 0 else .0335 - alto(-x, y, n) * 1. ; return st(x, h, -y) if k > 0 else st(x, h, y)
    return f
def parede(n, a0=-PI, a1=PI): # a beirada, da quina de cima à de baixo
    def f(U, V): a = mix(a0, a1, U); r = raio(a, n) + .0030 * np.sin(V * PI); r0 = raio(a, n) * .9995; y = mix(alto(np.cos(a) * r0, np.sin(a) * r0, n), .0060, V); return st(np.cos(a) * r, y, -np.sin(a) * r)
    return f
def baixo(n):
    def f(U, V): a, b = 2 * U - 1, 1 - 2 * V; x, y = a * np.sqrt(1 - b * b / 2), b * np.sqrt(1 - a * a / 2); rho = np.hypot(x, y); t = np.arctan2(-y, x); r = raio(t, n) * rho; x, y = np.cos(t) * r, np.sin(t) * r; return st(x, .0060 - .0052 * ss(0, .016, raio(t, n) - r) ** .6, -y)
    return f
for n in range(3):
    m = 'bife' + ('_m%d' % n if n else ''); Peca(m, 'carne', tampo(n, 1), (.21, .19), (26, 26), (8, 8), 'pele', H('c08a5c'), var=n); Peca(m, 'carne_b', baixo(n), (.21, .19), (22, 22) if n else (14, 14), (6, 6), 'pele', H('c08a5c'), dens=.55, var=n); pedacos(3, m, 'beirada', parede(n), (.60, .026), (72, 4), (21, 1), 'pele', H('c08a5c'), igual=False, roda=True, var=n)
# ================= pintura
def costura(d, s, passo=.0052, w=.00055): # pontos de linha: d distância à linha, s ao longo
    k = (s / passo) % 1; m = ss(w * 1.5, w * .7, np.abs(d)) * ss(.06, .16, k) * ss(.94, .84, k); return m, m * .0006 * np.sin(np.clip(k, 0, 1) * PI) ** .5 - .0003 * ss(.0018, .0004, np.abs(d))
def couro(u, v, cor, tam=.17, usado=.5):
    c, n, r = foto('fabric_leather_02', u, v, tam, (.42, .98)); g = c.mean(-1, keepdims=True); c = g + (c - g) * .5; c2, n2, r2 = foto('brown_leather', u, v, tam * .8); m = ruido(u, v, .010, 1)[..., None]; return cor * c ** 1.15 * (.6 + .4 * c2) * (1 + .10 * m), n * .9 + n2 * .7, np.clip(.50 + (r - .5) * .5 - .05 * m[..., 0], .3, .8)
def metal(u, v, cor, suj=.5): a = ruido(u, v, .0035, 2); b = ruido(u, v, .0006, 6); c = ss(.1, 1.6, a) * suj; return cor * (1 - .55 * c)[..., None] * (1 + .05 * b)[..., None], st(0 * u, 0 * u), np.clip(.27 + .30 * c + .05 * b, .12, .8)
FT = lambda n, t: ImageFont.truetype(T + n + '.ttf', t)
def carimbo(w, h, px, desenha): im = Image.new('L', (int(w * px), int(h * px))); desenha(ImageDraw.Draw(im), im.size[0], im.size[1]); return np.asarray(im, float) / 255
def corda(u, v, cor, pas=.0052, k=3, fundo=.0009): # torcida: k pernas
    a = u / pas + v * 1.0; w = np.abs(((a * 1.) % 1) - .5) * 2; h = np.sqrt(np.clip(1 - w * w, 0, 1)); f = ruido(u * 1 + v * .004, v * .010 - u * 1.6, .0005, 5, 8); fi = np.sin((a * 7 + v * 9) * 2 * PI) * .5; c = cor * (.50 + .62 * h[..., None]) * (1 + .11 * f + .07 * fi)[..., None]; return c, h * fundo + .00007 * fi + .00006 * f, .88 + 0 * u
def pinta(tex, U, V, P, tam): # devolve cor linear, inclinação xy, altura em metros, brilho
    u, v = U * tam[0], V * tam[1]; z0 = np.zeros_like(u); n = st(z0, z0); h = z0.copy()
    if tex in ('frente', 'costas'): # lã de manta, listrada, com o sulco redondo
        x, y = P[..., 0], P[..., 1] - YC; c, n, r = foto('poly_wool_herringbone', x, -y, .15); g = c.mean(-1, keepdims=True) ** 1.3; fx = np.abs(y); q = lambda a, b: ss(a - .0009, a + .0009, fx + .0003 * ruido(x, y, .001, 7)) * ss(b + .0009, b - .0009, fx + .0003 * ruido(x, y, .001, 7)); cor = np.broadcast_to(H('a27b4c'), x.shape + (3,)).copy()
        for a, b, k in ((.030, .036, '5a2016'), (.039, .0405, 'e2cf9e'), (.0435, .0525, '7d2a1c'), (.0555, .057, 'e2cf9e'), (.060, .066, '5a2016'), (-1, .004, '6b4526')): m = q(a, b)[..., None]; cor = cor * (1 - m) + H(k) * m
        suj = ss(-.3, 2.2, ruido(x, y, .018, 8))[..., None] * .35 + .30 * ss(.082, .100, np.hypot(x / RX * .1, y / RY * .1))[..., None]; c3, n3, _ = foto('caban', x, -y, .22); cor = cor * (.25 + .75 * g) * (.5 + .5 * c3.mean(-1, keepdims=True)) * (1 - suj) * (1 + .07 * ruido(x, y, .0012, 9))[..., None]; return cor, n * 1.0 + n3 * .5, .00025 * ruido(x, y, .0016, 10), .93 + z0
    if tex == 'cinta': c, n, r = couro(u, v, COURO2 * 1.12); e = np.minimum(v, tam[1] - v) - .006; m, h = costura(e - .0045, u); c = c * (1 - .30 * ss(.004, 0, e))[..., None] * (1 + .5 * np.exp(-((e - .0012) / .0008) ** 2))[..., None]; c = c * (1 - m[..., None]) + H('d8b272') * m[..., None]; return c, n, h - .0004 * np.exp(-((e - .009) / .0006) ** 2), r + .2 * m
    if tex == 'alca': c, n, r = couro(u, v, COURO); k = np.abs(((v / tam[1]) * 2) % 1 - .5) * tam[1] / 2; e = tam[1] / 4 - k; m, h = costura(e - .0025, u, .0045, .0004); c = c * (1 + .35 * np.exp(-((e - .0006) / .0006) ** 2))[..., None]; c = c * (1 - m[..., None]) + H('d8b272') * m[..., None]; return c, n, h, r
    if tex == 'presilha': c, n, r = couro(u, v, COURO); e = np.minimum(v, tam[1] - v); m, h = costura(e - .0028, u, .0045, .0004); c = c * (1 + .4 * np.exp(-((e - .0005) / .0006) ** 2))[..., None]; c = c * (1 - m[..., None]) + H('d8b272') * m[..., None]; return c, n, h, r
    if tex == 'medalha':
        x, y = P[..., 0], P[..., 1] - YC; c, n, r = couro(x, y, COURO * 1.15); R = np.hypot(x, y); a = np.arctan2(y, x); m, h = costura(R - .0305, a * .0305, .0048, .0005); c = c * (1 - m[..., None]) + H('e0bc7c') * m[..., None]; h = h - .0007 * np.exp(-((R - .0275) / .0005) ** 2) - .0006 * np.exp(-((R - .0205) / .0005) ** 2); t = np.cos(a * 16) * .5 + .5; k = ss(.0210, .0222, R) * ss(.0268, .0256, R); h = h - .0006 * k * ss(.45, .7, t); c = c * (1 - .45 * k * ss(.45, .7, t) - .3 * np.exp(-((R - .0200) / .0012) ** 2) + .45 * np.exp(-((R - .0343) / .0006) ** 2))[..., None]; return c, n, h, r
    if tex == 'estrela':
        x, y = P[..., 0], P[..., 1] - YC; R = np.hypot(x, y); a = np.arctan2(x, y); k = PI / 5; b = np.abs((a + k) % (2 * k) - k); X, Y = R * np.cos(b), R * np.sin(b); ro, ri = .0135, .0056; A = (ri * math.sin(k), ri * math.cos(k)); nx, ny = A[0], ro - A[1]; l = math.hypot(nx, ny); d = ((ro - X) * nx - Y * ny) / l; c, n, r = metal(x, y, A3(.66, .62, .54), .5); h = .0019 * ss(-.0002, .0052, d) + .0003 * ss(-.0004, .0002, d); fo = ss(.0002, -.0006, d) * ss(.0163, .0155, R); gr = .00012 * np.sin(x * 5200) * np.sin(y * 5200) * fo; h = h + gr + .0005 * np.exp(-((R - .0165) / .0006) ** 2); return c * (1 - .62 * fo)[..., None], n, h, r + .22 * fo
    if tex == 'gargalo': c, n, r = metal(u, v, PELTRE, .35); return c * (1 - .35 * np.exp(-((v - .0055) / .0012) ** 2) - .25 * ss(.022, .034, v))[..., None], n, .00006 * np.sin(v * 9000) * ss(.006, .009, v) * ss(.022, .018, v), r
    if tex == 'boca': R = np.hypot(P[..., 0], P[..., 2]); k = ss(.0145, .0120, R); return PELTRE * (.8 - .77 * k)[..., None], n, h, .4 + .4 * k
    if tex == 'tampa': c, n, r = metal(u, v, LATAO, .8); k = (.5 + .5 * np.cos(U * 2 * PI * 22)) * ss(.18, .26, V) * ss(.68, .60, V); return c * (1 - .5 * ss(.35, 0, k) * ss(.18, .26, V) * ss(.68, .60, V) - .3 * np.exp(-((V - .73) / .025) ** 2))[..., None], n, h, r
    if tex == 'tampa_topo': x, y = P[..., 0], P[..., 2]; R = np.hypot(x, y); c, n, r = metal(x, y, LATAO, .6); g = np.exp(-((R - .0095) / .0004) ** 2); return c * (1 - .4 * g)[..., None], n, -.0005 * g + .00005 * np.sin(R * 7000), r
    if tex == 'rolha': a = ruido(u, v, .0008, 12); b = ss(1.1, 1.8, ruido(u, v, .0011, 13)); return H('b98a58') * (1 + .12 * a - .55 * b)[..., None], n, -.0003 * b, .9 + z0
    if tex == 'arame': c, n, r = metal(u, v, A3(.5, .5, .5), .5); return c * 1.5, n, h, r
    if tex == 'rebite': R = np.hypot(2 * U - 1, 2 * V - 1); c, n, r = metal(u, v, A3(.5, .5, .5), .5); return c * (1.55 - .6 * ss(.7, 1, R))[..., None], n, h, r
    if tex.startswith('banana'): # papel encerado, com o rótulo impresso
        k = int(tex[-1]); px = 9000; w, hh = tam; f = ruido(u, v, .010, 20 + k); g = ruido(u, v * .35, .0007, 23 + k); dob = np.abs(ruido(u, v, .006, 26 + k)); vin = ss(.10, .0, dob) * ss(.2, 1.2, ruido(u, v, .012, 29 + k)); cor = PAPEL * (1 + .12 * f + .05 * g - .18 * vin)[..., None]
        def des(d, W, Hh):
            im = Image.new('L', (Hh, W)); q = ImageDraw.Draw(im); t = {0: 'DINAMITE', 1: 'PERIGO', 2: 'DINAMITE'}[k]; ft = FT('bevan', int(W * (.30 if k == 1 else .245))); b = q.textbbox((0, 0), t, font=ft); q.text(((Hh - b[2] - b[0]) / 2, W * .5 - (b[3] + b[1]) / 2), t, 255, font=ft); q.rectangle((Hh * .10, W * .285, Hh * .90, W * .300), 255); q.rectangle((Hh * .10, W * .70, Hh * .90, W * .715), 255); f2 = FT('serifa-700', int(W * .085)); t2 = 'NITROGLICERINA · 40%' if k != 1 else 'EXPLOSIVO · LONGE DO FOGO'; b = q.textbbox((0, 0), t2, font=f2); q.text(((Hh - b[2]) / 2, W * .745), t2, 255, font=f2); im = im.rotate(90, expand=True); d._image.paste(im.resize((W, Hh)))
        m = carimbo(w, hh, px, des); m = bil(m[..., None], np.clip(U, 0, .9999), np.clip(V, 0, .9999))[..., 0]; gas = ss(-1.5, -.2, ruido(u, v, .0016, 32 + k) + .5 * f) * .92; tinta = H('1c120e') if k != 1 else H('f0dcae'); m = (m * gas)[..., None]; cor = cor * (1 - m) + tinta * m; fx = ss(.0105, .0095, np.abs(v - .0205)) - ss(.0085, .0075, np.abs(v - .0205)) + ss(.0105, .0095, np.abs(v - hh + .0205)) - ss(.0085, .0075, np.abs(v - hh + .0205)); m = (np.clip(fx, 0, 1) * gas)[..., None]; cor = cor * (1 - m) + tinta * m
        em = ss(.0035, .0015, np.abs(((u - w * .97 + w / 2) % w) - w / 2)); pon = ss(.007, .001, np.minimum(v, hh - v)); cor = cor * (1 + .20 * pon)[..., None] + H('e0c8a0') * (.10 * pon + .07 * vin)[..., None]
        for yy in (.048, -.052): cor = cor * (1 - .48 * np.exp(-((np.abs(.1 - v - yy) - .0070) / .0016) ** 2) - .2 * np.exp(-((.1 - v - yy) / .010) ** 2))[..., None]
        return cor, n, -.0003 * vin + .0003 * em * ((u - w * .97) > 0) + .00012 * f + .00003 * g, np.clip(.43 - .05 * f + .12 * vin, .3, .8)
    if tex == 'ponta': x, y = 2 * U - 1, 1 - 2 * V; x, y = x * np.sqrt(1 - y * y / 2), y * np.sqrt(1 - x * x / 2); R = np.hypot(x, y); a = np.arctan2(y, x) + R * 1.1; w = (a / (2 * PI) * 9) % 1; d = ss(.85, 1, w) + ss(.06, 0, w); cor = mix(PAPEL, H('dcae86'), (ss(.55, .2, R) * .5 + .10)[..., None]) * (1 - .45 * d * ss(.1, .4, R) + .12 * w)[..., None]; fu = ss(.26, .20, R); return cor * (1 - .8 * fu)[..., None], n, .0012 * w * ss(.15, .4, R) - .001 * fu, .55 + z0
    if tex in ('pavio', 'pavio_grande'): # cordão trançado com um fio claro em hélice
        K = 4 if tex == 'pavio_grande' else 3; a = u / .0046 + V * 1.; b = u / .0046 - V * 1.; w = np.minimum(np.abs((a * K % 1) - .5), np.abs((b * K % 1) - .5)) * 2; q = ss(.0, .5, w); e = ((u / .0092 + V) % 1); m = ss(.10, .06, np.abs(e - .5)); cor = H('7c6a4e') * (.45 + .75 * q)[..., None] * (1 + .10 * ruido(u, v, .0006, 33))[..., None]; cor = cor * (1 - m[..., None]) + H('d9cba6') * (m * (.6 + .5 * q))[..., None]; fi = ss(.93, 1, U) if tex == 'pavio_grande' else z0; return cor * (1 - .7 * fi)[..., None], n, .0006 * q, .92 + z0
    if tex == 'fiapo': return np.broadcast_to(A3(.5, .5, .5), u.shape + (3,)) * (1 - .3 * U)[..., None], n, h, .9 + z0
    if tex == 'faixa': c, h, r = corda(u, (V * 3) % 1, CORDA); w = np.abs(((V * 3) % 1) - .5) * 2; return c * (1 - .55 * w ** 6)[..., None], n, h, r
    if tex == 'barbante': return (lambda q: (q[0], n, q[1], q[2]))(corda(u, V, CORDA))
    if tex in ('rolo', 'cauda', 'furo', 'topo', 'faixa_braco'):
        if tex == 'topo': # camadas enroladas
            r_ = V * .030; w = (r_ / .0021 + U) % 1; q = 1 - np.abs(w - .5) * 2; a = ruido(u, v, .0009, 34); return LINHO * (.52 + .5 * ss(0, .55, q) + .05 * a)[..., None], n, .0011 * ss(0, .6, q) + .0001 * a, .95 + z0
        c, n, r = foto('rough_linen', u, v, .17); g = c.mean(-1, keepdims=True) ** 1.6; c2, n2, _ = foto('hessian_380', u, v, .30); g2 = c2.mean(-1, keepdims=True); cor = LINHO * (.35 + .65 * g) * (.45 + .55 * g2); s = ruido(u, v, .020, 35); cor = cor * (1 - .10 * ss(.2, 2, s)[..., None] * (1 - H('c0a070'))) ; n = n * .9 + n2 * .9
        if tex == 'rolo':
            for y0, sg in ((.0165, 1), (-.0175, -1)): d = (.0485 - v - y0) * sg; cor = cor * (1 - .34 * np.exp(-(np.clip(-d, 0, 1) / .0016) ** 2) * (d < .0004))[..., None]; h = h + .0005 * np.exp(-((d - .0006) / .0006) ** 2)
            x = ((U + .5) % 1 - .5) * tam[0] - .0215; y = .0485 - v; b = .0009 * ruido(u, v, .0012, 36); cz = ss(.0006, -.0006, np.maximum(np.minimum(np.maximum(np.abs(x) - .0085, np.abs(y) - .0240), np.maximum(np.abs(x) - .0240, np.abs(y) - .0085)), -9) + b) * (.86 + .10 * np.clip(ruido(u, v, .003, 37), -1, 1)) * (.55 + .45 * np.clip(g[..., 0], 0, 1.2)); cor = cor * (1 - cz[..., None]) + H('a81c18') * (.5 + .5 * g) * cz[..., None]; fu = .0008 * np.sin(u * 230 + 2 * np.sin(v * 60)) * .25; h = h + fu
        if tex in ('cauda', 'faixa_braco'): e = np.minimum(v, tam[1] - v); cor = cor * (1 - .12 * ss(.003, 0, e) - .12 * ss(.04, 0, U))[..., None]; h = h + .0004 * np.exp(-((e - .0012) / .0007) ** 2)
        if tex == 'furo': cor = cor * (1 - .55 * np.sin(V * PI))[..., None]
        return cor, n, h, np.clip(.90 + (r - .5) * .1, .8, 1)
    if tex in ('carne', 'carne_b'):
        x, y = P[..., 0], -P[..., 2]; f1, f2, f3, f4 = ruido(x, y, .010, 40), ruido(x, y, .0032, 41), ruido(x, y, .0011, 42), ruido(x, y, .0005, 43); fib = ruido(x * .30 + y * .1, y, .0013, 44); o = osso(x, y) + .0003 * f2; d = borda(x, y); g = d - gord(x, y) - .0006 * f2
        cor = mix(H('5f3019'), H('8e5230'), np.clip(.5 + .30 * f1 + .22 * f2, 0, 1)[..., None]) * (1 + .12 * fib + .10 * f3)[..., None]; ve = np.abs(ruido(x + .004 * f1, y, .0062, 45) + .12 * f3); vm = ss(.13, .03, ve) * ss(-.4, .9, ruido(x, y, .016, 46)); cor = mix(cor, H('cf9c68') * (1 + .08 * f3)[..., None], (.62 * vm)[..., None]); h = .00045 * f2 + .00030 * fib + .00016 * f3 + .0004 * vm; rg = .44 + .07 * f2 - .05 * f1
        gd = ss(.0006, -.0006, g); cg = mix(H('e3b878'), H('c07c3c'), np.clip(.35 + .30 * f1 + .25 * f2 + .5 * ss(.006, 0, d), 0, 1)[..., None]) * (1 + .05 * f3)[..., None]; cor = mix(cor, cg, gd[..., None]); rg = mix(rg, .38, gd); h = h * (1 - .6 * gd); cor = cor * (1 - .40 * np.exp(-((g - .0008) / .0011) ** 2))[..., None]
        k = (x * .82 + y * .57) / .0235; w = np.abs((k % 1) - .5) * .0235; gm = ss(.0034 + .0006 * f2, .0018 + .0006 * f2, w) * ss(-1.9, -.6, f1) * ss(-.002, .006, d); cor = mix(cor, H('2c140b') * (1 + .25 * f3)[..., None], (.84 * gm)[..., None]); h = h - .0011 * gm; rg = rg + .16 * gm
        so = ss(.0005, -.0005, o); ce = ss(.0105, .0070, np.hypot((x + .078) * .9, y - .001) + .0008 * f2); co = mix(H('dcc59a') * (1 + .06 * f2 + .05 * f3 - .20 * ss(-.0035, 0, o))[..., None], H('7a4030') * (1 + .18 * f3)[..., None], ce[..., None]); co = mix(co, H('5a3320'), (.45 * gm)[..., None]); cor = mix(cor, co, so[..., None]); cor = cor * (1 - .55 * np.exp(-((o - .0010) / .0012) ** 2))[..., None]; rg = mix(rg, .55, so); h = h * (1 - so) + so * (.0003 - .0007 * ce + .0001 * f3)
        if tex == 'carne_b': cor = cor * .8
        pi = ss(1.9, 2.3, f4 + .5 * f3) * (1 - so); cor = cor * (1 - .7 * pi)[..., None]; return cor, n, h, np.clip(rg, .25, .85)
    if tex.startswith('beirada'): # lado de fora: gordura dourada em cima, carne embaixo; a dentada usa a cor do meio, por vértice
        u = u + int(tex[-1]) * .2; a = np.arctan2(-P[..., 2], P[..., 0]); x, y = np.cos(a) * np.interp(a, AA, RR), np.sin(a) * np.interp(a, AA, RR); f1, f2, f3 = ruido(u, v, .010, 47), ruido(u, v, .0030, 48), ruido(u, v, .001, 49); fib = ruido(u, v * .35, .0011, 50); t = ss(.004, .008, gord(x, y)); cor = mix(H('7a4426') * (1 + .16 * f2 + .12 * fib)[..., None], mix(H('dba866'), H('b06c32'), np.clip(.5 + .35 * f1 + .25 * f2, 0, 1)[..., None]), t[..., None]); ob = ss(.0008, -.0008, osso(x * .985, y * .985))[..., None]; cor = mix(cor, H('dcc59a') * (1 + .06 * f2)[..., None], ob); q = np.minimum(V, 1 - V); cor = cor * (1 - .25 * ss(.18, 0, q) + .06 * f3)[..., None]; return cor, n, .00022 * f2 + .00012 * fib, .42 + .06 * f2
    raise KeyError(tex)
# ---- retângulos no mapa: prateleiras, uma folha para cantil e bandagem e outra para dinamite e bife
FOLHA = lambda p: 0 if p.m.startswith(('cantil', 'bandagem', 'enfaixe')) else 1
TX = {}
for p in P_: TX.setdefault((FOLHA(p), p.tex), p)
def encaixa(fo, px, ordem):
    L = sorted([(k[1], max(6, int(round(p.tam[0] * px * p.dens))), max(6, int(round(p.tam[1] * px * p.dens)))) for k, p in TX.items() if k[0] == fo], key=ordem); m = 4; livres = [(m, m, N - m, N - m)]; R = {}
    for n, w, h in L: # recorte guilhotinado: menor sobra
        gir = False; best = None
        for i, (x, y, a, b) in enumerate(livres):
            for g in (0, 1):
                W, Hh = (h, w) if g else (w, h)
                if W + m <= a and Hh + m <= b: s = min(a - W, b - Hh); best = (s, i, g) if best is None or s < best[0] else best
        if best is None: return None
        _, i, g = best; x, y, a, b = livres.pop(i); W, Hh = (h, w) if g else (w, h); R[n] = (x, y, W, Hh, g); W += m; Hh += m; livres += [(x + W, y, a - W, Hh), (x, y + Hh, a, b - Hh)] if a - W < b - Hh else [(x + W, y, a - W, b), (x, y + Hh, W, b - Hh)]
    return R
RET = {}; 
for fo in (0, 1):
    best = (0, None)
    for ordem in (lambda q: -max(q[1:]), lambda q: -q[1] * q[2], lambda q: -min(q[1:]), lambda q: -q[2], lambda q: -q[1]):
        px = 4000
        while (r := encaixa(fo, px, ordem)) is None: px *= .985
        best = max(best, (px, r), key=lambda q: q[0])
    px, r = best; RET[fo] = r; print('folha', fo, 'pontos por metro', int(px), 'ocupado', round(sum(a[2] * a[3] for a in r.values()) / N / N, 2))
def quad(p, U, V): x, y, w, h, g = RET[FOLHA(p)][p.tex]; a, b = (1 - V, U) if g else (U, V); return (x + .5 + a * (w - 1)) / N, (y + .5 + b * (h - 1)) / N # girado: um quarto de volta
cams = {}; FAT = {}
for fo in (0, 1):
    C, NM, RG, OK = np.full((N, N, 3), .5), np.zeros((N, N, 2)), np.full((N, N), .8), np.zeros((N, N), bool)
    for t, (x, y, w, h, g) in RET[fo].items():
        p = TX[fo, t]; W, Hh = (h, w) if g else (w, h); s = 2; U, V = np.meshgrid((np.arange(W * s) + .5) / (W * s), (np.arange(Hh * s) + .5) / (Hh * s)); V_ = np.interp(V, np.linspace(0, 1, len(p.so)), p.so) if 0 else V; P = p.f(U, V); cor, n, al, rg = pinta(t, U, V, P, p.tam); dx, dy = p.tam[0] / (W * s), p.tam[1] / (Hh * s); gx, gy = np.gradient(al, axis=1) / dx, np.gradient(al, axis=0) / dy; n = np.stack([n[..., 0] - gx, n[..., 1] + gy], -1); med = lambda a: a.reshape(Hh, s, W, s, -1).mean((1, 3)); base = A3(.5, .5, .5) if t in ('arame', 'rebite', 'fiapo') else p.base; cor = np.broadcast_to(cor, U.shape + (3,)); fa = np.maximum(1, np.percentile(cor.reshape(-1, 3), 99.6, axis=0) / base * .5); FAT[fo, t] = fa; base = base * fa; cor = med(np.broadcast_to(cor, U.shape + (3,)) / base * .5); n = med(n); rg = med(np.broadcast_to(rg, U.shape))[..., 0]
        if g: cor, rg = np.rot90(cor, -1), np.rot90(rg, -1); n = np.rot90(n, -1); n = np.stack([n[..., 1], -n[..., 0]], -1) # a volta também gira o relevo
        C[y:y + h, x:x + w] = cor; NM[y:y + h, x:x + w] = n; RG[y:y + h, x:x + w] = rg; OK[y:y + h, x:x + w] = 1; est = (cor > 1).any(-1).mean(); (est > .02) and print('  estoura', t, round(est, 3))
    for _ in range(4): # sangra a beirada
        for d, e in ((1, 0), (-1, 0), (1, 1), (-1, 1)): k = np.roll(OK, d, e) & ~OK; [a.__setitem__(k, np.roll(a, d, e)[k]) for a in (C, NM, RG)]; OK |= k
    l = np.sqrt(1 + (NM ** 2).sum(-1))[..., None]; NM = NM / l; i = CAM0 + fo; q = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); cams['%da' % i], cams['%dn' % i], cams['%dr' % i] = q(L8(np.clip(C, 0, 1))), q(NM * .5 + .5), q(RG)
    if 'previa' in sys.argv: Image.fromarray(cams['%da' % i]).save('/tmp/s/pet%d_a.png' % fo); Image.fromarray(np.dstack([cams['%dn' % i], cams['%dr' % i]])).save('/tmp/s/pet%d_n.png' % fo)
np.savez_compressed(T + 'camadas_petrechos.npz', **cams)
# ---- malhas, com a sombra de contato por vértice
def malha_(p, r):
    nu, nv = r; us, vs = np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)
    if p.tex == 'faixa' and nv == 12: vs = np.sort(np.concatenate([(np.array([0, .18, .5, .82]) + k) / 3 for k in range(3)] + [[1]]))
    if p.so is not None and nv > 1: vs = np.unique(np.concatenate([p.so, np.linspace(0, 1, max(2, nv - len(p.so) + 2))])); vs = vs[np.concatenate([[True], np.diff(vs) > .004])]; vs[-1] = 1
    if p.tex.startswith('banana') and nv == 3: vs = np.array([0, .035, .965, 1])
    U, V = np.meshgrid(us, vs); P = p.f(U, V); Nn = normais(p.f, U, V, p.roda)
    if p.M is not None: P = P @ p.M[:, :3].T + p.M[:, 3]; Nn = Nn @ p.M[:, :3].T
    if p.var and p.tex.startswith('carne'): # mordido: a pintura continua no lugar, só a beirada recua
        x, y = P[..., 0], P[..., 2] * (-1 if p.tex == 'carne' else 1); R = np.interp(np.arctan2(-P[..., 2], x), AA, RR, period=2 * PI); x, y = np.clip(x / R, -1, 1), np.clip(y / R, -1, 1); q = lambda a, b: .5 * np.sqrt(np.maximum(2 + a * a - b * b + 2 * math.sqrt(2) * a, 0)) - .5 * np.sqrt(np.maximum(2 + a * a - b * b - 2 * math.sqrt(2) * a, 0)); U, V = np.clip((q(x, y) + 1) / 2, 0, 1), np.clip((1 - q(y, x)) / 2, 0, 1)
    a, b = quad(p, U, V); I = np.arange(P.shape[0] * P.shape[1]).reshape(P.shape[:2]); A, B, C, D = I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]; F = st(st(A, D, C), st(A, C, B)).transpose(1, 0, 3, 2).reshape(-1, 3);  P = P.reshape(-1, 3); q = P[F]; ar = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1); F = F[ar > 1e-10]; co = np.ones((len(P), 3)) * p.base * FAT[FOLHA(p), p.tex]
    if p.tex.startswith('beirada') and p.var: an = np.arctan2(-P[:, 2], P[:, 0]); k = ss(.001, .004, np.interp(an, AA, RR, period=2 * PI) - raio(an, p.var))[:, None]; co = mix(co, A3(1., .74, .74) * FAT[1, p.tex], k)
    return P, Nn.reshape(-1, 3), st(a, b).reshape(-1, 2), F, co
dirs = rn.standard_normal((40, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; B = Bin(); nomes = list(dict.fromkeys(p.m for p in P_))
for m in nomes:
    for lod in (0, 1):
        if lod and ('_m' in m or m.endswith('aberto') or m == 'enfaixe'): continue
        G = []; 
        for p in P_:
            r = p.res if not lod else p.res1
            if p.m == m and r: G.append((p, *malha_(p, r)))
        V, Fs, o = [], [], 0
        for g in G: V.append(g[1]); Fs.append(g[4] + o); o += len(g[1])
        V = np.concatenate(V); bv = BVHTree.FromPolygons(V.tolist(), np.concatenate(Fs).tolist()); nt = 0; jun = {}
        for p, P, Nn, uv, F_, co in G:
            oc = np.ones(len(P))
            for i in range(len(P)):
                n = Nn[i]; d = np.where((dirs @ n)[:, None] < 0, -dirs, dirs); s = 0; w = 0; c0 = Vector(P[i] + n * .0009)
                for k in d: c = float(k @ n); h = bv.ray_cast(c0, Vector(k), .05); w += c; s += c * (1 if h[0] is None else min(1, h[3] / .05) ** .7)
                oc[i] = s / w
            co = co * (.34 + .66 * oc[:, None] ** 1.1); f = F_.reshape(-1); k = jun.setdefault('alca' if p.tex == 'alca' else p.sup, []); k.append((P[f], Nn[f], co[f], uv[f])); nt += len(F_)
        for s, L in jun.items(): c = np.concatenate([q[2] for q in L]); B.grupo(m + ('_1' if lod else ''), s, np.concatenate([q[0] for q in L]), np.concatenate([q[1] for q in L]), np.column_stack([c, np.full(len(c), 255 - 20 * SUP['couro' if s == 'alca' else s])]), np.concatenate([q[3] for q in L]), CAM0 + FOLHA(G[0][0]))
        print(m, 'perto' if not lod else 'longe', nt, 'triângulos', V.min(0).round(3), V.max(0).round(3))
B.grava(RAIZ + '/assets/petrechos.bin')
