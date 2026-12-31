// Les écrans du jeu : du texte court, un seul bouton principal par écran.
import { TAILLES } from './chasse.js';
import * as J from './regles.js';
import { REGIONS, REG, PLANTES, PL, ACCORDS, ACC, BATS, EQUIP, CONCOURS, VILLES, RIVAUX, SAISONS, STAGIAIRES, MENTOR, PRODUITS, PR, DECOS } from './contenu.js';
import { TAILLE, DEMI, LIEUX } from './terrain.js';
import { h, nf, temps, ic, cout, gain, barre, pot, fleur, etoiles, RARE, btn, vues } from './commun.js';
import { PEAUX, POILS, TEINTES, YEUX, CHOIX, CONDITIONS, ORDRE } from './perso.js';
import { continents } from './continents.js';

const segs = (a, v, l) => `<div class="segs" role="tablist">${l.map(([k, t]) => `<button role="tab" aria-selected="${k === v}" data-a="${a}" data-v="${k}">${t}</button>`).join('')}</div>`;
const ligne = (g, t, d, o = '', cl = '') => `<div class="ligne ${cl}">${g}<div><strong>${t}</strong>${d ? `<span>${d}</span>` : ''}</div>${o}</div>`;
export const hateBtn = (e, quoi, fin, t) => btn('hater', quoi, `Finir&nbsp;: <b data-prix="${fin}">${J.prixHate(fin - t)}</b>${ic('gelee', 18)}`, 'gel');
const faux = (type, niv) => ({ bat: [{ type, niv }], res: {} });
// Ce que le niveau change, en quelques mots.
export function effet(e, b, niv) {
  const n = x => x < 10 ? x.toFixed(1).replace('.', ',').replace(',0', '') : nf(x);
  switch (b.type) {
    case 'ruche': return `${n(J.debit(e, b, niv))} nectar par minute, garde ${nf(J.reserve(e, b, niv))}`; case 'scierie': case 'carriere': return `${n(J.debit(e, b, niv))} ${J.NOMRES[J.PRODUIT[b.type]]} par minute`;
    case 'entrepot': return `${nf(J.capacite(faux('entrepot', niv)))} de chaque`;
    case 'miellerie': { const f = faux('miellerie', niv), c = J.nbCuves(f); return `${c} cuve${c > 1 ? 's' : ''}, ${J.nbPots(f)} pots par cuve`; }
    case 'marche': return `${J.nbRayons(niv)} rayons de ${J.capRayon(niv)}, prix de tes produits +${6 * niv} %`;
    case 'ciergerie': case 'fournil': case 'chai': case 'savonnerie': { const p = PRODUITS.find(q => q.bat === b.type); return `${(4 + 4 * niv) * p.fait} ${p.plur} à la fois, ${nf(J.valeurProd(faux(b.type, niv), p, null))} francs pièce${p.part ? ' et plus' : ''}`; }
    case 'poulailler': return `${1 + niv} poules, dégâts des frelons −${10 * niv} %`;
    case 'atelier': return `Équipement jusqu’au niveau ${Math.min(J.EQ_MAX, niv + 1)}`;
    case 'jardin': return `${n(J.debit(e, b, niv) * 60)} fleurs par heure`;
    default: return '';
  }
}
const nouveautes = niv => Object.entries(BATS).filter(([k, b]) => k !== 'maison' && b.nb[niv - 1] > (b.nb[niv - 2] || 0)).map(([k, b]) => ({ k, b, n: b.nb[niv - 1] - (b.nb[niv - 2] || 0) }));

// Ce qu'on a trouvé sur l'île : [nom, où, dessin, quelque chose à y prendre].
export const reperes = (e, t) => [...Object.keys(J.SECRETS).filter(k => e.regions[k].lieu).map(k => [k, LIEUX[k].lieu, 'cle', J.lieuPret(e, k, t)]), ...J.ENDROITS.filter(q => e.sites[q.id]).map(q => [q.id, q.c, q.type === 'site' ? 'coffre' : 'sac', q.type === 'site' && (e.pris['t' + q.id] || 0) <= t])];
export const ECRANS = {
  // ---------- Un bâtiment ----------
  bat(G, id) {
    const e = G.e, t = Date.now(), b = e.bat.find(q => q.id === +id); if (!b) return null; const B = BATS[b.type], max = b.niv >= (B.max || J.NIVEAU_MAX); let s = '';
    if (b.mort) return { titre: 'Ruche détruite', sous: 'Les frelons ont tué la colonie.', img: G.vig.ruche, html: ruine(G, b) };
    if (b.fin) s += `<div class="bloc"><p class="gros">${b.niv ? `Travaux vers le niveau ${b.niv + 1}` : 'En construction'}</p>${barre(b.debut, b.fin)}${hateBtn(e, 'bat:' + b.id, b.fin, t)}</div>`;
    if (J.enFile(e, b) >= 0) s += `<div class="bloc"><p class="gros">Dans la file, n° ${J.enFile(e, b) + 1}</p>${btn('annuler', b.id, 'Annuler et reprendre mes ressources', 'large')}</div>`;
    if (['maison', 'entrepot', 'miellerie', 'marche'].includes(b.type) && b.niv) s += btn('entrerdans', b.type + ':' + b.id, 'Entrer', 'fort large'); if (b.type === 'ruche' && b.att) s += `<div class="niveau stop vie"><i style="transform:scaleX(${Math.ceil((b.vie ?? 1) * 50) / 50})"></i><b>État : ${Math.ceil((b.vie ?? 1) * 100)} %</b></div><p class="raison">${ic('frelon', 22)} ${J.vivantes(e) > 1 ? `Des frelons l’attaquent : détruite dans ${temps(Math.ceil(J.survie(e, b, t) / 60000) * 60)}.` : 'Des frelons l’attaquent. C’est ta dernière ruche : elle tient bon.'}</p>${btn('pister', b.att - 1, 'Trouver leur nid', 'fort large')}`;
    if (b.type === 'ruche' && b.niv && !b.att && (b.vie ?? 1) < 1) { const c = J.coutReparer(b), q = J.manque(e, c); s += `<div class="niveau stop vie"><i style="transform:scaleX(${b.vie})"></i><b>État : ${Math.ceil(b.vie * 100)} %</b></div>${btn('reparer', b.id, `Réparer ${cout(e, c)}`, 'fort large', q.length ? 'x' : '')}`; }
    const p = J.enAttente(e, b, t); if (J.debit(e, b) && !(b.fin && !b.niv)) s += btn('recolter', b.id, p ? `Récolter ${b.type === 'jardin' ? ic('fleur') : ic(J.PRODUIT[b.type])} ${nf(p)}` : 'Rien à récolter', p ? 'fort large' : 'large', p ? '' : 'x');
    if (b.niv && b.type === 'miellerie') s += btn('ouvrir', 'faire', 'Faire du miel', 'large') + cuves(G);
    if (b.niv && b.type === 'atelier') s += btn('ouvrir', 'equip', 'Améliorer mon équipement', 'fort large');
    if (b.niv && b.type === 'marche') s += btn('ouvrir', 'boutique', 'Gérer ma boutique', 'large');
    if (b.niv && PRODUITS.some(p => p.bat === b.type)) s += fabrique(G, b);
    if (b.type === 'jardin' && b.niv) s += `<h3>Fleur cultivée</h3><div class="choixfl">${Object.keys(e.vues).map(k => `<button class="fl" aria-pressed="${b.pl === k}" data-a="semer" data-v="${b.id}:${k}">${fleur(k)}<span>${PL[k].nom}</span></button>`).join('')}</div>`;
    if (b.type === 'ruche' && b.niv) { const f = J.pleine(e, b, t) ? 1 : Math.floor(J.remplie(e, b, t) * 50) / 50; s += `<div class="niveau ${f > .985 ? 'stop' : ''}"><i style="transform:scaleX(${f})"></i><b>${f > .985 ? 'Pleine : les abeilles s’arrêtent' : `Remplie à ${Math.round(f * 100)} %`}</b></div>`; const v = Math.round(J.bonusRuche(e, b) * 100); s += `<p class="note">${v ? `Fleurs voisines : nectar +${v} %` : 'Près d’un jardin, elle produit 25 % de plus.'}</p>`; }
    if (!b.fin && J.enFile(e, b) < 0 && !max) {
      const n = b.niv + 1, c = J.cout(b.type, n), r = J.peutAmeliorer(e, b), nv = b.type === 'maison' ? nouveautes(n) : null;
      s += `<div class="bloc"><h3>Niveau ${n}</h3>${nv ? '' : `<p class="pq">${h(J.raisonDe(e, b, t))}</p>`}${nv ? `<p>Débloque</p><div class="vigs">${nv.map(x => `<span><img src="${G.vig[x.k] || ''}" alt="">${x.b.nom}${x.n > 1 ? ' ×' + x.n : ''}</span>`).join('')}</div>` : `<p class="avant">${effet(e, b, b.niv)}<em>${effet(e, b, n)}</em></p>`}
      <p class="couts">${cout(e, c)}<span class="cout">${ic('temps', 18)}${temps(J.duree(b.type, n) * J.vitesseTravaux(e))}</span></p>${btn('ameliorer', b.id, J.chantiers(e).length >= J.ouvriers(e) ? 'Mettre dans la file' : 'Améliorer', r ? 'large' : 'fort large', r)}${r ? raison(e, r, c) : ''}</div>`;
    } else if (max && !B.decor && b.type !== 'ouvrier') s += `<p class="fini">Niveau maximum : ${effet(e, b, b.niv)}</p>`;
    if (b.type === 'ruche' && b.niv && (J.passe(e, 'nid') || b.att)) s += btn('ouvrir', 'defense', b.mus ? 'Muselière posée. Voir les protections' : 'Protéger des frelons', 'large');
    s += `<div class="rang">${btn('deplacer', b.id, 'Déplacer', 'petit')}</div>`;
    return { titre: B.nom, sous: B.decor || B.max === 1 ? B.quoi : `Niveau ${b.niv}. ${B.quoi}`, img: G.vig[b.type], html: s };
  },
  // ---------- L'équipe et les travaux ----------
  equipe(G) {
    const e = G.e, t = Date.now(), l = J.chantiers(e), n = J.ouvriers(e), choix = J.aEngager(e); let s = '';
    if (choix) return { titre: e.equipe.length ? 'Un deuxième stagiaire' : 'Choisis ton stagiaire', sous: 'Il s’occupera de tes chantiers.', html: `<div class="perso4">${STAGIAIRES.map((x, i) => e.equipe.some(q => q.i === i) ? '' : `<button class="stag" data-a="engager" data-v="${i}"><img src="${G.vig['s' + i]}" alt=""><strong>${x.nom}</strong><span>${x.mot}</span></button>`).join('')}</div>` };
    const qui = (img, nom, niv, b, plus) => `<div class="ligne membre"><img src="${img}" alt=""><div><strong>${nom}${niv}</strong>${b ? `<span>${BATS[b.type].nom}${BATS[b.type].max === 1 ? '' : `, niveau ${b.niv + 1}`}</span>${barre(b.debut, b.fin)}` : `<span class="bien">${plus}</span>`}</div>${b ? hateBtn(e, 'bat:' + b.id, b.fin, t) : ''}</div>`;
    if (!e.equipe.length) s += qui(G.vig.mentor, MENTOR.nom, ' <small>ton mentor</small>', l[0], 'Libre. Lance une amélioration !'); e.equipe.forEach((x, i) => { const k = J.niveauStage(x), suiv = J.NIV_STAGE[k]; s += qui(G.vig['s' + x.i], STAGIAIRES[x.i].nom, ` <small>niveau ${k}</small>`, l[i], 'Libre. Lance une amélioration !') + (suiv ? `<div class="mini-xp" title="Expérience"><i style="width:${(x.xp - J.NIV_STAGE[k - 1]) / (suiv - J.NIV_STAGE[k - 1]) * 100}%"></i><b>${x.xp}/${suiv} chantiers</b></div>` : ''); });
    s += `<p class="note">${e.equipe.length ? `Ton équipe travaille ${Math.round((1 - J.vitesseTravaux(e)) * 100)} % plus vite grâce à son expérience.` : 'Bientôt, tu formeras ton propre stagiaire.'}</p>`; if (e.equipe.length === 1) s += `<p class="note">Un 2e stagiaire arrive avec la maison niveau 5.</p>`;
    s += `<h3>File de travaux <small>${e.attente.length}/${J.fileMax(e)}</small></h3>${e.attente.length ? e.attente.map((id, i) => { const b = e.bat.find(q => q.id === id); return ligne(`<img class="vi" src="${G.vig[b.type]}" alt="">`, `${i + 1}. ${BATS[b.type].nom}`, `Niveau ${b.niv + 1}, ${temps(J.duree(b.type, b.niv + 1) * J.vitesseTravaux(e))}`, btn('annuler', b.id, 'Annuler', 'petit')); }).join('') : '<p class="note">Remplis-la avant de quitter : tout avance même jeu fermé.</p>'}`;
    const tous = e.quete ? J.conseils(e, t) : [], p = [...tous.slice(0, 1), ...tous.slice(1).filter(q => !q.r).slice(0, 3)]; if (p.length) s += `<h3>Quoi améliorer ?</h3>${p.map(({ b, r }, i) => ligne(`<img class="vi" src="${G.vig[b.type]}" alt="">`, `${i ? '' : '<span class="premier">Le plus utile</span>'}${BATS[b.type].nom} <small>niveau ${b.niv + 1}</small>`, `<span class="pq">${h(J.raisonDe(e, b, t))}</span>${cout(e, J.cout(b.type, b.niv + 1))} <span class="cout">${ic('temps', 16)}${temps(J.duree(b.type, b.niv + 1) * J.vitesseTravaux(e))}</span>`, r ? btn('bat', b.id, 'Voir', 'petit') : btn('ameliorer', b.id, l.length >= n ? 'Ajouter' : 'Lancer', 'petit' + (i ? '' : ' fort')), i ? '' : 'conseille')).join('')}`;
    for (const k in e.regions) { const r = e.regions[k]; if (r.fin) s += `<div class="bloc"><p class="gros">Rucher : ${REG[k].nom}, niveau ${r.niv + 1}</p>${barre(r.debut, r.fin)}${hateBtn(e, 'reg:' + k, r.fin, t)}</div>`; }
    for (const k in e.villes) { const v = e.villes[k]; if (v.finNiv) s += `<div class="bloc"><p class="gros">Comptoir : ${VILLES.find(q => q.id === k).nom}</p>${barre(v.debutNiv, v.finNiv)}${hateBtn(e, 'ville:' + k, v.finNiv, t)}</div>`; }
    return { titre: 'Équipe et travaux', sous: `${Math.min(n, l.length)} chantier${l.length > 1 ? 's' : ''} sur ${n}`, html: s };
  },
  // ---------- Protéger les ruches ----------
  defense(G) {
    const e = G.e, t = Date.now(), l = e.bat.filter(b => b.type === 'ruche' && b.niv), a = l.find(b => b.att), nu = l.filter(b => !b.mus).sort((p, q) => !!q.att - !!p.att || q.niv - p.niv), n = nu[0], pire = l.length ? Math.min(...l.map(b => J.survie({ ...e, frelons: [{ i: 99, t }] }, { ...b, att: 100, vie: 1 }, t))) : 0;
    const bati = (k, d) => { const q = e.bat.filter(b => b.type === k), w = q.some(b => !b.niv), mx = J.nbPermis(e, k), c = J.cout(k, 1), r = J.peutConstruire(e, k); return ligne(`<img class="vi" src="${G.vig[k]}" alt="">`, `${BATS[k].nom}${mx > 1 ? ` <small>${q.length}/${mx}</small>` : ''}`, `${d}${q.length < mx ? '<br>' + cout(e, c) : ''}`, q.length < mx ? btn('choisir', k, 'Bâtir', 'petit' + (q.length || r ? '' : ' fort'), r) : `<span class="bien">${w ? 'En travaux' : !mx ? `${ic('verrou', 18)} Maison niv. ${J.maisonPour(k, 1)}` : k === 'poulailler' && q[0].niv < 4 ? btn('bat', q[0].id, 'Voir', 'petit') : 'En place'}</span>`); };
    let s = a ? `<p class="raison">${ic('frelon', 22)} Une ruche est attaquée !</p>${btn('pister', a.att - 1, 'Trouver le nid', 'fort large')}` : ''; const mc = n && J.coutMus(n);
    s += `<h3>Être prévenu</h3>${bati('guet', 'Une alerte partout sur l’île.')}<h3>Ralentir les dégâts</h3>${ligne(ic('bouclier', 40), `Muselières <small>${l.length - nu.length}/${l.length}</small>`, `Une grille devant l’entrée : dégâts −40 %.${n ? '<br>' + cout(e, mc) : ''}`, n ? btn('museler', n.id, 'Poser', 'petit fort', J.manque(e, mc).length ? 'x' : '') : '<span class="bien">En place</span>')}${bati('piege', 'Pour les ruches voisines : dégâts −45 %.')}${bati('poulailler', 'Pour toutes les ruches : jusqu’à −40 %.')}<h3>Éviter les attaques</h3>${bati('piegereine', 'Chacun arrête une attaque sur trois.')}`;
    return { titre: 'Protéger mes ruches', sous: l.length ? `Attaquée, la plus fragile tient ${temps(Math.round(pire / 600000) * 600)}.` : '', html: s };
  },
  // ---------- Le chemin : les grands concours, et les étapes jusqu'au prochain ----------
  chemin(G) {
    const e = G.e, b = J.but(e); if (!b) return { titre: 'Mon chemin', sous: 'Tu es n°1 mondial !', html: `<div class="grande">${ic('coupe', 120)}</div>` };
    const c = CONCOURS[b.i], k = J.meilleure(e), n = k ? J.note(e, k) : 0; let s = `<ol class="route">${J.BUTS.map((q, i) => `<li class="${i < b.i ? 'ok' : i === b.i ? 'la' : ''}"><i>${i < b.i ? ic('coupe', 20) : i + 1}</i>${q.t}</li>`).slice(Math.max(0, b.i - 1), b.i + 2).join('')}</ol>`;
    if (c) s += `<div class="jauge"><i style="width:${n}%" class="${n >= c.note ? 'ok' : ''}"></i><b style="left:${c.note}%"><span>${c.note}</span></b></div><p class="centre">${n >= c.note ? 'Ton meilleur miel suffit au jury !' : `Ton meilleur miel : <b>${n}</b> points sur ${c.note}`}</p>`;
    const l = J.QUETES.slice(b.d, b.f + 1), i0 = e.quete - b.d; s += `<h3>Les étapes <small>${b.fait}/${b.n}</small></h3>${l.map((q, i) => i < i0 - 1 || i > i0 + 3 && i < l.length - 1 ? '' : `<div class="pas ${i < i0 ? 'ok' : i === i0 ? 'la' : ''}"><i>${i < i0 ? '✓' : i + 1 + b.d - b.d}</i><div><strong>${q.t}</strong>${i === i0 && q.x ? `<span>${q.x}</span>` : ''}</div></div>`).join('')}`;
    return { titre: 'Mon chemin', sous: 'Chaque concours gagné ouvre le suivant.', html: s };
  },
  // ---------- D'où vient chaque ressource ----------
  ressources(G, k) {
    const e = G.e, t = Date.now(), cap = J.capacite(e), n = k === 'gelee' ? e.gelee : e.res[k], prod = type => e.bat.filter(b => b.type === type && b.niv), R = {
      francs: ['Francs', 'Vends ton miel, gagne des concours.', 'Bâtir et améliorer.', btn('ouvrir', 'miels', 'Vendre mes miels', 'fort large')],
      nectar: ['Nectar', 'Tes ruches le produisent. Beaucoup au printemps, rien en hiver.', 'Faire du miel, avec des fleurs.', J.passe(e, 'fete') && n >= cap * .6 ? btn('toutesfleurs', '', 'En faire du miel toutes fleurs', 'fort large') : btn('nectar', '', 'Récolter mes ruches', 'fort large')],
      bois: ['Bois', 'Dans la Grande Forêt : arbres marqués d’une croix blanche. Puis avec ta scierie.', 'Tous les bâtiments.', btn('guider', 'tas:bois', 'Me guider vers du bois', 'fort large')],
      pierre: ['Pierre', 'Dans les Hauts Sommets et la Lande : filons brillants. Puis avec ta carrière.', 'Tout bâtiment à partir du niveau 4.', btn('guider', 'tas:pierre', 'Me guider vers de la pierre', 'fort large')],
      gelee: ['Gelée royale', 'Nouvelles plantes, coffres, essaims, frelons, concours.', 'Finir un chantier tout de suite, dormir jusqu’à la saison suivante.', '']
    }[k]; if (!R) return null; const ty = { nectar: 'ruche', bois: 'scierie', pierre: 'carriere' }[k], l = ty ? prod(ty) : [], d = l.reduce((a, b) => a + J.debit(e, b), 0) * (k === 'nectar' ? J.saison(e, t).s.nectar : 1);
    return { titre: `${ic(k, 30)} ${R[0]}`, sous: ty ? `${nf(n)} sur ${nf(cap)} dans l’entrepôt` : `Tu en as ${nf(n)}`, html: `<div class="d-ou"><div><b>D’où ça vient</b><p>${R[1]}</p></div><div><b>À quoi ça sert</b><p>${R[2]}</p></div></div>${ty ? `<p class="gros centre">${d ? `${ic(k)} ${d < 10 ? d.toFixed(1).replace('.', ',') : nf(d)} par minute` : k === 'nectar' ? '' : `Aucune ${BATS[ty].nom.toLowerCase()} pour l’instant`}</p>` : ''}${R[3]}${ty && n >= cap * .85 ? J.deuxieme(e) ? btn('choisir', 'entrepot', 'Construire un 2e entrepôt', 'large') : btn('bat', J.petitEntrepot(e).id, 'Agrandir l’entrepôt', 'large') : ''}` };
  },
  // ---------- Les saisons ----------
  saisons(G) {
    const e = G.e, t = Date.now(), x = J.saison(e, t), l = PLANTES.filter(p => e.vues[p.id] && p.s.includes(x.i)), inc = PLANTES.filter(p => !e.vues[p.id] && p.s.includes(x.i) && e.regions[p.reg].vue).length;
    return { titre: `${ic('s' + x.s.id, 30)} ${x.s.nom}`, sous: e.an ? '' : 'L’année commencera bientôt', html: `${x.i === 3 ? btn('ouvrir', 'hiver', 'L’atelier d’hiver', 'fort large') : ''}<div class="quatre">${SAISONS.map((q, i) => `<span class="${i === x.i ? 'la' : ''}">${ic('s' + q.id, 40)}${q.nom}</span>`).join('')}</div>${e.an ? `${barre(x.fin - J.DUREE_SAISON, x.fin)}<p class="note">avant la saison suivante. ${x.s.nectar ? `Nectar : ${Math.round(x.s.nectar * 100)} %` : 'Les abeilles se serrent au chaud : pas de nectar.'}</p>${J.forme(e) ? `<p class="bonus">${ic('nectar', 22)} Ruches en forme : ${pct(J.forme(e))}</p>` : ''}` : ''}<h3>En fleur maintenant</h3>${l.length ? `<div class="choixfl">${l.map(p => `<button class="fl" data-a="ouvrir" data-v="plantes:${p.id}">${fleur(p.id)}<span>${p.nom}</span></button>`).join('')}</div>` : '<p class="note">Aucune de tes plantes.</p>'}${inc ? `<p class="gros centre">Et ${inc} encore inconnue${inc > 1 ? 's' : ''} près de toi !</p>` : ''}${e.an ? btn('dormir', '', `Dormir jusqu’${{ p: 'à l’été', e: 'à l’automne', a: 'à l’hiver', h: 'au printemps' }[x.s.id]} ${J.prixSaison}${ic('gelee', 18)}`, 'large', G.dedans === 'maison' ? '' : 'x') + (G.dedans === 'maison' ? '' : '<p class="note">Il faut être chez toi, près du lit.</p>') : ''}` };
  },
  hiver(G, k) {
    const e = G.e, t = Date.now(); if (!J.estHiver(e, t)) return ECRANS.saisons(G); if (k) return { ...PANNEAUX[k](G, e, t), retour: 'hiver' };
    const h = J.hiver(e, t), p = J.etatPesee(e, t), x = J.saison(e, t), f = J.forme(e);
    return { titre: `${ic('sh', 30)} L’atelier d’hiver`, sous: 'Prépare tes ruches pour le printemps.', html: `${barre(x.fin - J.DUREE_SAISON, x.fin)}<div class="taches">${tache('pesee', 'balance', 'Peser', p.reste.length ? `${p.reste.length} ruche${p.reste.length > 1 ? 's' : ''} à peser` : p.maigres.length ? `${p.maigres.length} à nourrir` : 'Réserves pleines', p.fini, pct(.1))}${tache('varroa', 'varroa', 'Soigner', 'Contre le varroa', h.v, `${pct(.15)} au mieux`)}${tache('cadres', 'cadre', 'Cadres', `${h.c} sur ${J.CADRES_MAX}`, h.c >= J.CADRES_MAX, pct(.15))}${tache('marche', 'sapin', 'Marché', `${J.CLIENTS_NOEL - h.m} client${J.CLIENTS_NOEL - h.m > 1 ? 's' : ''}`, h.m >= J.CLIENTS_NOEL, 'prix doublés')}</div>${f ? `<p class="bonus">${ic('nectar', 22)} Ruches en forme : ${pct(f)} au printemps</p>` : ''}${btn('ouvrir', 'saisons', 'Voir les saisons', 'large')}` };
  },
  lit(G) { const s = ECRANS.saisons(G); return { ...s, titre: 'Ton lit' }; },
  // ---------- Les trophées ----------
  trophees(G) { const e = G.e, g = J.trophees(e); return { titre: 'Mes trophées', sous: `${g.length} sur ${J.TROPHEES.length}`, html: `<div class="troph">${J.TROPHEES.map(x => { const ok = g.includes(x); return `<div class="${ok ? 'ok' : ''}">${ic({ c: 'coupe', nids: 'frelon', herbier: 'fleur', miels: 'nectar', accords: 'nectar', ile: 'aventure', bois: 'bois', riche: 'francs', couronne: 'gelee' }[x.id] || 'coupe', 44)}<strong>${x.nom}</strong><span>${ok ? 'Gagné' : x.comment}</span></div>`; }).join('')}</div>` }; },
  // ---------- Faire du miel ----------
  faire(G) {
    const e = G.e, pl = G.melange ||= [], d = PLANTES.filter(p => e.fleurs[p.id] > 0 && !p.pollen), po = PLANTES.filter(p => e.fleurs[p.id] > 0 && p.pollen), cle = pl.length ? J.cleMiel(pl) : '', r = J.peutMiel(e, pl), neuf = cle && !e.miels[cle]; let s = '';
    for (let i = pl.length - 1; i >= 0; i--) if (pl[i] !== 'toutes' && !(e.fleurs[pl[i]] > 0)) pl.splice(i, 1);
    s += `<div class="recette">${[0, 1, 2].map(i => pl[i] ? `<button class="case plein" data-a="melange" data-v="${pl[i]}" aria-label="Retirer ${PL[pl[i]].nom}">${fleur(pl[i])}</button>` : '<span class="case"></span>').join('<b>+</b>')}<b>=</b>${pot(cle ? J.couleurMiel(cle) : '#d8d3c4', 62)}</div>`;
    const mx = J.maxMiel(e, pl), k = G.cuvee = Math.max(1, Math.min(G.cuvee || 1, mx));
    s += cle ? `<p class="gros centre">${neuf ? 'Nouveau miel !' : h(J.nomMiel(cle))}${J.pureRare(pl) ? ' <span class="rar">Miel rare</span>' : ''}</p>${mx > 1 ? quantite('cuvee', k, mx) : ''}<div id="calc"><p class="qte">${nf(J.nbPots(e) * k)} pots</p><p class="couts">${cle === 'toutes' ? '' : `<span class="cout">${ic('fleur', 18)}${pl.length > 1 ? `${pl.length} × ` : ''}${J.fleursPour(pl) * k}</span>`}<span class="cout">${ic('nectar', 18)}<i class="${e.res.nectar < J.nectarMiel(e, cle) * k ? 'non' : ''}">${nf(J.nectarMiel(e, cle) * k)}</i></span><span class="cout">${ic('temps', 18)}${temps(J.dureeMiel(e, cle, k))}</span><span class="cout">${ic('francs', 18)}${nf(J.prix(e, cle))} le pot</span></p></div>` : `<p class="centre">Choisis une à trois fleurs.</p>${J.passe(e, 'fete') && e.res.nectar >= J.nectarMiel(e, 'toutes') ? btn('melange', 'toutes', `Ou du miel toutes fleurs, sans cueillir`, 'large') : ''}`;
    const nr = e.bat.filter(b => b.type === 'ruche').reduce((a, b) => a + J.enAttente(e, b, Date.now()), 0), peu = /nectar/.test(r) && nr > 0;
    s += btn('preparer', '', cle && r ? h(r) : 'Préparer', 'fort large', r) + (peu ? btn('nectar', '', `Récolter tes ruches ${ic('nectar')} +${nf(nr)}`, 'fort large') : /nectar/.test(r) ? '<p class="raison">Tes ruches travaillent. Reviens dans un instant.</p>' : '') + cuves(G);
    s += `<h3>Tes fleurs</h3>` + (d.length ? `<div class="choixfl">${d.map(p => `<button class="fl ${e.fleurs[p.id] < J.FLEURS ? 'peu' : ''}" aria-pressed="${pl.includes(p.id)}" data-a="melange" data-v="${p.id}">${fleur(p.id)}<span>${p.nom}</span><b>${nf(e.fleurs[p.id])}</b></button>`).join('')}</div>` : '<p class="vide">Aucune fleur. Va en cueillir !</p>');
    if (po.length) { const n = J.pollenDe(e), f = e.forme?.pollen; s += `<h3>Pollen <small>pas de miel, mais les abeilles adorent</small></h3><div class="choixfl">${po.map(p => `<span class="fl">${fleur(p.id)}<span>${p.nom}</span><b>${nf(e.fleurs[p.id])}</b></span>`).join('')}</div>${btn('pollen', '', f ? `Ruches nourries : nectar +10 %` : `Nourrir mes ruches (${J.POLLEN_FAUT} fleurs)`, 'large', f || n < J.POLLEN_FAUT)}`; }
    return { titre: 'Miellerie', sous: '3 fleurs par sorte. Miel rare : 9.', img: G.vig.miellerie, html: s };
  },
  // ---------- Les miels ----------
  miels(G) {
    const e = G.e, v = G.vMiels ||= 'stock', l = Object.keys(e.miels).sort((a, b) => !e.miels[a].n - !e.miels[b].n || J.valeur(b) - J.valeur(a)), bo = J.nivBoutique(e), pc = bo && (e.cmd.offre || e.cmd.l.some(q => J.peutLivrer(e, q))) ? ' <i class="pt"></i>' : ''; let s = segs('vMiels', v, [['stock', 'Stock'], ...(bo ? [['commandes', 'Commandes' + pc], ['boutique', 'Boutique']] : []), ['accords', bo ? 'Accords' : 'Accords secrets']]);
    if (!bo && (v === 'commandes' || v === 'boutique')) return { titre: 'Ta boutique', sous: 'Elle vend pour toi, même jeu fermé.', html: `<div class="grande moy"><img src="${G.vig.marche}" alt=""></div><p class="centre">${e.bat.some(q => q.type === 'marche') ? 'Elle est en construction.' : 'Bâtis-la d’abord dans ton village.'}</p>${btn('batir', '', 'Bâtir', 'fort large')}` };
    if (v === 'commandes') return { titre: 'Commandes', sous: `${e.cmd.livrees} livrée${e.cmd.livrees > 1 ? 's' : ''}`, html: s + vCommandes(G) };
    if (v === 'boutique') return { titre: 'Ta boutique', sous: `Niveau ${bo}. ${nf(e.shop.vendus)} vente${e.shop.vendus > 1 ? 's' : ''}`, img: G.vig.marche, html: s + vBoutique(G) };
    if (v === 'stock') {
      const reste = l.filter(c => e.miels[c].n > 1), total = reste.reduce((q, c) => q + J.gainVente(e, c, e.miels[c].n - 1), 0);
      s += `<div class="rang">${btn('ouvrir', 'faire', 'Faire du miel', 'fort')}${total ? btn('toutvendre', '', `Vendre tout, garder 1 pot de chaque : ${ic('francs', 18)}${nf(total)}`) : ''}</div>`;
      const pr = PRODUITS.filter(p => J.nivType(e, p.bat)); if (pr.length) s += `<h3>Produits <small>${ic('cire', 18)} ${nf(e.cire)} cire</small></h3>${pr.map(p => { const b = e.bat.find(q => q.type === p.bat), n = e.prod[p.id]?.n || 0; return ligne(ic(p.id, 40), p.nom, n ? `${nf(n)} en stock, ${nf(J.prixArt(e, 'p:' + p.id))} francs pièce` : b.lot ? 'En fabrication' : 'Aucun en stock', btn('bat', b.id, b.lot ? 'Voir' : 'Fabriquer', 'petit')); }).join('')}<h3>Miels</h3>`;
      s += l.length ? l.map(c => ligne(pot(J.couleurMiel(c)), h(J.nomMiel(c)), `${e.miels[c].n} pot${e.miels[c].n > 1 ? 's' : ''}, note ${J.note(e, c)}${J.cours(e, c) < .8 ? '. <b class="baisse">Prix en baisse</b>' : ''}`, e.miels[c].n ? btn('ouvrir', 'vente:' + c, 'Vendre', 'petit') : '', e.miels[c].n ? '' : 'rien')).join('') : '<p class="vide">Tes miels seront rangés ici.</p>';
      return { titre: 'Commerce', sous: `${l.length} miel${l.length > 1 ? 's' : ''} créé${l.length > 1 ? 's' : ''}`, html: s };
    }
    const n = ACCORDS.filter(a => e.miels[a.cle]).length; s += '<p>Certains mélanges valent moitié plus. Un indice : une fleur de chacun.</p>' + ACCORDS.map(a => { const ok = e.miels[a.cle]; return ligne(pot(ok ? J.couleurMiel(a.cle) : '#cfcabb'), ok ? a.nom : '? ? ?', a.pl.map((p, i) => ok || i === 0 && e.vues[p] ? PL[p].nom : '?').join(' + '), ok ? `<span class="fait">Trouvé</span>` : '', ok ? '' : 'rien'); }).join('');
    return { titre: 'Accords secrets', sous: `${n} trouvé${n > 1 ? 's' : ''} sur ${ACCORDS.length}`, html: s };
  },
  vente(G, cle) {
    const e = G.e, m = e.miels[cle]; if (!m?.n) return ECRANS.miels(G); if (G.venteDe !== cle) { G.venteDe = cle; G.pots = m.n; } const n = G.pots = Math.max(1, Math.min(G.pots || 1, m.n)), t = Date.now(), f = J.gainVente(e, cle, n, t), c = J.cours(e, cle, t), der = f - J.gainVente(e, cle, n - 1, t);
    return { titre: h(J.nomMiel(cle)), sous: `${nf(m.n)} pot${m.n > 1 ? 's' : ''} en stock`, retour: 'miels', html: `<div class="grande moy">${pot(J.couleurMiel(cle), 96)}</div>${m.n > 1 ? quantite('pots', n, m.n) : ''}<div id="calc"><p class="qte">${nf(n)} pot${n > 1 ? 's' : ''}</p><p class="centre">Premier pot à ${nf(J.prix(e, cle) * c)} francs${n > 1 ? `, dernier à ${nf(der)}` : ''}.</p>${c < .95 ? '<p class="centre baisse">Tu en as vendu beaucoup : le prix remontera avec le temps.</p>' : ''}${btn('vendre', cle, `Vendre pour ${ic('francs', 20)}${nf(f)}`, 'fort large')}</div>` };
  },
  // ---------- Un rayon de la boutique ----------
  rayon(G, i) {
    const e = G.e, N = J.nivBoutique(e), r = e.shop.ray[i], cap = J.capRayon(N), l = J.articles(e); let s = '';
    if (r) s += `<div class="grande moy">${artIc(e, r.k, 90)}</div><p class="qte">${r.n}/${cap}</p>${segs('tarif', r.p, J.TARIFS.map((x, p) => [p, `${x.nom}<br>${ic('francs', 16)}${nf(J.prixArt(e, r.k) * x.k)}`])).replaceAll('data-v="', `data-v="${i}:`)}<p class="note">Un petit prix se vend plus vite.</p><div class="rang">${btn('garnir', `${i}|${r.k}`, 'Compléter', 'fort', !J.stockArt(e, r.k) || r.n >= cap)}${btn('viderrayon', i, 'Reprendre', '')}</div>`;
    s += `<h3>${r ? 'Mettre autre chose' : 'Que veux-tu vendre ?'}</h3>${l.filter(k => k !== r?.k).map(k => ligne(artIc(e, k, 40), h(J.nomArt(k)), `${nf(J.stockArt(e, k))} en stock, ${nf(J.prixArt(e, k) * J.TARIFS[r?.p ?? 1].k)} francs`, btn('garnir', `${i}|${k}`, `Mettre ${Math.min(cap, J.stockArt(e, k))}`, 'petit fort'))).join('') || `<p class="vide">Rien en stock.</p>${btn('ouvrir', 'faire', 'Faire du miel', 'fort large')}`}`;
    return { titre: r ? h(J.nomArt(r.k)) : `Rayon ${+i + 1}`, sous: 'Boutique', retour: 'boutique', html: s };
  },
  // ---------- Un lieu secret ----------
  lieu(G, id) {
    const e = G.e, t = Date.now(), S = J.SECRETS[id], n = J.nivLieu(e, id), pret = J.lieuPret(e, id, t); if (G.jeu?.id === id && pret) return { titre: S.act, sous: S.nom, html: jeuLieu(G, id) };
    let s = `<div class="bloc activite"><h3>${S.act}</h3><p>${S.mot}</p><p class="note">${S.gain}</p>${pret ? btn('activite', id, 'C’est parti', 'fort large') : `<p class="centre">${ic('temps', 20)} Reviens dans ${loinDans(e, id, t)}</p>`}</div>`;
    s += `<div class="bloc"><h3>${n ? `Restauré <small>niveau ${n} sur ${J.LIEU_MAX}</small>` : 'À restaurer'}</h3>${n ? `<p class="bonus">${ic(S.ic, 24)} ${S.bonus(n)}</p>` : ''}`; if (n < J.LIEU_MAX) { const c = J.coutLieu(id, n + 1), r = J.peutRestaurer(e, id); s += `<p class="avant">${n ? '' : 'Un bonus pour toujours'}<em>${S.bonus(n + 1)}</em></p><p class="couts">${cout(e, c)}</p>${btn('restaurer', id, 'Restaurer', r || pret ? 'large' : 'fort large', r)}${r ? raison(e, r, c) : ''}`; }
    return { titre: S.nom, sous: S.qui ? `Chez ${S.qui}` : 'Sous le cercle de pierres', html: s + '</div>' };
  },
  // ---------- Un marchand de carrefour ----------
  marchand(G, id) {
    const e = G.e, t = Date.now(), c = J.ENDROITS.find(q => q.id === id); let s = `<p class="gros centre">« ${J.MOTS[id]} »</p>`;
    if (id === 'fleurs') { const r = J.bouquets(e, t); s += `<p class="note">${r ? `Encore ${r} bouquet${r > 1 ? 's' : ''} aujourd’hui` : 'Tout est vendu. Reviens demain !'}</p>` + Object.keys(e.vues).sort((a, b) => PL[a].r - PL[b].r).map(k => ligne(fleur(k), PL[k].nom, `${J.FLEURS} fleurs`, btn('acheterfleur', k, cout(e, { francs: J.prixFleur(k) }), 'petit', !r || e.res.francs < J.prixFleur(k)))).join(''); }
    else if (id === 'auberge') { const a = J.appetit(e, t); s += `<p class="note">${a ? `Il achète encore ${a} article${a > 1 ? 's' : ''} aujourd’hui, 30 % plus cher.` : 'Le garde-manger est plein. Reviens demain !'}</p>` + (J.articles(e).map(k => { const n = Math.min(a, J.stockArt(e, k)); return ligne(artIc(e, k, 40), h(J.nomArt(k)), `${nf(J.stockArt(e, k))} en stock`, btn('auberge', k, n ? `${n} pour ${ic('francs', 18)}${nf(J.prixArt(e, k) * J.AUBERGE * n)}` : 'Plein', 'petit', !n)); }).join('') || '<p class="vide">Tu n’as rien à vendre.</p>'); }
    else { const o = J.offre(e, id, t), r = o.reste < 1 ? 'Reviens demain' : e.res.francs < o.prix ? 'Il te manque : francs' : o.r !== 'cire' && e.res[o.r] + o.n > J.capacite(e) ? 'Entrepôt trop plein' : ''; s += `<div class="grande moy">${ic(o.r, 96)}</div><p class="qte">+${nf(o.n)}</p><p class="note">Encore ${o.reste} lot${o.reste > 1 ? 's' : ''} aujourd’hui</p>${btn('acheter', id, `Acheter ${cout(e, { francs: o.prix })}`, 'fort large', r)}${r ? `<p class="raison">${r}</p>` : ''}`; }
    return { titre: c.qui, sous: c.nom, html: s };
  },
  // ---------- Un endroit de la carte ----------
  endroit(G, id) {
    const e = G.e, S = J.SECRETS[id], c = J.ENDROITS.find(q => q.id === id), t = Date.now(), f = e.pris['t' + id] || 0;
    return { titre: S ? S.nom : c.nom, sous: S ? 'Lieu secret' : c.type === 'marchand' ? `Chez ${c.qui}` : 'Un coffre chaque jour', retour: 'carte', html: `<p class="centre">${S ? S.act : c.type === 'marchand' ? J.MOTS[id] : f > t ? `Le coffre se remplit dans ${temps((f - t) / 1000)}` : 'Le coffre est plein !'}</p>${S && !J.lieuPret(e, id, t) ? `<p class="note">Activité prête dans ${loinDans(e, id, t)}</p>` : ''}${S && J.nivLieu(e, id) ? `<p class="bonus">${ic(S.ic, 24)} ${S.bonus(J.nivLieu(e, id))}</p>` : ''}${btn('guider', 'endroit:' + id, 'Me guider', 'fort large')}` };
  },
  // ---------- Les plantes ----------
  plantes(G, id) {
    const e = G.e;
    if (id) { const p = PL[id], ok = e.vues[id]; return { titre: ok ? p.nom : 'Plante inconnue', retour: 'plantes', sous: ok ? `<i>${p.latin}</i>` : '', html: `<div class="grande">${fleur(id, ok ? '' : 'ombre')}</div><p class="centre">${etoiles(p.r)} ${RARE[p.r]}, ${REG[p.reg].nom}</p><p class="centre">Fleurit ${p.s.map(i => ic('s' + SAISONS[i].id, 20) + ' ' + SAISONS[i].nom.toLowerCase()).join(', ')}</p>${ok ? `<p class="vers">${h(p.vers)}</p><p class="centre">Tu en as <strong>${nf(e.fleurs[id] || 0)}</strong>. ${p.pollen ? 'Pas de miel : du pollen pour tes ruches.' : `${p.rare ? '<span class="rar">Miel rare</span> 9 fleurs. Le pot' : 'Un pot de son miel'} : ${ic('francs', 18)}<strong>${nf(J.prix(e, id))}</strong>`}</p>${p.note ? `<p class="note">${p.note}</p>` : ''}` : `<p class="centre">${p.r === 4 ? 'Elle pousse loin des chemins.' : 'Cherche-la dans cette région.'}</p>`}${!J.enFleur(e, id, Date.now()) ? `<p class="gros centre">Prochaine floraison dans ${temps((J.quandFleurit(e, id, Date.now()) - Date.now()) / 1000)}</p>` : e.regions[p.reg].vue ? btn('chercher', id, ok ? 'Me guider vers elle' : 'Chercher par là', 'fort large') : ''}` }; }
    return { titre: 'Herbier', sous: `${vues(e)} plante${vues(e) > 1 ? 's' : ''} sur ${PLANTES.length}`, html: `${e.an ? btn('ouvrir', 'saisons', `${ic('s' + J.saison(e, Date.now()).s.id)} ${J.saison(e, Date.now()).s.nom} : voir les fleurs du moment`, 'large') : ''}` + REGIONS.map(r => { const l = PLANTES.filter(p => p.reg === r.id), n = l.filter(p => e.vues[p.id]).length; return `<h3>${e.regions[r.id].vue ? r.nom : 'Région inconnue'} <small>${n}/${l.length}</small></h3><div class="choixfl">${l.map(p => `<button class="fl" data-a="ouvrir" data-v="plantes:${p.id}">${fleur(p.id, e.vues[p.id] ? '' : 'ombre')}<span>${e.vues[p.id] ? p.nom : '?'}</span><small class="sais">${p.s.map(i => ic('s' + SAISONS[i].id, 15)).join('')}</small></button>`).join('')}</div>`; }).join('') };
  },
  // ---------- La carte ----------
  carte(G, id) {
    const e = G.e, t = Date.now(), pc = v => (v + DEMI) / TAILLE * 100;
    if (id) {
      const r = REG[id], s = e.regions[id], l = PLANTES.filter(p => p.reg === id), n = l.filter(p => e.vues[p.id]).length; let x = `<div class="minipl">${l.map(p => fleur(p.id, e.vues[p.id] ? '' : 'ombre')).join('')}</div>`;
      if (!s.vue) return { titre: 'Région inconnue', retour: 'carte', sous: '', html: `<p>Pars à pied depuis le village pour la découvrir.</p>${btn('guider', 'reg:' + id, 'Me guider', 'fort large')}` };
      if (id !== 'vallee') {
        const a = J.attenteRucher(e, id, t), m = J.peutRucher(e, id), c = J.coutRucher(id, s.niv + 1);
        if (s.nid.pv > 0) x += ligne(ic('frelon', 34), TAILLES[J.tailleNid(e, id)].nom + ' de frelons', s.niv ? 'Il divise les gains du rucher par deux' : 'Détruis-le : récompense à la clé', btn('guider', 'nid:' + id, 'Me guider', 'petit'));
        const d = J.demande(e, id); if (d) x += ligne(fleur(d.pl), `${r.habitant} veut du miel`, `${d.n} pots avec : ${PL[d.pl].nom}`, btn('ouvrir', 'habitant:' + id, 'Voir', 'petit'));
        x += `<div class="bloc"><h3>${s.niv ? `Rucher niveau ${s.niv}` : 'Fonder un rucher'}</h3>`;
        if (s.niv) x += `<p>Rapporte ${ic('francs', 18)}${nf(J.revenuReel(e, id))} par minute, et des fleurs.</p>${btn('recolterReg', id, a ? `Récolter ${ic('francs')} ${nf(a)}` : 'Rien à récolter', 'large ' + (a ? 'fort' : ''), a ? '' : 'x')}`;
        if (s.fin) x += barre(s.debut, s.fin) + hateBtn(e, 'reg:' + id, s.fin, t);
        else if (s.niv < J.RUCHER_MAX) x += `<p class="couts">${cout(e, c)}<span class="cout">${ic('temps', 18)}${temps(J.dureeRucher(s.niv + 1))}</span></p>${btn('rucher', id, s.niv ? `Passer au niveau ${s.niv + 1}` : 'Fonder le rucher', s.niv ? 'large' : 'fort large', m)}${m ? raison(e, m, c) : `<p class="note">${ic('francs', 16)}${nf(J.revenu(id, s.niv + 1))} par minute</p>`}`;
        x += '</div>';
      }
      return { titre: r.nom, retour: 'carte', sous: `${n} plantes sur ${l.length}`, html: btn('voyage', id, id === 'vallee' ? 'Rentrer au village' : 'Y aller', 'fort large') + x };
    }
    const nbR = REGIONS.filter(r => e.regions[r.id].niv).length, tot = REGIONS.reduce((a, r) => a + J.attenteRucher(e, r.id, t), 0), o = G.objectif();
    return { titre: 'Ta région', sous: `${REGIONS.filter(r => e.regions[r.id].vue).length} sur 7 découvertes, ${nbR} rucher${nbR > 1 ? 's' : ''}`, html: `<div class="ile"><canvas id="ilecv" width="640" height="640"></canvas>${REGIONS.map(r => { const s = e.regions[r.id]; return `<button class="lieu ${s.vue ? '' : 'inc'}" style="left:${pc(r.c[0])}%;top:${pc(r.c[1]) + (r.id === 'vallee' ? 8 : 0)}%" data-a="ouvrir" data-v="carte:${r.id}">${s.vue ? r.nom.replace(/^(La|Le|Les) /, '') : '?'}${s.niv ? `<b>${s.niv}</b>` : ''}</button>`; }).join('')}${reperes(e, t).map(([k, c, i, p]) => `<button class="rep ${p ? 'pret' : ''}" style="left:${pc(c[0])}%;top:${pc(c[1])}%" data-a="ouvrir" data-v="endroit:${k}" aria-label="${J.SECRETS[k]?.nom || J.ENDROITS.find(q => q.id === k).nom}">${ic(i, 20)}</button>`).join('')}${o ? `<i class="but" style="left:${pc(o[0])}%;top:${pc(o[1])}%"></i>` : ''}<i class="toi" style="left:${pc(G.m.pos.x)}%;top:${pc(G.m.pos.z)}%"></i></div><p class="note">Lieux trouvés : ${reperes(e, t).length} sur 18</p>${nbR ? btn('toutrucher', '', `Récolter tous les ruchers ${ic('francs')} ${nf(tot)}`, tot ? 'fort large' : 'large', tot ? '' : 'x') : '<p class="centre">Touche une région.</p>'}` };
  },
  habitant(G, id) {
    const e = G.e, r = REG[id], d = J.demande(e, id); if (!d) return { titre: r.habitant, sous: r.nom, html: '<p class="gros centre">« Merci pour tout, champion ! »</p>' };
    const l = J.mielPour(e, d.pl), n = l.reduce((a, c) => a + e.miels[c].n, 0);
    return { titre: r.habitant, sous: r.nom, html: `<div class="grande moy">${fleur(d.pl, e.vues[d.pl] ? '' : 'ombre')}</div><p class="gros centre">« Il me faut ${d.n} pots de miel avec : ${PL[d.pl].nom}. »</p><p class="centre">Tu en as <strong class="${n < d.n ? 'non' : ''}">${Math.min(n, d.n)}/${d.n}</strong></p><p class="couts">${gain({ francs: d.francs, gelee: d.gelee, renom: d.renom })}</p>${btn('livrer', id, 'Livrer', 'fort large', n < d.n ? 'x' : '')}` };
  },
  equip(G) {
    const e = G.e, t = Date.now(), a = J.nivType(e, 'atelier'); let s = '';
    if (e.equipFin) s += `<div class="bloc"><p class="gros">${EQUIP[e.equipFin.k].nom}, niveau ${e.equip[e.equipFin.k] + 1}</p>${barre(e.equipFin.debut, e.equipFin.fin)}${hateBtn(e, 'equip', e.equipFin.fin, t)}</div>`;
    for (const k in EQUIP) { const n = e.equip[k], r = J.peutEquip(e, k); s += `<div class="bloc"><h3>${EQUIP[k].nom} <small>niveau ${n}</small></h3><p>${EQUIP[k].quoi}</p>${n < J.EQ_MAX ? `<p class="couts">${cout(e, J.coutEquip(n))}<span class="cout">${ic('temps', 18)}${temps(J.dureeEquip(n))}</span></p>${btn('equiper', k, r && !/manque/.test(r) ? h(r) : 'Améliorer', 'large', r)}${/manque/.test(r) && k === 'bottes' ? raison(e, r) : ''}` : '<p class="fini">Niveau maximum</p>'}</div>`; }
    return { titre: 'Atelier', sous: a ? `Niveau ${a}` : '', img: G.vig.atelier, html: s };
  },
  // ---------- Le monde ----------
  monde(G, arg) {
    const e = G.e, t = Date.now(), v = G.vMonde ||= 'concours'; let s = segs('vMonde', v, [['concours', 'Concours'], ['rang', 'Classement'], ['villes', 'Comptoirs']]); const rang = J.rang(e);
    if (v === 'concours') {
      const c = J.concours(e), x = e.concours.cours, g = e.concours.gagnes; s += `<ol class="etapes">${CONCOURS.map((q, i) => `<li class="${i < g ? 'ok' : i === g ? 'la' : ''}" title="${q.nom}">${i < g ? ic('coupe', 22) : i + 1}</li>`).join('')}</ol><p class="gros centre">${c.nom}</p>`;
      if (x) s += x.fin > t ? `<p class="centre">Le jury goûte ton miel.</p>${barre(x.debut, x.fin)}${hateBtn(e, 'concours', x.fin, t)}` : btn('resultat', '', 'Voir le résultat', 'fort large');
      else {
        const l = Object.keys(e.miels).filter(k => e.miels[k].n > 0).sort((a, b) => J.note(e, b) - J.note(e, a)), k = l.includes(G.presente) ? G.presente : l[0], n = k ? J.note(e, k) : 0;
        s += `<div class="jauge"><i style="width:${n}%" class="${n >= c.note ? 'ok' : ''}"></i><b style="left:${c.note}%"><span>${c.note}</span></b></div>`;
        if (k) s += `<p class="centre">${h(J.nomMiel(k))} : <strong>${n}</strong> sur ${c.note} ${n >= c.note ? 'demandés' : 'points demandés'}</p>${btn('inscrire', k, n >= c.note ? 'Présenter ce miel' : 'Présenter quand même', n >= c.note ? 'fort large' : 'large')}${n < c.note ? conseil(G) : ''}<p class="couts">${gain({ francs: g >= 6 ? c.francs * .3 : c.francs, gelee: g >= 6 ? c.gelee * .3 : c.gelee, renom: g >= 6 ? c.renom * .1 : c.renom })}</p>`; else s += `<p class="vide">Il te faut un pot de miel.</p>${btn('ouvrir', 'faire', 'Faire du miel', 'fort large')}`;
        if (l.length > 1) s += `<div class="choixmiel">${l.slice(0, 6).map(q => `<button aria-pressed="${q === k}" data-a="presente" data-v="${h(q)}">${pot(J.couleurMiel(q), 34)}<span>${J.note(e, q)}</span></button>`).join('')}</div>`;
      }
      return { titre: 'Concours', sous: J.titre(e), html: s };
    }
    if (v === 'rang') {
      const l = [...RIVAUX.map(r => ({ ...r })), { nom: e.nom, renom: e.renom, moi: 1 }].sort((a, b) => b.renom - a.renom || (a.moi ? -1 : 1)), i = l.findIndex(x => x.moi), d = J.devant(e), vus = l.map((x, k) => ({ ...x, k })).filter(x => x.k < 3 || Math.abs(x.k - i) < 4); let prec = -1;
      s += `<p class="centre">${d ? `Encore ${ic('renom', 18)}<strong>${nf(d.renom - e.renom + 1)}</strong> pour dépasser ${h(d.nom)}.` : 'Tu es au sommet du monde !'}</p><ol class="rangs">${vus.map(x => { const tr = x.k > prec + 1 ? '<li class="trou">…</li>' : ''; prec = x.k; return `${tr}<li class="${x.moi ? 'moi' : ''}"><b>${x.k + 1}</b><span>${h(x.nom)}</span>${ic('renom', 18)}${nf(x.renom)}</li>`; }).join('')}</ol><p class="note">Le renom vient des plantes, des nouveaux miels, des bâtiments et des concours.</p>`;
      return { titre: 'Classement mondial', sous: `${rang === 1 ? '1re' : rang + 'e'} place, ${J.titre(e).toLowerCase()}`, html: s };
    }
    const o = J.mondeOuvert(e), sel = VILLES.find(q => q.id === G.ville) || VILLES[0], Y = y => ((y - 12) / 2.1 * 1.5 / 51 * 100).toFixed(1);
    s += `<div class="planete"><svg viewBox="0 0 100 51" aria-hidden="true">${continents()}</svg>${VILLES.map(q => { const w = e.villes[q.id], pr = w?.envoi && w.envoi.fin <= t; return `<button style="left:${q.x}%;top:${Y(q.y)}%" class="${w?.niv ? 'ok' : ''} ${pr ? 'pret' : ''}" aria-pressed="${sel === q}" data-a="ville" data-v="${q.id}" aria-label="${q.nom}">${w?.niv || ''}</button>`; }).join('')}</div>`;
    if (!o) s += `<p class="gros centre">Gagne le Championnat national pour vendre dans le monde entier.</p>`; else {
      const w = e.villes[sel.id], m = J.peutVille(e, sel), n = w?.niv || 0; s += `<div class="bloc"><h3>${sel.nom} ${n ? `<small>comptoir niveau ${n}</small>` : ''}</h3><p>Tes miels s’y vendent <strong>${J.kVille(sel, Math.max(1, n)).toFixed(1).replace('.', ',')} fois</strong> plus cher.</p>`;
      if (w?.envoi) s += w.envoi.fin > t ? `<p>${w.envoi.n} pots en route</p>${barre(w.envoi.debut, w.envoi.fin)}${hateBtn(e, 'envoi:' + sel.id, w.envoi.fin, t)}` : btn('encaisser', sel.id, `Encaisser ${ic('francs')} ${nf(w.envoi.francs)}`, 'fort large');
      else if (n) { const l = Object.keys(e.miels).filter(k => e.miels[k].n > 0).sort((a, b) => J.valeur(b) - J.valeur(a)).slice(0, 4); s += l.length ? `<p>Envoyer jusqu’à ${J.caisse(e, n)} pots (${temps(sel.t)}) :</p>` + l.map(k => { const q = Math.min(J.caisse(e, n), e.miels[k].n); return ligne(pot(J.couleurMiel(k), 34), h(J.nomMiel(k)), `${q} pots`, btn('expedier', sel.id + '|' + k, `Envoyer ${ic('francs', 18)}${nf(q * J.prix(e, k) * J.kVille(sel, n))}`, 'petit')); }).join('') : '<p class="vide">Prépare des pots à envoyer.</p>'; }
      if (w?.finNiv) s += barre(w.debutNiv, w.finNiv) + hateBtn(e, 'ville:' + sel.id, w.finNiv, t); else if (n < J.COMPTOIR_MAX) s += `<p class="couts">${cout(e, J.coutVille(sel, n + 1))}<span class="cout">${ic('temps', 18)}${temps(J.dureeVille(n + 1))}</span></p>${btn('comptoir', sel.id, n ? `Passer au niveau ${n + 1}` : 'Ouvrir un comptoir', n ? 'large' : 'fort large', m)}${m ? raison(e, m) : ''}`; s += '</div>';
    }
    return { titre: 'Comptoirs', sous: 'Vends dans le monde entier', html: s };
  },
  // ---------- Moi ----------
  moi(G) {
    const e = G.e, r = J.rang(e);
    return { titre: h(e.nom), sous: `${J.titre(e)}, village de ${h(e.village)}`, img: G.vig.moi, html: `<div class="chiffres"><div><b>${r === 1 ? '1er' : r + 'e'}</b>rang mondial</div><div><b>${nf(e.renom)}</b>renom</div><div><b>${vues(e)}/36</b>plantes</div><div><b>${Object.keys(e.miels).length}</b>miels créés</div><div><b>${e.nids}</b>nids chassés</div><div><b>${e.concours.gagnes}/6</b>concours</div></div>${btn('ouvrir', 'trophees', `${ic('coupe')} Mes trophées`, 'large')}${btn('perso', '', 'Changer de nom ou de style', 'fort large')}${btn('son', '', G.son.actif ? 'Couper le son' : 'Remettre le son', 'large')}<h3>Image</h3>${segs('image', G.m.reglage, [['auto', 'Auto'], ['fluide', 'Fluide'], ['belle', 'Belle']])}<p class="note">Auto choisit pour toi le meilleur réglage.</p>${btn('parties', '', 'Mes parties', 'large')}${document.body.classList.contains('tv') ? btn('quittertv', '', 'Quitter le mode TV', 'large') : btn('tv', '', `${ic('tele', 24)}Jouer sur la TV`, 'large')}` };
  },
};
export const artIc = (e, k, t = 44) => k[0] === 'm' ? pot(J.couleurMiel(k.slice(2)), t) : k[0] === 'p' ? ic(k.slice(2), t) : `<span class="mini-fl" style="width:${t}px">${fleur(k.slice(2))}</span>`;
export const enseigne = (c, t = 46) => `<svg class="ens" viewBox="0 0 48 48" width="${t}" height="${t}" aria-hidden="true"><rect x="7" y="20" width="34" height="23" rx="2" fill="#fffaf0" stroke="#17463d" stroke-width="2"/><path d="M4 20l5-13h30l5 13z" fill="${c.c}"/><path d="M14.500 7l-2 13h7.500l1-13zM27 7l1 13h7.500l-2-13z" fill="#fff" opacity=".85"/><rect x="12" y="27" width="9" height="16" fill="${c.c}"/><rect x="26" y="27" width="11" height="9" fill="#9fd0e4" stroke="#17463d" stroke-width="1.200"/></svg>`.replace(/(\d)\.(\d)00/g, '$1.$2');
// Un atelier : ce qu'il fabrique, en quelle quantité, avec quel miel.
function fabrique(G, b) {
  const e = G.e, t = Date.now(), p = PRODUITS.find(q => q.bat === b.type), st = e.prod[p.id]?.n || 0;
  if (b.lot) { const l = b.lot; return `<div class="bloc cuve">${ic(p.id, 44)}<div><strong>${l.fin <= t ? 'Prêt !' : `${nf(l.n)} ${l.n > 1 ? p.plur : p.nom.toLowerCase()}`}</strong>${l.fin > t ? barre(l.debut, l.fin) : ''}</div>${l.fin <= t ? btn('sortirprod', b.id, `Prendre les ${nf(l.n)}`, 'fort') : hateBtn(e, 'prod:' + b.id, l.fin, t)}</div>`; }
  const miels = p.miel ? Object.keys(e.miels).filter(c => e.miels[c].n >= p.miel).sort((a, c) => J.prix(e, a) - J.prix(e, c)) : []; if (p.miel && !miels.includes(G.mielDe)) G.mielDe = miels[0]; const cle = p.miel ? G.mielDe : null, mx = J.maxProd(e, p, cle), k = G.fournee = Math.max(1, Math.min(G.fournee || 1, mx));
  let s = `<div class="bloc"><div class="produit">${ic(p.id, 64)}<div><strong>${p.nom}</strong><span>${st ? `${nf(st)} en stock` : 'Se vend en boutique et sur commande.'}</span></div></div>`;
  if (p.miel && miels.length) s += `<p class="note">Quel miel ? Plus il est cher, plus le produit l’est aussi.</p><div class="choixpot">${miels.slice(0, 24).map(c => `<button aria-pressed="${c === cle}" data-a="mielde" data-v="${c}">${pot(J.couleurMiel(c), 34)}<span>${h(J.nomMiel(c))}</span><b>${nf(e.miels[c].n)}</b></button>`).join('')}</div>`;
  if (mx > 1) s += quantite('fournee', k, mx); s += `<div id="calc"><p class="qte">${nf(p.fait * k)} ${p.fait * k > 1 ? p.plur : p.nom.toLowerCase()}</p><p class="couts">${p.cire ? `<span class="cout">${ic('cire', 18)}<i class="${e.cire < p.cire * k ? 'non' : ''}">${p.cire * k} / ${nf(e.cire)}</i></span>` : ''}${p.miel ? `<span class="cout">${pot(cle ? J.couleurMiel(cle) : '#d8d3c4', 20)}${p.miel * k}</span>` : ''}<span class="cout">${ic('temps', 18)}${temps(J.dureeProd(e, p, k))}</span><span class="cout">${ic('francs', 18)}${nf(J.valeurProd(e, p, cle))} pièce</span></p></div>`;
  const r = p.cire && e.cire < p.cire ? 'Il te manque de la cire' : p.miel && !miels.length ? 'Il te manque du miel' : ''; return s + btn('fabriquer', b.id, r || 'Fabriquer', 'fort large', r) + (r ? `<p class="note">${/cire/.test(r) ? 'Tu gagnes de la cire à chaque mise en pots.' : 'Prépare d’abord un miel.'}</p>${btn('ouvrir', 'faire', 'Faire du miel', 'large')}` : '') + '</div>';
}
// ---------- L'hiver ----------
const tache = (k, im, nom, dit, ok, bon) => `<button class="tache ${ok ? 'ok' : ''}" data-a="ouvrir" data-v="hiver:${k}">${ic(im, 46)}<strong>${nom}</strong><span>${dit}</span><em>${ok ? '✓ Fait' : bon}</em></button>`;
const pct = k => `nectar +${Math.round(k * 100)} %`;
const jauge5 = (ml, vif) => `<div class="tube${vif ? ' vif' : ''}"><i class="cible"></i><i class="eau" style="transform:scaleY(${Math.min(1, ml / 10)})"></i></div>`;
const PANNEAUX = {
  pesee(G, e, t) {
    const p = J.etatPesee(e, t), h = J.hiver(e, t), c = J.prixCandi(e);
    return { titre: 'Peser les ruches', sous: `Sous ${J.LEGERE} kg, donne-leur du sucre.`, html: `<div class="pesees">${p.l.map((b, i) => { const s = h.p[b.id] || 0, kg = J.poids(e, b, t), m = s && kg < J.LEGERE; return `<div class="${m && s < 2 ? 'maigre' : s ? 'ok' : ''}"><img src="${G.vig.ruche}" alt=""><b>${s ? `${s === 2 ? kg + 5 : kg} kg` : '? kg'}</b>${!s ? btn('peser', b.id, 'Peser', 'petit fort') : m && s < 2 ? btn('nourrir', b.id, `Nourrir ${ic('francs', 16)}${nf(c)}`, 'petit fort', e.res.francs < c) : `<em>${s === 2 ? 'Nourrie' : 'Bien lourde'}</em>`}</div>`; }).join('')}</div>${p.fini ? `<p class="bonus">${ic('nectar', 22)} Toutes tes ruches passeront l’hiver : ${pct(.1)}</p>` : ''}` };
  },
  varroa(G, e, t) {
    const h = J.hiver(e, t), j = G.jeu?.id === 'varroa' ? G.jeu : null; let s;
    if (h.v) s = `<div class="grande moy">${ic('varroa', 90)}</div><p class="bonus">${ic('nectar', 22)} Ruches soignées : ${pct(.05 * h.v)}</p><p class="note">Prochain traitement l’hiver prochain.</p>`;
    else if (!j) s = `<div class="grande moy">${ic('varroa', 90)}</div><p class="centre gros">Ce parasite se cache sur les abeilles.</p><p class="centre">Verse ${J.DOSE} ml entre chaque cadre. Arrête au trait vert !</p>${btn('soigner', '', 'Commencer', 'fort large')}`;
    else s = `<div class="tubes">${Array.from({ length: J.RUELLES }, (_, i) => `<div>${jauge5(i < j.d.length ? j.d[i] : 0, i === j.d.length)}<b>${i < j.d.length ? ['Raté', 'Bof', 'Bien', 'Parfait'][J.pointsDose(j.d[i])] : i + 1}</b></div>`).join('')}</div>${btn('stopdose', '', 'Stop !', 'fort large')}`;
    return { titre: 'Soigner contre le varroa', sous: h.v || j ? '' : 'L’hiver est le meilleur moment.', html: s };
  },
  cadres(G, e, t) {
    const n = J.hiver(e, t).c, c = J.coutCadre(e), r = J.peutCadre(e, t);
    return { titre: 'Préparer les cadres', sous: 'La cire de l’hiver, les rayons du printemps.', html: `<div class="cadres">${Array.from({ length: J.CADRES_MAX }, (_, i) => `<span class="${i < n ? 'ok' : ''}">${ic('cadre', 46)}</span>`).join('')}</div>${n ? `<p class="bonus">${ic('nectar', 22)} ${n} cadre${n > 1 ? 's' : ''} : ${pct(.03 * n)}</p>` : ''}${n < J.CADRES_MAX ? `<p class="couts">${cout(e, { bois: c.bois })}<span class="cout">${ic('cire', 18)}<i class="${e.cire < c.cire ? 'non' : ''}">${c.cire} / ${nf(e.cire)}</i></span></p>${btn('cadre', '', r || 'Assembler un cadre', 'fort large', r)}${/cire/.test(r) ? `<p class="note">Chaque mise en pots donne de la cire.</p>${btn('ouvrir', 'faire', 'Faire du miel', 'large')}` : ''}` : ''}` };
  },
  marche(G, e, t) {
    const h = J.hiver(e, t), d = J.demandeNoel(e, t), av = `<div class="jours">${Array.from({ length: J.CLIENTS_NOEL }, (_, i) => `<i class="${i < h.m ? 'ok' : ''}"></i>`).join('')}</div>`; let s;
    if (G.noel) { const r = G.noel; s = `${av}<div class="grande moy">${artIc(e, r.bon, 84)}</div><p class="gros centre">${r.juste ? 'Exactement ça ! Il paie double.' : `Il pensait à autre chose : ${h2(J.nomArt(r.bon))}.`}</p><p class="couts">${gain({ francs: r.f })}</p>${btn('noelsuite', '', r.fini ? 'Terminer' : 'Client suivant', 'fort large')}`; }
    else if (h.m >= J.CLIENTS_NOEL) s = `<div class="grande moy">${ic('sapin', 100)}</div><p class="gros centre">${h.g} client${h.g > 1 ? 's' : ''} comblé${h.g > 1 ? 's' : ''} sur ${J.CLIENTS_NOEL}</p><p class="note">Le marché revient l’hiver prochain.</p>`;
    else if (!d) s = `<div class="grande moy">${ic('sapin', 90)}</div><p class="vide">Ton étal est vide.</p>${btn('ouvrir', 'faire', 'Faire du miel', 'fort large')}`;
    else s = `${av}<div class="souhait">${ic('sapin', 44)}<p>« ${h2(d.mot)} »</p></div><div class="choix3">${d.l.map(k => `<button data-a="servir" data-v="${k}">${artIc(e, k, 56)}<span>${h2(J.nomArt(k))}</span><small>${ic('francs', 15)}${nf(J.prixArt(e, k))}</small></button>`).join('')}</div><p class="note">Le bon choix rapporte le double. Il en prend ${d.n}.</p>`;
    return { titre: 'Marché de Noël', sous: 'Devine ce que chaque client cherche.', html: s };
  },
};
const h2 = h;
// ---------- Les lieux secrets ----------
const loinDans = (e, id, t) => temps((e.lieux[id].h - t) / 1000), CRISTAUX = ['#5fc8f0', '#ff7ab0', '#ffd23c', '#7fdc8a'];
function jeuLieu(G, id) { // l'activité en cours, propre à chaque lieu
  const e = G.e, t = Date.now(), j = G.jeu;
  if (id === 'foret') { const q = j.l[j.i]; return `<p class="gros centre vers">${h(q.vers)}</p><p class="centre">Quelle fleur est-ce ?</p><div class="choix3">${q.ch.map(k => `<button class="${j.dit ? k === q.b ? 'juste' : k === j.dit ? 'faux' : 'pale' : ''}" data-a="enigme" data-v="${k}"${j.dit ? ' disabled' : ''}>${fleur(k)}<span>${PL[k].nom}</span></button>`).join('')}</div><p class="note">Énigme ${j.i + 1} sur ${j.l.length}</p>`; }
  if (id === 'collines') return `<div class="roue"><i class="zone"></i><i class="zone fine"></i><div id="ailes"><i></i><i></i><i></i><i></i><b></b></div></div>${btn('stopailes', '', 'Stop !', 'fort large')}`;
  if (id === 'lande') return `<p class="gros centre" id="simontxt">Écoute…</p><div class="cristaux">${CRISTAUX.map((c, i) => `<button data-a="cristal" data-v="${i}" aria-label="Cristal ${i + 1}"><svg viewBox="0 0 60 80"><path d="M30 3l20 24-8 48H18L10 27z" fill="${c}"/><path d="M30 3l-8 26 4 46M30 3l9 26-4 46M10 27l12 2h17l11-2" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/></svg></button>`).join('')}</div><div class="jours">${[1, 2, 3, 4, 5].map(i => `<i class="${j.s >= i ? 'ok' : ''}"></i>`).join('')}</div>`;
  if (id === 'cote') {
    const l = J.articles(e); if (!l.includes(G.charge)) G.charge = l[0]; if (!l.length) return `<p class="vide">Tu n’as rien à vendre.</p>${btn('ouvrir', 'faire', 'Faire du miel', 'fort large')}`; const k0 = G.charge, mx = Math.min(J.cale(e), J.stockArt(e, k0)), n = G.nbCharge = Math.max(1, Math.min(G.nbCharge || mx, mx));
    return `<div class="choixpot">${l.slice(0, 20).map(k => `<button aria-pressed="${k === k0}" data-a="chargede" data-v="${k}">${artIc(e, k, 34)}<span>${h(J.nomArt(k))}</span><b>${nf(J.stockArt(e, k))}</b></button>`).join('')}</div>${mx > 1 ? quantite('nbCharge', n, mx) : ''}<div id="calc"><p class="qte">${nf(n)} à bord</p><p class="centre">${ic('francs', 18)} ${nf(J.prixArt(e, k0) * J.NAVIRE)} pièce, au lieu de ${nf(J.prixArt(e, k0))}</p>${btn('charger', '', `Charger pour ${ic('francs', 20)}${nf(J.prixNavire(e, k0, n))}`, 'fort large')}</div>`;
  }
  const a = Object.keys(e.fleurs).filter(k => e.fleurs[k] > 0).sort((x, y) => e.fleurs[y] - e.fleurs[x]), r = J.trocsReste(e, t); if (!a.length) return '<p class="vide">Reviens avec des fleurs.</p>'; if (!a.includes(G.trocA)) G.trocA = a[0];
  return `<p class="note">Encore ${r} échange${r > 1 ? 's' : ''} aujourd’hui</p><h3>Tu donnes</h3><div class="choixfl rangee">${a.map(k => `<button class="fl" aria-pressed="${k === G.trocA}" data-a="troca" data-v="${k}">${fleur(k)}<span>${PL[k].nom}</span><b>${nf(e.fleurs[k])}</b></button>`).join('')}</div><h3>Tu reçois ${J.FLEURS} fleurs</h3>${Object.keys(e.vues).filter(k => k !== G.trocA).sort((x, y) => PL[y].r - PL[x].r).map(k => { const n = J.tauxTroc(G.trocA, k); return ligne(fleur(k), PL[k].nom, etoiles(PL[k].r), btn('troquer', k, `Contre ${n}`, 'petit', e.fleurs[G.trocA] < n)); }).join('')}`;
}
const prime = p => `<span class="cout">${ic('francs', 18)}${nf(p.francs)}${p.gelee ? ` ${ic('gelee', 18)}${p.gelee}` : ''}${p.renom ? ` <small>+${nf(p.renom)} renom</small>` : ''}</span>`;
// Il manque des pots : le bon atelier à un geste.
const manque = (e, k) => { if (k[0] === 'p') { const b = e.bat.find(q => q.type === PR[k.slice(2)].bat); return btn('bat', b?.id, 'Fabriquer', 'petit'); } return btn('mielpour', k, 'Faire ce miel', 'petit'); };
function vCommandes(G) {
  const e = G.e, t = Date.now(), c = e.cmd; let s = '';
  if (c.offre) { const o = c.offre, q = J.client(o.c); s += `<div class="cmd contrat">${enseigne(q, 56)}<div><strong>${q.nom} te propose un contrat</strong><p>${artIc(e, o.k, 26)} ${o.n} ${h(J.nomArt(o.k, o.n))} par jour, pendant ${o.total} jours</p><p>${prime(o.prime)} par livraison, puis ${prime(o.bonus)}</p></div><div class="rang">${btn('refuser', '', 'Non merci', 'petit')}${btn('signer', '', 'Signer', 'fort')}</div></div>`; }
  if (c.contrat) { const o = c.contrat, q = J.client(o.c), ouv = J.contratOuvert(o, t), st = J.stockLiv(e, o.k); s += `<div class="cmd contrat">${enseigne(q, 56)}<div><strong>Contrat : ${q.nom}</strong><div class="jours">${Array.from({ length: o.total }, (_, i) => `<i class="${i < o.fait ? 'ok' : ''}"></i>`).join('')}</div><p>${artIc(e, o.k, 26)} <b class="${st < o.n && ouv ? 'non' : ''}">${Math.min(st, o.n)}/${o.n}</b> ${h(J.nomArt(o.k, o.n))}</p><p class="petit">${ouv ? `À livrer avant ${temps((o.fin - t) / 1000)}` : `Livré. La suite dans ${temps((o.fin - 86400000 - t) / 1000)}`}. À la fin : ${prime(o.bonus)}</p></div>${ouv ? `<div class="rang">${st < o.n ? manque(e, o.k) : ''}${btn('livrercontrat', '', `Livrer ${prime({ francs: o.prime.francs })}`, 'fort', st < o.n)}</div>` : ''}</div>`; }
  s += c.l.slice().sort((a, b) => J.peutLivrer(e, b) - J.peutLivrer(e, a) || a.fin - b.fin).map(o => { const q = J.client(o.c), st = J.stockLiv(e, o.k), f = (c.faites[o.c] || 0) % 3; return `<div class="cmd">${enseigne(q)}<div><strong>${q.nom}</strong><p class="petit">« ${q.mot} »</p><p class="veut">${artIc(e, o.k, 34)}<span>${h(J.nomArt(o.k, o.n))}</span><b class="${st < o.n ? 'non' : 'bien'}">${Math.min(st, o.n)}/${o.n}</b></p><p class="petit">${ic('temps', 16)} ${temps((o.fin - t) / 1000)} <span class="coeurs" title="3 livraisons ouvrent un contrat">${[0, 1, 2].map(i => `<i class="${i < f ? 'ok' : ''}">♥</i>`).join('')}</span></p></div><div class="rang">${btn('passer', o.id, 'Passer', 'petit')}${st < o.n ? manque(e, o.k) : ''}${btn('livrercmd', o.id, `Livrer ${prime({ francs: o.prime.francs, gelee: o.prime.gelee })}`, 'fort', st < o.n)}</div></div>`; }).join('');
  if (c.l.length < J.CMD_MAX) s += `<p class="note">Prochaine commande dans ${temps(Math.max(5, (c.pro - t) / 1000))} environ.</p>`; return s + '<p class="note">Trois livraisons au même client ouvrent un contrat bien payé.</p>';
}
function vBoutique(G) {
  const e = G.e, N = J.nivBoutique(e), S = e.shop, a = J.affluence(e), cap = J.capRayon(N); let s = '';
  s += `<div class="caisse"><div>${ic('sac', 40)}<div><b>${nf(S.caisse)} francs</b><span>${a ? `Environ ${Math.max(1, Math.round(a * 60))} ventes par heure` : 'Rayons vides : aucun client.'}</span></div></div>${btn('caisse', '', 'Encaisser', 'fort', S.caisse < 1)}</div>`;
  s += `<div class="rayons">${Array.from({ length: J.nbRayons(N) }, (_, i) => { const r = S.ray[i]; return `<button class="rayon ${r?.n ? '' : 'vide'}" data-a="ouvrir" data-v="rayon:${i}">${r ? `${artIc(e, r.k, 46)}<strong>${h(J.nomArt(r.k))}</strong><span class="jau"><i style="transform:scaleX(${r.n / cap})"></i><b>${r.n}/${cap}</b></span><em>${ic('francs', 16)}${nf(J.prixArt(e, r.k) * J.TARIFS[r.p].k)}</em>` : '<b class="plus">+</b><strong>Rayon vide</strong>'}</button>`; }).join('')}</div>${J.articles(e).length ? btn('toutgarnir', '', 'Remplir tous les rayons', 'large') : btn('ouvrir', 'faire', 'Faire du miel', 'fort large')}`;
  const ch = J.charme(e); s += `<h3>Décorer <small>clients +${ch} %</small></h3><div class="decos">${DECOS.map(d => { const ok = S.deco[d.id], tr = N < d.niv; return `<div class="deco ${ok ? 'ok' : ''}"><strong>${d.nom}</strong><span>Clients +${d.charme} %</span>${ok ? '<em>Installé</em>' : tr ? `<em>Boutique niv. ${d.niv}</em>` : btn('decorer', d.id, cout(e, { francs: d.francs }), 'petit', e.res.francs < d.francs)}</div>`; }).join('')}</div>`;
  const b = e.bat.find(q => q.type === 'marche'); return s + `<div class="rang">${btn('entrerdans', 'marche', 'Entrer', '')}${btn('bat', b.id, 'Agrandir', '')}</div>`;
}
// Choisir une quantité : glisser, ou toucher moins, plus et Max.
const quantite = (k, v, max) => `<div class="quant">${btn('quant', k + ':-', '−', '', v <= 1)}<input type="range" min="1" max="${max}" value="${v}" data-q="${k}" aria-label="Quantité">${btn('quant', k + ':+', '+', '', v >= max)}${btn('quant', k + ':max', 'Max', '', v >= max)}</div>`;
function conseil(G) {
  const e = G.e, k = J.conseil(e); if (!k?.ok) { const t = Date.now(), l = PLANTES.filter(p => !e.vues[p.id] && e.regions[p.reg].vue && p.r > 1).sort((a, b) => J.enFleur(e, b.id, t) - J.enFleur(e, a.id, t) || b.r - a.r), p = l[0], reg = REGIONS.some(r => !e.regions[r.id].vue), la = p && J.enFleur(e, p.id, t); return `<div class="bloc"><p>Il te faut des plantes plus rares${!p && !reg ? ' ou une meilleure miellerie' : ''}.</p>${la ? `<div class="grande moy">${fleur(p.id, 'ombre')}</div><p class="centre">${etoiles(p.r)} ${REG[p.reg].nom}</p>${btn('chercher', p.id, 'Partir la chercher', 'fort large')}` : reg ? btn('ouvrir', 'carte', 'Explorer une nouvelle région', 'fort large') : p ? `<p class="note">Une plante inconnue fleurit ${SAISONS[p.s[0]].le} : ${REG[p.reg].nom}.</p>${btn('ouvrir', 'saisons', 'Voir les saisons', 'large')}` : btn('ouvrir', 'bat:' + e.bat.find(b => b.type === 'miellerie').id, 'Améliorer la miellerie', 'fort large')}</div>`; } const m = k.pl.filter(p => (e.fleurs[p] || 0) < J.fleursPour(k.pl)), enc = e.lots.some(l => l.cle === J.cleMiel(k.pl));
  return `<div class="bloc"><h3>Conseil</h3><div class="minipl">${k.pl.map(p => fleur(p, m.includes(p) ? 'pale' : '')).join('')}</div><p class="centre">${k.pl.map(p => PL[p].nom).join(' + ')} : note ${k.note}</p>${enc ? btn('ouvrir', 'faire', 'Le miel se prépare', 'fort large') : m.length ? (J.enFleur(e, m[0], Date.now()) ? btn('chercher', m[0], `Chercher : ${PL[m[0]].nom}`, 'fort large') : `<p class="note">${PL[m[0]].nom} fleurit ${SAISONS[PL[m[0]].s[0]].le}. Dors chez toi pour y arriver plus vite.</p>${btn('ouvrir', 'saisons', 'Voir les saisons', 'large')}`) : btn('conseil', '', 'Faire ce miel', 'fort large')}</div>`;
}
function ruine(G, b) {
  const e = G.e, t = Date.now(), c = J.coutRebatir(e, b), r = J.peutRebatir(e, b), fi = J.enFile(e, b); if (b.fin) return `<div class="bloc"><p class="gros">Une nouvelle colonie s’installe</p>${barre(b.debut, b.fin)}${hateBtn(e, 'bat:' + b.id, b.fin, t)}</div>`; if (fi >= 0) return `<div class="bloc"><p class="gros">Dans la file, n° ${fi + 1}</p>${btn('annuler', b.id, 'Annuler et reprendre mes ressources', 'large')}</div>`;
  return `<div class="bloc"><p>Reconstruis-la au niveau ${J.nivRebati(b)}, avec une nouvelle colonie.</p><p class="couts">${cout(e, c)}<span class="cout">${ic('temps', 18)}${temps(J.dureeDe(b) * J.vitesseTravaux(e))}</span></p>${btn('rebatir', b.id, 'Reconstruire', r ? 'large' : 'fort large', r)}${r ? raison(e, r, c) : ''}<p class="note">${e.essaims ? `Tu as ${e.essaims} essaim${e.essaims > 1 ? 's' : ''} : la colonie est offerte.` : 'Cueille un essaim dans la nature : la colonie sera gratuite.'}</p></div>${btn('ouvrir', 'defense', 'Protéger des frelons', 'large')}`;
}
function raison(e, r, c = {}) { const cap = J.capacite(e); if (/manque/.test(r) && ['bois', 'pierre'].some(k => c[k] > cap)) return `<p class="raison">Ton entrepôt est trop petit : ${nf(cap)} au maximum.</p>${J.deuxieme(e) ? btn('choisir', 'entrepot', 'Construire un 2e entrepôt', 'large') : btn('bat', J.petitEntrepot(e).id, 'Voir l’entrepôt', 'large')}`; return `<p class="raison">${h(r)}</p>${/manque.*bois/.test(r) ? btn('guider', 'tas:bois', 'Trouver du bois', 'large') : /manque.*pierre/.test(r) ? btn('guider', 'tas:pierre', 'Trouver des pierres', 'large') : /manque.*francs/.test(r) ? btn('ouvrir', 'miels', 'Vendre du miel', 'large') : ''}${/file/.test(r) ? btn('ouvrir', 'equipe', 'Voir les travaux', 'large') : ''}`; }
function cuves(G) { const e = G.e, t = Date.now(); return e.lots.length ? e.lots.map(l => `<div class="bloc cuve">${pot(J.couleurMiel(l.cle), 40)}<div><strong>${l.fin <= t ? 'Prêt !' : e.miels[l.cle] ? h(J.nomMiel(l.cle)) : 'Nouveau miel'}</strong>${l.fin > t ? barre(l.debut, l.fin) : ''}</div>${l.fin <= t ? btn('sortir', l.id, `Mettre en pots`, 'fort') : hateBtn(e, 'lot:' + l.id, l.fin, t)}</div>`).join('') : ''; }

// ---------- Le créateur de personnage ----------
const GROUPES = [['Visage', ['barbe', 'peau', 'yeux']], ['Cheveux', ['cheveux', 'coiffure']], ['Tenue', ['tenue', 'c1', 'c2', 'corps']], ['Chapeau', ['chapeau']], ['Extra', ['acc']]];
export function createur(G, k, neuf) {
  const g = G.groupe ||= 0, e = G.e, s = k.look.sexe, coul = { peau: PEAUX, yeux: YEUX, cheveux: POILS, c1: TEINTES, c2: TEINTES }, noms = { peau: 'Peau', yeux: 'Yeux', corps: 'Silhouette', c1: 'Couleur principale', c2: 'Deuxième couleur' };
  return `<div class="sexes" role="group" aria-label="Personnage">${CHOIX.sexe.map((x, i) => `<button aria-pressed="${s === i}" data-a="look" data-v="sexe:${i}">${x}</button>`).join('')}</div><div class="noms${neuf ? ' trois' : ''}">${neuf ? `<label>Ta partie<input id="npar" maxlength="18" autocomplete="off" value="${h(k.partie)}"></label>` : ''}<label>Ton nom<input id="nnom" maxlength="16" autocomplete="off" value="${h(k.nom)}"></label><label>Ton village<input id="nvil" maxlength="18" autocomplete="off" value="${h(k.village)}"></label></div>${segs('groupe', String(g), GROUPES.map((q, i) => [String(i), q[0]]))}
  <div class="opts">${GROUPES[g][1].filter(c => c !== 'barbe' || !s).map(c => coul[c] ? `${noms[c] ? `<h3>${noms[c]}</h3>` : ''}<div class="teintes">${coul[c].map((x, i) => `<button style="background:${x}" aria-pressed="${k.look[c] === i}" aria-label="Couleur ${i + 1}" data-a="look" data-v="${c}:${i}"></button>`).join('')}</div>` : `${noms[c] ? `<h3>${noms[c]}</h3>` : ''}<div class="puces">${(ORDRE[c]?.[s] || CHOIX[c].map((_, i) => i)).map(i => { const x = CHOIX[c][i], w = CONDITIONS[c]?.[i], f = w && !(e && w[1](e)); return `<button aria-pressed="${k.look[c] === i}" data-a="look" data-v="${c}:${i}"${f ? ' disabled' : ''}>${x}${f ? `<small>${w[0]}</small>` : ''}</button>`; }).join('')}</div>`).join('')}</div>
  <div class="rang">${G.retour || !neuf ? btn('annulercreer', '', 'Retour') : ''}${btn('hasard', '', 'Au hasard')}${btn('valider', '', neuf ? 'Commencer' : 'Valider', 'fort')}</div>`;
}
