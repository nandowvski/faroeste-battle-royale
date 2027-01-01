# Batidas de casco a partir de gravações de galope de verdade (créditos em assets/som/CREDITOS.md): separa cada batida, iguala o timbre ao de um cavalo
# em terra batida e soma o peso no chão, a terra que voa e o arreio. Uso: python cascos.py <pasta com ground.mp3, gallop_01.ogg, gallop_02.ogg> <saida.ogg>
import numpy as np, subprocess, sys
SR = 48000; rn = np.random.default_rng(4)
def le(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)
def batidas(x, h=120):
    e = np.sqrt(np.convolve(x ** 2, np.ones(360) / 360, 'same'))[::h]; d = np.maximum(0, np.diff(np.log(e + 1e-4))); on = [i for i in range(6, len(d) - 6) if d[i] > .12 and d[i] == d[i - 6:i + 13].max() and e[min(len(e) - 1, i + 7)] > .16 * e.max()]
    return [i * h for i in on]
def corta(x, a, n): a = max(0, a - 300); q = x[a:a + n].copy(); q = np.pad(q, (0, n - len(q))); q[:96] *= np.linspace(0, 1, 96); k = int(n * .45); q[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2; return q
def banda(x, a, b): F = np.fft.rfft(x, 2 * len(x)); f = np.fft.rfftfreq(2 * len(x), 1 / SR); g = 1 / (1 + (a / np.maximum(f, 1)) ** 4) / (1 + (f / b) ** 4); return np.fft.irfft(F * np.sqrt(g))[:len(x)]
def envelope(xs): # timbre médio, alisado em 1/3 de oitava
    f = np.fft.rfftfreq(16384, 1 / SR); P = np.mean([abs(np.fft.rfft(x, 16384)) ** 2 / (x ** 2).sum() for x in xs], 0); c = np.geomspace(45, 16000, 30); return c, np.array([P[(f > q / 1.13) & (f < q * 1.13)].mean() for q in c])
pasta, saida = sys.argv[1:3]; g = le(pasta + '/ground.mp3'); G = [corta(g, a, 4000) for a in [200] + batidas(g)]; c, alvo = envelope(G); H = []
for f in ('gallop_01.ogg', 'gallop_02.ogg'):
    x = le(pasta + '/' + f); on = batidas(x)
    for a, b in zip(on, on[1:] + [len(x)]):
        if b - a > 3600: H.append(corta(x, a, min(b - a + 500, 6200)))
H.sort(key=lambda q: -(q[:2400] ** 2).sum() / (q ** 2).sum()); H = H[:16]; _, tem = envelope(H); gan = np.clip(np.sqrt(alvo / (tem + 1e-12)), .12, 6); gan[c > 5000] = gan[(c > 2500) & (c < 5000)].mean(); print('batidas', len(G), len(H), 'correção dB', np.round(20 * np.log10(gan)).astype(int))
def iguala(x): F = np.fft.rfft(x, 2 * len(x)); f = np.fft.rfftfreq(2 * len(x), 1 / SR); return np.fft.irfft(F * np.exp(np.interp(np.log(np.maximum(f, 1)), np.log(c), np.log(gan))))[:len(x)]
def tom(x, k): return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)
def soma(a, b, t=0., g=1.): i = int(t * SR); n = min(len(b), len(a) - i); a[i:i + n] += b[:n] * g
def nrm(x): return x / (abs(x).max() + 1e-9)
def terra(T, n, f0, f1): # grãos de terra que saltam e caem
    a = np.zeros(int(T * SR))
    for _ in range(n): t = .004 + rn.random() ** 1.7 * T * .8; d = int(rn.uniform(.0015, .006) * SR); q = rn.standard_normal(d) * np.exp(-np.arange(d) / d * 4); soma(a, banda(np.pad(q, (0, 200)), f0, rn.uniform(.6, 1) * f1), t, rn.uniform(.2, 1) * np.exp(-t * 9))
    return nrm(a)
def peso(f, d): t = np.arange(int(.22 * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * np.exp(-t * 55))) / SR) * np.minimum(1, t / .002) * np.exp(-t / d)
def arreio(): # fivela e argola batendo de leve
    t = np.arange(int(.16 * SR)) / SR; return sum(a * np.sin(2 * np.pi * f * rn.uniform(.96, 1.04) * t + rn.random() * 6) * np.exp(-t / d) for f, a, d in ((2850, .5, .018), (4380, .4, .012), (6120, .25, .009))) * np.minimum(1, t / .001)
def golpe(forte, i):
    a = np.zeros(int(.36 * SR if forte else .26 * SR)); k = rn.uniform(.86, 1.08) * (1 if forte else 1.1); b = nrm(iguala(H[i % len(H)])) if i % 4 else nrm(G[(i // 4) % len(G)]); b = tom(b, k)
    if not forte: b = banda(b, 90, 3800)
    soma(a, b, .004, .9); soma(a, peso(rn.uniform(62, 74) if forte else rn.uniform(84, 98), .034 if forte else .018), .004, .30 if forte else .14)
    soma(a, terra(.30 if forte else .2, 46 if forte else 16, 900, 7200), .008, .52 if forte else .26); soma(a, banda(rn.standard_normal(int(.14 * SR)) * np.exp(-np.arange(int(.14 * SR)) / SR / .028), 500, 2600), .012, .22 if forte else .12)
    if rn.random() < .5: soma(a, arreio(), rn.uniform(.05, .11), .045 if forte else .03)
    a *= .30 / np.sqrt((a[:int(.07 * SR)] ** 2).mean()); a = np.tanh(a * 1.25); a[-1200:] *= np.linspace(1, 0, 1200); return a * .92
L = [golpe(1, i) for i in range(10)] + [golpe(0, i + 3) for i in range(8)]; x = np.concatenate([np.pad(q, (0, int(.40 * SR) - len(q))) for q in L]) # cada batida ocupa 0,40 s
F = abs(np.fft.rfft(np.concatenate(L[:10]))) ** 2; fr = np.fft.rfftfreq(sum(map(len, L[:10])), 1 / SR); print('bandas', [round(F[(fr >= a) & (fr < b)].sum() / F.sum(), 2) for a, b in ((0, 80), (80, 200), (200, 600), (600, 2000), (2000, 6000), (6000, 24000))])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '5', saida], input=x.astype(np.float32).tobytes(), check=True)
