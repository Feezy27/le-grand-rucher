// Tout ce qui peuple le monde : régions, plantes, accords de miel, bâtiments, concours, villes, rivaux.
import { FLORE } from './flore24.js';
export const RAYON = 400; // du village au hameau de chaque région
const N = Math.PI / 180, R = RAYON, place = a => [Math.round(Math.sin(a * N) * R), Math.round(-Math.cos(a * N) * R)];
export const REGIONS = [
  { id: 'vallee', nom: 'La Vallée', c: [0, 0], ton: '#7fb24a', diff: 1, lieu: null },
  { id: 'foret', nom: 'La Grande Forêt', c: place(0), ton: '#4c8a4a', diff: 1, lieu: 'Le Vieux Chêne', habitant: 'Sylvain', plante: 'ronce' },
  { id: 'montagne', nom: 'Les Hauts Sommets', c: place(60), ton: '#a9b8c4', diff: 2.4, lieu: 'Le Sommet', habitant: 'Alma', plante: 'rhododendron' },
  { id: 'collines', nom: 'Les Collines Bleues', c: place(120), ton: '#9a86d0', diff: 1.9, lieu: 'Le Moulin', habitant: 'Mireille', plante: 'lavande' },
  { id: 'cote', nom: 'La Côte Dorée', c: place(180), ton: '#e6c878', diff: 2.2, lieu: 'Le Phare', habitant: 'Nino', plante: 'oranger' },
  { id: 'marais', nom: 'Le Marais', c: place(240), ton: '#6fa58c', diff: 1.6, lieu: 'La Cabane sur pilotis', habitant: 'Jonc', plante: 'menthe' },
  { id: 'lande', nom: 'La Lande', c: place(300), ton: '#b0708c', diff: 1.3, lieu: 'Le Cercle de pierres', habitant: 'Brume', plante: 'bruyere' },
];
export const REG = Object.fromEntries(REGIONS.map(r => [r.id, r]));

// r : rareté de 1 à 4. f : silhouette en 3D. Les vers et les notes des 24 premières viennent de l'herbier d'origine.
const P = (id, reg, r, f, o = {}) => { const b = FLORE.find(q => q.id === id) || {}; return { id, reg, r, f, nom: o.nom || b.nom, latin: o.latin || b.latin, couleur: o.c || b.couleur, miel: o.miel || b.miel, note: o.note || b.note, vers: o.vers || b.vers, ici: o.ici }; };
export const PLANTES = [
  P('pissenlit', 'vallee', 1, 'capitule'), P('trefle', 'vallee', 1, 'boule'), P('colza', 'vallee', 1, 'epi'), P('sainfoin', 'vallee', 2, 'epi'), P('pommier', 'vallee', 2, 'arbre'),
  P('anemone', 'foret', 1, 'capitule'), P('ronce', 'foret', 1, 'buisson'), P('merisier', 'foret', 2, 'arbre'), P('erable', 'foret', 2, 'arbre'), P('miellat', 'foret', 3, 'sapin', { nom: 'Miellat de sapin' }),
  P('tussilage', 'montagne', 1, 'capitule'), P('sauge', 'montagne', 1, 'epi'),
  P('rhododendron', 'montagne', 2, 'buisson', { nom: 'Rhododendron', latin: 'Rhododendron ferrugineum', c: '#d8476f', miel: '#f3ead2', note: 'La rose des Alpes couvre les pentes au-dessus des derniers arbres. Son miel est presque blanc.', vers: 'La pente rougit\nd’être montée si haut\nsans s’être assise.' }),
  P('framboisier', 'montagne', 3, 'buisson', { nom: 'Framboisier', latin: 'Rubus idaeus', c: '#fbeff2', miel: '#f2dfb0', note: 'Dans les coupes de montagne, les abeilles l’adorent. Son miel clair est très doux.', vers: 'Il promet du rouge\navec une fleur blanche.\nIl tient toujours parole.' }),
  P('epilobe', 'montagne', 4, 'epi', { nom: 'Épilobe', latin: 'Epilobium angustifolium', c: '#d1489a', miel: '#f8f0d4', note: 'Première à revenir après un incendie. Un miel presque blanc, rare et recherché.', vers: 'Après le feu,\nquelqu’un a planté\ndes flammes roses.' }),
  P('viperine', 'collines', 1, 'epi'), P('origan', 'collines', 1, 'boule'),
  P('lavande', 'collines', 2, 'epi', { nom: 'Lavande', latin: 'Lavandula angustifolia', c: '#7a5fd0', miel: '#f1dfa6', note: 'Un miel clair et crémeux, célèbre dans le monde entier.', vers: 'Des lignes bleues\napprises par cœur.\nLe vent les récite.' }),
  P('romarin', 'collines', 2, 'buisson', { nom: 'Romarin', latin: 'Salvia rosmarinus', c: '#8fa8e6', miel: '#f6ecc6', note: 'Il fleurit presque toute l’année dans la garrigue.', vers: 'Rosée de mer,\ndisait-on en latin.\nIl sent surtout le dimanche.' }),
  P('thym', 'collines', 4, 'buisson', { nom: 'Thym sauvage', latin: 'Thymus vulgaris', c: '#d99ad2', miel: '#c98a3a', note: 'Le miel de garrigue le plus parfumé. Il ne coule que les bonnes années.', vers: 'Haut comme une main,\nil porte tout l’été\nsur son dos.' }),
  P('bourrache', 'cote', 1, 'capitule'), P('phacelie', 'cote', 1, 'boule'), P('robinier', 'cote', 2, 'arbre'),
  P('oranger', 'cote', 3, 'arbre', { nom: 'Oranger', latin: 'Citrus sinensis', c: '#ffffff', miel: '#f5cf6a', note: 'Ses fleurs blanches embaument jusqu’à la plage. Miel doré, parfum d’agrume.', vers: 'Il porte en même temps\nla fleur et le fruit,\ncomme on dit bonjour et merci.' }),
  P('arbousier', 'cote', 4, 'arbre', { nom: 'Arbousier', latin: 'Arbutus unedo', c: '#fff3dc', miel: '#9a6228', note: 'Il fleurit quand tout s’arrête. Son miel d’hiver est rare, sombre et amer.', vers: 'Il fleurit en novembre,\nses fruits de l’an dernier\nencore à la main.' }),
  P('saule', 'marais', 1, 'arbre'), P('reine', 'marais', 1, 'ombelle'), P('noisetier', 'marais', 1, 'arbre'),
  P('menthe', 'marais', 2, 'boule', { nom: 'Menthe aquatique', latin: 'Mentha aquatica', c: '#b78fd8', miel: '#d9d08a', note: 'Elle parfume le pied de qui marche dessus. Miel frais et vif.', vers: 'On l’écrase sans la voir.\nElle répond\npar un grand courant d’air.' }),
  P('bourdaine', 'marais', 4, 'buisson', { nom: 'Bourdaine', latin: 'Frangula alnus', c: '#e3ecb8', miel: '#8a4f22', note: 'Des fleurs si petites qu’on les manque. Les abeilles, jamais. Miel ambré, au goût de fruit cuit.', vers: 'Personne ne la regarde.\nElle bourdonne\ndu matin au soir.' }),
  P('prunellier', 'lande', 1, 'buisson'), P('aubepine', 'lande', 1, 'buisson'), P('lierre', 'lande', 1, 'buisson'), P('tilleul', 'lande', 2, 'arbre'),
  P('bruyere', 'lande', 2, 'epi', { nom: 'Bruyère', latin: 'Calluna vulgaris', c: '#b8528e', miel: '#a8501e', note: 'Miel roux, épais comme une gelée, au goût de caramel.', vers: 'La lande a rouillé en rose.\nPersonne ne la repeint :\nc’est sa couleur de fête.' }),
  P('chataignier', 'lande', 3, 'arbre', { nom: 'Châtaignier', latin: 'Castanea sativa', c: '#efe6a8', miel: '#6a3514', note: 'Un miel sombre et puissant, un peu amer.', vers: 'Il tient des siècles\navec des hérissons\nplein les poches.' }),
];
// Quand chaque plante fleurit : p printemps, e été, a automne, h hiver.
export const SAISONS = [{ id: 'p', nom: 'Printemps', le: 'au printemps', nectar: 1.4 }, { id: 'e', nom: 'Été', le: 'en été', nectar: 1.15 }, { id: 'a', nom: 'Automne', le: 'en automne', nectar: .7 }, { id: 'h', nom: 'Hiver', le: 'en hiver', nectar: 0 }];
const FLO = { pissenlit: 'pea', trefle: 'pe', colza: 'p', sainfoin: 'e', pommier: 'p', anemone: 'p', ronce: 'e', merisier: 'p', erable: 'p', miellat: 'ea', tussilage: 'hp', sauge: 'e', rhododendron: 'e', framboisier: 'pe', epilobe: 'e', viperine: 'e', origan: 'ea', lavande: 'e', romarin: 'hp', thym: 'pe', bourrache: 'pe', phacelie: 'ea', robinier: 'p', oranger: 'p', arbousier: 'ah', saule: 'p', reine: 'e', noisetier: 'h', menthe: 'ea', bourdaine: 'pe', prunellier: 'p', aubepine: 'p', lierre: 'a', tilleul: 'e', bruyere: 'ea', chataignier: 'e' };
// Ce que donne vraiment chaque plante. Pollen : les abeilles s'en nourrissent, mais n'en tirent pas de miel. Rare : un pot pur est un exploit, il faut trois fois plus de fleurs.
const POLLEN = ['anemone', 'noisetier', 'reine', 'tussilage'], RARES = ['pommier', 'merisier', 'prunellier', 'aubepine', 'erable', 'saule', 'sauge', 'origan', 'menthe', 'bourrache', 'viperine'];
for (const p of PLANTES) { p.pollen = POLLEN.includes(p.id); p.rare = RARES.includes(p.id); } for (const p of PLANTES) p.s = [...FLO[p.id]].map(c => 'peah'.indexOf(c)).sort();
export const PL = Object.fromEntries(PLANTES.map(p => [p.id, p]));
// Le miel toutes fleurs : rien à cueillir, il boit le nectar en trop. Ce n’est pas une plante de l’herbier.
PL.toutes = { id: 'toutes', nom: 'Toutes fleurs', reg: 'vallee', r: 1, c: '#f0b13a', miel: '#d99a2c', s: [0, 1, 2, 3] };

// Accords : des mélanges qui valent moitié plus que la somme de leurs fleurs.
const A = (nom, ...pl) => ({ nom, pl: pl.sort(), cle: pl.sort().join('+') });
export const ACCORDS = [
  A('Miel des Premiers Pas', 'pissenlit', 'trefle'), A('Or de la Vallée', 'colza', 'pissenlit', 'trefle'), A('Miel du Verger', 'pommier', 'merisier'), A('Sous-bois', 'merisier', 'ronce'),
  A('Nuit de Forêt', 'miellat', 'ronce'), A('Haie Blanche', 'aubepine', 'prunellier'), A('Garrigue', 'lavande', 'romarin', 'origan'), A('Grand Bleu', 'viperine', 'bourrache', 'phacelie'),
  A('Miel de Minuit', 'chataignier', 'miellat'), A('Feu de Lande', 'bruyere', 'chataignier'), A('Souffle Frais', 'menthe', 'tilleul'), A('Soleil Doux', 'oranger', 'robinier'),
  A('Miel des Cimes', 'rhododendron', 'framboisier'), A('Rosée du Marais', 'menthe', 'saule'), A('Tisane du Soir', 'tilleul', 'sauge', 'origan'), A('Bal des Abeilles', 'thym', 'lavande'),
  A('Haute Estive', 'epilobe', 'framboisier', 'rhododendron'), A('Lune d’Eau', 'bourdaine', 'menthe'), A('Maquis', 'arbousier', 'oranger'), A('Goûter d’Enfance', 'pommier', 'sainfoin', 'trefle'),
  A('Quatre Vents', 'epilobe', 'arbousier', 'bourdaine'), A('Miel Royal', 'epilobe', 'thym', 'arbousier'), A('Route des Épices', 'romarin', 'oranger', 'chataignier'), A('Miel du Bout du Monde', 'bourdaine', 'thym', 'epilobe'),
];
export const ACC = Object.fromEntries(ACCORDS.map(a => [a.cle, a]));

// Bâtiments. l : côté en cases de 4 m. nb : combien par niveau de maison (1 à 8).
export const BATS = {
  maison: { nom: 'Maison', quoi: 'Débloque de nouveaux bâtiments.', l: 3, nb: [1, 1, 1, 1, 1, 1, 1, 1], cout: { francs: 120, bois: 50 }, k: 2.25, t: 1.25 },
  ruche: { nom: 'Ruche', quoi: 'Produit du nectar. Davantage à côté d’un jardin.', l: 1, nb: [2, 3, 4, 5, 6, 7, 8, 10], cout: { francs: 40, bois: 15 }, k: 2, t: .7 },
  miellerie: { nom: 'Miellerie', quoi: 'Transforme fleurs et nectar en miel.', l: 2, nb: [1, 1, 1, 1, 1, 1, 1, 1], cout: { francs: 60, bois: 30 }, k: 2.15, t: 1 },
  scierie: { nom: 'Scierie', quoi: 'Produit du bois.', l: 2, nb: [0, 1, 1, 1, 1, 2, 2, 2], cout: { francs: 90, bois: 30 }, k: 2, t: .9 },
  entrepot: { nom: 'Entrepôt', quoi: 'Stocke plus de nectar, bois et pierre. Les places s’ajoutent.', l: 2, nb: [1, 1, 2, 2, 2, 2, 2, 2], cout: { francs: 60, bois: 40 }, k: 2, t: .8 },
  jardin: { nom: 'Jardin', quoi: 'Fait pousser ta fleur toute l’année et nourrit les ruches voisines.', l: 2, nb: [0, 1, 1, 2, 2, 3, 3, 4], cout: { francs: 110, bois: 40 }, k: 2, t: .8 },
  carriere: { nom: 'Carrière', quoi: 'Produit de la pierre.', l: 2, nb: [0, 0, 1, 1, 1, 1, 2, 2], cout: { francs: 220, bois: 120 }, k: 2, t: .9 },
  atelier: { nom: 'Atelier', quoi: 'Améliore ton équipement.', l: 2, nb: [0, 0, 1, 1, 1, 1, 1, 1], cout: { francs: 260, bois: 140 }, k: 2.1, t: 1 },
  marche: { nom: 'Boutique', quoi: 'Des clients y achètent tes produits, même quand tu n’es pas là.', l: 2, nb: [0, 1, 1, 1, 1, 1, 1, 1], cout: { francs: 150, bois: 70 }, k: 2.1, t: .9 },
  ciergerie: { nom: 'Ciergerie', quoi: 'Transforme la cire en bougies.', l: 2, nb: [0, 0, 1, 1, 1, 1, 1, 1], cout: { francs: 240, bois: 120 }, k: 2.05, t: .9 },
  fournil: { nom: 'Fournil', quoi: 'Cuit des pains d’épices avec ton miel.', l: 2, nb: [0, 0, 0, 1, 1, 1, 1, 1], cout: { francs: 700, bois: 300 }, k: 1.95, t: .9 },
  chai: { nom: 'Chai à hydromel', quoi: 'Ton miel y devient hydromel. C’est long, mais ça vaut cher.', l: 2, nb: [0, 0, 0, 0, 1, 1, 1, 1], cout: { francs: 1500, bois: 600, pierre: 200 }, k: 1.9, t: .95 },
  savonnerie: { nom: 'Savonnerie', quoi: 'Crèmes et savons à la cire et au miel.', l: 2, nb: [0, 0, 0, 0, 0, 1, 1, 1], cout: { francs: 3000, bois: 1000, pierre: 500 }, k: 1.85, t: .95 },
  ouvrier: { nom: 'Logis de stagiaire', quoi: 'Loge un deuxième stagiaire : deux chantiers à la fois.', l: 1, nb: [0, 0, 0, 0, 1, 1, 1, 1], cout: { francs: 9000, bois: 2500, pierre: 800 }, k: 1, t: 60, max: 1 },
  piege: { nom: 'Harpe à frelons', quoi: 'Protège les ruches voisines des frelons.', l: 1, nb: [0, 0, 1, 2, 2, 3, 4, 5], cout: { francs: 180, bois: 60 }, k: 2, t: .8, max: 1 },
  guet: { nom: 'Guet à frelons', quoi: 'Te prévient dès qu’une ruche est attaquée, où que tu sois.', l: 1, nb: [0, 1, 1, 1, 1, 1, 1, 1], cout: { francs: 160, bois: 60 }, k: 1, t: .8, max: 1 },
  piegereine: { nom: 'Piège à reines', quoi: 'Attrape les reines avant qu’elles ne fassent un nid : moins d’attaques.', l: 1, nb: [0, 0, 0, 0, 1, 2, 3, 3], cout: { francs: 220, bois: 50 }, k: 1, t: 1.2, max: 1 },
  poulailler: { nom: 'Poulailler', quoi: 'Les poules croquent les frelons devant tes ruches.', l: 2, nb: [0, 0, 0, 1, 1, 1, 1, 1], cout: { francs: 380, bois: 160 }, k: 2.3, t: .8, max: 4 },
  fontaine: { nom: 'Fontaine', quoi: 'Décor. +15 de renom.', l: 1, nb: [1, 2, 2, 3, 3, 4, 4, 5], cout: { francs: 120 }, k: 1, t: .3, max: 1, decor: 15 },
  massif: { nom: 'Massif fleuri', quoi: 'Décor. +5 de renom, aide les ruches voisines.', l: 1, nb: [3, 5, 8, 10, 12, 14, 16, 20], cout: { francs: 40 }, k: 1, t: .2, max: 1, decor: 5 },
  lampe: { nom: 'Lanterne', quoi: 'Décor. +5 de renom.', l: 1, nb: [2, 4, 6, 8, 10, 12, 14, 16], cout: { francs: 30, bois: 10 }, k: 1, t: .2, max: 1, decor: 5 },
  statue: { nom: 'Statue d’abeille', quoi: 'Décor. +60 de renom.', l: 1, nb: [0, 0, 1, 1, 1, 2, 2, 3], cout: { francs: 900, pierre: 200 }, k: 1, t: 2, max: 1, decor: 60 },
};
// Ce qu'on fabrique avec la cire et le miel. part : ce que vaut le miel dedans.
export const PRODUITS = [
  { id: 'bougie', nom: 'Bougie', plur: 'bougies', bat: 'ciergerie', cire: 2, fait: 1, base: 42, t: 30, c: '#f6dc8c' },
  { id: 'pain', nom: 'Pain d’épices', plur: 'pains d’épices', bat: 'fournil', miel: 1, fait: 2, base: 14, part: .75, t: 45, c: '#a8642c' },
  { id: 'hydromel', nom: 'Hydromel', plur: 'bouteilles d’hydromel', bat: 'chai', miel: 3, fait: 1, base: 70, part: 5.1, t: 240, c: '#d99a2c' },
  { id: 'creme', nom: 'Crème au miel', plur: 'crèmes au miel', bat: 'savonnerie', miel: 1, cire: 2, fait: 1, base: 120, part: 1.5, t: 90, c: '#f3e9f4' },
];
export const PR = Object.fromEntries(PRODUITS.map(p => [p.id, p]));
// Ceux qui passent commande. niv : niveau de maison à partir duquel ils te connaissent.
export const CLIENTS = [
  { id: 'dubois', nom: 'Épicerie Dubois', mot: 'Mes clients en redemandent.', niv: 1, prod: ['bougie', 'pain'], c: '#4f8a5b' }, { id: 'tilleul', nom: 'Restaurant Le Tilleul', mot: 'C’est pour mon dessert du jour.', niv: 1, prod: ['pain', 'hydromel'], c: '#c9503a' },
  { id: 'rosalie', nom: 'Salon de thé Rosalie', mot: 'Un nuage de miel dans le thé.', niv: 1, prod: ['pain', 'bougie'], c: '#d86a9a' }, { id: 'port', nom: 'Crêperie du Port', mot: 'La saison démarre fort.', niv: 2, prod: ['hydromel', 'pain'], c: '#3f6fae' },
  { id: 'chapelle', nom: 'Chapelle des Hauts', mot: 'Les soirées sont sombres là-haut.', niv: 3, prod: ['bougie'], c: '#7d5fb0' }, { id: 'cimes', nom: 'Hôtel des Cimes', mot: 'Pour le petit déjeuner des clients.', niv: 3, prod: ['creme', 'hydromel', 'bougie'], c: '#17463d' },
  { id: 'taverne', nom: 'Taverne du Marais', mot: 'La soif n’attend pas.', niv: 5, prod: ['hydromel'], c: '#8a5a34' }, { id: 'spa', nom: 'Bains de la Côte', mot: 'Nos soins sont complets ce mois-ci.', niv: 6, prod: ['creme', 'bougie'], c: '#4b9aa0' },
];
export const DECOS = [
  { id: 'plante', nom: 'Plantes vertes', niv: 1, francs: 250, charme: 10 }, { id: 'guirlande', nom: 'Guirlande de fanions', niv: 2, francs: 900, charme: 10 }, { id: 'tapis', nom: 'Grand tapis', niv: 3, francs: 2500, charme: 15 },
  { id: 'enseigne', nom: 'Enseigne dorée', niv: 4, francs: 7000, charme: 15 }, { id: 'lustre', nom: 'Lustre en laiton', niv: 5, francs: 18000, charme: 20 }, { id: 'statue', nom: 'Abeille d’or', niv: 6, francs: 45000, charme: 30 },
];
export const NIVEAU_MAX = 8;
export const DUREES = [10, 90, 480, 2400, 9000, 21600, 36000, 57600]; // secondes, du niveau 1 au niveau 8
export const EQUIP = {
  bottes: { nom: 'Bottes', quoi: 'Tu cours plus vite.' }, besace: { nom: 'Besace', quoi: 'Tu ramasses davantage.' },
  enfumoir: { nom: 'Enfumoir', quoi: 'Plus fort contre les frelons.' }, combi: { nom: 'Combinaison', quoi: 'Tu résistes mieux aux piqûres.' },
};
export const CONCOURS = [
  { nom: 'Fête du village', note: 9, t: 20, francs: 120, gelee: 5, renom: 40, ech: 'Village' },
  { nom: 'Foire de la région', note: 36, t: 180, francs: 500, gelee: 8, renom: 150, ech: 'Région' },
  { nom: 'Championnat national', note: 58, t: 900, francs: 1400, gelee: 12, renom: 500, ech: 'Pays' },
  { nom: 'Coupe d’Europe', note: 78, t: 3600, francs: 4500, gelee: 20, renom: 1300, ech: 'Europe' },
  { nom: 'Grand Prix mondial', note: 91, t: 7200, francs: 11000, gelee: 30, renom: 2800, ech: 'Monde' },
  { nom: 'Championnat du monde', note: 98, t: 14400, francs: 40000, gelee: 60, renom: 6000, ech: 'Monde' },
];
export const VILLES = [
  { id: 'geneve', nom: 'Genève', x: 49, y: 31, k: 1.3, t: 600, cout: 1500 }, { id: 'marrakech', nom: 'Marrakech', x: 46.5, y: 40, k: 1.5, t: 1800, cout: 4000 },
  { id: 'newyork', nom: 'New York', x: 28, y: 34, k: 1.7, t: 3600, cout: 9000 }, { id: 'rio', nom: 'Rio', x: 36.5, y: 66, k: 2, t: 7200, cout: 18000 },
  { id: 'tokyo', nom: 'Tokyo', x: 86, y: 36, k: 2.3, t: 10800, cout: 32000 }, { id: 'sydney', nom: 'Sydney', x: 90, y: 72, k: 2.7, t: 18000, cout: 55000 },
];
const NOMS = ['Tom Berg', 'Lina Moreau', 'Pavel Novy', 'Ada Quist', 'Rosa Vidal', 'Kofi Amsa', 'Ines Calder', 'Yann Kerval', 'Mila Stern', 'Oto Lindh', 'Sara Benali', 'Hugo Ferrat', 'Nora Falk', 'Theo Galanis', 'Lucia Prado', 'Igor Malev', 'Aya Tanabe', 'Bruno Salvi', 'Freya Holm', 'Samir Haddad', 'Elsa Brandt', 'Diego Rojas', 'Mei Lanh', 'Oscar Wynn', 'Zoé Lambert', 'Karl Eberle', 'Amara Diop', 'Vera Sokol', 'Luis Tavora', 'Hana Mori', 'Erik Dahl', 'Priya Nair', 'Marco Bellini', 'Greta Olsen', 'Noah Reyes', 'Ilse Kramer', 'Tariq Aziri', 'Clara Winter', 'Reine Aurelia'];
export const RIVAUX = NOMS.map((nom, i) => ({ nom, renom: Math.round(40 * Math.pow(1000, i / (NOMS.length - 1))) }));

// ---------- L'équipe ----------
export const MENTOR = { nom: 'Marcel', o: { peau: 1, poil: '#d8d4cc', haut: '#5f7f9a', bas: '#6b4a30', gilet: '#8a5a34', chapeau: 'paille', cc: '#c9503a', barbe: true } };
export const STAGIAIRES = [
  { nom: 'Léo', mot: 'Toujours partant.', o: { peau: 0, poil: '#d9a441', haut: '#4f8a5b', bas: '#4a5a78', gilet: '#d9a52c', chapeau: 'casque', cc: '#f5b301' } },
  { nom: 'Inès', mot: 'Précise et rapide.', o: { femme: true, peau: 2, poil: '#2b1d14', haut: '#c9503a', bas: '#4a5a78', gilet: '#3f6fae', chapeau: 'casque', cc: '#e07a3c' } },
  { nom: 'Malik', mot: 'Costaud et rieur.', o: { peau: 3, poil: '#1d1512', haut: '#3f6fae', bas: '#6b4a30', gilet: '#c9503a', chapeau: 'casque', cc: '#4f8a5b', barbe: true } },
  { nom: 'Zoé', mot: 'Curieuse de tout.', o: { femme: true, peau: 0, poil: '#a8441e', haut: '#8a5fa8', bas: '#5a5a4a', gilet: '#4f8a5b', chapeau: 'casque', cc: '#8a5fa8' } },
];
