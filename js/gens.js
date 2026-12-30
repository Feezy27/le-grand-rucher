// Les gens du village : des personnages en gros cubes, légers, chacun avec son métier et ses gestes.
import * as T from './three.module.min.js';
import { boite, souder, matiere, OUTILS } from './formes.js';
const memo = new Map(), { sin, cos, abs, max, min, PI } = Math; let MAT = null;
const PEAUX = ['#f6cfae', '#e8b48a', '#c98d5f', '#8f5b3a'], garder = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
export const outil = k => garder('o' + k, OUTILS[k]);
const sombre = (c, k = .82) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
// o : femme, peau, poil, haut, bas, tablier, gilet, chapeau ('paille','casque','bonnet','toque','voile','beret'), barbe, cc (couleur du chapeau)
function corps(o) {
  const h = o.haut, c = [boite(.46, .3, .27, 0, .98, 0, h), boite(.42, .32, .25, 0, .7, 0, h), boite(.44, .08, .27, 0, .57, 0, '#5a3a22'), boite(.08, .09, .02, 0, .57, .14, '#f2cf4a'), boite(.16, .06, .16, 0, 1.15, 0, PEAUX[o.peau || 0])];
  if (o.tablier) c.push(boite(.34, .55, .03, 0, .72, .145, o.tablier), boite(.34, .16, .03, 0, .42, .15, sombre(o.tablier)), boite(.14, .1, .02, 0, .62, .165, sombre(o.tablier, .7)), boite(.05, .3, .28, .13, 1, 0, o.tablier), boite(.05, .3, .28, -.13, 1, 0, o.tablier));
  else if (o.gilet) c.push(boite(.13, .5, .29, .175, .86, 0, o.gilet), boite(.13, .5, .29, -.175, .86, 0, o.gilet)); else c.push(boite(.03, .03, .02, 0, 1.02, .14, sombre(h, .6)), boite(.03, .03, .02, 0, .9, .14, sombre(h, .6)), boite(.03, .03, .02, 0, .78, .14, sombre(h, .6)), boite(.2, .06, .02, 0, 1.1, .135, sombre(h)));
  if (o.femme) c.push(boite(.5, .26, .3, 0, .46, 0, o.bas)); return souder(c.map(g => g));
}
function tete(o) {
  const p = PEAUX[o.peau || 0], q = o.poil || '#6b3f20', g = [boite(.36, .36, .34, 0, .2, 0, p), boite(.07, .07, .05, 0, .16, .19, sombre(p, .93)), [-1, 1].flatMap(s => [boite(.07, .08, .01, s * .09, .23, .173, '#fff'), boite(.045, .08, .012, s * .08, .23, .176, '#2b2018'), boite(.09, .025, .015, s * .09, .3, .175, sombre(q, .8)), boite(.03, .09, .08, s * .19, .2, 0, sombre(p, .94))]), boite(.12, .02, .01, 0, .09, .172, '#a5554a')];
  g.push(boite(.39, .1, .37, 0, .38, -.005, q), boite(.39, .26, .1, 0, .25, -.15, q), boite(.02, .16, .2, .19, .31, -.06, q), boite(.02, .16, .2, -.19, .31, -.06, q)); if (o.femme) g.push(boite(.34, .3, .08, 0, .02, -.17, q)); if (o.barbe) g.push(boite(.34, .12, .06, 0, .06, .16, q), boite(.24, .08, .06, 0, -.02, .15, q), boite(.2, .035, .03, 0, .125, .19, q), boite(.03, .16, .16, .185, .1, .06, q), boite(.03, .16, .16, -.185, .1, .06, q));
  const k = o.cc || '#c9503a'; switch (o.chapeau) {
    case 'paille': g.push(boite(.7, .04, .7, 0, .43, 0, '#e9c878'), boite(.4, .16, .4, 0, .51, 0, '#dcb660'), boite(.42, .05, .42, 0, .46, 0, k)); break;
    case 'voile': g.push(boite(.7, .04, .7, 0, .43, 0, '#f3ead2'), boite(.4, .16, .4, 0, .51, 0, '#e9dcc0'), [[.33, 0, 0], [-.33, 0, 0], [0, .33, 1], [0, -.33, 1]].map(([x, z, r]) => boite(r ? .66 : .015, .05, r ? .015 : .66, x, .36, z, '#3a4a4a'))); break;
    case 'casque': g.push(boite(.44, .14, .44, 0, .44, 0, k), boite(.36, .07, .36, 0, .53, 0, k), boite(.46, .03, .56, 0, .38, .04, sombre(k)), boite(.08, .06, .4, 0, .57, 0, '#fff')); break;
    case 'bonnet': g.push(boite(.42, .16, .4, 0, .42, 0, k), boite(.44, .07, .42, 0, .35, 0, sombre(k)), boite(.12, .12, .12, 0, .55, 0, '#fff')); break;
    case 'toque': g.push(boite(.4, .1, .38, 0, .42, 0, '#fff'), boite(.46, .16, .44, 0, .54, 0, '#fff')); break;
    case 'beret': g.push(boite(.46, .08, .44, .03, .42, 0, k), boite(.06, .05, .06, .03, .48, 0, k)); break; } return souder(g);
}
const bras = o => souder([boite(.13, .3, .15, 0, -.13, 0, o.haut), boite(.12, .04, .14, 0, -.29, 0, sombre(o.haut, .7))]), avant = o => souder([boite(.11, .2, .12, 0, -.1, 0, PEAUX[o.peau || 0]), boite(.13, .12, .14, 0, -.24, 0, o.gants || PEAUX[o.peau || 0])]);
const cuisse = o => souder([boite(.18, .28, .2, 0, -.13, 0, o.bas)]), mollet = o => souder([boite(.17, .16, .19, 0, -.07, 0, o.bas), boite(.19, .14, .28, 0, -.21, .035, '#4a3020')]);
export function creerGens(o) {
  MAT ||= matiere({}, 0, false); const k = JSON.stringify(o), g = new T.Group(), c = new T.Group(), M = (n, f, x, y, z = 0, p = c) => { const m = new T.Mesh(garder(n + k, () => f(o)), MAT); m.castShadow = true; m.position.set(x, y, z); p.add(m); return m; }; g.add(c);
  const t = new T.Group(); t.position.y = .55; c.add(t); const P = { c, torse: t }; const co = M('c', corps, 0, -.55, 0, t); P.tete = M('t', tete, 0, .62, 0, t); P.bg = M('b', bras, -.3, .52, 0, t); P.bd = M('b', bras, .3, .52, 0, t); P.cg = M('v', avant, 0, -.3, 0, P.bg); P.cd = M('v', avant, 0, -.3, 0, P.bd); P.jg = M('u', cuisse, -.12, .55); P.jd = M('u', cuisse, .12, .55); P.gg = M('m', mollet, 0, -.27, 0, P.jg); P.gd = M('m', mollet, 0, -.27, 0, P.jd);
  if (o.outil) { const m = new T.Mesh(outil(o.outil), MAT); m.position.set(0, -.24, .06); m.rotation.x = 1.45; m.castShadow = true; P.cd.add(m); P.outil = m; }
  g.userData = { P, t: Math.random() * 9, a: 0, f: 0, gens: true }; g.scale.setScalar(1.12); return g;
}
export const hasardGens = r => { const T2 = ['#c9503a', '#3f6fae', '#4f8a5b', '#d9a52c', '#8a5fa8', '#e07a3c', '#3f9a9a', '#f0e6d0'], n = m => Math.floor(r() * m), f = r() < .5; return { femme: f, peau: n(4), poil: ['#6b3f20', '#2b1d14', '#d9a441', '#a8441e', '#b9b4ac'][n(5)], haut: T2[n(8)], bas: ['#4a5a78', '#6b4a30', '#5a5a4a', '#7a3f4a'][n(4)], barbe: !f && r() < .45, chapeau: ['', '', 'paille', 'beret', 'bonnet'][n(5)], cc: T2[n(7)], gilet: r() < .4 ? T2[n(7)] : '' }; };
// Un geste par métier. Renvoie true au moment où l'outil touche.
export function animerGens(g, dt, act = 'repos', v = 1) {
  const u = g.userData, P = u.P; let coup = false; u.t += dt; const t = u.t, r = sin(t * 1.8); let bg = 0, bd = 0, cg = -.15, cd = -.15, to = 0, ty = 0, te = 0, j = 0, y = 0, tz = 0, plie = 0;
  if (act === 'marche' || act === 'porte' || act === 'pousse') { u.m = (u.m || 0) + dt * 8.5 * v; const s = sin(u.m); j = s * .65; bg = s * .6; bd = -s * .6; cg = cd = -.35; y = abs(cos(u.m)) * .035; if (act === 'porte') { bg = bd = -1.35; cg = cd = -.25; } if (act === 'pousse') { bg = bd = -1.1; cg = cd = -.3; to = .22; } }
  else if (act === 'coup' || act === 'marteau' || act === 'pioche') { const p = act === 'marteau' ? .62 : 1.15, a0 = u.f; u.f = (u.f + dt / p) % 1; const f = u.f, k = f < .62 ? 1 - (1 - f / .62) ** 2 : 1 - ((f - .62) / .16) ** 2; const q = f < .78 ? max(0, k) : 0; coup = a0 < .78 && u.f >= .78; if (act === 'marteau') { bd = -.75 - 1.5 * q; cd = -.5 - .5 * q; bg = -.7; cg = -.6; to = .2 - .08 * q; } else { bd = -.7 - 2.1 * q; bg = -.8 - 2 * q; cd = cg = -.35 - .5 * q; to = .42 - .5 * q; plie = .25 * (1 - q); y = -.04 * (1 - q); } }
  else if (act === 'scie') { const s = sin(t * 5.5); coup = s > .95 && !u.s1; u.s1 = s > .95; bd = -1 + s * .45; cd = -.55 - s * .4; bg = -.85; cg = -.4; to = .4 + s * .07; plie = .15; }
  else if (act === 'manivelle') { const s = t * 4.5; bd = -1.15 + sin(s) * .3; cd = -.5 + cos(s) * .35; bg = -.5; cg = -.5; to = .15 + sin(s) * .06; }
  else if (act === 'arrose') { bd = -.95 + sin(t * 2.4) * .08; cd = -.25; bg = -.1; to = .12; ty = sin(t * .9) * .4; }
  else if (act === 'fauche') { const s = sin(t * 2.6); ty = s * .7; bd = bg = -.75; cd = cg = -.3; to = .25; coup = s > .9 && !u.s1; u.s1 = s > .9; }
  else if (act === 'peche') { bd = -1.05 + sin(t * .7) * .04; cd = -.2; bg = -.8; cg = -.5; }
  else if (act === 'vend') { bg = -.55; cg = -.7; bd = sin(t * 1.3) > .2 ? -2.5 + sin(t * 9) * .2 : -.5; cd = -.3; }
  else if (act === 'conduit') { bg = bd = -1.1 + sin(t * 2) * .08; cg = cd = -.3; }
  else { bg = r * .04; bd = -r * .04; te = sin(t * .5) * .3; y = r * .004; tz = r * .01; }
  const k = 1 - Math.exp(-dt * 16), L = (o, x) => o.rotation.x += (x - o.rotation.x) * k; L(P.bg, bg); L(P.bd, bd); L(P.cg, cg); L(P.cd, cd); L(P.torse, to); L(P.jg, -j - plie); L(P.jd, j - plie); L(P.gg, max(0, j) * .9 + plie * 1.6); L(P.gd, max(0, -j) * .9 + plie * 1.6); P.torse.rotation.y += (ty - P.torse.rotation.y) * k; P.torse.rotation.z = tz; P.tete.rotation.y += (te - P.tete.rotation.y) * k * .2; P.c.position.y += (y - P.c.position.y) * k; return coup;
}
// ---------- Les animaux, dans le même style ----------
const quad = (c, d) => { const { L, H, l, cou = .3, coul, ventre = coul, pattes = coul, t = [.24, .24, .32] } = d, g = [boite(l, H * .42, L, 0, H * .62, 0, coul), boite(l * .9, H * .1, L * .9, 0, H * .4, 0, ventre), boite(l * .5, cou, l * .55, 0, H * .8 + cou * .35, L * .47, coul, 0, .35)], y = H * .85 + cou * .7, z = L * .5 + cou * .3; g.push(boite(t[0], t[1], t[2], 0, y, z + .06, d.face || coul), boite(t[0] * .7, t[1] * .55, t[2] * .5, 0, y - t[1] * .15, z + t[2] * .6, d.museau || ventre)); for (const s of [-1, 1]) g.push(boite(.04, .05, .04, s * t[0] * .51, y + .03, z + .1, '#1c1410'), boite(.05, d.oreille || .13, .09, s * t[0] * .45, y + t[1] * .5 + (d.oreille || .13) * .35, z - .06, coul, 0, 0, s * -(d.po ?? .5))); d.plus?.(g, y, z); return souder(g); };
const patte = (h, e, c, sab = '#3a2a20') => souder([boite(e, h * .8, e, 0, -h * .4, 0, c), boite(e * 1.1, h * .2, e * 1.2, 0, -h * .9, .01, sab)]);
const BETES = {
  cerf: { L: 1.15, H: 1.15, l: .42, cou: .5, coul: '#a8703f', ventre: '#e6cda8', v: 5.5, plus: (g, y, z) => { for (const s of [-1, 1]) g.push(boite(.04, .5, .04, s * .16, y + .35, z - .05, '#dfcfae', 0, 0, s * -.4), boite(.04, .26, .04, s * .3, y + .5, z + .05, '#dfcfae', 0, .5, s * .1), boite(.04, .22, .04, s * .36, y + .62, z - .1, '#dfcfae', 0, -.4)); g.push(boite(.12, .16, .08, 0, .85, -.6, '#fff')); } },
  biche: { L: 1.05, H: 1.02, l: .38, cou: .45, coul: '#b9814d', ventre: '#ecd6b4', v: 5.5, oreille: .2, plus: g => g.push(boite(.12, .14, .08, 0, .75, -.54, '#fff')) },
  chamois: { L: .95, H: .95, l: .4, cou: .32, coul: '#7a5a40', ventre: '#5a4030', face: '#f0e2c8', museau: '#f0e2c8', v: 5, plus: (g, y, z) => { for (const s of [-1, 1]) g.push(boite(.04, .26, .04, s * .07, y + .24, z - .04, '#2a2020'), boite(.04, .04, .1, s * .07, y + .36, z - .08, '#2a2020')); } },
  mouton: { L: .85, H: .82, l: .52, cou: .12, coul: '#f5efe0', ventre: '#e6dcc6', pattes: '#4a4038', face: '#4a4038', museau: '#5a5048', v: 1.8, po: 1.2, plus: g => g.push(boite(.6, .3, .7, 0, .68, 0, '#fffaf0'), boite(.3, .12, .2, 0, .86, .42, '#fffaf0')) },
  vache: { L: 1.5, H: 1.35, l: .66, cou: .2, coul: '#f3ece0', ventre: '#f0b8b0', museau: '#e8b0a8', t: [.32, .34, .4], v: 1.6, po: 1.1, plus: (g, y, z) => { g.push(boite(.68, .4, .45, 0, .95, .2, '#7a4a30'), boite(.68, .3, .3, 0, .8, -.5, '#7a4a30'), boite(.03, .5, .03, 0, .8, -.78, '#7a4a30'), boite(.16, .16, .1, 0, .98, .92, '#f5b301')); for (const s of [-1, 1]) g.push(boite(.12, .05, .05, s * .2, y + .2, z - .02, '#efe2c0')); } },
  cheval: { L: 1.5, H: 1.5, l: .5, cou: .75, coul: '#9a5f34', ventre: '#8a522c', museau: '#5a3a28', t: [.24, .3, .4], v: 7, plus: (g, y, z) => g.push(boite(.1, .7, .16, 0, y - .1, z - .32, '#3a2418', 0, .35), boite(.1, .6, .14, 0, .85, -.82, '#3a2418', 0, .2), boite(.1, .2, .02, 0, y + .04, z + .27, '#fff')) },
  lapin: { L: .42, H: .34, l: .24, cou: .06, coul: '#b59a7a', ventre: '#efe4d2', t: [.2, .18, .2], v: 4, oreille: .3, po: .12, plus: g => g.push(boite(.12, .12, .1, 0, .24, -.25, '#fff')) },
  renard: { L: .8, H: .55, l: .28, cou: .16, coul: '#d9722c', ventre: '#fff4e6', museau: '#fff4e6', pattes: '#4a2a1c', v: 5, oreille: .16, po: .2, plus: g => g.push(boite(.18, .18, .5, 0, .42, -.6, '#d9722c', 0, .3), boite(.14, .14, .16, 0, .5, -.88, '#fff')) },
  canard: { L: .42, H: .3, l: .26, cou: .14, coul: '#a08a68', ventre: '#d9ccb0', face: '#2f7a4a', museau: '#f0a21c', pattes: '#f0a21c', t: [.15, .15, .15], v: .8, oreille: .01, eau: 1 },
};
export function creerBete(k) { MAT ||= matiere({}, 0, false); const d = BETES[k], g = new T.Group(), M = (n, f, x, y, z) => { const m = new T.Mesh(garder(n + k, f), MAT); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }; const c = M('B', () => quad(k, d), 0, 0, 0), h = d.H * .42, j = []; if (!d.eau) for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) j.push(M('J', () => patte(h, d.l * .28, d.pattes || d.coul), a * d.l * .33, h, b * d.L * .38)); g.userData = { c, j, v: d.v, k, eau: d.eau, t: Math.random() * 9, petit: d.H < .6 }; return g; }
export function animerBete(g, dt, v) { const u = g.userData; u.t += dt * (u.petit ? 13 : 8) * (v > 2.5 ? 1.5 : 1); const s = sin(u.t); if (v < .05) { u.c.rotation.x += ((u.broute ? .34 : 0) - u.c.rotation.x) * dt * 3; u.c.position.y *= 1 - min(1, dt * 6); u.j.forEach(q => q.rotation.x *= 1 - min(1, dt * 8)); } else { u.c.rotation.x *= 1 - min(1, dt * 6); u.c.position.y = abs(s) * (v > 2.5 ? .16 : .03); u.j.forEach((q, i) => q.rotation.x = (i === 0 || i === 3 ? s : -s) * (v > 2.5 ? .85 : .45)); } }
