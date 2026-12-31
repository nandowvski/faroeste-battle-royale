# Peças que não existem prontas: piano de armário, balcão, garrafas, copos, cartas, cartazes, porta vaivém, tapetes, cofre, cela.
import bpy, bmesh, math, mathutils, random, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FONTE = os.environ.get('FONTES', '/tmp/w'); G = None; TX = None; R = random.Random(1885)
MATS = {}  # nome -> (textura Poly Haven ou None, cor linear, aspereza, metal, metros por ladrilho, opções)
def plano(cor, asp, met=0, ru=.0): return (None, cor, asp, met, 1, {'ru': ru})
D = {'verniz': ('rosewood_veneer1', (.155, .052, .022), .30, 0, .9, {}), 'verniz2': ('rosewood_veneer1', (.27, .125, .055), .38, 0, .9, {}), 'madeira': ('rough_wood', (.25, .15, .085), .82, 0, 1.1, {}), 'pinho': ('rough_wood', (.42, .28, .16), .8, 0, 1.1, {}), 'marfim': plano((.72, .66, .52), .28), 'preto': plano((.018, .016, .015), .22), 'latao': ('rust_coarse_01', (.62, .40, .14), .30, .9, .6, {'k': .35}), 'ferro': ('rust_coarse_01', (.10, .095, .09), .55, .8, .6, {'k': .6}),
     'tronco': ('rough_wood', (.185, .130, .088), .88, 0, 1.6, {}), 'cruzeta': ('rough_wood', (.150, .098, .062), .84, 0, 1.2, {}), 'agua': plano((.34, .62, .56), .06), 'zinco': ('rust_coarse_01', (.36, .36, .35), .55, .75, .8, {'k': .3}),
     'feltro': ('hessian_230', (.035, .16, .07), .95, 0, .35, {}), 'linho': ('rough_linen', (.70, .64, .53), .95, 0, .5, {}), 'manta': ('hessian_230', (.32, .07, .05), .95, 0, .5, {}), 'manta2': ('hessian_230', (.10, .17, .26), .95, 0, .5, {}), 'couro': ('brown_leather', (.17, .07, .03), .5, 0, .6, {}), 'cortina': ('floral_jacquard', (.30, .035, .04), .8, 0, .7, {}), 'saco': ('hessian_230', (.52, .40, .24), .96, 0, .45, {}), 'vidro': plano((.50, .55, .52), .07, .0), 'ambar': plano((.22, .075, .012), .08), 'verde': plano((.03, .12, .04), .08), 'uisque': plano((.42, .16, .02), .06), 'cera': plano((.80, .74, .58), .45), 'papel': plano((.72, .60, .40), .9), 'louca': plano((.78, .76, .70), .2), 'cal': ('white_plaster_rough_02', (.62, .56, .46), .92, 0, 1.4, {}), 'espelho': plano((.75, .76, .76), .05, 1), 'chama': (None, (1., .62, .22), .5, 0, 1, {'brilho': 1.}), 'pedra': ('rustic_stone_wall_02', (.36, .27, .19), .9, 0, 1.2, {})}
def camada(n):
    if n in MATS: return MATS[n]
    N = G.LADO
    if n.startswith('arte:'): c, b = ARTE[n[5:]](); nor = np.ones((N, N, 3), 'f4') * [.5, .5, 1]; arm = np.ones((N, N, 3), 'f4') * [1, b, 0]; op = {}; cor = np.asarray(c.convert('RGB').resize((N, N), Image.LANCZOS), 'f4') / 255
    else:
        t, k, a, m, _, op = D[n]
        if t: d = f'{TX}/{t}'; cor = G.le(d + '/Diffuse.jpg'); nor = G.le(d + '/nor_gl.jpg'); ar = G.le(d + '/arm.jpg'); arm = np.stack([ar[..., 0], np.clip(a + (ar[..., 1] - ar[..., 1].mean()) * .7, .04, 1), np.full((N, N), m)], -1); l = (G.lin(cor) * [.3, .59, .11]).sum(-1, keepdims=True) + 1e-4; l = l / l.mean(); q = op.get('k', 1); cor = G.srgb(np.clip(np.array(k) * (1 - q + q * l) * (1 + .5 * (G.lin(cor) / G.lin(cor).mean((0, 1)) / l - 1)), 0, 1))
        else: cor = np.ones((N, N, 3), 'f4') * G.srgb(np.array(k)); nor = np.ones((N, N, 3), 'f4') * [.5, .5, 1]; arm = np.ones((N, N, 3), 'f4') * [1, a, m]
        op = {'brilho': np.full((N, N), op['brilho'], 'f4')} if 'brilho' in op else {}
    MATS[n] = G.camada('feito:' + n, cor.astype('f4'), nor.astype('f4'), arm.astype('f4'), op); return MATS[n]
class Peca:
    def __init__(s, nome): s.nome = nome; s.b = bmesh.new(); s.uv = s.b.loops.layers.uv.new('uv'); s.ex = s.b.verts.layers.float.new('extra'); s.m = []; s.x = 0
    def mi(s, m):
        if m not in s.m: s.m.append(m)
        return s.m.index(m)
    def poe(s, t, m, M=None, uv=None):  # junta uma malha solta, com o veio no lado maior
        i = s.mi(m); e = D[m][4] if m in D else 1; d = [max(v.co[k] for v in t.verts) - min(v.co[k] for v in t.verts) for k in range(3)]; o = (R.random() * 3, R.random() * 3); mp = {}
        for v in t.verts: w = s.b.verts.new(M @ v.co if M else v.co); w[s.ex] = s.x; mp[v] = w
        for f in t.faces:
            try: g = s.b.faces.new([mp[v] for v in f.verts])
            except ValueError: continue
            g.material_index = i; g.smooth = True; n = f.normal; a = max(range(3), key=lambda k: abs(n[k])); E = [k for k in range(3) if k != a]; E.sort(key=lambda k: -d[k])
            for l, h in zip(g.loops, f.loops): l[s.uv].uv = uv(h.vert.co, n) if uv else (h.vert.co[E[0]] / e + o[0], h.vert.co[E[1]] / e + o[1])
        t.free()
    def caixa(s, x, y, z, sx, sy, sz, m, r=.008, rot=None, seg=2, uv=None):
        t = bmesh.new(); bmesh.ops.create_cube(t, size=1); [setattr(v, 'co', mathutils.Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))) for v in t.verts]; r = min(r, min(sx, sy, sz) * .45)
        if r > .0005: bmesh.ops.bevel(t, geom=t.edges[:], offset=r, segments=seg, affect='EDGES', profile=.6)
        t.normal_update(); s.poe(t, m, mathutils.Matrix.Translation((x, y, z)) @ (mathutils.Euler(rot).to_matrix().to_4x4() if rot else mathutils.Matrix()), uv)
    def torno(s, x, y, z, P, m, seg=16, rot=None, ang=2 * math.pi):  # perfil [(raio, altura)]
        t = bmesh.new(); A = [[t.verts.new((max(r, 1e-4) * math.cos(ang * i / seg), max(r, 1e-4) * math.sin(ang * i / seg), h)) for i in range(seg)] for r, h in P]
        for a, b in zip(A, A[1:]):
            for i in range(seg): j = (i + 1) % seg; t.faces.new((a[i], a[j], b[j], b[i]))
        bmesh.ops.remove_doubles(t, verts=t.verts, dist=2e-4); t.normal_update(); H = P[-1][1] - P[0][1] or 1
        s.poe(t, m, mathutils.Matrix.Translation((x, y, z)) @ (mathutils.Euler(rot).to_matrix().to_4x4() if rot else mathutils.Matrix()))
    def folha(s, pts, m, uvs):  # quadrilátero fino com arte
        for q, u in ((pts, uvs), (pts[::-1], uvs[::-1])): f = s.b.faces.new([s.b.verts.new(p) for p in q]); f.material_index = s.mi(m); [setattr(l[s.uv], 'uv', w) for l, w in zip(f.loops, u)]
    def cano(s, P, r, m, seg=8):  # tubo que segue pontos
        t = bmesh.new(); A = []; P = [mathutils.Vector(p) for p in P]
        for i, p in enumerate(P): d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); q = d.to_track_quat('Z', 'Y'); A.append([t.verts.new(p + q @ mathutils.Vector((r * math.cos(a * 2 * math.pi / seg), r * math.sin(a * 2 * math.pi / seg), 0))) for a in range(seg)])
        for a, b in zip(A, A[1:]):
            for i in range(seg): j = (i + 1) % seg; t.faces.new((a[i], a[j], b[j], b[i]))
        t.faces.new(A[0][::-1]); t.faces.new(A[-1]); t.normal_update(); s.poe(t, m)
    def fim(s, **k): me = bpy.data.meshes.new(s.nome); s.b.normal_update(); s.b.to_mesh(me); s.b.free(); me.set_sharp_from_angle(angle=math.radians(38)); G.grava(s.nome, me, [camada(m) for m in s.m], k or None)
# ---------- artes ----------
f = lambda n, t: ImageFont.truetype(f'{FONTE}/{n.lower()}.ttf', t)
def velho(im, k=1):  # papel gasto: manchas, bordas escuras, vincos
    N = im.size[0]; r = np.random.default_rng(3); g = np.asarray(Image.fromarray((r.random((12, 12)) * 255).astype('uint8')).resize(im.size, Image.BICUBIC), 'f4') / 255; g2 = np.asarray(Image.fromarray((r.random((90, 90)) * 255).astype('uint8')).resize(im.size, Image.BICUBIC), 'f4') / 255; a = np.asarray(im.convert('RGB'), 'f4'); return Image.fromarray(np.clip(a * (1 - .28 * k * g[..., None] - .10 * k * g2[..., None]) * [1, .97, .90], 0, 255).astype('uint8'))
def procurados():  # 2x2 cartazes
    I = Image.new('RGB', (1024, 1024), (214, 184, 132)); d = ImageDraw.Draw(I); nomes = [('BILL "CASCAVEL"', '500', 'ROUBO DE TREM'), ('DAMA DE COPAS', '1.000', 'ASSALTO A BANCO'), ('JACK MANCO', '250', 'ROUBO DE GADO'), ('OS IRMÃOS LOBO', '2.000', 'VIVOS OU MORTOS')]
    for i, (n, v, c) in enumerate(nomes):
        x, y = i % 2 * 512, i // 2 * 512; T = lambda t, yy, s, fo='Bevan': d.text((x + 256, y + yy), t, font=f(fo, s), fill=(48, 26, 14), anchor='mm'); d.rectangle((x + 14, y + 12, x + 498, y + 500), outline=(70, 40, 22), width=4); T('PROCURADO', 58, 60); T(c, 112, 24); d.rectangle((x + 136, y + 136, x + 376, y + 350), fill=(176, 144, 98), outline=(60, 34, 18), width=4); cx, cy = x + 256, y + 262; q = random.Random(i + 5)
        pes = [0] if i < 3 else [-62, 58]
        for ox in pes:
            e = 1 if i < 3 else .72; X = lambda u: cx + ox + u * e; Y = lambda w: cy + w * e; d.polygon([(X(-84), y + 348), (X(-62), Y(48)), (X(-22), Y(32)), (X(22), Y(32)), (X(62), Y(48)), (X(84), y + 348)], fill=(74, 48, 32)); d.ellipse((X(-34), Y(-52), X(34), Y(40)), fill=(206, 170, 122)); d.ellipse((X(-86), Y(-58), X(86), Y(-30)), fill=(52, 32, 20)); d.polygon([(X(-40), Y(-44)), (X(-34), Y(-98)), (X(-8), Y(-90)), (X(30), Y(-100)), (X(40), Y(-44))], fill=(60, 38, 24))
            for s in (-1, 1): d.ellipse((X(s * 14 - 5), Y(-20), X(s * 14 + 5), Y(-10)), fill=(40, 24, 14))
            if i == 1: d.arc((X(-46), Y(-50), X(-16), Y(74)), 80, 280, fill=(90, 40, 20), width=12); d.arc((X(16), Y(-50), X(46), Y(74)), 260, 100, fill=(90, 40, 20), width=12); d.line((X(-9), Y(16), X(9), Y(16)), fill=(130, 40, 30), width=5)
            else: d.polygon([(X(-26), Y(12)), (X(0), Y(4)), (X(26), Y(12)), (X(18), Y(22)), (X(-18), Y(22))], fill=(50, 30, 18))
        T(n, 384, 32); T('RECOMPENSA', 424, 24); T('$ ' + v, 464, 46)
    return velho(I), .95
def cartas():  # 4x2 cartas; a última é o verso
    I = Image.new('RGB', (1024, 1024), (240, 232, 212)); d = ImageDraw.Draw(I); V = [('A', '♠', 0), ('K', '♥', 1), ('8', '♣', 0), ('Q', '♦', 1), ('A', '♣', 0), ('8', '♠', 0), ('J', '♥', 1)]
    def naipe(s, x, y, t, c):
        if s == '♥': d.ellipse((x - t, y - t, x, y), fill=c); d.ellipse((x, y - t, x + t, y), fill=c); d.polygon([(x - t * .96, y - t * .3), (x + t * .96, y - t * .3), (x, y + t)], fill=c)
        elif s == '♦': d.polygon([(x, y - t * 1.1), (x + t * .8, y), (x, y + t * 1.1), (x - t * .8, y)], fill=c)
        elif s == '♠': d.ellipse((x - t, y - t * .2, x, y + t * .7), fill=c); d.ellipse((x, y - t * .2, x + t, y + t * .7), fill=c); d.polygon([(x - t * .96, y + t * .1), (x + t * .96, y + t * .1), (x, y - t * 1.1)], fill=c); d.polygon([(x, y), (x - t * .4, y + t * 1.1), (x + t * .4, y + t * 1.1)], fill=c)
        else: [d.ellipse((x + a * t * .5 - t * .5, y + b * t - t * .5, x + a * t * .5 + t * .5, y + b * t + t * .5), fill=c) for a, b in ((-1.1, .15), (1.1, .15), (0, -.6))]; d.polygon([(x, y - t * .3), (x - t * .4, y + t * 1.1), (x + t * .4, y + t * 1.1)], fill=c)
    for i in range(8):
        x, y = i % 4 * 256, i // 4 * 512; d.rectangle((x + 5, y + 5, x + 250, y + 506), outline=(150, 130, 100), width=3)
        if i == 7:
            d.rectangle((x + 22, y + 22, x + 234, y + 490), fill=(120, 28, 24)); [d.polygon([(x + 22 + a * 53 + 26, y + 22 + b * 52), (x + 22 + a * 53 + 53, y + 48 + b * 52), (x + 22 + a * 53 + 26, y + 74 + b * 52), (x + 22 + a * 53, y + 48 + b * 52)], outline=(226, 196, 150), width=3) for a in range(4) for b in range(9)]; continue
        n, s, v = V[i]; c = (160, 28, 24) if v else (30, 24, 22); d.text((x + 42, y + 52), n, font=f('Bevan', 60), fill=c, anchor='mm'); naipe(s, x + 42, y + 116, 22, c); naipe(s, x + 128, y + 256, 66, c); d.text((x + 214, y + 460), n, font=f('Bevan', 60), fill=c, anchor='mm')
    return velho(I, .5), .5
def tapete():  # tapete persa simples, com desgaste
    N = 1024; I = Image.new('RGB', (N, N), (112, 30, 26)); d = ImageDraw.Draw(I); B = [(0, (52, 26, 30)), (26, (196, 158, 104)), (38, (40, 40, 62)), (120, (196, 158, 104)), (132, (124, 32, 26))]
    for m, c in B: d.rectangle((m, m, N - m, N - m), fill=c)
    for i in range(18):
        for a in range(4): t = 79; u = 79 + i * 51; x, y = [(u, t), (N - t, u), (N - u, N - t), (t, N - u)][a]; d.polygon([(x, y - 22), (x + 22, y), (x, y + 22), (x - 22, y)], fill=[(186, 70, 46), (206, 166, 104)][i % 2]); d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=(38, 34, 54))
    for r, c in ((300, (40, 40, 62)), (270, (196, 158, 104)), (256, (132, 38, 30)), (170, (40, 40, 62)), (150, (206, 170, 112)), (120, (124, 32, 26)), (50, (206, 170, 112))): d.polygon([(N / 2 + r * math.cos(k * math.pi / 8) * (1 if k % 2 else .86), N / 2 + r * math.sin(k * math.pi / 8) * (1 if k % 2 else .86)) for k in range(16)], fill=c)
    for a in range(4):
        x, y = [(230, 230), (N - 230, 230), (N - 230, N - 230), (230, N - 230)][a]
        for k in range(9): t = k / 9 * 6.283; d.ellipse((x + 52 * math.cos(t) - 19, y + 52 * math.sin(t) - 19, x + 52 * math.cos(t) + 19, y + 52 * math.sin(t) + 19), fill=[(196, 158, 104), (58, 62, 88), (186, 70, 46)][k % 3])
        d.ellipse((x - 20, y - 20, x + 20, y + 20), fill=(206, 170, 112))
    a = np.asarray(I, 'f4'); y, x = np.mgrid[0:N, 0:N]; tr = .82 + .18 * np.sin(x * 1.57) * np.sin(y * 1.57); return velho(Image.fromarray((a * tr[..., None]).astype('uint8')), 1.3), .97
def rotulos():  # rótulos das garrafas e caixas de charuto, 2x2
    I = Image.new('RGB', (1024, 1024), (222, 200, 156)); d = ImageDraw.Draw(I)
    for i, (a, b, c, k) in enumerate((('COIOTE', 'UÍSQUE', 'MALTE DE 1871', (120, 30, 22)), ('SANTA CLARA', 'BOURBON', 'RESERVA DO XERIFE', (34, 50, 40)), ('ÁGUA ARDENTE', 'TEQUILA', 'TERRA SECA', (150, 90, 24)), ('DR. FAUSTO', 'TÔNICO', 'CURA TUDO', (30, 40, 70)))): x, y = i % 2 * 512, i // 2 * 512; d.rectangle((x + 10, y + 10, x + 502, y + 502), outline=k, width=12); d.rectangle((x + 34, y + 34, x + 478, y + 478), outline=k, width=4); d.text((x + 256, y + 130), a, font=f('Bevan', 60), fill=k, anchor='mm'); d.rectangle((x + 60, y + 190, x + 452, y + 320), fill=k); d.text((x + 256, y + 254), b, font=f('Bevan', 78), fill=(236, 214, 168), anchor='mm'); d.text((x + 256, y + 392), c, font=f('Bevan', 32), fill=(50, 30, 20), anchor='mm')
    return velho(I, .8), .8
def partitura():
    I = Image.new('RGB', (1024, 1024), (232, 218, 184)); d = ImageDraw.Draw(I); r = random.Random(4); d.text((512, 60), 'FESTA NO SALOON', font=f('Bevan', 54), fill=(40, 26, 16), anchor='mm')
    for p in range(8):
        y = 140 + p * 108; [d.line((60, y + k * 11, 964, y + k * 11), fill=(70, 50, 36), width=2) for k in range(5)]
        for n in range(26): x = 90 + n * 33; h = y + r.randint(-1, 9) * 5.5; d.ellipse((x - 7, h - 5, x + 7, h + 5), fill=(30, 20, 14)); d.line((x + 6, h, x + 6, h - 36), fill=(30, 20, 14), width=3); n % 2 and d.line((x + 6, h - 36, x - 27, h - 36), fill=(30, 20, 14), width=5)
    return velho(I, .7), .95
ARTE = {'procurados': procurados, 'cartas': cartas, 'tapete': tapete, 'rotulos': rotulos, 'partitura': partitura}
Q = lambda i, n=2, m=2: (lambda x, y: [(x, y), (x + 1 / n, y), (x + 1 / n, y + 1 / m), (x, y + 1 / m)])(i % n / n, 1 - (i // n + 1) / m)
# ---------- peças ----------
def piano():
    p = Peca('piano'); c = p.caixa; W = 1.52
    for s in (-1, 1): c(s * (W / 2 - .03), .0, .60, .06, .60, 1.20, 'verniz', .012); c(s * (W / 2 - .045), -.33, .36, .07, .10, .60, 'verniz', .02); c(s * (W / 2 - .045), -.33, .045, .10, .16, .09, 'verniz', .02); p.torno(s * (W / 2 - .045), -.35, .12, [(.03, 0), (.045, .03), (.028, .08), (.034, .30), (.05, .40), (.03, .47)], 'verniz', 14)
    c(0, .27, .62, W - .1, .05, 1.16, 'verniz', .004); c(0, .0, 1.215, W + .05, .66, .035, 'verniz', .012); c(0, .0, 1.19, W + .02, .63, .025, 'verniz2', .008); c(0, -.02, .05, W - .1, .5, .10, 'verniz', .01)
    c(0, -.19, .40, W - .12, .03, .60, 'verniz', .006); [c(x, -.212, .40, .62, .02, .44, 'verniz2', .012) for x in (-.36, .36)]; [c(x, -.226, .40, .50, .012, .32, 'verniz', .01) for x in (-.36, .36)]
    c(0, -.26, .705, W - .1, .30, .05, 'verniz', .01); c(0, -.405, .725, W - .1, .02, .055, 'verniz', .006)  # mesa do teclado
    for s in (-1, 1): c(s * .665, -.27, .765, .09, .27, .07, 'verniz', .012)
    c(0, -.145, .80, 1.30, .02, .10, 'feltro', .002); c(0, -.165, .955, W - .12, .035, .26, 'verniz', .006, (.10, 0, 0)); [c(x, -.193, .955, .40, .012, .17, 'verniz2', .008, (.10, 0, 0)) for x in (-.46, 0, .46)]; c(0, -.18, 1.12, W - .12, .06, .10, 'verniz', .012)
    c(0, -.24, .905, .74, .05, .02, 'verniz2', .004); c(0, -.215, 1.03, .74, .012, .22, 'verniz2', .004, (.16, 0, 0)); u = Q(0, 1, 1)
    for k, x in enumerate((-.16, .16)): p.folha([(x - .15, -.262, .92), (x + .15, -.262, .92), (x + .15, -.226, 1.21 - .0), (x - .15, -.226, 1.21)], 'arte:partitura', u)
    for s in (-1, 1):
        c(s * .60, -.205, 1.02, .05, .012, .09, 'latao', .004); p.cano([(s * .60, -.21, 1.00), (s * .60, -.27, .985), (s * .60, -.31, 1.00), (s * .60, -.315, 1.03)], .006, 'latao'); p.torno(s * .60, -.315, 1.03, [(.004, 0), (.028, .004), (.03, .012), (.012, .014), (.012, .03)], 'latao', 12); p.torno(s * .60, -.315, 1.05, [(.010, 0), (.010, .085), (.003, .092)], 'cera', 10); p.torno(s * .60, -.315, 1.145, [(.001, 0), (.0065, .012), (.004, .026), (.0005, .04)], 'chama', 8)
    for x in (-.09, 0, .09): c(x, -.30, .055, .045, .16, .012, 'latao', .005, (-.06, 0, 0))
    p.fim(); t = Peca('piano_teclas'); w = 1.24 / 52; b = 0; k = 0; x0 = -.62
    for n in range(88):  # 88 teclas; extra = número da tecla, que o jogo abaixa
        preta = (n + 9) % 12 in (1, 3, 6, 8, 10); t.x = n + 1
        if preta: t.caixa(x0 + b * w, -.235, .784, w * .55, .095, .022, 'preto', .003, seg=1)
        else: t.caixa(x0 + (b + .5) * w, -.268, .768, w * .94, .158, .02, 'marfim', .002, seg=1); b += 1
    t.fim(); b = Peca('banco_piano'); b.torno(0, 0, .46, [(.0, .05), (.15, .05), (.17, .035), (.17, .012), (.15, 0), (0, 0)], 'couro', 22); b.torno(0, 0, .43, [(.16, .03), (.165, .015), (.15, 0), (0, 0)], 'verniz', 22); b.torno(0, 0, .18, [(.03, 0), (.045, .05), (.028, .10), (.03, .25)], 'verniz', 12)
    for i in range(3): a = i * 2.094; b.cano([(.03 * math.cos(a), .03 * math.sin(a), .22), (.12 * math.cos(a), .12 * math.sin(a), .17), (.19 * math.cos(a), .19 * math.sin(a), .05), (.23 * math.cos(a), .23 * math.sin(a), .012)], .018, 'verniz', 8)
    b.fim()
def bar():  # módulo de 2 m, com painel almofadado e barra de latão
    p = Peca('balcao'); c = p.caixa; c(0, 0, .52, 2, .56, 1.04, 'verniz', .003); c(0, -.05, 1.075, 2, .80, .06, 'verniz2', .02, seg=3); c(0, -.33, 1.02, 2, .10, .05, 'verniz', .015); c(0, -.30, .09, 2, .06, .18, 'verniz', .01)
    for x in (-.5, .5): c(x, -.292, .58, .80, .025, .62, 'verniz2', .012); c(x, -.309, .58, .66, .02, .48, 'verniz', .012); c(x, -.322, .58, .54, .012, .36, 'verniz2', .01)
    for x in (-1, 0, 1): c(x * .985, -.31, .56, .10 if x == 0 else .06, .06, .86, 'verniz', .014); c(x * .985, -.33, .98, .12 if x == 0 else .07, .10, .08, 'verniz2', .014)
    p.cano([(-1, -.47, .16), (1, -.47, .16)], .024, 'latao', 10); [p.cano([(x, -.33, .10), (x, -.45, .12), (x, -.47, .16)], .012, 'latao', 6) for x in (-.75, .75)]; p.fim()
    p = Peca('estante_bar'); c = p.caixa  # fundo do bar, 3 m: espelho no meio, prateleiras e colunas
    c(0, .17, 1.30, 3.0, .03, 2.6, 'verniz', .003); c(0, 0, .45, 3.0, .38, .90, 'verniz', .01); c(0, -.02, .92, 3.06, .46, .05, 'verniz2', .014)
    for x in (-1.1, -.37, .37, 1.1): c(x, -.195, .45, .62, .02, .70, 'verniz2', .012); c(x, -.21, .45, .48, .014, .56, 'verniz', .01); p.torno(x + .24, -.222, .62, [(.016, 0), (.018, .006), (.001, .02)], 'latao', 10, (math.pi / 2, 0, 0))
    for x in (-1.46, -.62, .62, 1.46): c(x, .02, 1.72, .09, .28, 1.56, 'verniz', .012); p.torno(x, -.13, .96, [(.045, 0), (.05, .05), (.032, .09), (.036, .7), (.03, 1.28), (.05, 1.33), (.052, 1.42)], 'verniz2', 12)
    for y in (1.28, 1.62, 1.96): [c(x, .03, y, .78, .26, .03, 'verniz2', .006) for x in (-1.04, 1.04)]
    c(0, .145, 1.62, 1.14, .02, 1.16, 'espelho', .002); [c(0, .13, y, 1.2, .05, .06, 'latao', .012) for y in (1.03, 2.21)]; [c(x, .13, 1.62, .06, .05, 1.2, 'latao', .012) for x in (-.57, .57)]
    c(0, 0, 2.46, 3.16, .46, .12, 'verniz', .02); c(0, -.02, 2.56, 3.26, .54, .06, 'verniz2', .02); c(0, -.05, 2.66, 1.3, .12, .20, 'verniz', .05); p.torno(0, -.12, 2.68, [(.09, 0), (.08, .02), (.03, .035), (.0, .04)], 'latao', 16, (math.pi / 2, 0, 0)); p.fim()
def miudezas():
    for i, (n, vid, liq, rot) in enumerate((('uisque', 'ambar', None, 0), ('bourbon', 'uisque', None, 1), ('tonico', 'verde', None, 3))):
        p = Peca(n); H = [(.0, 0), (.036, .0), (.040, .006), (.040, .165), (.034, .185), (.014, .215), (.0125, .27), (.016, .272), (.016, .285), (.0, .286)]; p.torno(0, 0, 0, H, vid, 14); p.torno(0, 0, .281, [(.011, 0), (.012, .018), (.0, .02)], 'pinho', 8); u = Q(rot); n_ = 6
        for k in range(n_): a0, a1 = [-math.pi / 2 + (j / n_ - .5) * 2.4 for j in (k, k + 1)]; r = .0406; f0, f1 = k / n_, (k + 1) / n_; q = [(r * math.cos(a0), r * math.sin(a0), .04), (r * math.cos(a1), r * math.sin(a1), .04), (r * math.cos(a1), r * math.sin(a1), .14), (r * math.cos(a0), r * math.sin(a0), .14)]; fc = p.b.faces.new([p.b.verts.new(v) for v in q]); fc.material_index = p.mi('arte:rotulos'); fc.smooth = True; [setattr(l[p.uv], 'uv', (u[0][0] + x / 2, u[0][1] + y / 2)) for l, (x, y) in zip(fc.loops, ((f0, 0), (f1, 0), (f1, 1), (f0, 1)))]
        p.fim()
    p = Peca('dose'); p.torno(0, 0, 0, [(0, .0), (.019, 0), (.024, .055), (.022, .055), (.0175, .012), (0, .012)], 'vidro', 12); p.torno(0, 0, .013, [(.0172, 0), (.021, .024), (0, .0245)], 'uisque', 12); p.fim()
    p = Peca('caneca'); p.torno(0, 0, 0, [(0, 0), (.042, 0), (.044, .01), (.040, .12), (.037, .12), (.036, .015), (0, .015)], 'vidro', 14); p.torno(0, 0, .016, [(.036, 0), (.0365, .08), (0, .081)], 'uisque', 14); p.torno(0, 0, .095, [(.037, 0), (.038, .02), (.03, .03), (0, .034)], 'cera', 14); p.cano([(.04, 0, .10), (.07, 0, .095), (.078, 0, .06), (.066, 0, .03), (.042, 0, .025)], .007, 'vidro', 6); p.fim()
    p = Peca('cartas'); r = random.Random(8)
    for k in range(5): a = -.5 + k * .24; M = mathutils.Matrix.Rotation(a, 4, 'Z'); u = Q(k, 4, 2); p.folha([M @ mathutils.Vector(v) for v in ((-.032 + k * .012, .0, .001 + k * .0006), (.032 + k * .012, .0, .001 + k * .0006), (.032 + k * .012, .09, .001 + k * .0006), (-.032 + k * .012, .09, .001 + k * .0006))], 'arte:cartas', u)
    for k in range(9): x, y, a = r.uniform(-.28, .28), r.uniform(-.32, -.04), r.uniform(0, 6); M = mathutils.Matrix.Translation((x, y, .0012 + k * .0004)) @ mathutils.Matrix.Rotation(a, 4, 'Z'); p.folha([M @ mathutils.Vector(v) for v in ((-.032, -.045, 0), (.032, -.045, 0), (.032, .045, 0), (-.032, .045, 0))], 'arte:cartas', Q(r.choice([0, 1, 2, 3, 4, 5, 6, 7, 7, 7]), 4, 2))
    p.caixa(.17, .12, .012, .064, .09, .022, 'papel', .002, (0, 0, .3)); p.folha([mathutils.Matrix.Translation((.17, .12, .0236)) @ mathutils.Matrix.Rotation(.3, 4, 'Z') @ mathutils.Vector(v) for v in ((-.032, -.045, 0), (.032, -.045, 0), (.032, .045, 0), (-.032, .045, 0))], 'arte:cartas', Q(7, 4, 2)); p.fim()
    p = Peca('fichas'); r = random.Random(3)
    for x, y, n, m in ((0, 0, 9, 'manta'), (.05, .012, 6, 'marfim'), (.02, .05, 11, 'manta2'), (-.045, .03, 4, 'preto'), (.09, .05, 1, 'manta'), (-.09, -.02, 2, 'marfim')):
        for k in range(n): p.torno(x + r.uniform(-.0015, .0015), y + r.uniform(-.0015, .0015), k * .0042, [(0, 0), (.0195, 0), (.0195, .0038), (0, .0038)], m, 12)
    p.fim(); p = Peca('moedas'); r = random.Random(5)
    for x, y, n in ((0, 0, 7), (.035, .01, 5), (.012, .036, 3), (-.04, .02, 1), (.07, .04, 1), (.05, -.04, 1), (-.02, -.05, 2)):
        for k in range(n): p.torno(x + r.uniform(-.002, .002), y + r.uniform(-.002, .002), k * .0026, [(0, 0), (.0155, 0), (.0155, .0023), (0, .0023)], 'latao', 12)
    p.fim(); p = Peca('escarradeira'); p.torno(0, 0, 0, [(0, 0), (.09, 0), (.13, .03), (.145, .08), (.12, .13), (.07, .16), (.075, .18), (.15, .22), (.148, .225), (.07, .188), (.06, .165), (0, .15)], 'latao', 20); p.fim()
    p = Peca('cartaz'); [p.folha([(x - .19, -.004 - .006 * k, .0 + z), (x + .19, -.004, 0 + z), (x + .19, -.004, .48 + z), (x - .19, -.012, .48 + z)], 'arte:procurados', Q(i)) for k, (i, x, z) in enumerate(((0, -.42, 0), (1, .0, .05), (2, .42, -.04)))]; p.fim()
    p = Peca('cartaz1'); p.folha([(-.24, -.004, 0), (.24, -.004, 0), (.24, -.004, .6), (-.24, -.012, .6)], 'arte:procurados', Q(3)); p.fim()
    p = Peca('tapete'); p.caixa(0, 0, .006, 3.4, 2.3, .012, 'arte:tapete', .002, seg=1, uv=lambda v, n: (v.x / 3.4 + .5, v.y / 2.3 + .5)); [p.caixa(s * 1.735, -1.12 + i * .064, .004, .07, .012, .005, 'linho', .001, seg=1) for s in (-1, 1) for i in range(36)]; p.fim()
def porta_vaivem():  # uma folha, dobradiça em x = 0
    p = Peca('vaivem'); c = p.caixa; w = .86
    for x in (.045, w - .045): c(x, 0, .55, .09, .045, 1.10, 'verniz2', .008)
    for z in (.05, .56, 1.02): c(w / 2, 0, z, w - .12, .042, .10, 'verniz2', .008)
    for i in range(9): c(w / 2, 0, .13 + i * .046, w - .16, .03, .052, 'verniz2', .004, (.6, 0, 0)); i < 8 and c(w / 2, 0, .64 + i * .045, w - .16, .03, .052, 'verniz2', .004, (.6, 0, 0))
    p.cano([(.05, 0, 1.10), (.2, 0, 1.12), (.43, 0, 1.18), (.66, 0, 1.12), (.81, 0, 1.10)], .026, 'verniz2', 8); [p.torno(0, 0, z, [(.012, 0), (.014, .02), (.014, .08), (.012, .10)], 'latao', 8) for z in (.12, .86)]; p.fim()
def cama_banco_cela():
    p = Peca('colchao')
    def almofada(x, y, z, sx, sy, sz, m, inf=.35, n=7):  # caixa fofa
        t = bmesh.new(); bmesh.ops.create_cube(t, size=1); bmesh.ops.subdivide_edges(t, edges=t.edges[:], cuts=n, use_grid_fill=True)
        for v in t.verts: u = v.co * 2; k = 1 - inf * (abs(u.x) ** 4 + abs(u.y) ** 4) / 2; v.co = mathutils.Vector((u.x * sx / 2 * (1 - .06 * u.z ** 2), u.y * sy / 2 * (1 - .06 * u.z ** 2), u.z * sz / 2 * k + .006 * math.sin(u.x * 9 + z * 50) * math.sin(u.y * 7)))
        t.normal_update(); p.poe(t, m, mathutils.Matrix.Translation((x, y, z)))
    almofada(0, 0, .08, .86, 1.88, .17, 'linho', .3); almofada(0, -.22, .13, .93, 1.42, .16, 'manta', .28, 9); almofada(0, .74, .21, .60, .36, .14, 'linho', .55); p.fim(); p = Peca('colchao2'); almofada(0, 0, .08, .86, 1.88, .17, 'linho', .3); almofada(0, -.22, .13, .93, 1.42, .16, 'manta2', .28, 9); almofada(0, .74, .21, .60, .36, .14, 'linho', .55); p.fim()
    p = Peca('cofre'); c = p.caixa; c(0, 0, .72, 1.05, .85, 1.36, 'ferro', .03, seg=3); c(0, -.44, .72, .92, .05, 1.2, 'ferro', .02); [c(x, -.40, z, .10, .10, .16, 'ferro', .02) for x in (-.50,) for z in (.35, 1.1)]; p.torno(.05, -.46, .82, [(0, 0), (.10, 0), (.105, .02), (.05, .035), (.045, .06), (0, .06)], 'latao', 24, (math.pi / 2, 0, 0)); [p.cano([(.05 + .17 * math.cos(a) * .15, -.52, .58 + .17 * math.sin(a) * .15), (.05 + .17 * math.cos(a), -.53, .58 + .17 * math.sin(a))], .011, 'latao', 6) for a in [i * 1.2566 for i in range(5)]]; p.torno(.05, -.50, .58, [(0, 0), (.035, 0), (.035, .05), (0, .055)], 'latao', 12, (math.pi / 2, 0, 0)); [c(x, y, .03, .12, .12, .07, 'ferro', .02) for x in (-.42, .42) for y in (-.3, .3)]; [c(0, -.468, z, .80, .012, .02, 'latao', .003) for z in (.24, 1.2)]; p.fim()
    p = Peca('grade'); [p.cano([(x, 0, 0), (x, 0, 2.7)], .014, 'ferro', 8) for x in [-.95 + i * .1267 for i in range(16)]]; [p.caixa(0, 0, z, 2, .05, .035, 'ferro', .005) for z in (.12, 1.35, 2.6)]; p.fim()
    p = Peca('grade_porta'); [p.cano([(x, 0, .05), (x, 0, 2.05)], .014, 'ferro', 8) for x in [.06 + i * .126 for i in range(8)]]; [p.caixa(.5, 0, z, 1, .055, .05, 'ferro', .006) for z in (.06, 1.05, 2.04)]; [p.caixa(x, 0, 1.05, .05, .055, 2.03, 'ferro', .006) for x in (.02, .98)]; p.caixa(.9, 0, 1.05, .16, .09, .24, 'ferro', .012); p.torno(.9, -.05, 1.08, [(.018, 0), (.018, .008), (0, .008)], 'latao', 10, (math.pi / 2, 0, 0)); p.fim()
    p = Peca('saco'); H = [(0, 0), (.15, .0), (.21, .05), (.23, .16), (.21, .30), (.15, .42), (.06, .47), (.045, .50), (.075, .56), (.07, .565), (0, .53)]; p.torno(0, 0, 0, H, 'saco', 18); p.torno(0, 0, .478, [(.055, 0), (.058, .012), (.05, .024)], 'madeira', 12); p.fim()
    p = Peca('fogao'); c = p.caixa; c(0, 0, .48, .80, .62, .56, 'ferro', .02); c(0, 0, .78, .92, .74, .05, 'ferro', .012); [p.torno(x, y, .80, [(.10, .0), (.105, .008), (.02, .012), (0, .012)], 'ferro', 18) for x in (-.2, .2) for y in (-.14, .16)]; c(-.12, -.32, .52, .40, .02, .30, 'ferro', .008); c(.27, -.32, .52, .20, .02, .30, 'ferro', .008); c(.27, -.332, .50, .12, .006, .05, 'chama', .001); c(-.12, -.345, .60, .22, .015, .02, 'latao', .004); [p.cano([(x, y, .22), (x * 1.06, y * 1.06, .10), (x * 1.12, y * 1.12, 0)], .025, 'ferro', 6) for x in (-.34, .34) for y in (-.25, .25)]; p.torno(0, .24, .80, [(.075, 0), (.075, 1.9)], 'ferro', 14); [p.torno(0, .24, .80 + z, [(.075, 0), (.084, .005), (.084, .025), (.075, .03)], 'ferro', 14) for z in (0, .7, 1.4)]; p.fim()
    p = Peca('altar'); c = p.caixa; c(0, 0, .48, 1.9, .68, .96, 'verniz2', .01); c(0, 0, .99, 2.1, .80, .06, 'verniz', .015); [c(x, -.35, .5, .52, .03, .72, 'verniz', .015) for x in (-.6, 0, .6)]; c(0, -.05, 1.024, .9, .82, .008, 'linho', .002); c(0, -.462, .80, .9, .008, .45, 'linho', .002); p.fim()
    p = Peca('pulpito'); c = p.caixa; c(0, 0, .55, .60, .46, 1.10, 'verniz2', .012); c(0, -.03, 1.16, .74, .58, .05, 'verniz', .012, (-.22, 0, 0)); c(0, -.245, .58, .40, .02, .70, 'verniz', .012); c(0, -.262, .62, .05, .014, .40, 'latao', .005); c(0, -.262, .70, .22, .014, .05, 'latao', .005); [c(x, -.05, 1.20, .19, .27, .035, 'papel', .006, (-.22, x * .4, 0)) for x in (-.095, .095)]; c(0, 0, .04, .70, .56, .08, 'verniz', .012); p.fim()
    p = Peca('cruz'); c = p.caixa; c(0, 0, 1.0, .16, .10, 2.0, 'verniz', .02); c(0, 0, 1.38, 1.12, .10, .16, 'verniz', .02); p.torno(0, -.05, 1.38, [(.12, 0), (.12, .012), (.09, .02), (0, .02)], 'latao', 20, (math.pi / 2, 0, 0)); p.fim()
    p = Peca('orgao'); c = p.caixa; c(0, .05, .55, 1.6, .70, 1.10, 'verniz', .012); c(0, -.34, .76, 1.4, .22, .05, 'verniz2', .01); c(0, -.36, .80, 1.14, .15, .025, 'marfim', .003); [c(-.53 + i * .049, -.32, .818, .02, .08, .018, 'preto', .002) for i in range(23) if i % 7 not in (2, 6)]; c(0, .12, 1.18, 1.72, .56, .14, 'verniz2', .02)
    for i in range(15): x = (i - 7) * .108; h = 1.5 - abs(i - 7) * .10; p.torno(x, .10, 1.24, [(.018, 0), (.045, .12), (.045, h), (.040, h), (.04, h - .05)], 'latao', 12)
    c(0, .10, 1.62, 1.66, .05, .05, 'verniz', .012); p.fim()
    p = Peca('cortina'); t = bmesh.new(); n = 34; A = [[t.verts.new((x / n * .62 * (1 - .25 * math.sin(math.pi * min(1, (1 - z / 6) * .9)) * (x / n)), -.03 + .028 * math.sin(x * 1.9) * (.5 + .5 * z / 6 + .2), 1.62 * z / 6)) for x in range(n + 1)] for z in range(7)]; [t.faces.new((A[z][x], A[z][x + 1], A[z + 1][x + 1], A[z + 1][x])) for z in range(6) for x in range(n)]; t.normal_update(); t2 = t.copy(); bmesh.ops.reverse_faces(t2, faces=t2.faces[:]); t2.normal_update(); p.poe(t, 'cortina'); p.poe(t2, 'cortina'); p.fim()
    p = Peca('grade_caixa'); c = p.caixa; [p.cano([(x, 0, .02), (x, 0, .92)], .008, 'latao', 6) for x in [-.94 + i * .094 for i in range(21)] if abs(x) > .2]; [p.cano([(x, 0, .36), (x, 0, .92)], .008, 'latao', 6) for x in (-.14, -.047, .047, .14)]; c(0, 0, .95, 2, .07, .06, 'verniz2', .01); c(0, 0, .02, 2, .07, .04, 'verniz2', .008); [c(x, 0, .5, .05, .07, 1.0, 'verniz2', .01) for x in (-.975, .975)]; c(0, 0, .34, .44, .05, .03, 'latao', .006); [c(x, 0, .18, .03, .05, .32, 'latao', .006) for x in (-.21, .21)]; p.fim()
    p = Peca('armas_parede'); c = p.caixa; [c(x, .03, .62, .09, .05, 1.24, 'verniz2', .012) for x in (-.42, .42)]; c(0, .035, 1.24, 1.06, .06, .10, 'verniz2', .014); c(0, .035, .02, 1.06, .06, .10, 'verniz2', .014)
    for k in range(3):
        z = .28 + k * .32; [c(x, -.03, z - .03, .05, .08, .03, 'verniz', .008) for x in (-.42, .42)]; p.cano([(-.02, -.035, z + .03), (.62, -.035, z + .035)], .010, 'ferro', 8); p.cano([(.02, -.035, z + .012), (.50, -.035, z + .016)], .008, 'ferro', 8); c(-.05, -.035, z + .015, .26, .035, .06, 'ferro', .01); c(-.34, -.035, z - .015, .36, .034, .075, 'verniz2', .016, (0, .16, 0)); c(.22, -.035, z + .022, .28, .038, .04, 'verniz2', .012); c(-.10, -.035, z - .04, .13, .012, .035, 'ferro', .006)
    p.fim(); p = Peca('sino'); p.torno(0, 0, 0, [(.30, 0), (.27, .05), (.20, .18), (.17, .32), (.12, .40), (.03, .43), (.03, .47), (0, .47), ], 'latao', 24); p.torno(0, 0, 0, [(.285, .0), (.255, .05), (.19, .18), (.16, .31), (0, .38)], 'ferro', 20); p.torno(0, 0, -.06, [(0, 0), (.04, .03), (.03, .07), (.008, .1), (.008, .35)], 'ferro', 10); p.fim()
def postes():  # poste de luz: tronco rachado pelo sol, travessa parafusada, isoladores de vidro em pinos de ferro e braço de lampião
    H = 8.82; p = Peca('poste_tronco'); t = bmesh.new(); S = 22; N = 26; r = random.Random(5); fase = [r.random() * 6.28 for _ in range(6)]
    raio = lambda z, a: (.172 - .058 * z / H) * (1 + .035 * math.sin(a * 3 + fase[0] + z * .5) + .022 * math.sin(a * 5 + fase[1] - z * .8) + .02 * math.sin(z * 2.1 + fase[2])) - (.016 if math.sin(a * 2 + fase[3] + z * .22) > .93 else 0); torto = lambda z: (.05 * math.sin(z * .42 + .3), .035 * math.sin(z * .33 + 2))
    A = [[t.verts.new((torto(H * i / N)[0] + raio(H * i / N, a) * math.cos(a), torto(H * i / N)[1] + raio(H * i / N, a) * math.sin(a), H * i / N)) for a in [2 * math.pi * k / S for k in range(S)]] for i in range(N + 1)]
    for a, b in zip(A, A[1:]):
        for k in range(S): t.faces.new((a[k], a[(k + 1) % S], b[(k + 1) % S], b[k]))
    t.normal_update(); p.poe(t, 'tronco', None, lambda c, n: (math.atan2(c.y, c.x) / 6.2832 * .8, c.z / 2.4)); p.torno(*torto(H), H - .02, [(.125, -.05), (.128, .0), (.06, .075), (0, .09)], 'zinco', 18)
    for z in (1.05, 1.13, 5.9): p.torno(*torto(z), z, [(.171 - .058 * z / H, 0), (.180 - .058 * z / H, .004), (.180 - .058 * z / H, .036), (.171 - .058 * z / H, .04)], 'ferro', 20)
    x, y = torto(2.3); p.caixa(x, y - .166, 2.3, .15, .008, .10, 'zinco', .003); [p.torno(x + a, y - .169, 2.3 + b, [(.006, 0), (.006, .004), (0, .005)], 'latao', 8, (math.pi / 2, 0, 0)) for a in (-.06, .06) for b in (-.035, .035)]
    for i in range(9): z = 2.9 + i * .5; s = 1 if i & 1 else -1; x, y = torto(z); q = .16 - .05 * z / H; p.cano([(x + s * (q - .05), y, z), (x + s * (q + .16), y, z), (x + s * (q + .175), y, z + .012), (x + s * (q + .175), y, z + .04)], .011, 'ferro', 7)
    p.fim(); X, Y = torto(8.2)
    ISO = [(.046, 0), (.052, .008), (.053, .045), (.040, .058), (.042, .072), (.048, .094), (.044, .108), (.032, .118), (.030, .130), (.034, .142), (.040, .156), (.034, .178), (.018, .19), (0, .194)]
    def iso(p, x, y, z, e=1.0): p.torno(x, y, z - .15, [(.016, 0), (.016, .05), (.028, .055), (.028, .066), (.012, .07), (.012, .25)], 'ferro', 9); p.torno(x, y, z, [(a * e, b * e) for a, b in ISO], 'agua', 16); p.torno(x, y, z + .125 * e, [(.033 * e, -.006), (.038 * e, 0), (.033 * e, .006)], 'ferro', 12)
    p = Peca('poste_topo'); y0 = Y - .155  # z = 0 é a ponta do poste
    p.caixa(X * .5, y0, -.62, 2.42, .115, .135, 'cruzeta', .014, None, 2); p.caixa(X * .5, y0, -1.42, 1.5, .10, .12, 'cruzeta', .013, None, 2)
    for s in (-1, 1):
        for u in (.95, .5): iso(p, s * u, -.13, -.44)
        iso(p, s * .62, -.13, -1.25, .9); p.cano([(s * .68, y0 - .066, -.66), (s * .1, y0 - .07, -1.12)], .013, 'ferro', 6); p.cano([(s * .45, y0 - .06, -1.45), (s * .08, y0 - .06, -1.78)], .012, 'ferro', 6)
        for u in (.95, .5): p.torno(s * u, y0 - .058, -.62, [(.015, 0), (.015, .012), (.007, .014), (.007, .02)], 'ferro', 6, (math.pi / 2, 0, 0))
    for z in (-.62, -1.42): p.torno(X * .5, y0 - .056, z, [(.034, 0), (.034, .006), (.017, .008), (.017, .024), (.008, .026), (0, .045)], 'ferro', 8, (math.pi / 2, 0, 0)); p.caixa(X, Y + .125, z, .09, .008, .09, 'ferro', .002)
    iso(p, 0, 0, .09, 1.1); p.cano([(.62, -.13, -1.12), (.45, -.2, -1.0), (.12, -.17, -.9), (.10, -.14, -2.2), (.10, -.145, -3.4)], .009, 'preto', 6); p.fim()
    p = Peca('braco_rua')  # braço de ferro com voluta; nasce no poste (x = 0) e vai para +x
    p.cano([(.06, 0, 0), (.3, 0, .16), (.62, 0, .24), (.9, 0, .2), (1.0, 0, .1), (1.0, 0, .02)], .019, 'ferro', 9); p.cano([(.06, 0, -.34), (.28, 0, -.18), (.48, 0, .02), (.6, 0, .22)], .014, 'ferro', 8)
    p.cano([(.30 + (.125 - i * .0052) * math.cos(i * .42 + 1.2), 0, -.0 + (.125 - i * .0052) * math.sin(i * .42 + 1.2)) for i in range(20)], .009, 'ferro', 6)
    for z in (0, -.34): p.caixa(.05, 0, z, .03, .10, .10, 'ferro', .004); p.torno(0, 0, z, [(.176 - .03, -.02), (.176 - .024, -.016), (.176 - .024, .016), (.176 - .03, .02)], 'ferro', 18)
    p.torno(1.0, 0, -.12, [(.20, 0), (.205, .004), (.15, .06), (.07, .105), (.035, .12), (.03, .15), (0, .155)], 'zinco', 22); p.torno(1.0, 0, -.12, [(.192, .002), (.14, .056), (.06, .10), (0, .11)], 'marfim', 22); p.fim()
def tudo(g, tx, so):
    global G, TX; G = g; TX = tx
    for k, f_ in (('piano', piano), ('bar', bar), ('miudezas', miudezas), ('vaivem', porta_vaivem), ('resto', cama_banco_cela), ('postes', postes)):
        if not so or k in so: f_()
