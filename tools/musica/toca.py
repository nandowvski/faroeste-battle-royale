# Toca uma partitura (MIDI) com amostras gravadas de instrumentos de verdade (VCSL, CC0) e grava a música e a lista de notas que o jogo usa para mexer as teclas.
# uso: python toca.py piano <vcsl> <saida.mp3> <saida.notas> <ganho de andamento> <midi> [midi...]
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
if __name__ == '__main__': piano(sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5]), sys.argv[6:])
