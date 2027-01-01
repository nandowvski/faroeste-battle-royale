# Camada das mechas da crina e da cauda: cinco tufos de fios que se juntam em pontas finas. A cobertura vai no canal do brilho.
# Uso: python3 mechas.py  (troca a camada 10 de /tmp/w/c/camadas_cavalo.npz)
import numpy as np; from PIL import Image, ImageDraw
T = '/tmp/w/c/'; N = 1024; K = 10; L8 = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
def dilata(a, m, n=10):
    a, m = a.copy(), m.copy()
    for _ in range(n):
        s = np.zeros_like(a); c = np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): mm = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * mm; c += mm
        k = ~m & (c > 0); a[k] = s[k] / c[k]; m |= k
    return a
def faz(rn):
    S = 4; H = N * S; lg = H / 5; cob = Image.new('L', (H, H)); luz = Image.new('L', (H, H), 110); dc, dl = ImageDraw.Draw(cob), ImageDraw.Draw(luz)
    for t in range(5):
        x0 = (t + .5) * lg; nm = 8 + t % 3; C = np.linspace(-.34, .34, nm) + rn.normal(0, .035, nm); C *= (1, .9, .8, 1, .7)[t]; comp = rn.uniform(.66, .985, nm); comp[rn.integers(nm)] = .985; tom = rn.uniform(-26, 26, nm); cv = rn.uniform(-.05, .05, nm); ord_ = rn.permutation(760)
        for j in range(760):
            pf = j / 760; i = ord_[j] % nm; z = float(np.clip(rn.normal(0, .5), -1.25, 1.25)); solto = rn.random() < .05; lk = comp[i] * (1 - .30 * abs(z)) * (rn.uniform(.55, 1) if rn.random() < .45 else rn.uniform(.86, 1)); lk = min(.99, lk * (1.1 if solto else 1))
            a = C[i] + z * .062; b = C[i] * .92 + cv[i] + z * (.05 if solto else .010) + rn.normal(0, .004); q = np.linspace(0, 1, 30); f1, f2, am = rn.uniform(0, 6.28), rn.uniform(2., 5.), rn.uniform(.002, .011) * (2.2 if solto else 1); u = q * lk; g = np.clip(u / max(.3, comp[i]), 0, 1) ** 1.5; px = x0 + lg * (a + (b - a) * g + np.sin(q * f2 + f1) * am * q + np.sin(u * 5.2 + i * 1.9 + t) * .018 * u); w = rn.uniform(5., 11.); v = float(np.clip(34 + 150 * pf ** 1.1 + tom[i] + rn.normal(0, 26), 8, 252)); pt = list(zip(px, u * H))
            for k in range(29): ww = max(2, round(w * (1 - q[k] ** 2.2 * .8))); dc.line([pt[k], pt[k + 1]], fill=255, width=ww); dl.line([pt[k], pt[k + 1]], fill=int(v * (.55 + .45 * min(1, u[k] * 5)) * (1 + .12 * np.sin(u[k] * 9 + i))) if v < 220 else 240, width=ww)
    c = np.asarray(cob.resize((N, N), Image.BOX), float) / 255; z = np.asarray(luz.resize((N, N), Image.BOX), float) / 255; z = dilata(np.where(c > .3, z, 0), c > .3, 12); l2 = z / z[c > .5].mean() * .5; h = np.clip(l2, 0, 1); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 1.1
    return {'%da' % K: np.repeat((np.clip(L8(np.clip(l2, .03, 1)), 0, 1) * 255 + .5).astype(np.uint8)[..., None], 3, 2), '%dn' % K: (np.clip(np.stack([.5 - gx * .5, np.full((N, N), .5)], -1), 0, 1) * 255 + .5).astype(np.uint8), '%dr' % K: (c * 255 + .5).astype(np.uint8)}
if __name__ == '__main__':
    d = dict(np.load(T + 'camadas_cavalo.npz')); d.update(faz(np.random.default_rng(5))); np.savez_compressed(T + 'camadas_cavalo.npz', **d); I = d['10a'][..., 0] * (d['10r'] / 255.); Image.fromarray(np.hstack([d['10r'], I.astype(np.uint8)])).save('/tmp/s/mecha.png')
