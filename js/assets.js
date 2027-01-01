// Lê os modelos esculpidos (assets/*.bin) e monta geometrias prontas.
import { THREE } from './geo.js';
const LIN = new Uint16Array(256).map((_, i) => { const c = i / 255; return Math.round((c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)) * 65535); });
export const models = new Map(); // nome -> [{g, t, n, buf...}]
export async function loadAssets(files, base = './assets/', onp) {
  await Promise.all(files.map(async f => {
    const b = await (await fetch(base + f)).arrayBuffer(), l = new DataView(b).getUint32(0, true), o = 4 + l;
    for (const h of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l)))) {
      const A = (T, k, n) => k < 0 ? null : new T(b, o + k, n); const c8 = A(Uint8Array, h.c, h.n * 4), c = new Uint16Array(h.n * 4); for (let i = 0; i < c.length; i++) c[i] = i % 4 === 3 ? c8[i] * 257 : LIN[c8[i]];
      if (!models.has(h.m)) models.set(h.m, []); models.get(h.m).push({ g: h.g, t: h.t, n: h.n, p: A(Int16Array, h.p, h.n * 3), nr: A(Int8Array, h.nr, h.n * 4), u: h.u === undefined ? null : A(Uint16Array, h.u, h.n * 2), l: h.l || 0, f: h.f === undefined ? null : A(Uint8Array, h.f, h.n), e: h.e || 8000, c, si: A(Uint8Array, h.si, h.n * 4), sw: A(Uint8Array, h.sw, h.n * 4) });
    } onp?.(f);
  }));
}
// junta grupos: parts = [{m: nome, keep: g => bool, at: [x,y,z], bone, rot: Matrix4}]
export function merge(parts, skin = true) {
  const L = []; for (const p of parts) for (const g of models.get(p.m) || []) if (!p.keep || p.keep(g)) L.push([g, p]);
  const n = L.reduce((a, [g]) => a + g.n, 0), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), SI = skin && new Uint8Array(n * 4), SW = skin && new Uint8Array(n * 4), U = L.some(([g]) => g.u) && new Float32Array(n * 3); let o = 0; const v = new THREE.Vector3(), r = new THREE.Matrix3();
  for (const [g, p] of L) {
    const m = p.rot; if (m) r.setFromMatrix4(m); const [ax, ay, az] = p.at || [0, 0, 0];
    for (let i = 0; i < g.n; i++) { v.set(g.p[i * 3] / g.e, g.p[i * 3 + 1] / g.e, g.p[i * 3 + 2] / g.e); if (m) v.applyMatrix4(m); P[(o + i) * 3] = v.x + ax; P[(o + i) * 3 + 1] = v.y + ay; P[(o + i) * 3 + 2] = v.z + az; if (m) { v.set(g.nr[i * 4], g.nr[i * 4 + 1], g.nr[i * 4 + 2]).applyMatrix3(r); N[(o + i) * 4] = v.x; N[(o + i) * 4 + 1] = v.y; N[(o + i) * 4 + 2] = v.z; } }
    if (!m) N.set(g.nr, o * 4); C.set(g.c, o * 4); if (g.u) for (let i = 0; i < g.n; i++) { U[(o + i) * 3] = g.u[i * 2] / 65535; U[(o + i) * 3 + 1] = g.u[i * 2 + 1] / 65535; U[(o + i) * 3 + 2] = g.l + (g.f ? g.f[i] / 255 * .45 : 0); } if (skin) { if (p.bone !== undefined || !g.si) for (let i = 0; i < g.n; i++) { SI[(o + i) * 4] = p.bone || 0; SW[(o + i) * 4] = 255; } else { SI.set(g.si, o * 4); SW.set(g.sw, o * 4); } } o += g.n;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  if (U) G.setAttribute('aU', new THREE.BufferAttribute(U, 3)); if (skin) { G.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true)); } G.computeBoundingSphere(); return G;
}
