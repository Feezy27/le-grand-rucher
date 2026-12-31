// Règles du jeu. Aucun affichage : tout se teste sans navigateur. Le temps est celui de l'horloge, en millisecondes.
import { REGIONS, REG, PLANTES, PL, ACC, BATS, DUREES, NIVEAU_MAX, EQUIP, CONCOURS, VILLES, RIVAUX, SAISONS, STAGIAIRES } from './contenu.js';
import { debutCommerce, avancerBoutique, avancerCommandes } from './commerce.js';
export * from './commerce.js';
export { NIVEAU_MAX };
import { forme, avancerForme } from './hiver.js';
export * from './hiver.js';
import { bonusLieu, nivLieu, coffreJour, SECRETS } from './lieux.js';
export * from './lieux.js';
export const VERSION = 17, CASE = 4, BORD = 9;
const oui = (texte = '', plus) => ({ ok: true, texte, ...plus }), non = texte => ({ ok: false, texte });
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
export const LOOK = { sexe: 0, corps: 1, peau: 1, yeux: 3, coiffure: 0, cheveux: 1, barbe: 0, chapeau: 2, tenue: 0, c1: 0, c2: 3, acc: 0 };

export function nouveau(nom = 'Camille', village = 'Bourdonnay', look = LOOK, t = Date.now()) {
  return { version: VERSION, nom, village, look: { ...look }, cree: t, t, graine: (t % 2147483000) | 0, res: { francs: 150, nectar: 40, bois: 40, pierre: 0 }, gelee: 10,
    fleurs: {}, vues: {}, miels: {}, renom: 0, prochain: 10, lots: [],
    bat: [{ id: 1, type: 'maison', niv: 1, x: -1, z: -5, maj: t }, { id: 2, type: 'ruche', niv: 1, x: 3, z: 0, maj: t - 150000 }, { id: 3, type: 'miellerie', niv: 1, x: -5, z: 0, maj: t }, { id: 4, type: 'entrepot', niv: 1, x: 3, z: -5, maj: t }],
    regions: Object.fromEntries(REGIONS.map(r => [r.id, { vue: r.id === 'vallee', niv: 0, maj: 0, nid: { pv: pvNid(r), renait: 0 }, coffres: 0, lieu: false, demande: 0 }])),
    villes: {}, equip: { bottes: 1, besace: 1, enfumoir: 1, combi: 1 }, equipFin: null, concours: { gagnes: 0, cours: null }, quete: 0, pris: {}, vendu: 0, nids: 0, pas: 0, pos: null, an: 0, coupes: 0, mines: 0, vu: {}, equipe: [], attente: [], frelons: [], prochainNid: 0, essaims: 0, perdues: 0, ...debutCommerce(t), lieux: {}, sites: {}, mar: {}, act: 0, hiver: null, forme: {} };
}
export function hasard(e) { e.graine = (e.graine + 0x6D2B79F5) | 0; let t = e.graine; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ---------- Village ----------
export const nivMaison = e => e.bat.find(b => b.type === 'maison').niv;
export const nivType = (e, type) => Math.max(0, ...e.bat.filter(b => b.type === type).map(b => b.niv));
const PLACE = [250, 500, 1100, 2500, 5500, 12000, 26000, 56000, 120000];
export const capacite = e => { const l = e.bat.filter(b => b.type === 'entrepot' && b.niv); return l.length ? l.reduce((a, b) => a + PLACE[b.niv], 0) : PLACE[0]; }; // deux entrepôts : les places s’ajoutent
// Celui qu’il vaut mieux agrandir : le plus petit, s’il n’est pas déjà en travaux.
export const deuxieme = e => nivMaison(e) >= 3 && nbPoses(e, 'entrepot') < nbPermis(e, 'entrepot');
const plein = (e, r) => `Entrepôt plein de ${NOMRES[r]}. ${deuxieme(e) ? 'Construis-en un deuxième.' : 'Agrandis-le.'}`;
export const petitEntrepot = e => { const l = e.bat.filter(b => b.type === 'entrepot' && b.niv).sort((a, b) => a.niv - b.niv); return l.find(b => !enTravaux(e, b)) || l[0]; };
export const nbPermis = (e, type) => BATS[type].nb[nivMaison(e) - 1];
export const nbPoses = (e, type) => e.bat.filter(b => b.type === type).length;
export const maisonPour = (type, n) => BATS[type].nb.findIndex(k => k >= n) + 1;
export const nivMaxi = (e, type) => type === 'maison' ? NIVEAU_MAX : type === 'poulailler' ? Math.min(4, Math.max(1, nivMaison(e) - 3)) : Math.min(BATS[type].max || NIVEAU_MAX, nivMaison(e) + 1);
const CHER = [1, 1.15, 1.5, 1.9, 2.3, 2.7, 3.1, 3.5]; // plus on monte, plus il faut économiser
export function cout(type, niv) { // pour atteindre ce niveau
  const b = BATS[type], k = Math.pow(b.k, niv - 1), c = {}, rond = v => v < 100 ? Math.round(v / 5) * 5 : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100;
  for (const r in b.cout) c[r] = rond(b.cout[r] * k * (b.max ? 1 : CHER[niv - 1])); if (niv >= 4 && !b.max && type !== 'carriere') c.pierre = rond((b.cout.bois || 40) * k * .5); if (type === 'ruche' && niv >= 3) c.nectar = rond(35 * k); return c;
}
export const duree = (type, niv) => Math.max(4, Math.round(DUREES[niv - 1] * BATS[type].t));
export const NOMRES = { francs: 'francs', nectar: 'nectar', bois: 'bois', pierre: 'pierre' };
export const manque = (e, c) => Object.keys(c).filter(r => e.res[r] < c[r]);
const payer = (e, c) => { for (const r in c) e.res[r] -= c[r]; };
// Au début Marcel, le mentor, fait les travaux. Ensuite ce sont tes stagiaires, qui apprennent à chaque chantier.
export const ouvriers = e => Math.max(1, e.equipe.length);
export const chantiers = e => e.bat.filter(b => b.fin);
export const NIV_STAGE = [0, 3, 8, 16, 28, 45], niveauStage = s => { let n = 1; while (n < 6 && s.xp >= NIV_STAGE[n]) n++; return n; };
export const vitesseTravaux = e => 1 - .05 * (Math.max(0, ...e.equipe.map(niveauStage)) - (e.equipe.length ? 1 : 0));
export function engager(e, i) { const s = STAGIAIRES[i]; if (!s || e.equipe.some(q => q.i === i)) return non(''); e.equipe.push({ i, xp: 0 }); return oui(); }
export const aEngager = e => passe(e, 'maison2') && !e.equipe.length || e.equipe.length === 1 && e.bat.some(b => b.type === 'ouvrier' && b.niv > 0);
// Quand l'équipe est prise, les travaux payés attendent leur tour : la file avance toute seule, même jeu fermé.
export const fileMax = e => 1 + Math.floor((nivMaison(e) + 1) / 2);
const occupe = e => chantiers(e).length >= ouvriers(e) && e.attente.length >= fileMax(e) ? 'La file de travaux est pleine.' : '';
export const enFile = (e, b) => e.attente.indexOf(b.id);
function lancer(e, b, t) { if (chantiers(e).length < ouvriers(e)) { b.debut = t; b.fin = t + Math.round(dureeDe(b) * vitesseTravaux(e)) * 1000; } else e.attente.push(b.id); }
export function annuler(e, b) { const i = enFile(e, b); if (i < 0) return non(''); e.attente.splice(i, 1); const c = b.mort ? b.paye : cout(b.type, b.niv + 1); for (const r in c) if (r !== 'essaim') e.res[r] += c[r]; else e.essaims++; if (!b.niv && !b.mort) e.bat.splice(e.bat.indexOf(b), 1); return oui('Annulé, tu es remboursé.'); }
export function libre(e, type, x, z, sauf) {
  const l = BATS[type].l; if (x < -BORD || z < -BORD || x + l > BORD || z + l > BORD) return false;
  if (x < 1 && x + l > -1 && z < 3 && z + l > 1) return false;                         // la place, où l'on arrive
  return !e.bat.some(b => { if (b.id === sauf) return false; const k = BATS[b.type].l; return x < b.x + k && x + l > b.x && z < b.z + k && z + l > b.z; });
}
export function placeLibre(e, type) { const l = []; for (let x = -BORD; x < BORD; x++) for (let z = -BORD; z < BORD; z++) if (libre(e, type, x, z)) l.push([x, z, Math.abs(x + .5) + Math.abs(z - 2) * 1.05]); return l.sort((a, b) => a[2] - b[2])[0] || null; }
export function peutConstruire(e, type) {
  if (nbPoses(e, type) >= nbPermis(e, type)) { const n = maisonPour(type, nbPoses(e, type) + 1); return n ? `Maison niveau ${n} requise` : 'Nombre maximum atteint'; }
  const o = occupe(e); if (o) return o; const m = manque(e, cout(type, 1)); return m.length ? `Il te manque : ${m.map(r => NOMRES[r]).join(', ')}` : '';
}
export function construire(e, type, x, z, t) {
  const r = peutConstruire(e, type); if (r) return non(r); if (!libre(e, type, x, z)) return non('Pas assez de place ici.');
  solder(e, t); payer(e, cout(type, 1)); const b = { id: e.prochain++, type, niv: 0, x, z, maj: t }; if (type === 'jardin') b.pl = Object.keys(e.vues)[0] || 'trefle'; e.bat.push(b); lancer(e, b, t); return oui('', { b });
}
export function peutAmeliorer(e, b) {
  if (b.mort) return 'La colonie est morte.';
  if (b.fin) return 'Déjà en travaux.'; if (enFile(e, b) >= 0) return 'Déjà dans la file.'; if (b.niv >= (BATS[b.type].max || NIVEAU_MAX)) return 'Niveau maximum'; if (b.niv >= nivMaxi(e, b.type)) return `Maison niveau ${b.type === 'poulailler' ? b.niv + 4 : b.niv} requise`;
  const o = occupe(e); if (o) return o; const m = manque(e, cout(b.type, b.niv + 1)); return m.length ? `Il te manque : ${m.map(r => NOMRES[r]).join(', ')}` : '';
}
export function ameliorer(e, b, t) { const r = peutAmeliorer(e, b); if (r) return non(r); solder(e, t); recolter(e, b, t, true); payer(e, cout(b.type, b.niv + 1)); lancer(e, b, t); return oui(); }
export function deplacer(e, b, x, z, t = Date.now()) { if (!libre(e, b.type, x, z, b.id)) return non('Pas assez de place ici.'); solder(e, t); b.x = x; b.z = z; return oui(); }

// Finir tout de suite, contre de la gelée royale trouvée en explorant.
export const prixHate = ms => Math.max(1, Math.ceil(Math.pow(ms / 60000, .62)));
export function hater(e, o, t, champ = 'fin') { if (!o[champ]) return non(''); const p = prixHate(o[champ] - t); if (e.gelee < p) return non('Il te manque de la gelée royale. Explore pour en trouver.'); e.gelee -= p; o[champ] = t; return oui(); }

// ---------- Saisons ----------
// Une saison dure 15 minutes d'horloge. Au début du jeu c'est toujours le printemps ; l'année démarre après la forêt.
export const DUREE_SAISON = 900000;
export function saison(e, t) { if (!e?.an) return { i: 0, s: SAISONS[0], fin: 0, part: 0 }; const n = Math.max(0, t - e.an), k = Math.floor(n / DUREE_SAISON), i = k % 4; return { i, s: SAISONS[i], fin: e.an + (k + 1) * DUREE_SAISON, part: n / DUREE_SAISON - k }; }
export const enFleur = (e, pl, t) => PL[pl].s.includes(saison(e, t).i);
export function quandFleurit(e, pl, t) { const x = saison(e, t); if (PL[pl].s.includes(x.i)) return 0; for (let k = 1; k < 4; k++) if (PL[pl].s.includes((x.i + k) % 4)) return x.fin + (k - 1) * DUREE_SAISON; return 0; }
// Minutes de production entre deux instants, pondérées par les saisons traversées.
function minutes(e, a, b) { if (!e.an || b <= e.an) return Math.max(0, b - a) / 60000 * SAISONS[0].nectar; let m = 0; if (a < e.an) { m = (e.an - a) / 60000 * SAISONS[0].nectar; a = e.an; } while (a < b) { const x = saison(e, a), f = Math.min(b, x.fin); m += (f - a) / 60000 * x.s.nectar; a = f; } return m; }
export const prixSaison = 3;
export function dormir(e, t) { if (!e.an) return non('L’année n’a pas encore commencé.'); if (e.gelee < prixSaison) return non('Il te manque de la gelée royale.'); solder(e, t); e.gelee -= prixSaison; e.an -= saison(e, t).fin - t; return oui(); }

// ---------- Production ----------
const PAR_MIN = { ruche: n => 3.2 * Math.pow(1.27, n - 1), scierie: n => 2.8 * Math.pow(1.5, n - 1), carriere: n => 2.2 * Math.pow(1.5, n - 1) };
export const PRODUIT = { ruche: 'nectar', scierie: 'bois', carriere: 'pierre' };
// Une ruche travaille mieux près des jardins et des massifs : c'est ce qui rend le plan du village intéressant.
const milieu = b => { const l = BATS[b.type].l / 2; return [b.x + l, b.z + l]; };
export const PORTEE = 4.6;
export const voisins = (e, b) => b.type !== 'ruche' ? [] : (e.bat || []).filter(q => (q.type === 'jardin' || q.type === 'massif') && q.niv && Math.hypot(milieu(q)[0] - milieu(b)[0], milieu(q)[1] - milieu(b)[1]) <= PORTEE);
export const bonusRuche = (e, b) => Math.min(.75, voisins(e, b).reduce((a, q) => a + (q.type === 'jardin' ? .25 : .08), 0));
export function debit(e, b, niv = b.niv) { if (!niv) return 0; if (b.type === 'jardin') return .5 * niv / PL[b.pl || 'trefle'].r ** 1.3; return (PAR_MIN[b.type]?.(niv) || 0) * (b.type === 'ruche' ? (1 + bonusRuche(e, b)) * (b.att ? .6 : 1) * (.4 + .6 * (b.vie ?? 1)) * (1 + bonusLieu(e, 'foret')) * (1 + forme(e)) : 1); }
// Une ruche pleine s'arrête. Chaque niveau lui ajoute une hausse : elle garde environ deux fois plus de nectar.
const TIENT = [.35, .35, .55, .85, 1.3, 1.9, 2.7, 3.6, 4.8], HEURES = (b, niv = b.niv) => b.type === 'ruche' ? TIENT[niv] : 4; // au-delà, plus rien ne rentre : il faut passer récolter
export const reserve = (e, b, niv = b.niv) => Math.round(debit(e, { ...b, att: 0, vie: 1 }, niv) * HEURES(b, niv) * 60);
export const remplie = (e, b, t) => { const r = reserve(e, b); return r ? Math.min(1, brut(e, b, t) / r) : 0; };
export const pleine = (e, b, t) => b.type === 'ruche' && b.niv > 0 && !b.fin && remplie(e, b, t) > .985;
const brut = (e, b, t) => { const d = debit(e, b); return Math.min(Math.max(b.type === 'ruche' ? reserve(e, b) : d * HEURES(b) * 60, b.acc || 0), (b.acc || 0) + d * (b.type === 'ruche' ? minutes(e, b.maj, t) : Math.max(0, t - b.maj) / 60000)); };
export const enAttente = (e, b, t) => b.fin && b.niv === 0 || !b.niv ? 0 : Math.floor(brut(e, b, t));
export function solder(e, t) { const l = e.bat.filter(b => b.type === 'ruche' && b.niv).map(b => [b, brut(e, b, t)]); for (const [b, n] of l) if (t >= b.maj) { b.acc = n; b.maj = t; } }
export function recolter(e, b, t, muet) {
  const n = enAttente(e, b, t); if (n < 1) return non('');
  if (b.type === 'jardin') { e.fleurs[b.pl] = (e.fleurs[b.pl] || 0) + n; b.acc = brut(e, b, t) - n; b.maj = t; return oui(`+${n} ${PL[b.pl].nom}`, { n, quoi: b.pl }); }
  const r = PRODUIT[b.type], place = Math.max(0, capacite(e) - e.res[r]), k = Math.min(n, place); if (k <= 0) return muet ? non('') : non(plein(e, r));
  e.res[r] += k; b.acc = brut(e, b, t) - k; b.maj = t; return oui(`+${k} ${NOMRES[r]}`, { n: k, quoi: r });
}
export function semer(e, b, pl, t) { if (!e.vues[pl]) return non('Trouve d’abord cette plante.'); recolter(e, b, t, true); b.pl = pl; b.maj = t; return oui(`${PL[pl].nom} : c’est semé.`); }
export function gagner(e, r, n) { if (r === 'gelee') { e.gelee += n; return n; } const k = r === 'francs' ? n : Math.min(n, Math.max(0, capacite(e) - e.res[r])); e.res[r] += k; return k; }

// ---------- Miels ----------
export const cleMiel = pl => [...pl].sort().join('+');
export const plDe = cle => cle.split('+');
const VAL = [0, 5, 11, 24, 60];
export const pureRare = pl => pl.length === 1 && !!PL[pl[0]].rare; // un miel pur de pommier, d'aubépine… : rare et cher
export const valeur = cle => { if (cle === 'toutes') return 3; const pl = plDe(cle), v = pl.reduce((s, p) => s + VAL[Math.min(4, PL[p].r + (pureRare(pl) ? 1 : 0))], 0) * (1 + .25 * (pl.length - 1)); return v * (ACC[cle] ? 1.5 : 1); };
export const qualite = e => 1 + .1 * (Math.max(1, nivType(e, 'miellerie')) - 1);
export const prix = (e, cle) => Math.round(valeur(cle) * qualite(e) * (1 + .06 * nivType(e, 'marche')));
// Le marché se lasse : chaque pot vendu fait baisser le prix de ce miel, qui remonte en une heure ou deux. Il faut varier.
const DEMI = 2400000, lasse = (m, t) => (m?.v || 0) * Math.pow(.5, Math.max(0, t - (m?.tv || 0)) / DEMI);
export const cours = (e, cle, t = Date.now()) => Math.max(.35, 1 - .025 * lasse(e.miels[cle], t));
export function gainVente(e, cle, n, t = Date.now()) { const v = lasse(e.miels[cle], t), p = prix(e, cle); let f = 0; for (let i = 0; i < n; i++) f += p * Math.max(.35, 1 - .025 * (v + i)); return Math.round(f); }
export const gout = (e, niv = nivType(e, 'miellerie')) => 1 + .18 * (Math.max(1, niv) - 1); // le jury regarde surtout la miellerie
export const note = (e, cle, niv) => Math.min(99, Math.round(100 * (1 - Math.exp(-valeur(cle) * gout(e, niv) / 92))));
const de = n => (/^[aeiouyéèêh]/i.test(n) ? 'd’' : 'de ') + n.charAt(0).toLowerCase() + n.slice(1);
export const nomMiel = cle => { if (cle === 'toutes') return 'Miel toutes fleurs'; if (ACC[cle]) return ACC[cle].nom; const n = plDe(cle).map(p => PL[p].nom); return n.length === 1 ? 'Miel ' + de(n[0]) : n.length === 2 ? `${n[0]} et ${n[1].toLowerCase()}` : `${n[0]}, ${n[1].toLowerCase()} et ${n[2].toLowerCase()}`; };
export function couleurMiel(cle) { const c = [0, 0, 0], pl = plDe(cle); for (const p of pl) [1, 3, 5].forEach((i, k) => c[k] += parseInt(PL[p].miel.slice(i, i + 2), 16) ** 2 / pl.length); return `rgb(${c.map(v => Math.round(Math.sqrt(v))).join(',')})`; }
export const FLEURS = 3, fleursPour = pl => pl[0] === 'toutes' ? 0 : pureRare(pl) ? 9 : FLEURS, fleurUtile = (e, k) => (e.fleurs[k] || 0) >= FLEURS && !PL[k].pollen;
export const nbCuves = e => 1 + Math.floor(nivType(e, 'miellerie') / 2), nbPots = e => 3 + nivType(e, 'miellerie');
export const nectarMiel = (e, cle) => Math.round(8 * nbPots(e) * (cle === 'toutes' ? 2.5 : plDe(cle).reduce((s, p) => s + [0, 1, 1.7, 3, 5][PL[p].r], 0)) * Math.pow(1.35, nivType(e, 'miellerie') - 1)); // un grand miel boit beaucoup de nectar
export const dureeMiel = (e, cle, k = 1) => Math.round([0, 12, 45, 150, 420][Math.max(...plDe(cle).map(p => PL[p].r))] * plDe(cle).length ** .5 * (1 - .06 * (nivType(e, 'miellerie') - 1)) * (1 - bonusLieu(e, 'marais')) * k ** .6); // une grosse cuvée va plus vite que plusieurs petites
// Combien de fois la recette, au plus, avec les fleurs et le nectar en stock ?
export const maxMiel = (e, pl) => pl.length && !pl.some(p => PL[p].pollen) ? Math.max(0, Math.floor(Math.min(...(pl[0] === 'toutes' ? [] : pl.map(p => (e.fleurs[p] || 0) / fleursPour(pl))), e.res.nectar / nectarMiel(e, cleMiel(pl))))) : 0;
export function peutMiel(e, pl) {
  if (!pl.length) return 'Choisis une fleur'; if (e.lots.length >= nbCuves(e)) return 'Toutes les cuves sont prises';
  const po = pl.find(q => PL[q].pollen); if (po) return `${PL[po].nom} : du pollen, mais pas de miel`; const f = fleursPour(pl), p = pl.find(q => (e.fleurs[q] || 0) < f); if (p) return `Il te faut ${f} × ${PL[p].nom}`; const n = nectarMiel(e, cleMiel(pl)); return e.res.nectar < n ? `Il te faut ${n} de nectar` : '';
}
export function preparer(e, pl, t, k = 1) { const r = peutMiel(e, pl); if (r) return non(r); const cle = cleMiel(pl); k = borne(Math.floor(k) || 1, 1, maxMiel(e, pl)); if (pl[0] !== 'toutes') for (const p of pl) e.fleurs[p] -= fleursPour(pl) * k; e.res.nectar -= nectarMiel(e, cle) * k; const l = { id: e.prochain++, cle, n: nbPots(e) * k, debut: t, fin: t + dureeMiel(e, cle, k) * 1000 }; e.lots.push(l); return oui('', { l }); }
export function sortir(e, l, t) { // mettre en pots
  if (l.fin > t) return non(''); e.lots = e.lots.filter(q => q !== l); const neuf = !e.miels[l.cle]; const m = e.miels[l.cle] ||= { n: 0, t }; m.n += l.n; e.cire += Math.ceil(l.n / 3); if (neuf) e.renom += Math.round(valeur(l.cle) * .5); return oui('', { neuf, cle: l.cle, n: l.n });
}
export function vendre(e, cle, n, t = Date.now()) { const m = e.miels[cle]; n = Math.min(n, m?.n || 0); if (!n) return non(''); const f = gainVente(e, cle, n, t); m.v = lasse(m, t) + n; m.tv = t; m.n -= n; e.res.francs += f; e.vendu += f; return oui(`+${f} francs`, { f }); }

// ---------- Exploration ----------
export const REPOUSSE = { fleur: 240000, bois: 1080000, pierre: 1080000, gros: 2400000, essaim: 3600000 };
export const cueilli = (e, id, t) => (e.pris[id] || 0) > t;
export function cueillir(e, id, pl, t) {
  if (cueilli(e, id, t)) return non('Ça repousse.'); if (!enFleur(e, pl, t)) return non(`Pas en fleur. Reviens ${SAISONS[PL[pl].s[0]].le}.`); const neuf = !e.vues[pl], n = 2 + e.equip.besace + nivLieu(e, 'montagne'); e.pris[id] = t + REPOUSSE.fleur * (.6 + .4 * PL[pl].r); e.fleurs[pl] = (e.fleurs[pl] || 0) + n; if (neuf) { e.vues[pl] = t; e.renom += [0, 10, 25, 70, 200][PL[pl].r]; e.gelee += PL[pl].r; } return oui(`+${n} ${PL[pl].nom}`, { neuf, n });
}
// Petit bois et cailloux : un geste. Arbre à couper et filon : trois coups, mais trois fois plus.
export const COUPS = 3;
export const butin = (e, quoi, gros) => Math.round((quoi === 'bois' ? gros ? 34 : 12 : gros ? 26 : 9) * (1 + .4 * (e.equip.besace - 1)) * (1 + .15 * (nivMaison(e) - 1)));
export function ramasser(e, id, quoi, t, gros) { if (cueilli(e, id, t)) return non(''); const n = gagner(e, quoi, butin(e, quoi, gros)); if (!n) return non(plein(e, quoi)); e.pris[id] = t + REPOUSSE[gros ? 'gros' : quoi]; if (gros) e[quoi === 'bois' ? 'coupes' : 'mines']++; return oui(`+${n} ${NOMRES[quoi]}`, { n }); }
export function essaim(e, id, t) { if (cueilli(e, id, t)) return non(''); e.pris[id] = t + REPOUSSE.essaim; e.gelee += 2; e.essaims = (e.essaims || 0) + 1; const n = gagner(e, 'nectar', 15 * nivMaison(e)); return oui(`+1 essaim, +2 gelée royale${n ? `, +${n} nectar` : ''}`); }
export function coffre(e, id, reg, t = Date.now()) { if (id[0] === 't') return coffreJour(e, id, t); if (e.pris[id]) return non(''); e.pris[id] = Infinity; e.regions[reg].coffres++; const f = Math.round(70 * REG[reg].diff ** 2); e.res.francs += f; e.gelee += 4; return oui(`+${f} francs, +4 gelée royale`); }
export function decouvrir(e, reg) { const r = e.regions[reg]; if (r.vue) return false; r.vue = true; e.renom += 60; e.gelee += 3; return true; }
export function lieu(e, reg) { const r = e.regions[reg]; if (r.lieu) return non(''); r.lieu = true; e.renom += 40; e.gelee += 5; return oui('+5 gelée royale'); }
// ---------- Frelons asiatiques ----------
export const pvNid = r => Math.round(22 * r.diff ** 1.6), vieMax = e => 2 + e.equip.combi, force = e => 1 + .28 * (e.equip.enfumoir - 1);
// De temps en temps, sauf l'hiver, un nid pousse près du village. Il s'en prend à une ruche et la ronge jusqu'à tuer la colonie.
export const NID_MAX = 1, NID_TOUS = 8 * 3600e3, RONGE = [.08, .18, .4]; // part de la ruche abîmée par heure, selon la taille du nid
export const nbPoules = e => { const n = nivType(e, 'poulailler'); return n ? 1 + n : 0; };
// Ce qui freine les dégâts : harpe voisine, muselière, poules, et une ruche plus solide.
export const freine = (e, b) => (protegee(e, b) ? .55 : 1) * (b.mus ? .6 : 1) * (1 - .1 * nivType(e, 'poulailler')) / (1 + .1 * (Math.max(1, b.niv) - 1));
export const vivantes = e => e.bat.filter(b => b.type === 'ruche' && b.niv).length;
// Dans combien de temps la ruche sera détruite, si on laisse faire.
export function survie(e, b, t) { const n = e.frelons.find(q => q.i === b.att - 1); if (!n) return Infinity; let v = b.vie ?? 1, u = t; const f = freine(e, b); for (const [s, fin] of [[0, n.t + NID_GROSSIT[0]], [1, n.t + NID_GROSSIT[1]], [2, Infinity]]) { if (u >= fin) continue; const d = v / (RONGE[s] * f) * 3600e3; if (u + d <= fin) return u + d - t; v -= (fin - u) / 3600e3 * RONGE[s] * f; u = fin; } return Infinity; }
// Réparer, protéger, repeupler.
const cinq = v => Math.max(5, Math.round(v / 5) * 5);
export const coutReparer = b => { const c = cout('ruche', b.niv), k = .35 * (1 - (b.vie ?? 1)); return { francs: cinq(c.francs * k), bois: cinq(c.bois * k) }; };
export function reparer(e, b, t) { if (b.type !== 'ruche' || !b.niv || (b.vie ?? 1) >= 1) return non(''); if (b.att) return non('Détruis d’abord le nid.'); const c = coutReparer(b), m = manque(e, c); if (m.length) return non(`Il te manque : ${m.map(r => NOMRES[r]).join(', ')}`); solder(e, t); payer(e, c); b.vie = 1; return oui('Ruche réparée.'); }
export const coutMus = b => ({ francs: cinq(50 * 1.7 ** (b.niv - 1)), bois: cinq(15 * 1.7 ** (b.niv - 1)) });
export function museler(e, b) { if (b.type !== 'ruche' || !b.niv || b.mus) return non(''); const c = coutMus(b), m = manque(e, c); if (m.length) return non(`Il te manque : ${m.map(r => NOMRES[r]).join(', ')}`); payer(e, c); b.mus = 1; return oui('Muselière posée.'); }
export const nivRebati = b => Math.max(1, b.mort - 1), dureeDe = b => b.mort ? Math.min(3600, Math.max(10, Math.round(duree('ruche', nivRebati(b)) * .4))) : duree(b.type, b.niv + 1);
export const coutRebatir = (e, b) => { const n = nivRebati(b), c = cout('ruche', n); return { francs: cinq(c.francs * .5) + (e.essaims ? 0 : cinq(60 * 1.8 ** (n - 1))), bois: cinq(c.bois * .5) }; };
export const coutDe = (e, b) => b.mort ? coutRebatir(e, b) : cout(b.type, b.niv + 1);
export function peutRebatir(e, b) { if (!b.mort) return 'Rien à reconstruire'; if (b.fin || enFile(e, b) >= 0) return 'Déjà en travaux.'; const o = occupe(e); if (o) return o; const m = manque(e, coutRebatir(e, b)); return m.length ? `Il te manque : ${m.map(r => NOMRES[r]).join(', ')}` : ''; }
export function rebatir(e, b, t) { const r = peutRebatir(e, b); if (r) return non(r); const c = coutRebatir(e, b); payer(e, c); b.paye = c; if (e.essaims) { e.essaims--; b.paye = { ...c, essaim: 1 }; } lancer(e, b, t); return oui(); }
function tuer(e, b, t, ev) { solder(e, t); const i = enFile(e, b); if (b.fin || i >= 0) { const c = cout(b.type, b.niv + 1); for (const r in c) e.res[r] += c[r]; if (i >= 0) e.attente.splice(i, 1); } const n = b.att - 1; Object.assign(b, { mort: b.niv, niv: 0, acc: 0, vie: 0, mus: 0, att: 0, fin: 0 }); e.perdues = (e.perdues || 0) + 1; e.sauves = 0; e.frelons = e.frelons.filter(q => q.i !== n); harceler(e, t); ev.push({ t: 'perdue', b }); suivants(e, t); }
// Le temps qui passe, côté frelons. Pendant une longue absence, on ne perd jamais plus d'une ruche ; et jamais la dernière.
function attaques(e, t, ev) {
  let u = Math.max(e.t || t, t - 7 * 864e5); if (!e.frelons.length && !(e.prochainNid && e.prochainNid <= t)) return; const long = t - u > 1800e3, pas = Math.max(long ? 300e3 : 1, (t - u) / 400); let perdu = 0;
  while (u < t) {
    const v = Math.min(t, u + pas); if (e.prochainNid && e.prochainNid <= v) { const q = Math.max(u, e.prochainNid), pr = e.bat.filter(b => b.type === 'piegereine' && b.niv).length; e.prochainNid = q + NID_TOUS * (.7 + hasard(e) * .6); if (e.frelons.length < NID_MAX && saison(e, q).i !== 3 && vivantes(e)) { if (pr && hasard(e) > .65 ** pr) { e.gelee += 1; ev.push({ t: 'reine' }); } else { pousserNid(e, q); ev.push({ t: 'nid', i: e.frelons.at(-1).i }); } } }
    for (const n of [...e.frelons]) { const s = taille(n, v); if (s > (n.s || 0)) { n.s = s; ev.push({ t: 'nidgros', i: n.i, s }); } const b = e.bat.find(q => q.att === n.i + 1); if (!b) { harceler(e, v); continue; } solder(e, v); b.vie = (b.vie ?? 1) - Math.max(0, v - Math.max(u, n.t)) / 3600e3 * RONGE[s] * freine(e, b); const garde = vivantes(e) <= 1 || long && perdu; if (b.vie <= 0 && !garde) { tuer(e, b, v, ev); perdu++; } else if (garde) b.vie = Math.max(b.vie, .1); }
    u = v;
  }
}
// Un nid du village grossit si on le laisse faire. Ceux des régions ont leur taille.
export const NID_GROSSIT = [2700000, 9000000], TAILLE_REG = { foret: 0, lande: 1, marais: 1, collines: 2, cote: 2, montagne: 2 };
const taille = (n, t) => t - n.t >= NID_GROSSIT[1] ? 2 : t - n.t >= NID_GROSSIT[0] ? 1 : 0;
export const tailleNid = (e, cible) => cible in TAILLE_REG ? TAILLE_REG[cible] : e.frelons.find(n => n.i === +cible.slice(1))?.s || 0;
export const nidsVillage = [[-76, -40], [70, -58], [88, 30], [-62, 92], [40, 94], [-98, 6], [16, -92], [-44, -86]];
export const protegee = (e, b) => e.bat.some(q => q.type === 'piege' && q.niv && Math.hypot(milieu(q)[0] - milieu(b)[0], milieu(q)[1] - milieu(b)[1]) <= PORTEE);
export function harceler(e, t) { // chaque nid garde sa proie ; sinon il choisit la ruche la plus proche, de préférence sans harpe
  solder(e, t); const l = e.bat.filter(b => b.type === 'ruche'), prises = new Map(); for (const n of e.frelons) { const b = l.find(q => q.niv && q.att === n.i + 1); if (b) prises.set(b, n); } for (const b of l) if (!prises.has(b)) b.att = 0;
  for (const n of e.frelons) if (![...prises.values()].includes(n)) { const [x, z] = nidsVillage[n.i], d = b => Math.hypot(b.x * CASE - x, b.z * CASE - z) + (protegee(e, b) ? 1e3 : 0), b = l.filter(q => q.niv && !q.att).sort((p, q) => d(p) - d(q))[0]; if (b) { b.att = n.i + 1; prises.set(b, n); } }
}
function pousserNid(e, t) { const l = nidsVillage.map((_, i) => i).filter(i => !e.frelons.some(n => n.i === i)); e.frelons.push({ i: l[Math.floor(hasard(e) * l.length)], t, s: 0 }); harceler(e, t); }
export const prime = (e, diff, et) => ({ francs: Math.round(45 * diff ** 1.8 * nivMaison(e) ** 1.2 * et), gelee: 2 * et });
// cible : 'foret' (nid de région) ou 'v3' (nid du village n°3). et : étoiles gagnées, de 1 à 3.
export function detruire(e, cible, et, t) {
  let diff = 1, k = 1; if (cible[0] === 'v' && cible !== 'vallee') { const i = +cible.slice(1); k = [1, 1.7, 3][tailleNid(e, cible)]; e.frelons = e.frelons.filter(n => n.i !== i); e.sauves = (e.sauves || 0) + 1; harceler(e, t); } else { solderRucher(e, cible, t); const n = e.regions[cible].nid; n.pv = 0; n.renait = t + 6 * 3600e3; diff = REG[cible].diff; }
  e.nids++; if (!e.prochainNid) e.prochainNid = t + 2400e3; const p = prime(e, diff, et); p.francs = Math.round(p.francs * k); p.gelee = Math.round(p.gelee * k); e.res.francs += p.francs; e.gelee += p.gelee; e.renom += 15 * et; return oui('', { p, et });
}
// Demande de l'habitant : quelques pots d'un miel qui contient sa plante.
export const demande = (e, reg) => { const k = e.regions[reg].demande, r = REG[reg]; return k >= 3 ? null : { pl: r.plante, n: [3, 6, 12][k], francs: Math.round([180, 500, 1500][k] * r.diff), gelee: [4, 6, 10][k], renom: [30, 70, 160][k] }; };
export const mielPour = (e, pl) => Object.keys(e.miels).filter(c => e.miels[c].n > 0 && plDe(c).includes(pl)).sort((a, b) => valeur(a) - valeur(b));
export function livrer(e, reg) { const d = demande(e, reg); if (!d) return non(''); const l = mielPour(e, d.pl); if (l.reduce((s, c) => s + e.miels[c].n, 0) < d.n) return non(`Il me faut ${d.n} pots de miel avec : ${PL[d.pl].nom}.`); let r = d.n; for (const c of l) { const k = Math.min(r, e.miels[c].n); e.miels[c].n -= k; r -= k; } e.regions[reg].demande++; e.res.francs += d.francs; e.gelee += d.gelee; e.renom += d.renom; return oui(`+${d.francs} francs, +${d.gelee} gelée royale`); }

// ---------- Régions : les ruchers ----------
export const RUCHER_MAX = 5;
export const coutRucher = (reg, niv) => { const d = REG[reg].diff, k = Math.pow(2.5, niv - 1), c = { francs: Math.round(20 * d * k) * 10, bois: Math.round(9 * d * k) * 10 }; if (niv >= 3) c.pierre = Math.round(7 * d * k) * 10; return c; };
export const dureeRucher = niv => DUREES[niv + 1];
export const revenu = (reg, niv) => niv ? 2 * REG[reg].diff * Math.pow(1.8, niv - 1) : 0;
export const revenuReel = (e, reg) => revenu(reg, e.regions[reg].niv) * (e.regions[reg].nid.pv > 0 ? .5 : 1) * (1 + bonusLieu(e, 'lande')); // un nid tout proche affame les ruches
export const attenteRucher = (e, reg, t) => { const r = e.regions[reg]; return Math.floor((r.acc || 0) + revenuReel(e, reg) * borne((t - r.maj) / 60000, 0, 300)); };
const solderRucher = (e, reg, t) => { const r = e.regions[reg]; r.acc = attenteRucher(e, reg, t); r.maj = t; };
export function peutRucher(e, reg) { const r = e.regions[reg]; if (!r.vue) return 'Va d’abord explorer cette région.'; if (r.fin) return 'En travaux.'; if (r.niv >= RUCHER_MAX) return 'Niveau maximum'; if (!r.niv && r.nid.pv > 0) return 'Chasse d’abord les frelons.'; const m = manque(e, coutRucher(reg, r.niv + 1)); return m.length ? `Il te manque : ${m.map(q => NOMRES[q]).join(', ')}` : ''; }
export function rucher(e, reg, t) { const m = peutRucher(e, reg); if (m) return non(m); const r = e.regions[reg]; recolterRucher(e, reg, t); payer(e, coutRucher(reg, r.niv + 1)); r.debut = t; r.fin = t + dureeRucher(r.niv + 1) * 1000; return oui(); }
export function recolterRucher(e, reg, t) { const n = attenteRucher(e, reg, t), r = e.regions[reg]; if (n < 1) return non(''); const mn = (t - r.maj) / 60000; e.res.francs += n; r.maj = t; r.acc = 0; const pl = PLANTES.filter(p => p.reg === reg && p.r < 3 && e.vues[p.id] && enFleur(e, p.id, t)); for (const p of pl) e.fleurs[p.id] = (e.fleurs[p.id] || 0) + Math.min(12, Math.floor(mn / 10 * r.niv)); return oui(`+${n} francs`, { n }); }

// ---------- Monde : les comptoirs ----------
export const mondeOuvert = e => e.concours.gagnes >= 3;
export const coutVille = (v, niv) => ({ francs: Math.round(v.cout * Math.pow(2.6, niv - 1) / 100) * 100 });
export const COMPTOIR_MAX = 4, POTS_CAISSE = 8;
export const kVille = (v, niv) => v.k * (1 + .2 * (niv - 1));
export function peutVille(e, v) { const s = e.villes[v.id]; if (!mondeOuvert(e)) return 'Gagne d’abord le Championnat national.'; if (s?.finNiv) return 'En travaux.'; if ((s?.niv || 0) >= COMPTOIR_MAX) return 'Niveau maximum'; return manque(e, coutVille(v, (s?.niv || 0) + 1)).length ? 'Il te manque : francs' : ''; }
export function comptoir(e, v, t) { const m = peutVille(e, v); if (m) return non(m); const s = e.villes[v.id] ||= { niv: 0 }; payer(e, coutVille(v, s.niv + 1)); s.debutNiv = t; s.finNiv = t + DUREES[s.niv + 3] * 1000; return oui(); }
export const caisse = (e, niv) => POTS_CAISSE * niv;
export function expedier(e, v, cle, t) { const s = e.villes[v.id]; if (!s?.niv) return non(''); if (s.envoi) return non('Un envoi est déjà en route.'); const n = Math.min(caisse(e, s.niv), e.miels[cle]?.n || 0); if (n < 1) return non('Il te faut des pots.'); e.miels[cle].n -= n; s.envoi = { cle, n, debut: t, fin: t + v.t * 1000, francs: Math.round(n * prix(e, cle) * kVille(v, s.niv)) }; return oui('Le colis est parti.'); }
export function encaisser(e, v, t) { const s = e.villes[v.id]; if (!s?.envoi || s.envoi.fin > t) return non(''); const x = s.envoi; s.envoi = null; e.res.francs += x.francs; const g = Math.round(20 * v.k + x.n); e.renom += g; return oui(`+${x.francs} francs, +${g} renom`); }

// ---------- Équipement ----------
export const EQ_MAX = 6;
export const coutEquip = niv => ({ francs: Math.round(12 * Math.pow(2.5, niv - 1)) * 10, bois: Math.round(5 * Math.pow(2.3, niv - 1)) * 10 }); // du niveau niv au suivant
export function peutEquip(e, k) { const n = e.equip[k], a = nivType(e, 'atelier'); if (!a) return 'Construis un atelier.'; if (n >= EQ_MAX) return 'Niveau maximum'; if (e.equipFin) return 'L’atelier est occupé.'; if (n > a) return `Atelier niveau ${n} requis`; const m = manque(e, coutEquip(n)); return m.length ? `Il te manque : ${m.map(q => NOMRES[q]).join(', ')}` : ''; }
export const dureeEquip = n => DUREES[n], dureeVille = n => DUREES[n + 2];
export function equiper(e, k, t) { const m = peutEquip(e, k); if (m) return non(m); payer(e, coutEquip(e.equip[k])); e.equipFin = { k, debut: t, fin: t + DUREES[e.equip[k]] * 1000 }; return oui(); }
export const vitesse = e => 6.2 + .9 * (e.equip.bottes - 1);

// ---------- Concours et classement ----------
export const concours = e => CONCOURS[Math.min(e.concours.gagnes, CONCOURS.length - 1)];
export function inscrire(e, cle, t) { if (e.concours.cours) return non('Le jury délibère déjà.'); if ((e.miels[cle]?.n || 0) < 1) return non('Il te faut un pot.'); const c = concours(e); e.miels[cle].n--; e.concours.cours = { cle, note: note(e, cle), debut: t, fin: t + c.t * 1000 }; return oui(); }
export function resultat(e, t) {
  const x = e.concours.cours; if (!x || x.fin > t) return non(''); const c = concours(e), rejoue = e.concours.gagnes >= CONCOURS.length; e.concours.cours = null; const gagne = x.note >= c.note;
  if (gagne) { const k = rejoue ? .3 : 1; e.res.francs += Math.round(c.francs * k); e.gelee += Math.round(c.gelee * k); e.renom += Math.round(c.renom * (rejoue ? .1 : 1)); if (!rejoue) e.concours.gagnes++; } else e.res.francs += Math.round(c.francs * .1);
  return oui('', { gagne, c, note: x.note, cle: x.cle });
}
// La recette la plus simple qui suffirait au jury, parmi les plantes déjà trouvées.
let memo = '', conseilM = null;
export function conseil(e, t = Date.now()) { // d'abord avec ce qui est en stock ou en fleur, sinon avec toutes les plantes connues
  const but = concours(e).note, l = Object.keys(e.vues).filter(p => !PL[p].pollen).sort(), la = l.filter(p => (e.fleurs[p] || 0) >= FLEURS || enFleur(e, p, t)), cle = l.join() + '|' + la.join() + but + gout(e); if (cle === memo) return conseilM; memo = cle;
  const chercher = l => { const v = [...l].sort((a, b) => PL[b].r - PL[a].r).slice(0, 24).sort(); let b = null, sc = -1; const voir = l => { const n = note(e, cleMiel(l)), q = n >= but ? 1000 - l.reduce((s, p) => s + PL[p].r ** 2 * 8, 0) - l.length * 5 : n; if (q > sc) { sc = q; b = { pl: l, note: n, ok: n >= but }; } }; v.forEach((x, i) => { voir([x]); for (let j = i + 1; j < v.length; j++) { voir([x, v[j]]); for (let k = j + 1; k < v.length; k++) voir([x, v[j], v[k]]); } }); return b; };
  const a = chercher(la); return conseilM = a?.ok ? a : chercher(l);
}
export const rang = e => 1 + RIVAUX.filter(r => r.renom > e.renom).length;
export const devant = e => RIVAUX.filter(r => r.renom > e.renom)[0] || null;
export const titre = e => { const r = rang(e), f = e.look.sexe === 1; return r === 1 ? f ? 'Meilleure apicultrice du monde' : 'Meilleur apiculteur du monde' : r <= 5 ? 'Légende du miel' : r <= 12 ? f ? 'Grande maître' : 'Grand maître' : r <= 22 ? f ? 'Maître apicultrice' : 'Maître apiculteur' : r <= 32 ? f ? 'Apicultrice confirmée' : 'Apiculteur confirmé' : f ? 'Apprentie' : 'Apprenti'; };

// ---------- Le temps qui passe, même jeu fermé ----------
export function avancer(e, t) {
  const ev = []; avancerForme(e, t);
  for (let k = 0; k < 400; k++) { // les chantiers dans l'ordre : chacun libère la place du suivant
    const b = e.bat.filter(q => q.fin && q.fin <= t).sort((p, q) => p.fin - q.fin)[0]; if (!b) break; const fin = b.fin; solder(e, fin); if (b.type !== 'ruche' && b.niv && debit(e, b)) { b.acc = brut(e, b, fin); }
    b.fin = 0; if (b.mort) { b.niv = nivRebati(b); b.mort = 0; b.vie = 1; b.acc = 0; delete b.paye; } else b.niv++; b.maj = fin; e.renom += BATS[b.type].decor || 4 * b.niv * b.niv; const s = e.equipe.length ? [...e.equipe].sort((p, q) => p.xp - q.xp)[0] : null; if (s) s.xp++; if (b.type === 'piege' || b.type === 'ruche') harceler(e, fin); ev.push({ t: 'bat', b, niv: b.niv }); suivants(e, fin);
  }
  suivants(e, t);
  attaques(e, t, ev);
  for (const id in e.regions) { const r = e.regions[id]; if (r.fin && r.fin <= t) { solderRucher(e, id, r.fin); r.fin = 0; r.niv++; e.renom += Math.round(35 * r.niv * REG[id].diff); ev.push({ t: 'rucher', id }); } if (r.nid.pv <= 0 && r.nid.renait <= t) { solderRucher(e, id, Math.max(r.maj, r.nid.renait)); r.nid = { pv: pvNid(REG[id]), renait: 0 }; if (r.niv) ev.push({ t: 'nidreg', id }); } }
  for (const id in e.villes) { const v = e.villes[id]; if (v.finNiv && v.finNiv <= t) { v.finNiv = 0; v.niv++; e.renom += 200 * v.niv; ev.push({ t: 'ville', id }); } }
  if (e.equipFin && e.equipFin.fin <= t) { const k = e.equipFin.k; e.equip[k]++; e.equipFin = null; ev.push({ t: 'equip', k }); }
  for (const k in e.pris) if (e.pris[k] !== null && e.pris[k] !== Infinity && e.pris[k] <= t) delete e.pris[k];
  { const n = avancerBoutique(e, t); if (n) ev.push({ t: 'vente', n }); avancerCommandes(e, t, ev); }
  e.t = t; return ev;
}
function suivants(e, t) { while (e.attente.length && chantiers(e).length < ouvriers(e)) { const b = e.bat.find(q => q.id === e.attente[0]); e.attente.shift(); if (b) lancer(e, b, t); } }
// JSON ne connaît pas l'infini : les coffres ouverts reviennent en null.
export function relire(s) { let e = typeof s === 'string' ? JSON.parse(s) : s; if (!e || !Array.isArray(e.bat)) return null; for (const k in e.pris) if (e.pris[k] === null) e.pris[k] = Infinity; if (e.version === 10) migrer(e); if (e.version === 11) commerce(e); if (e.version === 12) secrets(e); if (e.version === 13) e = vraisMiels(e); if (e.version === 14) raisons(e); if (e.version === 15) menaces(e); if (e.version === 16) paliers(e); return e.version === VERSION ? e : null; }
// Version 15 : un but à la fois, et des missions qui disent pourquoi améliorer.
// Version 16 : des frelons rares, mais qui peuvent tuer une colonie. On repart sans aucun nid au village.
const AVANT15 = ['fleur', 'nectar', 'miel1', 'stock', 'vendre', 'vue', 'ruche2', 'rucheN2', 'plantes3', 'melange', 'fete', 'trophee', 'foret', 'couper', 'maison2', 'stagiaire', 'scierie', 'ruches2', 'jardin', 'nid', 'piege', 'boutique', 'rayon', 'rucher1', 'miels6', 'commande', 'miellerie2', 'foire', 'maison3', 'equip', 'bougie', 'entrepot2', 'regions3', 'secret', 'restaurer', 'miner', 'plantes15', 'ruches3', 'miellerie3', 'national', 'comptoir', 'maison4', 'ile', 'maison5', 'stagiaire2', 'miellerie5', 'europe', 'ruchers6', 'plantes36', 'grandprix', 'monde', 'premier'];
// Version 17 : les protections s'ouvrent une à une avec la maison. Le guet passe avant la harpe.
const AVANT16 = ['fleur', 'nectar', 'miel1', 'stock', 'vendre', 'vue', 'ruche2', 'rucheN2', 'plantes3', 'melange', 'fete', 'trophee', 'foret', 'couper', 'maison2', 'stagiaire', 'scierie', 'ruches2', 'jardin', 'nid', 'piege', 'boutique', 'rayon', 'rucher1', 'guet', 'miels6', 'commande', 'miellerie2', 'foire', 'maison3', 'equip', 'bougie', 'entrepot2', 'regions3', 'secret', 'restaurer', 'miner', 'plantes15', 'ruches3', 'miellerie3', 'national', 'comptoir', 'maison4', 'ile', 'maison5', 'stagiaire2', 'miellerie5', 'europe', 'ruchers6', 'plantes36', 'grandprix', 'monde', 'premier'];
function paliers(e) { e.version = 17; const q = AVANT16[e.quete]; e.quete = q ? q === 'guet' && nivType(e, 'guet') ? RANGQ.miels6 : RANGQ[q] : QUETES.length; }
function menaces(e) { e.version = 16; const q = AVANT15[e.quete]; e.quete = q ? AVANT16.indexOf(q) : AVANT16.length; e.frelons = []; e.essaims = 0; e.perdues = 0; for (const b of e.bat) if (b.type === 'ruche') { b.att = 0; b.vie = 1; } if (e.nids) { e.prochainNid = Date.now() + 2 * 3600e3; e.neuf16 = 1; } }
const AVANT14 = ['fleur', 'nectar', 'miel1', 'stock', 'vendre', 'vue', 'ruche2', 'rucheN2', 'plantes3', 'melange', 'fete', 'trophee', 'foret', 'couper', 'maison2', 'stagiaire', 'scierie', 'nid', 'piege', 'boutique', 'rayon', 'rucher1', 'miels6', 'commande', 'foire', 'maison3', 'equip', 'bougie', 'regions3', 'secret', 'restaurer', 'miner', 'plantes15', 'national', 'comptoir', 'ile', 'maison5', 'stagiaire2', 'europe', 'ruchers6', 'plantes36', 'grandprix', 'monde', 'premier'];
function raisons(e) { e.version = 15; const q = AVANT14[e.quete]; e.quete = q ? AVANT15.indexOf(q) : AVANT15.length; if (passe(e, 'nectar')) e.neuf15 = 1; return e; }
// Version 14 : des miels comme dans la vraie vie, et un hiver bien rempli. Cinq fleurs sans nectar laissent la place à de vraies plantes à miel.
const REMPLACE = { gentiane: 'framboisier', edelweiss: 'epilobe', ophrys: 'thym', lysmer: 'arbousier', nenuphar: 'bourdaine' };
function vraisMiels(a) {
  const inf = Object.keys(a.pris).filter(k => a.pris[k] === Infinity), mot = s => s.replace(/gentiane|edelweiss|ophrys|lysmer|nenuphar/g, m => REMPLACE[m]).replace(/[a-z]+(\+[a-z]+)+/g, m => m.split('+').sort().join('+'));
  const e = JSON.parse(mot(JSON.stringify(a))); for (const k of inf) e.pris[mot(k)] = Infinity; e.version = 14; Object.assign(e, { hiver: null, forme: {} }); e.cmd.l = e.cmd.l.filter(q => !(q.k[0] === 'f' && PL[q.k.slice(2)]?.pollen)); if (passe(e, 'foret')) e.neuf14 = 1; return e;
}
// Version 13 : les lieux secrets s'ouvrent, l'île se peuple.
const AVANT13 = ['fleur', 'nectar', 'miel1', 'stock', 'vendre', 'vue', 'ruche2', 'rucheN2', 'plantes3', 'melange', 'fete', 'trophee', 'foret', 'couper', 'maison2', 'stagiaire', 'scierie', 'nid', 'piege', 'boutique', 'rayon', 'rucher1', 'miels6', 'commande', 'foire', 'maison3', 'equip', 'bougie', 'regions3', 'miner', 'plantes15', 'national', 'comptoir', 'ile', 'maison5', 'stagiaire2', 'europe', 'ruchers6', 'plantes36', 'grandprix', 'monde', 'premier'];
function secrets(e) { e.version = 13; const q = AVANT13[e.quete]; e.quete = q ? AVANT14.indexOf(q) : AVANT14.length; Object.assign(e, { lieux: {}, sites: {}, mar: {}, act: 0 }); if (passe(e, 'foret')) e.neuf13 = 1; if (e.pos && Math.hypot(e.pos[0], e.pos[1]) > 60) e.pos = null; }
// Version 12 : boutique, commandes et produits. Les missions ajoutées au milieu du chemin décalent les suivantes.
const AVANT12 = ['fleur', 'nectar', 'miel1', 'stock', 'vendre', 'vue', 'ruche2', 'rucheN2', 'plantes3', 'melange', 'fete', 'trophee', 'foret', 'couper', 'maison2', 'stagiaire', 'scierie', 'nid', 'piege', 'rucher1', 'miels6', 'foire', 'maison3', 'equip', 'regions3', 'miner', 'plantes15', 'national', 'comptoir', 'ile', 'maison5', 'stagiaire2', 'europe', 'ruchers6', 'plantes36', 'grandprix', 'monde', 'premier'];
function commerce(e) { e.version = 12; const q = AVANT12[e.quete]; e.quete = q ? AVANT13.indexOf(q) : AVANT13.length; Object.assign(e, debutCommerce(e.t), { cire: 30 }); if (e.quete > AVANT13.indexOf('piege')) e.neuf12 = 1; }
// L'île a grandi, l'année a des saisons, et de nouvelles missions se sont glissées dans le chemin.
function migrer(e) {
  e.version = 12; Object.assign(e, debutCommerce(e.t), { cire: 30 }); e.an = 0; e.coupes = 0; e.mines = 0; e.vu = {}; for (const k in e.pris) if (e.pris[k] !== Infinity) delete e.pris[k];
  if (e.pos && Math.hypot(e.pos[0], e.pos[1]) > 60) e.pos = null; const id = ANCIENNES[e.quete]; e.quete = id ? AVANT13.indexOf(id) : AVANT13.length; if (e.quete > QUETES.findIndex(q => q.id === 'foret')) e.an = e.t; e.equipe = []; e.attente = []; e.frelons = []; e.prochainNid = 0;
  if (passe(e, 'stagiaire')) { engager(e, 0); if (e.bat.some(b => b.type === 'ouvrier')) engager(e, 1); } if (e.nids) e.prochainNid = e.t + 900000; e.nouveautes = 1;
}
const ANCIENNES = ['fleur', 'nectar', 'miel1', 'vendre', 'ruche2', 'rucheN2', 'plantes3', 'melange', 'fete', 'maison2', 'scierie', 'foret', 'nid', 'rucher1', 'miels6', 'foire', 'maison3', 'equip', 'regions3', 'plantes15', 'national', 'comptoir', 'ile', 'maison5', 'europe', 'ruchers6', 'plantes36', 'grandprix', 'monde', 'premier'];

// ---------- Le chemin : une mission à la fois, du premier pas au titre mondial ----------
const auNiveau = (e, type, n) => e.bat.filter(b => b.type === type && b.niv >= n).length;
const nb = o => Object.keys(o).length, regs = e => REGIONS.filter(r => e.regions[r.id].vue).length - 1, ruchers = e => REGIONS.filter(r => e.regions[r.id].niv > 0).length;
const Q = (id, t, x, val, max, gain, va) => ({ id, t, x, val, max, gain, va });
export const QUETES = [
  Q('fleur', 'Cueille ta première fleur', 'Marche jusqu’à la lumière jaune. Sans fleur, pas de miel.', e => nb(e.vues), 1, { francs: 30 }, { plante: true }),
  Q('nectar', 'Récolte le nectar', 'Touche la goutte au-dessus de la ruche. Fleurs + nectar = miel.', e => e.rec || 0, 1, { francs: 30 }, { bat: 'ruche' }),
  Q('miel1', 'Prépare ton premier miel', 'Entre dans la miellerie : fleurs et nectar y deviennent du miel.', e => nb(e.miels), 1, { francs: 40, gelee: 2 }, { bat: 'miellerie' }),
  Q('stock', 'Va voir tes pots', 'Entre dans l’entrepôt : tout ce que tu as y est rangé.', e => e.vu.entrepot || 0, 1, { francs: 20 }, { bat: 'entrepot', entrer: true }),
  Q('vendre', 'Vends ton miel', 'Cet argent paiera tes améliorations.', e => e.vendu, 1, { bois: 25 }, { onglet: 'miels' }),
  Q('vue', 'Regarde ton village d’en haut', 'Touche le bouton Village, en haut à droite.', e => e.vu.haut || 0, 1, { gelee: 2 }, { mode: true }),
  Q('ruche2', 'Pose une deuxième ruche', 'Deux ruches, deux fois plus de nectar.', e => nbPoses(e, 'ruche'), 2, { francs: 60 }, { onglet: 'batir' }),
  Q('rucheN2', 'Améliore une ruche', 'Une ruche pleine s’arrête. Une hausse de plus et elle en garde le double.', e => nivType(e, 'ruche'), 2, { francs: 50, bois: 20 }, { bat: 'ruche' }),
  Q('plantes3', 'Trouve 3 plantes', 'Chaque fleur donne un autre miel. Mélangées, elles plaisent au jury.', e => nb(e.vues), 3, { gelee: 3, nectar: 60 }, { plante: true }),
  Q('melange', 'Mélange deux fleurs', 'Un mélange vaut plus de points au concours.', e => Object.keys(e.miels).filter(c => c.includes('+')).length, 1, { francs: 80 }, { bat: 'miellerie' }),
  Q('fete', 'Gagne la Fête du village', 'Présente ton meilleur miel au jury.', e => e.concours.gagnes, 1, { gelee: 3 }, { onglet: 'monde' }),
  Q('trophee', 'Range ta coupe chez toi', 'Entre dans ta maison.', e => e.vu.maison || 0, 1, { francs: 60 }, { bat: 'maison', entrer: true }),
  Q('foret', 'Explore la Grande Forêt', 'Pour bâtir, il faut du bois : il vient de là. Va vers le nord.', e => e.regions.foret.vue ? 1 : 0, 1, { gelee: 4 }, { region: 'foret' }),
  Q('couper', 'Coupe 3 arbres', 'Pour agrandir ta maison. Cherche les troncs à croix blanche.', e => e.coupes, 3, { francs: 80 }, { tas: 'bois' }),
  Q('maison2', 'Agrandis ta maison', 'Elle débloque la scierie, la boutique, le jardin et une 3e ruche.', e => nivMaison(e), 2, { bois: 40, francs: 100 }, { bat: 'maison' }),
  Q('stagiaire', 'Deviens mentor à ton tour', 'Il fera tes chantiers, même quand tu n’es pas là.', e => e.equipe.length, 1, { gelee: 4 }, { ecran: 'equipe' }),
  Q('scierie', 'Construis une scierie', 'Elle coupe du bois à ta place, même jeu fermé.', e => nivType(e, 'scierie'), 1, { francs: 100 }, { onglet: 'batir' }),
  Q('ruches2', 'Deux ruches au niveau 2', 'Pleines trop vite, elles s’arrêtent. Ajoute-leur une hausse.', e => auNiveau(e, 'ruche', 2), 2, { francs: 120 }, { bat: 'ruche' }),
  Q('jardin', 'Plante un jardin', 'Près d’une ruche : 25 % de nectar en plus, et ta fleur toute l’année.', e => nivType(e, 'jardin'), 1, { gelee: 3 }, { onglet: 'batir' }),
  Q('nid', 'Chasse un nid de frelons', 'Les frelons tuent les colonies. Apprends à attraper leur reine.', e => e.nids, 1, { francs: 150 }, { nid: 'foret' }),
  Q('guet', 'Installe un guet à frelons', 'Il te prévient dès qu’une ruche est attaquée, même au loin.', e => nivType(e, 'guet'), 1, { gelee: 3 }, { onglet: 'batir' }),
  Q('boutique', 'Ouvre ta boutique', 'Elle vend à ta place, même jeu fermé.', e => nivType(e, 'marche'), 1, { francs: 80 }, { onglet: 'batir' }),
  Q('rayon', 'Remplis ta boutique', 'Sans pots en rayon, elle ne vend rien.', e => e.shop.mis || 0, 1, { gelee: 2 }, { ecran: 'boutique' }),
  Q('rucher1', 'Fonde un rucher en région', 'Il rapporte de l’argent tout le temps, sans rien faire.', e => ruchers(e) + (Object.values(e.regions).some(r => r.fin) ? 1 : 0), 1, { gelee: 4, bois: 60 }, { onglet: 'carte' }),
  Q('miels6', 'Crée 6 miels différents', 'Varier, c’est vendre plus cher : le marché se lasse vite.', e => nb(e.miels), 6, { francs: 300 }, { bat: 'miellerie' }),
  Q('commande', 'Livre une commande', 'Les clients paient mieux que le marché.', e => e.cmd.livrees, 1, { gelee: 3 }, { ecran: 'commandes' }),
  Q('miellerie2', 'Améliore ta miellerie', 'Un meilleur miel : plus de points au concours, plus d’argent.', e => auNiveau(e, 'miellerie', 2), 1, { gelee: 3, bois: 40 }, { bat: 'miellerie' }),
  Q('foire', 'Gagne la Foire de la région', 'Le jury veut un meilleur miel : fleurs rares et bonne miellerie.', e => e.concours.gagnes, 2, { gelee: 6 }, { onglet: 'monde' }),
  Q('maison3', 'Maison niveau 3', 'Elle débloque l’atelier, la carrière et la harpe à frelons.', e => nivMaison(e), 3, { francs: 400, bois: 100 }, { bat: 'maison' }),
  Q('piege', 'Pose une harpe à frelons', 'Près de tes ruches, elle ralentit les dégâts des frelons.', e => nivType(e, 'piege'), 1, { gelee: 3 }, { onglet: 'batir' }),
  Q('equip', 'Améliore ton équipement', 'Bottes, besace, enfumoir : tu explores plus vite.', e => Math.max(...Object.values(e.equip)) + (e.equipFin ? 1 : 0), 2, { gelee: 5 }, { onglet: 'batir' }),
  Q('bougie', 'Fabrique des bougies', 'La cire est offerte avec ton miel : vends-la en bougies.', e => e.faits, 1, { gelee: 5 }, { onglet: 'batir' }),
  Q('entrepot2', 'Agrandis ton entrepôt', 'Les prochains travaux demandent plus de bois qu’il ne peut en garder.', e => auNiveau(e, 'entrepot', 2), 1, { bois: 150, francs: 200 }, { bat: 'entrepot' }),
  Q('regions3', 'Découvre 3 régions', 'De nouvelles fleurs, donc de meilleurs miels.', e => regs(e), 3, { francs: 600, gelee: 5 }, { region: true }),
  Q('secret', 'Entre dans un lieu secret', 'Chacun donne un bonus. Suis le sentier.', e => Object.keys(SECRETS).filter(k => e.vu['l_' + k]).length, 1, { gelee: 5 }, { secret: true }),
  Q('restaurer', 'Restaure un lieu secret', 'Il te donnera un bonus pour toujours.', e => Object.keys(SECRETS).filter(k => nivLieu(e, k)).length, 1, { gelee: 8 }, { secret: true }),
  Q('miner', 'Casse 3 filons de pierre', 'Les grands bâtiments sont en pierre. Va dans les Hauts Sommets.', e => e.mines, 3, { gelee: 5 }, { tas: 'pierre' }),
  Q('plantes15', 'Trouve 15 plantes', 'Plus elles sont rares, plus le jury est content.', e => nb(e.vues), 15, { francs: 800, gelee: 6 }, { plante: true }),
  Q('ruches3', 'Deux ruches au niveau 3', 'Un grand miel boit beaucoup de nectar.', e => auNiveau(e, 'ruche', 3), 2, { francs: 500 }, { bat: 'ruche' }),
  Q('miellerie3', 'Miellerie niveau 3', 'Le jury national est difficile : il faut un miel encore meilleur.', e => auNiveau(e, 'miellerie', 3), 1, { gelee: 5 }, { bat: 'miellerie' }),
  Q('national', 'Gagne le Championnat national', 'Il ouvre le commerce avec le monde.', e => e.concours.gagnes, 3, { gelee: 10 }, { onglet: 'monde' }),
  Q('comptoir', 'Ouvre un comptoir à l’étranger', 'Tes pots s’y vendent bien plus cher.', e => nb(e.villes), 1, { francs: 1500 }, { onglet: 'monde' }),
  Q('maison4', 'Maison niveau 4', 'Elle débloque le fournil, le poulailler et une 5e ruche.', e => nivMaison(e), 4, { gelee: 8 }, { bat: 'maison' }),
  Q('ile', 'Explore toute l’île', 'Les fleurs les plus rares poussent au bout de l’île.', e => regs(e), 6, { francs: 2000, gelee: 10 }, { region: true }),
  Q('maison5', 'Maison niveau 5', 'Elle débloque le logis d’un 2e stagiaire et le piège à reines.', e => nivMaison(e), 5, { gelee: 15 }, { bat: 'maison' }),
  Q('stagiaire2', 'Accueille un deuxième stagiaire', 'Bâtis-lui un logis : deux chantiers à la fois.', e => e.equipe.length, 2, { gelee: 15 }, { onglet: 'batir' }),
  Q('miellerie5', 'Miellerie niveau 5', 'Pour l’Europe, il te faut l’une des meilleures mielleries.', e => auNiveau(e, 'miellerie', 5), 1, { gelee: 10 }, { bat: 'miellerie' }),
  Q('europe', 'Gagne la Coupe d’Europe', 'Cherche les accords secrets de la miellerie.', e => e.concours.gagnes, 4, { gelee: 15 }, { onglet: 'monde' }),
  Q('ruchers6', 'Un rucher dans chaque région', 'Six ruchers, six revenus permanents.', e => ruchers(e), 6, { francs: 8000, gelee: 15 }, { onglet: 'carte' }),
  Q('plantes36', 'Trouve les 36 plantes', 'Les plus rares se cachent loin des chemins.', e => nb(e.vues), 36, { gelee: 30 }, { plante: true }),
  Q('grandprix', 'Gagne le Grand Prix mondial', 'Il faut des fleurs très rares et une grande miellerie.', e => e.concours.gagnes, 5, { gelee: 30 }, { onglet: 'monde' }),
  Q('monde', 'Deviens champion du monde', 'Le dernier concours. Le sommet.', e => e.concours.gagnes, 6, { gelee: 50 }, { onglet: 'monde' }),
  Q('premier', 'Prends la première place mondiale', 'Dépasse Reine Aurelia au classement.', e => rang(e) === 1 ? 1 : 0, 1, { gelee: 100 }, { onglet: 'monde' }),
];
// Les grands buts : chaque concours gagné ouvre le suivant.
export const BUTS = [['fete', 'Gagner la Fête du village'], ['foire', 'Gagner la Foire de la région'], ['national', 'Gagner le Championnat national'], ['europe', 'Gagner la Coupe d’Europe'], ['grandprix', 'Gagner le Grand Prix mondial'], ['monde', 'Devenir champion du monde'], ['premier', 'Être le n°1 mondial']].map(([id, t]) => ({ id, t }));
export function but(e) { let d = 0; for (const [i, b] of BUTS.entries()) { const f = QUETES.findIndex(q => q.id === b.id); if (e.quete <= f) return { ...b, i, d, f, fait: e.quete - d, n: f - d + 1 }; d = f + 1; } return null; }
// Missions qui demandent un bâtiment à un certain niveau, ou un bâtiment neuf.
export const MONTER = { rucheN2: ['ruche', 2], ruches2: ['ruche', 2, 2], ruches3: ['ruche', 3, 2], miellerie2: ['miellerie', 2], miellerie3: ['miellerie', 3], miellerie5: ['miellerie', 5], entrepot2: ['entrepot', 2], maison2: ['maison', 2], maison3: ['maison', 3], maison4: ['maison', 4], maison5: ['maison', 5] };
export const NEUF = { ruche2: 'ruche', scierie: 'scierie', jardin: 'jardin', piege: 'piege', guet: 'guet', stagiaire2: 'ouvrier', equip: 'atelier', boutique: 'marche', rayon: 'marche', commande: 'marche', bougie: 'ciergerie' };
const enTravaux = (e, b) => b.fin || enFile(e, b) >= 0;
// Le bâtiment à améliorer pour la mission. { b } ou { attend } quand les travaux sont déjà lancés.
export function cible(e) {
  const m = MONTER[quete(e)?.id]; if (!m) return null; const [type, n, nb = 1] = m, l = e.bat.filter(b => b.type === type), reste = l.filter(b => b.niv < n).sort((a, b) => !!a.mort - !!b.mort || b.niv - a.niv || a.id - b.id), ok = l.length - reste.length;
  const c = reste.filter(b => enTravaux(e, b)); if (ok + c.length >= nb) return ok >= nb ? null : { attend: c[0] }; const b = reste.find(q => !enTravaux(e, q)); if (!b) return { attend: c[0] };
  if (b.niv >= nivMaxi(e, type)) { const h = e.bat.find(q => q.type === 'maison'); return enTravaux(e, h) ? { attend: h } : { b: h }; }
  const ent = petitEntrepot(e), k = coutDe(e, b), cap = capacite(e); return enTravaux(e, ent) && ['bois', 'pierre', 'nectar'].some(r => k[r] > cap) ? { attend: ent } : { b };
}
export const RANGQ = Object.fromEntries(QUETES.map((q, i) => [q.id, i]));
export const passe = (e, id) => e.quete > RANGQ[id]; // mission déjà réussie ?
export const quete = e => QUETES[e.quete] || null;
export function verifier(e) { const q = quete(e); if (!q || q.val(e) < q.max) return null; e.quete++; if (q.id === 'foret' && !e.an) { solder(e, Date.now()); e.an = Date.now() - 1; } for (const r in q.gain) gagner(e, r, q.gain[r]); return q; }

// ---------- Trophées, exposés dans la maison ----------
const T = (id, nom, comment, ok, or) => ({ id, nom, comment, ok, or });
export const TROPHEES = [...CONCOURS.map((c, i) => T('c' + i, c.nom, 'Gagne ce concours.', e => e.concours.gagnes > i, 1)),
  T('nids', 'Terreur des frelons', 'Chasse 10 nids.', e => e.nids >= 10), T('garde', 'Gardien du rucher', 'Chasse 5 nids au village sans perdre de ruche.', e => (e.sauves || 0) >= 5), T('herbier', 'Grand botaniste', 'Trouve les 36 plantes.', e => nb(e.vues) >= 36), T('miels', 'Maître mélangeur', 'Crée 25 miels.', e => nb(e.miels) >= 25), T('ile', 'Tour de l’île', 'Découvre les 7 régions.', e => regs(e) >= 6),
  T('bois', 'Bras de fer', 'Coupe 50 arbres.', e => e.coupes >= 50), T('accords', 'Oreille absolue', 'Trouve 12 accords secrets.', e => Object.keys(e.miels).filter(c => ACC[c]).length >= 12), T('riche', 'Bourse pleine', 'Vends pour 100 000 francs de miel.', e => e.vendu >= 1e5), T('couronne', 'Couronne d’or', 'Deviens n°1 mondial.', e => rang(e) === 1, 1)];
export const trophees = e => TROPHEES.filter(t => t.ok(e));

// ---------- Le conseil de Marcel : quoi améliorer maintenant, et pourquoi ----------
export const meilleure = e => Object.keys(e.miels).filter(k => e.miels[k].n > 0).reduce((a, k) => !a || note(e, k) > note(e, a) ? k : a, null);
const SERT = { scierie: 'Plus de bois pour tes chantiers, sans aller le couper.', carriere: 'Plus de pierre pour les grands bâtiments.', marche: 'Plus de rayons : elle vend plus pendant ton absence.', jardin: 'Plus de fleurs, sans aller les cueillir.', atelier: 'Pour un meilleur équipement.', poulailler: 'Plus de poules : les frelons font moins de dégâts.', ciergerie: 'Plus de bougies à la fois, vendues plus cher.', fournil: 'Plus de pains d’épices à la fois, vendus plus cher.', chai: 'Plus d’hydromel à la fois, vendu plus cher.', savonnerie: 'Plus de crèmes à la fois, vendues plus cher.' };
// La réserve qui manque pour le prochain gros chantier.
function tropPetit(e) { const cap = capacite(e), l = [e.bat.find(b => b.type === 'maison'), cible(e)?.b].filter(b => b && b.niv < NIVEAU_MAX); for (const b of l) { const c = cout(b.type, b.niv + 1); for (const r of ['bois', 'pierre', 'nectar']) if (c[r] > cap) return { b, r, n: c[r], cap }; } return null; }
export function raisonDe(e, b, t = Date.now()) {
  const n = b.niv + 1; switch (b.type) {
    case 'ruche': return pleine(e, b, t) ? 'Elle est pleine et s’est arrêtée. Une hausse de plus, et elle garde le double.' : 'Une hausse de plus : elle garde deux fois plus de nectar avant de s’arrêter.';
    case 'miellerie': { const k = meilleure(e), c = CONCOURS[e.concours.gagnes]; return k && c ? `Ton meilleur miel passe de ${note(e, k)} à ${note(e, k, n)} points. Le jury en demande ${c.note}.` : 'Un meilleur miel, vendu plus cher.'; }
    case 'entrepot': { const p = tropPetit(e); return p ? `${p.b.type === 'maison' ? 'Ta maison' : BATS[p.b.type].nom} demande ${p.n} de ${NOMRES[p.r]}, tu ne peux en garder que ${p.cap}.` : 'Plus de place : rien n’est perdu quand tu es absent.'; }
    case 'maison': { const l = Object.entries(BATS).filter(([k, q]) => k !== 'maison' && !q.decor && q.nb[n - 1] > q.nb[n - 2]).sort((a, b) => !!a[1].nb[n - 2] - !!b[1].nb[n - 2]).map(([k, q]) => q.nb[n - 2] ? `une ${q.nb[n - 1]}e ${q.nom.toLowerCase()}`.replace(/^une (?=\S+ (jardin))/, 'un ') : q.nom.toLowerCase()); return `Débloque : ${l.slice(0, 4).join(', ')}. Tout peut monter d’un niveau.`; }
    default: return SERT[b.type] || '';
  }
}
// Tout ce qui peut monter, du plus utile au moins utile.
export function conseils(e, t = Date.now()) {
  const cb = cible(e)?.b, petit = tropPetit(e), hiver = saison(e, t).i === 3, c = CONCOURS[e.concours.gagnes], k = meilleure(e), court = c && k && note(e, k) < c.note, cap = capacite(e), nm = nivMaison(e), bas = r => e.res[r] < cap * .15;
  const utile = b => b === cb ? 100 : b.type === 'entrepot' ? petit ? 90 : ['nectar', 'bois', 'pierre'].some(r => e.res[r] >= cap) ? 60 : 12 : b.type === 'ruche' ? (hiver ? 20 : pleine(e, b, t) ? 80 : bas('nectar') ? 58 : 34) : b.type === 'miellerie' ? court ? 75 : 40 : b.type === 'maison' ? e.bat.filter(q => q.niv >= nm && ['ruche', 'miellerie'].includes(q.type)).length >= 2 ? 70 : 45 : b.type === 'scierie' ? bas('bois') ? 55 : 25 : b.type === 'carriere' ? bas('pierre') && nm >= 3 ? 52 : 24 : 22;
  return e.bat.filter(b => !BATS[b.type].decor && b.niv && !enTravaux(e, b) && b.niv < nivMaxi(e, b.type)).map(b => ({ b, u: utile(b) - b.niv * 1.5 - (b.att ? 45 : 0) })).sort((x, y) => y.u - x.u || x.b.niv - y.b.niv).filter((q, i, l) => l.findIndex(o => o.b.type === q.b.type) === i).map(q => ({ ...q, r: peutAmeliorer(e, q.b) }));
}
export const manqueNectar = e => { const b = cible(e)?.b; return b ? Math.max(0, (coutDe(e, b).nectar || 0) - e.res.nectar) : 0; };
