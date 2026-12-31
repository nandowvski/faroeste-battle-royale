# Texturas do jogo, pintadas por conta: cada uma guarda a inclinação da superfície (R, G) e a claridade (B).
# uso: python3 tools/texturas.py [pasta] -> assets/tex/<n>.jpg
import sys, numpy as np
from PIL import Image, ImageFile; ImageFile.MAXBLOCK = 1 << 24
N = 1024; Y, X = np.mgrid[0:N, 0:N] / N; out = sys.argv[1] if len(sys.argv) > 1 else 'assets/tex'
R = np.random.default_rng(1885)
def val(px, py, x=X, y=Y, seed=0):  # ruído suave que repete
    g = np.random.default_rng(seed * 7919 + px * 131 + py).random((py, px)); u = x * px; v = y * py; i = np.floor(u).astype(int); j = np.floor(v).astype(int); a = u - i; b = v - j
    a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); G = lambda p, q: g[q % py, p % px]
    return (G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b
def fbm(px, py, o=5, x=X, y=Y, seed=0, k=.5):
    s = 0; w = 1; t = 0
    for i in range(o): s = s + w * val(px << i, py << i, x, y, seed + i); t += w; w *= k
    return s / t
def vor(px, py, x=X, y=Y, seed=0, j=.9):  # distâncias F1, F2 e sorteio da célula
    r = np.random.default_rng(seed + 5000); ox = .5 + (r.random((py, px)) - .5) * j; oy = .5 + (r.random((py, px)) - .5) * j; c = r.random((py, px)); u = x * px; v = y * py; i = np.floor(u).astype(int); k = np.floor(v).astype(int)
    f1 = np.full(x.shape, 9.); f2 = f1.copy(); cel = f1.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            p = i + a; q = k + b; d = np.hypot(p + ox[q % py, p % px] - u, q + oy[q % py, p % px] - v); m = d < f1
            f2 = np.where(m, f1, np.minimum(f2, d)); cel = np.where(m, c[q % py, p % px], cel); f1 = np.where(m, d, f1)
    return f1, f2, cel
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def tracos(n, comp, larg, ang, var, seed, h=None):  # fios soltos: capim, palha, fibra
    r = np.random.default_rng(seed); H = np.zeros((N, N)); L = np.full((N, N), .5)
    for _ in range(n):
        a = ang + r.normal() * var; l = comp * r.uniform(.5, 1.3) * N; w = larg * r.uniform(.6, 1.4) * N; cx, cy = r.random(2) * N; k = r.normal() * .5 / l; m = int(l) + 2; t = np.linspace(-.5, .5, m) * l
        z = r.random(); c = .5 + (r.random() - .5) * .8; px = cx + np.cos(a) * t - np.sin(a) * k * t * t; py = cy + np.sin(a) * t + np.cos(a) * k * t * t; W = int(np.ceil(w))
        for q in range(-W, W + 1):
            e = 1 - (q / w) ** 2
            if e <= 0: continue
            i = (np.round(px - np.sin(a) * q)).astype(int) % N; j = (np.round(py + np.cos(a) * q)).astype(int) % N; v = z * .75 + np.sqrt(e) * .25; o = v > H[j, i]; H[j[o], i[o]] = v; L[j[o], i[o]] = c * (.72 + .28 * e)
    return H, L
def salva(n, h, l, forca):  # forca: relevo em relação ao tamanho do ladrilho
    gx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * N / 2 * forca; gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * N / 2 * forca; q = 1 / np.sqrt(gx * gx + gy * gy + 1)
    F = np.fft.rfft2(l - l.mean()); q2 = np.hypot(np.fft.fftfreq(N)[:, None] * N, np.fft.rfftfreq(N)[None] * N); l = np.fft.irfft2(F * (1 - .7 * np.exp(-(q2 / 3.2) ** 2)), (N, N)) + .5  # tira a mancha grande, que denunciaria a repetição
    A = np.stack([gx * q * .5 + .5, gy * q * .5 + .5, l], -1); Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype('uint8')).save(f'{out}/{n}.jpg', quality=80, subsampling=0, optimize=True)
def areia():
    w = (fbm(3, 3, 3, seed=1) - .5) * .16; w2 = (fbm(7, 7, 3, seed=2) - .5) * .05; f = ((Y + w + w2) * 13 + X * 2) % 1; on = np.where(f < .68, f / .68, (1 - f) / .32); on = on * on * (3 - 2 * on); amp = st(.3, .68, fbm(4, 4, 3, seed=4)); g = val(420, 420, seed=5) * .5 + val(230, 230, seed=6) * .5; f1, _, c = vor(46, 46, seed=7); s = (c > .93) * st(.32, .1, f1)
    h = on * .011 * (.2 + .8 * amp) + g * .0014 + s * .008 + fbm(5, 5, 4, seed=8) * .02; l = .5 + (on - .5) * .16 * amp + (g - .5) * .3 + (fbm(5, 5, 4, seed=8) - .5) * .5 - s * .22 * (c * 9 % 1); return h, l, 1.
def terra():
    b = fbm(5, 5, 6, seed=20); x = X + (fbm(9, 9, 3, seed=21) - .5) * .05; y = Y + (fbm(9, 9, 3, seed=22) - .5) * .05; a, c, q = vor(9, 9, x, y, seed=23); racha = st(.07, .0, c - a) * st(.42, .62, fbm(3, 3, 3, seed=24)); f1, _, k = vor(34, 34, seed=25); s = (k > .72) * st(.36 * (k - .5) * 2, .0, f1); g2, _, k2 = vor(90, 90, seed=26); p = (k2 > .6) * st(.4, .1, g2); g = val(400, 400, seed=27)
    return b * .035 - racha * .010 + s * .013 + p * .004 + g * .0012, .5 + (b - .5) * .8 - racha * .3 + s * ((k * 13 % 1) - .45) * .55 + p * .12 * ((k2 * 17 % 1) - .3) + (g - .5) * .2 + (q - .5) * .05, 1.
def capim():
    H, L = tracos(5200, .055, .0021, 0, 3.2, 40); b = fbm(6, 6, 4, seed=41); m = st(.32, .55, b + (val(60, 60, seed=42) - .5) * .25); h, l, _ = terra(); return H * .016 * m + h * .7, l * (1 - m) + m * (L * 1.05 - .02) + (b - .5) * .25, 1.
def rocha():
    y = Y + (fbm(2, 2, 4, seed=50) - .5) * .10; cam = val(1, 13, X, y, 51) * .6 + val(2, 34, X, y, 52) * .4; deg = np.floor(cam * 7) / 7 + st(.0, .35, cam * 7 % 1) / 7; x = X + (fbm(4, 4, 4, seed=53) - .5) * .12; a, c, q = vor(5, 9, x, y, seed=54); fr = st(.07, .0, c - a) * st(.40, .60, fbm(3, 3, 3, seed=58)); a2, c2, q2 = vor(15, 26, x, y, seed=55); f2 = st(.10, .0, c2 - a2) * st(.42, .62, fbm(4, 4, 3, seed=59)); d = fbm(12, 18, 5, seed=56); r = val(1, 90, X, y + d * .02, 57)
    h = deg * .075 + q * .018 + q2 * .007 - fr * .010 - f2 * .0022 + d * .024; l = .5 + (deg - .5) * .60 + (q - .5) * .20 + (q2 - .5) * .10 - fr * .16 - f2 * .05 + (d - .5) * .5 + (r - .5) * .14; return h, l, 1.
def madeira():
    y = Y + (fbm(2, 3, 3, seed=60) - .5) * .09; nos = np.zeros((N, N)); 
    for kx, ky, r in ((.23, .31, .05), (.71, .77, .04), (.55, .12, .022)):
        dx = (X - kx + .5) % 1 - .5; dy = (Y - ky + .5) % 1 - .5; d = np.hypot(dx * .5, dy) / r; nos = np.maximum(nos, np.exp(-d * d * .9)); y = y + np.sign(dy) * .035 * np.exp(-(d * .55) ** 2) * (r / .05)
    an = val(3, 46, X, y, 61); fi = val(9, 190, X, y, 62) * .6 + val(20, 380, X, y, 63) * .4; an2 = val(2, 16, X, y, 64); ra = st(.80, .93, val(5, 80, X, y, 65)) * st(.45, .7, val(7, 9, seed=66)); mk = fbm(4, 4, 5, seed=67); po = st(.86, .95, val(300, 160, seed=68))
    h = an * .012 + fi * .007 + an2 * .012 - ra * .022 - nos * .012 - po * .002; l = .5 + (an - .5) * .42 + (fi - .5) * .30 + (an2 - .5) * .30 - ra * .45 - nos * .33 + (mk - .5) * .34; return h, l, 1.
def telha():
    n = 6; v = Y * n; j = np.floor(v).astype(int); f = v - j; r = np.random.default_rng(70); h = np.zeros((N, N)); l = np.full((N, N), .5); g = val(150, 7, seed=71) * .6 + val(300, 14, seed=72) * .4; mk = fbm(5, 5, 4, seed=73)
    for a in range(n):
        c = np.sort(r.random(9)) * .5 + np.arange(9) / 9 * .5; c = np.sort((c + r.random()) % 1); m = j == a; x = X[m]; i = np.searchsorted(c, x) % 9; q0 = c[i - 1]; q1 = c[i]; w = (q1 - q0) % 1; u = ((x - q0) % 1) / np.maximum(w, 1e-3); cor = r.random(9)[i]; tam = r.random(9)[i] * .14; ff = f[m]; bor = np.minimum(u, 1 - u) * w; fe = st(0, .004, bor); po = ff > .86 + tam - .07
        alt = np.where(po, .1, .45 + ff * .55 + cor * .14); h[m] = alt * fe * .030 + g[m] * .004 * fe; l[m] = np.where(po, .16, .30 + cor * .34 + ff * .12) * (.35 + .65 * fe) + (g[m] - .5) * .30
    return h, l + (mk - .5) * .3, 1.
def pedra():
    x = X + (fbm(6, 6, 3, seed=80) - .5) * .02; y = Y + (fbm(6, 6, 3, seed=81) - .5) * .02; n = 7; v = y * n; j = np.floor(v).astype(int); f = v - j; u = x * 4 + (j % 2) * .5 + np.sin(j * 5.1) * .12; i = np.floor(u).astype(int); g = u - i; r = np.random.default_rng(82).random((n, 4)); c = r[j % n, i % 4]; e = np.minimum(np.minimum(g, 1 - g) / 4, np.minimum(f, 1 - f) / n); m = st(.004, .022, e + (fbm(24, 24, 3, seed=83) - .5) * .014); d = fbm(16, 16, 5, seed=84); a, b, _ = vor(20, 20, seed=85)
    return m * (.026 + c * .016) + d * .020 + val(300, 300, seed=86) * .0018, .30 + m * (.13 + c * .24) + (d - .5) * .62 - st(.05, 0, b - a) * m * .10 * (c > .5), 1.
def palha():
    H, L = tracos(9000, .16, .0026, 0, .38, 90); H2, L2 = tracos(1500, .10, .0024, .4, 1.4, 91); m = H2 > .62; return np.where(m, H2 + .15, H) * .03, np.where(m, L2 + .12, L) + (fbm(5, 5, 4, seed=92) - .5) * .4, 1.
def couro():
    x = X + (fbm(8, 8, 3, seed=100) - .5) * .02; a, b, c = vor(74, 74, x, Y, seed=101); a2, b2, _ = vor(9, 9, x, Y + (x - X), seed=102); v = st(.0, .3, b - a); d = fbm(5, 5, 5, seed=103); vin = st(.035, 0, b2 - a2) * st(.5, .7, fbm(4, 4, 2, seed=104)); return v * .0034 + d * .012 - vin * .004, .38 + v * .16 + (d - .5) * .75 - vin * .16, 1.
def pano():
    n = 128; a = np.sin(X * n * np.pi) ** 2; b = np.sin(Y * n * np.pi) ** 2; q = ((np.floor(X * n) + np.floor(Y * n)) % 2); f = np.where(q > 0, a ** .5 * (.6 + .4 * b), b ** .5 * (.6 + .4 * a)); d = fbm(4, 4, 5, seed=110); fi = val(260, 12, seed=111) * .5 + val(12, 260, seed=112) * .5; return f * .0021 + d * .014, .42 + f * .14 + (d - .5) * .55 + (fi - .5) * .22, 1.
def metal():
    H, L = tracos(1700, .05, .0008, 0, 3.2, 120); d = fbm(4, 4, 6, seed=121); a = st(.56, .72, d); return -H * .0011 + d * .008 + a * val(200, 200, seed=122) * .004, .5 + (d - .5) * .6 + H * .10 - a * .20 * val(90, 90, seed=123), 1.
def cacto():
    n = 8; f = (X * n + (fbm(3, 3, 3, seed=130) - .5) * .12) % 1; go = np.sin(f * np.pi) ** .7; d = fbm(8, 5, 5, seed=131); u = (f - .5) / n; k = (Y * 14 + np.floor(X * n) * .37) % 1; e = np.exp(-(((u * 1) / .0045) ** 2 + ((k - .5) / 14 / .0045) ** 2)); esp = np.zeros((N, N))
    for a in (-.9, -.35, .35, .9):
        for s in (1, -1): dx = u; dy = (k - .5) / 14 * s; t = dx * np.sin(a) + dy * np.cos(a); p = np.abs(dx * np.cos(a) - dy * np.sin(a)); esp = np.maximum(esp, (t > 0) * (t < .024) * st(.0014, .0004, p))
    return go * .030 + e * .008 + d * .006, .20 + go * .36 + (d - .5) * .42 + e * .3 + esp * .42, 1.
L = [areia, terra, capim, rocha, madeira, telha, pedra, palha, couro, pano, metal, cacto]
if __name__ == '__main__':
    import os; from concurrent.futures import ProcessPoolExecutor; os.makedirs(out, exist_ok=True)
    def um(i): h, l, f = L[i](); salva(i, h, l, f)
    p = [];
    for i in range(len(L)):
        if len(p) >= 4: os.waitpid(p.pop(0), 0)
        q = os.fork()
        if not q: um(i); os._exit(0)
        p.append(q)
    for q in p: os.waitpid(q, 0)
