// Lê os modelos esculpidos (assets/*.bin) e monta geometrias prontas.
import { THREE } from './geo.js'; import { NOVO } from './data.js';
const LIN = new Uint16Array(256).map((_, i) => { const c = i / 255; return Math.round((c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)) * 65535); });
export const models = new Map(); // nome -> [{g, t, n, buf...}]
export async function loadAssets(files, base = './assets/', onp) {
  await Promise.all(files.map(async f => {
    const b = await (await fetch(base + f + NOVO)).arrayBuffer(), l = new DataView(b).getUint32(0, true), o = 4 + l;
    for (const h of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l)))) {
      const A = (T, k, n) => k < 0 ? null : new T(b, o + k, n); const c8 = A(Uint8Array, h.c, h.n * 4), c = new Uint16Array(h.n * 4); for (let i = 0; i < c.length; i++) c[i] = i % 4 === 3 ? c8[i] * 257 : LIN[c8[i]];
      if (!models.has(h.m)) models.set(h.m, []); models.get(h.m).push({ g: h.g, t: h.t, n: h.n, p: A(Int16Array, h.p, h.n * 3), nr: A(Int8Array, h.nr, h.n * 4), u: h.u === undefined ? null : A(Uint16Array, h.u, h.n * 2), l: h.l || 0, f: h.f === undefined ? null : A(Uint8Array, h.f, h.n), ix: h.ix === undefined ? null : A(Uint16Array, h.ix, h.ni), e: h.e || 8000, c, si: A(Uint8Array, h.si, h.n * 4), sw: A(Uint8Array, h.sw, h.n * 4) });
    } onp?.(f);
  }));
}
// junta grupos: parts = [{m: nome, keep: g => bool, at: [x,y,z], bone, rot: Matrix4}]. Corre no meio da partida (roupa trocada), então só copia blocos prontos
const abre = g => { if (g.P) return g; const n = g.n * 3, P = g.P = new Float32Array(n), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) { const v = P[i] = g.p[i] / g.e, k = i % 3; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } g.cx = [a, b]; return g; };
export function merge(parts, skin = true) {
  const L = []; for (const p of parts) for (const g of models.get(p.m) || []) if (!p.keep || p.keep(g)) L.push([abre(g), p]);
  const n = L.reduce((a, [g]) => a + g.n, 0), IX = L.some(([g]) => g.ix) && new (n > 65535 ? Uint32Array : Uint16Array)(L.reduce((a, [g]) => a + (g.ix ? g.ix.length : g.n), 0)), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), SI = skin && new Uint8Array(n * 4), SW = skin && new Uint8Array(n * 4), U = L.some(([g]) => g.u) && new Float32Array(n * 3); let o = 0, io = 0; const v = new THREE.Vector3(), r = new THREE.Matrix3(), cx = new THREE.Box3(), c1 = new THREE.Box3();
  for (const [g, p] of L) {
    const m = p.rot, f = g.n * 3, k = o * 3; c1.min.fromArray(g.cx[0]); c1.max.fromArray(g.cx[1]); P.set(g.P, k); N.set(g.nr, o * 4); C.set(g.c, o * 4);
    if (m) { c1.applyMatrix4(m); r.setFromMatrix4(m); for (let i = 0; i < g.n; i++) { v.fromArray(g.P, i * 3).applyMatrix4(m).toArray(P, k + i * 3); v.set(g.nr[i * 4], g.nr[i * 4 + 1], g.nr[i * 4 + 2]).applyMatrix3(r).toArray(N, (o + i) * 4); } }
    if (IX) { if (g.ix) for (let i = 0; i < g.ix.length; i++) IX[io++] = g.ix[i] + o; else for (let i = 0; i < g.n; i++) IX[io++] = o + i; }
    if (p.at) { const [x, y, z] = p.at; c1.min.x += x; c1.max.x += x; c1.min.y += y; c1.max.y += y; c1.min.z += z; c1.max.z += z; for (let i = k; i < k + f; i += 3) { P[i] += x; P[i + 1] += y; P[i + 2] += z; } } cx.union(c1);
    if (g.u) for (let i = 0, j = k; i < g.n; i++, j += 3) { U[j] = g.u[i * 2] / 65535; U[j + 1] = g.u[i * 2 + 1] / 65535; U[j + 2] = g.l + (g.f ? g.f[i] / 255 * .45 : 0); } else if (U && g.f) for (let i = 0, j = k + 2; i < g.n; i++, j += 3) U[j] = g.f[i] / 255 * .45;
    if (skin) { if (p.bone !== undefined || !g.si) for (let i = o * 4, e = i + g.n * 4; i < e; i += 4) { SI[i] = p.bone || 0; SW[i] = 255; } else { SI.set(g.si, o * 4); SW.set(g.sw, o * 4); } } o += g.n;
  }
  const G = new THREE.BufferGeometry(); if (IX) G.setIndex(new THREE.BufferAttribute(IX, 1)); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  if (U) G.setAttribute('aU', new THREE.BufferAttribute(U, 3)); if (skin) { G.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true)); } G.boundingBox = cx; G.boundingSphere = cx.getBoundingSphere(new THREE.Sphere()); return G;
}
export const abreTudo = () => { for (const L of models.values()) L.forEach(abre); };
