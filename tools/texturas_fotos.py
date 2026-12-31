# Texturas de foto (Poly Haven, CC0) prontas para o jogo.
# n<i>.webp: inclinação da superfície em R, G e claridade em B. c<i>.webp: cor em relação à média (raiz de metade), para a cor de cada peça continuar mandando.
# uso: python3 tools/texturas_fotos.py <pasta das fotos> [pasta de saída]
import sys, os, numpy as np
from PIL import Image, ImageFile; ImageFile.MAXBLOCK = 1 << 25
src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'assets/tex'; N = 1024
# camada: (foto, girar 90 graus, força do relevo, quanto tirar da mancha grande, quanto da cor própria fica)
L = {0: ('gravelly_sand', 0, 1, .8, .8), 1: ('dry_ground_rocks', 0, 1, .6, .8), 3: ('rock_face_03', 0, 1.1, .5, .8), 4: ('rough_wood', 1, 1, .45, .9), 5: ('roof_slates_02', 0, 1.1, .5, .7), 6: ('rustic_stone_wall_02', 0, 1, .4, .9),
     7: ('reed_roof_04', 1, 1, .7, .8), 8: ('brown_leather', 0, 1, .5, .7), 9: ('hessian_230', 0, .8, .8, .6), 10: ('rust_coarse_01', 0, .9, .5, .6), 12: ('floral_jacquard', 0, .7, .8, 1), 13: ('red_brick_03', 0, 1, .4, 1), 14: ('rosewood_veneer1', 1, .6, .4, .9), 15: ('weathered_peeling_timber', 1, 1, .5, 1)}
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def abre(t, n, k='RGB'):
    im = Image.open(f'{src}/{t}/{n}.jpg').convert(k); w = min(im.size); im = im.crop((0, 0, w, w)); return np.asarray(im.resize((N, N), Image.LANCZOS), 'f4') / 255
def baixa(a, s):  # tira a mancha grande, que denunciaria a repetição
    q = np.hypot(np.fft.fftfreq(N)[:, None] * N, np.fft.rfftfreq(N)[None] * N); g = np.exp(-(q / 3.) ** 2); g[0, 0] = 0
    return a - s * np.stack([np.fft.irfft2(np.fft.rfft2(a[..., i]) * g, (N, N)) for i in range(a.shape[2])], -1)
for i, (t, gira, f, m, cor) in L.items():
    d = lin(abre(t, 'Diffuse')); ao = abre(t, 'arm')[..., :1] if os.path.exists(f'{src}/{t}/arm.jpg') else 1; n = abre(t, 'nor_gl'); nx, ny = n[..., 0] * 2 - 1, n[..., 1] * 2 - 1
    d = np.clip(baixa(d * ao ** .8, m), .001, 4); med = d.mean((0, 1)); r = d / med; l = (r * [.3, .59, .11]).sum(-1, keepdims=True); r = l + (r - l) * cor
    if gira: r = np.rot90(r); nx, ny = -np.rot90(ny), np.rot90(nx)  # o veio passa a correr em u
    c = np.sqrt(np.clip(r / 2, 0, 1)); lum = np.clip(.5 + np.log2(np.maximum((r * [.3, .59, .11]).sum(-1), .02)) / 2.1 / 1.15, 0, 1)
    A = np.stack([nx * f * .5 + .5, -ny * f * .5 + .5, lum], -1); q = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8'))
    q(A).save(f'{out}/n{i}.webp', quality=78, method=6); q(c).save(f'{out}/c{i}.webp', quality=74, method=6); print(i, t, med.round(3), os.path.getsize(f'{out}/n{i}.webp') // 1024, os.path.getsize(f'{out}/c{i}.webp') // 1024)
for i in (2, 11):  # capim e cacto continuam os pintados (tools/texturas.py)
    A = Image.open(f'{sys.argv[3]}/{i}.jpg').convert('RGB'); A.save(f'{out}/n{i}.webp', quality=78, method=6); l = np.asarray(A, 'f4')[..., 2] / 255; c = np.sqrt(np.clip(np.exp2((l - .5) * 2.4) / 2, 0, 1)); Image.fromarray((np.stack([c] * 3, -1) * 255 + .5).astype('uint8')).save(f'{out}/c{i}.webp', quality=74, method=6)
