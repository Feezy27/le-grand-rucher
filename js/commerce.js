// Le commerce : la boutique qui vend toute seule, les commandes et contrats, les produits dérivés.
// Un article s'écrit 'm:trefle+colza' (un miel), 'p:bougie' (un produit) ou 'f:lavande' (n'importe quel miel avec cette fleur).
import * as J from './regles.js';
import { PRODUITS, PR, CLIENTS, DECOS, PL } from './contenu.js';
const { max, min, floor, round, ceil, pow } = Math, oui = (texte = '', plus) => ({ ok: true, texte, ...plus }), non = texte => ({ ok: false, texte }), type = k => k[0], id = k => k.slice(2);
export const debutCommerce = t => ({ shop: { maj: t, ray: [], caisse: 0, deco: {}, acc: 0, vendus: 0 }, prod: {}, cire: 0, faits: 0, cmd: { l: [], pro: 0, faites: {}, livrees: 0, contrat: null, offre: null } });
export const nomArt = (k, n = 1) => type(k) === 'p' && n > 1 ? PR[id(k)].plur : type(k) === 'm' ? J.nomMiel(id(k)) : type(k) === 'p' ? PR[id(k)].nom : `Miel avec : ${PL[id(k)].nom}`;
export const stockArt = (e, k) => type(k) === 'm' ? e.miels[id(k)]?.n || 0 : type(k) === 'p' ? e.prod[id(k)]?.n || 0 : J.mielPour(e, id(k)).reduce((a, c) => a + e.miels[c].n, 0);
export const prixArt = (e, k) => type(k) === 'm' ? J.prix(e, id(k)) : type(k) === 'p' ? round(e.prod[id(k)]?.v || valeurProd(e, PR[id(k)], null)) : J.prix(e, id(k));
export const articles = e => [...Object.keys(e.miels).filter(c => e.miels[c].n > 0).map(c => 'm:' + c), ...PRODUITS.filter(p => e.prod[p.id]?.n > 0).map(p => 'p:' + p.id)].sort((a, b) => prixArt(e, b) - prixArt(e, a));
function prendre(e, k, n) { if (type(k) === 'm') e.miels[id(k)].n -= n; else if (type(k) === 'p') e.prod[id(k)].n -= n; else for (const c of J.mielPour(e, id(k))) { const q = min(n, e.miels[c].n); e.miels[c].n -= q; n -= q; if (!n) break; } }
function rendre(e, k, n) { if (type(k) === 'm') e.miels[id(k)].n += n; else (e.prod[id(k)] ||= { n: 0, v: 0 }).n += n; }

// Pour livrer, les pots déjà en rayon comptent aussi : on prend d'abord dans la réserve.
const vaPour = (k, r) => r.k === k || type(k) === 'f' && type(r.k) === 'm' && id(r.k).split('+').includes(id(k)), enRayon = (e, k) => e.shop.ray.filter(r => r?.n && vaPour(k, r));
export const stockLiv = (e, k) => stockArt(e, k) + enRayon(e, k).reduce((a, r) => a + r.n, 0);
function sortirDuStock(e, k, n) { const a = min(n, stockArt(e, k)); if (a) prendre(e, k, a); n -= a; for (const r of enRayon(e, k)) { const q = min(n, r.n); r.n -= q; n -= q; } }

// ---------- La boutique ----------
export const nivBoutique = e => J.nivType(e, 'marche');
export const nbRayons = n => [0, 2, 2, 3, 3, 4, 5, 5, 6][n], capRayon = n => 10 + 5 * n;
export const TARIFS = [{ nom: 'Petit prix', k: 1, w: 1.7 }, { nom: 'Prix normal', k: 1.25, w: 1 }, { nom: 'Prix fort', k: 1.6, w: .5 }];
export const charme = e => DECOS.reduce((a, d) => a + (e.shop.deco[d.id] ? d.charme : 0), 0);
// Clients par minute : plus de rayons garnis, plus de charme, des prix plus doux, et ça défile.
export function affluence(e) { const n = nivBoutique(e), l = e.shop.ray.filter(r => r?.n > 0); if (!n || !l.length) return 0; return (.16 + .09 * n) * (1 + charme(e) / 100) * (1 + J.bonusLieu(e, 'cote')) * (.55 + .45 * l.length / nbRayons(n)) * l.reduce((a, r) => a + TARIFS[r.p].w, 0) / l.length; }
export function avancerBoutique(e, t) {
  const s = e.shop; let m = max(0, min(1440, (t - s.maj) / 60000)), v = 0; s.maj = t;
  for (let i = 0; i < 600 && m > 0; i++) { const a = affluence(e); if (!a) break; const d = (1 - s.acc) / a; if (d > m) { s.acc += m * a; break; } m -= d; s.acc = 0; const l = s.ray.filter(r => r?.n > 0), tot = l.reduce((x, r) => x + TARIFS[r.p].w, 0); let q = J.hasard(e) * tot, r = l[0]; for (const x of l) { r = x; q -= TARIFS[x.p].w; if (q <= 0) break; } r.n--; s.caisse += round(prixArt(e, r.k) * TARIFS[r.p].k); s.vendus++; v++; }
  return v;
}
export function encaisserBoutique(e) { const n = e.shop.caisse; if (n < 1) return non('La caisse est vide.'); e.shop.caisse = 0; e.res.francs += n; return oui('', { n }); }
export function garnir(e, i, k, n) {
  const N = nivBoutique(e), s = e.shop, r = s.ray[i]; if (i >= nbRayons(N)) return non('Agrandis ta boutique.'); if (r && r.k !== k) { rendre(e, r.k, r.n); s.ray[i] = null; } const a = s.ray[i] || { k, n: 0, p: r?.p ?? 1 }; n = min(n, stockArt(e, k), capRayon(N) - a.n); if (n < 1 && !a.n) return non('Rien à mettre en rayon.'); if (n > 0) { prendre(e, k, n); a.n += n; e.shop.mis = 1; } s.ray[i] = a; return oui('', { n });
}
export function viderRayon(e, i) { const r = e.shop.ray[i]; if (!r) return non(''); rendre(e, r.k, r.n); e.shop.ray[i] = null; return oui(); }
export function tarif(e, i, p) { const r = e.shop.ray[i]; if (r) r.p = p; return oui(); }
// Tout remplir : on complète les rayons, puis on ajoute ce qu'on a de plus cher. Un pot de chaque miel reste en réserve.
export function toutGarnir(e) {
  const N = nivBoutique(e), s = e.shop; let n = 0; const garde = articles(e).some(k => stockArt(e, k) > 1) ? 1 : 0, dispo = k => stockArt(e, k) - (type(k) === 'm' ? garde : 0);
  for (let i = 0; i < nbRayons(N); i++) { const r = s.ray[i]; if (r && (r.n || dispo(r.k) > 0) && dispo(r.k) > 0) n += garnir(e, i, r.k, dispo(r.k)).n || 0; }
  for (let i = 0; i < nbRayons(N); i++) { if (s.ray[i]?.n) continue; const k = articles(e).find(k => dispo(k) > 0 && !s.ray.some(r => r?.n && r.k === k)); if (k) n += garnir(e, i, k, dispo(k)).n || 0; }
  return n ? oui(`${n} article${n > 1 ? 's' : ''} en rayon`, { n }) : non('Rien de plus à mettre en rayon. Fais du miel !');
}
export function decorer(e, d) { const D = DECOS.find(x => x.id === d), s = e.shop; if (!D || s.deco[d]) return non(''); if (nivBoutique(e) < D.niv) return non(`Boutique niveau ${D.niv} requise`); if (e.res.francs < D.francs) return non('Il te manque : francs'); e.res.francs -= D.francs; s.deco[d] = 1; e.renom += D.charme * 3; return oui(`${D.nom} : clients +${D.charme} %`); }

// ---------- Les produits dérivés ----------
const nivAtelier = (e, p) => J.nivType(e, p.bat);
export function valeurProd(e, p, cle) { const n = max(1, nivAtelier(e, p)), m = cle ? J.prix(e, cle) : 12; return (p.base * pow(1.2, n - 1) + m * (p.part || 0)) * (1 + .06 * (n - 1)) * (1 + J.bonusLieu(e, 'collines')); }
export const maxProd = (e, p, cle) => { const n = nivAtelier(e, p); return max(0, min(4 + 4 * n, p.cire ? floor(e.cire / p.cire) : 1e9, p.miel ? floor((e.miels[cle]?.n || 0) / p.miel) : 1e9)); };
export const dureeProd = (e, p, k) => round(p.t * pow(k, .7) * (1 - .06 * (max(1, nivAtelier(e, p)) - 1)));
export function fabriquer(e, b, cle, k, t) {
  const p = PRODUITS.find(q => q.bat === b.type); if (!p || !b.niv) return non(''); if (b.lot) return non('L’atelier est occupé.'); const mx = maxProd(e, p, cle); if (mx < 1) return non(p.cire && e.cire < p.cire ? 'Il te manque de la cire. Fais du miel !' : 'Il te manque du miel.'); k = max(1, min(floor(k) || 1, mx));
  const v = valeurProd(e, p, p.miel ? cle : null); if (p.cire) e.cire -= p.cire * k; if (p.miel) e.miels[cle].n -= p.miel * k; b.lot = { n: p.fait * k, v, debut: t, fin: t + dureeProd(e, p, k) * 1000 }; return oui();
}
export function sortirProd(e, b, t) { const l = b.lot, p = PRODUITS.find(q => q.bat === b.type); if (!l || l.fin > t) return non(''); const s = e.prod[p.id] ||= { n: 0, v: 0 }; s.v = (s.v * s.n + l.v * l.n) / (s.n + l.n); s.n += l.n; e.faits += l.n; b.lot = null; return oui('', { p, n: l.n }); }

// ---------- Commandes et contrats ----------
export const CMD_MAX = 3, CMD_TOUS = 1500000, JOUR = 86400000;
const entre = (e, a, b) => a + J.hasard(e) * (b - a), tirer = (e, l) => l[floor(J.hasard(e) * l.length)];
export const client = c => CLIENTS.find(x => x.id === c);
function envie(e, c, facile) {
  const pr = PRODUITS.filter(p => c.prod.includes(p.id) && nivAtelier(e, p)); if (pr.length && !facile && J.hasard(e) < .6) return 'p:' + tirer(e, pr).id;
  const l = Object.keys(e.miels); if (facile || !l.length) { const k = l.sort((a, b) => e.miels[b].n - e.miels[a].n)[0]; return k ? 'm:' + k : null; } if (J.hasard(e) < .5) return 'm:' + tirer(e, l.sort((a, b) => J.valeur(b) - J.valeur(a)).slice(0, 8)); const v = Object.keys(e.vues).filter(p => !PL[p].pollen); return 'f:' + tirer(e, v);
}
const mesure = (e, k) => { const pots = J.nbPots(e); return type(k) === 'p' ? round(entre(e, 3, 4 + 3 * nivAtelier(e, PR[id(k)]))) : round(pots * entre(e, .8, 2.6)); };
function nouvelleCommande(e, t, facile) {
  const M = J.nivMaison(e), c = tirer(e, CLIENTS.filter(x => x.niv <= M && !e.cmd.l.some(q => q.c === x.id))); if (!c) return null; const k = envie(e, c, facile); if (!k) return null; const n = facile ? 3 : mesure(e, k), h = facile ? 24 : round(entre(e, 8, 24)), f = prixArt(e, k) * n * (type(k) === 'f' ? 2.5 : 2.1) + 12 * M * M;
  const q = { id: e.prochain++, c: c.id, k, n, debut: t, fin: t + h * 3600e3, prime: { francs: max(20, round(f / 10) * 10), gelee: 1 + floor(M / 2), renom: 8 + 4 * M } }; e.cmd.l.push(q); return q;
}
export function avancerCommandes(e, t, ev) {
  const c = e.cmd; if (!nivBoutique(e) || !Object.keys(e.miels).length) return; if (!c.pro) { nouvelleCommande(e, t, true); c.pro = t + CMD_TOUS; ev.push({ t: 'commande' }); }
  const av = c.l.length; c.l = c.l.filter(q => q.fin > t); if (c.l.length < av) ev.push({ t: 'cmdperdue' });
  if (t - c.pro > CMD_TOUS * 6) c.pro = t - CMD_TOUS * 6; while (c.pro <= t) { c.pro += CMD_TOUS * (.6 + J.hasard(e) * .8); if (c.l.length < CMD_MAX && nouvelleCommande(e, t)) ev.push({ t: 'commande' }); }
  if (c.contrat && t > c.contrat.fin) { c.contrat = null; ev.push({ t: 'contratperdu' }); }
}
const payer = (e, p) => { e.res.francs += p.francs; e.gelee += p.gelee || 0; e.renom += p.renom || 0; };
export const peutLivrer = (e, q) => stockLiv(e, q.k) >= q.n;
export function livrerCommande(e, i, t) {
  const c = e.cmd, q = c.l.find(x => x.id === i); if (!q) return non(''); if (!peutLivrer(e, q)) return non('Il te manque des articles.'); sortirDuStock(e, q.k, q.n); payer(e, q.prime); c.l = c.l.filter(x => x !== q); c.livrees++; const f = c.faites[q.c] = (c.faites[q.c] || 0) + 1; if (c.l.length < CMD_MAX && c.pro - t > 600000) c.pro = t + 600000;
  let offre = false; if (f % 3 === 0 && !c.contrat && !c.offre) { const n = max(3, round(q.n * .8)), p = round(prixArt(e, q.k) * n * (type(q.k) === 'f' ? 2.3 : 1.9) / 10) * 10; c.offre = { c: q.c, k: q.k, n, total: 5, fait: 0, prime: { francs: max(20, p), renom: 10 }, bonus: { francs: max(100, p * 4), gelee: 10 + 2 * J.nivMaison(e), renom: 60 + 20 * J.nivMaison(e) } }; offre = true; }
  return oui('', { p: q.prime, c: q.c, coeurs: f, offre });
}
export function signer(e, t) { const c = e.cmd; if (!c.offre || c.contrat) return non(''); c.contrat = { ...c.offre, fin: t + JOUR }; c.offre = null; return oui('Contrat signé !'); }
export function refuser(e) { e.cmd.offre = null; return oui(); }
export const contratOuvert = (k, t) => t >= k.fin - JOUR;
export function livrerContrat(e, t) { const c = e.cmd, k = c.contrat; if (!k || !contratOuvert(k, t)) return non('C’est déjà livré pour aujourd’hui.'); if (!peutLivrer(e, k)) return non('Il te manque des articles.'); sortirDuStock(e, k.k, k.n); payer(e, k.prime); k.fait++; k.fin += JOUR; if (k.fait < k.total) return oui('', { p: k.prime, k }); payer(e, k.bonus); c.contrat = null; return oui('', { p: k.bonus, k, fini: true }); }
