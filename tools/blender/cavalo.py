# Cavalo do jogo: malha e textura de foto do "Horse" (OpenGameArt, CC0), ajustada ao esqueleto e aos arreios que já existem, com crina e cauda de fios.
# Uso: python cavalo.py  -> assets/cavalos.bin e /tmp/w/c/camadas_cavalo.npz. Lê os arreios de /tmp/w/c/cavalos_0030.bin (modelo antigo).
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from PIL import Image, ImageFilter, ImageDraw
from assa import malha, modo, ativa, conserta; import monta
RAIZ = os.path.abspath(os.path.dirname(__file__) + '/../..'); T = '/tmp/w/c/'; VELHO = T + 'cavalos_0030.bin'; N = 1024; C0 = 6
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def le(f):
    b = open(f, 'rb').read(); l = int.from_bytes(b[:4], 'little'); G = {}
    for h in json.loads(b[4:4 + l]):
        o = 4 + l; n = h['n']; g = lambda k, t, c: np.frombuffer(b, t, n * c, o + h[k]).reshape(n, c).copy(); G.setdefault(h['m'], {})[h['g']] = dict(p=g('p', np.int16, 3) / h.get('e', 8000), nr=g('nr', np.int8, 4)[:, :3] / 127., c=g('c', np.uint8, 4), si=g('si', np.uint8, 4), sw=g('sw', np.uint8, 4), t=h['t'])
    return G
V = le(VELHO); base = V['cav_baio']
# ---- malha de origem no espaço do jogo (frente -z, y para cima)
K = .2045; A3 = lambda *v: np.array(v, float)
def origem(nome):
    o = bpy.data.objects[nome]; [o.modifiers.remove(m) for m in list(o.modifiers)]; W = np.array(o.matrix_world); me = o.data; P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]
    o.parent = None; o.matrix_world = __import__('mathutils').Matrix(); Q = np.stack([-P[:, 0], P[:, 2] + 5.0, P[:, 1]], 1) * K; Q[:, 2] += .03; return o, Q
def poeco(o, Q): o.data.vertices.foreach_set('co', np.asarray(Q, np.float32).reshape(-1)); o.data.update()
def co(o): P = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', P); return P.reshape(-1, 3)
def grupo(o, n): g = o.vertex_groups[n].index; return np.array([next((x.weight for x in v.groups if x.group == g), 0.) for v in o.data.vertices])
def calor(o, ossos): # pesos automáticos do Blender para uma lista de ossos [(nome, começo, fim)]
    o.vertex_groups.clear(); ar = bpy.data.armatures.new('a'); ao = bpy.data.objects.new('a', ar); bpy.context.scene.collection.objects.link(ao); ativa(ao); bpy.ops.object.mode_set(mode='EDIT')
    for n, a, b in ossos: e = ar.edit_bones.new(n); e.head, e.tail = Vector(a), Vector(b)
    bpy.ops.object.mode_set(mode='OBJECT'); [x.select_set(False) for x in bpy.context.view_layer.objects]; o.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); w = np.stack([grupo(o, n) for n, _, _ in ossos], 1); [o.modifiers.remove(m) for m in list(o.modifiers)]; o.parent = None; o.vertex_groups.clear(); bpy.data.objects.remove(ao); bpy.context.view_layer.update(); print('sem peso', (w.sum(1) < .01).sum()); w[w.sum(1) < .01, 0] = 1; return w / w.sum(1)[:, None]
def vizinhos(o): e = np.zeros(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', e); return e.reshape(-1, 2)
def suaviza(w, E, n, k=.5):
    g = np.bincount(E.reshape(-1), minlength=len(w)).astype(float)[:, None]
    for _ in range(n): s = np.zeros_like(w); np.add.at(s, E[:, 0], w[E[:, 1]]); np.add.at(s, E[:, 1], w[E[:, 0]]); w = w * (1 - k) + s / g * k
    return w
bpy.ops.wm.open_mainfile(filepath='/tmp/as/horse/r.blend'); o, Q = origem('Plane'); OL = [origem(n)[1] for n in ('Sphere', 'Sphere.002')]; OF = [list(p.vertices) for p in bpy.data.objects['Sphere'].data.polygons]
FC = [list(p.vertices) for p in o.data.polygons]; UV0 = np.zeros(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', UV0); GR = {n: grupo(o, n) for n in ('Bone.001_L', 'Bone.001_R')}
bpy.ops.wm.read_factory_settings(use_empty=True); o = malha('cavalo', Q, FC, None, 0, UV0); assert len(o.data.loops) * 2 == len(UV0)
for n, w in GR.items():
    g = o.vertex_groups.new(name=n); [g.add([int(i)], float(w[i]), 'REPLACE') for i in np.nonzero(w > .001)[0]]
poeco(o, Q); modo(o, 'SUBSURF', levels=1, render_levels=1, uv_smooth='PRESERVE_BOUNDARIES'); Q = co(o); orelha = np.maximum(grupo(o, 'Bone.001_L'), grupo(o, 'Bone.001_R')); E = vizinhos(o)
# ---- a boca: a ilha de UV de dentro encosta na de fora na linha dos lábios
me = o.data; nl = len(me.loops); U = np.zeros(nl * 2); me.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2); lv = np.zeros(nl, int); me.loops.foreach_get('vertex_index', lv); dl = (U[:, 0] < .2) & (U[:, 1] < .285) & (Q[lv][:, 2] < -1.25); dentro = np.zeros(len(Q), bool); dentro[lv[dl]] = 1; fora = np.zeros(len(Q), bool); fora[lv[~dl]] = 1; labio = dentro & fora; L = Q[labio]; c = L.mean(0); _, _, vt = np.linalg.svd(L[:, 1:] - c[1:]); dr = vt[0] * np.sign(-vt[0][1]); nb = A3(-dr[1], dr[0]); nb = nb * np.sign(nb[0]) # dr: para a ponta do focinho; nb: para cima
print('lábio', labio.sum(), 'centro', c.round(3), 'direção', dr.round(3), 'dentro', dentro.sum(), 'fundo', Q[dentro].min(0).round(3), Q[dentro].max(0).round(3))
if 'mede' in sys.argv:
    for g in ('manta', 'cilha', 'bar1', 'bar2', 'saia', 'cabecada', 'redea', 'estribo', 'sela', 'pito', 'corpo'): v = base[g]['p']; print(g, v.min(0).round(3), v.max(0).round(3))
    for z in np.arange(-.3, .35, .1): v = base['manta']['p']; s = abs(v[:, 2] - z) < .05; q = v[s]; m = abs(q[:, 0]) < .04; print('manta', round(z, 1), 'y meio', q[m].min(0)[1].round(3) if m.any() else '', 'largura', q.max(0)[0].round(3), 'y borda', q.min(0)[1].round(3))
    for z in np.arange(-.9, 1, .1): s = abs(Q[:, 2] - z) < .03; q = Q[s]; print('novo', round(z, 1), q.min(0).round(3), q.max(0).round(3))
    for nome, sel in (('frente', lambda q: q[:, 2] < .05), ('tras', lambda q: q[:, 2] > .2)):
        for y in np.arange(.03, 1.2, .08): s = (abs(Q[:, 1] - y) < .02) & (Q[:, 0] > .05) & sel(Q); q = Q[s]; print(nome, round(y, 2), 'x', ((q[:, 0].min() + q[:, 0].max()) / 2).round(3), 'z', ((q[:, 2].min() + q[:, 2].max()) / 2).round(3), 'larg', (q.max(0) - q.min(0)).round(3)) if s.any() else 0
    print('olhos', [x.mean(0).round(3) for x in OL], (OL[0].max(0) - OL[0].min(0)).round(3)); sys.exit()
# ---- deforma para o esqueleto do jogo: cada osso leva seu trecho, misturado pelos pesos
YT = lambda y: .86 + .80 * (y - .82); ZT = lambda z: -.5 + (z + .5) * .88
OS = [('tronco', (0, 1.25, .62), (0, 1.25, -.42), None), ('pes1', (0, 1.42, -.62), (0, 1.60, -.96), ((0, 1.345, -.60), (0, 1.665, -.80), .84, .84)), ('pes2', (0, 1.60, -.96), (0, 1.735, -1.27), ((0, 1.665, -.80), (0, 1.93, -.955), .86, .86)), ('cabeca', (0, 1.735, -1.27), (0, 1.24, -1.60), ((0, 1.93, -.955), (0, 1.608, -1.368), .90, .90))]
for s in (1, -1):
    f = lambda x, y, z: (x * s, y, z); n = 'ed'[s < 0]
    OS += [('fa' + n, f(.255, 1.095, -.50), f(.265, .535, -.395), (f(.186, 1.08, -.50), f(.168, .54, -.50), .86, .84)), ('fb' + n, f(.265, .535, -.395), f(.272, .225, -.332), (f(.168, .54, -.50), f(.163, .20, -.50), .86, .86)), ('fc' + n, f(.272, .225, -.332), f(.268, 0, -.35), (f(.163, .20, -.50), f(.16, 0, -.516), .70, .70)),
           ('ta' + n, f(.205, 1.17, .64), f(.203, .60, .665), (f(.172, 1.14, .505), f(.166, .58, .572), .84, .84)), ('tb' + n, f(.203, .60, .665), f(.203, .225, .58), (f(.166, .58, .572), f(.163, .20, .612), .84, .84)), ('tc' + n, f(.203, .225, .58), f(.202, 0, .475), (f(.163, .20, .612), f(.16, 0, .519), .68, .70))]
def leva_osso(P, a, b, t):
    if t is None: return np.stack([P[:, 0] * .80, YT(P[:, 1]), ZT(P[:, 2])], 1)
    a, b, a1, b1 = map(lambda v: A3(*v), (a, b, t[0], t[1])); d, d1 = (b - a)[1:], (b1 - a1)[1:]; L, L1 = np.hypot(*d), np.hypot(*d1); u, u1 = d / L, d1 / L1; v, v1 = A3(-u[1], u[0]), A3(-u1[1], u1[0]); q = P[:, 1:] - a[1:]; al, be = q @ u / L, q @ v; yz = a1[1:] + np.outer(al * L1, u1) + np.outer(be * t[3], v1); al = np.clip(al, -.5, 1.5); return np.column_stack([a1[0] + (b1[0] - a1[0]) * al + (P[:, 0] - a[0] - (b[0] - a[0]) * al) * t[2], yz])
w = suaviza(calor(o, [(n, a, b) for n, a, b, _ in OS]), E, 10); pr = sum(w[:, [i]] * leva_osso(Q, a, b, t) for i, (_, a, b, t) in enumerate(OS)); OL = [leva_osso(x, *OS[3][1:]) for x in OL]
poeco(o, pr); print('novo corpo', pr.min(0).round(3), pr.max(0).round(3)); cab = lambda v: leva_osso(A3(0, *v)[None], *OS[3][1:])[0]; LC, LP = cab(c[1:]), cab(c[1:] + dr * .1); print('boca', LC.round(3), LP.round(3)); print('orelhas', pr[(orelha > .5) & (pr[:, 0] > 0)].min(0).round(3), pr[(orelha > .5) & (pr[:, 0] > 0)].max(0).round(3))
# ---- malha de luz (lisa) e prévia
def material(tex):
    m = bpy.data.materials.new('k'); m.use_nodes = True; n = m.node_tree.nodes; b = [x for x in n if x.type == 'BSDF_PRINCIPLED'][0]; b.inputs['Roughness'].default_value = .55
    if tex: t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex); m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
    return m
def previa(objs, vistas, arq, r=(900, 760), am=10):
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = am; S.render.resolution_x, S.render.resolution_y = r; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .78, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7; l = bpy.data.lights.new('s', 'SUN'); l.energy = 3; lo = bpy.data.objects.new('s', l); S.collection.objects.link(lo); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector((.5, 1, -.35)).to_track_quat('Z', 'Y')
    c = bpy.data.cameras.new('c'); cm = bpy.data.objects.new('c', c); S.collection.objects.link(cm); S.camera = cm; c.type = 'ORTHO'; cm.rotation_mode = 'QUATERNION'; I = []
    for i, (alvo, de, e) in enumerate(vistas): d = Vector(de).normalized(); R = d.to_track_quat('Z', 'Y'); ri = Vector((0, 1, 0)).cross(d).normalized() if abs(d.y) < .98 else Vector((1, 0, 0)); up = d.cross(ri); from_m = __import__('mathutils').Matrix((ri, up, d)).transposed(); cm.rotation_quaternion = from_m.to_quaternion(); cm.location = Vector(alvo) + d * 12; c.ortho_scale = e; S.render.filepath = T + 'pv%d.png' % i; bpy.ops.render.render(write_still=True); I.append(Image.open(T + 'pv%d.png' % i).convert('RGB'))
    k = 2; W = Image.new('RGB', (r[0] * k, r[1] * ((len(I) + 1) // k)))
    for i, a in enumerate(I): W.paste(a, (i % k * r[0], i // k * r[1]))
    W.save(arq)
# ---- pesos do jogo: calor nos ossos do corpo, queixo, beiço e orelhas à mão
J = [(0, 0, 1.2, 0), (0, 0, .18, -.52), (1, 0, .56, -.42), (0, 0, .17, .76)]; X0 = .168
JP = {1: A3(0, 1.38, -.52), 2: A3(0, 1.94, -.94), 3: A3(0, 1.37, .76), 16: A3(0, 1.652, -1.185), 17: A3(0, 1.611, -1.362)}
GO = [(0, (0, 1.25, .62), (0, 1.25, -.35)), (1, (0, 1.40, -.60), (0, 1.90, -.90)), (2, (0, 1.93, -.96), (0, 1.63, -1.33)), (3, (0, 1.37, .78), (0, 1.32, .87))]
for k, s in ((4, 1), (7, -1)): GO += [(k, (X0 * s, 1.08, -.5), (X0 * s, .54, -.5)), (k + 1, (X0 * s, .54, -.5), (.163 * s, .20, -.5)), (k + 2, (.163 * s, .20, -.5), (.16 * s, .0, -.516))]
for k, s in ((10, 1), (13, -1)): GO += [(k, (.17 * s, 1.14, .52), (.166 * s, .58, .572)), (k + 1, (.166 * s, .58, .572), (.163 * s, .20, .612)), (k + 2, (.163 * s, .20, .612), (.16 * s, .0, .519))]
pr[:, 1] = np.where(pr[:, 1] < .03, pr[:, 1] * .25, pr[:, 1]); pr[:, 1] = np.maximum(pr[:, 1], .002); poeco(o, pr)
w = calor(o, [('o%d' % k, a, b) for k, a, b in GO]); w = suaviza(w, E, 8); G = np.zeros((len(pr), 24))
for i, (k, _, _) in enumerate(GO): G[:, k] += w[:, i]
# garupa e peito dividem com o tronco, para a pata puxar a pele sem dobrar
for k in (4, 7, 10, 13): t = ss(1.02, 1.30, pr[:, 1]) * .55; G[:, 0] += G[:, k] * t; G[:, k] *= 1 - t
dz = pr[:, 1:] - LC[1:]; ld = LP[1:] - LC[1:]; ld /= np.linalg.norm(ld); lu_ = A3(-ld[1], ld[0]); lu_ *= np.sign(lu_[0]); al, be = dz @ ld, dz @ lu_; cb = G[:, 2] > .5
atras = ss(-.02, -.14, al); qx = ss(-.20, -.07, al) * ss(.004 + .03 * atras, -.006 - .05 * atras, be) * cb; canto = al[labio].min() + .012; print('canto da boca', canto.round(3), 'ponta', al[labio].max().round(3))
def partes(sel): # componentes ligados
    r = np.where(sel, np.arange(len(pr)), -1); e = E[sel[E[:, 0]] & sel[E[:, 1]]]
    while True:
        m = np.minimum(r[e[:, 0]], r[e[:, 1]]); a = r.copy(); np.minimum.at(r, e[:, 0], m); np.minimum.at(r, e[:, 1], m)
        if (a == r).all(): return r
fr = cb & (al > canto); baixo = np.full(len(pr), np.nan)
for lado in (fora & ~labio, dentro & ~labio):
    c_ = partes(fr & lado); ids, ct = np.unique(c_[c_ >= 0], return_counts=True); ids = ids[np.argsort(-ct)][:6]; print('partes', [(int((c_ == i).sum()), be[c_ == i].mean().round(3)) for i in ids])
    for i in np.unique(c_[c_ >= 0]): baixo[c_ == i] = 1. if be[c_ == i].mean() < -.004 else 0.
sv = np.zeros(len(pr)); nv = np.zeros(len(pr))
for a, b in ((0, 1), (1, 0)): k = ~np.isnan(baixo[E[:, a]]); np.add.at(sv, E[k, b], baixo[E[k, a]]); np.add.at(nv, E[k, b], 1)
baixo = np.where(np.isnan(baixo) & (nv > 0) & fr, (sv / np.maximum(nv, 1) > .5) * 1., baixo); mi = ss(0, .03, al - canto); qx = np.where(np.isnan(baixo), qx, baixo * mi + qx * (1 - mi))
bx = ss(.10, .03, np.linalg.norm(pr - JP[17], axis=1)) * cb * .8 * (1 - qx); q0 = qx * G[:, 2]; b0 = bx * G[:, 2]; G[:, 2] -= q0 + b0; G[:, 16] = q0; G[:, 17] = b0
ro = orelha * ss(.3, .7, orelha); ER = pr[(orelha > .35) & (orelha < .65) & (pr[:, 0] > 0)].mean(0) if ((orelha > .35) & (orelha < .65)).any() else A3(.05, 2., -.95)
for k, s in ((18, 1), (19, -1)): m = (pr[:, 0] * s > 0) * ro; G[:, k] = m; G[:, :18] *= (1 - m)[:, None]
G = suaviza(G, E, 1); G /= G.sum(1)[:, None]; print('raiz da orelha', ER.round(3), 'queixo', (qx > .5).sum())
# ======== pelagens: pintadas na textura usando a posição 3D de cada ponto do mapa ========
me = o.data; me.calc_loop_triangles(); nt = len(me.loop_triangles); tv = np.zeros(nt * 3, int); me.loop_triangles.foreach_get('vertices', tv); tl = np.zeros(nt * 3, int); me.loop_triangles.foreach_get('loops', tl); U = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2)[tl]; U = np.stack([U[:, 0], 1 - U[:, 1]], 1); NV = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('normal', NV); NV = NV.reshape(-1, 3); BV = BVHTree.FromPolygons([tuple(x) for x in pr], tv.reshape(-1, 3).tolist())
def rasteriza(at, N): # leva atributos por vértice para o mapa
    A = np.zeros((N, N, at.shape[1])); M = np.zeros((N, N), bool); T3 = U.reshape(-1, 3, 2) * N - .5; V3 = at[tv].reshape(-1, 3, at.shape[1])
    for t, v in zip(T3, V3):
        x0, y0 = np.maximum(np.floor(t.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(t.max(0)).astype(int) + 2, N); gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); d = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (t[1, 1] - t[0, 1])
        if abs(d) < 1e-9: continue
        b = ((gx - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (gy - t[0, 1])) / d; c_ = ((t[1, 0] - t[0, 0]) * (gy - t[0, 1]) - (gx - t[0, 0]) * (t[1, 1] - t[0, 1])) / d; a = 1 - b - c_; k = (a > -.12) & (b > -.12) & (c_ > -.12)
        if k.any(): A[gy[k], gx[k]] = a[k][:, None] * v[0] + b[k][:, None] * v[1] + c_[k][:, None] * v[2]; M[gy[k], gx[k]] = 1
    return A, M
def dilata(a, m, n=14):
    a = a.copy(); m = m.copy()
    for _ in range(n):
        s = np.zeros_like(a); c_ = np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): mm = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * mm[..., None]; c_ += mm
        k = ~m & (c_ > 0); a[k] = s[k] / c_[k][:, None]; m |= k
    return a, m
def bor(a, r): f = np.fft.fftfreq(N); g = np.exp(-2 * (np.pi * r) ** 2 * (f[:, None] ** 2 + f[None, :N // 2 + 1] ** 2)); return np.fft.irfft2(np.fft.rfft2(a) * g, (N, N))
def bm(a, m, r): return bor(np.where(m, a, 0), r) / np.maximum(bor(m * 1., r), 1e-3)
if 'pelo' in sys.argv:
    le = lambda f: np.asarray(Image.open(T + f).convert('RGB').resize((N, N), Image.LANCZOS), float) / 255
    src, ao, nor = lin(le('HorseMain4k00.png')), bor(le('HorseMain4k00AO00.png').mean(2), 4), le('HorseMain4k00Norm00.png'); rn = np.random.default_rng(5)
    olho = np.array([x.mean(0) for x in OL]); AT, M = rasteriza(np.column_stack([pr, NV, dentro * 1., al, be, G[:, 2] + G[:, 16] + G[:, 17], ro]), N); P, NR = AT[..., :3], AT[..., 3:6]; boca, AL, BE, CAB, OR = (AT[..., i] for i in range(6, 11)); x, y, z = P[..., 0], P[..., 1], P[..., 2]
    L = src.mean(2); mn, mx = src.min(2), src.max(2); sat = (mx - mn) / np.maximum(mx, 1e-3); det = np.clip(L / np.maximum(bm(L, M, 7), .01), .45, 1.9); mac = np.clip(bm(L, M, 7) / np.maximum(bm(L, M, 60), .01), .6, 1.6) # fio a fio; músculo e sombra da foto
    br = ss(.24, .45, L) * ss(.5, .25, sat); frente = br * CAB * ss(.035, .02, abs(x)) * (BE > .02); meia = br * ss(.44, .36, y) # estrela e meias
    dO = np.minimum(np.linalg.norm(P - olho[0], axis=2), np.linalg.norm(P - olho[1], axis=2)); palp = ss(.050, .033, dO); foc = ss(.15, .055, np.linalg.norm(P - A3(0, 1.60, -1.36), axis=2)); narina = ss(.10, .03, L) * foc; casco = ss(.108, .094, y - .25 * np.maximum(0, z * np.sign(z) - .55) * 0)
    rs = rn.normal(size=(40, 3)); rf = rn.uniform(0, 6.28, 40)
    def ruido(e, k=40): r = np.zeros(x.shape); d = rs[:k] / np.linalg.norm(rs[:k], axis=1)[:, None]; [r.__iadd__(np.sin((P @ d[i]) * e * (.6 + .8 * (i % 7) / 6) + rf[i])) for i in range(k)]; return r / math.sqrt(k / 2)
    n1, n2, n3 = ruido(7), ruido(19), ruido(60); fio = bor(rn.standard_normal((N, N)), .8); fio /= fio.std()
    def cor(c): return np.broadcast_to(A3(*c), (N, N, 3))
    def mix(a, b, t): return a + (b - a) * np.clip(t, 0, 1)[..., None]
    lombo = ss(.3, .95, NR[..., 1]) * ss(1.2, 1.45, y); ventre = ss(-.2, -.8, NR[..., 1]) * ss(.7, .8, y)
    def acaba(c, pele, brilho=.55, unha=(.085, .068, .058), fd=1.): # detalhe do pelo + focinho + pálpebra + boca + casco
        c = c * (det ** fd * mac ** .55 * (1 + .03 * fio))[..., None]; c = mix(c, cor(pele) * (det ** 1.2 * mac ** .8)[..., None], np.maximum(foc * ss(.55, .3, sat) * .9, palp * .85)); c = mix(c, cor((.012, .009, .009)), narina * .9)
        c = mix(c, cor(unha) * (det ** 1.3 * (1 + .12 * np.sin(y * 420 + n2)))[..., None], casco); c = c * (.80 + .20 * np.clip(ao / max(np.median(ao[M]), .01), 0, 1))[..., None]; c = mix(c, cor((.30, .085, .075)) * (.9 + .15 * n3)[..., None] * ss(-.16, .02, AL)[..., None], boca > .5); rg = np.clip(brilho - (det - 1) * .22, .3, .8); rg = np.where(casco > .5, .42, rg); rg = np.where(boca > .5, .3, rg); return c, mix(rg[..., None], np.full((N, N, 1), .36), foc * .6)[..., 0]
    pontas = np.maximum(ss(.66, .44, y + .035 * n2), OR * ss(2.06, 2.14, y)); baio = mix(mix(cor((.265, .108, .040)), cor((.345, .165, .068)), .5 + .28 * n1 + ventre * .5), cor((.15, .055, .022)), lombo * .55 + ss(.2, 1.2, n2) * .12); baio = mix(baio, cor((.020, .014, .012)), pontas * .96); baio = mix(baio, cor((.62, .58, .52)), np.maximum(frente, (z > 0) * ss(.325, .295, y + .012 * n2 + .006 * n3))); baio = mix(baio, cor((.035, .024, .020)), foc * .55 * (1 - frente))
    preto = mix(cor((.0135, .0105, .0105)), cor((.030, .019, .014)), .32 + .28 * n1 + ventre * .3); preto = mix(preto, cor((.60, .57, .53)), frente * ss(.10, .17, AL * 0 + y - 1.80))
    dp = P + .016 * np.stack([ruido(33, 20), ruido(37, 20), ruido(41, 20)], -1); from_k = __import__('mathutils').kdtree.KDTree; tk = [pr[i] for i in rn.permutation(len(pr))]; cs = []
    for q in tk: # centros das manchas redondas do tordilho
        if all((q[0] - c_[0]) ** 2 + (q[1] - c_[1]) ** 2 + (q[2] - c_[2]) ** 2 > .052 ** 2 for c_ in cs): cs.append(q)
        if len(cs) > 1500: break
    kd = from_k(len(cs)); [kd.insert(Vector(c_), i) for i, c_ in enumerate(cs)]; kd.balance(); dd = np.ones((N, N)); iy, ix = np.nonzero(M); dd[iy, ix] = [(lambda r: r[0][2] / (r[1][2] + 1e-6))(kd.find_n(Vector(p_), 2)) for p_ in dp[iy, ix]]
    onde = np.clip(ss(.55, .75, z) * ss(.55, .9, y) + ss(-.2, -.45, z) * ss(-1.0, -.7, z) * ss(1.5, 1.2, y) * .8 + .22, 0, 1); branco = mix(cor((.56, .545, .52)), cor((.66, .64, .61)), .5 + .3 * n1); branco = mix(branco, cor((.20, .195, .195)), ss(.30, 1.0, dd) * onde * .42); branco = mix(branco, cor((.14, .135, .135)), ss(.62, .30, y + .03 * n2) * .8); branco = mix(branco, cor((.66, .64, .61)), frente)
    f = .9 * n1 + .25 * n2 + .05 * n3 + .9 * ss(.45, .1, abs(z - .62)) * ss(.75, 1., y) + .9 * ss(.35, .1, abs(z + .55)) * ss(1.1, 1.3, y) - .75 * ss(.18, .05, abs(z - .02)) - 1.6 * ss(.9, .6, y) + 1.7 * CAB - .25 + .05 * fio; tinto = ss(-.05, .07, f) * (1 - frente); pampa = mix(mix(cor((.64, .61, .555)), cor((.56, .53, .47)), .4 + .3 * n1), mix(cor((.155, .060, .026)), cor((.235, .100, .043)), .5 + .3 * n1), tinto)
    TI = .35; out = {}; nr = np.where(M[..., None], nor[..., :2], .5); NN, _ = dilata(nr, M)
    for i, (nome, c_, k) in enumerate((('baio', baio, dict(pele=(.055, .043, .042))), ('preto', preto, dict(pele=(.020, .017, .018), fd=.8, brilho=.42, unha=(.030, .026, .025))), ('branco', branco, dict(pele=(.085, .072, .072), fd=1.25, unha=(.055, .050, .048))), ('pampa', pampa, dict(pele=(.20, .125, .115), unha=(.19, .145, .11))))):
        a, rg = acaba(c_, **k); a, m = dilata(np.dstack([a, rg]), M); a[~m] = np.median(a[M], 0); out['%da' % (C0 + i)] = (np.clip(monta.L8(np.clip(a[..., :3] / (2 * TI), 0, 1)), 0, 1) * 255 + .5).astype(np.uint8); out['%dn' % (C0 + i)] = (np.clip(NN, 0, 1) * 255 + .5).astype(np.uint8); out['%dr' % (C0 + i)] = (np.clip(a[..., 3], 0, 1) * 255 + .5).astype(np.uint8)
    # ---- mechas: cinco tufos de fios, raiz em cima e ponta rala embaixo; a cobertura vai no canal do brilho
    S2 = 2; H = N * S2; cob = Image.new('L', (H, H)); luz = Image.new('L', (H, H), 128); dc, dl_ = ImageDraw.Draw(cob), ImageDraw.Draw(luz); tu = 5; lg = H / tu
    for t in range(tu):
        x0 = (t + .5) * lg; ms = rn.uniform(-.36, .36, 9) * lg
        for j in range(330):
            pf = j / 330; a = rn.uniform(-.45, .45) * lg; b = ms[rn.integers(9)] * (.95 if t < 4 else .7) + rn.normal(0, .032) * lg; cp = H * (.985 if rn.random() < .25 else rn.uniform(.62, .97)) * (1 - .22 * (abs(b) / lg) ** 1.5); q = np.linspace(0, 1, 26); f1, f2, am = rn.uniform(0, 6.28), rn.uniform(2.5, 5.5), rn.uniform(.004, .020) * lg; u = q ** 1.25; px = x0 + a + (b - a) * u * u * (3 - 2 * u) + np.sin(q * f2 + f1) * am * q * 2 + np.sin(q * 2.6 + t) * .035 * lg * q; w_ = rn.uniform(3.2, 6.5); v = int(np.clip(28 + 172 * pf ** .9 + rn.normal(0, 30), 12, 252)); pt = list(zip(px, q * cp))
            for i in range(25): ww = max(1, round(w_ * (1 - q[i] ** 3 * .85))); dc.line([pt[i], pt[i + 1]], fill=255, width=ww); dl_.line([pt[i], pt[i + 1]], fill=int(v * (.72 + .28 * min(1, q[i] * 6))), width=ww)
    cb_ = np.asarray(cob.resize((N, N), Image.BOX), float) / 255; lz = np.asarray(luz.resize((N, N), Image.BOX), float) / 255; lz, _ = dilata(np.where(cb_ > .3, lz, .4)[..., None], cb_ > .3, 10); lz = lz[..., 0]; l2 = lz / lz[cb_ > .5].mean() * .5; h = np.clip(l2, 0, 1); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 1.1; k = C0 + 4
    out['%da' % k] = np.repeat((np.clip(monta.L8(np.clip(l2, .03, 1)), 0, 1) * 255 + .5).astype(np.uint8)[..., None], 3, 2); out['%dn' % k] = (np.clip(np.stack([.5 - gx * .5, np.full((N, N), .5)], -1), 0, 1) * 255 + .5).astype(np.uint8); out['%dr' % k] = (cb_ * 255 + .5).astype(np.uint8); np.savez_compressed(T + 'camadas_cavalo.npz', **out)
    fq = f[iy, ix]; np.save(T + 'cav_pampa_f.npy', np.column_stack([P[iy, ix], fq])[::7])
    W_ = Image.new('RGB', (N * 3, N * 2)); [W_.paste(Image.fromarray(out['%da' % (C0 + i)]), (i % 3 * N, i // 3 * N)) for i in range(5)]; W_.paste(Image.fromarray(out['%dr' % k]), (2 * N, N)); W_.resize((1536, 1024)).save(T + 'pelo.png'); print('pelo pronto', M.mean().round(3)); sys.exit()

# ======== malha do jogo, olhos, dentes, crina e cauda ========
def sup(q): h = BV.find_nearest(Vector(q)); return A3(*h[0]), h[2] # ponto e triângulo mais perto na pele
T3v = tv.reshape(-1, 3); NS = lambda q, t: (lambda b: (b[:, None] * NV[T3v[t]]).sum(0))(bari(q, pr[T3v[t]]))
def bari(q, t): a, b, c_ = t; v0, v1, v2 = b - a, c_ - a, q - a; d = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = d[0] * d[2] - d[1] ** 2 + 1e-12; v = (d[2] * d[3] - d[1] * d[4]) / k; w_ = (d[0] * d[4] - d[1] * d[3]) / k; r = np.clip(A3(1 - v - w_, v, w_), 0, 1); return r / r.sum()
def pele(q): p_, t = sup(q); n = NS(p_, t); return p_, n / (np.linalg.norm(n) + 1e-9), t
def peso4(W_): i = np.argsort(-W_, 1)[:, :4]; v = np.take_along_axis(W_, i, 1); v = np.round(v / v.sum(1)[:, None] * 255).astype(int); v[:, 0] += 255 - v.sum(1); return i, v
def leve_corpo(alvo): # simplifica mantendo o mapa; normais e pesos vêm da malha lisa
    q = o.copy(); q.data = o.data.copy(); bpy.context.scene.collection.objects.link(q); g = q.vertex_groups.new(name='k'); imp = np.clip(CABV * 1.0 + .0, 0, 1); [g.add([int(i)], float(1 - .75 * imp[i]), 'REPLACE') for i in range(len(pr))]
    modo(q, 'DECIMATE', ratio=alvo / nt, vertex_group='k', vertex_group_factor=1.0, use_symmetry=False); m = q.data; m.calc_loop_triangles(); k = len(m.loop_triangles); a = np.zeros(k * 3, int); m.loop_triangles.foreach_get('vertices', a); b = np.zeros(k * 3, int); m.loop_triangles.foreach_get('loops', b); c_ = np.zeros(len(m.vertices) * 3); m.vertices.foreach_get('co', c_); c_ = c_.reshape(-1, 3); u = np.zeros(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2)[b]; bpy.data.objects.remove(q); bpy.context.view_layer.update()
    n = np.zeros_like(c_); W_ = np.zeros((len(c_), 24))
    for i, v in enumerate(c_): p_, t = sup(v); bb = bari(p_, pr[T3v[t]]); n[i] = (bb[:, None] * NV[T3v[t]]).sum(0); W_[i] = (bb[:, None] * G[T3v[t]]).sum(0)
    si, sw = peso4(W_); return c_[a], n[a], np.stack([u[:, 0], 1 - u[:, 1]], 1), si[a], sw[a]
CABV = G[:, 2] + G[:, 16] + G[:, 17] + G[:, 18] + G[:, 19]
# ---- crista do pescoço: de trás das orelhas até a cernelha
eixo = [A3(0, 1.86, -.985), A3(0, 1.80, -.86), A3(0, 1.66, -.76), A3(0, 1.52, -.67), A3(0, 1.38, -.52), A3(0, 1.30, -.34)]; cima_ = [A3(0, 1, -.15), A3(0, .9, .45), A3(0, .72, .70), A3(0, .72, .70), A3(0, .88, .48), A3(0, 1, .1)]; CR = []
for t in np.linspace(0, 1, 61):
    k = min(int(t * 5), 4); f = t * 5 - k; a = eixo[k] * (1 - f) + eixo[k + 1] * f; d = cima_[k] * (1 - f) + cima_[k + 1] * f; d /= np.linalg.norm(d); h = BV.ray_cast(Vector(a + d * .6), Vector(-d)); CR.append(A3(0, *h[0][1:]))
CR = np.array(CR); print('crista', CR[0].round(3), CR[-1].round(3)); rn = np.random.default_rng(11)
def crista(t): i = np.clip(t, 0, 1) * 60; k = min(int(i), 59); return CR[k] * (1 - i + k) + CR[k + 1] * (i - k)
class Fios:
    def __init__(s): s.p, s.n, s.u, s.w, s.f, s.c = [], [], [], [], [], []
    def tira(s, pts, lat, nrm, larg, W_, flex, tufo, tom=1., esp=False, umax=.985):
        m = len(pts); q = []; L_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); L_ /= L_[-1]
        for i in range(m):
            for j in (-1, 0, 1): nn = nrm[i] + lat[i] * j * .55; q.append((pts[i] + lat[i] * j * larg[i] * .5 - nrm[i] * abs(j) * larg[i] * .10, nn / np.linalg.norm(nn), ((tufo + .5 + (j if not esp else -j) * .47) / 5, .012 + L_[i] * (umax - .012)), W_[i], flex[i]))
        for i in range(m - 1):
            for j in (0, 1):
                a, b, c_, d = i * 3 + j, i * 3 + j + 1, i * 3 + j + 3, i * 3 + j + 4
                for t in ((a, b, d), (a, d, c_), (b, a, d), (d, a, c_)): # os dois lados
                    for k in t: s.p.append(q[k][0]); s.n.append(q[k][1]); s.u.append(q[k][2]); s.w.append(q[k][3]); s.f.append(q[k][4]); s.c.append(tom)
    def fim(s): return [np.array(v, float) for v in (s.p, s.n, s.u, s.w, s.f, s.c)]
def um(k): v = np.zeros(24); v[k] = 1; return v
def crina(nq, lf, ns):
    F = Fios()
    def cai(p0, d0, L_, lg, off, tom, grav=A3(0, -1, .10), solta=.0, cab_=0, larga=1.):
        m = ns + 1; st = L_ / ns; p_ = p0.copy(); d = d0 / np.linalg.norm(d0); pts, nr_, lat, W_ = [], [], [], []
        for i in range(m):
            s_, n_, t = pele(p_); o_ = off + solta * (i / ns) ** 1.5; fo = (p_ - s_) @ n_
            if fo < o_ or (i > 1 and fo > o_ and not solta): p_ = s_ + n_ * (o_ if i else min(off, .002))
            W_.append((bari(s_, pr[T3v[t]])[:, None] * G[T3v[t]]).sum(0)); pts.append(p_.copy()); nr_.append(n_); dt = grav - n_ * (grav @ n_) * .9; dt /= np.linalg.norm(dt) + 1e-6; d = d * .45 + dt * .55; d /= np.linalg.norm(d); p_ = p_ + d * st
        pts = np.array(pts); tg = np.gradient(pts, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]; nr_ = np.array(nr_); lat = np.cross(tg, nr_); lat /= np.linalg.norm(lat, axis=1)[:, None] + 1e-9
        for i in range(m): W_[i][[16, 17, 18, 19]] = 0; W_[i][0:3] += 1e-6; W_[i][3:16] = 0; W_[i] = W_[0] if 0 else W_[i] / W_[i].sum()
        q = np.linspace(0, 1, m); F.tira(pts, lat, nr_, lg * (.75 + .5 * np.sin(np.pi * np.clip(q * .9 + .1, 0, 1))), W_, q * L_, rn.integers(5), tom, rn.random() < .5)
    for i in range(nq):
        t = (i + rn.uniform(.2, .8)) / nq * .97; c_ = crista(t); lado = -1 if rn.random() < .36 else 1; cam_ = rn.integers(3); L_ = (.19 + .15 * math.sin(math.pi * min(1, t * 1.15 + .08))) * rn.uniform(.85, 1.15); lg = rn.uniform(.085, .125) * lf; cai(c_ + A3(lado * rn.uniform(-.004, .010), .002, rn.normal(0, .006)), A3(lado * 1., .55 - .2 * cam_, rn.normal(.05, .18)), L_, lg, .006 + .006 * cam_, rn.uniform(.82, 1.1))
    for i in range(max(4, int(nq * .17))): # topete entre as orelhas
        a = (i + .5) / max(4, int(nq * .17)) * 2 - 1; cai(A3(a * .030, CR[0][1] + .004, CR[0][2] + .012), A3(a * .5 + rn.normal(0, .12), .30, -1), rn.uniform(.17, .25), .070 * lf, .009 + .004 * (i % 3), rn.uniform(.85, 1.1), A3(a * .25, -.75, -.60))
    return F.fim()
def cauda(nq, lf, ns):
    F = Fios(); D0, D1 = A3(0, 1.372, .795), A3(0, 1.285, .872)
    for i in range(nq):
        t = rn.random() ** .8; fi = rn.uniform(0, 2 * math.pi); c_ = D0 * (1 - t) + D1 * t; r = .020 * (1 - .45 * t); e1, e2 = A3(1, 0, 0), A3(0, .66, .75); n0 = e1 * math.cos(fi) + e2 * math.sin(fi); p_ = c_ + n0 * r; L_ = rn.uniform(.62, .90) * (1 - .12 * t); d = n0 * .55 + A3(0, -.45, .85); d /= np.linalg.norm(d); pts = []; st = L_ / ns; g = A3(-n0[0] * .10 + rn.normal(0, .05), -1, .06 + rn.normal(0, .05))
        for k in range(ns + 1): pts.append(p_.copy()); d = d * .58 + g / np.linalg.norm(g) * .42; d /= np.linalg.norm(d); p_ = p_ + d * st
        pts = np.array(pts); tg = np.gradient(pts, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]; cen = A3(0, 0, .93); nr_ = np.array([(lambda v: v / (np.linalg.norm(v) + 1e-6))(A3(p0[0], 0, p0[2]) - A3(0, 0, .872 + .05 * min(1, k / 3)) + n0 * .03 + A3(0, .0, .004)) for k, p0 in enumerate(pts)]); nr_ -= tg * (nr_ * tg).sum(1)[:, None]; nr_ /= np.linalg.norm(nr_, axis=1)[:, None]; lat = np.cross(tg, nr_)
        y = pts[:, 1]; a = ss(1.30, 1.06, y); b = ss(.98, .66, y); W_ = [um(3) * (1 - a[k]) + um(20) * a[k] * (1 - b[k]) + um(21) * b[k] for k in range(ns + 1)]; q = np.linspace(0, 1, ns + 1); F.tira(pts, lat, nr_, rn.uniform(.075, .115) * lf * (.55 + .75 * np.sin(np.pi * np.clip(q * .8 + .1, 0, 1))), W_, q * L_ * .75, rn.integers(5), rn.uniform(.8, 1.1), rn.random() < .5)
    return F.fim()
def esfera(c_, r, n=14):
    V_, F_ = [], []
    for i in range(n // 2 + 1):
        for j in range(n): a, b = math.pi * i / (n // 2), 2 * math.pi * j / n; V_.append(A3(math.cos(a), math.sin(a) * math.cos(b), math.sin(a) * math.sin(b)))
    for i in range(n // 2):
        for j in range(n): a, b, c0, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n; F_ += [(a, d, b), (a, c0, d)]
    V_ = np.array(V_); t = np.array(F_).reshape(-1); return c_ + V_[t] * r, V_[t]
def dentes(): # seis de cima e seis de baixo, em arco
    P_, N_, B_ = [], [], []
    for baixo_ in (0, 1):
        for i in range(6):
            a = (i - 2.5) / 2.5; fr_ = LC + (LP - LC) / .0886 * (.046 - .012 * a * a); up_ = A3(0, *lu_); dr_ = A3(0, *ld); c_ = A3(a * .0215, fr_[1], fr_[2]) + up_ * (-.010 if baixo_ else .013); R_ = np.stack([A3(1, 0, 0), up_, dr_], 1); s_ = A3(.0045, .0075, .003)
            for ax in range(3):
                for sg in (1, -1):
                    nn = np.zeros(3); nn[ax] = sg; u, v = np.eye(3)[(ax + 1) % 3], np.eye(3)[(ax + 2) % 3]; q = [nn + u * i_ + v * j_ for i_, j_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; q = q if sg > 0 else q[::-1]
                    for k in (0, 1, 2, 0, 2, 3): P_.append(c_ + R_ @ (q[k] * s_)); N_.append(R_ @ (q[k] * .6 + nn)); B_.append(16 if baixo_ else 2)
    return np.array(P_), np.array(N_), B_
B = monta.Bin(); TI = .35; al_ = lambda c_, k: (*c_, 255 - 20 * k); CRI = {'baio': (.022, .015, .012), 'preto': (.016, .013, .0135), 'branco': (.46, .44, .41), 'pampa': (.115, .050, .024)}; RB = np.linalg.norm
pf = np.load(T + 'cav_pampa_f.npy'); from_k = __import__('mathutils').kdtree.KDTree(len(pf)); [from_k.insert(Vector(v[:3]), i) for i, v in enumerate(pf)]; from_k.balance()
L0, L1 = leve_corpo(12500), leve_corpo(2300); print('corpo', len(L0[0]) // 3, len(L1[0]) // 3); rn = np.random.default_rng(11); C_0, R_0 = crina(74, 1., 6), cauda(46, 1., 7); C_1, R_1 = crina(20, 2.0, 3), cauda(12, 1.9, 4); print('crina', len(C_0[0]) // 3, 'cauda', len(R_0[0]) // 3)
ARR = T + 'arreio.npz'
for nome in ('baio', 'preto', 'branco', 'pampa'):
    for lod, (c_, cr_, ra_) in enumerate(((L0, C_0, R_0), (L1, C_1, R_1))):
        m = 'cav_' + nome + ('_1' if lod else ''); B.grupo(m, 'corpo', c_[0], c_[1], al_((TI, TI, TI), 9), c_[2], C0 + ['baio', 'preto', 'branco', 'pampa'].index(nome), c_[3], c_[4], e=14000)
        for g, h in (('crina', cr_), ('cauda', ra_)):
            cb = np.array(CRI[nome]) * h[5][:, None]
            if nome == 'pampa' and g == 'crina': t = np.array([ss(-.1, .25, pf[from_k.find(Vector(p_))[1], 3]) for p_ in h[0][::1]]); cb = cb * t[:, None] + A3(.56, .52, .45) * h[5][:, None] * (1 - t[:, None])
            if nome == 'baio': cb = cb + A3(.05, .022, .008) * ss(.25, .0, h[4])[:, None] * .6
            si, sw = peso4(h[3]); B.grupo(m, g, h[0], h[1], np.column_stack([cb, np.full(len(cb), 95.)]), h[2], C0 + 4, si, sw, e=14000); B.h[-1]['f'] = B.bota(np.clip(h[4] * 255, 0, 255).round().astype(np.uint8))
        for s_ in range(2): p_, n_ = esfera(OL[s_].mean(0), .0335, 14 if not lod else 8); B.grupo(m, 'olhos', p_, n_, al_((.020, .009, .005) if nome != 'pampa' else (.03, .014, .007), 7), None, 0, *monta.osso1(np.full(len(p_), 2)), e=14000)
        if not lod: p_, n_, b_ = dentes(); B.grupo(m, 'dentes', p_, n_, al_((.55, .48, .34), 7), None, 0, *monta.osso1(np.array(b_)), e=14000)
        if os.path.exists(ARR):
            A_ = np.load(ARR); k = '%d' % lod; B.grupo(m, 'arreio', A_['p' + k], A_['n' + k], np.column_stack([A_['cor_' + nome + k], A_['al' + k]]), A_['u' + k], C0 + 5, A_['si' + k], A_['sw' + k], e=14000)
        elif 1:
            for g, v in V[m].items():
                if g in ('manta', 'bar1', 'bar2', 'saia', 'sela', 'pito', 'roseta', 'loro', 'estribo', 'fiv', 'cilha', 'cabecada', 'argola', 'redea'): B.grupo(m, g, v['p'], v['nr'], np.column_stack([lin(v['c'][:, :3] / 255.), v['c'][:, 3]]), None, 0, v['si'], v['sw'], e=14000)
B.grava(RAIZ + '/assets/cavalos.bin'); print('ORELHA', (ER - JP[2]).round(4).tolist())
