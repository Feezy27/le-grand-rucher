// La manette : le téléphone affiche une copie des menus de la TV et lui envoie les gestes. Les parties restent dans ce navigateur.
import { Liaison, hasard } from './liaison.js';
import { tictac, ic } from './commun.js';
const $ = s => document.querySelector(s), CLES = ['grand-rucher-1', 'grand-rucher-1-b', 'grand-rucher-1-c'], lit = k => { try { return localStorage.getItem(k); } catch { return null; } }, ecrit = (k, s) => { try { localStorage.setItem(k, s); return true; } catch { return false; } };
const surTel = location.hash.slice(1); let secret = /^[a-z2-9]{20}$/.test(surTel) ? surTel : lit('grand-rucher-tele'); if (secret) ecrit('grand-rucher-tele', secret);
let qui = lit('grand-rucher-appareil'); if (!qui) ecrit('grand-rucher-appareil', qui = hasard(12));
let vus = {}, corps = {}, presse = false, attente = new Map(), veut = new Set(), tv = null; const images = new Map();

// ---------- Liaison ----------
const L = secret && new Liaison(secret, 'tel', { recu, etat, bonjour: () => ({ qui, h: Date.now(), vus }) }), envoyer = m => L?.etat === 'relie' && L.envoyer(m);
const dire = (t, b, j) => { $('#ltexte').textContent = t; $('#lbouton').hidden = !b; $('#ljeu').hidden = !j; };
function etat(e) {
  if (e === 'relie' && tv !== L.pair) { tv = L.pair; vus = {}; attente.clear(); } $('#lien').hidden = e === 'relie'; document.body.classList.toggle('relie', e === 'relie');
  if (e === 'coupe') dire('La TV ne répond plus. Le jeu est en pause, il reprendra tout seul.', 1, 1); if (e === 'occupe') { $('#lien').hidden = false; dire('Un autre téléphone sert déjà de manette.', 1, 1); } if (e !== 'relie') lacher();
}
if (!secret) dire('Sur la TV, ouvre feezy27.github.io/le-grand-rucher et choisis « Jouer sur la TV ». Puis scanne le code avec l’appareil photo.', 0, 1); else setTimeout(() => L.etat === 'cherche' && $('#ltexte').textContent.startsWith('Je') && dire('La TV ne répond pas encore. Vérifie que le code est toujours affiché à l’écran, puis scanne-le à nouveau.', 1, 1), 12000);
$('#lbouton').onclick = () => location.reload();
function recu(m) {
  if (m.t === 'copie') { vus[m.id] = m.n; if (m.id === 'corps') { corps = m; habiller(); } else if (presse) attente.set(m.id, m); else poser(m); }
  if (m.t === 'img') { images.set(m.k, m.s); veut.delete(m.k); for (const i of document.querySelectorAll(`[data-img="${CSS.escape(m.k)}"]`)) i.src = m.s; for (const i of document.querySelectorAll(`[data-svg="${CSS.escape(m.k)}"]`)) i.outerHTML = m.s; }
  if (m.t === 'parties?') envoyer({ t: 'parties', l: CLES.map(lit), no: lit('grand-rucher-no') }); if (m.t === 'partie') garder(m);
}
// La TV rend une partie : elle remplace la même partie ici, ou prend une place libre. Jamais une autre.
function garder(m) {
  const lire = k => { try { return JSON.parse(lit(k)); } catch { return null; } }; let o; try { o = JSON.parse(m.s); } catch { return; } const l = CLES.map(lire), libre = p => !p || p.efface; let i = l.findIndex(p => p && p.cree === o.cree);
  if (o.efface) { if (i >= 0) ecrit(CLES[i], m.s); return envoyer({ t: 'recue', n: m.n }); } if (i < 0) i = libre(l[m.i]) ? m.i : l.findIndex(libre); if (i < 0) return envoyer({ t: 'recue', n: m.n, plein: 1 });
  if (l[i]?.cree === o.cree && !l[i].efface && l[i].t > o.t || ecrit(CLES[i], m.s)) { ecrit('grand-rucher-no', i); envoyer({ t: 'recue', n: m.n }); }
}

// ---------- Copie des menus ----------
let enRetard = null; const DEFILE = ['#fcorps', '.opts', '.cartes', '.segs', '.choixpot'];
function poser(m) {
  const n = document.getElementById(m.id); if (!n) return; if (m.a !== undefined) n.dataset.a = m.a; if (m.v !== undefined) n.dataset.v = m.v; if (m.p) n.style.setProperty('--p', m.p); n.hidden = m.h; if (m.id !== 'entree') n.className = m.c; if (m.id === 'voile') n.dataset.n = m.n; if (m.h && !m.m) { n.innerHTML = ''; return habiller(); }
  const calc = m.id === 'feuille' && document.activeElement?.type === 'range' && n.contains(document.activeElement) && document.activeElement.dataset.tient, titre = n.querySelector('h2')?.textContent;
  if (calc) { const d = document.createElement('div'); d.innerHTML = m.m; const a = d.querySelector('#calc'), b = n.querySelector('#calc'); if (a && b) { b.innerHTML = a.innerHTML; enRetard = m; return imager(b); } }
  const y = DEFILE.map(s => { const e = n.querySelector(s); return e && [e.scrollTop, e.scrollLeft]; }), haut = n.scrollTop; n.innerHTML = m.m; if (n.querySelector('h2')?.textContent === titre) { n.scrollTop = haut; DEFILE.forEach((s, i) => { const e = y[i] && n.querySelector(s); if (e) [e.scrollTop, e.scrollLeft] = y[i]; }); } imager(n); habiller();
}
function imager(n) { for (const i of n.querySelectorAll('[data-img]')) { const k = i.dataset.img; if (images.has(k)) i.src = images.get(k); else veut.add(k); } for (const i of n.querySelectorAll('[data-svg]')) { const k = i.dataset.svg; if (images.has(k)) i.outerHTML = images.get(k); else veut.add(k); } }
function habiller() {
  document.body.className = [...(corps.c || '').split(' ').filter(c => ['ouvert', 'haut', 'dedans', 'bagarre', 'libre', 'pique'].includes(c)), L?.etat === 'relie' ? 'relie' : ''].join(' '); $('#jeu').hidden = corps.m !== 'jeu'; $('#accueil').hidden = corps.m !== 'titre';
  const b = $('#agir'), a = corps.act; if (a) { b.hidden = !a.titre; b.classList.toggle('vise', !!corps.vise); const s = a.titre ? `${ic(corps.vise ? 'frelon' : 'main', 34)}<span></span>` : ''; if (b.dataset.s !== s) { b.dataset.s = s; b.innerHTML = s; } if (a.titre) b.lastChild.textContent = a.titre; } else b.dataset.s = '';
  if (!$('#idee').hidden) { const r = $('#mission').getBoundingClientRect(); $('#idee').style.top = r.bottom + 8 + 'px'; $('#idee').style.left = r.left + 'px'; }
  document.body.classList.toggle('barre', !$('#barrebat').hidden); document.body.style.setProperty('--bh', $('#barrebat').offsetHeight + 'px');
  $('#pinfo').textContent = corps.m === 'perso' ? '' : corps.vise ? 'Glisse pour viser, tape pour frapper' : corps.pose ? 'Glisse pour placer' : corps.c?.includes('haut') ? 'Glisse pour te déplacer, pince pour zoomer' : corps.c?.includes('libre') ? '' : 'Glisse pour regarder, pince pour zoomer';
}
setInterval(() => { tictac(document.body, Date.now()); if (veut.size) envoyer({ t: 'veut', l: [...veut].slice(0, 40) }); }, 250);

// ---------- Menus ----------
const relache = () => { presse = false; const l = [...attente.values()]; attente.clear(); l.forEach(poser); };
document.addEventListener('pointerdown', ev => { if (!ev.target.closest('#pads')) presse = true; veille(); }, true); for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, () => setTimeout(relache, 40), true);
document.addEventListener('click', ev => {
  const t = ev.target, i = t.closest('[data-i]'), b = t.closest('[data-a]'); if (t.closest('#agir')) return; if (document.activeElement?.matches?.('input:not([type=range])') && t !== document.activeElement) document.activeElement.blur();
  if (t.closest('#go')) return envoyer({ t: 'go' }); if (i) return envoyer({ t: 'i', i: +i.dataset.i, c: +$('#voile').dataset.n }); if (!b || b.disabled) return; if (b.dataset.a === 'tv') return; envoyer({ t: 'c', a: b.dataset.a, v: b.dataset.v });
});
let tIn = 0; document.addEventListener('input', ev => { const i = ev.target; clearTimeout(tIn); const f = () => envoyer({ t: 'in', id: i.id, q: i.dataset.q, v: i.value }); if (i.type === 'range') { i.dataset.tient = 1; i.focus(); tIn = setTimeout(f, 50); } else f(); });
document.addEventListener('change', ev => { if (ev.target.type === 'range') { delete ev.target.dataset.tient; ev.target.blur(); setTimeout(() => { const m = enRetard; enRetard = null; if (m && vus.feuille === m.n) poser(m); }, 450); } }); document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input')) ev.target.blur(); });
let tDef = 0; document.addEventListener('scroll', ev => { const e = ev.target; if (!e.closest || performance.now() - tDef < 70) return; tDef = performance.now(); const z = e.id === 'fcorps' ? 'feuille' : e.id === 'parties' ? 'parties' : e.matches('.opts') ? 'createur' : e.id === 'carton' ? 'voile' : null; if (z) setTimeout(() => envoyer({ t: 's', z, r: e.scrollTop / Math.max(1, e.scrollHeight - e.clientHeight) }), 75); }, true);

// ---------- Joystick, regard, action ----------
const stick = $('#stick'), bout = stick.firstChild, j = { x: 0, y: 0, id: null }, doigts = new Map(); let dernierJ = '', tJ = 0, glisse = { x: 0, y: 0 }, pince = 0, zoom = 1;
function manche(ev) { const r = stick.getBoundingClientRect(), R = r.width / 2, X = ev.clientX - j.cx, Y = ev.clientY - j.cy, n = Math.hypot(X, Y), k = Math.min(1, n / (R * .72)), u = k < .14 ? 0 : (k - .14) / .86; j.x = n ? X / n * u : 0; j.y = n ? -Y / n * u : 0; bout.style.transform = `translate(${n ? X / n * k * R * .6 : 0}px,${n ? Y / n * k * R * .6 : 0}px)`; }
function lacher() { j.id = null; j.x = j.y = 0; bout.style.transform = ''; stick.style.transform = ''; stick.classList.remove('tient'); doigts.clear(); pince = 0; }
const pg = $('#pg'), pd = $('#pd');
pg.addEventListener('pointerdown', ev => { if (j.id !== null) return; pg.setPointerCapture(ev.pointerId); j.id = ev.pointerId; const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; j.cx = ev.clientX; j.cy = ev.clientY; stick.style.transform = `translate(${j.cx - cx}px,${j.cy - cy}px)`; stick.classList.add('tient'); manche(ev); battre(); });
pg.addEventListener('pointermove', ev => { if (ev.pointerId === j.id) manche(ev); });
for (const x of ['pointerup', 'pointercancel']) { pg.addEventListener(x, ev => { if (ev.pointerId !== j.id) return; j.id = null; j.x = j.y = 0; bout.style.transform = ''; stick.style.transform = ''; stick.classList.remove('tient'); battre(); }); pd.addEventListener(x, ev => { const d = doigts.get(ev.pointerId); doigts.delete(ev.pointerId); pince = 0; if (d && x === 'pointerup' && !d.b && ev.timeStamp - d.t < 350 && (corps.vise || corps.c?.includes('haut'))) envoyer({ t: 'a' }); }); }
pd.addEventListener('pointerdown', ev => { pd.setPointerCapture(ev.pointerId); doigts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t: ev.timeStamp }); pince = 0; });
pd.addEventListener('pointermove', ev => { const d = doigts.get(ev.pointerId); if (!d) return; const dx = ev.clientX - d.x, dy = ev.clientY - d.y; d.x = ev.clientX; d.y = ev.clientY; if (Math.hypot(d.x - d.x0, d.y - d.y0) > 9) d.b = 1; if (doigts.size === 2) { for (const q of doigts.values()) q.b = 1; const [a, b] = [...doigts.values()], n = Math.hypot(a.x - b.x, a.y - b.y); if (pince) zoom *= pince / Math.max(20, n); pince = n; } else if (d.b) { glisse.x += dx; glisse.y += dy; } });
for (const e of [pg, pd, $('#agir')]) e.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false }); document.addEventListener('contextmenu', ev => ev.preventDefault());
$('#agir').addEventListener('pointerdown', ev => { ev.preventDefault(); envoyer({ t: 'a' }); navigator.vibrate?.(12); });
// Trente fois par seconde en direct, moins par les relais. Le joystick tenu est répété pour que la TV sache qu'il l'est toujours.
function battre() {
  const t = performance.now(), s = j.x.toFixed(2) + ',' + j.y.toFixed(2); if (s !== dernierJ || (j.x || j.y) && t - tJ > 400) { dernierJ = s; tJ = t; envoyer({ t: 'j', x: +j.x.toFixed(2), y: +j.y.toFixed(2) }); }
  if (glisse.x || glisse.y) { const H = Math.min(innerWidth, innerHeight); envoyer({ t: 'v', x: +(glisse.x / H).toFixed(4), y: +(glisse.y / H).toFixed(4) }); glisse = { x: 0, y: 0 }; } if (Math.abs(zoom - 1) > .01) { envoyer({ t: 'z', k: +zoom.toFixed(3) }); zoom = 1; }
}
let tB = 0; setInterval(() => { const t = performance.now(); if (t - tB < (L?.direct ? 30 : 75)) return; tB = t; battre(); }, 16);

// ---------- L'écran du téléphone reste allumé ----------
let verrou = null; async function veille() { if (verrou || !navigator.wakeLock || document.hidden) return; try { verrou = await navigator.wakeLock.request('screen'); verrou.onrelease = () => verrou = null; } catch {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) { lacher(); battre(); } else { L?.reveiller(); veille(); } }); addEventListener('pageshow', ev => ev.persisted && L?.reveiller()); veille(); window.MANETTE = { L, vus: () => vus, corps: () => corps };
