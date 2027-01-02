# Música original do tiroteio: viola de aço, assovio, bumbo a galope, sinos e cordas graves. Gera assets/musica/combate.ogg (volta sem emenda).
# Uso: python3 tools/musica_combate.py
import numpy as np, subprocess, os, sys
SR = 44100; BPM = 152; B = 60 / BPM; BAR = 4 * B; NB = 32; N = int(round(NB * BAR * SR)); R = np.random.default_rng(5)
mix = {k: np.zeros((2, N + SR * 6)) for k in ('viola', 'viola2', 'baixo', 'perc', 'sopro', 'cordas', 'sino')}
f = lambda m: 440 * 2 ** ((m - 69) / 12)
def poe(k, a, t, g=1, pan=0):
    i = int(round(t * SR)); i = max(i, 0); l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4); mix[k][0, i:i + len(a)] += a * g * l; mix[k][1, i:i + len(a)] += a * g * r
def lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); from scipy.signal import lfilter; return lfilter([1 - a], [1, -a], x)
def hp(x, fc): return x - lp(x, fc)
from scipy.signal import lfilter, butter, sosfilt
def bp(x, lo, hi, n=2): return sosfilt(butter(n, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
cache = {}
def corda(m, d, br=.5, dec=.9965, pos=.13, v=0):  # corda de aço dedilhada (Karplus-Strong com ponto de ataque)
    c = (m, round(d, 2), br, dec, v)
    if c in cache: return cache[c]
    n = int(d * SR); P = SR / f(m); p = int(P - .5); fr = P - .5 - p; ex = R.uniform(-1, 1, p); ex = lp(ex, 2500 + 9000 * br); q = max(1, int(p * pos)); ex = ex - np.roll(ex, q); x = np.zeros(n); x[:p] = ex[:n][:p]
    # laço: atraso p, média de dois pontos e atraso fracionário
    a = np.zeros(p + 3); a[0] = 1; w = [(1 - fr) * .5, .5, fr * .5]; 
    for i, k in enumerate(w): a[p + i] -= dec * k
    y = lfilter([1], a, x); y *= np.minimum(1, np.arange(n)[::-1] / (SR * .03)); y /= np.abs(y).max() + 1e-9; cache[c] = y; return y
def dupla(m, t, d, g=1, pan=0, br=.55, k='viola'):  # par de cordas da viola: uma na oitava de cima, quase junta
    poe(k, corda(m, d, br), t, g, pan); poe(k, corda(m + 12, d, br, .994, .11, 1), t + .004 + R.uniform(0, .004), g * .55, pan + .08); poe(k, corda(m + .06, d, br, .9962, .13, 2), t + .002, g * .5, pan - .08)
AC = {'Am': [45, 52, 57, 60, 64], 'F': [41, 53, 57, 60, 65], 'E': [40, 52, 56, 59, 64], 'Dm': [50, 57, 62, 65, 69], 'G': [43, 55, 59, 62, 67], 'E7': [40, 52, 56, 62, 64], 'C': [48, 55, 60, 64, 67], 'Bb': [46, 53, 58, 62, 65]}
PR = 'Am Am F E Am Am F E Dm Am Dm E F G E E7 Am Am F G Am Am Bb E Dm Am Bb E F G E E7'.split(); assert len(PR) == NB
# viola: arpejo corrido em semicolcheias com acento de galope e rasgueado na virada
ORD = [0, 2, 3, 2, 4, 3, 2, 3, 1, 2, 3, 2, 4, 3, 2, 3]
for b, ch in enumerate(PR):
    A = AC[ch]; t0 = b * BAR; calmo = 16 <= b < 18
    for s in range(16):
        if calmo and s % 2: continue
        ac = 1.0 if s % 8 in (0, 3, 6) else .55; m = A[ORD[s]] + (12 if ORD[s] == 0 and s else 0); dupla(m, t0 + s * B / 4 + R.normal(0, .0025), .55 if s % 4 else .8, .30 * ac, -.38 + .1 * np.sin(s), .45 + .3 * ac)
    if b >= 4: # batida rasgada no contratempo, do outro lado
        for s, g in ((2, .8), (3, .5), (6, 1), (10, .8), (11, .5), (14, 1)):
            if calmo: break
            for i, m in enumerate(A[1:]): poe('viola2', corda(m + 12, .22, .8, .985, .1, 3), t0 + s * B / 4 + i * .006, .16 * g, .45)
    if b % 8 == 7: # virada: rasgueado descendo
        for s in range(8):
            for i, m in enumerate(A[1:][::-1 if s % 2 else 1]): poe('viola2', corda(m + 12, .3, .9, .988, .1, 3), t0 + 2 * B + s * B / 4 + i * .005, .10 + .022 * s, .2)
    for s, g in ((0, 1), (3, .6), (4, .8), (6, .6), (8, 1), (11, .6), (12, .8), (14, .7)): # baixo a galope
        if calmo and s: continue
        m = A[0] - (0 if A[0] < 45 else 12) + (7 if s in (6, 14) else 0); x = corda(m, .5, .18, .990, .2, 4); poe('baixo', lp(x, 900), t0 + s * B / 4, .62 * g, 0)
# percussão: bumbo grave, cascos, chocalho, caixa seca e estalo de chicote
def bumbo(v=1): t = np.arange(int(.34 * SR)) / SR; return v * (np.sin(2 * np.pi * (46 * t + 62 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 11) + bp(R.normal(0, 1, len(t)), 90, 900) * np.exp(-t * 60) * .25)
def casco(v=1): t = np.arange(int(.09 * SR)) / SR; k = R.uniform(.92, 1.08); return v * (np.sin(2 * np.pi * 640 * k * t) * np.exp(-t * 75) + .6 * np.sin(2 * np.pi * 1130 * k * t) * np.exp(-t * 95) + bp(R.normal(0, 1, len(t)), 500, 2600) * np.exp(-t * 110) * .5)
def caixa(v=1): t = np.arange(int(.2 * SR)) / SR; return v * (bp(R.normal(0, 1, len(t)), 700, 7500) * np.exp(-t * 24) * .8 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * .5)
def choc(v=1): t = np.arange(int(.07 * SR)) / SR; return v * hp(R.normal(0, 1, len(t)), 6000) * np.sin(np.minimum(1, t / .012) * np.pi / 2) * np.exp(-t * 55)
def chicote(): t = np.arange(int(.5 * SR)) / SR; a = bp(R.normal(0, 1, len(t)), 900, 9000) * (np.exp(-np.maximum(0, .16 - t) * 30) * (t < .16) * .22 + (t >= .16) * np.exp(-(t - .16) * 42)); return a
for b in range(NB):
    t0 = b * BAR; calmo = 16 <= b < 18
    for s in range(16):
        t = t0 + s * B / 4 + R.normal(0, .002)
        if not calmo and s % 4 != 1: poe('perc', casco(1 if s % 4 == 0 else .6), t, .26, .25 if s % 2 else -.25)
        poe('perc', choc(.9 if s % 4 == 2 else .45), t, .20 if b >= 2 else .1, .5)
    for s, g in ((0, 1), (6, .7), (8, 1), (11, .55), (14, .6)):
        if calmo and s: continue
        poe('perc', bumbo(g), t0 + s * B / 4, .95)
    if b >= 2 and not calmo:
        for s in (4, 12): poe('perc', caixa(1), t0 + s * B / 4, .40, -.1)
    if b % 8 == 7 or b == 17:
        for s in range(8, 16): poe('perc', caixa(.35 + .08 * (s - 8)), t0 + s * B / 4, .42, .1)
    if b in (4, 12, 18, 24): poe('perc', chicote(), t0 - .16, .34, .55 if b % 8 else -.55)
# assovio: linha original em lá menor, com portamento, vibrato e sopro. (compasso, tempo, duração, nota)
MEL = [(4,0,1.5,81),(4,1.5,.5,84),(4,2,2,83),(5,0,1,81),(5,1,.5,79),(5,1.5,.5,76),(5,2,2,81),(6,0,1.5,77),(6,1.5,.5,81),(6,2,1,84),(6,3,1,83),(7,0,3.4,80),
 (8,0,1.5,86),(8,1.5,.5,84),(8,2,1,81),(8,3,1,77),(9,0,1,76),(9,1,1,81),(9,2,2,84),(10,0,1.5,86),(10,1.5,.5,89),(10,2,1,86),(10,3,1,84),(11,0,3.4,83),(12,0,1,81),(12,1,1,84),(12,2,2,89),(13,0,1,86),(13,1,1,83),(13,2,2,91),(14,0,2,88),(14,2,1,86),(14,3,1,83),(15,0,3.2,80),
 (18,0,1,84),(18,1,.5,83),(18,1.5,.5,81),(18,2,2,89),(19,0,1.5,91),(19,1.5,.5,89),(19,2,2,86),(20,0,1.5,88),(20,1.5,.5,91),(20,2,2,93),(21,0,1,91),(21,1,.5,88),(21,1.5,.5,84),(21,2,2,88),(22,0,1.5,89),(22,1.5,.5,86),(22,2,1,82),(22,3,1,86),(23,0,3.4,88),
 (24,0,1,86),(24,1,1,89),(24,2,2,93),(25,0,1,91),(25,1,.5,88),(25,1.5,.5,84),(25,2,2,88),(26,0,1,89),(26,1,1,86),(26,2,2,82),(27,0,3.4,83),(28,0,1,84),(28,1,1,89),(28,2,2,93),(29,0,1,95),(29,1,1,91),(29,2,2,86),(30,0,2,92),(30,2,1,91),(30,3,1,88),(31,0,3,80)]
def assovio(MEL, tom=0, g=1, pan=0, det=0):
    L = N + SR * 2; fr = np.zeros(L); am = np.zeros(L); ult = None
    for i, (b, q, d, m) in enumerate(MEL):
        a = int((b * BAR + q * B) * SR); z = int((b * BAR + (q + d) * B) * SR); leg = ult is not None and a - ult[1] < SR * .03; n = z - a; F = f(m + tom + det); x = np.arange(n) / SR; de = ult[0] if leg else F * .955; fr[a:z] = F + (de - F) * np.exp(-x / (.022 if leg else .030)); vib = np.clip((x - .20) / .25, 0, 1); fr[a:z] *= 1 + vib * .0085 * np.sin(2 * np.pi * 5.7 * x + i)
        e = np.minimum(1, x / (.012 if leg else .035)) * np.minimum(1, (n - np.arange(n)) / (SR * .07)); am[a:z] = e * (.86 + .14 * np.exp(-x * 3)) * (1 + vib * .10 * np.sin(2 * np.pi * 5.7 * x + i + .8)); ult = (F, z)
    fr[fr == 0] = 1000; ph = 2 * np.pi * np.cumsum(fr) / SR; am = lp(am, 60); s = np.sin(ph) + .045 * np.sin(2 * ph) + .016 * np.sin(3 * ph); so = R.normal(0, 1, L); so = bp(so, 1100, 4200, 1) * (.055 + .03 * np.sin(ph * .5)); x = (s * .9 + so) * am; poe('sopro', x[:N + SR], 0, g, pan)
assovio(MEL, 0, .30, .06); assovio([q for q in MEL if q[0] >= 24], -12, .12, -.35, .04); assovio([(b, q, d, {93: 89, 91: 88, 95: 91, 89: 86, 88: 84, 86: 83, 84: 81, 83: 80, 92: 88, 82: 77, 80: 76}.get(m, m - 3)) for b, q, d, m in MEL if b >= 28], 0, .15, .4)
# cordas graves em tremolo, que crescem; sinos nas mudanças
for b, ch in enumerate(PR):
    n = int(BAR * SR * 1.03); t = np.arange(n) / SR; cre = .5 + .5 * np.sin(np.pi * min(1, (b % 8 + 1) / 8) / 2); tr = .55 + .45 * np.abs(np.sin(np.pi * t / (B / 4))) ** .7; e = np.minimum(1, t / .05) * np.minimum(1, (t[-1] - t) / .05)
    for i, m in enumerate([AC[ch][0], AC[ch][2], AC[ch][3]]):
        for dt, pn in ((-.05, -.6), (.06, .6)): ph = 2 * np.pi * f(m + dt) * t; x = sum(np.sin(ph * k + k * k * i) / k ** 1.15 for k in range(1, 9)); poe('cordas', lp(x, 1500) * e * tr, b * BAR, .040 * cre * (1.6 if 16 <= b < 18 else 1), pn)
for b, m in ((0, 57), (8, 62), (16, 57), (18, 65), (24, 62), (31, 52)):
    t = np.arange(int(3.6 * SR)) / SR; x = sum(g * np.sin(2 * np.pi * f(m) * r * t) * np.exp(-t * d) for r, g, d in ((.5, .5, .7), (1, 1, 1.0), (1.19, .5, 1.4), (1.5, .35, 1.7), (2, .6, 1.6), (2.74, .3, 2.6), (3.76, .2, 3.6))); poe('sino', x, b * BAR, .13, -.15)
# sala: eco curto de desfiladeiro
def sala(x, T, pre, fc):
    n = int(T * SR); h = np.stack([lp(R.normal(0, 1, n), fc) * np.exp(-np.arange(n) / SR * 6.9 / T) for _ in range(2)]); h /= np.sqrt((h ** 2).sum(1, keepdims=True)); M = 1 << int(np.ceil(np.log2(x.shape[1] + n))); y = np.fft.irfft(np.fft.rfft(x, M) * np.fft.rfft(h, M), M)[:, :x.shape[1]]; p = int(pre * SR); return np.pad(y, ((0, 0), (p, 0)))[:, :x.shape[1]]
ENV = dict(viola=.12, viola2=.16, baixo=.02, perc=.10, sopro=.34, cordas=.22, sino=.45); GAN = dict(viola=1.75, viola2=1.8, baixo=.90, perc=.62, sopro=.80, cordas=1, sino=1); tot = np.zeros_like(mix['viola'])
for k, x in mix.items():
    if k == 'sopro': d = int(B * .75 * SR); x = x + np.pad(x[::-1], ((0, 0), (d, 0)))[:, :x.shape[1]] * .20
    tot += GAN[k] * (x + ENV[k] * sala(x, 2.1 if k in ('sopro', 'sino') else 1.3, .018, 5200))
y = tot[:, :N].copy(); c = tot.shape[1] - N; y[:, :c] += tot[:, N:]  # a cauda do fim volta para o começo: emenda perfeita
y = np.stack([hp(q, 32) for q in y]); y /= np.percentile(np.abs(y), 99.7); y = np.tanh(y * 1.05) * .86
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/musica/combate.ogg'); raw = (np.clip(y.T, -1, 1) * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4.5', out], input=raw, check=True)
for k, x in mix.items(): print(k, 'rms %.3f' % np.sqrt((GAN[k] * x[:, :N]) ** 2).mean()) if 0 else print(k, 'rms %.4f' % np.sqrt((x[:, :N] ** 2).mean()))
print('dur', N / SR, 'bytes', os.path.getsize(out))
