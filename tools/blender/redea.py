# As rédeas ganham um osso próprio (24): a ponta de trás vai para a mão de quem monta e o resto acompanha. Roda depois do cavalo.py.
# Uso: python3 tools/blender/redea.py  (muda os pesos dentro de assets/cavalos.bin)
import json, os, numpy as np
F = os.path.abspath(os.path.dirname(__file__) + '/../../assets/cavalos.bin'); b = bytearray(open(F, 'rb').read()); l = int.from_bytes(b[:4], 'little'); H = json.loads(b[4:4 + l]); o = 4 + l
K = np.array([(.082, 1.497, -1.297), (.100, 1.478, -1.20), (.128, 1.452, -1.08), (.140, 1.442, -.95), (.148, 1.438, -.84), (.172, 1.442, -.75), (.200, 1.468, -.645), (.178, 1.522, -.544), (.108, 1.585, -.455), (.046, 1.628, -.349), (.010, 1.642, -.262)])
def spl(p, n): # a mesma curva do arreio.py: catmull-rom por comprimento
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); R = []
    for i in range(1, len(q) - 2):
        t = np.linspace(0, 1, 40, endpoint=i == len(q) - 3)[:, None]; a, B, c, d = q[i - 1:i + 3]; R.append(.5 * (2 * B + (c - a) * t + (2 * a - 5 * B + 4 * c - d) * t ** 2 + (3 * B - a - 3 * c + d) * t ** 3))
    R = np.vstack(R); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=1))]; u = np.linspace(0, s[-1], n); return np.stack([np.interp(u, s, R[:, k]) for k in range(3)], 1)
C = spl(K, 300); ja = set()
for h in H:
    if h['g'] != 'arreio' or h['sw'] in ja: continue
    ja.add(h['sw']); n = h['n']; p = np.frombuffer(b, np.int16, n * 3, o + h['p']).reshape(-1, 3) / h['e']; si = np.frombuffer(b, np.uint8, n * 4, o + h['si']).reshape(-1, 4).copy(); sw = np.frombuffer(b, np.uint8, n * 4, o + h['sw']).reshape(-1, 4).copy()
    if (si == 24).any(): print('já tem'); continue
    a = p * [1, 1, 1]; a[:, 0] = abs(a[:, 0]); d = np.linalg.norm(a[:, None] - C[None], axis=2); i = d.argmin(1); m = d.min(1) < .0125; t = i / 299; k = t * t * (3 - 2 * t) * .5 + t * .5; k[t > .985] = 1
    # a argola do freio fica onde está
    W = np.zeros((n, 25)); np.add.at(W, (np.arange(n)[:, None].repeat(4, 1), si), sw / 255.); W[m] *= (1 - k[m])[:, None]; W[m, 24] += k[m]
    q = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, q, 1); w = np.round(w / w.sum(1)[:, None] * 255).astype(int); w[:, 0] += 255 - w.sum(1); si[m] = q[m]; sw[m] = w[m]
    b[o + h['si']:o + h['si'] + n * 4] = si.astype(np.uint8).tobytes(); b[o + h['sw']:o + h['sw'] + n * 4] = sw.astype(np.uint8).tobytes(); print(h['m'], n, 'na rédea', int(m.sum()))
open(F, 'wb').write(b)
