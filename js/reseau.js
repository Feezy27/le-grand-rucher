// Ce qui relie et remplit l'île : routes, sentiers, rivières, ponts, carrefours, sites, champs, bosquets.
import { REGIONS, RAYON } from './contenu.js';
import { clamp, lerp, smooth, bruit, hasardFixe } from './util.js';
const { sin, cos, PI, hypot, max, min, abs, floor, round, atan2 } = Math, C = REGIONS.map(r => r.c);
export const pol = (r, a) => [sin(a * PI / 180) * r, -cos(a * PI / 180) * r];
const TAILLE = 1440, DEMI = 720;

// ---------- Les endroits nouveaux ----------
// Un marchand à chaque carrefour, à mi-chemin des régions.
export const CARREFOURS = [
  { id: 'bucheron', nom: 'La Clairière', qui: 'Basile', a: 30, reg: 'foret' }, { id: 'cire', nom: 'La Cirière', qui: 'Odile', a: 90, reg: 'montagne' }, { id: 'fleurs', nom: 'La Ferme fleurie', qui: 'Rose', a: 150, reg: 'collines' },
  { id: 'auberge', nom: 'L’Auberge des Trois Chemins', qui: 'Marius', a: 210, reg: 'cote' }, { id: 'nectar', nom: 'La Bergerie', qui: 'Fanette', a: 270, reg: 'marais' }, { id: 'pierre', nom: 'La Carrière du Pont', qui: 'Gaspard', a: 330, reg: 'lande' },
].map(c => ({ ...c, c: pol(213, c.a) }));
// Des sites à trouver sur la route de l'île : un coffre s'y remplit chaque jour.
export const SITES = [
  { id: 'chateau', nom: 'Le Château en ruine', a: 30, r: 446, reg: 'foret' }, { id: 'lac', nom: 'Le Port du Lac', a: 101, r: 306, reg: 'montagne' }, { id: 'vignes', nom: 'Le Domaine des Vignes', a: 151, r: 440, reg: 'collines' },
  { id: 'pecheurs', nom: 'Le Village des Pêcheurs', a: 205, r: 540, reg: 'cote' }, { id: 'chapelle', nom: 'La Chapelle blanche', a: 270, r: 448, reg: 'marais' }, { id: 'camp', nom: 'Le Camp des Voyageurs', a: 316, r: 446, reg: 'lande' },
].map(s => ({ ...s, c: pol(s.r, s.a) }));

// ---------- Routes ----------
export const ROUTES = []; // { p: [[x, z]…], l: demi-largeur en plus, nom }
const rout = (p, l) => { ROUTES.push({ p, l }); return p; };
const rI = a => 212 + 9 * sin(a * PI / 60) + 5 * sin(a * PI / 25.7143), rE = a => RAYON + 20 * sin(a * PI / 60);
for (let i = 1; i < 7; i++) { const c = C[i], P = []; for (let a = 30; a <= RAYON; a += 4) { const o = sin(a * .032 + i * 2) * 19 * smooth(40, 110, a) * (1 - smooth(RAYON - 90, RAYON - 25, a)), u = c[0] / RAYON, v = c[1] / RAYON; P.push([u * a - v * o, v * a + u * o]); } rout(P, .9); }
{ const P = []; for (let a = 0; a <= 360; a += 4) P.push(pol(53, a)); rout(P, 0); const I = [], X = []; for (let a = 0; a <= 360; a += 1) { I.push(pol(rI(a), a)); if (a % 1 === 0) X.push(pol(rE(a), a)); } rout(I, .5); rout(X, .9); }
// Un sentier qui serpente entre deux points.
const sentier = (a, b, k = 9, g = 0) => { const n = max(4, round(hypot(b[0] - a[0], b[1] - a[1]) / 4)), dx = b[0] - a[0], dz = b[1] - a[1], d = hypot(dx, dz) || 1, P = []; for (let i = 0; i <= n; i++) { const t = i / n, o = sin(t * PI) * sin(t * 7 + g) * k; P.push([a[0] + dx * t - dz / d * o, a[1] + dz * t + dx / d * o]); } return P; };
for (let i = 1; i < 7; i++) { const c = C[i], u = [c[0] / RAYON, c[1] / RAYON], p = [-u[1], u[0]], v = (a, b) => [c[0] + u[0] * a + p[0] * b, c[1] + u[1] * a + p[1] * b]; rout(sentier(c, v(106, 13.3), 12, i), -.4); rout(sentier(c, v(-20, 23), 2, i), -.4); }
for (const s of SITES) { if (s.id === 'pecheurs') continue; const a = s.a; rout(sentier(pol(s.id === 'lac' ? rE(a) : rI(a), a), s.c, 14, s.a), -.3); }
for (const s of SITES) if (s.id !== 'lac') { const q = pol(rE(s.a), s.a); if (hypot(q[0] - s.c[0], q[1] - s.c[1]) > 8) rout(sentier(q, s.c, 2, 1), .2); }

// ---------- Rivières et lacs ----------
export const LACS = [{ c: pol(302, 91), r: 30 }, { c: pol(292, 331), r: 26 }];
const riviere = (a, b, g) => { const P = [], n = 60; for (let i = 0; i <= n; i++) { const t = i / n, r = lerp(a[0], b[0], t), an = lerp(a[1], b[1], t) + sin(t * 9 + g) * 3.2 * t * (1 - t) * 4 * .8; P.push(pol(r, an)); } return P; };
export const RIVIERES = [riviere([302, 91], [690, 86], 1), riviere([292, 331], [690, 338], 2)];
// Là où une route croise l'eau : un pont, dans l'axe de la route.
export const PONTS = [];
for (const R of ROUTES) for (const V of RIVIERES) for (let i = 1; i < R.p.length; i++) for (let j = 1; j < V.length; j++) { const [a, b] = [R.p[i - 1], R.p[i]], [c, d] = [V[j - 1], V[j]], rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], q = rx * sz - rz * sx; if (abs(q) < 1e-6) continue; const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / q, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / q; if (t >= 0 && t < 1 && u >= 0 && u < 1) { const L = hypot(rx, rz), x = a[0] + rx * t, z = a[1] + rz * t; if (hypot(x - LACS[0].c[0], z - LACS[0].c[1]) > 40 && hypot(x - LACS[1].c[0], z - LACS[1].c[1]) > 40) PONTS.push({ x, z, u: [rx / L, rz / L] }); } }
export const PONT = { l: 13, e: 3.1, y: 1.75 }; // demi-longueur, demi-largeur, hauteur du tablier
export function tablier(x, z) { for (const p of PONTS) { const dx = x - p.x, dz = z - p.z; if (abs(dx) > 16 || abs(dz) > 16) continue; const a = dx * p.u[0] + dz * p.u[1], b = -dx * p.u[1] + dz * p.u[0]; if (abs(a) < PONT.l && abs(b) < PONT.e) return PONT.y + .55 * (1 - (a / PONT.l) ** 2); } return -99; }

// ---------- Distances, calculées une fois dans une grille ----------
const PAS = 1.5, NG = round(TAILLE / PAS) + 1;
function grille(lignes, portee) { // distance à la ligne la plus proche, moins sa largeur
  const g = new Float32Array(NG * NG).fill(portee); for (const { p, l } of lignes) for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1, i0 = max(0, floor((min(ax, bx) - portee + DEMI) / PAS)), i1 = min(NG - 1, floor((max(ax, bx) + portee + DEMI) / PAS)), j0 = max(0, floor((min(az, bz) - portee + DEMI) / PAS)), j1 = min(NG - 1, floor((max(az, bz) + portee + DEMI) / PAS));
    for (let j = j0; j <= j1; j++) { const z = j * PAS - DEMI - az; for (let k = i0; k <= i1; k++) { const x = k * PAS - DEMI - ax; let t = (x * vx + z * vz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - vx * t, ez = z - vz * t, d = Math.sqrt(ex * ex + ez * ez) - l, q = j * NG + k; if (d < g[q]) g[q] = d; } } }
  return g; }
const lire = (g, x, z, def) => { const u = (x + DEMI) / PAS, v = (z + DEMI) / PAS; if (!(u >= 0 && v >= 0 && u < NG - 1 && v < NG - 1)) return def; const i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * NG + i; return (g[q] * (1 - a) + g[q + 1] * a) * (1 - b) + (g[q + NG] * (1 - a) + g[q + NG + 1] * a) * b; };
const gR = grille(ROUTES, 46), gE = grille([...RIVIERES.map(p => ({ p, l: 0 })), ...LACS.map(L => ({ p: [[L.c[0], L.c[1]], [L.c[0] + .1, L.c[1]]], l: L.r }))], 46);
export const chemin = (x, z) => abs(lire(gR, x, z, 46));
export const eauDouce = (x, z) => lire(gE, x, z, 46); // distance à la rivière ou au bord du lac

// ---------- Champs ----------
export const CHAMPS = []; const gC = new Uint8Array(NG * NG);
export const TYPES = { ble: ['#dcbf5e', '#c9a946'], colza: ['#d9cf3e', '#a9b83e'], choux: ['#8f6d49', '#7d5c3b'], labour: ['#8d6844', '#7a5838'], vigne: ['#a08a58', '#8d7748'], tournesol: ['#8aa348', '#7a5f3c'], pre: ['#7fc04e', '#72b348'], fleuri: ['#86bf52', '#7ab64a'], citrouille: ['#8c6a42', '#7c8a3e'], lavande: ['#a79a6c', '#8f8458'] };
const NOMS = Object.keys(TYPES), OU = { vallee: ['ble', 'colza', 'choux', 'labour', 'pre', 'fleuri', 'citrouille', 'tournesol', 'pre', 'ble'], foret: ['pre', 'fleuri', 'choux'], montagne: ['pre', 'fleuri'], collines: ['vigne', 'lavande', 'tournesol', 'ble', 'lavande', 'vigne'], cote: ['vigne', 'colza', 'citrouille', 'pre', 'ble'], marais: ['pre', 'fleuri', 'choux'], lande: ['pre', 'ble', 'labour', 'fleuri'] };
const PART = { vallee: .95, foret: .22, montagne: .3, collines: .85, cote: .7, marais: .3, lande: .6 };
export function semerChamps(y, regDe, libre) {
  if (CHAMPS.length) return CHAMPS; const r = hasardFixe(2718); for (const R of ROUTES) { if (R.l < .3) continue; let reste = 20; for (let i = 1; i < R.p.length; i++) { const [a, b] = [R.p[i - 1], R.p[i]], L = hypot(b[0] - a[0], b[1] - a[1]); reste -= L; if (reste > 0) continue; reste = 27 + r() * 10; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    for (const s of [-1, 1]) for (const rang of [0, 1]) { const l = 11 + r() * 5, w = 8.5 + r() * 4.5, d = 6.5 + w + rang * 26, x = b[0] - u[1] * d * s, z = b[1] + u[0] * d * s, reg = regDe(x, z); if (r() > PART[reg] * (rang ? .7 : 1)) continue; const pts = []; for (const k of [-1, 0, 1]) for (const q of [-1, 0, 1]) pts.push([x + u[0] * k * l - u[1] * q * w, z + u[1] * k * l + u[0] * q * w]); const hs = pts.map(p => y(...p)); if (min(...hs) < 1.8 || max(...hs) - min(...hs) > 5.5 || !pts.every(p => libre(...p) && chemin(...p) > 3 && eauDouce(...p) > 13) || CHAMPS.some(c => hypot(c.x - x, c.z - z) < hypot(c.l, c.w) * .72 + hypot(l, w) * .72)) continue; const T = OU[reg]; CHAMPS.push({ x, z, u, l, w, reg, t: T[floor(r() * T.length)], g: r() }); } } }
  CHAMPS.forEach((c, i) => { const R = hypot(c.l, c.w), n = (NOMS.indexOf(c.t) + 1) * 2; for (let j = max(0, floor((c.z - R + DEMI) / PAS)); j <= (c.z + R + DEMI) / PAS; j++) for (let k = max(0, floor((c.x - R + DEMI) / PAS)); k <= (c.x + R + DEMI) / PAS; k++) { const dx = k * PAS - DEMI - c.x, dz = j * PAS - DEMI - c.z, a = dx * c.u[0] + dz * c.u[1], b = -dx * c.u[1] + dz * c.u[0]; if (abs(a) < c.l && abs(b) < c.w) gC[j * NG + k] = n + (floor((b + 99) / 1.5) % 2); } }); return CHAMPS;
}
const RVB = NOMS.map(n => TYPES[n].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))));
export function champEn(x, z) { const k = gC[round((z + DEMI) / PAS) * NG + round((x + DEMI) / PAS)]; return k ? RVB[(k >> 1) - 1][k & 1] : null; }
export const surChamp = (x, z, m = 0) => CHAMPS.some(c => { const dx = x - c.x, dz = z - c.z; return abs(dx * c.u[0] + dz * c.u[1]) < c.l + m && abs(-dx * c.u[1] + dz * c.u[0]) < c.w + m; });
