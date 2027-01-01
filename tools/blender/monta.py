# Monta assets/armas.bin, assets/maos.bin e assets/corpo.img (texturas em camadas) a partir do que os outros scripts assaram.
# Uso: python monta.py [armas] [maos] [img]
import sys, os, json, io; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy; from PIL import Image, ImageFilter
from assa import malha, modo, mascara, conserta
RAIZ = os.path.abspath(os.path.dirname(__file__) + '/../..'); T = '/tmp/w/c/'; faz = (sys.argv[1:] or ['armas', 'maos', 'img']) if __name__ == '__main__' else []; L8 = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
CAM = {'mao': 1, 'rev': 2, 'win': 3, 'mad': 4, 'esc': 5}
SUP = {'metal': 1, 'madeira': 3, 'couro': 4, 'pano': 5, 'pele': 6, 'liso': 0, 'marfim': 7}
class Bin:
    def __init__(s): s.h = []; s.b = bytearray(); s.ja = {}
    def bota(s, a): # dados iguais entram uma vez só
        d = a.tobytes(); k = hash(d)
        if k not in s.ja: s.b += b'\0' * (-len(s.b) % 4); s.ja[k] = len(s.b); s.b += d
        return s.ja[k]
    def grupo(s, m, g, p, n, cor, uv=None, camada=0, si=None, sw=None, t='', e=30000):
        N = len(p); al = np.broadcast_to(np.asarray(cor, float), (N, 4)); c = np.clip(np.concatenate([L8(np.clip(al[:, :3], 0, 1)) * 255, al[:, 3:]], 1) + .5, 0, 255).astype(np.uint8); nn = n / (np.linalg.norm(n, axis=1)[:, None] + 1e-9); q = np.zeros((N, 4), np.int8); q[:, :3] = np.round(nn * 127)
        h = dict(m=m, g=g, t=t, n=N, e=e, p=s.bota(np.round(p * e).astype(np.int16)), nr=s.bota(q), c=s.bota(c))
        if uv is not None: h['u'] = s.bota(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)); h['l'] = camada
        if si is not None: h['si'] = s.bota(si.astype(np.uint8)); h['sw'] = s.bota(sw.astype(np.uint8))
        else: h['si'] = h['sw'] = -1
        s.h.append(h)
    def grava(s, f): j = json.dumps(s.h, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); d = len(j).to_bytes(4, 'little') + j + bytes(s.b); open(f, 'wb').write(d); print(f, len(d) // 1024, 'KB')
def osso1(o): si = np.zeros((len(o), 4), int); si[:, 0] = o; sw = np.zeros((len(o), 4), int); sw[:, 0] = 255; return si, sw
def simplifica(p, n, uv, k, razao): # versão leve: k é um rótulo por triângulo que precisa sobreviver
    o = malha('q', p, np.arange(len(p)).reshape(-1, 3), None, 0, uv); ks, ki = np.unique(k, return_inverse=True)
    for i in range(len(ks)): o.data.materials.append(bpy.data.materials.new('k%d' % i))
    o.data.polygons.foreach_set('material_index', ki); conserta(o) if 0 else None; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=2e-5); bpy.ops.object.mode_set(mode='OBJECT'); modo(o, 'DECIMATE', ratio=razao); bpy.ops.object.shade_smooth_by_angle(angle=.8); me = o.data; me.calc_loop_triangles(); N = len(me.loop_triangles); tl = np.zeros(N * 3, int); me.loop_triangles.foreach_get('loops', tl); tv = np.zeros(N * 3, int); me.loop_triangles.foreach_get('vertices', tv); mi = np.zeros(N, int); me.loop_triangles.foreach_get('material_index', mi)
    P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); NC = np.zeros(len(me.loops) * 3); me.corner_normals.foreach_get('vector', NC); U = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); bpy.data.objects.remove(o); return P.reshape(-1, 3)[tv], NC.reshape(-1, 3)[tl], U.reshape(-1, 2)[tl], ks[mi]
if 'armas' in faz:
    A = {k: dict(np.load(T + 'a_%s.npz' % k)) for k in ('rev', 'win', 'mad', 'esc')}; B = Bin(); M = lambda *c: (*c, 255 - 20 * 1); W = lambda *c: (*c, 255 - 20 * 3); O = lambda *c: (*c, 255)
    azul, aco, lat = M(.058, .062, .078), M(.20, .195, .19), M(.52, .335, .125); cas, niq, ouro = M(.125, .112, .105), M(.44, .43, .405), M(.74, .46, .135); chumbo = M(.30, .17, .11)
    R = {'rev_cano_longo': (10, {1: cas, 2: azul, 3: W(.27, .105, .042), 4: aco, 5: lat, 10: azul}), 'rev_peacemaker': (11, {1: azul, 2: azul, 3: W(.165, .062, .027), 4: aco, 5: lat, 11: azul}), 'rev_schofield': (12, {1: niq, 2: niq, 3: W(.035, .028, .026), 4: niq, 5: lat, 12: niq}), 'rev_navy': (13, {1: M(.50, .33, .125), 2: azul, 3: W(.36, .135, .05), 4: aco, 5: lat, 13: azul}), 'rev_dourado': (12, {1: ouro, 2: niq, 3: (.52, .45, .34, 255), 4: ouro, 5: lat, 12: ouro})}
    WI = {'winchester': {1: azul, 2: cas, 3: W(.25, .095, .038), 4: aco, 5: azul, 6: chumbo, 7: lat}, 'winchester_rara': {1: M(.045, .047, .058), 2: ouro, 3: W(.15, .045, .022), 4: ouro, 5: ouro, 6: chumbo, 7: lat}}
    ES = {'escopeta': {1: M(.075, .060, .055), 2: M(.19, .18, .17), 3: W(.24, .092, .038), 4: aco, 5: azul, 6: lat, 7: lat, 8: O(.50, .045, .028)}, 'escopeta_rara': {1: M(.045, .045, .055), 2: ouro, 3: W(.14, .045, .022), 4: ouro, 5: ouro, 6: niq, 7: lat, 8: O(.50, .045, .028)}}
    memo = {}
    def leve(k, a, sel, alvo):
        ch = (k, sel.tobytes(), alvo)
        if ch not in memo: s = np.repeat(sel, 3); memo[ch] = simplifica(a['p'][s], a['n'][s], a['uv'][s], (a['osso'] * 100 + a['zona'])[sel], alvo / sel.sum())
        return memo[ch]
    def arma(nome, partes, leves): # partes: (chave, seleção, cores, troca de osso)
        for (k, sel, cor, tr), lv in zip(partes, leves):
            a = A[k]; camada = CAM[k]
            for mao in (0, 1):
                e = np.array([tr.get(int(o), int(o)) for o in a['osso']]); solta = {'rev': [12], 'winchester': [6, 7], 'escopeta': [8]}[nome.split('_')[0]]; s = sel & (np.isin(e, solta) == bool(mao))
                if s.any(): r = np.repeat(s, 3); si, sw = osso1(np.repeat(e[s], 3)); c = np.array([cor[int(z)] for z in a['zona'][s]]).repeat(3, 0); B.grupo(nome, 'arma', a['p'][r], a['n'][r], c, a['uv'][r], camada, si, sw, 'mao' if mao else '')
                if not mao: P, N, U, kk = leve(k, a, s, lv); si, sw = osso1(np.repeat(np.array([tr.get(int(x) // 100, int(x) // 100) for x in kk]), 3)); B.grupo(nome + '_1', 'arma', P, N, np.array([cor[int(x) % 100] for x in kk]).repeat(3, 0), U, camada, si, sw)
    for n, (z, cor) in R.items(): a = A['rev']; arma(n, [('rev', (a['zona'] < 10) | (a['zona'] == z), cor, {})], [1500])
    md = A['mad']['osso']
    for n, cor in WI.items(): arma(n, [('win', np.ones(len(A['win']['osso']), bool), cor, {}), ('mad', md == 20, cor, {20: 0})], [1300, 180])
    for n, cor in ES.items(): arma(n, [('esc', np.ones(len(A['esc']['osso']), bool), cor, {}), ('mad', md >= 30, cor, {30: 0, 31: 1})], [1300, 320])
    B.grava(RAIZ + '/assets/armas.bin')
if 'maos' in faz:
    Z = np.load(T + 'bracos.npz'); B = Bin()
    def poe(g, k, sup, dur=None):
        p, n = Z[k + '/p'], Z[k + '/n']; uv = Z[k + '/uv'] if k == 'mao' else None; w = Z[k + '/w'] if k + '/w' in Z.files else None
        if w is not None: w = w / (w.sum(1)[:, None] + 1e-9); i = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, i, 1); v = np.round(v / v.sum(1)[:, None] * 255).astype(int); v[:, 0] += 255 - v.sum(1)
        else: i, v = osso1(np.full(len(p), dur or 0))
        B.grupo('mao1p', g, p, n, (1, 1, 1, 255 - 20 * sup), uv, 1 if uv is not None else 0, i, v, e=25000)
    poe('mao', 'mao', 6); poe('luva', 'luva', 4); poe('canoluva', 'canoluva', 4); poe('manga', 'manga', 5); poe('punho', 'punho', 5); poe('botao', 'botao', 0); poe('curta', 'curta', 5); poe('dobra', 'dobra', 5); B.grava(RAIZ + '/assets/maos.bin')
if 'img' in faz:
    N = 1024; cam = {}
    def normal(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = 1 / np.sqrt(1 + gx * gx + gy * gy); return np.stack([-gx * z * .5 + .5, gy * z * .5 + .5], -1)
    def bor(a, r): f = np.fft.fftfreq(N); g = np.exp(-2 * (np.pi * r) ** 2 * (f[:, None] ** 2 + f[None, :N // 2 + 1] ** 2)); return np.fft.irfft2(np.fft.rfft2(a) * g, (N, N))
    # mão: tom médio 0,5, dobras e poros viram relevo
    a = np.asarray(Image.open(T + 'pele_mao.png'), float) / 255; l = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); z = np.load(T + 'mao.npz'); lu = l.mean(2); m = lu > .05; md = np.median(l[m], 0); l = l / md * .5; l = .5 * (l / .5) ** 1.25; h = np.log(np.clip(lu, .02, 1)); hp = h - bor(h, 7); rn = np.random.default_rng(1); po = bor(rn.standard_normal((N, N)), .9); po /= po.std(); pg = bor(rn.standard_normal((N, N)), 2.2); pg /= pg.std(); hh = np.clip(hp, -.35, .2) * 5.5 + po * .09 + pg * .16; cam[1] = (np.clip(l * (1 + .035 * pg[..., None] + .02 * po[..., None]), 0, 1), normal(hh, .5), np.clip(.50 - po * .035 - np.clip(hp, -.3, .3) * .25, .3, .8))
    for k in ('rev', 'win', 'mad', 'esc'):
        a = dict(np.load(T + 'a_%s.npz' % k)); cor = np.clip(a['cor'], 0, None); out = np.full((N, N, 3), .5); zs = np.unique(a['zona']); rug = a['rug'].copy()
        for z in zs:
            mk = mascara(a, a['zona'] == z, N); mi = mascara(a, a['zona'] == z, N, 0); c = cor[mk]; v = cor[mi]; mm = np.median(v, 0) if (k, z) != ('rev', 5) else v.mean(0); q = c / np.maximum(mm.mean() if z != 3 else mm, 1e-4)
            if z != 3: g = q.mean(1, keepdims=True); q = g + (q / np.maximum(mm / mm.mean(), 1e-3) - g) * .35
            q = np.where(q > 1, 1 + np.tanh((q - 1) * .8) * .9, np.clip(q, .12, None) ** (.8 if z == 3 else .7)); out[mk] = .5 * q; print(k, z, 'mediana', mm.round(4), 'rug', np.median(rug[mi]).round(3))
        ao = np.clip(a['ao'], 0, 1); out *= (.42 + .58 * ao ** .8)[..., None]; nr = np.clip(a['nor'][..., :2], 0, 1); nr = np.where(a['nor'].sum(2, keepdims=True) < .05, .5, nr); rug = np.clip(rug, .16, .85)
        if k == 'mad': rug = np.clip(.34 + (rug - np.median(rug)) * .8, .22, .7)
        cam[CAM[k]] = (out, nr, rug)
    np.savez_compressed(T + 'camadas.npz', **{'%d%s' % (i, 'anr'[j]): (np.clip(v[j], 0, 1) * 255 + .5).astype(np.uint8) if j else (np.clip(L8(np.clip(v[j], 0, 1)), 0, 1) * 255 + .5).astype(np.uint8) for i, v in cam.items() for j in range(3)})
if 'junta' in faz or 'img' in faz:
    L = []
    for f in sorted(x for x in os.listdir(T) if x.startswith('camadas')):
        z = np.load(T + f)
        for i in sorted({int(k[:-1]) for k in z.files}): L.append((i, z['%da' % i], np.dstack([z['%dn' % i], z['%dr' % i]])))
    L.sort(key=lambda q: q[0]); assert [q[0] for q in L] == list(range(1, len(L) + 1)), [q[0] for q in L]; d = b''; tx = []
    for i, a, n in L:
        for im, q in ((a, 88), (n, 90)): b = io.BytesIO(); Image.fromarray(im).save(b, 'WEBP', quality=q, method=6); tx.append([len(d), b.tell()]); d += b.getvalue()
    j = json.dumps(dict(camadas=len(L), tex=tx)).encode(); open(RAIZ + '/assets/corpo.img', 'wb').write(len(j).to_bytes(4, 'little') + j + d); print('corpo.img', len(d) // 1024, 'KB', len(L), 'camadas')
