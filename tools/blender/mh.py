# Corpo humano do MakeHuman (CC0): malha, medidas, esqueleto, roupas e texturas. Tudo em metros, y para cima, rosto em +z (espaço do MakeHuman).
import json, os, numpy as np
D = os.environ.get('MH', '/tmp/as/mh/x/usr/share/makehuman/data/')
_t = None
def alvo(nome):
    global _t
    if _t is None: _t = np.load(D + 'targets.npz')
    i = _t['targets/' + nome + '.index']; v = _t['targets/' + nome + '.vector']
    return i, v.astype(np.float64) * (1e-3 if v.dtype.kind in 'iu' else 1)
def corpo(alvos):
    b = np.load(D + '3dobjs/base.npz', allow_pickle=True); P = b['coord'].astype(np.float64).copy()
    for n, k in alvos:
        i, v = alvo(n); P[i] += v * k
    return dict(P=P * .1, F=b['fvert'].astype(int), UV=b['texco'].astype(np.float64), FU=b['fuvs'].astype(int), G=b['group'].astype(int), b=b)
def grupos(c):
    b = c['b']; s = b['fgstr'].tobytes().decode('utf8', 'replace') if b['fgstr'].dtype.kind != 'U' else ''.join(b['fgstr']); ix = list(b['fgidx']) + [len(s)]; return [s[ix[i]:ix[i + 1]] for i in range(len(ix) - 1)]
_r = _w = None
def juntas(P):
    global _r
    if _r is None: _r = json.load(open(D + 'rigs/default.mhskel'))
    return {k: P[v].mean(0) for k, v in _r['joints'].items()}
def osso(n): juntas(np.zeros((20000, 3))) if _r is None else None; return _r['bones'][n]
def pesos(n):
    global _w
    if _w is None: _w = json.load(open(D + 'rigs/default_weights.mhw'))['weights']
    W = {}
    for k, l in _w.items():
        a = np.zeros(n)
        for i, v in l: a[int(i)] = v
        W[k] = a
    return W
def cabeca(J, n): return J[osso(n)['head']]
def cauda(J, n): return J[osso(n)['tail']]
def gira(a, b): # menor giro de a para b
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def veste(nome, P):
    # roupa do MakeHuman presa aos vértices do corpo P (já em metros)
    p = D + 'clothes/%s/' % nome if os.path.isdir(D + 'clothes/' + nome) else D + 'hair/%s/' % nome if os.path.isdir(D + 'hair/' + nome) else D + nome + '/'; f = [x for x in os.listdir(p) if x.endswith('.mhclo')]; f = [x for x in f if x == os.path.basename(nome) + '.mhclo'] or f; L = open(p + f[0]).read().splitlines(); R = []; sc = [1, 1, 1]; on = False; apaga = []; ap = False; obj = None
    for l in L:
        w = l.split()
        if not w: continue
        if w[0] == 'obj_file': obj = w[1]
        if w[0] in ('x_scale', 'y_scale', 'z_scale'): i = 'xyz'.index(w[0][0]); a, b, d = int(w[1]), int(w[2]), float(w[3]); sc[i] = abs(P[a][i] - P[b][i]) * 10 / d; continue
        if w[0] == 'verts': on = True; continue
        if w[0] in ('material', 'obj_file', 'name', 'uuid', 'tag', 'z_depth', 'max_pole') : continue
        if w[0] == 'delete_verts': on = False; ap = True; continue
        if on and (w[0][0].isdigit()): R.append([float(x) for x in w])
        elif on: on = False
        if ap:
            q = [x for x in w]; i = 0
            while i < len(q):
                if i + 1 < len(q) and q[i + 1] == '-': apaga += range(int(q[i]), int(q[i + 2]) + 1); i += 3
                elif q[i].isdigit(): apaga.append(int(q[i])); i += 1
                else: i += 1
    V = np.zeros((len(R), 3)); W = []
    for i, r in enumerate(R):
        if len(r) == 1: V[i] = P[int(r[0])]; W.append([(int(r[0]), 1.)])
        else: a = [int(x) for x in r[:3]]; V[i] = sum(P[a[j]] * r[3 + j] for j in range(3)) + (np.array(r[6:9]) * sc * .1 if len(r) >= 9 else 0); W.append([(a[j], r[3 + j]) for j in range(3)])
    z = np.load([p + x for x in os.listdir(p) if x.endswith('.npz')][0], allow_pickle=True); return dict(P=V, F=z['fvert'].astype(int), UV=z['texco'].astype(np.float64), FU=z['fuvs'].astype(int), W=W, apaga=np.array(apaga, int), dir=p)
