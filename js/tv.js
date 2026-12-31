// Le jeu sur la TV, le téléphone en manette. Ce module vit du côté de la TV.
// Le téléphone reçoit une copie des menus et renvoie les gestes ; ses parties sont jouées ici puis lui sont rendues.
import { $, h, ic, btn } from './commun.js';
import { Liaison, SITE, hasard } from './liaison.js';
import qrcode from './qr.min.js';

export const estTele = /SMART-?TV|Tizen(?!.*Mobile)|Web0S|webOS|NetCast|HbbTV|VIDAA|BRAVIA|\bAFT|Google ?TV|Android ?TV|AppleTV|CrKey|Viera/i.test(navigator.userAgent);
const surSite = () => /\.github\.io$|^localhost$/.test(location.hostname), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const CACHE = ['grand-rucher-tv-1', 'grand-rucher-tv-2', 'grand-rucher-tv-3'], MIROIR = ['bmoi', 'avoirs', 'mission', 'idee', 'saison', 'mode', 'rentrer', 'coups', 'agir', 'bas', 'barrebat', 'feuille', 'createur', 'voile', 'parties', 'entree', 'chasse'];
const lireCle = k => { try { return localStorage.getItem(k); } catch { return null; } }, ecrire = (k, s) => { try { localStorage.setItem(k, s); } catch {} };

// X : ce que le jeu prête (voir la fin de ui.js).
let X, G, L = null, oeil = null, sales = new Set(), copies = {}, images = new Map(), envois = [null, null, null], proprio = null, attend = 0, tEnv = -1e9, tImg = -1e9, base = { x: 0, y: 0 }, vj = 0, pose = null, viseur = { x: 0, y: 0 }, cible = null, dernierExtra = '', coupe = false;
export const tv = { actif: false, pause: false, lent: false };

export function brancher(x) { X = x; G = x.G; }

// ---------- Entrer dans le mode TV ----------
export function ouvrirTV() {
  if (!surSite()) return emporter(); if (matchMedia('(pointer:coarse)').matches && !estTele && Math.min(innerWidth, innerHeight) < 600) return expliquer();
  X.quitter(); document.body.classList.add('tv'); G.son.demarrer(); const d = document.documentElement; try { (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => {}); } catch {}
  navigator.wakeLock?.request('screen').catch(() => {}); taille(); addEventListener('resize', taille); document.addEventListener('visibilitychange', () => !document.hidden && navigator.wakeLock?.request('screen').catch(() => {}));
  let secret = lireCle('grand-rucher-salon'); if (!/^[a-z2-9]{20}$/.test(secret || '')) ecrire('grand-rucher-salon', secret = hasard(20));
  const z = document.createElement('div'); z.id = 'visee'; z.hidden = true; z.innerHTML = '<i></i><span></span>'; $('#scene').append(z);
  const page = new URL('manette.html', location.hostname === 'localhost' ? location.href : SITE), q = qrcode(0, 'M'); page.hash = secret; page.search = ''; q.addData(String(page)); q.make();
  const t = document.createElement('section'); t.id = 'tele'; t.innerHTML = `<div class="tq">${q.createSvgTag({ cellSize: 8, margin: 24, scalable: true })}</div><div class="tx"><h2></h2><ol><li>Ouvre l’appareil photo de ton téléphone.</li><li>Vise ce code et touche le lien.</li><li>Ton téléphone devient la manette.</li></ol><p></p><button class="b" data-a="quittertv">Jouer sans téléphone</button></div>`; document.body.append(t); t.dataset.lien = page; panneau();
  L = new Liaison(secret, 'tv', { recu, etat: surEtat }); oeil = new MutationObserver(noter); for (const id of MIROIR) { oeil.observe($('#' + id), { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'disabled', 'aria-pressed', 'aria-selected', 'style', 'src', 'value'] }); sales.add(id); }
}
export function quitterTV() { if (G.mode === 'jeu') X.sauver(true); L?.fermer(); try { document.exitFullscreen?.()?.catch?.(() => {}); } catch {} setTimeout(() => location.reload(), 150); }
function taille() { document.documentElement.style.setProperty('--z', tv.z = clamp(Math.min(innerHeight / 720, innerWidth / 1150), .6, 4)); viseur = { x: innerWidth / 2, y: innerHeight / 2 }; }
function panneau() { const t = $('#tele'); if (!t) return; t.hidden = L?.etat === 'relie'; tv.pause = !t.hidden && G.mode !== 'titre'; t.querySelector('h2').textContent = tv.pause ? 'Le téléphone s’est déconnecté' : 'Scanne avec ton téléphone'; t.querySelector('p').textContent = tv.pause ? 'Le jeu est en pause. Rallume ton téléphone, ou scanne à nouveau.' : 'Garde le téléphone et la TV connectés à Internet, si possible sur le même wifi.'; }
function expliquer() { X.montrer({ titre: 'Jouer sur la TV', html: `<div class="grande moy">${ic('tele', 96)}</div><p>Ouvre le navigateur de ta TV, ou un ordinateur branché dessus en HDMI, à cette adresse :</p><p class="gros">feezy27.github.io/<wbr>le-grand-rucher</p><p>Choisis « Jouer sur la TV », puis scanne le code avec ce téléphone. Ta partie te suit toute seule.</p>`, choix: [['Compris']] }); }

// ---------- Emporter une partie vers le site (depuis une autre page, comme Claude) ----------
const b64 = o => { let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, deb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const flux = async (o, f) => new Uint8Array(await new Response(new Blob([o]).stream().pipeThrough(f)).arrayBuffer());
async function emporter() {
  X.sauver(true); const e = G.e || X.derniere(); let lien = SITE; if (e) try { lien += '#partie=' + b64(await flux(new TextEncoder().encode(JSON.stringify(e)), new CompressionStream('deflate-raw'))); } catch { lien = SITE; } const avec = lien !== SITE;
  X.montrer({ titre: 'Jouer sur la TV', html: `<div class="grande moy">${ic('tele', 96)}</div><p>Le mode TV marche sur le site du jeu.</p>${avec ? `<p>Ce lien y emporte ta partie « ${h(e.partie || e.nom)} ». Ouvre-le sur ton téléphone, dans Safari ou ton navigateur habituel.</p>` : ''}<p><a class="b fort large" href="${lien}" target="_blank" rel="noopener">Ouvrir le site${avec ? ' avec ma partie' : ''}</a></p>${avec ? `<p><button class="b large" data-a="copierlien">Copier le lien</button></p>` : `<p class="gros">feezy27.github.io/<wbr>le-grand-rucher</p>`}`, choix: [['Fermer']] }); tv.lien = lien;
}
export async function copierLien(b) { const t = document.querySelector('#carton [data-a=copierlien]'); try { await navigator.clipboard.writeText(tv.lien); t.textContent = 'Copié !'; } catch { const i = document.createElement('textarea'); i.value = tv.lien; i.readOnly = true; i.className = 'lien'; t.replaceWith(i); i.focus(); i.select(); } }
export async function partieDuLien() { const m = location.hash.match(/^#partie=([\w-]+)$/); if (!m) return null; history.replaceState(null, '', location.pathname + location.search); try { return new TextDecoder().decode(await flux(deb64(m[1]), new DecompressionStream('deflate-raw'))); } catch { return null; } }

// ---------- Les parties ----------
// Celles du téléphone font foi. Une même partie se reconnaît à sa date de création, et la version la plus récente gagne.
function accueillirParties(l) {
  const N = l.slice(0, 3).map(s => s ? X.lire(s) : null), neuves = new Set(), vive = o => o && !o.efface;
  for (const [k, ici] of [...X.CLES.map(k => [k, 1]), ...CACHE.map(k => [k, 0])]) { const c = X.lire(lireCle(k)); if (!vive(c)) continue; let j = N.findIndex(n => n && n.cree === c.cree); if (j >= 0) { if (vive(N[j]) && c.t > N[j].t) { N[j] = c; neuves.add(j); } } else if (ici && (j = N.findIndex(n => !vive(n))) >= 0) N[j] = c; }
  for (let i = 0; i < 3; i++) { G.parties[i] = N[i] || null; if (neuves.has(i)) ranger(i, JSON.stringify(N[i])); } if (G.mode === 'titre') X.accueil(); if (!$('#parties').hidden) X.dessinerP();
}
export function ranger(i, s) { ecrire(CACHE[i], s); let o; try { o = JSON.parse(s); } catch { return; } for (const k of X.CLES) { let c = null; try { c = JSON.parse(lireCle(k)); } catch {} if (c && c.cree === o.cree) ecrire(k, s); } envois[i] = { s, n: hasard(8), t: 0, neuf: performance.now() }; }
function rendreParties(t) { if (!L || L.etat !== 'relie' || L.qui !== proprio) return; for (let i = 0; i < 3; i++) { const o = envois[i]; if (!o || o.t && t - o.t < 5000 || !L.direct && t - tEnv < 15000) continue; o.t = tEnv = t; L.envoyer({ t: 'partie', i, s: o.s, n: o.n }); } }

// ---------- Ce que le téléphone envoie ----------
function surEtat(e) {
  if (e === 'relie') { copies = {}; for (const id of MIROIR) sales.add(id); dernierExtra = ''; if (coupe) X.annoncer('Téléphone reconnecté', 'or'); coupe = false; if (!proprio || G.mode === 'titre') { proprio = L.qui; attend = 1; tImg = -1e9; } } if (e === 'coupe') { coupe = true; X.jd.x = X.jd.y = 0; base.x = base.y = 0; if (G.mode === 'jeu') X.sauver(true); } panneau();
}
const reelle = Date.now.bind(Date);
function recu(m) {
  if (m.t === '?') { const d = m.h - reelle(); Date.now = Math.abs(d) > 20000 ? () => reelle() + d : reelle; if (attend && performance.now() - tImg > 4000) { tImg = performance.now(); L.envoyer({ t: 'parties?' }); } for (const id in copies) { const c = copies[id]; if (m.vus?.[id] !== c.v && performance.now() - c.t > 2500) envoyerCopie(id); } return; }
  const f = R[m.t]; if (f) f(m);
}
const R = {
  parties(m) { if (!attend) return; attend = 0; tv.attend = false; proprio = L.qui; const p = m.l.map(s => s && X.lire(s)).map(o => o && !o.efface ? o.t : 0); tv.no = p[m.no] ? +m.no : p.indexOf(Math.max(...p)); accueillirParties(m.l); X.annoncer('Téléphone relié', 'or'); }, recue(m) { envois.forEach((o, i) => { if (o?.n === m.n) { envois[i] = null; if (m.plein) X.annoncer('Ton téléphone a déjà trois parties : celle-ci reste sur la TV.', 'non'); } }); },
  j(m) { base.x = clamp(+m.x || 0, -1, 1); base.y = clamp(+m.y || 0, -1, 1); vj = performance.now(); libre(); },
  v(m) { const H = innerHeight, dx = clamp(+m.x || 0, -1, 1) * H, dy = clamp(+m.y || 0, -1, 1) * H; if (vise()) return bouger(dx * 1.5, dy * 1.5); if (G.pose) { const k = echelle(); return glisserPose(dx * k, -dy * k / .8); } if (G.mode === 'jeu' && G.ecran) return; X.glisser(dx * 1.1, dy * 1.1); clearTimeout(tv.tient); tv.tient = setTimeout(() => G.m.tient = false, 700); },
  z(m) { if (G.mode === 'jeu' && !G.chasse) X.zoom(clamp(+m.k || 1, .5, 2)); }, a() { action(); },
  c(m) { X.action(m.a, m.v); }, go() { $('#titre').hidden || $('#go')?.click(); }, i(m) { if (copies.voile?.v === m.c) $(`#carton [data-i="${+m.i}"]`)?.click(); },
  in(m) { const i = m.q ? $(`#fcorps [data-q="${CSS.escape(m.q)}"]`) : document.getElementById(m.id); if (!i?.matches('input')) return; i.value = String(m.v).slice(0, 40); i.setAttribute('value', i.value); i.dispatchEvent(new Event('input', { bubbles: true })); },
  s(m) { const z = { feuille: '#fcorps', parties: '#parties', createur: '#createur .opts', voile: '#carton' }[m.z], e = z && $(z); if (e) e.scrollTop = clamp(+m.r || 0, 0, 1) * (e.scrollHeight - e.clientHeight); },
  veut(m) { for (const k of (m.l || []).slice(0, 60)) if (images.has(k)) L.envoyer({ t: 'img', k, s: images.get(k) }); },
};

// ---------- Copie des menus vers le téléphone ----------
function noter(l) { for (const x of l) { const n = x.target; if (n.closest?.('[data-f],[data-prix]')) continue; for (let p = n; p; p = p.parentElement) if (p.id && MIROIR.includes(p.id)) { sales.add(p.id); break; } } }
const cleDe = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i += s.length > 4000 ? 7 : 1) { const c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36) + s.length.toString(36); };
const image = u => { const k = cleDe(u); images.set(k, u); return k; };
function copie(id) {
  const n = $('#' + id); let s = n.hidden ? '' : n.innerHTML.replace(/src="(data:image[^"]+)"/g, (_, u) => `data-img="${image(u)}"`); if (id === 'feuille' && s.includes('id="ilecv"')) s = s.replace(/<canvas id="ilecv"[^>]*><\/canvas>/, () => `<img class="ilecv" alt="" data-img="${plan()}">`);
  s = s.replace(/(tube vif"><i class="cible"><\/i><i class="eau") style="[^"]*"/, '$1 style="transform:scaleY(0)"');
  s = s.replace(/<div id="ailes"[^>]*>/, '<div id="ailes">'); // les ailes tournent sur la TV, pas dans la copie
  // Les gros dessins ne voyagent qu'une fois.
  s = s.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/g, d => d.length < 700 ? d : `<span data-svg="${image(d)}"></span>`);
  return { h: n.hidden, c: n.className, m: s, a: n.dataset.a, v: n.dataset.v, p: n.style.getPropertyValue('--p') };
}
let planCle = '', planImg = ''; function plan() { if (planCle !== G.brumeCle) { planCle = G.brumeCle; planImg = image($('#ilecv').toDataURL('image/jpeg', .8)); } return planImg; }
function envoyerCopie(id) { const c = copies[id]; c.t = performance.now(); L.envoyer({ t: 'copie', id, n: c.v, ...JSON.parse(c.s) }); }
function copier() {
  for (const id of sales) { const s = JSON.stringify(copie(id)), c = copies[id]; if (c?.s === s) continue; copies[id] = { s, v: (c?.v || 0) + 1, t: 0 }; envoyerCopie(id); } sales.clear();
  const s = JSON.stringify({ c: document.body.className, m: document.body.dataset.mode || '', act: etiquette(), vise: vise(), pose: !!G.pose, nom: L.direct }); if (s !== dernierExtra) { dernierExtra = s; const c = copies.corps; copies.corps = { s, v: (c?.v || 0) + 1, t: 0 }; envoyerCopie('corps'); }
}

// ---------- Viser et agir ----------
const vise = () => !!G.chasse && !G.chasse.libre, dansVillage = () => G.mode === 'jeu' && !!G.bat && !G.ecran && !G.chasse;
const libre = () => { const on = G.mode === 'jeu' && !G.bat && !vise() && !G.ecran; X.jd.x = on ? base.x : 0; X.jd.y = on ? base.y : 0; };
const echelle = () => { const m = G.m; return 2 * m.cam.position.distanceTo(m.cible) * Math.tan(m.cam.fov * Math.PI / 360) / m.h; };
function bouger(dx, dy) { viseur.x = clamp(viseur.x + dx, innerWidth * .06, innerWidth * .94); viseur.y = clamp(viseur.y + dy, innerHeight * .1, innerHeight * .92); G.chasse?.bouge(viseur.x, viseur.y); }
function glisserPose(d, haut) { const p = G.pose, l = X.BATS[p.type].l, C = X.CASE, c = Math.cos(X.AZ), s = Math.sin(X.AZ); if (pose?.p !== p) pose = { p, x: (p.x + l / 2) * C, z: (p.z + l / 2) * C }; const B = X.BORD * C; pose.x = clamp(pose.x + d * c - haut * s, -B, B); pose.z = clamp(pose.z - d * s - haut * c, -B, B); X.poserEn(pose.x, pose.z); }
// Ce qui se trouve sous le viseur, au milieu de l'écran : une bulle d'abord, sinon un bâtiment.
function chercher() {
  const cx = innerWidth / 2, cy = innerHeight / 2; let o = null, d = (G.m.haut > 230 ? 130 : 62) * tv.z; for (const n of $('#bulles').children) { if (n.style.visibility === 'hidden' || !n.dataset.a) continue; const r = n.getBoundingClientRect(), k = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy); if (k < d) { d = k; o = n; } }
  if (o) { const a = o.dataset.a, b = G.e.bat.find(q => q.id === +o.dataset.v); return { n: o, nom: { recolter: 'Récolter', caisse: 'Encaisser', sortirtout: 'Mettre en pots', sortirprod: 'Récupérer', pister: 'Suivre le frelon', recul: 'Le village' }[a] || b && X.BATS[b.type].nom || o.textContent.trim() || 'Ouvrir' }; } if (G.m.haut > 230) return null;
  const id = X.doigtBat(cx, cy), b = id != null && G.e.bat.find(q => q.id === id); return b ? { id, nom: X.BATS[b.type].nom } : null;
}
function etiquette() { if (vise()) return { titre: G.chasse.etat === 'jeu' ? 'Frapper' : '' }; if (!dansVillage()) return null; if (G.pose) return { titre: G.pose.ok ? 'Poser' : '' }; return { titre: cible && cible.id !== G.choix ? cible.nom : '' }; }
function action() {
  if (G.mode !== 'jeu') return; if (vise()) { const c = G.chasse; if (c.etat !== 'jeu') return; const [x, y] = aimant(c); viseur.x = x; viseur.y = y; c.bouge(x, y); return c.appuie(x, y, true); }
  if (dansVillage()) { if (G.pose) return X.action('poser', ''); cible = chercher(); if (cible?.n) return cible.n.click(); if (cible) X.choisirBat(cible.id); return; } if (!G.ecran) X.agir();
}
// À la manette, viser est plus dur qu'au doigt : le coup part sur la cible la plus proche.
function aimant(c) {
  const { x, y } = viseur, H = innerHeight; let b = null, d = 1e9; const voir = (a, o, r) => { const k = Math.hypot(a - x, o - y); if (k < r && k < d) { d = k; b = [a, o]; } };
  if (c.reine) { if (!(c.reine.cache > 0)) voir(c.reine.x * innerWidth, c.reine.y * H, H * .2); } else { for (const a of c.att || []) if (!a.mort) voir(a.sx, a.sy, H * (a.f > .5 ? 3 : .35)); if (!b) for (const t of c.trous || []) if (t.e === 1 && !t.vise) { const p = G.m.projeter(t.w.x, t.w.y, t.w.z); voir(p.x, p.y, H * .28); } } return b || [x, y];
}

// ---------- À chaque image ----------
let tCop = 0, tCib = 0;
export function battreTV(dt) {
  const t = performance.now(), m = G.m; tv.lent = !vise() ? 0 : G.chasse.trous ? .65 : .85; if (L?.etat === 'relie') { if ((base.x || base.y) && t - vj > 1500) base.x = base.y = 0; if (t - tCop > 90) { tCop = t; copier(); rendreParties(t); } } libre();
  const z = $('#visee'), v = vise(), vil = dansVillage() && !G.pose; z.hidden = !(v && G.chasse.etat === 'jeu' && !G.chasse.reine) && !vil; if (v) { if (base.x || base.y) bouger(base.x * dt * innerHeight * 1.5, -base.y * dt * innerHeight * 1.5); z.style.transform = `translate(${viseur.x}px,${viseur.y}px)`; z.className = 'mire'; if (z.lastChild.textContent) z.lastChild.textContent = ''; } else if (viseur.x !== innerWidth / 2 && !G.chasse) viseur = { x: innerWidth / 2, y: innerHeight / 2 };
  if (dansVillage()) { const k = m.batir.d * .85 * dt; if (G.pose) { if (base.x || base.y) glisserPose(base.x * k * .5, base.y * k * .5); const p = G.pose, l = X.BATS[p.type].l, f = 1 - Math.exp(-dt * 3); m.batir.x += ((p.x + l / 2) * X.CASE - m.batir.x) * f; m.batir.z += ((p.z + l / 2) * X.CASE - m.batir.z) * f; } else if (base.x || base.y) { const c = Math.cos(X.AZ), s = Math.sin(X.AZ); m.batir.x += (base.x * c - base.y * s) * k; m.batir.z += (-base.x * s - base.y * c) * k; }
    if (!G.pose && t - tCib > 150) { tCib = t; cible = chercher(); const s = cible?.nom || ''; z.className = cible ? 'sur' : ''; z.style.transform = `translate(${innerWidth / 2}px,${innerHeight / 2}px)`; if (z.lastChild.textContent !== s) z.lastChild.textContent = s; } } else pose = null;
}
