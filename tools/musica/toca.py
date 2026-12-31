# Toca uma partitura (MIDI) com amostras gravadas de instrumentos de verdade (VCSL, CC0) e grava a música e a lista de notas que o jogo usa para mexer as teclas.
# uso: python toca.py piano <vcsl> <saida.mp3> <saida.notas> <ganho de andamento> <midi> [midi...]   ou   python toca.py hino igreja|igrejona <vcsl> <saida.mp3>
import sys, struct, os, re, subprocess, wave, random, numpy as np
SR = 44100; NOTAS = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
def midi(p):  # [(segundo, nota, força, duração)]
    d = open(p, 'rb').read(); nt, div = struct.unpack('>HH', d[10:14]); o = 14; E = []; TM = [(0, 500000)]
    for _ in range(nt):
        n = struct.unpack('>I', d[o + 4:o + 8])[0]; i = o + 8; f = i + n; o = f; t = 0; st = 0
        def vl():
            nonlocal i; v = 0
            while True:
                b = d[i]; i += 1; v = v << 7 | b & 127
                if b < 128: return v
        while i < f:
            t += vl(); b = d[i]
            if b == 255:
                k = d[i + 1]; i += 2; n = vl()
                if k == 0x51: TM.append((t, int.from_bytes(d[i:i + 3], 'big')))
                i += n
            elif b in (0xf0, 0xf7): i += 1; n = vl(); i += n
            else:
                if b & 128: st = b; i += 1
                h = st & 0xf0; a = d[i]; i += 1
                if h not in (0xc0, 0xd0): c = d[i]; i += 1
                if h == 0x90 and c: E.append((t, 1, a, c, st & 15))
                elif h == 0x80 or h == 0x90: E.append((t, 0, a, 0, st & 15))
    TM.sort(); T = [(TM[0][0], 0.0, TM[0][1])]
    for t, u in TM[1:]: a = T[-1]; T.append((t, a[1] + (t - a[0]) * a[2] / div / 1e6, u))
    def seg(t): a = [x for x in T if x[0] <= t][-1]; return a[1] + (t - a[0]) * a[2] / div / 1e6
    E.sort(key=lambda e: (e[0], e[1])); ab = {}; N = []
    for t, on, a, v, c in E:
        k = (a, c)
        if k in ab: t0, v0 = ab.pop(k); N.append((seg(t0), a, v0, max(.05, seg(t) - seg(t0))))
        if on: ab[k] = (t, v)
    return sorted(N)
def le(p):
    w = wave.open(p); n, b, ch = w.getnframes(), w.getsampwidth(), w.getnchannels(); r = np.frombuffer(w.readframes(n), 'u1').reshape(-1, b); sr = w.getframerate()
    a = np.zeros(len(r), 'i4'); a = sum(r[:, i].astype('i4') << (8 * (4 - b + i)) for i in range(b)); a = (a.astype('f4') / 2 ** 31).reshape(-1, ch); a = a if ch > 1 else np.repeat(a, 2, 1)
    k = np.nonzero(np.abs(a).max(1) > .02 * np.abs(a).max())[0]; return a[max(0, k[0] - 60):], sr
class Banco:
    def __init__(s, dir, filtro, oit=0): s.A = {}; s.L = {}; [s.L.__setitem__(NOTAS[m[1]] + 12 * (int(m[2]) + 1 + oit), os.path.join(dir, f)) for f in sorted(os.listdir(dir)) if f.startswith(filtro) and (m := re.search(r'_([A-G]#?)(-?\d)\.wav$', f))]; s.K = sorted(s.L)
    def nota(s, n, cent, dur):
        k = min(s.K, key=lambda q: abs(q - n)); 
        if k not in s.A: s.A[k] = le(s.L[k])
        a, sr = s.A[k]; r = 2 ** ((n - k + cent / 100) / 12) * sr / SR; m = min(int(len(a) / r) - 2, int(dur * SR)); x = np.arange(m) * r; i = x.astype(int); f = (x - i)[:, None].astype('f4'); return a[i] * (1 - f) + a[i + 1] * f
def piano(v, saida, notas, and_, ps):
    d = f'{v}/Chordophones/Zithers/Upright Piano, Knight/Sustains'; ls = [f for f in os.listdir(d)]; B = [Banco(d, 'Player_vl1_'), Banco(d, 'Player_vl2_')]; R = random.Random(1899); N = []; t0 = .6
    for p in ps:
        q = midi(p); q = [(t / and_, n, vv, dd / and_) for t, n, vv, dd in q]; fim = max(t + dd for t, n, vv, dd in q)
        for t, n, vv, dd in q: N.append((t0 + t + R.gauss(0, .006), n, dd, t / fim))
        t0 += fim + 2.4
    tot = int((t0 + 1) * SR); M = np.zeros((tot, 2), 'f4'); batida = {}
    for t, n, dd, u in N:
        grave = n < 55; f = (.62 if grave else .80) + R.uniform(-.10, .10) + .06 * np.sin(t * .9); b = B[1 if f > .74 else 0]; solta = max(.14, dd * 1.02); L = solta + .22
        for c, g, pan in ((0, 1, 0), (R.choice((7, 9, 11)) if n > 50 else 4, .55, .12)):  # segunda corda um pouco desafinada: piano de saloon
            a = b.nota(n, c, L); m = len(a); e = np.ones(m, 'f4'); k = int(solta * SR)
            if k < m: e[k:] = np.exp(-np.arange(m - k) / SR * 26)
            i = max(0, int(t * SR)); m = min(m, tot - i); w = (n - 64) / 44 * .35 + pan; M[i:i + m] += a[:m] * e[:m, None] * g * f ** 1.4 * np.array([1 - max(0, w), 1 + min(0, w)], 'f4')
    M /= np.percentile(np.abs(M), 99.95) * 1.15; M = np.tanh(M * 1.15) * .9; wave_(saida, M)
    N.sort(); K = [(int(t * 1000), n - 20, min(255, int(dd * 100))) for t, n, dd, u in N if 1 <= n - 20 <= 88]; open(notas, 'wb').write(b''.join(struct.pack('<IBBH', t, k, d, 0) for t, k, d in K)); print(len(K), 'notas', round(t0), 's')
def wave_(saida, M):
    w = wave.open(saida + '.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(M, -1, 1) * 32700).astype('<i2').tobytes()); w.close(); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', saida + '.wav', '-codec:a', 'libmp3lame', '-b:a', '96k', saida]); os.remove(saida + '.wav'); print(saida, os.path.getsize(saida) // 1024, 'KB')

# ---------- hinos (melodias de domínio público, arranjo feito aqui): órgão, gaita e harpa ----------
AC = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10)}
def acorde(c): m = re.match(r'([A-G][#b]?)(m|7)?(?:/([A-G][#b]?))?$', c); nn = lambda q: (NOTAS[q[0]] + (q[1:] == '#') - (q[1:] == 'b')) % 12; r = nn(m[1]); return [(r + k) % 12 for k in AC[m[2] or '']], nn(m[3]) if m[3] else r
def alt(q): m = re.match(r'([A-G][#b]?)(\d)$', q); return (NOTAS[m[1][0]] + (m[1][1:] == '#') - (m[1][1:] == 'b')) + 12 * (int(m[2]) + 1)
def vozes(mel, tom=0):  # [(nota, tempos, acorde)] -> quatro vozes conduzidas pela menor distância
    t = 0; S, A, T, B = [], [], [], []; pa, pt, pb = 62, 55, 43
    for q, d, c in mel:
        n = alt(q) + tom; cs, bx = acorde(c); cs = [(k + tom) % 12 for k in cs]; bx = (bx + tom) % 12; S.append([t, d, n])
        al = [k for k in range(53, n) if k % 12 in cs]; a = min(al or [n], key=lambda k: abs(k - pa) + (4 if k > n - 3 else 0)); falta = [k for k in cs[:3] if k not in (n % 12, a % 12)] or cs[:3]
        te = [k for k in range(46, a + 1) if k % 12 in falta and k < a]; tn = min(te or [a - 5], key=lambda k: abs(k - pt)); b = min([k for k in range(31, 52) if k % 12 == bx], key=lambda k: abs(k - pb) + (3 if k > tn else 0))
        for V, v in ((A, a), (T, tn), (B, b)):
            if V and V[-1][2] == v and abs(V[-1][0] + V[-1][1] - t) < .01 and V[-1][1] < 5: V[-1][1] += d
            else: V.append([t, d, v])
        pa, pt, pb = a, tn, b; t += d
    return S, A, T, B, t
GRACA = [('D4', 1, 'G')] + [x for b in [[('G4', 2, 'G'), ('B4', .5, 'G'), ('G4', .5, 'G')], [('B4', 2, 'G'), ('A4', 1, 'D/F#')], [('G4', 2, 'C'), ('E4', 1, 'C')], [('D4', 2, 'G'), ('D4', 1, 'G/B')], [('G4', 2, 'G'), ('B4', .5, 'G'), ('G4', .5, 'G')], [('B4', 2, 'Em'), ('A4', 1, 'A7')], [('D5', 3, 'D')], [('D5', 2, 'D7'), ('B4', 1, 'G')], [('D5', 2, 'G'), ('B4', .5, 'G'), ('G4', .5, 'G')], [('B4', 2, 'G7/B'), ('A4', 1, 'F')], [('G4', 2, 'C'), ('E4', 1, 'Am')], [('D4', 2, 'G'), ('D4', 1, 'G')], [('G4', 2, 'Em'), ('B4', .5, 'Em'), ('G4', .5, 'Em')], [('B4', 2, 'G/D'), ('A4', 1, 'D7')], [('G4', 3, 'G')], [('G4', 2, 'C/G')]] for x in b]
COMIGO = [('G4', 2, 'Eb'), ('G4', 1, 'Eb'), ('F4', 1, 'Bb/D'), ('Eb4', 2, 'Cm'), ('Bb4', 2, 'Eb/G'), ('C5', 1, 'Ab'), ('Bb4', 1, 'Eb/G'), ('Bb4', 1, 'Eb'), ('Ab4', 1, 'Bb7'), ('G4', 4, 'Eb'), ('G4', 2, 'Eb'), ('Ab4', 1, 'Bb7/F'), ('Bb4', 1, 'Eb/G'), ('C5', 2, 'Ab'), ('Bb4', 2, 'Eb'), ('Ab4', 1, 'Fm'), ('F4', 1, 'Bb/D'), ('G4', 1, 'Eb'), ('A4', 1, 'F7'), ('Bb4', 4, 'Bb'),
  ('G4', 2, 'Eb'), ('G4', 1, 'Eb'), ('F4', 1, 'Bb/D'), ('Eb4', 2, 'Cm'), ('Bb4', 2, 'Eb/G'), ('Bb4', 1, 'Eb'), ('Ab4', 1, 'Ab'), ('Ab4', 1, 'Fm'), ('G4', 1, 'C7/E'), ('F4', 4, 'Fm'), ('F4', 2, 'Bb7/D'), ('G4', 1, 'Eb'), ('Ab4', 1, 'Fm'), ('G4', 1, 'Eb/Bb'), ('F4', 1, 'Bb'), ('Eb4', 1, 'Cm'), ('Ab4', 1, 'Ab'), ('G4', 2, 'Eb/Bb'), ('F4', 2, 'Bb7'), ('Eb4', 5, 'Eb')]
_l1 = [('E4', 1, 'Em'), ('G4', 1, 'Em'), ('B4', 1, 'Em'), ('B4', 1, 'G'), ('B4', 1, 'Em'), ('A4', .5, 'Am'), ('C5', .5, 'Am'), ('B4', .5, 'G/D'), ('A4', .5, 'D'), ('G4', 3, 'G')]; _l2 = [('A4', 1, 'D'), ('B4', 1, 'G'), ('G4', 1, 'Em'), ('E4', 1, 'C'), ('G4', 1, 'Em'), ('A4', .5, 'Am'), ('F#4', .5, 'D'), ('E4', .5, 'Bm'), ('D4', .5, 'Bm'), ('E4', 3, 'Em')]
VENI = _l1 + _l2 + [('A4', 1, 'Am'), ('A4', 1, 'Am'), ('E4', 1, 'Am'), ('E4', 1, 'C'), ('F#4', 1, 'D'), ('G4', .5, 'G'), ('F#4', .5, 'D'), ('E4', 1, 'Am'), ('D4', 3, 'D')] + [('G4', 1, 'G'), ('A4', 1, 'D'), ('B4', 1, 'Em'), ('B4', 1, 'G'), ('B4', 1, 'Em')] + _l1[5:] + [('D5', 1, 'G'), ('D5', 3, 'D'), ('B4', 1, 'Em'), ('B4', 3, 'Em'), ('B4', 1, 'G')] + _l1[5:] + _l2[:-1] + [('E4', 5, 'Em')]
def hino(qual, v, saida):
    a = f'{v}/Aerophones/Edge-blown Aerophones'; h = f'{v}/Chordophones/Composite Chordophones/Folk Harp'; grande = qual == 'igrejona'; R = random.Random(7)
    man = Banco(f'{a}/Pipe Organ/Loud', 'Rode_', 1) if grande else Banco2(f"{a}/Renaissance Organ/8'", 'RenOrgan', 1); ped = Banco(f'{a}/Pipe Organ/Loud Pedal', 'Rode_', 1) if grande else Banco2(f'{a}/Pipe Organ/Quiet Pedal', 'NT5', 1); suave = Banco2(f'{a}/Pipe Organ/Quiet', 'NT5', 1)
    gaita = None if grande else Banco(f'{v}/Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Vib', 'Hohner', 1); harpa = None if grande else Banco2(h, 'EWHarp', 1)
    M = np.zeros((int(200 * SR), 2), 'f4')
    def poe(b, t, n, d, g, pan=0, at=.03, so=.16, cent=0):
        x = b.nota(n, cent + R.gauss(0, 1.5), d + so); m = len(x); e = np.minimum(1, np.arange(m) / (at * SR)).astype('f4'); k = min(m, int(d * SR)); q = m - k
        if q > 0: e[k:] *= np.cos(np.arange(q) / q * np.pi / 2) ** 2
        i = int(t * SR); pk = np.abs(x).max() + 1e-6; M[i:i + m] += x * (e[:, None] * g / pk) * np.array([1 - max(0, pan), 1 + min(0, pan)], 'f4')
    def estrofe(mel, bt, t0, tom=0, modo=0):
        S, A, T, B, tt = vozes(mel, tom); f = lambda t: t0 + t * bt
        for V, g, p in ((S, .5 if modo == 0 else .2, .1), (A, .34, -.18), (T, .34, .2)):
            for t, d, n in V:
                poe(man, f(t) + R.uniform(0, .012), n, d * bt * .97, g * (.8 if modo else 1), p)
                if grande and V is S: poe(suave, f(t), n + 12, d * bt * .97, .16, -p)
        for t, d, n in B: poe(ped, f(t), n, d * bt * .98, .42 if grande else .34, 0, .06, .25)
        if modo == 1:
            for t, d, n in S: poe(gaita, f(t) + .02, n + 12 * (n < 60), d * bt * .96, .62, .12, .05, .12)
            for t, d, c in [(sum(x[1] for x in mel[:i]), mel[i][1], mel[i][2]) for i in range(len(mel))]:
                cs, bx = acorde(c); k0 = [k for k in range(48, 79) if (k - tom) % 12 in cs]
                for j in range(int(round(d * 2))): poe(harpa, f(t + j / 2), k0[(j * 2 + int(t * 2)) % max(1, len(k0) - 1)], 1.6, .2 * R.uniform(.8, 1.1), -.3 + .1 * (j % 3), .002, .9)
        return t0 + tt * bt
    t = .4
    if grande: t = estrofe(VENI, 60 / 63, t); fim = t + 3.5
    else: t = estrofe(GRACA, 60 / 76, t); t = estrofe(GRACA, 60 / 76, t, 0, 1); t = estrofe(COMIGO, 60 / 80, t + .6, -1, 0); fim = t + 2
    M = M[:int(fim * SR)]; g = np.random.default_rng(3); T60 = 3.6 if grande else 1.5; n = int(T60 * SR); u = np.arange(n) / SR; ir = g.standard_normal((n, 2)) * np.exp(-6.9 * u / T60)[:, None]; k = 1 - np.exp(-2 * np.pi * 3800 / SR)
    from numpy.fft import rfft, irfft
    N = 1 << int(np.ceil(np.log2(len(M) + n))); fq = np.fft.rfftfreq(N, 1 / SR); lp = 1 / (1 + (fq / 3200) ** 2) * (fq / (fq + 120)); W = np.stack([irfft(rfft(M[:, c], N) * rfft(ir[:, c], N) * lp, N)[:len(M)] for c in (0, 1)], 1); W *= np.sqrt((M ** 2).mean() / (W ** 2).mean()); M = M + W * (.85 if grande else .38)
    M /= np.percentile(np.abs(M), 99.9) * 1.2; M = np.tanh(M); m = int(1.8 * SR); M[-m:] *= (np.cos(np.arange(m) / m * np.pi / 2) ** 2)[:, None]; wave_(saida, M); print(qual, round(fim), 's')
class Banco2(Banco):  # nomes com sufixo depois da nota
    def __init__(s, dir, filtro, oit=0): s.A = {}; s.L = {}; [s.L.__setitem__(NOTAS[m[1]] + 12 * (int(m[2]) + 1 + oit), os.path.join(dir, f)) for f in sorted(os.listdir(dir)) if f.startswith(filtro) and (m := re.search(r'_([A-G]#?)(-?\d)_', f))]; s.K = sorted(s.L)
if __name__ == '__main__': hino(sys.argv[2], sys.argv[3], sys.argv[4]) if sys.argv[1] == 'hino' else piano(sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5]), sys.argv[6:])
