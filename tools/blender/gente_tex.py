# Gente do jogo, parte 2: texturas. Cada camada junta ilhas do mapa das peças, copia a foto de origem e normaliza (0,5 = cor da peça).
import numpy as np, os; from PIL import Image
import bpy, math
N = 1024; lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); L8 = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
_ims = {}
def le(f, modo='RGB'):
    if (f, modo) not in _ims: _ims[f, modo] = le_(f, modo)
    return _ims[f, modo]
def le_(f, modo='RGB'): return np.asarray(Image.open(f).convert(modo), float) / 255
def tri(F, FU):
    F, FU = np.asarray(F), np.asarray(FU)
    if F.shape[1] == 4: F, FU = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]), np.concatenate([FU[:, [0, 1, 2]], FU[:, [0, 2, 3]]])
    k = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F, FU = F[k], FU[k]; _, i = np.unique(np.sort(F, 1), axis=0, return_index=True); i.sort(); return F[i], FU[i]
def raster(U, V, n=N, folga=2.): # U: triângulos no mapa (n x 3 x 2, v para baixo); V: dados por canto
    A = np.zeros((n, n, V.shape[2]), np.float32); M = np.zeros((n, n), bool); IN = M.copy(); T = np.full((n, n), -1, int); U = U * n - .5
    for k, (t, v) in enumerate(zip(U, V)):
        x0, y0 = np.maximum(np.floor(t.min(0)).astype(int) - 2, 0); x1, y1 = np.minimum(np.ceil(t.max(0)).astype(int) + 3, n)
        if x1 <= x0 or y1 <= y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); d = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (t[1, 1] - t[0, 1])
        if abs(d) < 1e-9: continue
        b = ((gx - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (gy - t[0, 1])) / d; c = ((t[1, 0] - t[0, 0]) * (gy - t[0, 1]) - (gx - t[0, 0]) * (t[1, 1] - t[0, 1])) / d; a = 1 - b - c; de = np.minimum(a, np.minimum(b, c)); k_ = (de > -1e-4) | (de * math.sqrt(abs(d)) > -folga) & ~IN[y0:y1, x0:x1]
        if k_.any(): q = gy[k_], gx[k_]; A[q] = a[k_][:, None] * v[0] + b[k_][:, None] * v[1] + c[k_][:, None] * v[2]; M[q] = 1; IN[q] |= (de > -1e-4)[k_]; T[q] = k
    return A, M, T
def amostra(im, u, v): # bilinear, v para baixo
    h, w = im.shape[:2]; x = np.clip(u * w - .5, 0, w - 1.001); y = np.clip(v * h - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); f, g = (x - i)[..., None], (y - j)[..., None]; return (im[j, i] * (1 - f) + im[j, i + 1] * f) * (1 - g) + (im[j + 1, i] * (1 - f) + im[j + 1, i + 1] * f) * g
_red = {}
def reduz(im, k): # caixa, para não serrilhar ao encolher (guarda o que já encolheu)
    if k < 1.5: return im
    c = id(im), im.shape
    if c not in _red: _red[c] = im.reshape(im.shape[0] // 2, 2, im.shape[1] // 2, 2, -1).mean((1, 3)); _red[c + (0,)] = im
    return reduz(_red[c], k / 2)
def dilata(a, m, n=8):
    a, m = a.copy(), m.copy()
    for _ in range(n):
        s = np.zeros_like(a); c = np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): mm = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * mm[..., None]; c += mm
        k = ~m & (c > 0); a[k] = s[k] / c[k][:, None]; m |= k
    return a, m
def empacota(L, pesos=None, margem=5): # L: lista de mapas (n x 3 x 2, v para baixo); devolve os mapas novos no mesmo quadro, sem girar
    V = np.concatenate([u.reshape(-1, 2) for u in L]); k = np.concatenate([np.full(len(u) * 3, i) for i, u in enumerate(L)]); me = bpy.data.meshes.new('uv')
    q = np.round(V, 5) + k[:, None] * 10; _, ix, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1, 3); ok = (inv[:, 0] != inv[:, 1]) & (inv[:, 1] != inv[:, 2]) & (inv[:, 0] != inv[:, 2]); P3 = np.column_stack([V[ix] + k[ix][:, None] * 3, np.zeros(len(ix))]); me.from_pydata(P3.tolist(), [], inv[ok].tolist()); o = bpy.data.objects.new('uv', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    es = np.ones(len(L)) if pesos is None else np.array(pesos, float); uv = (V * es[k][:, None]).reshape(-1, 3, 2)[ok]; me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32).reshape(-1))
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=False, margin=margem / N, margin_method='FRACTION', shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    r = np.zeros(ok.sum() * 6, np.float32); me.uv_layers[0].data.foreach_get('uv', r); out = np.full((len(ok), 3, 2), .5); out[ok] = r.reshape(-1, 3, 2); bpy.data.objects.remove(o); bpy.context.view_layer.update(); R = []; i = 0
    for u in L: R.append(out[i:i + len(u)]); i += len(u)
    return R
def enc(a, n, r): return dict(a=(np.clip(L8(np.clip(a, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8), n=(np.clip(n, 0, 1) * 255 + .5).astype(np.uint8), r=(np.clip(r, 0, 1) * 255 + .5).astype(np.uint8))
def bor(a, r): n = a.shape[0]; f = np.fft.fftfreq(n); g = np.exp(-2 * (np.pi * r) ** 2 * (f[:, None] ** 2 + f[None, :n // 2 + 1] ** 2)); return np.fft.irfft2(np.fft.rfft2(a) * g, (n, n))
def normal(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = 1 / np.sqrt(1 + gx * gx + gy * gy); return np.stack([-gx * z * .5 + .5, gy * z * .5 + .5], -1)
# camada de roupa: pecas = [(mapa velho, imagem de cor, imagem de relevo ou None, peso)]
def camada(pecas, rug=.8, forca=1., cinza=.0, gama=1., mn=0.):
    novo = empacota([p[0] for p in pecas], [p[3] for p in pecas]); C = np.full((N, N, 3), .5); NM = np.full((N, N, 2), .5); R = np.full((N, N), rug); MT = np.zeros((N, N), bool); med = []
    for (u, im, nm, _), nv in zip(pecas, novo):
        e = lambda q: abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1])).sum(); k = math.sqrt(e(u) / max(e(nv), 1e-9)) * im.shape[0] / N; A, M, _ = raster(nv, u); c = lin(amostra(reduz(im[..., :3], k), A[..., 0], A[..., 1])); md = np.median(c[M], 0); med.append(md); c = c / md; g = c.mean(-1, keepdims=True); c = g + (c - g) * (1 - cinza); c = np.maximum(c, 1e-4); g = c.mean(-1, keepdims=True); c = (1 + (c / g - 1) * np.clip(g / max(mn, 1e-4) - .5, 0, 1)) * np.maximum(g, mn) ** gama if gama != 1. or mn else c; C[M] = np.clip(.5 * c, 0, 1)[M]; MT |= M
        if nm is not None: n = amostra(reduz(nm[..., :2], k), A[..., 0], A[..., 1]); NM[M] = (.5 + (n - .5) * forca)[M]
        lu = g[..., 0]; R[M] = np.clip(rug - (lu - 1) * .08, .3, 1)[M]; print('   camada: escala', round(k, 2), 'mediana', md.round(3))
    D, _ = dilata(np.dstack([C, NM, R]), MT); return novo, enc(D[..., :3], D[..., 3:5], D[..., 5]), med
