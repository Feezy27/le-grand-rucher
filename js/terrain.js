// L'île : relief, régions, chemins, et la place de chaque chose. Calculé, toujours pareil.
import { REGIONS, PLANTES, RAYON } from './contenu.js';
import { clamp, lerp, smooth, bruit, relief, hasardFixe } from './util.js';
import { chemin, eauDouce, semerChamps, champEn, surChamp, CARREFOURS, SITES, ROUTES, PONTS } from './reseau.js';
export { chemin };
export const TAILLE = 1440, DEMI = TAILLE / 2;
const ETANG = [-104, 66]; // la mare aux canards
const C = REGIONS.map(r => r.c);
function poids(x, z) { // part de chaque région en ce point
  const wx = x + (bruit(x * .02, z * .02) - .5) * 52, wz = z + (bruit(x * .02 + 40, z * .02 + 9) - .5) * 52;
  const w = [0, 0, 0, 0, 0, 0, 0]; let m = 1e9, s = 0; for (let i = 0; i < 7; i++) { const a = wx - C[i][0], b = wz - C[i][1], d = w[i] = Math.sqrt(a * a + b * b); if (d < m) m = d; } for (let i = 0; i < 7; i++) { const u = (m - w[i]) / 12; s += w[i] = u < -30 ? 0 : Math.exp(u); } for (let i = 0; i < 7; i++) w[i] /= s; return w;
}
export function region(x, z) { const w = poids(x, z); let k = 0; for (let i = 1; i < 7; i++) if (w[i] > w[k]) k = i; return REGIONS[k]; }
export const LIEUX = Object.fromEntries(REGIONS.slice(1).map(r => { const d = Math.hypot(...r.c), u = [r.c[0] / d, r.c[1] / d], p = [-u[1], u[0]], v = (a, b) => [r.c[0] + u[0] * a + p[0] * b, r.c[1] + u[1] * a + p[1] * b];
  return [r.id, { hameau: r.c, rucher: v(-24, 27), habitant: v(-13, -5), lieu: v(112, 14), nid: v(10, -86), u, p }]; }));
const bord = (x, z) => { const a = Math.atan2(z, x); return 618 + 62 * bruit(Math.cos(a) * 3 + 7, Math.sin(a) * 3 + 7) + 14 * Math.sin(a * 9); };
export const mare = (x, z) => { const c = C[5], d = Math.hypot(x - c[0], z - c[1]); return smooth(.47, .36, bruit(x * .045 + 3, z * .045 + 8)) * smooth(26, 42, d) * smooth(3, 7, chemin(x, z)) * smooth(9, 18, Math.hypot(x - LIEUX.marais.rucher[0], z - LIEUX.marais.rucher[1])) * smooth(5, 12, Math.hypot(x - LIEUX.marais.nid[0], z - LIEUX.marais.nid[1])); };
const PLATS = [...CARREFOURS, ...SITES].map(s => ({ c: s.c }));
const brut = (x, z) => haut(x, z, true);
function haut(x, z, nu) {
  const w = poids(x, z), r = Math.hypot(x, z), n = relief(x * .018 + 20, z * .018 + 20), n2 = relief(x * .05, z * .05); const L = LIEUX.montagne.lieu;
  const h = [4.5 + n * 5, 6 + n * 13 + n2 * 2, 9 + n * 10 + 66 * Math.pow(smooth(175, 6, Math.hypot(x - L[0], z - L[1])), 1.25) + n2 * 4, 6 + 7 * (1 + Math.sin(x * .045) * Math.cos(z * .05)) + n2 * 1.5, lerp(5.5, 1.6, smooth(385, 560, z)) + n * 4 * smooth(540, 410, z), 1.35 + n2 * 1.2 - mare(x, z) * 2.3, 8 + n * 9 + n2 * 2];
  let y = 0; for (let i = 0; i < 7; i++) y += w[i] * h[i]; if (nu) return y;
  for (let i = 1; i < 7; i++) { const d = Math.hypot(x - C[i][0], z - C[i][1]); if (d < 54) y = lerp(HC[i] ??= hameauH(i), y, smooth(30, 54, d)); }
  for (const q of PLATS) { const d = Math.hypot(x - q.c[0], z - q.c[1]); if (d < 38) y = lerp(q.h ??= clamp(brut(...q.c), 3, 24), y, smooth(17, 38, d)); }
  const ea = eauDouce(x, z); if (ea < 40) { const la = smooth(2.5, 7, ea); y = lerp(y > 0 ? -1 : y, lerp(1.35, y, smooth(8, 40, ea)), la); }
  y = lerp(5, y, smooth(56, 84, r)); const et = Math.hypot(x - ETANG[0], (z - ETANG[1]) * 1.25); y = lerp(-1.6, y, smooth(9, 27, et + 5 * bruit(x * .1, z * .1))); return lerp(y, -9, smooth(bord(x, z) - 40, bord(x, z) + 22, r));
}
const HC = {}; const hameauH = i => [0, 11, 22, 12, 4.2, 2.2, 13][i];

export function creerSol(n) { // grille de hauteurs, et lecture exacte de la surface dessinée
  const H = new Float32Array((n + 1) * (n + 1)), p = TAILLE / n; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H[j * (n + 1) + i] = haut(i * p - TAILLE / 2, j * p - TAILLE / 2);
  const y = (x, z) => { const u = clamp((x + TAILLE / 2) / p, 0, n - .001), v = clamp((z + TAILLE / 2) / p, 0, n - .001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * (n + 1) + i, h00 = H[q], h10 = H[q + 1], h01 = H[q + n + 1], h11 = H[q + n + 2]; return a + b < 1 ? h00 + a * (h10 - h00) + b * (h01 - h00) : h11 + (1 - a) * (h01 - h11) + (1 - b) * (h10 - h11); };
  return { H, n, p, y };
}

// ---------- Couleurs du sol, peintes dans une image qui sert aussi de carte ----------
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const SOLS = [['#7fb548', '#94bf52'], ['#4f7d3c', '#6b8c42'], ['#7d9a58', '#99a86a'], ['#a9ad5c', '#c2b36a'], ['#a8bd5a', '#cdc275'], ['#5f8f5a', '#7f9c56'], ['#8f8a50', '#a3785e']].map(a => a.map(rvb));
const SABLE = rvb('#ead7a0'), TERRE = rvb('#c9a873'), ROCHE = rvb('#8f9290'), NEIGE = rvb('#f4f7fb'), VASE = rvb('#5b6b48'), PAVE = rvb('#d3c7ae');
export function couleurSol(x, z, y, pente, out) {
  const w = poids(x, z), g = clamp(relief(x * .05 + 60, z * .05 + 60) * 1.5 - .25), f = .94 + .12 * bruit(x * .5, z * .5); let r = 0, v = 0, b = 0;
  for (let i = 0; i < 7; i++) if (w[i] > .01) { const [p, q] = SOLS[i]; r += w[i] * lerp(p[0], q[0], g); v += w[i] * lerp(p[1], q[1], g); b += w[i] * lerp(p[2], q[2], g); }
  const mix = (c, k) => { if (k <= 0) return; r = lerp(r, c[0], k); v = lerp(v, c[1], k); b = lerp(b, c[2], k); };
  mix(ROCHE, smooth(.55, .85, pente)); mix(NEIGE, smooth(36, 46, y + bruit(x * .2, z * .2) * 9)); const R0 = Math.hypot(x, z);
  if (y < 3.2) mix(w[5] > .5 ? VASE : SABLE, smooth(w[4] > .4 ? 3.2 : 2, 1.1, y)); { const ch = champEn(x, z); if (ch) mix(ch, .82); } mix(TERRE, .9 * (1 - smooth(1.5, 2.7, chemin(x, z) + bruit(x * .7, z * .7) * .9)) * smooth(.6, 1.2, y));
  const pl = Math.max(Math.abs(x), Math.abs(z - 8)); mix(PAVE, .92 * (1 - smooth(3.4, 4.4, Math.abs(x) < 9 && pl < 9 ? pl : 99))); if (R0 < 53 && Math.abs(x) < 1.6 && z > 8) mix(TERRE, .8);
  out[0] = r * f; out[1] = v * f; out[2] = b * f;
}

// ---------- Tout ce qui est posé sur l'île ----------
const ESS = { vallee: [['feuillu', 1]], foret: [['sapin', .62], ['feuillu', .38]], montagne: [['sapin', 1]], collines: [['cypres', .5], ['olivier', .5]], cote: [['palmier', .75], ['pin', .25]], marais: [['pleureur', .7], ['feuillu', .3]], lande: [['bouleau', .6], ['feuillu', .4]] };
const DENS = { vallee: 130, foret: 1150, montagne: 230, collines: 130, cote: 120, marais: 190, lande: 120 };
// Des bosquets serrés, avec des clairières entre eux : [combien, arbres dans chacun]
const BOSQUETS = { vallee: [13, 20], foret: [16, 20], montagne: [15, 16], collines: [12, 16], cote: [11, 15], marais: [10, 15], lande: [15, 17] };
const BRANCHES = { vallee: 5, foret: 6, lande: 4, marais: 4, cote: 3 }, TRONCS = { foret: 20, lande: 4, montagne: 3 }, CAILLOUX = { vallee: 3, montagne: 5, collines: 4, cote: 3 }, FILONS = { montagne: 17, collines: 4 };
export function peupler(sol, leger) {
  const r = hasardFixe(4711), y = sol.y, O = { arbres: [], spots: [], bois: [], pierre: [], essaims: [], coffres: [], rochers: [], obst: [] };
  for (const q of SITES) { const [cx, cz] = q.c, d = Math.hypot(cx, cz), a = cx / d, b = cz / d, x = cx + (a - b) * 3.5, z = cz + (b + a) * 3.5; O.coffres.push({ id: 't' + q.id, x, z, reg: region(x, z).id, rot: Math.atan2(-a, -b) }); } // le coffre du jour de chaque site
  const pente = (x, z) => Math.hypot(y(x + 1.5, z) - y(x - 1.5, z), y(x, z + 1.5) - y(x, z - 1.5)) / 3;
  const pres = (x, z, d) => O.spots.some(s => Math.hypot(s.x - x, s.z - z) < d);
  const hors = (x, z, marge = 0) => { if (Math.hypot(x, z) < 60 + marge) return false; for (const k in LIEUX) { const L = LIEUX[k]; if (Math.hypot(x - L.hameau[0], z - L.hameau[1]) < 42 + marge) return false; for (const q of ['rucher', 'lieu', 'nid']) if (Math.hypot(x - L[q][0], z - L[q][1]) < 11 + marge) return false; } for (const q of PLATS) if (Math.hypot(x - q.c[0], z - q.c[1]) < 23 + marge) return false; if (eauDouce(x, z) < 6 + marge) return false; return chemin(x, z) > 3.4 + marge * .3; };
  const O2 = O.champs = semerChamps(y, (x, z) => region(x, z).id, (x, z) => hors(x, z, 2)); const libreC = (x, z) => !surChamp(x, z, 1);
  const tirer = (reg, ok, max = 215) => { const c = REG0[reg]; for (let k = 0; k < 900; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * max, x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d; if (region(x, z).id === reg && libreC(x, z) && ok(x, z, y(x, z))) return [x, z]; } return null; };
  // plantes : les rares loin des chemins
  O.spots.push({ id: 'p0', pl: 'pissenlit', x: 5, z: 43, k: 0 });
  for (const p of PLANTES) { const n = [0, 11, 8, 6, 3][p.r]; for (let i = 0; i < n; i++) { const q = tirer(p.reg, (x, z, h) => { if (!hors(x, z, 2) || pres(x, z, 9)) return false; if (p.id === 'epilobe') return h > 24 && pente(x, z) < .8; if (p.r === 4 && chemin(x, z) < 44) return false; return h > 1.1 && pente(x, z) < .75; }, p.reg === 'vallee' ? (i < 6 ? 120 : 200) : 205); if (q) O.spots.push({ id: `${p.id}${i}`, pl: p.id, x: q[0], z: q[1], k: O.spots.length }); } }
  O.sousbois = []; const planter = (t, x, z, reg, s) => O.arbres.push({ t, x, z, s: s || 1.5 + r() * 1.1, rot: r() * 6.28, reg, v: r() }), arbreOk = (x, z) => hors(x, z, 1) && libreC(x, z) && !pres(x, z, 4.5) && !O.bois.some(q => Math.hypot(q.x - x, q.z - z) < 4) && !O.pierre.some(q => Math.hypot(q.x - x, q.z - z) < 4) && !O.coffres.some(q => Math.hypot(q.x - x, q.z - z) < 4) && !O.arbres.some(q => Math.abs(q.x - x) < 2.6 && Math.abs(q.z - z) < 2.6);
  for (const g of REGIONS) {
    // Petit bois et cailloux près du village ; les vrais arbres à couper sont en forêt, les filons en montagne.
    const loin = (l, m) => (x, z, h) => h > 1 && hors(x, z, 1) && pente(x, z) < m && !pres(x, z, 6) && !l.some(q => Math.hypot(q.x - x, q.z - z) < 11);
    for (const [l, k, gros, n] of [[O.bois, 'b', 0, BRANCHES[g.id]], [O.bois, 'B', 1, TRONCS[g.id]], [O.pierre, 'r', 0, CAILLOUX[g.id]], [O.pierre, 'R', 1, FILONS[g.id]]]) for (let i = 0; i < (n || 0); i++) { const q = tirer(g.id, loin(l, gros ? 1 : .7), g.id === 'vallee' ? 125 : 190); if (q) l.push({ id: `${k}${g.id}${i}`, x: q[0], z: q[1], rot: r() * 6, gros }); }
    for (let i = 0; i < (g.id === 'vallee' ? 1 : 3); i++) { const q = tirer(g.id, (x, z, h) => h > 1.2 && hors(x, z, 6) && chemin(x, z) > 14); if (q) O.essaims.push({ id: `e${g.id}${i}`, x: q[0], z: q[1], reg: g.id }); }
    for (let i = 0; i < (g.id === 'vallee' ? 1 : 3); i++) { const q = tirer(g.id, (x, z, h) => h > 1 && hors(x, z, 4) && chemin(x, z) > 22); if (q) O.coffres.push({ id: `c${g.id}${i}`, x: q[0], z: q[1], reg: g.id, rot: r() * 6 }); }
    const n = Math.round(DENS[g.id] * (leger ? .7 : 1)); for (let i = 0; i < n; i++) { const q = tirer(g.id, (x, z, h) => h > (g.id === 'marais' ? .5 : 1.3) && h < 40 && hors(x, z, 1) && pente(x, z) < .8 && !pres(x, z, 5) && !O.bois.some(q => Math.hypot(q.x - x, q.z - z) < 4) && !O.pierre.some(q => Math.hypot(q.x - x, q.z - z) < 4) && (g.id !== 'foret' || bruit(x * .05, z * .05) > .3)); if (!q) continue; let u = r(), t = 'feuillu'; for (const [k, p] of ESS[g.id]) { if (u < p) { t = k; break; } u -= p; } planter(t, q[0], q[1], g.id); }
    { const [nb, par] = BOSQUETS[g.id]; for (let i = 0; i < nb; i++) { const c = tirer(g.id, (x, z, h) => h > 1.4 && h < 38 && hors(x, z, 5)); if (!c) continue; const R = 11 + r() * 12, esp = ESS[g.id][Math.floor(r() * ESS[g.id].length)][0], m = Math.round(par * (leger ? .65 : 1) * (.7 + r() * .6)); for (let k = 0; k < m; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d, h = y(x, z); if (h < 1.2 || h > 40 || !arbreOk(x, z)) continue; planter(r() < .8 ? esp : ESS[g.id][0][0], x, z, g.id); } O.sousbois.push({ x: c[0], z: c[1], R, reg: g.id }); } }
    for (let i = 0; i < (g.id === 'montagne' ? 110 : 22); i++) { const q = tirer(g.id, (x, z, h) => h > .2 && hors(x, z) && chemin(x, z) > 7 && !pres(x, z, 4)); if (q) O.rochers.push({ x: q[0], z: q[1], s: .6 + r() * r() * 2.6, rot: r() * 6 }); }
  }
  // Des allées d'arbres le long des grandes routes.
  ROUTES.forEach((R, ri) => { if (R.l < .5) return; let s = 0; for (let i = 1; i < R.p.length; i++) { const [a, b] = [R.p[i - 1], R.p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); s += L; if (s < 13) continue; s = 0; if (bruit(b[0] * .012 + 3, b[1] * .012 + ri) < .47) continue; for (const c of [-1, 1]) { const x = b[0] - (b[1] - a[1]) / L * 5.6 * c, z = b[1] + (b[0] - a[0]) / L * 5.6 * c, h = y(x, z), reg = region(x, z).id; if (h > 1.5 && h < 34 && Math.hypot(x, z) > 64 && hors(x, z, 0) && !pres(x, z, 4)) planter({ collines: 'cypres', cote: 'palmier', lande: 'bouleau', montagne: 'sapin', marais: 'pleureur' }[reg] || 'feuillu', x, z, reg, 1.7); } } });
  for (const a of O.arbres) O.obst.push([a.x, a.z, .32 * a.s]); for (const a of O.rochers) if (a.s > 1) O.obst.push([a.x, a.z, a.s * .85]);
  return O;
}
const REG0 = Object.fromEntries(REGIONS.map(r => [r.id, r.c]));

export { ETANG };
