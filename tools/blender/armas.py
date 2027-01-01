# Armas do jogo: revólver (Detective Special, CC0, cano refeito), winchester (Colt Lightning, CC0, com alavanca) e escopeta de dois canos feita aqui.
# Uso: python armas.py rev|win|esc  -> /tmp/w/c/a_*.npz + imagens; depois tools/blender/monta.py
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy; from assa import *
AS = os.environ.get('ARMAS', '/tmp/as/arma/'); LR = AS + 'lr/colt_lightning139.blend'; OUT = '/tmp/w/c/'; qual = sys.argv[-1]; S = limpa()
AZ, AM, AW = 'OldBluedMetal', 'OldMetal', 'OldWood'
def centros(o): me = o.data; c = np.zeros(len(me.polygons) * 3); me.polygons.foreach_get('center', c); return c.reshape(-1, 3)
def grupo(o): me = o.data; g = [max(v.groups, key=lambda q: q.weight).group if v.groups else -1 for v in me.vertices]; return np.array([g[p.vertices[0]] for p in me.polygons]), [x.name for x in o.vertex_groups]
def marca(o, a, v): me = o.data; at = me.attributes.get(a) or me.attributes.new(a, 'INT', 'FACE'); at.data.foreach_set('value', np.broadcast_to(np.asarray(v, int), len(me.polygons)).copy())
def copia(o, nome): q = o.copy(); q.data = o.data.copy(); q.name = nome; S.collection.objects.link(q); return q
def amostra(img, o): # canal 0 da imagem no centro de cada face
    im = bpy.data.images[img]; w, h = im.size; A = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[..., 0]; me = o.data; U = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2); return np.array([A[int(min(h - 1, max(0, (u := U[list(p.loop_indices)].mean(0))[1] * h))), int(min(w - 1, max(0, u[0] * w)))] for p in me.polygons])
def pronto(o, osso, zona):
    for a, v in (('osso', osso), ('zona', zona)):
        if a not in o.data.attributes: marca(o, a, v)
    return o
def grava(nome, R):
    np.savez(OUT + 'a_%s.npz' % nome, **{k: R[k] for k in ('p', 'n', 'uv', 'osso', 'zona', 'cor', 'rug', 'nor', 'ao', 'met')}); print(nome, len(R['osso']), 'triangulos')
def limpa_mod(o):
    for m in list(o.modifiers): o.modifiers.remove(m)
    o.vertex_groups.clear() if 0 else None; return o
def escala_mat(m, k): # materiais do rifle foram feitos no eixo dele; aqui só muda a escala do ruído
    return m
def eixo(): # os materiais do rifle correm no eixo y dele; este vazio leva o espaço do jogo para lá
    e = bpy.data.objects.new('eixo', None); S.collection.objects.link(e); K = 1.06; e.matrix_world = mathutils.Matrix(((-K, 0, 0, 0), (0, 0, K, .06), (0, K, 0, -.05 - .042 * K), (0, 0, 0, 1))); bpy.context.view_layer.update()
    for n in (AZ, AM, AW):
        m = bpy.data.materials.get(n)
        for q in (m.node_tree.nodes if m else []):
            if q.type == 'TEX_COORD': q.object = e
if qual == 'rev':
    D = traz(AS + 'ds/ds.blend', ['Revolver']); M = traz(LR, [], [AZ]); az = bpy.data.materials[AZ]; o = limpa_mod(D['Revolver']); K = 1.32; leva(o, np.array([[K, 0, 0, 0], [0, 0, K, .045 - .0359 * K], [0, -K, 0, -.063]]))
    C = centros(o); G, N = grupo(o); mi = np.array([p.material_index for p in o.data.polygons]); y0 = lambda g: (-.063 - g) / K # volta ao eixo do modelo
    osso = np.zeros(len(G), int); ym = -(C[:, 2] + .063) / K; osso[G == N.index('Hammer')] = 4; osso[G == N.index('Trigger')] = 5; osso[G == N.index('Hinge')] = 1; cy = G == N.index('Cylinder'); osso[cy] = 2; osso[cy & (ym > .0475)] = 3
    bal = mi == 1; ang = np.degrees(np.arctan2(C[:, 1] - .045, C[:, 0])) - 30; osso[bal] = 6 + (np.round(ang[bal] / 60).astype(int) - 1) % 6
    met = amostra('Metalness.png', o); zona = np.where(met < .5, 3, 1); zona[cy | (osso == 1)] = 2; zona[(osso == 4) | (osso == 5)] = 4; zona[bal] = 5; zona[osso == 3] = 4; marca(o, 'osso', osso); marca(o, 'zona', zona)
    fora = (ym > .0572) & np.isin(osso, [0]); tira_faces(o, lambda p: fora[p.index])
    # tambor, berço e balas giram -30 graus para as câmaras caírem nos ossos
    me = o.data; pv = set(); at = me.attributes['osso'].data
    for p in me.polygons:
        if at[p.index].value in (2, 3, 6, 7, 8, 9, 10, 11): pv.update(p.vertices)
    c, s = math.cos(-math.pi / 6), math.sin(-math.pi / 6)
    for v in pv: q = me.vertices[v].co; x, y = q.x, q.y - .045; q.x = x * c - y * s; q.y = x * s + y * c + .045
    me.update(); B = .0615; L = [o]
    def cano(nome, zf, r0, r1, z, oct=0, massa=1):
        b = torno(nome, [(-.128, .0006), (-.128, r0 * 1.06), (-.141, r0 * 1.06), (-.146, r0), (zf + .004, r1), (zf + .0008, r1 * .97), (zf, r1 * .82), (zf, .0064), (zf + .001, .006), (zf + .06, .006), (zf + .06, .0006)], (0, B), az, 40, .0066 if oct else 0); marca(b, 'zona', z); L.append(pronto(b, 0, z))
        r = r1 * (1.0 if not oct else .96); m = tira(nome + 'm', [(B + r - .001, zf + .012), (B + r + .0085 * massa, zf + .0165), (B + r + .0095 * massa, zf + .022), (B + r + .002, zf + .036), (B + r - .001, zf + .040)], .0028, .003, az); bpy.data.objects.remove(m); V = [(-1, B + r - .0015, zf + .010), (-1, B + r + .0098 * massa, zf + .019), (-1, B + r + .0098 * massa, zf + .024), (-1, B + r - .0015, zf + .040)]; w = .0014; VV = [(x * w, y, zz) for x in (-1, 1) for _, y, zz in V]; m = malha(nome + 'mira', VV, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], az); conserta(m); chanfro(m, .0004, 2); L.append(pronto(m, 0, z))
    for i, (zf, r0, r1, oc, mm) in enumerate([(-.36, .0120, .0098, 0, .64), (-.315, .0118, .0102, 0, .6), (-.345, .0122, .0108, 1, .56), (-.35, .0116, .0098, 1, .62)]): cano('cano%d' % i, zf, r0, r1, 10 + i, oc, mm)
    # cartucho solto na mão: cópia de uma bala, com o aro na origem
    bo = copia(o, 'bala'); at = [a.value for a in bo.data.attributes['osso'].data]; tira_faces(bo, lambda p: at[p.index] != 6); P = np.array([v.co for v in bo.data.vertices]); m0 = (P.min(0) + P.max(0)) / 2
    for v in bo.data.vertices: v.co = (v.co.x - m0[0], v.co.y - m0[1], v.co.z - P[:, 2].max())
    marca(bo, 'osso', 12); L.append(bo); R = assa(L, 1024, 'rev'); print('aro da bala em z', P[:, 2].max(), 'raio', np.hypot(m0[0], m0[1] - .045), 'ang', math.degrees(math.atan2(m0[1] - .045, m0[0]))); grava('rev', R)
if qual == 'win':
    D = traz(LR, ['LightningRifle'], [AZ, AM, AW]); az = bpy.data.materials[AZ]; o = limpa_mod(D['LightningRifle']); eixo(); K = 1.06; leva(o, np.array([[-K, 0, 0, 0], [0, 0, K, .06], [0, K, 0, -.05 - .042 * K]]))
    C = centros(o); G, N = grupo(o); met = amostra('MetalnessLow.png', o) > .5; ym = (C[:, 2] + .05) / K + .042; zm = (C[:, 1] - .06) / K; osso = np.zeros(len(G), int); osso[G == N.index('Hammer')] = 2; osso[G == N.index('Trigger')] = 4; osso[G == N.index('LoadingGate')] = 5; osso[((G == N.index('Pump')) & met & (ym > -.06)) | (G == N.index('Pin'))] = 3
    zona = np.where(met, 1, 3); zona[met & (osso == 0) & (ym > -.052) & (ym < .085)] = 2; zona[np.isin(osso, [2, 3, 4])] = 4; zona[osso == 5] = 2; zona[met & (ym > .35)] = 4; marca(o, 'osso', osso); marca(o, 'zona', zona); bomba = (G == N.index('Pump')) & (ym < -.06); idx = set()
    guarda = (osso == 0) & met & (zm < -.0425) & (ym > -.01) & (ym < .078); hastes = bomba & met
    # empunhadura da frente encosta na caixa e cobre as hastes
    for p in o.data.polygons:
        if bomba[p.index] and not hastes[p.index]: idx.update(p.vertices)
    for v in idx: q = o.data.vertices[v].co; y = (q.z + .05) / K + .042; y = -.049 + (y + .0955) * 1.42; q.z = -.05 + (y - .042) * K
    tira_faces(o, lambda p: guarda[p.index] or hastes[p.index]); met = met[~(guarda | hastes)]; mad = copia(o, 'mad'); tira_faces(mad, lambda p: met[p.index]); tira_faces(o, lambda p: not met[p.index]); L = [o]
    w = .0078; pl = tira('pl', [(.0168, -.137), (.0168, -.10), (.0166, -.084)], .012, .0042, az); g1 = tira('g1', [(.0168, -.092), (.0095, -.089), (-.011, -.082), (-.0215, -.062), (-.0215, -.040), (-.013, -.024), (.003, -.0165), (.010, -.010)], w, .0032, az); g2 = tira('g2', [(-.011, -.0225), (-.0245, -.012), (-.046, .004), (-.061, .028), (-.0665, .054), (-.061, .076), (-.046, .0905), (-.0335, .086), (-.030, .074)], w, .0034, az, k=8)
    for q in (pl, g1, g2): chanfro(q, .0011, 2, 50); L.append(pronto(q, 1, 5))
    # cartucho da mão e cápsula que salta
    la = bpy.data.materials[AM]
    for b, ponta in ((6, 1), (7, 0)):
        q = torno('c%d' % b, [(0, .0004), (0, .0058), (-.0012, .0060), (-.0022, .0050), (-.0235, .0049)] + ([(-.0236, .0046), (-.0285, .0044), (-.0325, .0030), (-.0335, .0004)] if ponta else [(-.0235, .0043), (-.006, .0043), (-.006, .0004)]), (0, 0), la, 18); marca(q, 'zona', np.where(centros(q)[:, 2] < -.02355, 6, 7)); L.append(pronto(q, b, 7))
    R = assa(L, 1024, 'win'); grava('win', R); S.collection.objects.unlink(R['obj'])
    # madeiras: coronha e guarda da winchester mais as da escopeta num quadro só
    aw = bpy.data.materials[AW]; pronto(mad, 0, 3); marca(mad, 'osso', 20)
    cor = loft('coronha', [(.018, 0, .0445, .0150, .0265, 3.2), (.030, 0, .0415, .0158, .0255, 3), (.055, 0, .0335, .0150, .0200, 2.3), (.090, 0, .0225, .0148, .0182, 2.1), (.13, 0, .0115, .0160, .0205, 2.1), (.18, 0, -.0005, .0185, .0300, 2.3), (.25, 0, -.0130, .0205, .0430, 2.5), (.33, 0, -.0245, .0210, .0560, 2.7), (.372, 0, -.0295, .0205, .0610, 2.8)], aw, 36, 7)
    fus = loft('fuste', [(-.118, 0, .0320, .0185, .0160, 2.6), (-.135, 0, .0315, .0205, .0175, 2.6), (-.19, 0, .0320, .0200, .0168, 2.5), (-.26, 0, .0340, .0182, .0140, 2.4), (-.315, 0, .0365, .0160, .0110, 2.3), (-.332, 0, .0385, .0125, .0080, 2.2), (-.338, 0, .0400, .0060, .0040, 2)], aw, 36, 6); marca(cor, 'osso', 30); marca(fus, 'osso', 31)
    for q in (cor, fus): pronto(q, 0, 3)
    R = assa([mad, cor, fus], 1024, 'mad'); grava('mad', R)
if qual == 'esc':
    traz(LR, [], [AZ, AM]); eixo(); az = bpy.data.materials[AZ]; la = bpy.data.materials[AM]; L = []; add = lambda o, b, z, ch=0: (chanfro(o, ch, 2) if ch else 0, L.append(pronto(o, b, z)))[0]
    zb, yb, xb = -.0497, .058, .0142
    for s in (-1, 1): add(torno('cano', [(zb, .0128), (zb, .01445), (zb - .004, .0146), (-.13, .0140), (-.30, .0125), (-.60, .01165), (-.628, .0118), (-.63, .0112), (-.63, .0094), (-.628, .0092), (-.124, .0094), (-.116, .0107), (zb - .0016, .0109), (zb - .0016, .0122)], (s * xb, yb), az, 36, fecha=True), 1, 1)
    add(loft('friso', [(zb - .001, 0, .0712, .0052, .0026, 5), (-.2, 0, .0690, .0046, .0024, 5), (-.45, 0, .0677, .0040, .0022, 5), (-.63, 0, .0671, .0038, .0021, 5)], az, 20, 4), 1, 1); add(loft('friso2', [(-.12, 0, .0470, .0050, .0040, 4), (-.4, 0, .0485, .0042, .0036, 4), (-.63, 0, .0492, .0038, .0034, 4)], az, 16, 3), 1, 1)
    m = torno('miraf', [(-.0022, .0004), (-.0020, .0012), (-.0012, .0019), (0, .0022), (.0012, .0019), (.0020, .0012), (.0022, .0004)], (0, 0), la, 12); leva(m, np.array([[1, 0, 0, 0], [0, 1, 0, .0702], [0, 0, 1, -.618]])); add(m, 1, 6)
    lump = caixa('lump', (-.0052, .0225, -.098), (.0052, .0480, zb), az); add(lump, 1, 4, .0008)
    # báscula: barra de baixo e culatra
    bar = loft('barra', [(-.1215, 0, .0262, .0170, .0105, 6), (-.119, 0, .0258, .0192, .0122, 6), (-.09, 0, .0252, .0202, .0135, 6), (-.055, 0, .0245, .0206, .0146, 6), (-.049, 0, .0245, .0206, .0146, 6)], az, 40, 4); add(corta(bar, caixa('q', (-.0056, .02, -.1), (.0056, .06, -.048), az)), 0, 2, .0006)
    cul = loft('culatra', [(-.0494, 0, .0418, .0222, .0325, 5), (-.040, 0, .0420, .0224, .0328, 5), (-.022, 0, .0428, .0205, .0308, 4.4), (-.004, 0, .0437, .0182, .0288, 4), (.012, 0, .0440, .0166, .0274, 3.6), (.021, 0, .0436, .0158, .0268, 3.3)], az, 44, 6); add(cul, 0, 2, .0006)
    for s in (-1, 1):
        f = loft('fen', [(-.0494, s * .0150, .0585, .0140, .0152, 2.2), (-.044, s * .0150, .0585, .0143, .0154, 2.2), (-.034, s * .0140, .0570, .0125, .0138, 2.1), (-.026, s * .0125, .0545, .0085, .0095, 2), (-.022, s * .0120, .0530, .003, .0035, 2)], az, 28, 5); add(f, 0, 2)
        pl = loft('chapa', [(-.075, 0, .0300, .0035, .0055, 3), (-.068, 0, .0300, .0090, .0092, 3), (-.04, 0, .0350, .0165, .0135, 3), (-.01, 0, .0385, .0168, .0145, 3), (.012, 0, .0400, .0120, .0105, 3), (.024, 0, .0405, .0040, .0045, 3)], az, 24, 5); bpy.data.objects.remove(pl)
        for (z, y, r) in ((-.097, .0245, .0040), (-.008, .0300, .0026), (.008, .0405, .0022), (-.030, .0265, .0024)):
            x0 = .0199 if z < -.05 else .0196 if z < -.02 else .0178; p = torno('pf', [(-.002, .0004), (-.002, r), (.0011, r), (.0016, r * .8), (.0016, .0004)], (0, 0), az, 20); q = caixa('q', (-.0004, -r, .0009), (.0004, r, .003), az); corta(p, q); leva(p, np.array([[0, 0, s, s * x0], [0, 1, 0, y], [-s, 0, 0, z]])); add(p, 0, 4)
        # cão de fora: corpo em S com a crista para trás
        h = tira('cao', [(.0440, .0035), (.0520, -.0015), (.0620, -.0060), (.0715, -.0100), (.0775, -.0150)], [.0062, .0062, .0058, .0052, .0058], [.0120, .0105, .0078, .0070, .0082], la, s * .0232, k=6); modo(h, 'SUBSURF', levels=1, render_levels=1); add(h, 2 if s < 0 else 3, 4); e = tira('crista', [(.0735, -.0105), (.0800, -.0045), (.0835, .0035), (.0850, .0095)], [.0042, .0040, .0052, .0066], [.0060, .0042, .0030, .0020], la, s * .0232, k=6); modo(e, 'SUBSURF', levels=1, render_levels=1); add(e, 2 if s < 0 else 3, 4)
        b = torno('eixo', [(-.0042, .0004), (-.0042, .0058), (.0040, .0058), (.0048, .0046), (.0048, .0004)], (0, 0), la, 24); leva(b, np.array([[0, 0, s, s * .0232], [0, 1, 0, .0480], [-s, 0, 0, .0015]])); add(b, 2 if s < 0 else 3, 4)
        t = tira('gat', [(.0200, -.016 + s * .009), (.0080, -.0155 + s * .009), (-.0020, -.0125 + s * .009), (-.0085, -.0175 + s * .009)], [.0042, .0042, .0046, .0036], [.0050, .0042, .0034, .0022], la, s * .0036, k=6); modo(t, 'SUBSURF', levels=1, render_levels=1); add(t, 5, 4)
    add(tira('guardamato', [(.0150, -.047), (.0095, -.043), (-.0060, -.0385), (-.0180, -.027), (-.0210, -.006), (-.0185, .012), (-.0090, .024), (.0030, .031), (.0120, .046), (.0105, .066)], [.0110, .0090, .0100, .0118, .0118, .0112, .0100, .0092, .0090, .0070], .0024, az, k=8), 0, 5, .0008)
    ch = loft('chave', [(-.0190, 0, .0755, .0042, .0018, 3), (-.0125, 0, .0762, .0066, .0024, 3), (-.002, 0, .0752, .0048, .0024, 3), (.014, 0, .0728, .0038, .0022, 3), (.026, 0, .0712, .0052, .0024, 3), (.032, 0, .0712, .0060, .0030, 2.4), (.035, 0, .0712, .0035, .0018, 2)], la, 20, 6); add(ch, 4, 4)
    add(loft('soleira', [(.370, 0, -.0295, .0207, .0613, 2.8), (.3755, 0, -.0298, .0207, .0613, 2.8), (.378, 0, -.0298, .0190, .0596, 2.8)], az, 36, 2), 0, 4); add(loft('ponteira', [(-.3345, 0, .0392, .0120, .0076, 2.2), (-.341, 0, .0405, .0100, .0060, 2.1), (-.3445, 0, .0415, .0040, .0026, 2)], az, 24, 3), 1, 4)
    for b, x in ((6, -xb), (7, xb), (8, 0)):
        q = torno('cart', [(0, .0004), (0, .0113), (-.0014, .0116), (-.0022, .0104), (-.0130, .0103), (-.0132, .0100), (-.0600, .0099), (-.0618, .0088), (-.0606, .0070), (-.0600, .0004)], (0, 0), la, 24); marca(q, 'zona', np.where(centros(q)[:, 2] < -.0131, 8, 7)); leva(q, np.array([[1, 0, 0, x], [0, 1, 0, yb if b < 8 else 0], [0, 0, 1, zb if b < 8 else 0]])); add(q, b, 7)
    R = assa(L, 1024, 'esc'); grava('esc', R)
