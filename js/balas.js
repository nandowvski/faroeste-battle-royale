// Bala de verdade: sai da arma com velocidade, perde força no ar, cai com a gravidade e só acerta quando chega. O rastro é desenhado no mesmo caminho.
import { THREE } from './geo.js';
import { clamp } from './util.js';
export const PESO = 9.81, VEL = { rev: 265, winchester: 390, escopeta: 330 }, FREIO = { rev: .0011, winchester: .0008, escopeta: .0045 }, ALCA = { rev: 30, winchester: 80, escopeta: 16 };
// tempo até d metros, quanto a bala cai nesse tempo, e a subida do cano que faz o tiro cruzar a mira na distância da alça
export const voo = (k, d) => (Math.exp(FREIO[k] * d) - 1) / (FREIO[k] * VEL[k]), queda = (k, d) => .5 * PESO * voo(k, d) ** 2 * (1 - FREIO[k] * d * .3), alca = k => queda(k, ALCA[k]) / ALCA[k];
// inclina a direção para cima em e radianos, mantendo o tamanho 1
export const sobe = ([x, y, z], e) => { const h = Math.hypot(x, z) || 1e-6, c = Math.cos(e), s = Math.sin(e), Y = y * c + h * s, H = (h * c - y * s) / h; return [x * H, Y, z * H]; };
const M = 560, B = 48, T = { value: 0 };
export class Balas {
  constructor(cena, W) {
    this.W = W; this.L = []; this.n = B; this.cheio = 0; const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const at = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4).setUsage(THREE.DynamicDrawUsage); q.setAttribute(n, a); return a; }; this.a = at('a'); this.b = at('b'); this.c = at('c'); q.instanceCount = M;
    // a, b: pontas do pedaço e hora em que a bala passou por elas; c: tipo (0 apagado, 1 ar, 2 bala), força, grossura, distância andada
    this.mesh = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: T, ceu: this.ceu = { value: new THREE.Color(.8, .82, .86) } }, vertexShader: `attribute vec4 a,b,c; uniform float t; varying vec2 u; varying vec3 k; varying float s;
      vec3 sopro(vec3 p,float i){ float r=i*.55; return p+vec3(1.3,.35,.5)*i*.55+vec3(sin(p.y*3.1+p.z*.9+i*2.),sin(p.x*.8+p.z*.7+i*1.7)*.6,sin(p.x*1.1+p.y*2.+i*2.3))*r*.11; }
      void main(){ u=position.xy; float h=u.y*.5+.5, i=max(0.,t-mix(a.w,b.w,h)); s=c.w+h*distance(a.xyz,b.xyz); bool ar=c.x<1.5; vec3 A=a.xyz, C=b.xyz; if(ar){ A=sopro(A,max(0.,t-a.w)); C=sopro(C,max(0.,t-b.w)); }
        vec3 p=(viewMatrix*vec4(A,1.)).xyz, q=(viewMatrix*vec4(C,1.)).xyz; if(c.x<.5||p.z>-.06&&q.z>-.06){ gl_Position=vec4(2.,2.,2.,1.); return; } if(p.z>-.06) p=mix(q,p,(-.06-q.z)/(p.z-q.z)); if(q.z>-.06) q=mix(p,q,(-.06-p.z)/(q.z-p.z));
        vec3 m=mix(p,q,h); vec2 d=normalize(q.xy/-q.z-p.xy/-p.z+1e-5); float v=ar?c.z*(1.+i*11.):c.z, px=-m.z*(ar?.0011:.0013); k=vec3(ar?c.y*pow(max(0.,1.-i/.95),1.7)*smoothstep(0.,.012,i)*min(1.,v/px*1.4+.25):c.y*min(1.,v/px+.35), c.x, i); m.xy+=vec2(-d.y,d.x)*u.x*max(v,px); gl_Position=projectionMatrix*vec4(m,1.); }`, fragmentShader: `uniform vec3 ceu; varying vec2 u; varying vec3 k; varying float s;
      float h1(float x){ return fract(sin(x*12.9898)*43758.5453); } float n1(float x){ float f=fract(x), i=floor(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
      void main(){ float e=1.-u.x*u.x; if(k.y<1.5){ float n=n1(s*.55)*.5+n1(s*1.9+7.)*.3+n1(s*6.1+u.x*1.5)*.2; gl_FragColor=vec4(ceu,k.x*e*e*smoothstep(.12+k.z*.35,.75,n+.25)); } else { float c=smoothstep(-1.,.9,u.y); gl_FragColor=vec4(mix(vec3(1.,.72,.42),vec3(2.6,2.1,1.5),c*e),k.x*c*c*e); } if(gl_FragColor.a<.003) discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; cena.add(this.mesh);
  }
  // o: olho, f: direção, k: tipo da arma, boca: de onde o rastro sai; colide(p, dir, comp) devolve { d, ... } ou null; fim(q, bala) recebe o acerto ou null
  nova({ o, f, k, boca, max = 400, colide, fim, leve = 1 }) {
    const v = VEL[k], b = { x: o.x, y: o.y, z: o.z, vx: f[0] * v, vy: f[1] * v, vz: f[2] * v, k, max, colide, fim, leve, d: 0, t: 0, dx: boca ? boca.x - o.x : 0, dy: boca ? boca.y - o.y : 0, dz: boca ? boca.z - o.z : 0 }; b.p = [b.x + b.dx, b.y + b.dy, b.z + b.dz, T.value]; this.L.push(b); return b;
  }
  tira(b) { const i = this.L.indexOf(b); if (i >= 0) this.L.splice(i, 1); }
  trecho(b, p, q) { const i = this.n, o = i * 4; this.n = i + 1 >= M ? B : i + 1; this.a.array.set(p, o); this.b.array.set(q, o); this.c.array.set([1, (b.k === 'winchester' ? .5 : b.k === 'rev' ? .4 : .2) * b.leve, b.k === 'escopeta' ? .007 : .011, b.d], o); this.mudou = true; }
  update(dt, cam, passa) {
    T.value += dt; const D = [0, 0, 0];
    for (const b of [...this.L]) {
      let resto = dt; while (resto > 1e-6) {
        const s = Math.min(resto, .02); resto -= s; b.vy -= PESO * s; const v = Math.hypot(b.vx, b.vy, b.vz), fr = Math.exp(-FREIO[b.k] * v * s); b.vx *= fr; b.vy *= fr; b.vz *= fr; const l = v * s; D[0] = b.vx / v / fr; D[1] = b.vy / v / fr; D[2] = b.vz / v / fr; const q = b.colide(b, D, Math.min(l, b.max - b.d)), n = q ? q.d : l, x0 = b.x, y0 = b.y, z0 = b.z;
        b.x += D[0] * n; b.y += D[1] * n; b.z += D[2] * n; b.d += n; b.t += s * n / l; const m = clamp(1 - b.d / 16, 0, 1), p = [b.x + b.dx * m, b.y + b.dy * m, b.z + b.dz * m, T.value - resto]; this.trecho(b, b.p, p); b.p = p; if (cam && passa && !b.minha && !b.zuniu) { const wx = cam.x - x0, wy = cam.y - y0, wz = cam.z - z0, u = clamp(wx * D[0] + wy * D[1] + wz * D[2], 0, n), e = Math.hypot(wx - D[0] * u, wy - D[1] * u, wz - D[2] * u); if (e < 2.6 && b.d > 6 && u < n) { b.zuniu = true; passa(x0 + D[0] * u, y0 + D[1] * u, z0 + D[2] * u, e); } }
        if (q || b.d >= b.max - .01 || b.t > 3) { this.tira(b); b.v = [D[0], D[1], D[2]]; b.fim?.(q, b); break; }
      }
    }
    // a bala em si: um risco curto e claro, do tamanho que o olho vê em um quadro
    for (let i = 0; i < B; i++) { const b = this.L[i], o = i * 4; if (!b) { if (i < (this.nb || 0)) this.mudou = true; this.c.array[o] = 0; continue; } const v = Math.hypot(b.vx, b.vy, b.vz), l = Math.min(b.d * .9, v * .011), m = clamp(1 - b.d / 16, 0, 1), [x, y, z] = b.p; this.b.array.set([x, y, z, 0], o); this.a.array.set([x - (b.vx / v) * l - b.dx * l / 16 * (m > 0 ? -1 : 0), y - (b.vy / v) * l - b.dy * l / 16 * (m > 0 ? -1 : 0), z - (b.vz / v) * l - b.dz * l / 16 * (m > 0 ? -1 : 0), 0], o); this.c.array.set([2, .95 * b.leve, b.k === 'escopeta' ? .006 : .012, 0], o); this.mudou = true; }
    this.nb = Math.min(B, this.L.length); if (this.mudou) { this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; this.mudou = false; }
  }
  some() { this.L.length = 0; this.c.array.fill(0); this.mudou = true; }
}
