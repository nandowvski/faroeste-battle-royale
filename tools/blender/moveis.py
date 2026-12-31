# Móveis e objetos: modelos da Poly Haven (CC0) mais os feitos aqui (piano, bar, garrafas), enxutos e num arquivo só.
# uso: python (com bpy) tools/blender/moveis.py <pasta dos modelos> <pasta das texturas> <saída>  -> moveis.bin, moveis/<n>.webp
import bpy, bmesh, sys, os, json, math, struct, numpy as np, mathutils
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
M, T, OUT = sys.argv[1:4]; SO = set(sys.argv[4].split(',')) if len(sys.argv) > 4 else None; LADO = 512
os.makedirs(OUT + '/moveis', exist_ok=True)
# nome: (modelo, triângulos, opções). cor: pinta por cima mantendo a claridade; so: só estes objetos; e: escala
L = {
 'mesa_redonda': ('round_wooden_table_01', 1500, {}), 'cadeira': ('painted_wooden_chair_02', 1246, {'cor': (.135, .062, .028), 'e': .82}), 'cadeira2': ('painted_wooden_chair_01', 724, {'cor': (.10, .046, .024)}), 'banqueta': ('bar_chair_round_01', 1300, {}), 'banquinho': ('wooden_stool_01', 1100, {}),
 'mesa': ('painted_wooden_table', 600, {'cor': (.18, .092, .044), 'e': .82}), 'mesa_p': ('wooden_table_02', 196, {'cor': (.16, .08, .04)}), 'aparador': ('small_wooden_table_01', 1000, {'cor': (.17, .09, .045), 'e': 1.3}), 'registradora': ('CashRegister_01', 2600, {'cor': (.34, .21, .09), 'metal': .75}),
 'cama': ('old_bed_frame', 3000, {}), 'balanco': ('Rockingchair_01', 2200, {}), 'lampiao': ('Lantern_01', 1400, {}), 'lampiao2': ('wooden_lantern_01', 1700, {}), 'lamp_oleo': ('vintage_oil_lamp', 1800, {}), 'lustre': ('lantern_chandelier_01', 2200, {}),
 'garrafa1': ('wine_bottles_01', 420, {'so': ['wine_bottles_01_alsace']}), 'garrafa2': ('wine_bottles_01', 420, {'so': ['wine_bottles_01_bordeaux']}), 'garrafa3': ('wine_bottles_01', 420, {'so': ['wine_bottles_01_burgundy']}), 'garrafa4': ('wine_bottles_01', 420, {'so': ['wine_bottles_01_champagne']}),
 'taca': ('brass_goblets', 420, {'so': ['brass_goblet_01']}), 'relogio': ('mantel_clock_01', 1500, {}), 'relogio_pe': ('vintage_grandfather_clock_01', 2800, {}), 'quadro1': ('fancy_picture_frame_01', 900, {}), 'quadro2': ('fancy_picture_frame_02', 1700, {'dupla': 1}), 'espelho': ('ornate_mirror_01', 1300, {'dupla': 1}), 'touro': ('bull_head', 2400, {}),
 'estante': ('wooden_bookshelf_worn', 2000, {}), 'cristaleira': ('vintage_cabinet_01', 4200, {}), 'armario': ('painted_wooden_cabinet', 1800, {}), 'gaveteiro': ('vintage_wooden_drawer_01', 1800, {}), 'livros': ('book_encyclopedia_set_01', 1800, {}),
 'barril': ('wine_barrel_01', 1700, {}), 'barril2': ('wooden_barrels_01', 1300, {'so': ['wooden_barrels_01_barrel01']}), 'bau_p': ('wooden_crate_01', 1500, {}), 'caixote': ('wooden_crate_02', 1300, {}), 'balde': ('wooden_bucket_01', 1000, {}), 'tina': ('wooden_bucket_02', 1300, {}),
 'vaso': ('ceramic_vase_01', 500, {}), 'jarro': ('jug_01', 700, {}), 'castical': ('brass_candleholders', 700, {'so': ['brass_candleholder_01']}), 'castical3': ('brass_candleholders', 1700, {'so': ['brass_candleholder_02']}), 'castical5': ('brass_candleholders', 2600, {'so': ['brass_candleholder_03']}),
 'bau': ('treasure_chest', 3000, {}), 'malas': ('vintage_suitcase', 1600, {}), 'cesta': ('wicker_basket_01', 1500, {}), 'machado': ('wooden_axe', 500, {}), 'picareta': ('picke_dirty_01', 700, {}), 'pa': ('rusted_spade_01', 700, {}), 'escadinha': ('wooden_ladder', 1100, {}),
 'barbeiro': ('BarberShopChair_01', 3000, {}), 'fogao_barril': ('barrel_stove', 1300, {}), 'panela': ('brass_pan_01', 600, {}), 'leite': ('metal_jug', 900, {}), 'vassoura': ('wooden_broom', 1200, {}), 'poltrona': ('GreenChair_01', 2200, {}), 'sofa': ('Sofa_01', 2400, {'cor': (.23, .055, .045), 'k': .75}), 'criado': ('painted_wooden_nightstand', 470, {}), 'criado2': ('ClassicNightstand_01', 1200, {}),
 'lousa': ('standing_chalkboard_01', 900, {}), 'roca': ('spinning_wheel_01', 2600, {}), 'banco': ('painted_wooden_bench', 630, {'cor': (.16, .085, .042)}), 'fogueira': ('stone_fire_pit', 1300, {}), 'cavalo_bronze': ('horse_statue_01', 1100, {}), 'poste_rua': ('street_lamp_01', 2600, {}), 'cepo': ('tree_stump_01', 1500, {}), 'relogio_p': ('wall_clock', 700, {}), 'bandeja': ('wooden_bowl_01', 700, {}), 'torno': ('bench_vice_01', 900, {}), 'serrote': ('handsaw_wood', 500, {}),
}
CAM = []; SAIDA = []; DADOS = bytearray()   # camadas de textura, objetos, geometria
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - .055)
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def le(p, modo='RGB', lado=LADO): return np.asarray(Image.open(p).convert(modo).resize((lado, lado), Image.LANCZOS), 'f4') / 255
def camada(chave, cor, nor, arm, op):
    for i, c in enumerate(CAM):
        if c['k'] == chave: return i
    if op.get('cor'): l = (lin(cor) * [.3, .59, .11]).sum(-1, keepdims=True); l = l / l.mean(); k = op.get('k', .85); cor = srgb(np.clip(lin(cor) / (lin(cor).mean((0, 1)) + 1e-3) * np.array(op['cor']) * (1 - k) + np.array(op['cor']) * l * k, 0, 1))
    met = arm[..., 2]; met = np.maximum(met, op['metal']) if 'metal' in op else met
    i = len(CAM); q = lambda a, m='RGB': Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8'), m)
    # a: cor em RGB. b: relevo x, relevo y, sombra de canto. c: aspereza, metal, brilho próprio
    q(cor).save(f'{OUT}/moveis/a{i}.webp', quality=80, method=6); q(np.stack([nor[..., 0], nor[..., 1], arm[..., 0]], -1)).save(f'{OUT}/moveis/b{i}.webp', quality=80, method=6); q(np.stack([arm[..., 1], met, op.get('brilho', np.zeros_like(met))], -1)).save(f'{OUT}/moveis/c{i}.webp', quality=70, method=6)
    CAM.append({'k': chave, 'v': 1 if op.get('v') or chave in ('feito:vidro', 'feito:ambar', 'feito:verde', 'feito:agua') else 0}); return i
def mat_camada(m, op, nome):
    nt = m.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); W = {}
    def acha(s, prof=0):
        for k in s.links:
            n = k.from_node
            if n.type == 'TEX_IMAGE': return n.image
            for e in n.inputs:
                if prof < 4 and e.is_linked:
                    r = acha(e, prof + 1)
                    if r: return r
    c = acha(bs.inputs['Base Color']); n = acha(bs.inputs['Normal']); r = acha(bs.inputs['Roughness']); un = lambda v: np.ones((LADO, LADO, 3), 'f4') * np.array(v, 'f4')
    cam = lambda i: bpy.path.abspath(i.filepath)
    C = le(cam(c)) if c else un([srgb(np.array(v)) for v in bs.inputs['Base Color'].default_value[:3]]); N = le(cam(n)) if n else un([.5, .5, 1]); A = le(cam(r)) if r else un([1, bs.inputs['Roughness'].default_value, bs.inputs['Metallic'].default_value])
    vidro = bs.inputs['Transmission Weight'].default_value > .3 or 'glass' in m.name.lower()
    if vidro and not c: C = un([.75, .78, .74]); A = un([1, .06, .0])
    if vidro and ('garrafa' in nome or 'lamp' in nome): A = np.stack([A[..., 0], A[..., 1] * .3, A[..., 2]], -1)
    if 'lamp' in nome or nome == 'lustre' or nome == 'poste_rua':
        if vidro or 'flame' in m.name.lower() or 'bulb' in m.name.lower(): op = {**op, 'brilho': np.full((LADO, LADO), .85, 'f4')}; C = un([1., .72, .36]); vidro = 0
    return camada(m.name + str(op.get('cor', '')), C, N, A, {**op, 'v': 1} if vidro else op)
def grava(nome, me, camadas, extra=None):
    global DADOS
    me.calc_loop_triangles(); nl = len(me.loops); P = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); vi = np.empty(nl, 'i4'); me.loops.foreach_get('vertex_index', vi); NR = np.empty(nl * 3, 'f4'); me.corner_normals.foreach_get('vector', NR); NR = NR.reshape(-1, 3); UV = np.zeros(nl * 2, 'f4'); me.uv_layers.active.data.foreach_get('uv', UV); UV = UV.reshape(-1, 2)
    tr = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', tr); mi = np.empty(len(me.loop_triangles), 'i4'); me.loop_triangles.foreach_get('material_index', mi); cam = np.array(camadas)[np.repeat(mi, 3)]
    X = np.zeros(nl); at = me.attributes.get('extra')
    if at: v = np.empty(len(me.vertices), 'f4'); at.data.foreach_get('value', v); X = v[vi]
    # z para cima no Blender, y para cima no jogo; junta cantos iguais
    p = P[vi][:, [0, 2, 1]] * [1, 1, -1]; n = NR[:, [0, 2, 1]] * [1, 1, -1]; uv = UV * [1, -1] + [0, 1]; V = np.concatenate([p[tr], np.round(n[tr] * 120) / 120, uv[tr], cam[:, None], X[tr][:, None]], 1); K = np.round(V * [4000, 4000, 4000, 120, 120, 120, 4096, 4096, 1, 1]).astype('i8'); _, ix, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); V = V[ix]; inv = inv.reshape(-1)
    lo, hi = V[:, :3].min(0), V[:, :3].max(0); q = np.round((V[:, :3] - lo) / np.maximum(hi - lo, 1e-6) * 65535).astype('<u2'); nn = np.clip(np.round(V[:, 3:6] * 127), -127, 127).astype('i1'); u0, u1 = V[:, 6:8].min(0), V[:, 6:8].max(0); qu = np.round((V[:, 6:8] - u0) / np.maximum(u1 - u0, 1e-6) * 65535).astype('<u2'); cm = V[:, 8:10].astype('u1')
    h = {'nome': nome, 'n': len(V), 'i': len(inv), 'lo': lo.round(4).tolist(), 'hi': hi.round(4).tolist(), 'u0': u0.round(5).tolist(), 'u1': u1.round(5).tolist(), 'o': len(DADOS)}
    if extra: h.update(extra)
    for a in (q, qu, nn, cm, inv.astype('<u2' if len(V) < 65536 else '<u4')): DADOS += a.tobytes(); DADOS += b'\0' * (-len(DADOS) % 4)
    SAIDA.append(h); print(nome, len(V), 'vértices', len(inv) // 3, 'tri', (hi - lo).round(2).tolist(), flush=True)
def junta(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    return bpy.context.view_layer.objects.active
def modelo(nome, mod, tri, op):
    limpa(); bpy.ops.import_scene.gltf(filepath=f'{M}/{mod}/{mod}.gltf'); obs = [o for o in bpy.data.objects if o.type == 'MESH' and (not op.get('so') or o.name in op['so'])]; bpy.context.view_layer.update()
    for o in obs: w = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.shape_key_clear(); o.data.transform(w); o.matrix_world = mathutils.Matrix()
    o = junta(obs); me = o.data; t = sum(len(p.vertices) - 2 for p in me.polygons)
    if t > tri * 1.05: b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(me); b.free(); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tri / t; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); me = o.data
    P = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); lo, hi = P.min(0), P.max(0); P -= [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]; P *= op.get('e', 1); me.vertices.foreach_set('co', P.ravel()); me.update()
    if op.get('dupla'): b = bmesh.new(); b.from_mesh(me); r = bmesh.ops.duplicate(b, geom=b.verts[:] + b.edges[:] + b.faces[:]); bmesh.ops.reverse_faces(b, faces=[f for f in r['geom'] if isinstance(f, bmesh.types.BMFace)]); b.to_mesh(me); b.free()
    grava(nome, me, [mat_camada(m, op, nome) for m in me.materials])
if __name__ == '__main__':
    for k, (mod, tri, op) in L.items():
        if not SO or k in SO: modelo(k, mod, tri, op)
    import feitos; feitos.tudo(sys.modules['__main__'], T, SO)
    I = bytearray(); X = []
    for i in range(len(CAM)):
        for k in 'abc': d = open(f'{OUT}/moveis/{k}{i}.webp', 'rb').read(); X.append([len(I), len(d)]); I += d
    open(OUT + '/moveis.img', 'wb').write(I)
    J = json.dumps({'camadas': len(CAM), 'vidro': [i for i, c in enumerate(CAM) if c['v']], 'tex': X, 'objetos': SAIDA}, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4); open(OUT + '/moveis.bin', 'wb').write(struct.pack('<I', len(J)) + J + DADOS); print('camadas', len(CAM), 'arquivo', (len(J) + len(DADOS)) // 1024, 'KB', 'texturas', sum(os.path.getsize(f'{OUT}/moveis/{f}') for f in os.listdir(OUT + '/moveis')) // 1024, 'KB')
