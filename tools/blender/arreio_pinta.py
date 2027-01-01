# Segunda parte do arreio: pinta couro, lã, prata, corda e lona no mapa aberto por arreio.py, assa a oclusão com o corpo do cavalo,
# espelha, dá os pesos dos ossos e as versões perto/longe. Uso: python arreio_pinta.py [previa] -> /tmp/w/c/arreio.npz e camadas_y.npz (camada 11)
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy; from mathutils import Vector, kdtree; from PIL import Image
import monta; from assa import malha, ativa
RAIZ = os.path.abspath(os.path.dirname(__file__) + '/../..'); T = '/tmp/w/c/'; A3 = lambda *v: np.array(v, float); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); N = 1024; rn = np.random.default_rng(8)
def le(f, m, g, esc=8000):
    b = open(f, 'rb').read(); l = int.from_bytes(b[:4], 'little'); h = next(h for h in json.loads(b[4:4 + l]) if h['m'] == m and h['g'] == g); o = 4 + l; q = lambda k, t, c: np.frombuffer(b, t, h['n'] * c, o + h[k]).reshape(-1, c).copy(); return q('p', np.int16, 3) / h.get('e', esc), q('si', np.uint8, 4), q('sw', np.uint8, 4)
CP, CI, CW = le(RAIZ + '/assets/cavalos.bin', 'cav_baio', 'corpo'); RP, RI, RW = le(T + 'cavalos_0030.bin', 'cav_baio', 'redea')
bpy.ops.wm.open_mainfile(filepath=T + 'arreio.blend'); ob = next(o for o in bpy.data.objects if o.type == 'MESH'); me = ob.data
nl, nv, np_ = len(me.loops), len(me.vertices), len(me.polygons); g = lambda d, k, n, t=float: (lambda a: (d.foreach_get(k, a), a)[1])(np.zeros(n, t)); me.calc_loop_triangles(); nt = len(me.loop_triangles)
tl, tv, tp = g(me.loop_triangles, 'loops', nt * 3, int), g(me.loop_triangles, 'vertices', nt * 3, int), g(me.loop_triangles, 'polygon_index', nt, int); UA, UM = (g(me.uv_layers[k].data, 'uv', nl * 2).reshape(-1, 2)[tl] for k in ('UVMap', 'metro'))
P = g(me.vertices, 'co', nv * 3).reshape(-1, 3); NN = g(me.corner_normals, 'vector', nl * 3).reshape(-1, 3)[tl]; BO, LO = (g(me.attributes[k].data, 'value', nv)[tv] for k in ('borda', 'longo')); ZO, PE = (g(me.attributes[k].data, 'value', np_, int)[tp] for k in ('zona', 'peca'))
# componentes: cada peça solta tem número próprio (muda o tom e decide o espelho)
comp = np.arange(nv); ed = g(me.edges, 'vertices', len(me.edges) * 2, int).reshape(-1, 2)
while True:
    m = np.minimum(comp[ed[:, 0]], comp[ed[:, 1]]); a = comp.copy(); np.minimum.at(comp, ed[:, 0], m); np.minimum.at(comp, ed[:, 1], m)
    if (a == comp).all(): break
_, comp = np.unique(comp, return_inverse=True); ct = comp[tv[::3]]; minx = np.full(comp.max() + 1, 9.); np.minimum.at(minx, comp, P[:, 0]); print('peças soltas', len(minx), 'inteiras (sem espelho)', (minx < -.008).sum())
# ---- leva os dados para o mapa
AT = np.zeros((N, N, 12), np.float32); M = np.zeros((N, N), bool); IN = np.zeros((N, N), bool); ID = np.full((N, N), -1); T3 = np.stack([UA[:, 0], 1 - UA[:, 1]], 1).reshape(-1, 3, 2) * N - .5; V3 = np.column_stack([UM, BO, LO, P[tv], NN, np.repeat(ZO, 3), np.repeat(ct, 3)]).reshape(-1, 3, 12)
for t, v in zip(T3, V3):
    x0, y0 = np.maximum(np.floor(t.min(0)).astype(int) - 2, 0); x1, y1 = np.minimum(np.ceil(t.max(0)).astype(int) + 3, N); gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); d = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (t[1, 1] - t[0, 1])
    if abs(d) < 1e-9: continue
    b = ((gx - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (gy - t[0, 1])) / d; c = ((t[1, 0] - t[0, 0]) * (gy - t[0, 1]) - (gx - t[0, 0]) * (t[1, 1] - t[0, 1])) / d; a = 1 - b - c; dentro = (a > -1e-4) & (b > -1e-4) & (c > -1e-4); h = np.sqrt(abs(d)); k = dentro | (np.minimum(a, np.minimum(b, c)) * h > -1.6) & ~IN[y0:y1, x0:x1]
    if k.any(): AT[gy[k], gx[k]] = a[k][:, None] * v[0] + b[k][:, None] * v[1] + c[k][:, None] * v[2]; M[gy[k], gx[k]] = 1; IN[gy[k], gx[k]] |= dentro[k]
MU, MV, B_, L_, X, Y, Z = (AT[..., i].astype(float) for i in range(7)); ZT = np.round(AT[..., 10]).astype(int) * M; CT = np.round(AT[..., 11]).astype(int); print('coberto', M.mean().round(3))
def bor(a, r): f = np.fft.fftfreq(N); q = np.exp(-2 * (np.pi * r) ** 2 * (f[:, None] ** 2 + f[None, :N // 2 + 1] ** 2)); return np.fft.irfft2(np.fft.rfft2(a) * q, (N, N))
def ru(r): a = bor(rn.standard_normal((N, N)), r); return a / a.std()
n1, n2, n4, n9 = ru(.7), ru(1.6), ru(4), ru(14); tom = rn.normal(0, 1, CT.max() + 1)[CT]
# grão do couro: células
def celulas(e):
    s = np.stack([MU / e + CT * 7.1, MV / e + CT * 3.3], -1); i = np.floor(s); f = s - i; d1 = np.full((N, N), 9.); d2 = d1.copy(); ha = lambda q, k: (np.sin(q[..., 0] * 127.1 + q[..., 1] * 311.7 + k * 74.7) * 43758.5453) % 1
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1): o = np.array([dx, dy]); q = i + o; p = o + np.stack([ha(q, 1), ha(q, 2)], -1) - f; d = np.sqrt((p ** 2).sum(-1)); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return np.clip((d2 - d1) * 1.6, 0, 1)
gr = celulas(.0062); gr2 = celulas(.021)
H = np.zeros((N, N)); C = np.full((N, N, 3), .5); R = np.full((N, N), .6) # altura em mm, cor (0,5 = neutra, vezes a cor da peça), brilho
def em(z, h=None, c=None, r=None):
    m = ZT == z
    if h is not None: H[m] = h[m]
    if c is not None: C[m] = (c if c.ndim == 3 else np.repeat(c[..., None], 3, 2))[m]
    if r is not None: R[m] = r[m]
sulco = lambda d, w: np.exp(-(d / w) ** 2)
# linha de costura a d0 da beirada, pontos de 6 mm
def costura(d0, per=.0065, w=.0013): q = (L_ / per) % 1; p = ss(.02, .2, q) * ss(.98, .8, q); return sulco(B_ - d0, w) * p, sulco(B_ - d0, w * 2.2)
co1, su1 = costura(.0075); co2, su2 = costura(.0115)
couro = .5 * (1 + .05 * n4 + .07 * n9 + .07 * tom) - .035 * (1 - gr) * .9; gasto = ss(.0045, .0, B_) # a beirada clareia de uso
# 1: couro liso, com vincos de uso
vin = np.clip(1 - abs(n9 * .8 + .35 * n4) * 3.2, 0, 1) ** 2
em(1, .16 * gr + .10 * gr2 - .22 * vin + .45 * ss(0, .006, B_) + .35 * co1 - .30 * su1, np.where((co1 > .35)[..., None], A3(.62, .52, .36), (couro * (1 - .22 * vin) * (1 - .30 * su1) + .16 * gasto)[..., None] * A3(1, .97, .92)), .50 - .05 * gr + .05 * n4 - .06 * gasto + .06 * vin)
# 2: couro trabalhado: beirada com dois sulcos, folhas em caracol na faixa e trançado de cesta no meio
e = .0165; i_, j_ = np.floor(MU / e + .5 * (np.floor(MV / (e / 2)) % 2)), np.floor(MV / (e / 2)); fx, fy = (MU / e + .5 * (j_ % 2)) % 1, (MV / (e / 2)) % 1; cesta = ss(0, .14, fx) * ss(1, .86, fx) * ss(0, .2, fy) * ss(1, .8, fy) * (.55 + .45 * np.sin(fx * np.pi)) * (1 - .30 * sulco(fy - .5, .10))
pa = .046; q = (L_ / pa) % 1; na = np.floor(L_ / pa); yy = (B_ - .0335) / .0125 * (1 - 2 * (na % 2)); xx = (q - .5) * pa / .0125; rr = np.hypot(xx, yy); an = np.arctan2(yy, xx); cara = np.sin(an * 1 - rr * 4.6 + 1.2); folha = ss(-.15, .5, cara) * ss(1.45, 1.1, rr) + sulco(rr, .28) * 1.2; folha = np.maximum(folha, ss(.35, .0, abs(yy - .8 * np.sin(xx * 1.7))) * ss(1.2, 1.6, rr) * .9); nerv = .35 * (np.sin(an * 9 + rr * 3) > .5)
faixa = ss(.0185, .0200, B_) * ss(.0485, .0470, B_); meio = ss(.0515, .0530, B_); larga = np.zeros(CT.max() + 1); np.maximum.at(larga, CT[M], B_[M]); lg = larga[CT]; faixa = faixa * (lg > .055); meio = np.where(lg > .055, meio, ss(.0165, .0180, B_)); fund = 1 - ss(.1, .5, folha)
sul = np.maximum(sulco(B_ - .0172, .0012), np.where(lg > .055, sulco(B_ - .0500, .0012), 0)); hz = .40 * ss(0, .006, B_) + faixa * (.55 * np.clip(folha, 0, 1) - .10 * nerv * folha - .45 - .10 * n1 * fund) + meio * (.50 * cesta - .30) - .55 * sul + .35 * co1 - .30 * su1 + .06 * gr
esc = 1 - .42 * faixa * fund - .34 * meio * (1 - cesta) - .5 * sul - .30 * su1
em(2, hz, np.where((co1 > .35)[..., None], A3(.62, .52, .36), np.clip(couro * esc + .13 * gasto + .05 * faixa * ss(.6, 1, folha) + .05 * meio * cesta, .03, 1)[..., None] * A3(1, .97, .92)), .46 + .16 * faixa * fund + .12 * meio * (1 - cesta) + .03 * n4)
# 3: manta de lã tecida: faixas acompanhando a barra e losangos no miolo
fio = .5 + .5 * np.sin(MV / .0052 * 2 * np.pi + .6 * np.sin(MU / .030)); nos = .5 + .5 * np.sin(MU / .0068 * 2 * np.pi + np.floor(MV / .0052) * np.pi); la = .55 * fio + .45 * nos * fio
def px(x, e): return np.floor(x / e + .5) * e # o desenho anda em degraus, como no tear
b, l = px(B_, .0052), px(L_, .0068); VERM, PRETO, CREME, AZUL, OCRE = A3(.235, .022, .016), A3(.016, .014, .016), A3(.56, .47, .33), A3(.026, .060, .105), A3(.40, .185, .035); K = np.zeros((N, N, 3)) + VERM
zz = px(abs((l / .062) % 1 - .5) * .062, .0052); u_, v_ = px(MU, .0068), px(MV, .0052); lo = abs((u_ / .110) % 1 - .5) * .110 + abs((v_ / .088) % 1 - .5) * .088
for d, c in ((.036, CREME), (.030, AZUL), (.018, OCRE), (.010, PRETO)): K[lo < d] = c
for a_, b_, c in ((0, .013, PRETO), (.013, .021, CREME), (.021, .029, VERM), (.029, .064, CREME), (.064, .070, PRETO), (.070, .078, OCRE), (.078, .084, PRETO)): K[(b >= a_ - .001) & (b < b_ - .001)] = c
m = (b >= .028) & (b < .063); K[m & (b - .029 < zz)] = AZUL; K[m & (abs(b - .029 - zz) < .004)] = PRETO
em(3, .62 * la + .18 * n2, np.clip(K * (.62 + .50 * la + .10 * n2 + .08 * n9)[..., None], 0, 1), .88 + .03 * n2)
# 4: correias: vinco e costura nos dois lados, furos onde a fivela prende
em(4, .30 * ss(0, .0032, B_) + .10 * gr - .30 * sulco(B_ - .0042, .0011) + .22 * costura(.0042, .006, .0011)[0], np.clip(couro * (1 - .35 * sulco(B_ - .0042, .0016)) + .13 * ss(.0028, 0, B_), .03, 1)[..., None] * A3(1, .97, .92), .48 + .05 * n4 - .05 * gasto)
# 5: prata gravada: raios e riscos finos, escura nos vincos
ris = .5 + .5 * np.sin(np.arctan2(MV, MU) * 1 + MU / .0024 * 2 * np.pi); em(5, .10 * n2 + .05 * ris, np.clip(.5 * (1 - .16 * np.clip(-n4, 0, 2) - .10 * np.clip(n9, 0, 2)) + .03 * n1, .1, 1), np.clip(.24 + .05 * n4 + .05 * np.clip(n9, 0, 2), .14, .5))
# 6: corda torcida
tr = (MV / .0125 + MU / .0125) % 1; gomo = np.sin(tr * np.pi) ** .7; fi = .5 + .5 * np.sin((MV / .0019 - MU / .0042) * 2 * np.pi); em(6, 1.15 * gomo + .14 * fi + .1 * n1, np.clip(.5 * (.34 + .72 * gomo) * (.86 + .2 * fi) * (1 + .07 * n2 + .05 * n9), .03, 1)[..., None] * A3(1, .96, .88), .86 + 0 * n1)
# 7: madeira; 8: lona; 9: couro cru trançado
ve = np.sin((MU * 260 + n9 * 1.3 + n4 * .25)); em(7, .18 * ve + .08 * n2, .5 * (1 + .20 * ve + .12 * n9 + .04 * n1), .52 + .06 * n4)
tx = .5 + .5 * np.sin(MU / .0040 * 2 * np.pi) * np.sin(MV / .0040 * 2 * np.pi); dob = bor(ru(9), 5); dob /= dob.std(); em(8, .22 * tx + .30 * dob + .3 * n9, np.clip(.5 * (.84 + .2 * tx + .09 * n9 + .07 * dob - .12 * np.clip(-dob, 0, 2)), .05, 1), .90 + 0 * n1)
tz = np.sin(MU / .011 * 2 * np.pi) * np.sin(MV / .0075 * 2 * np.pi); em(9, .8 * abs(tz) ** .7 + .05 * n1, np.clip(.5 * (.45 + .65 * abs(tz) ** .5) * (1 + .05 * n9), .03, 1)[..., None] * A3(1, .97, .9), .55 + 0 * n1)
# poeira da estrada sobe de baixo e entra nos vãos
po = np.clip(ss(1.25, .80, Y) * .35 + .10 * n9 + .07, 0, .5) * (.5 + .5 * ss(.3, -.3, H)); m = (ZT != 5) & (ZT != 3) & M; C[m] = (C * (1 - po[..., None]) + A3(.62, .47, .31) * po[..., None])[m]; R = np.clip(R + po * .5, 0, 1)
# ---- oclusão assada: o cavalo, o outro lado e a própria peça fazem sombra
if 1:
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 24; S.render.bake.margin = 4; S.world = bpy.data.worlds.new('w'); S.world.light_settings.distance = .22
    cv = malha('corpo', CP, np.arange(len(CP)).reshape(-1, 3), None, 0); V2 = P * A3(-1, 1, 1); F2 = [list(p.vertices)[::-1] for p in me.polygons]; cheia = minx[comp] < -.008; F2 = [f for f in F2 if not cheia[f[0]]]; malha('outro', V2, F2, None, 0)
    mt = bpy.data.materials.new('ao'); mt.use_nodes = True; nn = mt.node_tree.nodes; im = bpy.data.images.new('ao', N, N, float_buffer=True); te = nn.new('ShaderNodeTexImage'); te.image = im; nn.active = te; me.materials.clear(); me.materials.append(mt); me.uv_layers.active = me.uv_layers['UVMap']; me.uv_layers['UVMap'].active_render = True; ativa(ob); bpy.ops.object.bake(type='AO')
    ao = np.array(im.pixels[:], np.float32).reshape(N, N, 4)[::-1, :, 0].astype(float); ao = np.where(M, np.clip(ao, 0, 1), 1); ao = np.clip(bor(ao, 1.1), 0, 1)
C *= (.30 + .70 * ao ** .9)[..., None]
def normal(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = 1 / np.sqrt(1 + gx * gx + gy * gy); return np.stack([-gx * z * .5 + .5, gy * z * .5 + .5], -1)
# fora das peças repete a beirada, para a redução da textura não puxar fundo
def dilata(a, m, n=10):
    a = a.copy(); m = m.copy()
    for _ in range(n):
        s = np.zeros_like(a); c_ = np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): mm = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * mm[..., None]; c_ += mm
        k = ~m & (c_ > 0); a[k] = s[k] / c_[k][:, None]; m |= k
    return a, m
H2, _ = dilata(H[..., None], M); nr = normal(H2[..., 0], .42); D, m2 = dilata(np.dstack([C, R, nr]), M); D[~m2] = A3(.5, .5, .5, .6, .5, .5)
np.savez_compressed(T + 'camadas_y.npz', **{'11a': (np.clip(monta.L8(np.clip(D[..., :3], 0, 1)), 0, 1) * 255 + .5).astype(np.uint8), '11n': (np.clip(D[..., 4:6], 0, 1) * 255 + .5).astype(np.uint8), '11r': (np.clip(D[..., 3], .05, 1) * 255 + .5).astype(np.uint8)})
# ---- pesos, espelho e versões
CO = {'baio': {1: (.120, .050, .021), 2: (.150, .062, .025), 4: (.095, .040, .018), 9: (.30, .185, .085)}, 'preto': {1: (.034, .025, .021), 2: (.042, .030, .024), 4: (.028, .021, .018), 9: (.085, .060, .040)}, 'branco': {1: (.225, .092, .034), 2: (.27, .112, .040), 4: (.165, .066, .026), 9: (.36, .235, .115)}, 'pampa': {1: (.33, .155, .062), 2: (.37, .178, .070), 4: (.235, .102, .040), 9: (.40, .27, .13)}}
CO = {k: {3: {'baio': (.5, .5, .5), 'preto': (.47, .5, .56), 'branco': (.5, .5, .5), 'pampa': (.52, .5, .45)}[k], 5: (.70, .68, .63) if k != 'pampa' else (.78, .55, .22), 6: (.52, .38, .21), 7: (.26, .13, .055), 8: (.40, .345, .25), **v} for k, v in CO.items()}; SUP = {1: 4, 2: 4, 3: 5, 4: 4, 5: 1, 6: 5, 7: 3, 8: 5, 9: 4}
def arv(p): k = kdtree.KDTree(len(p)); [k.insert(Vector(v), i) for i, v in enumerate(p)]; k.balance(); return k
def junta_pesos(p, arvore, I, W): # média pelos vizinhos mais perto, para não dar degrau
    D_ = np.zeros((len(p), 24))
    for i, v in enumerate(p):
        for _, k, d in arvore.find_n(Vector(v), 6): np.add.at(D_[i], I[k], W[k] / 255. / (d + .004) ** 2)
    D_ /= D_.sum(1)[:, None]; i = np.argsort(-D_, 1)[:, :4]; w = np.take_along_axis(D_, i, 1); w = np.round(w / w.sum(1)[:, None] * 255).astype(int); w[:, 0] += 255 - w.sum(1); return i, w
AC, AR_ = arv(CP[::2]), arv(RP); out = {}
def monta_lado(p, n, u, zo, pe, inteira, k):
    fl = np.arange(len(p)).reshape(-1, 3)[~inteira][:, ::-1].reshape(-1); p2 = np.concatenate([p, p[fl] * A3(-1, 1, 1)]); n2 = np.concatenate([n, n[fl] * A3(-1, 1, 1)]); u2 = np.concatenate([u, u[fl]]); z3 = np.repeat(zo, 3); z2 = np.concatenate([z3, z3[fl]]); p3 = np.repeat(pe, 3); e2 = np.concatenate([p3, p3[fl]])
    si, sw = monta.osso1(np.zeros(len(p2), int)); m = e2 == 2; si[m, 0] = 2
    for cod, ar, I, W in ((-1, AC, CI[::2], CW[::2]), (-2, AR_, RI, RW)):
        m = e2 == cod; q, iv = np.unique(np.round(p2[m], 4), axis=0, return_inverse=True); a, b = junta_pesos(q, ar, I, W); si[m], sw[m] = a[iv.reshape(-1)], b[iv.reshape(-1)]
    out.update({'p' + k: p2, 'n' + k: n2, 'u' + k: u2, 'al' + k: np.array([255 - 20 * SUP[int(z)] for z in z2], float), 'si' + k: si, 'sw' + k: sw}); [out.__setitem__('cor_' + c + k, np.array([CO[c][int(z)] for z in z2], float)) for c in CO]; print('lod', k, 'triângulos', len(p2) // 3)
U1 = np.stack([UA[:, 0], 1 - UA[:, 1]], 1); pz = P[tv]; rot = ZO * 100 + (PE + 2) * 10 + (minx[ct] < -.008)
def reduz(sel, razao): s = np.repeat(sel, 3); a, b, c, k = monta.simplifica(pz[s], NN[s], U1[s], rot[sel], razao); return a, b, c, k // 100, k // 10 % 10 - 2, k % 10 == 1
# as peças miúdas somem de longe; as grandes ficam com poucos triângulos
av = pz.reshape(-1, 3, 3); at_ = np.linalg.norm(np.cross(av[:, 1] - av[:, 0], av[:, 2] - av[:, 0]), axis=1) / 2; ac = np.bincount(ct, at_)
monta_lado(*reduz(np.ones(nt, bool), .62), '0'); monta_lado(*reduz(ac[ct] > .0042, .105), '1'); np.savez_compressed(T + 'arreio.npz', **out); print('pronto')
W_ = Image.new('RGB', (N * 2, N)); W_.paste(Image.fromarray((np.clip(monta.L8(np.clip(D[..., :3], 0, 1)), 0, 1) * 255).astype(np.uint8)), (0, 0)); W_.paste(Image.fromarray((np.dstack([D[..., 4:6], D[..., 3]]) * 255).astype(np.uint8)), (N, 0)); W_.save(T + 'arreio_tex.png')
