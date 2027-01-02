# Lobo branco da caverna de gelo: corpo esculpido por campos de distância, igual ao ET (tools/et.py). Frente em -z. -> assets/lobo.bin
import numpy as np, json, struct, os, bpy
from skimage import measure
from scipy.ndimage import map_coordinates, gaussian_filter
H = .005; LO = np.array([-.24, -.01, -1.0]); HI = np.array([.24, 1.16, 1.0]); SH = np.ceil((HI - LO) / H).astype(int) + 1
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
S = (1, -1)
# tronco: peito fundo, barriga recolhida, garupa
elip((0, .665, -.22), (.118, .185, .235), 2, .06); elip((0, .69, .06), (.100, .140, .24), 1, .07); elip((0, .715, .33), (.100, .130, .17), 0, .06); elip((0, .815, -.24), (.055, .050, .17), 2, .05); elip((0, .585, -.33), (.075, .11, .10), 2, .05)
cone((0, .745, -.34), (0, .925, -.585), .118, .088, 3, .06); elip((0, .80, -.50), (.085, .10, .085), 3, .05) # pescoço com juba
# cabeça
elip((0, .965, -.655), (.074, .066, .095), 4, .03); cone((0, .950, -.72), (0, .925, -.875), .047, .030, 4, .035); elip((0, .962, -.735), (.032, .022, .05), 4, .03); elip((0, .934, -.902), (.021, .017, .016), 4, .010); cone((0, .902, -.68), (0, .884, -.850), .034, .019, 5, .014)
for s in S:
    elip((s * .052, .932, -.650), (.042, .050, .055), 4, .03); cone((s * .012, .998, -.735), (s * .060, 1.000, -.690), .011, .012, 4, .02); elip((s * .043, .975, -.747), (.017, .012, .014), 4, .010, True)
    cone((s * .048, 1.010, -.625), (s * .060, 1.118, -.612), .033, .006, 4, .016, ach=(1, 1, 1.5)); cone((s * .050, 1.035, -.655), (s * .060, 1.100, -.635), .016, .004, 4, .008, True)
    elip((s * .034, .9085, -.79), (.014, .0045, .085), 4, .006, True) # risco da boca
elip((0, .9075, -.885), (.040, .004, .03), 4, .005, True)
cone((0, .745, .47), (0, .62, .68), .045, .070, 6, .05); cone((0, .62, .68), (0, .40, .86), .072, .018, 7, .05)
for s, d, h in ((1, 8, 14), (-1, 11, 17)):
    cone((s * .085, .66, -.27), (s * .098, .43, -.19), .072, .043, d, .05); cone((s * .098, .43, -.19), (s * .100, .20, -.245), .040, .026, d + 1, .022); elip((s * .100, .205, -.248), (.027, .030, .028), d + 1, .015); cone((s * .100, .20, -.245), (s * .102, .055, -.255), .025, .025, d + 2, .018); elip((s * .102, .034, -.285), (.040, .030, .056), d + 2, .02)
    cone((s * .075, .70, .36), (s * .102, .43, .26), .105, .056, h, .055); cone((s * .102, .43, .26), (s * .096, .235, .455), .050, .025, h + 1, .025); elip((s * .096, .25, .465), (.022, .030, .026), h + 1, .015); cone((s * .096, .235, .455), (s * .098, .055, .405), .024, .024, h + 2, .018); elip((s * .098, .034, .375), (.038, .030, .054), h + 2, .02)
    for c, o in ((-.285, d + 2), (.375, h + 2)):
        for q in (-.024, -.008, .008, .024): elip((s * .10 + q, .024, c - .050 + abs(q) * .35), (.0095, .016, .020), o, .006)
Y = ax[1][None, :, None]; F[:] = smax(F, (.003 - Y).astype(np.float32), .006)
V, T, N_, _ = measure.marching_cubes(F, 0., spacing=(H,) * 3); V += LO; T = T[:, ::-1]
me = bpy.data.meshes.new('e'); me.from_pydata(V.tolist(), [], T.tolist()); ob = bpy.data.objects.new('e', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
vg = ob.vertex_groups.new(name='w'); ca = (V[:, 2] < -.58) & (V[:, 1] > .8); pe = V[:, 1] < .12; [vg.add(np.nonzero(m)[0].tolist(), w, 'REPLACE') for m, w in ((~(ca | pe), 1.), (ca, .15), (pe, .5))]
mo = ob.modifiers.new('d', 'DECIMATE'); mo.ratio = 8000 / len(T); mo.vertex_group = 'w'; mo.vertex_group_factor = 1.2; bpy.ops.object.modifier_apply(modifier='d'); me = ob.data; me.calc_loop_triangles(); P = np.array([v.co[:] for v in me.vertices]); T = np.array([t.vertices[:] for t in me.loop_triangles])
amo = lambda A, Q, o=1: map_coordinates(A, ((Q - LO) / H).T, order=o, mode='nearest'); G = np.gradient(gaussian_filter(F, 1.)); N = np.stack([amo(g, P) for g in G], 1); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
if (np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]) * N[T[:, 0]]).sum() < 0: T = T[:, ::-1]
ao = np.ones(len(P))
for d, k in ((.012, 1.), (.03, .9), (.06, .8), (.11, .6)): ao -= k * np.clip(d - amo(F, P + N * d), 0, 1) / d * .30
ao = np.clip(ao, .15, 1)
BO = 20; W = np.zeros((len(P), BO))
for o, a, b, ra, rb in PR: d = b - a; t = np.clip(((P - a) @ d) / (d @ d + 1e-12), 0, 1); q = np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t); W[:, o] = np.maximum(W[:, o], np.exp(-np.clip(q + .006, 0, 9) / .014))
for s in S: # perna de um lado não puxa a pele do outro
    m = P[:, 0] * s < -.012; W[m, (8 if s > 0 else 11):(11 if s > 0 else 14)] = 0; W[m, (14 if s > 0 else 17):(17 if s > 0 else 20)] = 0
W /= W.sum(1)[:, None]; E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); gr = np.bincount(E.ravel(), minlength=len(P))[:, None]; cab = (P[:, 2] < -.64) & (P[:, 1] > .86)
for _ in range(7): A = np.zeros_like(W); np.add.at(A, E[:, 0], W[E[:, 1]]); np.add.at(A, E[:, 1], W[E[:, 0]]); M = .5 * W + .5 * A / gr; M[cab] = W[cab]; W = M
i4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, i4, 1); w4 = np.round(w4 / w4.sum(1)[:, None] * 255).astype(int); w4[:, 0] += 255 - w4.sum(1)
ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)) # comprimento do pelo: curto no focinho e nas patas, comprido no pescoço e na cauda
pelo = .55 + .45 * ss(-.62, -.45, P[:, 2]) * ss(-.05, -.30, P[:, 2]) + .45 * ss(.45, .62, P[:, 2]); pelo = pelo * (.22 + .78 * ss(.12, .50, P[:, 1])); f = ss(-.60, -.76, P[:, 2]) * (P[:, 1] > .84); pelo = pelo * (1 - .86 * f); pelo[(P[:, 2] < -.888) & (P[:, 1] > .9)] = 0; pelo[(P[:, 1] > 1.06)] *= .5; pelo = np.clip(pelo, 0, 1)
# olhos e dentes: peças à parte (marca .5 dente, 1 olho)
ov, ot, on, om, ob_ = [], [], [], [], []
def bola(c, r, marca, osso, n=12, m=8):
    b = len(ov)
    for i in range(m + 1):
        for j in range(n): a, f = j / n * 2 * np.pi, i / m * np.pi; d = np.array([np.sin(f) * np.cos(a), np.cos(f), np.sin(f) * np.sin(a)]); ov.append(np.array(c) + d * r); on.append(d); om.append(marca); ob_.append(osso)
    for i in range(m):
        for j in range(n): k = (j + 1) % n; ot.extend([[b + i * n + j, b + i * n + k, b + (i + 1) * n + k], [b + i * n + j, b + (i + 1) * n + k, b + (i + 1) * n + j]])
def dente(c, h, r, osso, n=6):
    b = len(ov); c = np.array(c)
    for j in range(n): a = j / n * 2 * np.pi; d = np.array([np.cos(a), 0, np.sin(a)]); ov.append(c + d * r); on.append(d); om.append(.5); ob_.append(osso)
    ov.append(c + [0, h, -.002]); on.append(np.array([0, np.sign(h), 0.])); om.append(.5); ob_.append(osso); ot.extend([[b + j, b + (j + 1) % n, b + n] for j in range(n)])
for s in S:
    bola((s * .0415, .974, -.7415), .0125, 1, 4); dente((s * .021, .914, -.868), -.027, .0050, 4); dente((s * .017, .893, -.846), .024, .0045, 5)
    for i in range(5): dente((s * (.025 + i * .0018), .912, -.835 + i * .020), -.011, .0042, 4); dente((s * (.020 + i * .0018), .895, -.822 + i * .020), .010, .0040, 5)
for x in (-.009, -.003, .003, .009): dente((x, .914, -.882), -.010, .0030, 4); dente((x, .893, -.858), .009, .0028, 5)
ov, ot, on, om, ob_ = map(np.array, (ov, ot, on, om, ob_)); n0 = len(P); z = len(ov); P = np.concatenate([P, ov]); N = np.concatenate([N, on]); T = np.concatenate([T, ot + n0]); i4 = np.concatenate([i4, np.stack([ob_, ob_ * 0, ob_ * 0, ob_ * 0], 1)]); w4 = np.concatenate([w4, np.tile([255, 0, 0, 0], (z, 1))]); co = np.zeros((len(P), 4)); co[:n0, 0] = ao; co[n0:, 0] = 1; co[n0:, 2] = om; co[:n0, 1] = pelo; co[:, 3] = 1
JT = [[-1, 0, .72, .34], [0, 0, .74, .12], [1, 0, .74, -.14], [2, 0, .78, -.38], [3, 0, .93, -.60], [4, 0, .915, -.665], [0, 0, .745, .47], [6, 0, .62, .68]]
for s in S: b = len(JT); JT += [[2, s * .085, .66, -.27], [b, s * .098, .43, -.19], [b + 1, s * .100, .20, -.245]]
for s in S: b = len(JT); JT += [[0, s * .075, .68, .34], [b, s * .102, .43, .26], [b + 1, s * .096, .235, .455]]
B = [np.round(P / 1.7 * 32767).astype('<i2'), np.round(np.pad(N, ((0, 0), (0, 1))) * 127).astype('i1'), np.round(np.clip(co, 0, 1) * 255).astype('u1'), i4.astype('u1'), w4.astype('u1'), T.reshape(-1).astype('<u2')]; o = 0; h = []
for a in B: h.append(o); o += (a.nbytes + 3) // 4 * 4
j = json.dumps(dict(n=len(P), ni=T.size, o=h, ossos=[[int(q[0]), *[round(float(x), 5) for x in q[1:]]] for q in JT])).encode(); j += b' ' * (-(4 + len(j)) % 4); f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/lobo.bin')
with open(f, 'wb') as g: g.write(struct.pack('<I', len(j)) + j); [g.write(a.tobytes() + b'\0' * (-a.nbytes % 4)) for a in B]
print('pontos', len(P), 'triângulos', len(T), os.path.getsize(f) // 1024, 'KB')
