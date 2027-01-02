# ET da nave: corpo esculpido por campos de distância (massas que se fundem), malha reduzida, ossos, cor e sombra de contato por vértice. -> assets/et.bin
import numpy as np, json, struct, os, bpy
from skimage import measure
from scipy.ndimage import map_coordinates, gaussian_filter
H = .004; LO = np.array([-.62, -.01, -.26]); HI = np.array([.62, 1.66, .24]); SH = np.ceil((HI - LO) / H).astype(int) + 1
F = np.full(SH, .2, np.float32); PR = []
ax = [LO[i] + np.arange(SH[i]) * H for i in range(3)]
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def caixa(lo, hi): i0 = np.clip(((lo - LO) / H).astype(int) - 1, 0, SH - 1); i1 = np.clip(((hi - LO) / H).astype(int) + 2, 1, SH); return tuple(slice(a, b) for a, b in zip(i0, i1)), [ax[i][i0[i]:i1[i]] for i in range(3)]
def grade(e): return np.meshgrid(*e, indexing='ij', sparse=True)
def cone(a, b, ra, rb, osso, k=.02, sub=False, ach=(1, 1, 1)): # cápsula de raio variável
    a, b = np.array(a, float), np.array(b, float); m = max(ra, rb) + .16; s, e = caixa(np.minimum(a, b) - m, np.maximum(a, b) + m); X, Y, Z = grade(e); d = b - a; L = d @ d + 1e-12; px, py, pz = X - a[0], Y - a[1], Z - a[2]; t = np.clip((px * d[0] + py * d[1] + pz * d[2]) / L, 0, 1); q = np.sqrt(((px - t * d[0]) * ach[0]) ** 2 + ((py - t * d[1]) * ach[1]) ** 2 + ((pz - t * d[2]) * ach[2]) ** 2) - (ra + (rb - ra) * t); poe(s, q.astype(np.float32), k, sub); PR.append((osso, a, b, ra, rb)) if not sub else 0
def elip(c, r, osso, k=.03, sub=False, rx=0., ry=0., rz=0.):
    c, r = np.array(c, float), np.array(r, float); m = r.max() + .16; s, e = caixa(c - m, c + m); X, Y, Z = grade(e); X, Y, Z = np.broadcast_arrays(X - c[0], Y - c[1], Z - c[2])
    if rx: X, Y, Z = X, Y * np.cos(rx) + Z * np.sin(rx), -Y * np.sin(rx) + Z * np.cos(rx)
    if ry: X, Z = X * np.cos(ry) - Z * np.sin(ry), X * np.sin(ry) + Z * np.cos(ry)
    if rz: X, Y = X * np.cos(rz) + Y * np.sin(rz), -X * np.sin(rz) + Y * np.cos(rz)
    k0 = np.sqrt((X / r[0]) ** 2 + (Y / r[1]) ** 2 + (Z / r[2]) ** 2); k1 = np.sqrt((X / r[0] ** 2) ** 2 + (Y / r[1] ** 2) ** 2 + (Z / r[2] ** 2) ** 2); q = k0 * (k0 - 1) / (k1 + 1e-9); poe(s, q.astype(np.float32), k, sub)
    if not sub: PR.append((osso, c, c, r.min(), r.min()))
def poe(s, q, k, sub): F[s] = smax(F[s], -q, k) if sub else smin(F[s], q, k)
OM, CT, PU = np.array([.118, 1.185, .005]), np.array([.232, .945, .012]), np.array([.338, .715, -.012]); S = lambda p, s: np.array(p, float) * np.array([s, 1, 1])
# tronco: caixa funda, cintura fina, costelas e espinha marcadas
elip((0, .80, .006), (.088, .070, .066), 0, .04); elip((0, .90, .004), (.070, .12, .054), 1, .06); elip((0, 1.075, .004), (.108, .115, .078), 2, .05); elip((0, 1.17, .008), (.118, .05, .060), 2, .045); elip((0, .885, -.034), (.048, .060, .034), 1, .04)
for i in range(4):
    y = 1.125 - i * .030
    for s in (1, -1): cone((s * .022, y + .004, -.072 + i * .002), (s * .096, y + .014 - i * .004, -.018), .0065, .0055, 2, .012)
for i in range(13): y = .80 + i * .034; elip((0, y, np.interp(y, [.8, .9, 1.04, 1.12, 1.21], [.064, .050, .070, .074, .058])), (.008, .011, .009), 0 if y < .86 else 1 if y < 1.0 else 2, .014)
for s in (1, -1): cone((s * .014, 1.185, -.052), (s * .112, 1.205, -.010), .009, .010, 2, .018); elip((s * .060, 1.12, .062), (.040, .060, .014), 2, .03, rz=s * .3); elip((s * .060, .845, -.022), (.030, .018, .026), 0, .03)
# pescoço com tendões
cone((0, 1.19, .012), (0, 1.335, -.004), .034, .030, 3, .03)
for s in (1, -1): cone((s * .020, 1.195, -.030), (s * .034, 1.345, .004), .0075, .008, 3, .012)
# cabeça: crânio grande de dois lobos, testa alta, têmporas fundas, queixo miúdo
elip((0, 1.508, .018), (.118, .104, .136), 4, .05); 
for s in (1, -1): elip((s * .044, 1.545, .026), (.082, .078, .112), 4, .045); elip((s * .060, 1.445, -.040), (.052, .040, .060), 4, .04)
elip((0, 1.440, -.050), (.066, .070, .062), 4, .045); elip((0, 1.376, -.066), (.030, .030, .034), 4, .035); elip((0, 1.400, .0), (.050, .045, .060), 4, .04)
for s in (1, -1): # órbita funda em amêndoa, sobrancelha de osso e maçã do rosto
    elip((s * .057, 1.458, -.108), (.050, .030, .030), 4, .016, True, rz=s * .50, ry=s * -.42); cone((s * .012, 1.478, -.112), (s * .098, 1.512, -.064), .009, .008, 4, .022); cone((s * .030, 1.416, -.098), (s * .082, 1.440, -.050), .010, .009, 4, .026); elip((s * .007, 1.425, -.1135), (.0032, .0062, .010), 4, .004, True); elip((s * .106, 1.440, .014), (.010, .018, .012), 4, .012)
cone((0, 1.47, -.1135), (0, 1.428, -.1165), .007, .008, 4, .018); cone((-.019, 1.394, -.094), (.019, 1.394, -.094), .0030, .0030, 4, .004, True); cone((-.016, 1.3885, -.0935), (.016, 1.3885, -.0935), .0048, .0048, 4, .008)
for i in range(5): cone((-.05 + i * .025, 1.600 - abs(i - 2) * .006, -.040), (-.06 + i * .030, 1.60 - abs(i - 2) * .010, .09), .0045, .003, 4, .018)
# braços compridos e mãos de quatro dedos
DEDOS = [(-.55, .105, .0095), (-.12, .125, .0095), (.28, .112, .009)]
for s, o in ((1, 5), (-1, 8)):
    a, c, p = S(OM, s), S(CT, s), S(PU, s); elip(a, (.034, .034, .034), o, .03); cone(a, c, .026, .020, o, .025); elip(c, (.0235, .0245, .0235), o + 1, .02); cone(c, p, .0235, .0150, o + 1, .02); u = (p - c) / np.linalg.norm(p - c); l = np.cross(u, [0, 0, 1.]); l /= np.linalg.norm(l); w = np.cross(u, l)
    pm = p + u * .045; cone(p, pm, .017, .020, o + 2, .018, ach=(1, 1, 1))
    for an, L_, r_ in DEDOS: d = u * np.cos(an) + w * np.sin(an); b0 = pm + w * an * .030; b1 = b0 + d * L_ * .48; b2 = b1 + (d * .93 + l * s * -.34) * L_ * .52; cone(b0, b1, r_, r_ * .82, o + 2, .010); elip(b1, (r_ * .98,) * 3, o + 2, .006); cone(b1, b2, r_ * .82, r_ * .62, o + 2, .006); elip(b2, (r_ * .88,) * 3, o + 2, .006)
    d = (u * .55 - w * .75 - l * s * .35); d /= np.linalg.norm(d); b0 = p + u * .018 - w * .010; b1 = b0 + d * .045; b2 = b1 + (d * .7 + u * .7) * .040; cone(b0, b1, .010, .008, o + 2, .010); cone(b1, b2, .008, .0062, o + 2, .006); elip(b2, (.0080,) * 3, o + 2, .006)
# pernas finas, joelho saliente, pé de três dedos
for s, o in ((1, 11), (-1, 14)):
    a, c, p = np.array([s * .058, .765, .004]), np.array([s * .072, .425, -.012]), np.array([s * .078, .075, .022]); cone(a, c, .046, .027, o, .035); elip(c + [0, .004, -.010], (.026, .032, .024), o + 1, .02); cone(c, (a * 0 + [s * .077, .30, .012]), .028, .031, o + 1, .02); cone((s * .077, .30, .012), p, .030, .0165, o + 1, .02); elip(p, (.021, .022, .024), o + 2, .016); cone((s * .078, .060, .022), (s * .080, .030, .052), .018, .016, o + 2, .018)
    cone((s * .079, .048, .010), (s * .084, .026, -.062), .021, .017, o + 2, .02)
    for q, L_ in ((-.34, .060), (.02, .072), (.38, .060)): cone((s * .083 + q * .050, .022, -.058), (s * .083 + q * .050 + q * L_ * .5, .015, -.058 - L_), .0125, .0095, o + 2, .010)
Y = ax[1][None, :, None]; F[:] = smax(F, (.004 - Y).astype(np.float32), .006)
V, T, N_, _ = measure.marching_cubes(F, 0., spacing=(H,) * 3); V += LO; T = T[:, ::-1]; print('bruto', len(V), len(T))
# fica só o corpo (o maior pedaço)
me = bpy.data.meshes.new('e'); me.from_pydata(V.tolist(), [], T.tolist()); ob = bpy.data.objects.new('e', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
vg = ob.vertex_groups.new(name='w'); rosto = V[:, 1] > 1.36; mao = np.abs(V[:, 0]) > .31; [vg.add(np.nonzero(m)[0].tolist(), w, 'REPLACE') for m, w in ((~(rosto | mao), 1.), (rosto, .18), (mao, .6))]
mo = ob.modifiers.new('d', 'DECIMATE'); mo.ratio = 13000 / len(T); mo.vertex_group = 'w'; mo.vertex_group_factor = 1.2; mo.invert_vertex_group = False; bpy.ops.object.modifier_apply(modifier='d'); me = ob.data; me.calc_loop_triangles(); P = np.array([v.co[:] for v in me.vertices]); T = np.array([t.vertices[:] for t in me.loop_triangles])
amo = lambda A, Q, o=1: map_coordinates(A, ((Q - LO) / H).T, order=o, mode='nearest'); G = np.gradient(gaussian_filter(F, 1.)); N = np.stack([amo(g, P) for g in G], 1); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
if (np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]) * N[T[:, 0]]).sum() < 0: T = T[:, ::-1]
ao = np.ones(len(P)) # o campo perto da pele diz o quanto cada ponto está escondido
for d, k in ((.008, 1.1), (.018, .9), (.035, .8), (.07, .55)): ao -= k * np.clip(d - amo(F, P + N * d), 0, 1) / d * .30
ao = np.clip(ao, .12, 1); cu = np.clip((amo(gaussian_filter(F, 4.), P) - amo(F, P)) / .004, -1, 1)
BO = 17; W = np.zeros((len(P), BO))
for o, a, b, ra, rb in PR: d = b - a; t = np.clip(((P - a) @ d) / (d @ d + 1e-12), 0, 1); q = np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t); W[:, o] = np.maximum(W[:, o], np.exp(-np.clip(q + .006, 0, 9) / .0085))
# tronco: troca de osso macia, pela altura, sem puxar a pele
tr = np.argmax(W, 1) <= 3; y = P[:, 1]; ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)); a, b, c, d = ss(.83, .97, y), ss(.97, 1.12, y), ss(1.19, 1.27, y), ss(1.30, 1.37, y); Wt = np.zeros_like(W); Wt[:, 0] = 1 - a; Wt[:, 1] = a * (1 - b); Wt[:, 2] = b * (1 - c); Wt[:, 3] = c * (1 - d); Wt[:, 4] = d
fo = W[:, 5:].max(1); fo = np.clip(fo / (W[:, :5].max(1) + fo + 1e-9), 0, 1)[:, None]; W2 = W.copy(); W2[:, :5] = 0; W2 /= W2.sum(1)[:, None] + 1e-9; cab = W[:, 4] / (W.max(1) + 1e-9) > .98; Wt[cab] = np.eye(BO)[4]; W = Wt * (1 - fo) + W2 * fo
i4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, i4, 1); w4 = np.round(w4 / w4.sum(1)[:, None] * 255).astype(int); w4[:, 0] += 255 - w4.sum(1)
# olhos: cascas em amêndoa, pretas e molhadas (superfície própria)
ov, ot, on = [], [], []
for s in (1, -1):
    b = len(ov); n, m = 18, 14; c = np.array([s * .0555, 1.457, -.0925]); rz, ry = s * .50, s * -.42
    for i in range(m + 1):
        for j in range(n):
            f = i / m * np.pi / 2; a = j / n * 2 * np.pi; k = (abs(np.cos(a)) ** 1.35 * np.sign(np.cos(a)), np.sin(a)); x = .0505 * np.sin(f) * np.cos(a) * (1 - .10 * np.sin(a) * s * np.cos(a)); y = .0300 * np.sin(f) * np.sin(a) * (1 - .42 * abs(np.cos(a)) ** 2.2); z = -.0285 * np.cos(f); nn = np.array([x / .0505 ** 2, y / .030 ** 2, z / .0285 ** 2])
            def gira(v): x, y, z = v; x, y = x * np.cos(rz) - y * np.sin(rz), x * np.sin(rz) + y * np.cos(rz); x, z = x * np.cos(ry) + z * np.sin(ry), -x * np.sin(ry) + z * np.cos(ry); return np.array([x, y, z])
            ov.append(c + gira((x, y, z))); q = gira(nn); on.append(q / (np.linalg.norm(q) + 1e-9))
    for i in range(m):
        for j in range(n): a, b_, c_, d_ = b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j; ot += [[a, c_, b_], [a, d_, c_]]
ov, ot, on = map(np.array, (ov, ot, on)); fn = (np.cross(ov[ot[:, 1]] - ov[ot[:, 0]], ov[ot[:, 2]] - ov[ot[:, 0]]) * on[ot[:, 2]]).sum(1) < 0; ot[fn] = ot[fn][:, ::-1]
n0 = len(P); P = np.concatenate([P, ov]); N = np.concatenate([N, on]); T = np.concatenate([T, ot + n0]); z = len(ov); i4 = np.concatenate([i4, np.tile([4, 0, 0, 0], (z, 1))]); w4 = np.concatenate([w4, np.tile([255, 0, 0, 0], (z, 1))]); co = np.zeros((len(P), 4)); co[:n0, 0] = ao; co[:n0, 1] = cu * .5 + .5; co[n0:, 0] = 1; co[n0:, 2] = 1; co[:n0, 3] = 1
JT = [[-1, 0, .80, 0], [0, 0, .92, 0], [1, 0, 1.06, 0], [2, 0, 1.235, .010], [3, 0, 1.345, .0]]
for s in (1, -1): b = len(JT); JT += [[2, *S(OM, s)], [b, *S(CT, s)], [b + 1, *S(PU, s)]]
for s in (1, -1): b = len(JT); JT += [[0, s * .058, .765, .004], [b, s * .072, .425, -.012], [b + 1, s * .078, .075, .022]]
B = [np.round(P / 1.7 * 32767).astype('<i2'), np.round(np.pad(N, ((0, 0), (0, 1))) * 127).astype('i1'), np.round(np.clip(co, 0, 1) * 255).astype('u1'), i4.astype('u1'), w4.astype('u1'), T.reshape(-1).astype('<u2')]; o = 0; h = []
for a in B: h.append(o); o += (a.nbytes + 3) // 4 * 4
j = json.dumps(dict(n=len(P), ni=T.size, o=h, ossos=[[int(q[0]), *[round(float(x), 5) for x in q[1:]]] for q in JT])).encode(); j += b' ' * (-(4 + len(j)) % 4); f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/et.bin')
with open(f, 'wb') as g: g.write(struct.pack('<I', len(j)) + j); [g.write(a.tobytes() + b'\0' * (-a.nbytes % 4)) for a in B]
print('pontos', len(P), 'triângulos', len(T), os.path.getsize(f) // 1024, 'KB')
