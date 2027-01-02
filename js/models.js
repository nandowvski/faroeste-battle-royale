// Montagem dos modelos esculpidos: personagem + chapéu + jaqueta + acessórios, armas, itens e cavalos.
import { THREE } from './geo.js';
import { merge, models } from './assets.js';
import { CHAROSSO, SOMBRAOSSO } from './render.js';
import { WEAPONS } from './data.js';
import { HB, INV, ROSTO } from './esqueleto.js'; ROSTO.vendedor = { ...ROSTO.jaqueta, chapeu: [0, 1.776, -.062] }; ROSTO.dorminhoco = ROSTO.cowboy; /* o mascate e o homem que ronca no cabaré: tools/vendedor.py e tools/dorminhoco.py */ export { HB, ROSTO };
export const QB = [[-1, 0, 1.2, 0], [0, 0, .18, -.52], [1, 0, .56, -.42], [0, 0, .17, .76], [0, .168, -.12, -.5], [4, 0, -.54, 0], [5, 0, -.34, 0], [0, -.168, -.12, -.5], [7, 0, -.54, 0], [8, 0, -.34, 0], [0, .17, -.06, .52], [10, 0, -.56, .052], [11, 0, -.38, .04], [0, -.17, -.06, .52], [13, 0, -.56, .052], [14, 0, -.38, .04], [2, 0, -.288, -.245], [2, 0, -.329, -.422], [2, .0866, .0792, -.0432], [2, -.0866, .0792, -.0432], [3, 0, -.1, .13], [20, 0, -.33, .04], [1, 0, .42, -.05], [-1, 0, 0, 0], [0, 0, .442, -.262]]; // 16 queixo, 17 beiço, 18-19 orelhas, 20-21 cauda, 22 crina, 23 vento (não é osso: leva a direção do vento até os fios), 24 ponta das rédeas
export const MODEL_FILES = ['p_cowboy.bin', 'p_xerife.bin', 'p_foradalei.bin', 'p_cowgirl.bin', 'p_jaqueta.bin', 'p_vendedor.bin', 'p_dorminhoco.bin', 'p_roupas.bin', 'cavalos.bin', 'itens.bin', 'petrechos.bin', 'armas.bin', 'maos.bin'];
export const COATS = { baio: 'Baio', preto: 'Preto', branco: 'Branco', pampa: 'Pampa' };
// o corpo é montado de braços abertos: o inverso dos ossos vem pronto do modelo, um para homem e um para mulher
const MI = {}; export const inversos = id => MI[id] ||= INV[(ROSTO[id] || ROSTO.cowboy).inv].map(m => new THREE.Matrix4().fromArray(m));
const cache = new Map(), memo = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, g = f()); return g; };
const roupas = new Map(); let vez = 0; // combinações de roupa: as que ninguém veste há tempo saem da memória
export function usaRoupa(g, n) { const r = roupas.get(g); if (r) { r.n += n; r.v = ++vez; } }
const ARMS = new Set(['manga', 'dobra', 'punho', 'bracos', 'luvas']);
export function charGeo(id, hat, jacket = '', fp = false, gear = '', lod = 0) {
  hat = hat && hat.replace(/-\d$/, '');
  const l = lod ? '_1' : '', ch = `c${id}|${hat}|${jacket}|${fp}|${gear}|${lod}`, tem = cache.get(ch); if (tem) { roupas.get(tem).v = ++vez; return tem; } if (roupas.size > 260) { const L = [...roupas].filter(x => !x[1].n).sort((a, b) => a[1].v - b[1].v).slice(0, 60); for (const [g, r] of L) { roupas.delete(g); cache.delete(r.ch); g.dispose(); } }
  const nova = memo(ch, () => {
    const keep = g => { if (fp) return ARMS.has(g.g) && !(jacket && (g.g === 'manga' || g.g === 'dobra')); if (g.t === 'bandoleira' && !gear.includes('b') && id !== 'foradalei') return false; if (jacket && (g.t === 'casaco' || g.t === 'gola' || g.g === 'manga' || g.g === 'dobra')) return false; return true; };
    const P = [{ m: id + l, keep }]; if (jacket) P.push({ m: 'jq_' + jacket + (ROSTO[id].inv === 'f' ? '_f' : '') + l, keep: g => !fp || g.g === 'manga' }); if (hat && !fp) P.push({ m: 'hat_' + hat + l, at: ROSTO[id].chapeu, bone: 3 }); return merge(P);
  }); roupas.set(nova, { n: 0, v: ++vez, ch }); return nova;
}
export const horseGeo = (id, lod = 0) => memo('h' + id + lod, () => {
  if (id === 'fogo' || id === 'raio' || id === 'gelo' || id === 'agua') return horseGeo('fantasma', lod);
  if (id !== 'fantasma') return merge([{ m: 'cav_' + id + (lod ? '_1' : '') }]); // o fantasma é o preto sem crina, sem cauda e sem olhos (no lugar deles vai fogo: js/fogo.js), pintado de preto fosco
  const g = merge([{ m: 'cav_preto' + (lod ? '_1' : ''), keep: q => !['crina', 'cauda', 'olhos'].includes(q.g) }]), c = g.attributes.color; for (let i = 0; i < c.count; i++) { const m = .2126 * c.array[i * 4] + .7152 * c.array[i * 4 + 1] + .0722 * c.array[i * 4 + 2]; for (let k = 0; k < 3; k++) c.array[i * 4 + k] = m * .055 + 60; } return g;
});
const comPele = (m, s) => s && models.has(m + '_' + s) ? m + '_' + s : m;
export const weaponName = (id, skin) => { const w = WEAPONS[id]; return w.type === 'escopeta' ? (w.rare ? 'escopeta_rara' : comPele('escopeta', skin)) : w.type === 'rev' ? 'rev_' + (w.skin || skin || 'cano_longo') : w.rare ? 'winchester_rara' : comPele('winchester', skin); };
export const itemGeo = (id, lod = 0) => memo('i' + id + lod, () => merge([{ m: id + (lod && models.has(id + '_1') ? '_1' : ''), keep: g => g.t !== 'mao' }], false));
// arma com peças que se mexem: [pai, x, y, z do eixo]. As mesmas posições de tools/itens.mjs
const CAM = [0, 1, 2, 3, 4, 5].map(i => { const t = (i + 1) / 3 * Math.PI; return [2, Math.cos(t) * .01655, Math.sin(t) * .01655, .0314]; });
export const PECAS = {
  rev: [[-1, 0, 0, 0], [0, -.008, .0185, -.08], [1, .008, .0265, 0], [2, 0, 0, 0], [0, 0, .0267, -.0219], [0, 0, .0087, -.0552], ...CAM, [0, 0, 0, 0]], // 1 berço, 2 tambor, 3 vareta, 4 cão, 5 gatilho, 6-11 cápsulas, 12 cartucho da mão
  winchester: [[-1, 0, 0, 0], [0, 0, .006, -.122], [0, 0, .0335, -.0415], [0, 0, .0612, -.08], [0, 0, .0150, -.046], [0, .0085, .037, -.062], [0, 0, 0, 0], [0, 0, 0, 0]], // 1 alavanca, 2 cão, 3 ferrolho, 4 gatilho, 5 portinhola, 6 cartucho da mão, 7 cápsula que salta
  escopeta: [[-1, 0, 0, 0], [0, 0, .0215, -.064], [0, -.0232, .05, .0], [0, .0232, .05, .0], [0, 0, .075, -.01], [0, 0, .01, -.006], [1, -.0142, .0365, .0143], [1, .0142, .0365, .0143], [0, 0, 0, 0]], // 1 canos, 2-3 cães, 4 chave, 5 gatilhos, 6-7 cartuchos, 8 cartucho da mão
};
export const weaponViva = (id, skin) => memo('v' + weaponName(id, skin), () => merge([{ m: weaponName(id, skin) }]));
export const weaponGeo = (id, skin, lod = 0) => itemGeo(weaponName(id, skin), lod);
export const hatGeo = i => { const id = i.replace(/-\d$/, ''); return memo('ht' + id, () => merge([{ m: 'hat_' + id }], false)); };
// jaqueta aberta, como no cabide (fotos da loja e do inventário)
export const jaqGeo = i => { const id = i.split('-')[0]; return memo('jq' + id, () => merge([{ m: 'jq_' + id }], false)); };
export const muzzle = { rev: [0, .0615, -.36], winchester: [0, .06, -.74], escopeta: [0, .06, -.63] };
export function skeleton(def) {
  const bones = def.map(([p, x, y, z]) => { const b = new THREE.Bone(); b.position.set(x, y, z); return b; }); def.forEach(([p], i) => { if (p >= 0) bones[p].add(bones[i]); });
  bones[0].updateMatrixWorld(true); return { bones, inv: bones.map(b => b.matrixWorld.clone().invert()) };
}
export function skinned(geo, def, mat = CHAROSSO, sombra = SOMBRAOSSO, inv) { const s = skeleton(def); if (inv) s.inv = inv; const m = new THREE.SkinnedMesh(geo, mat); m.add(s.bones[0]); m.bind(new THREE.Skeleton(s.bones, s.inv), new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = sombra; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); return m; }
