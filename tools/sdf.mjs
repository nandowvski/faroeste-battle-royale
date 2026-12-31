import { createHash } from 'crypto';
// Escultura por campos de distância (SDF): modela com formas suaves, extrai a malha, simplifica
// e grava cor pintada + oclusão nos vértices. Roda só na oficina, o jogo carrega o resultado pronto.
import { createRequire } from 'module';
const { MeshoptSimplifier: MS } = await import(createRequire('/tmp/npm/').resolve('meshoptimizer')); await MS.ready;
export const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k), clamp = (v, a, b) => v < a ? a : v > b ? b : v, st = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
// ---- formas ----
export const ball = (cx, cy, cz, r) => (x, y, z) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const ell = (cx, cy, cz, a, b, c, rx = 0) => { const co = Math.cos(rx), s = Math.sin(rx); return (x, y, z) => { x -= cx; y -= cy; z -= cz; const Y = y * co + z * s, Z = z * co - y * s; const k0 = Math.hypot(x / a, Y / b, Z / c), k1 = Math.hypot(x / (a * a), Y / (b * b), Z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }; };
export const cone = (ax, ay, az, ra, bx, by, bz, rb, sx = 1) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz; return (x, y, z) => { const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l2, 0, 1); return Math.hypot((x - ax - dx * t) * sx, y - ay - dy * t, z - az - dz * t) - mix(ra, rb, t); }; };
export const box = (cx, cy, cz, hx, hy, hz, r = 0, rx = 0, ry = 0, rz = 0) => { const cX = Math.cos(-rx), sX = Math.sin(-rx), cY = Math.cos(-ry), sY = Math.sin(-ry), cZ = Math.cos(-rz), sZ = Math.sin(-rz); return (x, y, z) => { x -= cx; y -= cy; z -= cz; let t = x * cY + z * sY; z = -x * sY + z * cY; x = t; t = y * cX - z * sX; z = y * sX + z * cX; y = t; t = x * cZ - y * sZ; y = x * sZ + y * cZ; x = t; const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; }; };
export const cyl = (cx, y0, y1, cz, r, e = 0, rz = r) => (x, y, z) => { const a = Math.hypot((x - cx) / r, (z - cz) / rz), d = (a - 1) * Math.min(r, rz) + e, h = Math.max(y0 - y, y - y1) + e; return Math.hypot(Math.max(d, 0), Math.max(h, 0)) + Math.min(Math.max(d, h), 0) - e; };
export const U = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const sub = (k, a, ...f) => (x, y, z) => { let d = a(x, y, z); for (const g of f) d = smax(d, -g(x, y, z), k); return d; };
export const and = (k, a, ...f) => (x, y, z) => { let d = a(x, y, z); for (const g of f) d = smax(d, g(x, y, z), k); return d; };
export const off = (a, r) => (x, y, z) => a(x, y, z) - r;
export const mir = f => (x, y, z) => f(Math.abs(x), y, z);
export const chain = (pts, k = .01) => U(k, ...pts.slice(1).map((p, i) => cone(...pts[i], ...p)));
const H = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const L = (q, r) => mix(H(i, j + q, k + r), H(i + 1, j + q, k + r), a); return mix(mix(L(0, 0), L(1, 0), b), mix(L(0, 1), L(1, 1), b), c); };
export const fold = (f, amp, fx, fy, fz, mask) => (x, y, z) => { const m = mask ? mask(x, y, z) : 1; const d = f(x, y, z); if (m <= 0 || d > .05) return d; const n = noise(x * fx + 5, y * fy + 5, z * fz + 5); return d + (Math.abs(n - .5) * 2 - .5) * amp * m; };
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const grad = (f, x, y, z, e = .0015) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
// ---- malha: surface nets em blocos ----
export function mesh(f, b, h) {
  const n = [0, 1, 2].map(i => Math.ceil((b[i + 3] - b[i]) / h) + 1), [X, Y, Z] = n, D = new Float32Array(X * Y * Z).fill(1), id = (i, j, k) => i + X * (j + Y * k), S = 8;
  for (let k = 0; k < Z; k += S) for (let j = 0; j < Y; j += S) for (let i = 0; i < X; i += S) {
    const c = f(b[0] + (i + S / 2) * h, b[1] + (j + S / 2) * h, b[2] + (k + S / 2) * h), far = Math.abs(c) > S * h * 1.35;
    for (let q = k; q < Math.min(Z, k + S); q++) for (let r = j; r < Math.min(Y, j + S); r++) for (let s = i; s < Math.min(X, i + S); s++) D[id(s, r, q)] = far ? c : f(b[0] + s * h, b[1] + r * h, b[2] + q * h);
  }
  const vi = new Int32Array(X * Y * Z).fill(-1), P = [], T = [];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let m = 0, c = 0, sx = 0, sy = 0, sz = 0; const v = [];
    for (let q = 0; q < 8; q++) { const d = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(d); if (d < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (const [p, q] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if ((v[p] < 0) !== (v[q] < 0)) { const t = v[p] / (v[p] - v[q]); sx += mix(p & 1, q & 1, t); sy += mix(p >> 1 & 1, q >> 1 & 1, t); sz += mix(p >> 2, q >> 2, t); c++; }
    let x = b[0] + (i + sx / c) * h, y = b[1] + (j + sy / c) * h, z = b[2] + (k + sz / c) * h; for (let it = 0; it < 2; it++) { const d = f(x, y, z); if (Math.abs(d) < h) { const g = grad(f, x, y, z); x -= g[0] * d * .8; y -= g[1] * d * .8; z -= g[2] * d * .8; } }
    vi[id(i, j, k)] = P.length / 3; P.push(x, y, z);
  }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? T.push(a, b, c, a, c, d) : T.push(a, c, b, a, d, c); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const s = D[id(i, j, k)] < 0; if (s !== D[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], s);
    if (s !== D[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], s); if (s !== D[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], s);
  }
  return { P: new Float32Array(P), T: new Uint32Array(T) };
}
// limites automáticos
export function bounds(f, box, h = .02) { let a = [9, 9, 9], c = [-9, -9, -9]; for (let x = box[0]; x < box[3]; x += h) for (let y = box[1]; y < box[4]; y += h) for (let z = box[2]; z < box[5]; z += h) if (f(x, y, z) < h * .9) { const p = [x, y, z]; for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); c[i] = Math.max(c[i], p[i]); } } return [...a.map(v => v - h * 1.6), ...c.map(v => v + h * 1.6)]; }
// g: { n, f, col, tris, h, w, facet, tag }  -> triângulos com normal, cor (sRGB) e pesos
export function bake(groups, box, lod = 1) {
  const all = (x, y, z) => { let d = 1; for (const g of groups) { const B = g.bb; if (x < B[0] - .1 || y < B[1] - .1 || z < B[2] - .1 || x > B[3] + .1 || y > B[4] + .1 || z > B[5] + .1) continue; const q = Math.max(g.f(x, y, z), Math.hypot(Math.max(B[0] - x, 0, x - B[3]), Math.max(B[1] - y, 0, y - B[4]), Math.max(B[2] - z, 0, z - B[5]))); if (q < d) d = q; } return d; };
  for (const g of groups) { g.bb ||= bounds(g.f, g.box || box, g.bh || .02); g.m ||= mesh(g.f, g.bb, g.h || .006); }
  return groups.map((g, gi) => {
    const { P, T } = g.m; let I = T; const tgt = Math.round(g.tris * lod) * 3; if (T.length > tgt) I = MS.simplify(T, P, 3, tgt, .2, [])[0];
    const out = { n: g.n, tag: g.tag || '', k: g.k ?? g.col?.k ?? 0, p: [], nr: [], c: [], w: [] }, vc = new Map();
    const vert = i => { let v = vc.get(i); if (v) return v; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], n = grad(g.f, x, y, z, .004); let ao = 1; for (const [h, k] of [[.012, .3], [.035, .35], [.08, .35]]) ao -= k * clamp(1 - all(x + n[0] * h, y + n[1] * h, z + n[2] * h) / h, 0, 1); const e = .014, cv = (g.f(x + n[0] * 0 + e, y, z) + g.f(x - e, y, z) + g.f(x, y + e, z) + g.f(x, y - e, z) + g.f(x, y, z + e) + g.f(x, y, z - e)) / (6 * e); let c = typeof g.col === 'function' ? g.col(x, y, z, n) : g.col; c = Array.isArray(c) ? c : hex(c); const k = clamp(mix(.5, 1.0, ao), .3, 1) * (1 + clamp(cv * .5, -.12, .2)) * mix(.92, 1.04, n[1] * .5 + .5), wm = 1 - ao; v = { p: [x, y, z], n, c: [c[0] * k * (1 + wm * .05), c[1] * k, c[2] * k * (1 - wm * .06)], w: g.w ? g.w(x, y, z) : [[0, 1]], hid: false }; let hd = 1; for (const o of groups) if (o !== g && !o.thin) { const B = o.bb; if (x > B[0] && y > B[1] && z > B[2] && x < B[3] && y < B[4] && z < B[5]) hd = Math.min(hd, o.f(x, y, z)); } v.hid = hd < -(g.keep ? 9 : .009); vc.set(i, v); return v; };
    const fc = g.facet ?? .45, R = (() => { let s = gi * 77 + 5; return () => (s = Math.imul(s, 16807) & 0x7fffffff) / 0x7fffffff; })();
    for (let i = 0; i < I.length; i += 3) {
      const a = vert(I[i]), b = vert(I[i + 1]), c = vert(I[i + 2]); if (a.hid && b.hid && c.hid) continue; const u = [0, 1, 2].map(k => b.p[k] - a.p[k]), v = [0, 1, 2].map(k => c.p[k] - a.p[k]); let F = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...F); if (l < 1e-12) continue; F = F.map(q => q / l); const k = 1 + (R() - .5) * (g.jit ?? .05);
      for (const q of [a, b, c]) { let n = [0, 1, 2].map(i => mix(q.n[i], F[i], fc)); const m = Math.hypot(...n) || 1; out.p.push(...q.p); out.nr.push(...n.map(t => t / m)); out.c.push(...q.c.map(t => clamp(t * k, 0, 1))); out.w.push(q.w); }
    } return out;
  });
}
// ---- arquivo: cabeçalho JSON + blocos binários ----
export function pack(models) {
  const head = [], bufs = []; let o = 0; const ja = new Map(), add = b => { const h = createHash('md5').update(b).digest('hex') + b.byteLength; if (ja.has(h)) return ja.get(h); ja.set(h, o); const p = (4 - b.byteLength % 4) % 4, r = o; bufs.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength), Buffer.alloc(p)); o += b.byteLength + p; return r; };
  for (const [name, gs] of Object.entries(models)) for (const g of gs) { const n = g.p.length / 3; if (!n) continue; const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); let sk = false; g.w.forEach((w, i) => { w = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4); const s = w.reduce((a, q) => a + q[1], 0) || 1; let r = 255; w.forEach((q, j) => { const v = j === w.length - 1 ? r : Math.round(q[1] / s * 255); r -= v; si[i * 4 + j] = q[0]; sw[i * 4 + j] = Math.max(0, v); if (q[0]) sk = true; }); });
    head.push({ m: name, g: g.n, t: g.tag, n, p: add(new Int16Array(g.p.map(v => Math.round(v * 8000)))), nr: add(new Int8Array(g.nr.flatMap((v, i) => i % 3 === 2 ? [Math.round(v * 127), 0] : [Math.round(v * 127)]))), c: add(new Uint8Array(g.c.flatMap((v, i) => i % 3 === 2 ? [Math.round(v * 255), 255 - (g.k || 0) * 20] : [Math.round(v * 255)]))), si: sk ? add(si) : -1, sw: sk ? add(sw) : -1 }); }
  let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(j.length); return Buffer.concat([l, j, ...bufs]);
}
