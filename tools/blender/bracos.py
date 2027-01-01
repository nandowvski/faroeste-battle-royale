# Mãos e antebraços de primeira pessoa: malha do MakeHuman (CC0) com os dedos esticados no espaço da mão, mangas com dobra de tecido simulada.
# Uso: python tools/blender/bracos.py [saida.npz]. Escreve js/dedos.js e guarda a malha para tools/blender/monta.py.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, mh
from PIL import Image, ImageFilter
RAIZ = os.path.abspath(os.path.dirname(__file__) + '/../..')
c = mh.corpo([('macrodetails/universal-male-young-averagemuscle-averageweight', .4), ('macrodetails/universal-male-young-maxmuscle-averageweight', .6)]); P = c['P']; J = mh.juntas(P); W = mh.pesos(len(P)); g = mh.grupos(c)
H = lambda n: mh.cabeca(J, n + '.R'); T = lambda n: mh.cauda(J, n + '.R'); un = lambda v: v / np.linalg.norm(v)
pu = H('wrist'); f = un(H('finger3-1') - pu); t = H('finger2-1') - H('finger5-1'); t = un(t - f * (t @ f)); p = np.cross(t, f) # fora da palma ou para dentro?
# dedos dobram para o lado da palma
cur = (T('finger3-3') - H('finger3-1')); p = p if p @ cur > 0 else -p
R = np.array([-p, t, -f]); print('det', np.linalg.det(R)); E = lambda v: (v - pu) @ R.T * 1.06
Q = E(P); DED = []; X = np.zeros((len(P), 3)); PW = np.zeros(len(P)); SK = np.zeros((len(P), 17))
def junta(nomes, i, f=lambda q: q):
    w = sum(W[n + '.R'] for n in nomes); X[:] += f(Q) * w[:, None]; PW[:] += w; SK[:, i] += w
junta(['wrist', 'metacarpal1', 'metacarpal2', 'metacarpal3', 'metacarpal4'], 1)
# antebraço reto para trás
ef = un(E(H('lowerarm01')) - 0); G = mh.gira(ef, np.array([0, 0, 1.])); junta(['lowerarm01', 'lowerarm02'], 0, lambda q: q @ G.T)
for i, n in enumerate(['finger2', 'finger3', 'finger4', 'finger5', 'finger1']):
    a = [E(H('%s-%d' % (n, k))) for k in (1, 2, 3)] + [E(T(n + '-3'))]; d = [un(a[k + 1] - a[k]) for k in range(3)]; l = [np.linalg.norm(a[k + 1] - a[k]) for k in range(3)]
    if i < 4: D = un(np.array([0, np.clip(d[0][1], -.16, .16) * .6, -1.]))
    else: D = un(d[0] * .5 + d[1] * .5)
    o = a[0].copy(); q = o.copy(); nrm = None
    if i == 4: # costas do polegar: normal média da unha
        nrm = None
    for k in range(3):
        g3 = mh.gira(d[k], D); q0 = q.copy(); junta(['%s-%d' % (n, k + 1)], 2 + i * 3 + k, lambda v, g3=g3, a=a[k], q0=q0: (v - a) @ g3.T + q0); q = q + D * l[k]
    DED.append([o, D, l])
ok = PW > .5; X[ok] /= PW[ok, None]; corpo = c['G'] == g.index('body'); fm = corpo & ok[c['F']].all(1); F = c['F'][fm]; FU = c['FU'][fm]; print('faces', len(F))
# nós dos dedos, raio e costas do polegar medidos na malha já esticada
nf = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); nf /= np.linalg.norm(nf, axis=1)[:, None] + 1e-12; cf = X[F].mean(1); dom = SK[F].mean(1)
L = []
for i, (o, D, l) in enumerate(DED):
    r = []
    for k in range(4):
        c0 = o + D * sum(l[:k]); m = dom[:, 2 + i * 3:5 + i * 3].sum(1) > .5; z = (cf - c0) @ D; s = m & (abs(z - (-.006 if k == 3 else .004)) < .006); q = cf[s] - c0; q = q - (q @ D)[:, None] * D; r.append(float(np.median(np.linalg.norm(q, axis=1))) if s.sum() else .008)
    n = [1., 0, 0]
    if i == 4: m = dom[:, 16] > .6; z = (cf - o) @ D; tip = m & (z > sum(l) * .8); pal = np.array([-1., 0, 0]); V = nf[tip]; ang = V @ un(np.array([.55, .75, .42])); n = un(V[ang > .6].mean(0) - D * (V[ang > .6].mean(0) @ D)).tolist()
    L.append((o, D, l, r, n)); print(i, o.round(4), D.round(3), np.round(l, 4), np.round(r, 4), np.round(n, 2))
js = lambda v: '[' + ', '.join(('%.4f' % x).rstrip('0').rstrip('.') for x in v) + ']'
open(RAIZ + '/js/dedos.js', 'w').write('// Esqueleto da mão direita em primeira pessoa (metros, punho na origem): dedos em -z, palma em -x, polegar em +y. Gerado por tools/blender/bracos.py\n// o: nó da base, d: direção, l: falanges, r: raios, n: costas do dedo.\nexport const DEDOS = [\n' + ''.join('  { o: %s, d: %s, l: %s, r: %s, n: %s },\n' % (js(o), js(D), js(l), js(r), js(n)) for o, D, l, r, n in L) + '];\n')
# textura: ilha da mão e faixa do antebraço num quadro só
TX = Image.open(mh.D + 'skins/textures/young_lightskinned_male_diffuse.png').convert('RGB'); N = 1024; uv = c['UV']; hm = (SK[F][:, :, 1:].sum(2) > .5).all(1); ui = uv[FU]; cx = ui[hm].reshape(-1, 2)
boa = ui[:, :, 1].max(1) < .22; print('mao na ilha', boa.sum(), hm.sum()); b0 = ui[boa].reshape(-1, 2); lo, hi = b0.min(0) - .003, b0.max(0) + .003; fa = ~boa; b1 = ui[fa].reshape(-1, 2); l1, h1 = b1.min(0) - .004, b1.max(0) + .004; print('ilha mao', lo, hi, 'antebraco', l1, h1)
im = Image.new('RGB', (N, N)); A = [0, 0, 1, .74]; B = [0, .75, 1, .25]
def cola(l, h, r): q = TX.crop([int(l[0] * 2048), int((1 - h[1]) * 2048), int(np.ceil(h[0] * 2048)), int(np.ceil((1 - l[1]) * 2048))]); s = (int(r[2] * N), int(r[3] * N)); im.paste(q.resize(s, Image.LANCZOS), (int(r[0] * N), int(r[1] * N)))
cola(lo, hi, A); cola(l1, h1, B); V = np.where(boa[:, None, None], np.stack([(ui[..., 0] - lo[0]) / (hi[0] - lo[0]) * A[2], (hi[1] - ui[..., 1]) / (hi[1] - lo[1]) * A[3]], -1), np.stack([(ui[..., 0] - l1[0]) / (h1[0] - l1[0]), B[1] + (h1[1] - ui[..., 1]) / (h1[1] - l1[1]) * B[3]], -1))
im.save('/tmp/w/c/pele_mao.png')
# ---- malhas finais
from assa import limpa, malha, modo, ativa, tira_faces, conserta
S = limpa(); rng = np.random.default_rng(3); u = np.unique(F); ix = -np.ones(len(X), int); ix[u] = np.arange(len(u))
def tri(o, peso=None):
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); tl = np.zeros(n * 3, int); me.loop_triangles.foreach_get('loops', tl); tv = np.zeros(n * 3, int); me.loop_triangles.foreach_get('vertices', tv); Pp = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', Pp); NC = np.zeros(len(me.loops) * 3); me.corner_normals.foreach_get('vector', NC); R = dict(p=Pp.reshape(-1, 3)[tv], n=NC.reshape(-1, 3)[tl])
    if me.uv_layers: U = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); R['uv'] = U.reshape(-1, 2)[tl]
    if o.vertex_groups:
        w = np.zeros((len(me.vertices), 17))
        for v in me.vertices:
            for g in v.groups: w[v.index, int(o.vertex_groups[g.group].name)] = g.weight
        R['w'] = w[tv]
    return R
mao = malha('mao', X[u], ix[F], None, 0, V); mao.data.polygons.foreach_set('use_smooth', [True] * len(F))
for k in range(17):
    g0 = mao.vertex_groups.new(name=str(k))
    for a, b in enumerate(SK[u, k] / PW[u]):
        if b > .01: g0.add([a], float(b), 'REPLACE')
modo(mao, 'SUBSURF', levels=1, render_levels=1, uv_smooth='PRESERVE_BOUNDARIES'); OUT = {}
def poe(n, o, **k): r = tri(o); r.update(k); OUT.update({n + '/' + a: b for a, b in r.items()}); print(n, len(r['p']) // 3)
luva = mao.copy(); luva.data = mao.data.copy(); S.collection.objects.link(luva); me = luva.data; nn = [v.normal.copy() for v in me.vertices]; tira_faces(luva, lambda p: p.center.z > .052)
modo(luva, 'DISPLACE', strength=.0019, mid_level=0); modo(luva, 'SMOOTH', factor=.35, iterations=2); me = luva.data
while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
poe('mao', mao); poe('luva', luva)
el = lambda z: (np.interp(z, [.03, .09, .25, .6, 1.15], [.0305, .034, .0475, .060, .074]), np.interp(z, [.03, .09, .25, .6, 1.15], [.0385, .0415, .0525, .064, .078]))
def tubo(nome, zs, n, f): # f(z, ang) -> fator do raio
    Vv = []; A = np.arange(n) / n * 2 * np.pi
    for z in zs: a, b = el(z); k = f(z, A); Vv += [(np.cos(t) * a * q, np.sin(t) * b * q, z) for t, q in zip(A, np.broadcast_to(k, n))]
    m = len(zs); return malha(nome, Vv, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)], None, 0)
# pano de verdade: o tubo nasce mais comprido que o braço e é solto até assentar em dobras
def manga(z0, z1, sobra, folga, n=72, passo=.0052, quadros=46, semente=1):
    r = np.random.default_rng(semente); m = int((z1 - z0) / passo); zs = np.linspace(z0, z1, m); fa = r.uniform(0, 6.3, 12); fb = r.integers(1, 5, 12); fc = r.uniform(18, 75, 12)
    o = tubo('manga', zs, n, lambda z, A: folga * (1 + .010 * sum(np.sin(fb[i] * A + fc[i] * z * (1 if i % 2 else -1) + fa[i]) for i in range(12)))); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.shape_key_add(name='base'); k = o.shape_key_add(name='solto'); zz = np.array([v.co.z for v in o.data.vertices]); c0 = np.array([v.co for v in o.data.vertices]); c0[:, 2] = z0 + (zz - z0) * (1 + sobra); k.data.foreach_set('co', c0.reshape(-1)); k.value = 0
    g = o.vertex_groups.new(name='pin'); g.add([i for i in range(len(zz)) if zz[i] < z0 + passo * 1.5 or zz[i] > z1 - passo * 1.5], 1, 'REPLACE'); dentro = tubo('dentro', np.linspace(z0 - .02, z1 + .02, 40), 48, lambda z, A: .90); dentro.modifiers.new('c', 'COLLISION'); dentro.collision.thickness_outer = .001
    md = o.modifiers.new('pano', 'CLOTH'); s = md.settings; s.quality = 8; s.mass = .18; s.tension_stiffness = 22; s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = .35; s.air_damping = 2; s.vertex_group_mass = 'pin'; s.rest_shape_key = k; md.collision_settings.distance_min = .001; md.collision_settings.use_self_collision = True; md.collision_settings.self_distance_min = .0012; S.gravity = (0, -4, 0); S.frame_start = 1; S.frame_end = quadros; md.point_cache.frame_end = quadros
    for q in range(1, quadros + 1): S.frame_set(q)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new('m2', me); S.collection.objects.link(q); q.vertex_groups.clear(); bpy.data.objects.remove(o); bpy.data.objects.remove(dentro); return q
def assenta(o, alvo): modo(o, 'SMOOTH', factor=.4, iterations=2); modo(o, 'DECIMATE', ratio=alvo / (len(o.data.polygons) * 2)); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
mg = manga(.078, 1.12, .13, 1.07); d = np.array([v.co for v in mg.data.vertices]); print('dobras', d.min(0), d.max(0)); poe('manga', assenta(mg, 5200))
mc = manga(.172, 1.12, .12, 1.09, semente=5); poe('curta', assenta(mc, 4600))
def faixa(nome, perf, n, onda=0, sem=0): # perf: (z, fator, mais metros)
    r = np.random.default_rng(sem); f = r.uniform(0, 6.3, 5); V2 = []; A = np.arange(n) / n * 2 * np.pi; on = sum(np.sin((i + 2) * A + f[i]) for i in range(5)) * onda
    for z, k, m in perf:
        a, b = el(z); V2 += [(np.cos(t) * (a * k + m + w), np.sin(t) * (b * k + m + w), z + w * 1.5) for t, w in zip(A, on)]
    m = len(perf); o = malha(nome, V2, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)], None, 50); conserta(o); return o
poe('punho', faixa('punho', [(.0480, .96, 0), (.0470, .99, .001), (.0472, 1.02, .0022), (.0485, 1.03, .0030), (.0505, 1.03, .0024), (.0515, 1.03, .0030), (.066, 1.03, .0034), (.0800, 1.03, .0032), (.0812, 1.03, .0026), (.0832, 1.03, .0032), (.0850, 1.02, .0022), (.0856, .98, 0)], 60, .00035, 2))
poe('dobra', faixa('dobra', [(.149, .99, -.001), (.1475, 1.03, .003), (.149, 1.06, .0062), (.153, 1.08, .0078), (.160, 1.09, .0076), (.165, 1.09, .0066), (.1665, 1.08, .0048), (.1672, 1.09, .0068), (.174, 1.10, .0078), (.184, 1.10, .0074), (.190, 1.09, .0058), (.192, 1.05, .002), (.190, 1.0, -.001)], 64, .0011, 4))
poe('canoluva', faixa('canoluva', [(.040, .99, .0), (.048, 1.03, .0022), (.060, 1.06, .0030), (.085, 1.12, .0050), (.112, 1.20, .0070), (.120, 1.22, .0080), (.1225, 1.22, .0072), (.121, 1.19, .0056), (.100, 1.12, .003)], 56, .0006, 7))
a, b = el(.066); bt = malha('botao', [(np.cos(t) * r, np.sin(t) * r, h) for h, r in ((0, .0052), (.0012, .0052), (.0018, .0044), (.0013, .0034)) for t in np.arange(16) / 16 * 2 * np.pi] + [(0, 0, .0012)], [(j * 16 + i, j * 16 + (i + 1) % 16, (j + 1) * 16 + (i + 1) % 16, (j + 1) * 16 + i) for j in range(3) for i in range(16)] + [(48 + i, 48 + (i + 1) % 16, 64) for i in range(16)], None, 40); t = -.9; from assa import leva
q = np.array([np.cos(t), np.sin(t), 0]); e1 = np.array([-np.sin(t), np.cos(t), 0]); e2 = np.array([0, 0, 1.]); leva(bt, np.stack([e1, e2, q, np.array([np.cos(t) * (a * 1.03 + .0034), np.sin(t) * (b * 1.03 + .0034), .066])], 1)); poe('botao', bt)
np.savez('/tmp/w/c/bracos.npz', **OUT)
