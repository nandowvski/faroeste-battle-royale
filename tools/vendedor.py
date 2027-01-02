# O mascate: personagem próprio do vendedor ambulante. Parte das malhas livres (MakeHuman, CC0) que o jogo já tem e remodela corpo, rosto, barba, roupa e chapéu.
# uso: python tools/vendedor.py   ->  assets/p_vendedor.bin (vendedor, vendedor_1, hat_vendedor, hat_vendedor_1)
import json, re, os, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = R + '/assets/'
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); sino = lambda x, c, l: np.exp(-((x - c) / l) ** 2)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
def le(f):
    b = open(A + f, 'rb').read(); l = int.from_bytes(b[:4], 'little'); h = json.loads(b[4:4 + l]); D = b[4 + l:]; o = []
    for q in h:
        n = q['n']; v = lambda k, t, m: np.frombuffer(D, t, n * m, q[k]).reshape(n, m).copy() if q.get(k, -1) != -1 and k in q else None
        g = dict(m=q['m'], g=q['g'], t=q['t'], l=q.get('l'), p=v('p', np.int16, 3) / q['e'], nr=v('nr', np.int8, 4)[:, :3] / 127., c=v('c', np.uint8, 4), si=v('si', np.uint8, 4), sw=v('sw', np.uint8, 4), u=v('u', np.uint16, 2), f=v('f', np.uint8, 1)); g['ix'] = np.frombuffer(D, np.uint16, q['ni'], q['ix']).astype(int).reshape(-1, 3) if 'ix' in q else np.arange(n).reshape(-1, 3); o.append(g)
    return o
def grava(L, f):
    h, b = [], bytearray()
    def bota(a): b.extend(b'\0' * (-len(b) % 4)); o = len(b); b.extend(a.tobytes()); return o
    for g in L:
        n = len(g['p']); q = np.zeros((n, 4), np.int8); q[:, :3] = np.round(g['nr'] * 127); ix = g['ix'].reshape(-1).astype(np.uint16)
        d = dict(m=g['m'], g=g['g'], t=g['t'], n=n, e=15000, p=bota(np.round(g['p'] * 15000).astype(np.int16)), nr=bota(q), c=bota(g['c'].astype(np.uint8)), ix=bota(ix), ni=len(ix))
        if g['si'] is not None: d['si'] = bota(g['si'].astype(np.uint8)); d['sw'] = bota(g['sw'].astype(np.uint8))
        if g['u'] is not None: d['u'] = bota(g['u']); d['l'] = g['l']
        if g['f'] is not None: d['f'] = bota(g['f'])
        h.append(d)
    j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); open(A + f, 'wb').write(len(j).to_bytes(4, 'little') + j + bytes(b)); print(f, (len(b) + len(j)) // 1024, 'KB')
# ossos na pose de montagem
INV = json.loads(re.search(r'INV = (\{.*?\});', open(R + '/js/esqueleto.js').read(), re.S)[1])['m']; M = [np.linalg.inv(np.array(m).reshape(4, 4).T) for m in INV]
def pesos(g): W = np.zeros((len(g['p']), 19)); [np.add.at(W, (np.arange(len(W)), g['si'][:, k]), g['sw'][:, k] / 255.) for k in range(4)]; return W
def corpo(P, W): # o mesmo espaço entortado para todas as camadas: nada fura nada
    P = P.copy(); x, y, z = P.T; tr = np.clip(W[:, [0, 1, 2]].sum(1) + .9 * W[:, [10, 13]].sum(1) * ss(.80, .96, y), 0, 1); alt = W[:, 3] > .5
    B = np.where(y > 1.10, sino(y, 1.10, .20), sino(y, 1.10, .17)); peito = sino(y, 1.34, .12); fx = .05 + .24 * B + .07 * peito; fz = np.where(z < .01, .05 + .88 * B + .20 * peito, .05 + .18 * B + .10 * peito)
    Q = P.copy(); Q[:, 0] = x * (1 + fx * tr); Q[:, 2] = .01 + (z - .01) * (1 + fz * tr); Q[:, 1] = y - .022 * B * tr * ss(.0, -.14, z)
    for i, l, k in ((4, .29, .20), (5, .26, .13), (7, .29, .20), (8, .26, .13), (10, .44, .20), (11, .42, .12), (13, .44, .20), (14, .42, .12)): # braços e pernas mais grossos
        m = M[i]; o, e = m[:3, 3], -m[:3, 1]; d = P - o; t = d @ e; r = d - t[:, None] * e; f = k * W[:, i] * (ss(l * 1.02, l * .55, t) if i in (5, 8, 11, 14) else 1) * ss(-.10, .05, t); Q += r * f[:, None]
    pe = W[:, 3] * ss(1.62, 1.56, y) + W[:, 2] * ss(1.46, 1.54, y) * (abs(x) < .12); Q[:, 0] += x * .16 * np.clip(pe, 0, 1); Q[:, 2] += (z + .03) * .14 * np.clip(pe, 0, 1)
    return np.where(alt[:, None], rosto(P), Q) if alt.any() else Q
def rosto(P): # cara larga e pesada: bochecha, papada, nariz de batata, testa baixa
    Q = P.copy(); x, y, z = P.T; fr = ss(-.02, -.12, z); bo = sino(y, 1.648, .040); pa = sino(y, 1.596, .030); Q[:, 0] = x * (1 + .15 * bo + .20 * pa + .05 * sino(y, 1.72, .05)); Q[:, 2] = z - .010 * bo * fr * ss(.02, .05, abs(x)) - .016 * pa * ss(.03, -.08, z); Q[:, 1] = y - .008 * pa * fr
    n = sino(x, 0, .020) * sino(y, 1.690, .017) * ss(-.155, -.180, z); Q[:, 0] += x * .42 * n; Q[:, 2] -= .007 * n; Q[:, 1] -= .003 * n; s = sino(y, 1.735, .012) * fr * ss(.065, .03, abs(x)); Q[:, 2] -= .004 * s; c = A_ = (0, 1.66, -.05); return c + (Q - c) * 1.035
def entorta(g, F): # posição e normal pela deformação do espaço (derivada numérica)
    P, W = g['p'], pesos(g); h = 1e-4; J = np.stack([(F(P + np.eye(3)[k] * h, W) - F(P - np.eye(3)[k] * h, W)) / (2 * h) for k in range(3)], 2); g['p'] = F(P, W); n = np.einsum('nji,nj->ni', np.linalg.inv(J), g['nr']); g['nr'] = n / (np.linalg.norm(n, axis=1)[:, None] + 1e-9)
def cor(g, alvo, sup=None, var=1.): c = lin(g['c'][:, :3] / 255.); m = np.median(c, 0); g['c'][:, :3] = np.clip(srgb(np.clip((c / m) ** var * np.array(alvo), 0, 1)) * 255 + .5, 0, 255); g['c'][:, 3] = g['c'][:, 3] if sup is None else 255 - 20 * sup
def tufos(g): # número do tufo de cada vértice
    p = np.arange(len(g['p'])); k, inv = np.unique(np.round(g['p'] / 1e-4).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); p = inv.copy(); T = inv[g['ix']]; q = np.arange(len(k))
    while True:
        m = q[T].min(1); r = q.copy(); [np.minimum.at(r, T[:, j], m) for j in range(3)]; r = r[r]
        if (r == q).all(): break
        q = r
    return np.unique(q[inv], return_inverse=True)[1].reshape(-1)
def fica(g, m): i = np.cumsum(m) - 1; t = m[g['ix']].all(1); g['ix'] = i[g['ix'][t]]; [g.__setitem__(k, g[k][m]) for k in ('p', 'nr', 'c', 'si', 'sw', 'u', 'f') if g[k] is not None]
def cresce(g, k, desce=0., fora=0.): # cada tufo cresce a partir do meio dele
    t = tufos(g); n = t.max() + 1; c = np.stack([np.bincount(t, g['p'][:, i], n) / np.bincount(t, minlength=n) for i in range(3)], 1)[t]; g['p'] = c + (g['p'] - c) * k; g['p'][:, 1] -= desce; g['p'] += g['nr'] * fora
def copia(g): return {k: v.copy() if isinstance(v, np.ndarray) else v for k, v in g.items()}
PRETO, COLETE, CAMISA, CALCA, COURO, PELO = (.044, .038, .035), (.024, .020, .018), (.050, .039, .032), (.040, .036, .034), (.066, .037, .021), (.098, .061, .040)
L = []
for g in le('p_jaqueta.bin'):
    k = g['g']
    if k.startswith('coldre') or k == 'cabo': continue
    if k == 'barba': # costeletas largas que descem até o bigode; queixo só com a barba por fazer
        t = tufos(g); n = t.max() + 1; c = np.stack([np.bincount(t, g['p'][:, i], n) / np.bincount(t, minlength=n) for i in range(3)], 1)[t]; ac = np.random.default_rng(4).uniform(0, 1, n)[t]; fica(g, (abs(c[:, 0]) > .036 + .016 * ac) & (c[:, 1] > 1.574 + .9 * np.clip(.060 - abs(c[:, 0]), 0, 1)) & (c[:, 1] < 1.672 - .016 * ac + .5 * (abs(c[:, 0]) - .065))); cresce(g, 1.55, .003, .001); cor(g, PELO)
    if k == 'bigode': h = copia(g); cresce(g, 1.22, .001, .001); cresce(h, 1.28, .012, .002); h['p'][:, 0] *= 1.10; h['p'][:, 1] -= ss(.015, .05, abs(h['p'][:, 0])) * .016; h['p'][:, 2] += .003 + .012 * ss(.03, .055, abs(h['p'][:, 0])); g['p'][:, 1] -= ss(.015, .05, abs(g['p'][:, 0])) * .010; [cor(q, PELO) for q in (g, h)]; entorta(h, corpo); L.append(h)
    if k == 'cabelo': p = g['p']; e = ss(1.715, 1.66, p[:, 1]) * ss(.0, .03, p[:, 2]); p[:, 1] -= e * .045; p[:, 2] += e * .012; p[:, 0] *= 1 + .10 * e; cor(g, (.080, .052, .036))
    if k == 'sobrancelha': cor(g, (.075, .045, .028)) if np.median(g['c'][:, 0]) > 60 else None; g['p'][:, 1] -= .002
    if k == 'rosto' or k == 'bracos': c = lin(g['c'][:, :3] / 255.) * (1.10, .84, .76); g['c'][:, :3] = np.clip(srgb(np.clip(c, 0, 1)) * 255, 0, 255)
    if k == 'aba': y = g['p'][:, 1]; d = 1.03 - y; g['p'][:, 1] = 1.03 - d * .36; e = ss(0, .7, d)[:, None]; cx = np.array([0, 0, .01]); g['p'][:, [0, 2]] = (g['p'][:, [0, 2]] - cx[[0, 2]]) * (.93 - .25 * e) + cx[[0, 2]]; w = pesos(g); s = w[:, [10, 13]].sum(1) * .55; w[:, 0] += s; w[:, [10, 13]] *= .45; i = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, i, 1); v = np.round(v / v.sum(1)[:, None] * 255).astype(int); v[:, 0] += 255 - v.sum(1); g['si'], g['sw'] = i, v
    alvo = dict(casaco=PRETO, aba=PRETO, colete=COLETE, camisa=CAMISA, calca=CALCA, punho=PRETO, botas=COURO, cinturao=(.045, .026, .017)).get(k)
    if alvo: cor(g, alvo)
    entorta(g, corpo); g['m'] = g['m'].replace('jaqueta', 'vendedor'); L.append(g)
for g in L: g['m'] = g['m'].replace('jaqueta', 'vendedor')
for g in le('p_roupas.bin'): # chapéu de couro preto, gasto, de aba virada dos lados
    if g['m'] not in ('hat_cowboy', 'hat_cowboy_1') or g['g'] == 'fiv': continue
    p = g['p']; r = np.hypot(p[:, 0], p[:, 2] * .92); e = ss(.11, .21, r); p[:, 1] += e * .016 * (abs(p[:, 0]) / .2) - e * .010 * ss(.05, -.2, p[:, 2]); k = 1 - .16 * ss(.10, .22, r); p[:, 0] *= k; p[:, 2] *= k; p *= (1.075, 1.0, 1.06); cor(g, (.030, .024, .021) if g['g'] == 'chapeu' else (.014, .011, .010), 4); g['m'] = g['m'].replace('cowboy', 'vendedor'); L.append(g)
grava(L, 'p_vendedor.bin')
