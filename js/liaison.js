// Relie l'écran de TV et le téléphone, sans serveur à nous.
// Les deux se trouvent grâce à un secret contenu dans le QR code. Des relais publics portent les premiers messages, chiffrés avec ce secret,
// puis les appareils passent en direct (WebRTC) quand c'est possible. Sinon, tout continue par les relais.
export const SITE = 'https://feezy27.github.io/le-grand-rucher/';
export const RELAIS = window.RELAIS_ESSAI || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const GLACE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
const enc = new TextEncoder(), dec = new TextDecoder(), MORCEAU = 11000, horloge = () => performance.now();
export const hasard = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x & 31]).join('');

// ---------- Un relais : juste ce qu'il faut du protocole MQTT 3.1.1 ----------
const mot = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function paquet(type, corps) { const l = []; let n = corps.length; do { let o = n % 128; n = n / 128 | 0; if (n) o |= 128; l.push(o); } while (n); const p = new Uint8Array(1 + l.length + corps.length); p[0] = type; p.set(l, 1); p.set(corps, 1 + l.length); return p; }
class Relais {
  constructor(url, ecoute, recu, pret) { Object.assign(this, { url, ecoute, recu, pret, ok: false, attente: 1000, tampon: new Uint8Array(0) }); this.ouvrir(); }
  ouvrir() {
    clearTimeout(this.t); this.ok = false; this.tampon = new Uint8Array(0); let w; try { w = this.w = new WebSocket(this.url, 'mqtt'); } catch { return; } w.binaryType = 'arraybuffer';
    this.t = setTimeout(() => { if (!this.ok) w.close(); this.refaire(w); }, 9000);
    w.onopen = () => w.send(paquet(0x10, [...mot('MQTT'), 4, 2, 0, 40, ...mot('lgr' + hasard(14))]));
    w.onmessage = ev => { if (w === this.w) this.lire(new Uint8Array(ev.data)); }; w.onclose = w.onerror = () => this.refaire(w);
  }
  refaire(w) { if (w !== this.w || this.fini || this.ok && w.readyState < 2) return; this.ok = false; clearTimeout(this.t); clearInterval(this.p); this.w = null; this.t = setTimeout(() => this.ouvrir(), this.attente); this.attente = Math.min(20000, this.attente * 1.7); }
  lire(d) {
    const b = new Uint8Array(this.tampon.length + d.length); b.set(this.tampon); b.set(d, this.tampon.length); let i = 0;
    for (;;) {
      let k = i + 1, n = 0, m = 1, o; do { if (k >= b.length) { this.tampon = b.slice(i); return; } o = b[k++]; n += (o & 127) * m; m *= 128; } while (o & 128); if (k + n > b.length) { this.tampon = b.slice(i); return; }
      const type = b[i] >> 4, qos = b[i] >> 1 & 3, c = b.subarray(k, k + n); i = k + n;
      if (type === 2) { if (c[1]) { this.w.close(); return; } this.w.send(paquet(0x82, [0, 1, ...mot(this.ecoute), 0])); }
      if (type === 9) { this.ok = true; this.attente = 1000; clearInterval(this.p); this.p = setInterval(() => this.w?.readyState === 1 && this.w.send(paquet(0xc0, [])), 25000); this.pret(this); }
      if (type === 3) { const t = c[0] << 8 | c[1]; this.recu(c.slice(2 + t + (qos ? 2 : 0)), this); }
    }
  }
  publier(sujet, o) { if (!this.ok || this.w?.readyState !== 1) return; const s = mot(sujet), c = new Uint8Array(s.length + o.length); c.set(s); c.set(o, s.length); this.w.send(paquet(0x30, c)); }
  reveiller() { if (!this.ok || this.w?.readyState !== 1) { this.attente = 1000; const w = this.w; this.w = null; try { w?.close(); } catch {} this.ouvrir(); } }
  fermer() { this.fini = true; clearTimeout(this.t); clearInterval(this.p); this.w?.close(); }
}

// ---------- La liaison ----------
// role : 'tv' ou 'tel'. recu(message), etat('cherche' | 'relie' | 'coupe'), accepte(session, message) : la TV choisit son téléphone.
export class Liaison {
  constructor(secret, role, { recu, etat, bonjour }) {
    Object.assign(this, { secret, role, recu, surEtat: etat, bonjour, moi: hasard(10), pair: null, vuT: 0, vuDirect: 0, etat: 'cherche', n: 0, deja: new Map(), bouts: new Map(), relais: [], meilleur: null, essais: 0, file: Promise.resolve(), recus: Promise.resolve() }); this.demarrer();
  }
  async demarrer() {
    const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), t = Array.from((await h('salon ' + this.secret)).slice(0, 12), x => x.toString(16).padStart(2, '0')).join('');
    this.cle = await crypto.subtle.importKey('raw', await h('cle ' + this.secret), 'AES-GCM', false, ['encrypt', 'decrypt']); if (this.fini) return; const autre = this.role === 'tv' ? 'tel' : 'tv'; this.vers = `legrandrucher/${t}/${autre}`;
    this.relais = RELAIS.map(u => new Relais(u, `legrandrucher/${t}/${this.role}`, (o, r) => this.parRelais(o, r), () => { if (this.role === 'tel' && this.etat !== 'relie') this.battre(); }));
    this.bat = setInterval(() => this.battre(), 1000); this.battre();
  }
  get direct() { return this.dc?.readyState === 'open'; }
  // Chaque seconde : un signe de vie, et l'état de la liaison.
  battre() {
    const t = horloge(); if (this.dc && this.direct && t - this.vuDirect > 4500) this.raccrocher();
    if (this.pair && this.etat === 'relie' && t - this.vuT > 5000) this.passer('coupe');
    if (this.role === 'tel') { this.partout({ t: '?', ...this.bonjour() }, this.etat !== 'relie', this.etat === 'relie' ? this.pair : null); if (this.etat === 'relie' && !this.pc && t > (this.reessai || 0) && window.RTCPeerConnection) this.appeler(); } else if (this.pair) this.partout({ t: '!' }, false);
  }
  partout(m, large, a = this.pair) { this.envoyer(m, large || !this.meilleur?.ok && !this.direct, a); }
  passer(e) { if (this.etat !== e) { this.etat = e; this.surEtat(e); } }
  envoyer(m, tous, a = this.pair) {
    const s = JSON.stringify(m), id = ++this.n, k = Math.max(1, Math.ceil(s.length / MORCEAU)); for (let i = 0; i < k; i++) { const o = JSON.stringify({ d: this.moi, a, n: id, i, k, s: s.slice(i * MORCEAU, (i + 1) * MORCEAU) }); if (!tous && this.direct) { try { this.dc.send(o); continue; } catch {} } this.relayer(o, tous); }
  }
  relayer(o, tous) { this.file = this.file.then(async () => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.cle, enc.encode(o))), p = new Uint8Array(12 + c.length); p.set(iv); p.set(c, 12); const l = tous || !this.meilleur?.ok ? this.relais : [this.meilleur]; for (const r of l) r.publier(this.vers, p); }).catch(() => {}); }
  parRelais(o, r) { this.recus = this.recus.then(async () => { const c = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.slice(0, 12) }, this.cle, o.slice(12)); this.arrive(JSON.parse(dec.decode(c)), r); }).catch(() => {}); }
  arrive(p, r) {
    if (p.d === this.moi || p.a && p.a !== this.moi) return; const cle = p.d + p.n + '.' + p.i; if (this.deja.has(cle)) return; const t = horloge(); this.deja.set(cle, t); if (this.deja.size > 3000) for (const [k, v] of this.deja) if (t - v > 20000) this.deja.delete(k);
    let s = p.s; if (p.k > 1) { const b = p.d + p.n, l = this.bouts.get(b) || { t, l: [], n: 0 }; this.bouts.set(b, l); l.l[p.i] = p.s; if (++l.n < p.k) return; this.bouts.delete(b); s = l.l.join(''); for (const [k, v] of this.bouts) if (t - v.t > 30000) this.bouts.delete(k); }
    const m = JSON.parse(s);
    if (p.d !== this.pair) { // un nouveau venu : le téléphone suit la première TV qui répond, la TV garde son téléphone tant qu'il est là
      const libre = !this.pair || t - this.vuT > 5000 || this.role === 'tv' && m.t === '?' && m.qui === this.qui; if (this.role === 'tv' ? m.t !== '?' : !p.a) return; if (this.role === 'tel' && m.t === 'occupe') return this.surEtat('occupe'); if (!libre) { if (this.role === 'tv') this.envoyer({ t: 'occupe' }, true, p.d); return; }
      this.raccrocher(); this.pair = p.d; this.qui = m.qui; this.etat = 'cherche';
    }
    this.vuT = t; if (r) this.meilleur = r; else this.vuDirect = t; if (this.role === 'tv' && this.etat !== 'relie') this.partout({ t: '!' }, true);
    this.passer('relie'); if (m.t === 'offre' || m.t === 'reponse') return this.signal(m); this.recu(m);
  }
  // ---------- Passage en direct ----------
  poste() { const pc = this.pc = new RTCPeerConnection({ iceServers: window.RELAIS_ESSAI ? [] : GLACE }); pc.onconnectionstatechange = () => { if (pc === this.pc && ['failed', 'closed'].includes(pc.connectionState)) this.raccrocher(); }; return pc; }
  canal(dc) { dc.onopen = () => { this.dc = dc; this.vuDirect = horloge(); this.essais = 0; this.envoyer(this.role === 'tv' ? { t: '!' } : { t: '?', ...this.bonjour() }); }; dc.onmessage = ev => { if (dc === this.dc) this.arrive(JSON.parse(ev.data)); }; dc.onclose = () => { if (dc === this.dc) this.raccrocher(); }; }
  reunir(pc) { return new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r()); setTimeout(r, 2000); }); }
  async appeler() { this.essais++; this.reessai = horloge() + Math.min(60000, 5000 * 2 ** this.essais); const pc = this.poste(); try { this.canal(pc.createDataChannel('jeu')); await pc.setLocalDescription(await pc.createOffer()); await this.reunir(pc); if (pc === this.pc) this.envoyer({ t: 'offre', s: pc.localDescription.sdp }); setTimeout(() => { if (pc === this.pc && !this.direct) this.raccrocher(); }, 12000); } catch { this.raccrocher(); } }
  async signal(m) {
    try { if (m.t === 'offre') { if (!window.RTCPeerConnection) return; this.raccrocher(); const pc = this.poste(); pc.ondatachannel = ev => this.canal(ev.channel); await pc.setRemoteDescription({ type: 'offer', sdp: m.s }); await pc.setLocalDescription(await pc.createAnswer()); await this.reunir(pc); if (pc === this.pc) this.envoyer({ t: 'reponse', s: pc.localDescription.sdp }); }
      else if (this.pc?.signalingState === 'have-local-offer') await this.pc.setRemoteDescription({ type: 'answer', sdp: m.s }); } catch { this.raccrocher(); }
  }
  raccrocher() { const { pc, dc } = this; this.pc = this.dc = null; try { dc?.close(); } catch {} try { pc?.close(); } catch {} }
  reveiller() { for (const r of this.relais) r.reveiller(); this.battre(); }
  fermer() { this.fini = true; clearInterval(this.bat); this.raccrocher(); for (const r of this.relais) r.fermer(); }
}
