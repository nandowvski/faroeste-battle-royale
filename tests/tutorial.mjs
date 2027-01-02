// Joga o tutorial do começo ao fim, como um iniciante: demora a reagir, anda até cada lugar e usa as teclas configuradas. Uso: node tests/jogo.mjs tests/tutorial.mjs /tmp/s
export default async ({ nova, foto }) => {
  const q = process.env, p = await nova(q.PROG ? '&prog' : '', +(q.W || 960), +(q.H || 540)); p.setDefaultTimeout(0);
  if (q.MENU) { await p.evaluate(() => { J.account.convidado = true; J.menu.show('menu'); }); await p.waitForTimeout(1500); await foto(p, 'menu'); await p.evaluate(() => J.menu.show('tutorial')); await p.waitForTimeout(2500); await foto(p, 'teclas'); }
  await p.evaluate(tr => {
    Object.assign(J, { troca: tr }); }, q.TROCA || '');
  await p.evaluate(async () => { const { settings } = await import('./js/settings.js'); if (J.troca) Object.assign(settings.teclas, { espora: 'KeyX', empinar: 'KeyB', mapa: 'KeyL' }); document.querySelector('[data-a=treinar]')?.click(); if (!globalThis.T?.jogo) { J.menu.show('tutorial'); document.querySelector('[data-a=treinar]')?.click(); } });
  await p.evaluate(reage => {
    const { jogo: j, jg, tut, settings } = T, K = settings.teclas, eu = jogo => T.jogo.eu; let n = -2, t = 0, mem = {}; const log = globalThis.LOG = []; const vira = (o, y = 0) => { const a = j.eu, oy = j.olho(a), d = Math.hypot(o.x - a.x, o.z - a.z); const q = Math.atan2(-(o.x - a.x), -(o.z - a.z)), e = Math.atan2(Math.sin(q - a.yaw), Math.cos(q - a.yaw)); a.yaw += Math.max(-.14, Math.min(.14, e)); const pi = Math.atan2((o.y ?? oy) + y - oy, d); a.pitch += Math.max(-.1, Math.min(.1, pi - a.pitch)); return Math.abs(e) + Math.abs(pi - a.pitch) < .02; }, anda = (...k) => k.forEach(c => jg.k.add(K[c]));
    const pr = k => jg.ap.add(K[k]), slot = c => pr(['arma1', 'arma2', 'arma3', 'dinamite', 'cantil', 'bandagem'][jg.ordem.indexOf(c)]);
    globalThis.robo = dt => {
      if (!T.jogo) return; if (tut.n !== n) { log.push([tut.etapas[tut.n]?.id || 'fim', +tut.tempo.toFixed(1)]); n = tut.n; t = 0; mem = {}; } t += dt; jg.k.clear(); jg.bt = [0, 0, 0]; const e = tut.etapas[n], a = j.eu, o = tut.onde; if (!e || t < reage) return; const d = o ? Math.hypot(o.x - a.x, o.z - a.z) : 0, u = t - dt < reage; mem.c = (mem.c || 0) - dt; const clica = () => { if (mem.c <= 0) { jg.clq[0] = 1; jg.bt[0] = 1; mem.c = .8; } };
      if (jg.visto && 0) console.log(1);
      switch (e.id) {
        case 'anda': if (a.z - 857 > -870 + 857 + 11) vira({ x: -556 - 15, z: -870 + 8 }); else vira(tut.tr); anda('frente'); break;
        case 'corre': { const c = { x: -556 - 1, z: -870 }; vira(c); anda('frente', 'correr'); if (a.x < -560.2 && a.x > -562.3) pr('pular'); break; }
        case 'pega': { const f = o; vira(f); if (d > 1.9) anda('frente', 'correr'); else if (mem.c <= 0) { pr('usar'); mem.c = .5; } break; }
        case 'atira': if (o && vira(o)) clica(); break;
        case 'recarrega': if (u) pr('recarregar'); break;
        case 'faca': if (mem.c <= 0) { if (a.act?.k === 'faca') clica(); else if (!a.act) { pr('faca'); mem.c = .5; } } break;
        case 'bino': if (mem.c <= 0) { if (a.act?.k === 'bino') { if (tut.feito) clica(); } else if (!a.act && !tut.feito) { pr('binoculo'); mem.c = .6; } } break;
        case 'dinamite': { const w = { x: -556 + 39, z: -871 }; if (mem.joga && (mem.joga += dt) > 6) mem = {}; if (mem.joga) { if (mem.joga < 2) break; vira({ x: a.x - 10, z: a.z }); if (Math.hypot(w.x - a.x, w.z - a.z) < 17.5) anda('frente', 'correr'); break; } if (Math.hypot(w.x - a.x, w.z - a.z) > 23) { vira(w); anda('frente', 'correr'); } else if (a.act?.k === 'segura') { if (vira({ ...w, y: a.y + 1.6 + (+T.pit || 1.5) })) { clica(); mem.joga = 1; } } else if (!a.act || a.act.k === 'faca') slot(3); break; }
        case 'cura': if (u || t > 4 && !a.act) slot(5); break;
        case 'cantil': if (u || t > 4 && !a.act) slot(4); break;
        case 'mapa': if (u) pr('mapa'); break;
        case 'marca': { const P = tut.papel, al = { x: -556 + 60, z: -870 + 36 }, m = P.mundo(), dx = al.x - m.x, dz = al.z - m.z, L = Math.hypot(dx, dz); if (L > 8) { P.mover(Math.sign(dx) * Math.min(9, Math.abs(dx)), Math.sign(dz) * Math.min(9, Math.abs(dz))); } else jg.clq[2] = 1; break; }
        case 'ping': if (jg.abreMapa) { if (u) pr('mapa'); } else if (o) { vira(o); anda('frente', 'correr'); } break;
        case 'alimenta': case 'escova': vira(o); if (d > 2.6) anda('frente'); else if (mem.c <= 0 && !a.act) { pr(e.id === 'escova' ? 'escovar' : 'alimentar'); mem.c = 1; } break;
        case 'monta': vira(o); if (d > 2) anda('frente'); else if (mem.c <= 0) { pr('usar'); mem.c = .6; } break;
        case 'espora': if (o) vira(o); anda('frente', 'correr'); if (t > reage + 1.5 && !tut.feito) pr('espora'); break;
        case 'empina': if (Math.abs(tut.h.vel) > 1.1) anda('tras'); else if (mem.c <= 0 && !tut.feito) { pr('empinar'); mem.c = 1; } break;
        case 'cavtiro': if (o) { const q = vira(o); if (d > 24) anda('frente', 'correr'); else if (d > 12) anda('frente'); if (q && d < 34) clica(); } break;
      }
    };
    globalThis.ate = (cond, max = 30) => { const R = J.R, r = R.render; R.render = () => { }; const f = new Function('tut', 'jg', 'j', 'return ' + cond); let s = 0, mx = 0; for (; s < max && T.jogo && !f(tut, jg, j); s += 1 / 30) { robo(1 / 30); const a = performance.now(); J.passo(1 / 30); mx = Math.max(mx, performance.now() - a); } R.render = r; return [+s.toFixed(1), +mx.toFixed(0), T.jogo ? tut.etapas[tut.n]?.id || 'fim' : 'acabou']; };
  }, +(q.REAGE || 1.6));
  if (q.PULA) await p.evaluate(async n => { const { P, lugar } = await import('./js/treino.js'); ate('tut.n===0', 20); const { tut, jg, jogo: j } = T, a = j.eu, poe = (o, x, z) => { const q = lugar(x, z); o.x = q.x; o.z = q.z; o.y = j.W.height(q.x, q.z); }, w = { id: 'winchester', p: 8 }; jg.inv.armas[1] = w; jg.inv.res.win = 24; jg.sacar(1); tut.guia.segue = true; if (n < 11) { poe(a, 10, 0); poe(tut.tr, 12, 3); poe(tut.pp, 9, 5); } else { poe(a, 57, 34); poe(tut.pp, 65, 35); poe(tut.tr, 64, 36); j.avisar('monta', { i: tut.tr.id, h: tut.pp.id, g: 0 }); if (n > 11) j.avisar('monta', { i: a.id, h: tut.h.id, g: 0 }); } tut.campo.garrafas.forEach(q => { q.ok = true; q.m.visible = false; }); tut.cine(false); tut.vai(n); }, +q.PULA);
  const ate = (c, m) => p.evaluate(([c, m]) => ate(c, m), [c, m]), tira = async n => { await p.evaluate(() => { J.R.shadowMap.needsUpdate = true; for (let i = 0; i < 6; i++) { J.R.shadowMap.needsUpdate = true; J.passo(i < 4 ? .03 : .001); } }); await foto(p, 't/' + n); };
  await p.waitForTimeout(q.PROG ? 9000 : 300); await p.evaluate(() => J.diag?.zera?.());
  const F = (q.FOTOS || 'oi,anda,corre,pega,atira,recarrega,faca,dinamite,boom,cura,cantil,bino,mapa,marca,ping,alimenta,escova,monta,espora,empina,cavtiro,fim,fim2').split(','), id = k => tutId(k); const tutId = k => `tut.etapas[tut.n]?.id==='${k}'`;
  const L = { oi: [tutId('anda') + '&&tut.te>1.2'], anda: [tutId('anda') + '&&tut.te>4.3'], corre: [tutId('corre') + '&&tut.te>2.1'], pega: [tutId('pega') + '&&tut.te>1.9'], atira: [tutId('atira') + '&&tut.te>1.4'], recarrega: [tutId('recarrega') + '&&tut.te>1.4'], faca: [tutId('faca') + '&&tut.te>1.9'], bino: [tutId('bino') + '&&tut.te>2.6'], dinamite: [tutId('dinamite') + "&&j.eu.act?.k==='segura'"], boom: [tutId('cura') + '&&tut.te>.1'], cura: [tutId('cura') + '&&tut.te>3'], cantil: [tutId('cantil') + '&&tut.te>2.6'], mapa: [tutId('mapa') + '&&tut.te>1.5'], marca: [tutId('marca') + '&&tut.te>1.7'], ping: [tutId('ping') + '&&tut.te>3.5'], alimenta: [tutId('alimenta') + '&&tut.te>1.5'], escova: [tutId('escova') + "&&j.eu.act?.k==='escova'&&j.eu.act.t>1"], monta: [tutId('monta') + '&&tut.te>1.5'], espora: [tutId('espora') + '&&tut.te>4'], empina: [tutId('empina') + "&&j.eu.act?.k==='empina'&&tut.te>1"], cavtiro: [tutId('cavtiro') + '&&tut.te>3.4'], fim: ['tut.fimT>2.6'], fim2: ['tut.fimT>4.9'] };
  for (const k of F) { const r = await ate(L[k][0], 60); console.log(k, JSON.stringify(r)); if (r[2] === 'acabou') break; await tira(k); if (r[0] >= 59.9) { console.log('PRESO', await p.evaluate(() => JSON.stringify({ x: T.jogo.eu.x + 556, z: T.jogo.eu.z + 870, y: T.jogo.eu.y, yaw: T.jogo.eu.yaw, pitch: T.jogo.eu.pitch, act: T.jogo.eu.act, onde: T.tut.onde && [T.tut.onde.x + 556, T.tut.onde.z + 870, T.tut.onde.y] }))); break; } }
  console.log(JSON.stringify(await ate('false', 8)), JSON.stringify(await p.evaluate(() => LOG))); await p.waitForTimeout(1200); await foto(p, 't/acabou'); console.log('tela', await p.evaluate(() => J.menu.tela())); await p.close();
};
