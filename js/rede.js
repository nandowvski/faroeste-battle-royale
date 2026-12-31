// Salas por código. O anfitrião é o centro: cada convidado fala só com ele, por WebRTC; o canal do Supabase
// serve para se encontrarem e, se a conexão direta não abrir, para levar as mensagens em ritmo menor.
import { account } from './account.js';
const local = new URLSearchParams(location.search).get('rede') === 'local', ID = () => Math.random().toString(36).slice(2, 10), LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
export const MAX = 16;
function canal(nome, rec) {
  if (local) { const c = new BroadcastChannel(nome); c.onmessage = e => rec(e.data); return { ok: Promise.resolve(), env: m => c.postMessage(m), fim: () => c.close() }; }
  const cl = account.client; if (!cl) throw new Error('Servidor indisponível.'); const c = cl.channel(nome, { config: { broadcast: { self: false } } }); c.on('broadcast', { event: 'm' }, p => rec(p.payload));
  const ok = new Promise((s, n) => { const t = setTimeout(() => n(new Error('Sem conexão com o servidor.')), 9000); c.subscribe(st => { if (st === 'SUBSCRIBED') { clearTimeout(t); s(); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { clearTimeout(t); n(new Error('Sem conexão com o servidor.')); } }); }); return { ok, env: m => c.send({ type: 'broadcast', event: 'm', payload: m }), fim: () => cl.removeChannel(c) };
}
export class Rede {
  constructor(eu, ouv) { this.id = ID(); this.eu = eu; this.ouv = ouv; this.pares = new Map(); this.host = false; this.codigo = null; } // eu(): {nome,char,...}
  async criar() { this.host = true; let c = ''; for (const b of crypto.getRandomValues(new Uint8Array(5))) c += LETRAS[b % 32]; this.codigo = 'FARO-' + c; await this.abrir(); this.lista(); return this.codigo; }
  async entrar(cod) { this.codigo = cod; await this.abrir(); await new Promise((s, n) => { this.achou = s; this.recusou = m => n(new Error(m)); const t0 = Date.now(), v = () => { if (this.hostId || this.morta) return; if (Date.now() - t0 > 7000) return n(new Error('Sala não encontrada.')); this.env({ k: 'ola', p: this.eu() }); setTimeout(v, 1200); }; v(); }).catch(e => { this.sair(); throw e; }); }
  async abrir() { this.c = canal('sala:' + this.codigo, m => this.rec(m)); await this.c.ok; this.tq = setInterval(() => this.pulso(), 3000); this.saida = () => this.env({ k: 'tchau' }); addEventListener('pagehide', this.saida); }
  env(m) { this.c?.env({ ...m, de: this.id }); }
  pulso() { const t = Date.now(); if (this.host) { for (const [id, p] of this.pares) if (t - p.visto > 14000) this.perdeu(id); this.lista(); } else { this.env({ k: 'ola', p: this.eu() }); if (this.hostId && t - this.vistoH > 16000) this.acabou('A conexão com o anfitrião caiu.'); } }
  lista() { const L = [{ id: this.id, ...this.eu(), anfitriao: true }, ...[...this.pares].map(([id, p]) => ({ id, ...p.p }))]; this.jog = L; this.env({ k: 'sala', L, op: this.op, jogo: !!this.jogo }); this.ouv.sala?.(this.info()); }
  info() { return { codigo: this.codigo, anfitriao: this.host, op: this.op, jogadores: (this.jog || []).map(j => ({ nome: j.nome, voce: j.id === this.id, anfitriao: !!j.anfitriao })) }; }
  perdeu(id) { const p = this.pares.get(id); if (!p) return; p.pc?.close(); this.pares.delete(id); this.ouv.saiu?.(id); this.lista(); }
  acabou(t) { if (this.morta) return; this.sair(); this.ouv.caiu?.(t); }
  rec(m) {
    if (this.morta || m.de === this.id || (m.pa && m.pa !== this.id)) return; const t = Date.now();
    if (this.host) {
      if (m.k === 'ola') { let p = this.pares.get(m.de); if (!p) { if (this.jogo) return this.env({ k: 'nao', pa: m.de, t: 'A partida dessa sala já começou.' }); if (this.pares.size >= MAX - 1) return this.env({ k: 'nao', pa: m.de, t: 'A sala está cheia.' }); this.pares.set(m.de, p = {}); p.p = m.p; p.visto = t; this.lista(); this.ligar(m.de, p); } p.p = m.p; p.visto = t; return; }
      const p = this.pares.get(m.de); if (!p) return; p.visto = t; if (m.k === 'tchau') this.perdeu(m.de); else if (m.k === 'sdp') this.sinal(p, m, m.de); else if (m.k === 'j') this.ouv.msg?.(m.m, m.de);
    } else {
      if (m.k === 'sala') { this.hostId = m.de; this.vistoH = t; this.jog = m.L; this.op = m.op; this.achou?.(); this.ouv.sala?.(this.info()); } else if (m.k === 'nao') this.recusou?.(m.t); else if (m.de === this.hostId) { this.vistoH = t; if (m.k === 'tchau') this.acabou('O anfitrião encerrou a sala.'); else if (m.k === 'sdp') this.sinal(this.h ||= {}, m, m.de); else if (m.k === 'j') this.chegou(m.m); }
    }
  }
  chegou(m) { if (m.k === 'inicio') this.ouv.inicio?.(m.d); else this.ouv.msg?.(m, this.hostId); }
  // ---------- WebRTC ----------
  novoPC(p, id) { const pc = p.pc = new RTCPeerConnection({ iceServers: local ? [] : ICE }); pc.onicecandidate = e => e.candidate && this.env({ k: 'sdp', pa: id, c: e.candidate.toJSON() }); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { p.r = p.u = null; } }; return pc; }
  porta(p, dc, id) { p[dc.label] = dc; dc.onmessage = e => { const m = JSON.parse(e.data); if (this.host) { p.visto = Date.now(); this.ouv.msg?.(m, id); } else { this.vistoH = Date.now(); this.chegou(m); } }; dc.onclose = () => { if (p[dc.label] === dc) p[dc.label] = null; }; }
  async ligar(id, p) { try { const pc = this.novoPC(p, id); this.porta(p, pc.createDataChannel('r'), id); this.porta(p, pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }), id); await pc.setLocalDescription(await pc.createOffer()); this.env({ k: 'sdp', pa: id, s: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } }); } catch (e) { console.warn('conexão direta', e); } }
  async sinal(p, m, id) { try { if (m.s?.type === 'offer') { p.pc?.close(); const pc = this.novoPC(p, id); pc.ondatachannel = e => this.porta(p, e.channel, id); await pc.setRemoteDescription(m.s); await pc.setLocalDescription(await pc.createAnswer()); this.env({ k: 'sdp', pa: id, s: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } }); } else if (m.s) await p.pc.setRemoteDescription(m.s); else if (m.c) { if (!p.pc?.remoteDescription) (p.fila ||= []).push(m.c); else await p.pc.addIceCandidate(m.c); } if (m.s && p.fila) { for (const c of p.fila) await p.pc.addIceCandidate(c); p.fila = null; } } catch (e) { console.warn('conexão direta', e); } }
  um(p, id, m, solto) { const dc = solto ? p.u : p.r; if (dc?.readyState === 'open') { if (solto && dc.bufferedAmount > 60000) return; dc.send(JSON.stringify(m)); } else { if (solto) { const t = Date.now(); if (t - (p.ult || 0) < 220) return; p.ult = t; } this.env({ k: 'j', pa: id, m }); } }
  paraHost(m, solto) { this.um(this.h ||= {}, this.hostId, m, solto); }
  para(id, m, solto) { const p = this.pares.get(id); if (p) this.um(p, id, m, solto); }
  paraTodos(m, exceto) { for (const [id, p] of this.pares) if (id !== exceto) this.um(p, id, m); }
  direta(id) { return (this.host ? this.pares.get(id) : this.h)?.r?.readyState === 'open'; }
  comecar(cfg) { this.jogo = true; this.paraTodos({ k: 'inicio', d: cfg }); }
  sair() { if (this.morta) return; this.env({ k: 'tchau' }); this.morta = true; clearInterval(this.tq); removeEventListener('pagehide', this.saida); for (const p of this.pares.values()) p.pc?.close(); this.h?.pc?.close(); const c = this.c; setTimeout(() => c?.fim(), 400); }
}
