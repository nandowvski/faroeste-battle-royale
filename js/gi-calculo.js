// Conta da luz de uma construção, fora da linha principal: raios contra as caixas das paredes e dos móveis, com três rebatidas.
const D = 72, R = new Float32Array(D * 3); for (let i = 0; i < D; i++) { const y = 1 - (2 * i + 1) / D, r = Math.sqrt(1 - y * y), a = i * 2.39996; R[i * 3] = Math.cos(a) * r; R[i * 3 + 1] = y; R[i * 3 + 2] = Math.sin(a) * r; }
let C, nC, hN = 0;
// distância até a caixa mais perto (1e9 se nada); hN guarda a face
function raio(ox, oy, oz, dx, dy, dz, max) {
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let m = max, f = -1;
  for (let i = 0; i < nC; i += 6) { let a = (C[i] - ox) * ix, b = (C[i + 3] - ox) * ix, n = a < b ? a : b, x = a < b ? b : a, e = 0; if (x < 0) continue; a = (C[i + 1] - oy) * iy; b = (C[i + 4] - oy) * iy; let u = a < b ? a : b, v = a < b ? b : a; if (u > n) { n = u; e = 1; } if (v < x) x = v; if (n > x || x < 0) continue; a = (C[i + 2] - oz) * iz; b = (C[i + 5] - oz) * iz; u = a < b ? a : b; v = a < b ? b : a; if (u > n) { n = u; e = 2; } if (v < x) x = v; if (n > x || n < 1e-4 || n >= m) continue; m = n; f = e; }
  hN = f; return f < 0 ? 1e9 : m;
}
onmessage = ev => {
  const { m, s, n, L, chao, luz } = ev.data, [nx, ny, nz] = n, T = nx * ny * nz; C = ev.data.C; nC = C.length; const { sol, ceu, terra, dir } = luz;
  const dentro = (x, y, z) => { for (let i = 0; i < nC; i += 6) if (x > C[i] && x < C[i + 3] && y > C[i + 1] && y < C[i + 4] && z > C[i + 2] && z < C[i + 5]) return true; return false; };
  // caixas que vedam: o que o raio pegar vira cor da madeira; o chão da casa é mais claro
  const E = new Float32Array(T * 3), V = new Float32Array(T * 3), ok = new Uint8Array(T), fix = new Float32Array(T * D * 3), cel = new Int32Array(T * D).fill(-1), nor = new Int8Array(T * D);
  const P = (i, a) => m[a] + (i + .5) * s[a] / n[a];
  const lampE = new Float32Array(T * 3), lampV = new Float32Array(T * 3);
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
    const x = P(i, 0), y = P(j, 1), z = P(k, 2); if (dentro(x, y, z)) continue; ok[q] = 1;
    for (let d = 0; d < D; d++) {
      const dx = R[d * 3], dy = R[d * 3 + 1], dz = R[d * 3 + 2], o = (q * D + d) * 3; let t = raio(x, y, z, dx, dy, dz, 60), f = hN; const tc = dy < -1e-3 ? (chao - y) / dy : 1e9;
      if (t > 1e8 && tc > 60) { const h = Math.max(0, dy), c = 1.25 - .45 * h; fix[o] = ceu[0] * c; fix[o + 1] = ceu[1] * c; fix[o + 2] = ceu[2] * c; continue; }
      const solo = tc < t; if (solo) { t = tc; f = 1; } const hx = x + dx * t, hy = y + dy * t, hz = z + dz * t, nn = f === 0 ? -Math.sign(dx) : f === 1 ? -Math.sign(dy) : -Math.sign(dz), sx = f === 0 ? nn : 0, sy = f === 1 ? nn : 0, sz = f === 2 ? nn : 0;
      const al = solo ? [.60, .44, .30] : f === 1 && nn > 0 ? [.42, .33, .25] : [.40, .31, .24], nl = sx * dir[0] + sy * dir[1] + sz * dir[2]; let e = 0; if (nl > 0 && raio(hx + sx * .02, hy + sy * .02, hz + sz * .02, dir[0], dir[1], dir[2], 80) > 1e8) e = nl;
      const gx = (hx + sx * .3 - m[0]) / s[0], gy = (hy + sy * .3 - m[1]) / s[1], gz = (hz + sz * .3 - m[2]) / s[2], noInt = gx > 0 && gx < 1 && gy > 0 && gy < 1 && gz > 0 && gz < 1; const fc = noInt ? 0 : solo ? .8 : .45;
      for (let c = 0; c < 3; c++) fix[o + c] = al[c] * (sol[c] * e + ceu[c] * fc + (fc ? terra[c] * .15 : 0)); if (noInt) { cel[q * D + d] = Math.min(nx - 1, gx * nx | 0) + nx * (Math.min(ny - 1, gy * ny | 0) + ny * Math.min(nz - 1, gz * nz | 0)); nor[q * D + d] = f === 0 ? (nn > 0 ? 0 : 1) : f === 1 ? (nn > 0 ? 2 : 3) : nn > 0 ? 4 : 5; }
    }
    for (let l = 0; l < L.length; l += 4) { const ax = L[l] - x, ay = L[l + 1] - .12 - y, az = L[l + 2] - z, r = Math.hypot(ax, ay, az), g = Math.max(0, 1 - (r * r) / (L[l + 3] * L[l + 3])); if (g <= 0) continue; if (r > .3 && raio(x, y, z, ax / r, ay / r, az / r, r - .22) < 1e8) continue; const I = g * g * (1 / (1 + r * .35)) * 2.6, c = [I, I * .66, I * .34]; for (let a = 0; a < 3; a++) lampE[q * 3 + a] += c[a] * .5; const lu = I * .33; lampV[q * 3] += lu * .5 * ax / (r + .01); lampV[q * 3 + 1] += lu * .5 * ay / (r + .01); lampV[q * 3 + 2] += lu * .5 * az / (r + .01); }
  }
  const NV = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], AL = [.40, .31, .24];
  for (let b = 0; b < 4; b++) { const E2 = new Float32Array(T * 3), V2 = new Float32Array(T * 3); for (let q = 0; q < T; q++) { if (!ok[q]) continue; let r = 0, g = 0, u = 0, vx = 0, vy = 0, vz = 0; for (let d = 0; d < D; d++) { const o = (q * D + d) * 3; let a = fix[o], c = fix[o + 1], e = fix[o + 2]; const h = cel[q * D + d]; if (h >= 0 && b) { const w = NV[nor[q * D + d]], lu = E[h * 3] * .3 + E[h * 3 + 1] * .59 + E[h * 3 + 2] * .11 + 1e-6, k = Math.max(.1, 1 + 2 * (V[h * 3] * w[0] + V[h * 3 + 1] * w[1] + V[h * 3 + 2] * w[2]) / lu); a += E[h * 3] * k * AL[0]; c += E[h * 3 + 1] * k * AL[1]; e += E[h * 3 + 2] * k * AL[2]; } r += a; g += c; u += e; const l = a * .3 + c * .59 + e * .11; vx += l * R[d * 3]; vy += l * R[d * 3 + 1]; vz += l * R[d * 3 + 2]; }
      const o = q * 3; E2[o] = r / D + lampE[o]; E2[o + 1] = g / D + lampE[o + 1]; E2[o + 2] = u / D + lampE[o + 2]; V2[o] = vx / D + lampV[o]; V2[o + 1] = vy / D + lampV[o + 1]; V2[o + 2] = vz / D + lampV[o + 2]; } E.set(E2); V.set(V2); }
  // quem caiu dentro de parede ou móvel pega a média dos vizinhos
  for (let it = 0; it < 4; it++) { const n2 = ok.slice(); for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) { if (ok[q]) continue; let w = 0, a = [0, 0, 0, 0, 0, 0]; for (const [x, y, z] of NV) { const u = i + x, v = j + y, t = k + z; if (u < 0 || v < 0 || t < 0 || u >= nx || v >= ny || t >= nz) continue; const p = u + nx * (v + ny * t); if (!ok[p]) continue; w++; for (let c = 0; c < 3; c++) { a[c] += E[p * 3 + c]; a[3 + c] += V[p * 3 + c]; } } if (w) { n2[q] = 1; for (let c = 0; c < 3; c++) { E[q * 3 + c] = a[c] / w; V[q * 3 + c] = a[3 + c] / w; } } } ok.set(n2); }
  const a = new Uint8Array(T * 4), b = new Uint8Array(T * 4); for (let q = 0; q < T; q++) { const lu = E[q * 3] * .3 + E[q * 3 + 1] * .59 + E[q * 3 + 2] * .11 + 1e-6; for (let c = 0; c < 3; c++) { a[q * 4 + c] = Math.min(255, Math.sqrt(E[q * 3 + c] / 4) * 255); b[q * 4 + c] = Math.max(0, Math.min(255, (V[q * 3 + c] / lu * .5 + .5) * 255)); } a[q * 4 + 3] = b[q * 4 + 3] = 255; }
  postMessage({ m, s, n, a, b }, [a.buffer, b.buffer]);
};
