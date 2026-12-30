// L'hiver de l'apiculteur : peser et nourrir, soigner contre le varroa, préparer les cadres, tenir l'étal du marché de Noël.
// Des ruches bien soignées sont « en forme » : elles rentrent plus de nectar quand tout refleurit.
import * as J from './regles.js';
import { PL, PRODUITS, ACC } from './contenu.js';
const { floor, round, min, max, abs } = Math, oui = (texte = '', plus) => ({ ok: true, texte, ...plus }), non = texte => ({ ok: false, texte });

// ---------- La forme des ruches ----------
export const SOINS = { candi: 'Réserves', varroa: 'Santé', cadres: 'Cadres neufs', pollen: 'Pollen' }, DUREE_FORME = 12 * 3600e3;
export const forme = e => Object.values(e.forme || {}).reduce((a, q) => a + q.k, 0);
function soigner(e, id, k, t, d = DUREE_FORME) { J.solder(e, t); e.forme ||= {}; e.forme[id] = { k, fin: t + d }; }
export function avancerForme(e, t) { for (;;) { const l = Object.entries(e.forme || {}).filter(([, q]) => q.fin <= t).sort((a, b) => a[1].fin - b[1].fin)[0]; if (!l) return; J.solder(e, l[1].fin); delete e.forme[l[0]]; } }
// Le pollen ne fait pas de miel, mais les larves en vivent.
export const POLLEN_FAUT = 6, pollenDe = e => Object.keys(e.fleurs).reduce((a, k) => a + (PL[k].pollen ? e.fleurs[k] : 0), 0);
export function donnerPollen(e, t) { if (pollenDe(e) < POLLEN_FAUT) return non(`Il te faut ${POLLEN_FAUT} fleurs à pollen.`); let n = POLLEN_FAUT; for (const k in e.fleurs) if (PL[k].pollen) { const q = min(n, e.fleurs[k]); e.fleurs[k] -= q; n -= q; } soigner(e, 'pollen', .1, t, 3600e3); return oui('Tes ruches se régalent : nectar +10 %'); }

// ---------- Une année, un hiver ----------
export const estHiver = (e, t) => !!e.an && J.saison(e, t).i === 3;
const annee = (e, t) => floor((t - e.an) / (4 * J.DUREE_SAISON));
export function hiver(e, t) { const a = J.saison(e, t).fin; if (!e.hiver || abs(e.hiver.fin - a) > 5000) e.hiver = { fin: a, a: annee(e, t), p: {}, v: 0, c: 0, m: 0, g: 0, d: null }; return e.hiver; }
export const ruchesDe = e => e.bat.filter(b => b.type === 'ruche' && b.niv);
const M = e => J.nivMaison(e);

// Peser : une ruche sous 30 kg n'a pas assez de miel pour attendre le printemps.
export const LEGERE = 30;
export function poids(e, b, t) { const h = hiver(e, t), x = Math.sin((b.id + 1) * 127.1 + round(h.fin / 1000) * 3.7) * 43758.5; return 23 + round((x - floor(x)) * 19); }
export const prixCandi = e => 8 * M(e) ** 2 + 12;
export const etatPesee = (e, t) => { const h = hiver(e, t), l = ruchesDe(e), reste = l.filter(b => !h.p[b.id]), maigres = l.filter(b => h.p[b.id] === 1 && poids(e, b, t) < LEGERE); return { l, reste, maigres, fini: l.length > 0 && !reste.length && !maigres.length }; };
const finPesee = (e, t) => { const f = etatPesee(e, t).fini; if (f && !hiver(e, t).pf) { hiver(e, t).pf = 1; soigner(e, 'candi', .1, t); e.gelee += 1; return true; } return false; };
export function peser(e, i, t) { const h = hiver(e, t), b = ruchesDe(e).find(q => q.id === i); if (!estHiver(e, t) || !b || h.p[i]) return non(''); h.p[i] = 1; return oui('', { kg: poids(e, b, t), fini: finPesee(e, t) }); }
export function nourrir(e, i, t) { const h = hiver(e, t), b = ruchesDe(e).find(q => q.id === i); if (!estHiver(e, t) || !b || h.p[i] !== 1) return non(''); const c = prixCandi(e); if (e.res.francs < c) return non('Il te manque : francs'); e.res.francs -= c; h.p[i] = 2; return oui('', { fini: finPesee(e, t) }); }

// Le varroa : sans couvain, le traitement touche tous les parasites. Cinq millilitres par ruelle, ni plus ni moins.
export const RUELLES = 5, DOSE = 5;
export const pointsDose = ml => abs(ml - DOSE) < .35 ? 3 : abs(ml - DOSE) < .9 ? 2 : abs(ml - DOSE) < 1.8 ? 1 : 0;
export function traiter(e, doses, t) { const h = hiver(e, t); if (!estHiver(e, t) || h.v) return non(''); const s = doses.reduce((a, d) => a + pointsDose(d), 0), et = s >= 13 ? 3 : s >= 8 ? 2 : 1; h.v = et; soigner(e, 'varroa', .05 * et, t); e.gelee += et; return oui('', { et, k: 5 * et }); }

// Les cadres : la cire fondue l'hiver devient les rayons du printemps.
export const CADRES_MAX = 5, coutCadre = e => ({ bois: 20 * M(e) ** 2 + 20, cire: 6 + 2 * M(e) });
export function peutCadre(e, t) { const c = coutCadre(e); return hiver(e, t).c >= CADRES_MAX ? 'Tous tes cadres sont prêts' : e.res.bois < c.bois ? 'Il te manque : bois' : e.cire < c.cire ? 'Il te manque de la cire. Fais du miel !' : ''; }
export function cadre(e, t) { if (!estHiver(e, t)) return non(''); const r = peutCadre(e, t), c = coutCadre(e), h = hiver(e, t); if (r) return non(r); e.res.bois -= c.bois; e.cire -= c.cire; h.c++; soigner(e, 'cadres', .03 * h.c, t); return oui('', { n: h.c }); }

// Le marché de Noël : chaque client décrit ce qu'il cherche. Bien servi, il paie double.
export const CLIENTS_NOEL = 6, NOEL = 2;
const clair = k => { const c = J.couleurMiel(k.slice(2)).match(/\d+/g).map(Number); return c[0] * .3 + c[1] * .6 + c[2] * .1; };
const VOEUX = { bougie: ['De quoi éclairer le réveillon.', 'Une petite flamme pour la table.'], pain: ['Quelque chose à croquer, qui sent les épices.', 'Un goûter pour les enfants.'], hydromel: ['Une bouteille pour trinquer.', 'De quoi réchauffer grand-père.'], creme: ['Un cadeau pour la salle de bains.', 'Quelque chose de doux pour les mains.'] };
function voeu(e, k, l) { // une phrase qui ne va qu'à cet article-là, parmi les trois proposés
  if (k[0] === 'p') { const v = VOEUX[k.slice(2)]; return v[floor(J.hasard(e) * v.length)]; }
  const miel = q => q[0] === 'm', pl = q => miel(q) ? q.slice(2).split('+') : [], de = n => (/^[aeiouyéèêh]/.test(n) ? 'd’' : 'de ') + n, m = l.filter(miel), c = clair(k), P = q => J.prixArt(e, q), v = [
    ...pl(k).map(p => [`Un miel au parfum ${de(PL[p].nom.toLowerCase())}.`, q => pl(q).includes(p)]),
    ['Le miel le plus clair, s’il te plaît.', q => miel(q) && clair(q) < c + 14 && m.length > 1 && m.every(x => x === k || clair(x) > c)], ['J’aime les miels bien foncés.', q => miel(q) && clair(q) > c - 14 && m.length > 1 && m.every(x => x === k || clair(x) < c)],
    ['Une recette secrète, introuvable ailleurs.', q => miel(q) && !!ACC[q.slice(2)]], ['Un miel tout simple, d’une seule fleur.', q => pl(q).length === 1 && !ACC[q.slice(2)]], ['Un mélange de fleurs.', q => pl(q).length > 1], ['Un miel rare, pour quelqu’un d’important.', q => miel(q) && J.pureRare(pl(q))], ['Un pot de miel, tout simplement.', miel],
  ].filter(([, f]) => f(k) && l.every(q => q === k || !f(q)));
  if (v.length) return v[floor(J.hasard(e) * v.length)][0]; return l.every(q => q === k || P(q) > P(k)) ? 'Un petit cadeau, pas trop cher.' : l.every(q => q === k || P(q) < P(k)) ? 'Le plus beau cadeau de l’étal, peu importe le prix.' : '';
}
export function demandeNoel(e, t) {
  const h = hiver(e, t); if (h.m >= CLIENTS_NOEL) return null; if (h.d && h.d.l.some(k => J.stockArt(e, k) > 0) && J.stockArt(e, h.d.k) > 0) return h.d; const a = J.articles(e); if (!a.length) return h.d = null;
  const au = l => l[floor(J.hasard(e) * l.length)]; let k, l, mot; for (let essai = 0; essai < 25 && !mot; essai++) { k = au(a); l = [k]; const mx = essai < 20 ? 3 : 2; for (let i = 0; i < 30 && l.length < min(mx, a.length); i++) { const q = au(a); if (!l.includes(q)) l.push(q); } mot = voeu(e, k, l); } mot ||= 'Un joli cadeau fait main.'; const n = 1 + floor(J.hasard(e) * min(1 + 2 * M(e), J.stockArt(e, k))); l.sort(); return h.d = { k, l, mot, n, q: floor(J.hasard(e) * 8) };
}
export function servir(e, k, t) { const h = hiver(e, t), d = h.d; if (!estHiver(e, t) || !d || !d.l.includes(k)) return non(''); const ok = k === d.k, n = min(d.n, J.stockArt(e, k)); if (n < 1) return non('Tu n’en as plus.'); const f = round(J.prixArt(e, k) * n * (ok ? NOEL : 1)); if (k[0] === 'm') e.miels[k.slice(2)].n -= n; else e.prod[k.slice(2)].n -= n; e.res.francs += f; e.renom += ok ? 6 : 2; if (ok) h.g++; h.m++; h.d = null; const fini = h.m >= CLIENTS_NOEL; if (fini) e.gelee += h.g; return oui('', { juste: ok, f, n, bon: d.k, fini, g: h.g }); }

export const aFaire = (e, t) => { if (!estHiver(e, t)) return 0; const h = hiver(e, t); return (etatPesee(e, t).fini ? 0 : 1) + (h.v ? 0 : 1) + (h.c >= CADRES_MAX ? 0 : 1) + (h.m >= CLIENTS_NOEL ? 0 : 1); };
