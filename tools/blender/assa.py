# Junta peças, abre um mapa só, assa cor/relevo/brilho e devolve triângulos prontos para o jogo.
import bpy, numpy as np, mathutils, math
from PIL import Image, ImageFilter
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 8; S.render.bake.margin = 6; return S
def traz(arq, objs, mats=()):
    with bpy.data.libraries.load(arq) as (a, b): b.objects = [n for n in a.objects if n in objs]; b.materials = [n for n in a.materials if n in mats]
    for o in b.objects: bpy.context.scene.collection.objects.link(o)
    return {o.name.split('.0')[0] if o.name.split('.0')[0] in objs else o.name: o for o in b.objects}
def malha(nome, V, F, mat=None, liso=40, uv=None):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.validate(); me.update(); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uv, np.float32).reshape(-1))
    alisa(o, liso); return o
def ativa(o):
    bpy.context.view_layer.update()
    for x in bpy.context.view_layer.objects:
        if x: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def alisa(o, g=40): ativa(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(g)) if g else None
def modo(o, tipo, **k):
    m = o.modifiers.new('m', tipo)
    for a, b in k.items(): setattr(m, a, b)
    ativa(o); bpy.ops.object.modifier_apply(modifier=m.name); return o
def chanfro(o, w=.0006, s=2, ang=35): return modo(o, 'BEVEL', width=w, segments=s, limit_method='ANGLE', angle_limit=math.radians(ang), harden_normals=False)
# eixo z do jogo; perfis [(z, raio)], centro (x, y)
def torno(nome, perf, c, mat, n=32, oct=0, fecha=False):
    V, F = [], []; m = len(perf)
    for z, r in perf:
        for i in range(n):
            a = i / n * 2 * math.pi + (math.pi / n if oct else 0); k = 1
            if oct and r > oct: q = (a + math.pi / 8) % (math.pi / 4) - math.pi / 8; k = math.cos(math.pi / 8) / math.cos(q) if 0 else 1 / math.cos(q) * .96
            V.append((c[0] + math.cos(a) * r * k, c[1] + math.sin(a) * r * k, z))
    for j in range(m - 1 if not fecha else m):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; d, e = ((j + 1) % m) * n + i, ((j + 1) % m) * n + (i + 1) % n; F.append((a, b, e, d))
    if not fecha:
        if perf[0][1] > 1e-5: F.append(tuple(range(n))[::-1])
        if perf[-1][1] > 1e-5: F.append(tuple((m - 1) * n + i for i in range(n)))
    o = malha(nome, V, F, mat); conserta(o); return o
def conserta(o): ativa(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
# seções ao longo do eixo z: (z, cx, cy, meia largura, meia altura, quadratura 2=oval)
def loft(nome, sec, mat, n=32, sub=6):
    S = np.array(sec, float); t = np.arange(len(S)); T = np.linspace(0, len(S) - 1, (len(S) - 1) * sub + 1)
    def cr(a):
        r = []
        for u in T:
            i = min(int(u), len(S) - 2); f = u - i; p = [a[max(0, i - 1)], a[i], a[i + 1], a[min(len(S) - 1, i + 2)]]; r.append(.5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * f ** 3))
        return np.array(r)
    Q = np.stack([cr(S[:, i]) for i in range(6)], 1); V, F = [], []; m = len(Q)
    for z, cx, cy, w, h, e in Q:
        for i in range(n): a = i / n * 2 * math.pi; c, s = math.cos(a), math.sin(a); V.append((cx + np.sign(c) * abs(c) ** (2 / e) * w, cy + np.sign(s) * abs(s) ** (2 / e) * h, z))
    for j in range(m - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; F.append((a, b, b + n, a + n))
    F += [tuple(range(n))[::-1], tuple((m - 1) * n + i for i in range(n))]; o = malha(nome, V, F, mat); conserta(o); return o
# tira de seção retangular arredondada seguindo pontos (y, z), largura w em x
def tira(nome, pts, w, esp, mat, x=0, fecha=False, k=10):
    P = np.array(pts, float); n = len(P); R = []
    for i in range(n if fecha else n - 1):
        g = (lambda j: P[j % n]) if fecha else (lambda j: P[min(max(j, 0), n - 1)]); p = [g(i - 1), g(i), g(i + 1), g(i + 2)]
        for f in np.linspace(0, 1, k, endpoint=False): R.append(.5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * f ** 3))
    if not fecha: R.append(P[-1])
    R = np.array(R); m = len(R); tg = np.gradient(R, axis=0) if not fecha else np.roll(R, -1, 0) - np.roll(R, 1, 0); tg /= np.linalg.norm(tg, axis=1)[:, None]; nn = np.stack([-tg[:, 1], tg[:, 0]], 1); V, F = [], []; pr = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; W = np.broadcast_to(w, m) if np.ndim(w) == 0 else np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(w)), w); EP = np.broadcast_to(esp, m) if np.ndim(esp) == 0 else np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(esp)), esp)
    for i in range(m):
        for a, b in pr: V.append((x + a * W[i] / 2, R[i, 0] + nn[i, 0] * b * EP[i] / 2, R[i, 1] + nn[i, 1] * b * EP[i] / 2))
    for i in range(m if fecha else m - 1):
        for j in range(4): a, b = i * 4 + j, i * 4 + (j + 1) % 4; c, d = ((i + 1) % m) * 4 + (j + 1) % 4, ((i + 1) % m) * 4 + j; F.append((a, b, c, d))
    if not fecha: F += [(3, 2, 1, 0), tuple((m - 1) * 4 + j for j in range(4))]
    o = malha(nome, V, F, mat, 50); conserta(o); return o
def caixa(nome, lo, hi, mat):
    V = [(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]; o = malha(nome, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat); conserta(o); return o
def corta(o, q): m = o.modifiers.new('b', 'BOOLEAN'); m.object = q; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; ativa(o); bpy.ops.object.modifier_apply(modifier=m.name); bpy.data.objects.remove(q); return o
# transforma a malha: M 3x4 (numpy) nos vértices, já com a matriz do objeto
def leva(o, M):
    W = np.array(o.matrix_world); me = o.data; P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; P = P @ M[:, :3].T + M[:, 3]; o.parent = None; o.matrix_world = mathutils.Matrix(); me.vertices.foreach_set('co', P.reshape(-1)); me.update(); return o
def tira_faces(o, f):
    ativa(o); me = o.data; me.polygons.foreach_set('select', [bool(f(p)) for p in me.polygons]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); me.polygons.foreach_set('select', [bool(f(p)) for p in me.polygons]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
# L: objetos; cada um com ob['peca'] (osso) por objeto ou atributo de face 'osso', e 'zona' (tinta). Assa num quadro N x N.
def assa(L, N, arq, normaliza=True, ao=.55, dens={}):
    S = bpy.context.scene
    for o in L:
        me = o.data
        for a in ('osso', 'zona'):
            if a not in me.attributes: at = me.attributes.new(a, 'INT', 'FACE'); at.data.foreach_set('value', [int(o.get(a, 0))] * len(me.polygons))
        velho = me.uv_layers[0].name if me.uv_layers else None
        if velho: me.uv_layers[velho].name = 'fonte'
        novo = me.uv_layers.new(name='atlas', do_init=True); me.uv_layers.active = novo; novo.active_render = False
        if not velho: ativa(o); me.uv_layers.active = novo; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(55), island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
        else: me.uv_layers['fonte'].active_render = True
    for o in L[1:]: o.select_set(True)
    ativa(L[0]); [o.select_set(True) for o in L]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; me = o.data; me.uv_layers.active = me.uv_layers['atlas']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', margin=5 / N, margin_method='FRACTION', shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    for m in me.materials: # imagens leem o mapa de origem; sombra e chanfro por ponto com poucas amostras, o assado já repete
        nt = m.node_tree
        for n in list(nt.nodes):
            if n.type in ('AMBIENT_OCCLUSION', 'BEVEL'): n.samples = 3
            if n.type == 'TEX_IMAGE' and not n.inputs[0].is_linked and 'fonte' in me.uv_layers: u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'fonte'; nt.links.new(u.outputs[0], n.inputs[0])
    def passa(tipo, am=8, f=None, **k):
        im = bpy.data.images.new('b', N, N, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; S.cycles.samples = am; desf = []
        for m in me.materials:
            nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; desf.append((nt, t))
            if f:
                e = nt.nodes.new('ShaderNodeEmission'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output); ant = out.inputs[0].links[0].from_socket; v = f(m, nt, e)
                if v is not None: nt.links.new(v, e.inputs[0]) if hasattr(v, 'is_linked') else setattr(e.inputs[0], 'default_value', v)
                nt.links.new(e.outputs[0], out.inputs[0]); desf.append((nt, e, ant, out))
        ativa(o); bpy.ops.object.bake(type=tipo, margin=6, **k); a = np.array(im.pixels[:], np.float32).reshape(N, N, 4)[::-1, :, :3]
        for d in desf:
            if len(d) == 4: d[0].links.new(d[2], d[3].inputs[0])
            d[0].nodes.remove(d[1])
        bpy.data.images.remove(im); return a
    def ent(nome):
        def g(m, nt, e):
            b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None); i = b.inputs[nome]
            if i.is_linked: return i.links[0].from_socket
            v = i.default_value; return tuple(v) if hasattr(v, '__len__') else (v, v, v, 1)
        return g
    at = {a: np.zeros(len(me.polygons), int) for a in ('osso', 'zona')}
    for a in at: me.attributes[a].data.foreach_get('value', at[a])
    cor = passa('EMIT', 6, ent('Base Color')); rug = passa('EMIT', 6, ent('Roughness'))[..., 0]; met = passa('EMIT', 2, ent('Metallic'))[..., 0]; nor = passa('NORMAL', 8, normal_space='TANGENT'); oc = passa('AO', 48)[..., 0]
    me.calc_loop_triangles(); n = len(me.loop_triangles); tl = np.zeros(n * 3, int); me.loop_triangles.foreach_get('loops', tl); tv = np.zeros(n * 3, int); me.loop_triangles.foreach_get('vertices', tv); tp = np.zeros(n, int); me.loop_triangles.foreach_get('polygon_index', tp)
    P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); NC = np.zeros(len(me.loops) * 3); me.corner_normals.foreach_get('vector', NC); UV = np.zeros(len(me.loops) * 2); me.uv_layers['atlas'].data.foreach_get('uv', UV); UV = UV.reshape(-1, 2)
    R = dict(p=P.reshape(-1, 3)[tv], n=NC.reshape(-1, 3)[tl], uv=np.stack([UV[tl, 0], 1 - UV[tl, 1]], 1), osso=at['osso'][tp], zona=at['zona'][tp]); R['metal'] = met[np.clip((R['uv'][:, 1].reshape(-1, 3).mean(1) * N).astype(int), 0, N - 1), np.clip((R['uv'][:, 0].reshape(-1, 3).mean(1) * N).astype(int), 0, N - 1)] > .5
    R['cor'] = cor; R['rug'] = rug; R['nor'] = nor; R['ao'] = oc; R['met'] = met; R['obj'] = o; return R
# máscara no atlas dos triângulos escolhidos
def mascara(R, sel, N, cresce=5):
    from PIL import ImageDraw; im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
    for t in R['uv'].reshape(-1, 3, 2)[sel] * N: d.polygon([tuple(p) for p in t], fill=255, outline=255)
    return np.asarray(im.filter(ImageFilter.MaxFilter(cresce * 2 + 1))) > 0
