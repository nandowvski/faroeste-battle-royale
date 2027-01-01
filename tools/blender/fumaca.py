# Fumaça, poeira e explosão do jogo: simulação de fluido em 3D, gravada em quadros com a luz vinda de seis lados.
# Uso: python fumaca.py simula <fumo|poeira|boom> [lado] ; depois python fumaca.py junta  -> assets/fumaca.img
# Cada quadro guarda: mapa A = quanto chega de luz da direita, esquerda, cima, baixo; mapa B = da frente, de trás, calor, densidade.
import sys, os, json, io, numpy as np; from numba import njit, prange; from PIL import Image
RAIZ = os.path.abspath(os.path.dirname(__file__) + '/../..'); T = '/tmp/w/fum/'; f32 = np.float32
@njit(parallel=True, fastmath=True)
def leva(f, u, v, w, dt):
    n = f.shape[0]; o = np.empty_like(f)
    for i in prange(n):
        for j in range(n):
            for k in range(n):
                x = i - u[i, j, k] * dt; y = j - v[i, j, k] * dt; z = k - w[i, j, k] * dt; a = np.floor(x); b = np.floor(y); c = np.floor(z); p = x - a; q = y - b; r = z - c; a0 = int(a) % n; b0 = int(b) % n; c0 = int(c) % n; a1 = (a0 + 1) % n; b1 = (b0 + 1) % n; c1 = (c0 + 1) % n
                o[i, j, k] = (1 - p) * ((1 - q) * ((1 - r) * f[a0, b0, c0] + r * f[a0, b0, c1]) + q * ((1 - r) * f[a0, b1, c0] + r * f[a0, b1, c1])) + p * ((1 - q) * ((1 - r) * f[a1, b0, c0] + r * f[a1, b0, c1]) + q * ((1 - r) * f[a1, b1, c0] + r * f[a1, b1, c1]))
    return o
@njit(parallel=True, fastmath=True)
def corrige(f, ida, volta, u, v, w, dt): # MacCormack: devolve o detalhe que a conta simples borra, sem passar dos vizinhos
    n = f.shape[0]; o = np.empty_like(f)
    for i in prange(n):
        for j in range(n):
            for k in range(n):
                a0 = int(np.floor(i - u[i, j, k] * dt)) % n; b0 = int(np.floor(j - v[i, j, k] * dt)) % n; c0 = int(np.floor(k - w[i, j, k] * dt)) % n; lo = 1e9; hi = -1e9
                for a in (a0, (a0 + 1) % n):
                    for b in (b0, (b0 + 1) % n):
                        for c in (c0, (c0 + 1) % n): q = f[a, b, c]; lo = min(lo, q); hi = max(hi, q)
                o[i, j, k] = min(hi, max(lo, ida[i, j, k] + .5 * (f[i, j, k] - volta[i, j, k])))
    return o
def fina(f, u, v, w, dt): ida = leva(f, u, v, w, dt); return corrige(f, ida, leva(ida, u, v, w, -dt), u, v, w, dt)
@njit(parallel=True, fastmath=True)
def redemoinho(u, v, w, e): # devolve às voltas pequenas a força que a grade come
    n = u.shape[0]; X = np.empty_like(u); Y = np.empty_like(u); Z = np.empty_like(u); M = np.empty_like(u)
    for i in prange(n):
        a = (i + 1) % n; b = i - 1
        for j in range(n):
            c = (j + 1) % n; d = j - 1
            for k in range(n):
                g = (k + 1) % n; h = k - 1; X[i, j, k] = .5 * (w[i, c, k] - w[i, d, k] - v[i, j, g] + v[i, j, h]); Y[i, j, k] = .5 * (u[i, j, g] - u[i, j, h] - w[a, j, k] + w[b, j, k]); Z[i, j, k] = .5 * (v[a, j, k] - v[b, j, k] - u[i, c, k] + u[i, d, k]); M[i, j, k] = np.sqrt(X[i, j, k] ** 2 + Y[i, j, k] ** 2 + Z[i, j, k] ** 2)
    for i in prange(n):
        a = (i + 1) % n; b = i - 1
        for j in range(n):
            c = (j + 1) % n; d = j - 1
            for k in range(n):
                g = (k + 1) % n; h = k - 1; p = M[a, j, k] - M[b, j, k]; q = M[i, c, k] - M[i, d, k]; r = M[i, j, g] - M[i, j, h]; l = e / (np.sqrt(p * p + q * q + r * r) + 1e-5); p *= l; q *= l; r *= l
                u[i, j, k] += q * Z[i, j, k] - r * Y[i, j, k]; v[i, j, k] += r * X[i, j, k] - p * Z[i, j, k]; w[i, j, k] += p * Y[i, j, k] - q * X[i, j, k]
def projeta(u, v, w, K, S=None): # tira a parte que comprime; S: gás que nasce em cada ponto (abre tudo em volta)
    U, V, W = (np.fft.rfftn(q) for q in (u, v, w)); kx, ky, kz, k2 = K; d = (U * kx + V * ky + W * kz) / k2; d = d if S is None else d + 1j * np.fft.rfftn(S.astype(f32)) / (np.pi * k2); return [np.fft.irfftn(q, s=u.shape, axes=(0, 1, 2)).astype(f32) for q in (U - kx * d, V - ky * d, W - kz * d)]
def ondas(n): k = np.fft.fftfreq(n).astype(f32) * n; kz = np.arange(n // 2 + 1, dtype=f32); kx, ky, kz = k[:, None, None], k[None, :, None], kz[None, None, :]; k2 = kx * kx + ky * ky + kz * kz; k2[0, 0, 0] = 1; return kx, ky, kz, k2
def ruido(n, r, K, a, b, p): # ruído com ondas entre a e b por lado, mais forte nas grandes
    k = np.sqrt(K[3]); F = np.fft.rfftn(r.standard_normal((n, n, n)).astype(f32)) * np.where((k >= a) & (k <= b), k ** -p, 0); q = np.fft.irfftn(F, s=(n, n, n), axes=(0, 1, 2)).astype(f32); return q / q.std()
def simula(nome, n=160):
    r = np.random.default_rng(dict(fumo=5, poeira=11, boom=8)[nome]); K = ondas(n); g = (np.arange(n, dtype=f32) + .5) / n * 2 - 1; x, y, z = np.meshgrid(g, g, g, indexing='ij'); R1 = ruido(n, r, K, 2, 24, 1.9); R2 = ruido(n, r, K, 6, 60, 1.7); c = n / 2 # c: células por unidade
    curl = projeta(*[ruido(n, r, K, 2, 20, 2.2) for _ in range(3)], K); quadros = 32 if nome == 'boom' else 16
    if nome == 'fumo': # baforada: nasce fechada, abre e se desfaz em fiapos
        d0 = np.sqrt(x * x + y * y * 1.1 + z * z); d = np.clip((.27 - d0 + R1 * .060 + R2 * .016) * 12, 0, 1); t = np.zeros_like(d); k = np.exp(-(d0 / .5) ** 2); u, v, w = [q * 1.5 * k for q in curl]; gas = lambda s: 9.5 * np.exp(-(d0 / .30) ** 2) * max(0, 1 - s / 22) ** 2; dt, passos, emp, eps, cai, expo = .018, 88, .25, .34, .42, 1.35
    elif nome == 'poeira': # pancada no chão: abre rente e sobe um pouco
        yb = y + .78; d0 = np.sqrt(x * x + (yb * 1.6) ** 2 + z * z); d = np.clip((.26 - d0 + R1 * .075 + R2 * .020) * 11, 0, 1) * (yb > -.03); t = np.zeros_like(d); k = np.exp(-(d0 / .5) ** 2); h = np.sqrt(x * x + z * z) + .05; u, v, w = curl[0] * 1.3 * k, (curl[1] * 1.1 + .7) * k, curl[2] * 1.3 * k; gas = lambda s: 10.5 * np.exp(-(np.sqrt(x * x + (yb * 1.5) ** 2 + z * z) / .30) ** 2) * max(0, 1 - s / 24) ** 2; dt, passos, emp, eps, cai, expo = .018, 92, .10, .34, .44, 1.35
    else: # dinamite: bola de fogo que sobe, vira e esfria em fumaça
        yb = y + .64; d0 = np.sqrt(x * x + yb * yb + z * z); d = np.clip((.17 - d0 + R1 * .045 + R2 * .014) * 16, 0, 1); t = d.copy(); k = np.exp(-(d0 / .42) ** 2); u, v, w = [q * 1.9 * k for q in projeta(*[ruido(n, r, K, 4, 26, 1.5) for _ in range(3)], K)]; v = v + 1.3 * k; gas = lambda s: 24 * np.exp(-(d0 / .22) ** 2) * (1 + .35 * R1) * max(0, 1 - s / 24) ** 1.5; dt, passos, emp, eps, cai, expo = .0125, 210, 7.5, .42, .06, 1.5
    u, v, w = [q.astype(f32) for q in (u, v, w)]; d, t = d.astype(f32), t.astype(f32); chao = np.clip((y + .80) * 12, 0, 1).astype(f32); alvo = [round(passos * (i / (quadros - 1)) ** expo) for i in range(quadros)]; A, B = [], []; q = 0
    for s in range(passos + 1):
        while q < quadros and alvo[q] <= s: a, b = filma(d, t, n, nome); A.append(a); B.append(b); q += 1
        v = v + dt * (emp * np.minimum(t, 1) - (.25 if nome == 'boom' else 0) * d) if nome == 'boom' else v + dt * emp * d
        u, v, w = [q_.astype(f32) for q_ in (u, v, w)]; redemoinho(u, v, w, f32(eps * dt * 8)); S = gas(s); u, v, w = projeta(u, v, w, K, S if s < 24 else None)
        if nome != 'fumo': v = np.where((chao < 1) & (v < 0), v * chao, v).astype(f32)
        D = f32(dt * c); d = fina(d, u, v, w, D); t = fina(t, u, v, w, D); u, v, w = leva(u, u, v, w, D), leva(v, u, v, w, D), leva(w, u, v, w, D); am = f32(np.exp(-dt * (.9 if nome == 'boom' else 1.5))); u *= am; v *= am; w *= am
        d = np.maximum(0, d * f32(1 - cai * dt) - f32(cai * dt * (.05 if nome == 'boom' else .16))); t = np.maximum(0, t - f32(dt) * (f32(.36) * t + f32(.62) * t ** 3 + f32(.07)))
        if s % 20 == 0: print(nome, s, round(float(d.max()), 2), round(float(t.max()), 2), flush=True)
    np.savez_compressed(T + nome + '.npz', A=np.array(A), B=np.array(B))
def filma(d, t, n, nome):
    sg = dict(fumo=8.5, poeira=9., boom=24.)[nome] * 2 / n; q = d * sg; soma = lambda e, inv: (np.flip(np.cumsum(np.flip(q, e), e), e) if inv else np.cumsum(q, e)) - q * .5; luz = lambda o: .58 * np.exp(-o) + .30 * np.exp(-o * .36) + .12 * np.exp(-o * .1) # a luz que se espalha entra mais fundo
    f = np.exp(-(soma(2, False))); op = 1 - np.exp(-q); k = f * op; al = k.sum(2); den = np.maximum(al, 1e-4); O = []
    for e, inv in ((0, True), (0, False), (1, True), (1, False), (2, False), (2, True)): O.append((luz(soma(e, inv)) * k).sum(2) / den)
    brasa = np.clip(t, 0, 1.2); fogo = (brasa ** 1.6 * k).sum(2) / den * np.clip(al * 1.6, 0, 1) if nome == 'boom' else al * 0; P = lambda m: np.flip(m.T, 0) # linha 0 = alto
    return np.stack([P(m) for m in O[:4]], 2).astype(f32), np.stack([P(O[4]), P(O[5]), P(fogo), P(al)], 2).astype(f32)
def junta():
    camadas = []; L = 256
    for nome in ('fumo', 'poeira', 'boom'):
        z = np.load(T + nome + '.npz'); A, B = z['A'], z['B']; m = len(A); b = np.linspace(-1, 1, A.shape[1]); bx, by = np.meshgrid(b, b); borda = np.clip((1 - np.maximum(abs(bx), abs(by))) * 14, 0, 1); esc = max(1e-3, B[..., 3].max()); print(nome, 'alfa', esc.round(3), 'luz', A.reshape(-1, 4).max(0).round(2), B[..., :3].reshape(-1, 3).max(0).round(2))
        for g in range(0, m, 16):
            for w, M in enumerate((A, B)):
                F = np.zeros((1024, 1024, 4), np.uint8)
                for i in range(16):
                    im = M[g + i].copy(); al = np.clip(B[g + i][..., 3] * borda, 0, 1)
                    for c in range(3 if w else 4): im[..., c] = espalha(im[..., c], al)
                    if w: im[..., 3] = al
                    im = np.stack([np.asarray(Image.fromarray(im[..., c].astype(f32)).resize((L, L), Image.BICUBIC)) for c in range(4)], 2); F[i // 4 * L:i // 4 * L + L, i % 4 * L:i % 4 * L + L] = np.clip(im * 255 + .5, 0, 255)
                camadas.append(F)
    tx, D = [], b''
    for F in camadas:
        o = io.BytesIO(); Image.fromarray(F, 'RGBA').save(o, 'WEBP', quality=82, alpha_quality=88, method=6, exact=True); tx.append([len(D), o.tell()]); D += o.getvalue()
    j = json.dumps(dict(camadas=len(camadas) // 2, tex=tx)).encode(); open(RAIZ + '/assets/fumaca.img', 'wb').write(len(j).to_bytes(4, 'little') + j + D); print('fumaca.img', len(D) // 1024, 'KB', len(camadas) // 2, 'camadas')
def espalha(m, al): # fora da fumaça repete a cor da beirada: o filtro da placa não puxa preto
    w = np.clip(al * 30, 0, 1); a, b = m * w, w.copy()
    for s in (1, 2, 4, 8, 16):
        for e in (0, 1): a = a + .7 * (np.roll(a, s, e) + np.roll(a, -s, e)); b = b + .7 * (np.roll(b, s, e) + np.roll(b, -s, e))
    return m * w + a / np.maximum(b, 1e-6) * (1 - w)
if __name__ == '__main__': junta() if sys.argv[1] == 'junta' else simula(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 160)
