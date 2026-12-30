// Les lieux secrets : on y entre, on les restaure pour un bonus permanent, et chacun a son activité.
// Et les marchands des carrefours, et les coffres des sites.
import * as J from './regles.js';
import { REG, REGIONS, PLANTES, PL } from './contenu.js';
import { CARREFOURS, SITES } from './reseau.js';
const { floor, round, min, max } = Math, oui = (texte = '', plus) => ({ ok: true, texte, ...plus }), non = texte => ({ ok: false, texte });
export const LIEU_MAX = 3, JOUR20 = 72000000;
export const SECRETS = {
  foret: { nom: 'Le Vieux Chêne', qui: 'Hulotte', bonus: n => `Nectar des ruches +${8 * n} %`, k: .08, act: 'Les énigmes du hibou', mot: 'Il connaît toutes les fleurs. Et toi ?', gain: 'Gelée royale et nectar', ic: 'nectar' },
  montagne: { nom: 'Le Refuge du Sommet', qui: 'Alizée', bonus: n => `+${n} fleur${n > 1 ? 's' : ''} à chaque cueillette`, k: 1, act: 'La longue-vue', mot: 'De là-haut, on voit toute l’île.', gain: 'Montre un trésor caché', ic: 'fleur' },
  collines: { nom: 'Le Moulin', qui: 'Anselme', bonus: n => `Produits des ateliers +${10 * n} % de valeur`, k: .1, act: 'Arrêter les ailes', mot: 'Arrête la flèche dans la zone dorée.', gain: 'Pains d’épices et francs', ic: 'pain' },
  cote: { nom: 'Le Phare', qui: 'Corentin', bonus: n => `Clients de ta boutique +${12 * n} %`, k: .12, act: 'Le navire marchand', mot: 'Il paie bien plus cher qu’au village.', gain: 'Vends tes miels plus cher', ic: 'sac' },
  marais: { nom: 'La Cabane sur pilotis', qui: 'Salicaire', bonus: n => `Miel prêt ${10 * n} % plus vite`, k: .1, act: 'Le troc de l’herboriste', mot: 'Elle garde des fleurs de toutes les saisons.', gain: 'Échange tes fleurs', ic: 'fleur' },
  lande: { nom: 'La Crypte aux cristaux', qui: '', bonus: n => `Ruchers des régions +${10 * n} %`, k: .1, act: 'La musique des cristaux', mot: 'Écoute, puis rejoue la mélodie.', gain: 'Gelée royale', ic: 'gelee' },
};
const L = (e, id) => e.lieux[id] ||= { n: 0, h: 0 };
export const nivLieu = (e, id) => e.lieux?.[id]?.n || 0, bonusLieu = (e, id) => nivLieu(e, id) * SECRETS[id].k;
export const lieuPret = (e, id, t) => (e.lieux[id]?.h || 0) <= t;
export function coutLieu(id, n) { const d = REG[id].diff ** .8, k = [0, 1, 5, 24][n]; return { francs: round(350 * d * k / 10) * 10, bois: round(110 * d * k ** .85 / 10) * 10, ...(n > 1 ? { pierre: round(60 * d * k ** .85 / 10) * 10 } : {}) }; }
export function peutRestaurer(e, id) { const n = nivLieu(e, id) + 1; if (n > LIEU_MAX) return 'Déjà restauré'; const c = coutLieu(id, n), m = Object.keys(c).filter(k => e.res[k] < c[k]); return m.length ? `Il te manque : ${m.map(k => J.NOMRES[k]).join(', ')}` : ''; }
export function restaurer(e, id, t) { const r = peutRestaurer(e, id); if (r) return non(r); if (id === 'lande') for (const k of REGIONS) if (e.regions[k.id].niv) { e.regions[k.id].acc = J.attenteRucher(e, k.id, t); e.regions[k.id].maj = t; } if (id === 'foret') J.solder(e, t); const l = L(e, id), c = coutLieu(id, l.n + 1); for (const k in c) e.res[k] -= c[k]; l.n++; e.renom += 50 * l.n; return oui('', { n: l.n }); }
const fini = (e, id, t, d = JOUR20) => { L(e, id).h = t + d; e.act = (e.act || 0) + 1; }, M = e => J.nivMaison(e), alea = (e, l) => l[floor(J.hasard(e) * l.length)];
const donner = (e, g) => { for (const k in g) if (k === 'pain') { const s = e.prod.pain ||= { n: 0, v: 0 }, v = 14 + 10 * M(e); s.v = (s.v * s.n + v * g.pain) / (s.n + g.pain); s.n += g.pain; } else if (k === 'nectar') g[k] = J.gagner(e, 'nectar', g[k]); else if (k === 'gelee') e.gelee += g[k]; else e.res[k] += g[k]; return g; };

// Le hibou : trois énigmes, tirées des plantes que tu as trouvées.
export function enigmes(e) { const c = Object.keys(e.vues), l = []; for (let i = 0; i < 3; i++) { const b = alea(e, c.filter(k => !l.some(q => q.b === k))) || c[0], ch = [b]; while (ch.length < 3) { const k = alea(e, PLANTES).id; if (!ch.includes(k)) ch.push(k); } for (let k = 2; k > 0; k--) { const j = floor(J.hasard(e) * (k + 1)); [ch[k], ch[j]] = [ch[j], ch[k]]; } l.push({ b, ch, vers: PL[b].vers }); } return l; }
export function finEnigmes(e, bon, t) { if (!lieuPret(e, 'foret', t)) return non(''); fini(e, 'foret', t); return oui('', { p: donner(e, { gelee: 1 + 2 * bon, nectar: 40 * M(e) * bon }) }); }
// La longue-vue : un coffre jamais ouvert, sinon une plante inconnue en fleur.
export function longuevue(e, O, t) { if (!lieuPret(e, 'montagne', t)) return non(''); const c = O.coffres.filter(q => !e.pris[q.id]), f = O.spots.filter(q => !e.vues[q.pl] && J.enFleur(e, q.pl, t)), o = c.length && (!f.length || J.hasard(e) < .6) ? { ...alea(e, c), type: 'coffre' } : f.length ? { ...alea(e, f), type: 'plante' } : null; if (!o) return non('Tu as déjà tout trouvé sur l’île !'); fini(e, 'montagne', t, 3600000); return oui('', { o }); }
// Le moulin : plus on s'arrête près du milieu de la zone dorée, plus on gagne.
export function ailes(e, ecart, t) { if (!lieuPret(e, 'collines', t)) return non(''); fini(e, 'collines', t); const k = ecart < 9 ? 3 : ecart < 24 ? 2 : 1; return oui('', { k, p: donner(e, { pain: 3 * k, francs: 40 * M(e) ** 2 * k, gelee: k > 2 ? 4 : 1 }) }); }
// Le navire : un seul chargement par jour.
export const NAVIRE = 1.5, cale = e => 10 + 5 * M(e) + 5 * nivLieu(e, 'cote');
export const prixNavire = (e, k, n) => round(J.prixArt(e, k) * NAVIRE * n);
export function charger(e, k, n, t) { if (!lieuPret(e, 'cote', t)) return non(''); n = min(n, cale(e), J.stockArt(e, k)); if (n < 1) return non('Rien à charger.'); const f = prixNavire(e, k, n); if (k[0] === 'm') e.miels[k.slice(2)].n -= n; else e.prod[k.slice(2)].n -= n; e.res.francs += f; fini(e, 'cote', t); return oui('', { f, n }); }
// L'herboriste : des fleurs communes contre une plus rare, même hors saison.
export const TROCS = 4, tauxTroc = (a, b) => max(3, round(4 * PL[b].r ** 1.35 / PL[a].r ** .8) + (PL[a].r === PL[b].r ? 2 : 0));
export const trocsReste = (e, t) => lieuPret(e, 'marais', t) ? TROCS - (L(e, 'marais').c || 0) : 0;
export function troquer(e, a, b, t) { if (trocsReste(e, t) < 1) return non('Reviens demain.'); const n = tauxTroc(a, b); if (!e.vues[b] || a === b || (e.fleurs[a] || 0) < n) return non(`Il te faut ${n} × ${PL[a].nom}`); e.fleurs[a] -= n; e.fleurs[b] = (e.fleurs[b] || 0) + J.FLEURS; const l = L(e, 'marais'); l.c = (l.c || 0) + 1; if (l.c >= TROCS) { l.c = 0; fini(e, 'marais', t); } return oui(`+${J.FLEURS} ${PL[b].nom}`); }
// Les cristaux : une mélodie qui s'allonge. s : le nombre de notes réussies.
export function musique(e, s, t) { if (!lieuPret(e, 'lande', t)) return non(''); fini(e, 'lande', t); return oui('', { p: donner(e, { gelee: 1 + s * 2, francs: 15 * s * M(e) ** 2 }) }); }

// ---------- Les marchands ----------
export const jourDe = t => floor((t - 14400000) / 86400000);
const deja = (e, id, t) => { const m = e.mar[id]; return m?.j === jourDe(t) ? m.n : 0; }, note = (e, id, n, t) => e.mar[id] = { j: jourDe(t), n: deja(e, id, t) + n };
const LOTS = { bucheron: ['bois', 1.2], pierre: ['pierre', 2], nectar: ['nectar', 1.1], cire: ['cire', 9] };
export const MOTS = { bucheron: 'Du bois sec, déjà coupé !', pierre: 'Ma pierre tient mille ans.', nectar: 'Du nectar tout frais du pré.', cire: 'La meilleure cire de l’île.', fleurs: 'Mes serres fleurissent toute l’année.', auberge: 'Mes clients ont faim ! Je paie bien.' };
export const LOTS_JOUR = 5;
export function offre(e, id, t) { const [r, p] = LOTS[id], n = r === 'cire' ? 6 + 4 * M(e) : max(20, round(J.capacite(e) * .1 / 10) * 10); return { r, n, prix: round(n * p), reste: LOTS_JOUR - deja(e, id, t) }; }
export function acheter(e, id, t) { const o = offre(e, id, t); if (o.reste < 1) return non('Je n’en ai plus. Reviens demain !'); if (e.res.francs < o.prix) return non('Il te manque : francs'); if (o.r === 'cire') e.cire += o.n; else { if (e.res[o.r] + o.n > J.capacite(e)) return non('Ton entrepôt est trop plein.'); e.res[o.r] += o.n; } e.res.francs -= o.prix; note(e, id, 1, t); return oui('', { o }); }
export const prixFleur = pl => [0, 12, 40, 120, 400][PL[pl].r];
export const bouquets = (e, t) => 6 - deja(e, 'fleurs', t);
export function acheterFleur(e, pl, t) { if (bouquets(e, t) < 1) return non('Plus de bouquets. Reviens demain !'); if (!e.vues[pl]) return non(''); if (e.res.francs < prixFleur(pl)) return non('Il te manque : francs'); e.res.francs -= prixFleur(pl); e.fleurs[pl] = (e.fleurs[pl] || 0) + J.FLEURS; note(e, 'fleurs', 1, t); return oui(`+${J.FLEURS} ${PL[pl].nom}`); }
export const AUBERGE = 1.3, appetit = (e, t) => max(0, 5 + 3 * M(e) - deja(e, 'auberge', t));
export function vendreAuberge(e, k, n, t) { n = min(n, appetit(e, t), J.stockArt(e, k)); if (n < 1) return non('Reviens demain !'); const f = round(J.prixArt(e, k) * AUBERGE * n); if (k[0] === 'm') e.miels[k.slice(2)].n -= n; else e.prod[k.slice(2)].n -= n; e.res.francs += f; note(e, 'auberge', n, t); return oui('', { f, n }); }

// ---------- Découvertes ----------
export const ENDROITS = [...CARREFOURS.map(c => ({ ...c, type: 'marchand' })), ...SITES.map(s => ({ ...s, type: 'site' }))];
export function trouver(e, id) { if (e.sites[id]) return false; e.sites[id] = 1; e.renom += 25; return true; }
export function coffreJour(e, id, t) { if (J.cueilli(e, id, t)) return non(''); e.pris[id] = t + JOUR20; const p = donner(e, { francs: 50 * M(e) ** 2, gelee: 3 }); return oui(`+${p.francs} francs, +3 gelée royale`); }
