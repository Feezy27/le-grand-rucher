// Ambiance entièrement synthétisée : ruche, vent, pluie, oiseaux, cloches, et quelques notes de lames.
import { clamp } from './util.js';
export class Son {
  constructor() { this.actif = false; }
  demarrer() {
    if (this.c) { this.c.resume(); this.niveau(1); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); this.sortie = c.createGain(); this.sortie.gain.value = 0; const comp = c.createDynamicsCompressor(); this.sortie.connect(comp).connect(c.destination);
    const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let br = 0; for (let i = 0; i < n; i++) { br = br * .97 + (Math.random() * 2 - 1) * .1; d[i] = br * 1.6; }
    const blanc = c.createBuffer(1, n, c.sampleRate), w = blanc.getChannelData(0); for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    const souffle = (buf, type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.sortie); s.start(); return { g: g.gain, f: fl.frequency }; };
    this.vent = souffle(b, 'lowpass', 420, .4); this.pluie = souffle(blanc, 'bandpass', 2600, .4);
    this.ruche = c.createGain(); this.ruche.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; this.ruche.connect(lp).connect(this.sortie);
    for (const f of [208, 231, 246, 262]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .3 + Math.random() * 1.4; lg.gain.value = 7; l.connect(lg).connect(o.frequency); const g = c.createGain(); g.gain.value = .22; o.connect(g).connect(this.ruche); o.start(); l.start(); }
    const de = c.createDelay(1); de.delayTime.value = .38; const fb = c.createGain(); fb.gain.value = .36; const hp = c.createBiquadFilter(); hp.type = 'lowpass'; hp.frequency.value = 1900; this.echo = c.createGain(); this.echo.gain.value = .5; this.echo.connect(de).connect(hp).connect(fb).connect(de); hp.connect(this.sortie);
    this.niveau(1); this.tache = setInterval(() => this.battre(), 600); this.temps = 0;
  }
  niveau(v) { this.actif = v > 0; if (this.c) this.sortie.gain.setTargetAtTime(v * .55, this.c.currentTime, .4); }
  basculer() { if (this.actif) this.niveau(0); else this.demarrer(); return this.actif; }
  note(f, v = .1, t = 1.6, type = 'sine', quand = 0) { if (!this.actif) return; const c = this.c, o = c.createOscillator(), g = c.createGain(), q = c.currentTime + quand; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(v, q + .008); g.gain.exponentialRampToValueAtTime(.0001, q + t); o.connect(g); g.connect(this.sortie); g.connect(this.echo); o.start(q); o.stop(q + t + .1); }
  lame(f, v = .09, q = 0) { this.note(f, v, 1.9, 'sine', q); this.note(f * 3.01, v * .16, .5, 'sine', q); }
  oiseau() { const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime, n = 3 + Math.floor(Math.random() * 6), f = 2300 + Math.random() * 1900; g.gain.value = 0; for (let i = 0; i < n; i++) { const q = t + i * (.09 + Math.random() * .05); o.frequency.setValueAtTime(f * (1 + Math.random() * .3), q); o.frequency.exponentialRampToValueAtTime(f * (.8 + Math.random() * .5), q + .07); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(.016, q + .015); g.gain.linearRampToValueAtTime(0, q + .075); } o.connect(g).connect(this.sortie); g.connect(this.echo); o.start(t); o.stop(t + n * .15 + .2); }
  regler(e, pres) { // pres : 0 loin, 1 le nez sur la ruche
    if (!this.c) return; const t = this.c.currentTime, m = e.meteo; this.j = e.jour; this.m = m;
    this.vent.g.setTargetAtTime({ beau: .055, voile: .075, pluie: .11, orage: .18, bise: .25 }[m.regime], t, 1.2); this.vent.f.setTargetAtTime(m.regime === 'bise' ? 760 : 380, t, 1.2);
    this.pluie.g.setTargetAtTime(m.ciel === 'pluie' ? .025 : m.ciel === 'orage' ? .033 : 0, t, .8); this.ruche.gain.setTargetAtTime((.012 + .09 * pres) * clamp(.25 + m.vol), t, .4);
  }
  battre() {
    if (!this.actif || !this.m || document.hidden) return; this.temps++; const s = this.j, h = s < 60 || s > 320, beau = this.m.regime === 'beau' || this.m.regime === 'voile';
    if (beau && s > 55 && s < 215 && Math.random() < .28) this.oiseau();
    const g = h ? [220, 261.6, 293.7, 329.6, 440] : s < 172 ? [261.6, 293.7, 329.6, 392, 440, 523.3] : s < 265 ? [246.9, 293.7, 329.6, 370, 440, 493.9] : [220, 246.9, 293.7, 329.6, 392, 440];
    if (this.temps % 32 < 20 && Math.random() < .34) { const k = Math.floor(Math.random() * g.length); this.lame(g[k], .05); if (Math.random() < .3) this.lame(g[(k + 2) % g.length], .035, .3); }
    if (this.temps % 90 === 40) for (let i = 0; i < 3; i++) for (const [r, v] of [[1, .03], [2.02, .016], [2.76, .012], [.5, .02]]) this.note(392 * r, v, 3, 'sine', i * 1.3);
    if (s > 118 && s < 285 && Math.random() < .05) this.note(700 + Math.random() * 260, .018, .35, 'triangle');
  }
  // Hache, pioche, scie : un choc court et sourd, jamais strident.
  coup(k, v = 1) { if (!this.actif || v < .04) return; const [f, g, d, ty] = { bois: [150, 92, .1, 'triangle'], pierre: [620, 930, .07, 'triangle'], scie: [190, 240, .16, 'triangle'], metal: [780, 1170, .1, 'triangle'], chute: [70, 52, .38, 'triangle'] }[k] || [160, 100, .1, 'triangle'], c = this.c, q = c.currentTime; for (const [h, a] of [[f, .075], [g, .04]]) { const o = c.createOscillator(), n = c.createGain(); o.type = ty; o.frequency.setValueAtTime(h * 1.25, q); o.frequency.exponentialRampToValueAtTime(h * .8, q + d); n.gain.setValueAtTime(a * v, q); n.gain.exponentialRampToValueAtTime(.0001, q + d); o.connect(n).connect(this.sortie); o.start(q); o.stop(q + d + .02); } }
  bon() { [523.3, 659.3, 784].forEach((f, i) => this.lame(f, .09, i * .11)); } grave() { [220, 207.7].forEach((f, i) => this.lame(f, .12, i * .3)); } clic() { this.note(880, .02, .08); }
}
