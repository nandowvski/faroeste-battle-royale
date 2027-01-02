# Sons da nave, dos ETs, do fogo, do gelo, da água, dos lobos e a trilha da missão. Tudo sintetizado aqui. -> assets/nave/*.mp3
import numpy as np, subprocess, wave, os, sys
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
SR = 44100; AQ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/nave/'); R = np.random.default_rng(11); tt = lambda T: np.arange(int(T * SR)) / SR; ru = lambda T: R.normal(0, 1, int(T * SR)); ss = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / (b - a), 0, 1))
bp = lambda x, a, b, k=2: sosfilt(butter(k, [a, min(b, 20000)], 'bandpass', fs=SR, output='sos'), x); lp = lambda x, f, k=2: sosfilt(butter(k, f, 'low', fs=SR, output='sos'), x); hp = lambda x, f, k=2: sosfilt(butter(k, f, 'high', fs=SR, output='sos'), x)
osc = lambda f, T=None: np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, (int(T * SR),)) if T else f) / SR); serra = lambda f: sum(np.sin(2 * np.pi * np.cumsum(f) / SR * k) / k for k in range(1, 14)) * .6
lento = lambda T, hz, s: np.interp(tt(T) * hz, np.arange(int(T * hz) + 3), np.random.default_rng(s).uniform(-1, 1, int(T * hz) + 3))
def varre(x, fc, q=1.2): # filtro passa-faixa com frequência que muda
    o = np.zeros_like(x); l = b = 0.; f = 2 * np.sin(np.pi * np.clip(fc, 20, 9000) / SR); d = 1 / q
    for i in range(len(x)): l += f[i] * b; h = x[i] - l - d * b; b += f[i] * h; o[i] = b
    return o
def sala(x, T=1.6, mix=.25, bri=5000, s=3): n = int(T * SR); ir = np.random.default_rng(s).normal(0, 1, n) * np.exp(-np.arange(n) / SR * 6.9 / T); ir = lp(ir, bri); ir /= np.sqrt((ir ** 2).sum()); y = fftconvolve(x, ir)[:len(x) + n]; o = np.zeros(len(y)); o[:len(x)] = x; return o + y * mix
def grava(nome, x, pico=.89, kb=112, fade=.01, est=False):
    x = np.asarray(x, float); f = int(fade * SR)
    if f and not est: x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    x = x / (np.abs(x).max() + 1e-9) * pico; w = wave.open(AQ + nome + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close(); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', AQ + nome + '.wav', '-b:a', f'{kb}k', AQ + nome + '.mp3'], check=True); os.remove(AQ + nome + '.wav'); print(nome, round(len(x) / SR, 2), 's')
sat = lambda x, k=1.: np.tanh(x * k) / np.tanh(k)
def chega(): # vem de longe: assobio grave que sobe, ronco que cresce e o "uóóm" de frear em cima
    T = 6.2; t = tt(T); u = np.clip(t / 5., 0, 1); e = ss(.1, 4.4, t) ** 1.6 * (1 - .55 * ss(4.8, 6.1, t)); f = 46 + 70 * ss(0, 4.2, t) - 62 * ss(4.1, 5.2, t); w = 1 + .03 * np.sin(2 * np.pi * (3 + 8 * u) * t); g = serra(f * w) * .5 + serra(f * 1.504 * w) * .28 + osc(f * .5) * .7; g = lp(g, 900); alto = (osc(f * 8.02 * w) + osc(f * 9.5 * (1 + .01 * np.sin(2 * np.pi * 11 * t)))) * .10 * ss(1, 4, t); ar = varre(ru(T), 180 + 2600 * ss(.3, 4., t) ** 2 - 2100 * ss(4.2, 5.4, t), 1.1) * .9; tr = .72 + .28 * np.sin(2 * np.pi * np.cumsum(3 + 9 * u) / SR); return sala(sat((g * tr + alto * tr + ar * .55) * e, 1.5), 2.2, .22, 3000)
def hum(): T = 4.4; t = tt(T); a = ss(0, .6, t) * ss(4.4, 3.7, t); w = .6 + .4 * np.sin(2 * np.pi * 5.5 * t); return (osc(52, T) * .9 + osc(78.5, T) * .5 + lp(serra(np.full(len(t), 104.) * (1 + .006 * np.sin(2 * np.pi * 2.3 * t))), 520) * .55 * w + (osc(623, T) + osc(631, T)) * .05 * w + bp(ru(T), 140, 420) * .16) * a
def raio(): # a luz acende: pancada, coro brilhante que sobe e poeira
    T = 6.4; t = tt(T); e = ss(0, .08, t) * ss(6.4, 4.6, t); pa = osc(70 * np.exp(-t * 5) + 34) * np.exp(-t * 3.4) * 1.1; co = np.zeros(len(t))
    for i, f in enumerate([220, 277.2, 329.6, 440, 554.4, 659.3, 880, 1108.7, 1318.5]): co += np.sin(2 * np.pi * np.cumsum(f * (1 + .045 * ss(.3, 4.6, t)) * (1 + .004 * np.sin(2 * np.pi * (4 + i * .7) * t + i))) / SR) * (.16 / (1 + i * .25)) * (.55 + .45 * np.sin(2 * np.pi * (.7 + i * .33) * t + i * 2))
    br = np.zeros(len(t)); 
    for _ in range(130): i = int(R.uniform(.1, 5.3) * SR); n = int(.25 * SR); f = R.uniform(1800, 6800); br[i:i + n] += np.sin(2 * np.pi * f * tt(.25)) * np.exp(-tt(.25) * 26) * R.uniform(.02, .09)
    ar = varre(ru(T), 500 + 2400 * ss(0, 3.5, t) + 300 * np.sin(2 * np.pi * 1.3 * t), 2.2) * .34; return sala((pa + (co + br + ar) * e), 2.4, .45, 7000)
def foge(): # segura, dobra e estoura para o infinito, com um brilho no fim
    T = 3.6; t = tt(T); k = ss(0, .36, t); f = 60 + 210 * k ** 2 + 2600 * np.clip(t - .36, 0, 1) ** 2 * (t > .36) ; g = (serra(np.minimum(f, 2400)) * .5 + osc(f * .5) * .5) * (ss(0, .3, t) * .8) * np.exp(-np.clip(t - .42, 0, 9) * 4.2); bo = np.zeros(len(t)); i = int(.38 * SR); n = len(t) - i; q = tt(n / SR + .001)[:n]; bo[i:] = (osc(95 * np.exp(-q * 6) + 28) * np.exp(-q * 2.6) * 1.3 + lp(ru(n / SR + .001)[:n], 700) * np.exp(-q * 3.5) * .9 + varre(ru(n / SR + .001)[:n], 3800 * np.exp(-q * 2.2) + 150, .9) * np.exp(-q * 1.8) * .8); pin = np.zeros(len(t)); i = int(1.58 * SR); q = tt(1.6); n = min(len(q), len(t) - i); pin[i:i + n] = ((np.sin(2 * np.pi * 2637 * q) + .6 * np.sin(2 * np.pi * 3951 * q) + .4 * np.sin(2 * np.pi * 5274 * q)) * np.exp(-q * 4.5) * .10)[:n]; return sala(sat(g + bo, 1.3) + pin, 3., .35, 4500)
def dentro(): # ar e motores lá de dentro
    T = 8.6; t = tt(T); a = ss(0, 1, t) * ss(8.6, 7.6, t); x = osc(43, T) * .6 + osc(64.7, T) * .3 + lp(serra(np.full(len(t), 86.) * (1 + .004 * lento(T, 2, 5))), 260) * .4 + bp(ru(T), 90, 260) * .22 + varre(ru(T), 620 + 260 * lento(T, .8, 8), 9) * .05
    for i, q in enumerate([1.1, 2.9, 3.2, 5.6, 6.9]): n = int(.16 * SR); k = int(q * SR); x[k:k + n] += np.sin(2 * np.pi * [1450, 1910, 1620, 2300, 1280][i] * tt(.16)) * np.sin(np.pi * np.arange(n) / n) ** 2 * .035
    return sala(x * a, 2.5, .2)[:int(T * SR)]
def acorda(): T = 3.4; t = tt(T); x = varre(ru(T), 300 + 900 * ss(0, 1.4, t), 3) * ss(0, .9, t) * ss(3.2, 1.2, t) * .5 + osc(1180 + 8 * np.sin(2 * np.pi * 6 * t)) * np.exp(-t * 1.3) * .12; x += sum(np.where(t > q, np.exp(-np.clip(t - q, 0, 9) * 26) * np.sin(2 * np.pi * 58 * (t - q)), 0) for q in (.5, .78, 1.45, 1.72, 2.4, 2.66)) * .9; return sala(x, 2., .3)
def alarme(): T = 2.6; t = tt(T); f = np.where((t % .65) < .32, 466, 349) * (1 + .002 * np.sin(2 * np.pi * 7 * t)); return sala(lp(serra(f), 2400) * ((t % .65) < .58) * ss(2.6, 2.0, t) * .5, 1.8, .4, 3500)
def porta(): T = 1.1; t = tt(T); return sala(varre(ru(T), 2600 * np.exp(-t * 3) + 300, 2.) * np.exp(-t * 3.2) * .9 + osc(160 * np.exp(-t * 7) + 60) * np.exp(-t * 6) * .8 + sum(np.where(t > q, np.exp(-np.clip(t - q, 0, 9) * 60), 0) for q in np.arange(0, .5, .055)) * bp(ru(T), 1500, 5200) * .3, 1.4, .3)
def voz(T, f0, form, s, asp=.5, trem=23, fundo=.5): # garganta de ET: pregas finas, estalos e sopro por três ressonâncias que se mexem
    t = tt(T); r = lento(T, 30, s); p = np.cumsum(f0(t) * (1 + .03 * r + .02 * np.sin(2 * np.pi * trem * t))) / SR; pu = np.maximum(0, np.sin(2 * np.pi * p)) ** 7 * (1 + .5 * r); ex = pu * 1.4 + ru(T) * asp * (.35 + .65 * pu) ; return sum(varre(ex, f(t), q) * g for f, q, g in form)
def fala(): # chiado com estalos: "krrr-tk-tk-iiih"
    T = 1.15; t = tt(T); x = voz(T, lambda t: 150 + 260 * ss(.3, .8, t) + 60 * np.sin(2 * np.pi * 9 * t), [(lambda t: 750 + 500 * ss(.3, .9, t), 6, 1), (lambda t: 1900 + 900 * np.sin(2 * np.pi * 3.1 * t), 8, .8), (lambda t: 3600 + 500 * np.sin(2 * np.pi * 5 * t), 9, .5)], 3, .7); e = ss(0, .05, t) * ss(1.1, .7, t) * (.45 + .55 * (np.sin(2 * np.pi * 14 * t) > -.2)); k = sum(np.where(t > q, np.exp(-np.clip(t - q, 0, 9) * 220), 0) for q in (.02, .09, .15, .33, .39, .62)) * bp(ru(T), 1800, 6000) * 1.1; return sala(x * lp(e, 60) + k * .7, 1.2, .25)
def dor(): T = .62; t = tt(T); return sala(voz(T, lambda t: 620 - 260 * t / T + 70 * np.sin(2 * np.pi * 21 * t), [(lambda t: 1250 - 300 * t, 4, 1), (lambda t: 2700 - 600 * t, 6, .9), (lambda t: 4300 + 0 * t, 8, .5)], 7, .5) * ss(0, .015, t) * ss(.62, .2, t), 1.2, .25)
def morre(): T = 1.5; t = tt(T); x = voz(T, lambda t: 780 * np.exp(-t * 1.5) + 70 + 90 * np.sin(2 * np.pi * (13 - 5 * t) * t), [(lambda t: 1500 * np.exp(-t * .8) + 250, 4, 1), (lambda t: 3000 * np.exp(-t * .6) + 300, 6, .8), (lambda t: 4600 * np.exp(-t * .4), 8, .4)], 12, .6) * ss(0, .02, t) * ss(1.45, .5, t); g = bp(ru(T), 200, 900) * (np.sin(2 * np.pi * 19 * t) > .2) * ss(.7, .9, t) * ss(1.45, 1.1, t) * .5; return sala(x + lp(g, 1400), 1.5, .3)
def bote(): T = .75; t = tt(T); return sala(voz(T, lambda t: 300 + 900 * ss(0, .32, t) - 200 * ss(.4, .7, t), [(lambda t: 1100 + 900 * ss(0, .3, t), 4, 1), (lambda t: 2600 + 1200 * ss(0, .3, t), 6, 1), (lambda t: 5000 + 0 * t, 7, .5)], 21, .9) * ss(0, .03, t) * ss(.75, .42, t) + varre(ru(T), 900 + 5000 * ss(.28, .45, t), 1.5) * np.exp(-((t - .42) / .07) ** 2) * .8, 1.1, .2)
def passo(): T = .16; t = tt(T); return lp(ru(T), 900) * np.exp(-t * 55) * .9 + bp(ru(T), 1500, 4200) * np.exp(-((t - .02) / .012) ** 2) * .35 + np.sin(2 * np.pi * (130 - 300 * t) * t) * np.exp(-t * 45) * .5
def some():
    T = 1.2; t = tt(T); x = varre(ru(T), 900 + 5200 * (t / T) ** 2, 3) * ss(0, .25, t) * ss(1.2, .6, t) * .7
    for _ in range(60): i = int(R.uniform(0, .95) * SR); n = int(.12 * SR); x[i:i + n] += np.sin(2 * np.pi * R.uniform(2200, 7800) * tt(.12)) * np.exp(-tt(.12) * 45) * R.uniform(.04, .16)
    return sala(x, 1.4, .3, 8000)
def seringa(): T = 1.6; t = tt(T); x = bp(ru(T), 2500, 9000) * np.exp(-t * 90) * 1.1 + lp(ru(T), 600) * np.exp(-t * 40) * 1. + varre(ru(T), 2400 - 1300 * t, 5) * ss(.12, .2, t) * ss(.95, .6, t) * .55 + osc(900 * np.exp(-t * .9)) * ss(.2, .4, t) * ss(1.6, .9, t) * .10; return sala(x, 1., .2)
def coracao(): T = .5; t = tt(T); return lp(osc(62 * np.exp(-t * 5) + 32) * np.exp(-t * 17) + np.where(t > .17, np.sin(2 * np.pi * 44 * (t - .17)) * np.exp(-np.clip(t - .17, 0, 9) * 20) * .75, 0), 260)
def fogo(): # labareda: sopro grave que ondula e estalos
    T = 3.4; t = tt(T); a = ss(0, .5, t) * ss(3.4, 2.9, t); x = lp(ru(T), 420) * (.6 + .4 * lento(T, 7, 4)) * 1.1 + bp(ru(T), 500, 2200) * (.22 + .2 * lento(T, 11, 9))
    for _ in range(44): i = int(R.uniform(.1, 3.2) * SR); n = int(.02 * SR); x[i:i + n] += bp(R.normal(0, 1, n), 1200, 7000) * np.exp(-np.arange(n) / n * 6) * R.uniform(.3, 1.3)
    return x * a
def zap(T, n, forte): # estalos elétricos: pulsos muito curtos e irregulares por cima de um zumbido de 120 Hz
    t = tt(T); x = np.zeros(len(t)); q = 0.
    while q < T * .8: i = int(q * SR); m = int(R.uniform(.002, .012) * SR); m = min(m, len(x) - i); x[i:i + m] += R.normal(0, 1, m) * np.exp(-np.arange(m) / m * 4) * R.uniform(.4, 1.2); q += R.exponential(1 / n)
    z = lp(serra(np.full(len(t), 119.)), 5200) * (np.abs(lento(T, 60, 6)) > .28) * .9; y = (hp(x, 1400) + bp(z, 700, 6500) * .9 + varre(ru(T), 5200 * np.exp(-t * 7) + 900, 4) * .25) * ss(0, .003, t) * np.exp(-t * (5 if forte else 7)); return sala(sat(y, 2.), .7, .14, 8000)
sino = lambda T, fs, q, g=1.: sum(np.sin(2 * np.pi * f * tt(T) + i) * np.exp(-tt(T) * q * (1 + i * .35)) / (1 + i * .5) for i, f in enumerate(fs)) * g
def estilha(T, n, a, b, q, s): # cacos de gelo: toques de vidro miúdos espalhados
    r = np.random.default_rng(s); x = np.zeros(int(T * SR) + SR)
    for _ in range(n): i = int(r.uniform(0, 1) ** 1.6 * T * .8 * SR); d = r.uniform(.05, .22); t = tt(d); f = r.uniform(a, b); x[i:i + len(t)] += (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * q * r.uniform(.7, 1.6)) * r.uniform(.15, 1)
    return x[:int(T * SR)]
def tirogelo(): T = .9; t = tt(T); return sala(varre(ru(T), 6500 * np.exp(-t * 5) + 900, 2.2) * np.exp(-t * 6) * .8 + estilha(T, 34, 2600, 8200, 34, 4) * .34 * ss(0, .01, t) + sino(T, (3136, 4699, 7040), 9) * .16 + osc(190 * np.exp(-t * 14) + 50) * np.exp(-t * 16) * .5, 1.1, .3, 9000)
def gelobate(): T = .7; t = tt(T); cr = sum(np.where(t > q, np.exp(-np.clip(t - q, 0, 9) * 160), 0) * g for q, g in ((0, 1), (.03, .7), (.07, .8), (.13, .5), (.2, .4), (.3, .3))) * bp(ru(T), 1800, 9500); return sala(cr * 1.2 + estilha(T, 20, 2200, 6800, 40, 5) * .4, .8, .2, 9000)
def gelopasso(): T = .34; t = tt(T); return sala(sum(np.where(t > q, np.exp(-np.clip(t - q, 0, 9) * 120), 0) * g for q, g in ((0, 1), (.025, .8), (.06, .6), (.11, .4))) * bp(ru(T), 900, 7000) + estilha(T, 7, 2000, 5200, 50, 6) * .35, .5, .15)
def gelocav(): T = 1.5; t = tt(T); return sala(estilha(T, 16, 1800, 6200, 24, 7) * .5 + bp(ru(T), 2500, 9000) * (lento(T, 50, 8) > .72) * .35 * ss(0, .1, t) * ss(1.5, 1, t) + osc(210 + 60 * lento(T, 5, 9)) * (np.abs(lento(T, 18, 10)) > .8) * .25, 1.3, .35)
def geloquebra(): T = 2.6; t = tt(T); return sala(sat((osc(85 * np.exp(-t * 7) + 30) * np.exp(-t * 5) * 1.3 + bp(ru(T), 700, 9000) * np.exp(-t * 9) * 1.3 + bp(ru(T), 300, 2400) * np.exp(-t * 4) * .6), 1.4) + estilha(T, 190, 1300, 7600, 22, 11) * .42, 2.2, .35, 8000)
def ventogruta(): T = 8.6; t = tt(T); a = ss(0, 1.2, t) * ss(8.6, 7.4, t); x = varre(ru(T), 380 + 170 * lento(T, .6, 12), 7) * .7 + varre(ru(T), 760 + 260 * lento(T, .8, 13), 12) * .25 + lp(ru(T), 160) * .6; p = np.zeros(len(t)); [p.__setitem__(slice(int(q * SR), int(q * SR) + int(.3 * SR)), sino(.3, (f, f * 2.4), 18) * .12) for q, f in ((1.3, 1500), (3.4, 1900), (4.9, 1350), (6.6, 2100))]; return sala((x + p) * a, 2.8, .4)[:int(T * SR)]
def canino(T, f0, form, s, asp, rug, hz): # garganta de bicho: pregas grossas que tremem irregular, peito e focinho ressoando
    t = tt(T); r = lento(T, 45, s); tr = 1 + rug * (.5 * np.sin(2 * np.pi * np.cumsum(hz + 6 * lento(T, 9, s + 1)) / SR) + .5 * r); p = np.cumsum(f0(t) * (1 + .05 * rug * r)) / SR; ex = (serra(np.diff(p, prepend=0) * SR) * .7 + np.maximum(0, np.sin(2 * np.pi * p)) ** 5) * tr + ru(T) * asp * np.maximum(.15, tr); return sum(varre(ex, f(t), q) * g for f, q, g in form)
def rosna(): T = 1.5; t = tt(T); return sala(sat(canino(T, lambda t: 78 + 14 * np.sin(2 * np.pi * .9 * t) + 10 * t, [(lambda t: 320 + 60 * np.sin(2 * np.pi * 1.3 * t), 2.5, 1), (lambda t: 780 + 120 * t, 4, .8), (lambda t: 2100 + 0 * t, 5, .35)], 31, .55, 1.3, 27) * ss(0, .18, t) * ss(1.5, 1.05, t), 1.8), 1.2, .25, 4500)
def lbote(): T = .8; t = tt(T); return sala(sat(canino(T, lambda t: 105 + 190 * ss(.1, .3, t) - 110 * ss(.38, .7, t), [(lambda t: 420 + 420 * ss(.1, .32, t) - 300 * ss(.4, .7, t), 2.2, 1), (lambda t: 1250 + 500 * ss(.1, .32, t), 3.5, .9), (lambda t: 2700 + 0 * t, 5, .4)], 37, .6, 1.2, 34) * ss(0, .05, t) * ss(.8, .42, t), 2.2), 1.1, .25, 6000)
def lmorde(): T = .5; t = tt(T); return sala(sum(np.where(t > q, np.exp(-np.clip(t - q, 0, 9) * k), 0) * g for q, k, g in ((.0, 130, 1.2), (.07, 90, .8))) * bp(ru(T), 500, 5200) + osc(150 * np.exp(-t * 16) + 60) * np.exp(-t * 20) * .9 + canino(T, lambda t: 130 - 40 * t, [(lambda t: 500 + 0 * t, 3, 1), (lambda t: 1500 + 0 * t, 4, .6)], 41, .6, 1.3, 31) * .5 * ss(.05, .12, t) * ss(.5, .3, t), .8, .2)
def lgane(): T = .75; t = tt(T); f = 620 + 620 * np.exp(-((t - .09) / .07) ** 2) - 260 * ss(.15, .6, t); g = 540 + 420 * np.exp(-((t - .43) / .06) ** 2); x = sum(np.sin(2 * np.pi * np.cumsum(f * k * (1 + .012 * np.sin(2 * np.pi * 19 * t))) / SR) / k ** 1.3 for k in (1, 2, 3, 4)) * ss(0, .02, t) * ss(.32, .16, t) + sum(np.sin(2 * np.pi * np.cumsum(g * k) / SR) / k ** 1.3 for k in (1, 2, 3)) * ss(.36, .39, t) * ss(.68, .48, t) * .6; return sala(bp(x + ru(T) * .10 * ss(0, .02, t) * ss(.5, .2, t), 400, 5200), 1.4, .3)
def uiva():
    T = 4.6; t = tt(T); o = np.zeros(len(t))
    for d, b, g, s in ((0, 1, 1, 1), (.55, .84, .55, 2), (1.0, 1.19, .42, 3)): q = np.clip(t - d, 0, 9); f = b * (255 + 215 * ss(0, .75, q) + 26 * np.sin(2 * np.pi * 4.6 * q) * .18 - 150 * ss(2.3, 3.5, q)) * (1 + .006 * lento(T, 12, s)); e = ss(0, .35, q) * ss(3.5, 2.5, q); o += sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) * a for k, a in ((1, 1), (2, .42), (3, .16), (4, .06))) * e * g
    return sala(o * .5 + varre(ru(T), 900 + 0 * t, 3) * .05 * ss(.2, 1, t) * ss(3.6, 2.6, t), 3.4, .6, 3200)
def lpasso(): T = .14; t = tt(T); return lp(ru(T), 1400) * np.exp(-t * 60) + bp(ru(T), 2500, 7000) * np.exp(-((t - .03) / .01) ** 2) * .5
def bolhas(T, n, a, b, s, d0=.03, d1=.11): # bolhas: cada uma é um assobio curto que sobe
    r = np.random.default_rng(s); x = np.zeros(int(T * SR) + SR)
    for _ in range(n): i = int(r.uniform(0, .92) * T * SR); d = r.uniform(d0, d1); t = tt(d); f = r.uniform(a, b); x[i:i + len(t)] += np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * (t / d) ** 1.5)) / SR) * np.sin(np.pi * t / d) ** .7 * np.exp(-t / d * 2) * r.uniform(.2, 1)
    return x[:int(T * SR)]
def chua(T, q, s, a=500, b=7000): # água batendo: chiado que fecha, com gorgolejo por baixo
    t = tt(T); return (bp(ru(T), a, b) * np.exp(-t * q) * (.75 + .25 * lento(T, 38, s)) + lp(ru(T), 520) * np.exp(-t * q * .8) * .9 + bolhas(T, int(34 * T), 320, 1500, s) * .5 * np.exp(-t * q * .45))
def tiroagua(): T = .95; t = tt(T); return sala(varre(ru(T), 3400 * np.exp(-t * 6) + 620, 1.3) * ss(0, .012, t) * np.exp(-t * 6.5) * 1.1 + osc(260 * np.exp(-t * 13) + 70) * np.exp(-t * 12) * .8 + bolhas(T, 26, 420, 1900, 5) * .55 * np.exp(-t * 3) + bp(ru(T), 2500, 9000) * np.exp(-((t - .09) / .07) ** 2) * .35, .9, .2, 7000)
def aguabate(): T = .8; return sala(chua(T, 8, 6) + osc(170 * np.exp(-tt(T) * 15) + 60) * np.exp(-tt(T) * 15) * .5, .8, .18)
def aguapasso(): T = .36; t = tt(T); return sala(chua(T, 15, 7, 700, 6000) * ss(0, .01, t), .5, .12)
def aguacav(): T = 2.6; t = tt(T); a = ss(0, .5, t) * ss(2.6, 2., t); return ((bp(ru(T), 380, 2600) * (.30 + .16 * lento(T, 9, 8)) + lp(ru(T), 300) * .35) + bolhas(T, 46, 350, 1700, 9) * .55) * a
def suga(): # o ralo do oceano: ronco que cresce e desce de tom, água girando cada vez mais rápido e o gole no fim
    T = 1.9; t = tt(T); u = np.clip(t / 1.15, 0, 1); g = .55 + .45 * np.sin(2 * np.pi * np.cumsum(2.5 + 13 * u ** 1.6) / SR); e = ss(0, .22, t) * ss(1.45, 1.1, t); x = varre(ru(T), 260 + 1900 * u ** 1.7 * (.7 + .3 * np.sin(2 * np.pi * np.cumsum(3 + 11 * u) / SR)), 2.4) * 1.2 * g + lp(serra(150 - 92 * u), 420) * .7 * g + bolhas(T, 70, 240, 1100, 12, .04, .14) * .7
    gole = np.where(t > 1.05, np.sin(2 * np.pi * np.cumsum(np.where(t > 1.05, 300 * np.exp(-np.clip(t - 1.05, 0, 9) * 6) + 48, 0)) / SR) * np.exp(-np.clip(t - 1.05, 0, 9) * 6.5), 0) * 1.5; return sala(sat(x * e + gole, 1.5), 1.6, .35, 3800)
def dimensao(): # abafado, grave, com canto distante e a claridade chegando
    T = 2.3; t = tt(T); u = t / T; co = sum(np.sin(2 * np.pi * np.cumsum(f * (1 + .30 * ss(.8, 1.75, t)) * (1 + .006 * np.sin(2 * np.pi * (3 + i) * t + i))) / SR) * .16 / (1 + i * .4) for i, f in enumerate((164.8, 207.7, 246.9, 329.6, 493.9))) * ss(.1, .9, t); return sala((lp(ru(T), 240) * 1.1 + co + bolhas(T, 60, 260, 900, 14, .05, .16) * .5 + varre(ru(T), 300 + 3800 * ss(.9, 1.75, t) ** 2, 2.5) * .7 * ss(.7, 1.7, t)) * ss(0, .1, t) * ss(2.25, 1.75, t), 2.2, .45, 4200)
def cuspe(): T = 1.9; t = tt(T); return sala(sat(osc(110 * np.exp(-t * 6) + 36) * np.exp(-t * 4.5) * 1.3 + bp(ru(T), 350, 8500) * np.exp(-t * 4.2) * ss(0, .02, t) * 1.2 + lp(ru(T), 700) * np.exp(-t * 3.2), 1.5) + estilha(T, 60, 900, 3200, 30, 15) * .20 * ss(.3, .7, t) + bolhas(T, 40, 500, 2000, 16) * .35, 1.7, .3, 7500)
def afoga(): T = .9; t = tt(T); return lp(bolhas(T, 30, 190, 760, 17, .05, .15) * 1.1 + lp(ru(T), 320) * .35 * ss(0, .1, t) * ss(.9, .5, t), 2200)
def trilha(): # 126 por minuto, ré menor: baixo que não para, tambores, cordas dissonantes e um teremim
    B = 60 / 126; C = B * 4; NB = 32; T = NB * C; n = int(T * SR); rb = int(4 * SR); o = np.zeros(n + rb); rv = np.zeros(n + rb); N = lambda m: 440 * 2 ** ((m - 69) / 12); r = np.random.default_rng(5)
    def poe(b, t, x, g=1., send=0.): i = int(t * SR); m = min(len(x), len(b) - i); b[i:i + m] += x[:m] * g; (rv.__setitem__(slice(i, i + m), rv[i:i + m] + x[:m] * g * send) if send else None)
    ENV = lambda d, a=.005, k=5.: (lambda t: np.minimum(1, t / a) * np.exp(-t * k))(tt(d))
    def baixo(m, d, ab):
        t = tt(d); f = np.full(len(t), N(m)); x = serra(f) * .6 + serra(f * 1.007) * .5 + osc(f * .5) * .7; k = 1 - np.exp(-2 * np.pi * (170 + ab * 1500 * np.exp(-t * 11)) / SR); y = np.zeros(len(t)); a = b = 0.
        for i in range(len(t)): a += k[i] * (x[i] - a); b += k[i] * (a - b); y[i] = b
        return y * np.minimum(1, t / .004) * ss(d, d - .03, t)
    cb = {}; tam = lambda f, d, q: osc(f * np.exp(-tt(d) * 9) + f * .55) * np.exp(-tt(d) * q) + lp(r.normal(0, 1, int(d * SR)), 1800) * np.exp(-tt(d) * 38) * .6
    T1, T2, T3 = tam(88, .9, 5.5), tam(130, .6, 8), tam(58, 1.5, 3.2); tic = [hp(r.normal(0, 1, int(.05 * SR)), 7500) * np.exp(-tt(.05) * q) for q in (110, 70)]; met = sum(np.sin(2 * np.pi * f * tt(.7)) for f in (523, 811, 1287, 1733)) * np.exp(-tt(.7) * 7) * .25
    RZ = [38, 38, 38, 38, 39, 39, 36, 37] # nota de cada compasso
    for c in range(NB):
        t0 = c * C; sec = c // 8; m = RZ[c % 8]; 
        for k in range(16): # dezesseis avos: o pulso
            if sec == 0 and k % 2: continue
            nt = m + (12 if k in (3, 11) else 1 if k == 14 and c % 2 else 0); ab = .25 + .75 * (.5 + .5 * np.sin((c * 16 + k) * .13)) * (1 if k % 4 == 0 else .6); ch = (nt, round(ab, 1)); cb.setdefault(ch, baixo(nt, B / 4 * .92 if sec else B / 2 * .8, ch[1])); poe(o, t0 + k * B / 4, cb[ch], .34 if k % 4 == 0 else .24)
        for k in range(16): poe(o, t0 + k * B / 4, tic[0 if k % 4 else 1], (.10 if k % 2 == 0 else .05) * (1 if sec else .5), .1)
        pad = [(0, 0), (6, 1), (8, 0), (11, 1), (14, 1)] if sec != 2 else [(0, 0), (3, 1), (6, 1), (8, 0), (10, 1), (12, 1), (13, 1), (14, 1), (15, 1)]
        if sec or c > 3:
            for k, q in pad: poe(o, t0 + k * B / 4, [T1, T2][q], [.62, .40][q], .25)
        if c % 4 == 0: poe(o, t0, T3, .85, .5)
        if c % 8 == 7:
            for k in range(8, 16): poe(o, t0 + k * B / 4, T2, .18 + .05 * (k - 8), .3)
        if c % 2: poe(o, t0 + 2.5 * B, met, .10, .9)
        # cordas: trinca fechada que treme e cresce
        d = C * 1.02; t = tt(d); tre = .62 + .38 * np.abs(np.sin(2 * np.pi * (126 / 60 * 2) * t)); ac = [62, 65, 68] if c % 8 < 4 else [63, 66, 69] if c % 8 < 6 else [60, 61, 67]; x = sum(serra(np.full(len(t), N(a + (12 if sec == 3 else 0)) * (1 + .004 * np.sin(2 * np.pi * (5.1 + i * .6) * t + i)))) for i, a in enumerate(ac)); x = bp(x, 350, 2600) * tre * ss(0, .25, t) * ss(d, d - .2, t) * (.45 + .55 * (c % 8) / 7); poe(o, t0, x, .085 if sec else .05, .8)
    # teremim: lamento com portamento
    FR = [(8, [(0, 74), (1.5, 77), (3, 76), (5, 73), (6.5, 74)]), (16, [(0, 81), (1, 80), (2, 77), (3.5, 79), (5, 74), (6.5, 73)]), (24, [(0, 86), (1.5, 85), (3, 81), (4, 82), (5.5, 77), (7, 74)])]
    for c0, L in FR: d = 8 * C; t = tt(d); alvo = np.full(len(t), float(L[0][1])); [alvo.__setitem__(slice(int(q * C * SR), None), m) for q, m in L]; s = sosfilt(butter(1, 2.6, 'low', fs=SR, output='sos'), alvo - alvo[0]) + alvo[0]; f = N(s + .32 * np.sin(2 * np.pi * 5.6 * t) * ss(0, 1, t)); x = (osc(f) + .28 * osc(f * 2) + .10 * osc(f * 3)) * ss(0, 1.2, t) * ss(d, d - 2, t); poe(o, c0 * C, x, .105, 1.1)
    ir = r.normal(0, 1, rb) * np.exp(-np.arange(rb) / SR * 2.6); ir = lp(ir, 4200); ir /= np.sqrt((ir ** 2).sum()); y = fftconvolve(rv, ir)[:n + rb]; o = o + y * .55; o[:rb] += o[n:n + rb]; return sat(o[:n] * 1.15, 1.1) # a cauda do fim volta para o começo: emenda sem costura
L = dict(nave_chega=chega, nave_hum=hum, nave_raio=raio, nave_foge=foge, nave_dentro=dentro, nave_acorda=acorda, nave_alarme=alarme, nave_porta=porta, et_fala=fala, et_dor=dor, et_morre=morre, et_bote=bote, et_passo=passo, et_some=some, seringa=seringa, coracao=coracao, fogo_verde=fogo, tiro_agua=tiroagua, agua_bate=aguabate, agua_passo=aguapasso, agua_cav=aguacav, suga=suga, dimensao=dimensao, cuspe=cuspe, afoga=afoga, tiro_gelo=tirogelo, gelo_bate=gelobate, gelo_passo=gelopasso, gelo_cav=gelocav, gelo_quebra=geloquebra, gruta_vento=ventogruta, lobo_rosna=rosna, lobo_bote=lbote, lobo_morde=lmorde, lobo_gane=lgane, lobo_uiva=uiva, lobo_passo=lpasso, queima=lambda: (lambda t: (bp(ru(.5), 300, 2600) * .6 + hp(ru(.5), 3000) * .35 * (lento(.5, 40, 3) > 0)) * ss(0, .04, t) * np.exp(-t * 7))(tt(.5)), tiro_fogo=lambda: (lambda t: sala((varre(ru(.9), 1900 * np.exp(-t * 4) + 260, 1.1) * 1.2 + lp(ru(.9), 380) * .9) * ss(0, .03, t) * np.exp(-t * 4.6) + bp(ru(.9), 1500, 7000) * (R.random(len(t)) > .9985).astype(float) * 2, .8, .15, 5000))(tt(.9)), tiro_eletrico=lambda: zap(.75, 90, True), choque=lambda: zap(.45, 60, False), nave_trilha=trilha)
for k, f in L.items():
    if len(sys.argv) > 1 and k not in sys.argv[1:]: continue
    grava(k, f(), .80 if k == 'nave_trilha' else .89, 128 if k == 'nave_trilha' else 96, 0 if k == 'nave_trilha' else .004)
