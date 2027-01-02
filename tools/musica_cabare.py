# Música do Cabaré da Tia Carmen: pianola com bateria. Tema do galope de Offenbach (1858, domínio público) com partes e arranjo feitos aqui; piano e tambores da VCSL (CC0).
# uso: python tools/musica_cabare.py <pasta vcsl>  ->  assets/musica/cabare.mp3 e cabare.notas
import sys, os, re, glob, struct, subprocess, random, numpy as np
sys.argv, V = ['x', 'nada'], sys.argv[1]; src = open(os.path.join(os.path.dirname(__file__), 'musica/toca.py')).read().split('# ---------- hinos')[0]; exec(src)
from scipy.signal import butter, sosfilt
AQ = os.path.join(os.path.dirname(__file__), '../assets/musica/cabare'); BPM = 152; Q = 60 / BPM; R = random.Random(1888)
def n(s): m = re.match(r'([A-G]#?)(\d)$', s); return NOTAS[m[1]] + 12 * (int(m[2]) + 1)
def mel(s):  # 'D5:4 E5 G5' -> compasso 2/4 em colcheias; ':n' dura n colcheias, 's' semicolcheia, '-' pausa, '+' junta notas
    L, t = [], 0
    for w in s.split():
        if w == '|': continue
        q, _, d = w.partition(':'); d = .5 if d == 's' else float(d or 1)
        if q != '-': L += [(t, n(x), d) for x in q.split('+')]
        t += d
    return L, t
ABRE = 'A4 A4:s A4:s A4 A4 | B4 B4:s B4:s B4 B4 | C#5 C#5:s C#5:s C#5 C#5 | E5 G5 F#5 E5'
A1 = 'D5:4 | E5 G5 F#5 E5 | A5:2 A5:2 | A5 B5 F#5 G5 | E5:2 E5:2 | E5 G5 F#5 E5 | D5 D6 C#6 B5 | A5 G5 F#5 E5'
A2 = 'D5:4 | E5 G5 F#5 E5 | A5:2 A5:2 | A5 B5 F#5 G5 | E5:2 E5:2 | E5 G5 F#5 E5 | D5 A5 E5 F#5 | D5:2 D6+D5:2'
B1 = 'F#5 A5 D6 A5 | F#5:2 D5:2 | G5 B5 D6 B5 | G5:2 E5:2 | C#6:s D6:s C#6 B5 A5 | G5 F#5 G5 E5 | F#5 A5 G5 E5 | D5:2 A5:2'
B2 = 'F#5 A5 D6 A5 | F#5:2 D5:2 | G5 B5 D6 B5 | G5:2 E5:2 | A5 C#6 E6 C#6 | B5 A5 G#5 B5 | A5 E5 C#5 E5 | A4:2 A5:2'
C1 = 'B5:3 G5 | D5:2 G5:2 | B5 C6 B5 A5 | G5:4 | A5:3 F#5 | D5:2 F#5:2 | A5 B5 A5 G5 | F#5:2 D5:2'
C2 = 'B5:3 G5 | D5:2 G5:2 | B5 C6 D6 B5 | E6:4 | D6 B5 G5 B5 | C6 A5 F#5 A5 | G5 B5 A5 F#5 | G5:2 G5+G6:2'
H = {'I': 'A7 A7 A7 A7', 'A1': 'D A7 D D A7 A7 D A7', 'A2': 'D A7 D D A7 A7 D D', 'B1': 'D D G Em A7 A7 D D', 'B2': 'D D G Em A E7 A A7', 'C1': 'G G G G D7 D7 D7 D7', 'C2': 'G G G C G D7 D7 G'}
CH = {'D': (38, (54, 57, 62)), 'A7': (33, (55, 57, 61, 64)), 'G': (43, (55, 59, 62)), 'Em': (40, (55, 59, 64)), 'A': (33, (57, 61, 64)), 'E7': (40, (56, 59, 62)), 'D7': (38, (54, 57, 60)), 'C': (36, (55, 60, 64))}
M_ = dict(I=ABRE, A1=A1, A2=A2, B1=B1, B2=B2, C1=C1, C2=C2)
# (parte, oitava dobrada, enfeite, tambor)
FORMA = [('I', 0, 0, 0), ('A1', 1, 0, 1), ('A2', 1, 0, 1), ('B1', 0, 0, 1), ('B2', 0, 0, 2), ('A1', 1, 1, 2), ('A2', 1, 1, 2), ('C1', 0, 0, 1), ('C2', 0, 0, 1), ('C1', 1, 1, 2), ('C2', 1, 1, 2), ('I', 0, 0, 3),
         ('A1', 2, 0, 1), ('A2', 2, 0, 1), ('B1', 1, 1, 2), ('B2', 1, 1, 2), ('C1', 1, 0, 1), ('C2', 1, 0, 2), ('I', 1, 0, 3), ('A1', 1, 1, 2), ('A2', 1, 1, 2), ('A1', 2, 1, 2), ('A2', 2, 1, 2)]
N, T = [], []; t = 0
for k, oi, en, tb in FORMA:
    L, d = mel(M_[k]); cs = H[k].split(); assert abs(d - 4 * len(cs)) < .01, (k, d)
    up = 12 if oi == 2 else 0
    for a, p, du in L:
        ac = .86 + (.1 if a % 2 == 0 else 0); N.append((t + a, p + up, du * .86, ac))
        if oi == 1: N.append((t + a, p - 12, du * .8, ac * .78))
        if oi == 2: N.append((t + a, p, du * .8, ac * .7))
        if en and du >= 2: [N.append((t + a + .5 + j * .5, p + up + (12 if j % 2 == 0 else 0), .4, .62)) for j in range(int(du * 2) - 1)]  # trêmulo de pianola nas notas compridas
    for b, c in enumerate(cs):
        bx, tr = CH[c]; o = t + b * 4; qu = bx + 7 if bx + 7 < 48 else bx - 5
        for j, x in ((0, bx), (2, qu)): N += [(o + j, x, .9, .84), (o + j, x - 12 if x - 12 > 22 else x + 12, .9, .7)]
        for j in (1, 3): N += [(o + j, x, .55, .56) for x in tr]
        T += [(o, 'b', 1), (o + 2, 'b', .8)] + [(o + j, 'c', .75) for j in (1, 3)] if tb else []
        if tb > 1: T += [(o + j + .5, 'c', .32) for j in range(4)] + [(o + j, 'p', .5) for j in range(4)]
        if b == len(cs) - 1 and tb: T += [(o + 2 + j * .5, 'c', .5 + j * .14) for j in range(4)]
    T.append((t, 'x', .9 if tb else 0)); t += d
for p in (38, 50, 62, 66, 69, 74, 78): N.append((t, p, 3, .95))
T += [(t, 'x', 1), (t, 'b', 1)]; t0 = .05; fim = t + 4; E8 = Q / 2; tot = int((t0 + fim * E8) * SR); M = np.zeros((tot + SR * 2, 2), 'f4')
d = f'{V}/Chordophones/Zithers/Upright Piano, Knight/Sustains'; B = [Banco(d, 'Player_vl1_'), Banco(d, 'Player_vl2_')]
for a, p, du, f in N:
    f += R.uniform(-.05, .05); b = B[1 if f > .72 else 0]; s = max(.10, du * E8); L = s + .2; ti = t0 + a * E8 + R.gauss(0, .003)
    for c, g, pan in ((0, 1, 0), (R.choice((6, 8, 10)) if p > 50 else 4, .5, .12)):
        a_ = b.nota(p, c, L); m = len(a_); e = np.ones(m, 'f4'); k = int(s * SR); e[k:] = np.exp(-np.arange(m - k) / SR * 28); i = max(0, int(ti * SR)); m = min(m, len(M) - i); w = (p - 64) / 44 * .35 + pan; M[i:i + m] += a_[:m] * e[:m, None] * g * f ** 1.5 * np.array([1 - max(0, w), 1 + min(0, w)], 'f4')
M /= np.percentile(np.abs(M), 99.9)
rn = np.random.default_rng(3)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def tam(k):
    if k == 'b': u = np.arange(int(.3 * SR)) / SR; return np.sin(2 * np.pi * (52 * u + 1.5 * (1 - np.exp(-u * 32)))) * np.exp(-u * 13) + .25 * bp(rn.normal(0, 1, len(u)), 100, 900) * np.exp(-u * 55)
    if k == 'c': u = np.arange(int(.16 * SR)) / SR; return bp(rn.normal(0, 1, len(u)), 900, 8000) * np.exp(-u * 30) * .7 + .4 * np.sin(2 * np.pi * 205 * u) * np.exp(-u * 34)
    if k == 'p': u = np.arange(int(.12 * SR)) / SR; return sum(np.sin(2 * np.pi * h * u + h) for h in (6120, 7430, 8810, 9970)) * .2 * np.exp(-u * 38) + .25 * bp(rn.normal(0, 1, len(u)), 6000, 14000) * np.exp(-u * 45)
    u = np.arange(int(1.3 * SR)) / SR; return bp(rn.normal(0, 1, len(u)), 3200, 15000) * np.exp(-u * 3.6) * .6
GN = dict(b=.62, c=.34, p=.16, x=.34); PN = dict(b=0, c=.15, p=-.3, x=.35)
for a, k, v in T:
    x = tam(k) * GN[k] * v * R.uniform(.9, 1.05); i = int((t0 + a * E8) * SR); m = min(len(x), len(M) - i); M[i:i + m, 0] += x[:m] * (1 - max(0, PN[k])); M[i:i + m, 1] += x[:m] * (1 + min(0, PN[k]))
# salão pequeno de madeira
u = np.arange(int(.5 * SR)) / SR; ir = [bp(rn.normal(0, 1, len(u)), 250, 6000) * np.exp(-u * 11) for _ in '12']; F = len(M) + len(u)
for c in (0, 1): w = np.fft.irfft(np.fft.rfft(M[:, c], F) * np.fft.rfft(ir[c], F), F)[:len(M)]; M[:, c] += w / np.sqrt((w ** 2).mean()) * np.sqrt((M[:, c] ** 2).mean()) * .22
M = np.tanh(M[:tot] * .95) * .9; wave_(AQ + '.mp3', M)
K = sorted((int((t0 + a * E8) * 1000), p - 20, min(255, int(du * E8 * 100))) for a, p, du, f in N if 1 <= p - 20 <= 88); open(AQ + '.notas', 'wb').write(b''.join(struct.pack('<IBBH', *k, 0) for k in K)); print(len(K), 'notas', round(tot / SR, 1), 's')
