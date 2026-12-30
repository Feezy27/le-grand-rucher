// Petits outils partagés : hasard reproductible, bruit, calendrier.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const somme = o => Object.values(o).reduce((a, b) => a + b, 0);

// mulberry32 : l'état tient dans un entier, donc il se sauvegarde avec la partie.
export function tirage(etat) {
  etat.graine = (etat.graine + 0x6D2B79F5) | 0;
  let t = etat.graine;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const gauss = e => (tirage(e) + tirage(e) + tirage(e) + tirage(e) - 2) * 0.866 * 2;
export const hasardFixe = graine => { const e = { graine }; return () => tirage(e); };

function h2(x, y) { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
export function bruit(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v);
}
export const relief = (x, y) => bruit(x, y) * .55 + bruit(x * 2.1 + 9, y * 2.1 + 3) * .3 + bruit(x * 4.3 + 5, y * 4.3 + 7) * .15;

// Calendrier : années de 365 jours, jour 0 = 1er janvier.
const LONG = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export function date(j) { let m = 0; while (j >= LONG[m]) { j -= LONG[m]; m++; } return { m, j: j + 1 }; }
export const dateTexte = j => { const d = date(j); return `${d.j === 1 ? '1er' : d.j} ${MOIS[d.m]}`; };
export const jourDe = (m, j) => LONG.slice(0, m - 1).reduce((a, b) => a + b, 0) + j - 1;
export const nombre = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
export const kg = n => (n < 10 ? n.toFixed(1) : Math.round(n).toString()).replace('.', ',') + ' kg';
