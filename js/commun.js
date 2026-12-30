// Petits outils partagés par les écrans : icônes, temps, pots, coûts.
import * as J from './regles.js';
import { PL } from './contenu.js';
import { planche } from './planches.js';
export const $ = (s, r = document) => r.querySelector(s);
export const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const nf = n => { n = Math.floor(n); return n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' M' : n >= 1e5 ? Math.floor(n / 1000) + ' k' : n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'); };
export const temps = s => { s = Math.max(0, Math.ceil(s)); if (s < 60) return s + ' s'; const m = Math.floor(s / 60), r = s % 60; if (m < 60) return m < 10 && r ? `${m} min ${r}` : `${m} min`; const H = Math.floor(m / 60); return m % 60 ? `${H} h ${String(m % 60).padStart(2, '0')}` : `${H} h`; };
const D = {
  cire: '<path d="M4 9l8-5 8 5v7l-8 5-8-5z" fill="#f6dc8c" stroke="#b8902c" stroke-width="1.5" stroke-linejoin="round"/><path d="M4 9l8 4 8-4M12 13v8" stroke="#b8902c" stroke-width="1.4" fill="none"/>',
  bougie: '<path d="M12 1.500c2.500 3 2.500 5 0 6.500-2.500-1.500-2.500-3.500 0-6.500z" fill="#ff9a2c"/><rect x="7.500" y="9" width="9" height="13" rx="2" fill="#f6dc8c" stroke="#b8902c" stroke-width="1.5"/><path d="M12 7v3" stroke="#5a4a2a" stroke-width="1.4"/><path d="M8 13c2 2 2-1 4 1s2-1 4 0" stroke="#fff6d0" stroke-width="1.6" fill="none"/>',
  pain: '<rect x="2.500" y="8" width="19" height="10.500" rx="3.500" fill="#a8642c" stroke="#6e3d16" stroke-width="1.5"/><path d="M7 8.500v10M12 8.500v10M17 8.500v10" stroke="#6e3d16" stroke-width="1.2"/><path d="M4 10.500c5-2.500 11-2.500 16 0" stroke="#fff3da" stroke-width="2" fill="none" stroke-linecap="round"/>',
  hydromel: '<path d="M10 1.500h4v6l3 4v9.500a1.500 1.500 0 01-1.500 1.500h-7A1.500 1.500 0 017 21v-9.500l3-4z" fill="#d99a2c" stroke="#7a4a0c" stroke-width="1.5" stroke-linejoin="round"/><rect x="7.500" y="13" width="9" height="5.500" fill="#fff6dc"/><rect x="10" y="1.500" width="4" height="3" fill="#7a4a0c"/>',
  creme: '<rect x="3" y="11" width="18" height="10" rx="3.500" fill="#fff" stroke="#8a6a9a" stroke-width="1.5"/><rect x="4" y="6" width="16" height="5.500" rx="1.800" fill="#c9a0d8" stroke="#8a6a9a" stroke-width="1.5"/><path d="M9 16h6" stroke="#f0a21c" stroke-width="2.4" stroke-linecap="round"/>',
  sac: '<path d="M4 8h16l1 13H3z" fill="#d9583c" stroke="#8a2c18" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 10V7a4 4 0 018 0v3" fill="none" stroke="#8a2c18" stroke-width="1.8"/><circle cx="12" cy="15" r="2.600" fill="#ffd23c"/>',
  lettre: '<rect x="2" y="5" width="20" height="14" rx="2" fill="#fffaf0" stroke="#5b6b64" stroke-width="1.6"/><path d="M3 6l9 7 9-7" fill="none" stroke="#c9503a" stroke-width="1.8"/>',
  coeur: '<path d="M12 21C5 15.500 2.500 12 2.500 8.500A5 5 0 0112 6a5 5 0 019.500 2.500C21.500 12 19 15.500 12 21z" fill="#e5506a" stroke="#9a2c42" stroke-width="1.4"/>',
  francs: '<circle cx="12" cy="12" r="10" fill="#f5b301" stroke="#b87a00" stroke-width="1.6"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.6"/><path d="M10.2 16V8h4.6M10.2 12h3.8" stroke="#8a5a00" stroke-width="2" fill="none" stroke-linecap="round"/>',
  nectar: '<path d="M12 2C7.5 8.5 5 11.7 5 15a7 7 0 0014 0c0-3.3-2.5-6.5-7-13z" fill="#f08a1c" stroke="#b05a08" stroke-width="1.5"/><path d="M8.5 15a3.5 3.5 0 003 3.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
  bois: '<rect x="2" y="8" width="17" height="8.5" rx="4.2" fill="#9b6b3f" stroke="#6a4522" stroke-width="1.5"/><ellipse cx="18" cy="12.2" rx="3.6" ry="4.2" fill="#e9c795" stroke="#6a4522" stroke-width="1.5"/><ellipse cx="18" cy="12.2" rx="1.4" ry="1.7" fill="none" stroke="#b98850"/>',
  pierre: '<path d="M3 17l3-9 6-4 7 4 2 8-5 4H7z" fill="#a9b2b6" stroke="#6b767b" stroke-width="1.5" stroke-linejoin="round"/><path d="M6 8l6 3 7-3M12 11l1 9" stroke="#7f8a8f" stroke-width="1.3" fill="none"/>',
  gelee: '<path d="M4 18L3 7l5 4 4-7 4 7 5-4-1 11z" fill="#b06ad8" stroke="#6d2f94" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="14" r="2" fill="#fff" opacity=".8"/>',
  renom: '<path d="M12 2l3 6.5 7 .8-5.2 4.7 1.5 7L12 17.5 5.7 21l1.5-7L2 9.3l7-.8z" fill="#ffd23c" stroke="#b87a00" stroke-width="1.5" stroke-linejoin="round"/>',
  ouvrier: '<path d="M4 14a8 8 0 0116 0z" fill="#f5b301" stroke="#9a6a00" stroke-width="1.5"/><path d="M10 6h4v5h-4z" fill="#ffd96b" stroke="#9a6a00" stroke-width="1.2"/><rect x="2" y="14" width="20" height="3.5" rx="1.7" fill="#e09a00" stroke="#9a6a00" stroke-width="1.2"/>',
  temps: '<circle cx="12" cy="12" r="9.5" fill="#fff" stroke="#5b6b64" stroke-width="2"/><path d="M12 6.5V12l4 2.5" stroke="#5b6b64" stroke-width="2" fill="none" stroke-linecap="round"/>',
  fleur: '<g fill="#e5679a" stroke="#a83868" stroke-width="1">' + [0, 72, 144, 216, 288].map(a => `<ellipse cx="12" cy="6.5" rx="3.5" ry="4.7" transform="rotate(${a} 12 12)"/>`).join('') + '</g><circle cx="12" cy="12" r="3" fill="#ffd23c"/>',
  coupe: '<path d="M6 3h12v6a6 6 0 01-12 0z" fill="#f5b301" stroke="#9a6a00" stroke-width="1.5"/><path d="M6 5H3c0 4 1 5 3.5 5.5M18 5h3c0 4-1 5-3.5 5.5M12 15v4" stroke="#9a6a00" stroke-width="1.8" fill="none"/><rect x="7" y="19" width="10" height="3" rx="1" fill="#9a6a00"/>',
  frelon: '<ellipse cx="7" cy="8" rx="5" ry="2.6" transform="rotate(28 7 8)" fill="#e6f3f8" stroke="#6b767b"/><ellipse cx="17" cy="8" rx="5" ry="2.6" transform="rotate(-28 17 8)" fill="#e6f3f8" stroke="#6b767b"/><path d="M12 9c4 0 5 3 4.5 6S14 21.5 12 23c-2-1.5-4-5-4.5-8S8 9 12 9z" fill="#f08a1c" stroke="#2b1a14" stroke-width="1.3"/><path d="M7.6 14h8.8M8.2 17.3h7.6" stroke="#2b1a14" stroke-width="2.2"/><circle cx="12" cy="6.5" r="3.6" fill="#2b1a14"/><circle cx="10.6" cy="6.3" r="1" fill="#ff5a3c"/><circle cx="13.4" cy="6.3" r="1" fill="#ff5a3c"/>',
  village: '<path d="M3 11l5-5 5 5v8H3z" fill="#fffaf0" stroke="#17463d" stroke-width="1.5" stroke-linejoin="round"/><path d="M1.5 11.5L8 5l6.5 6.5" fill="none" stroke="#c9503a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 14.5l3.5-3.5 3.5 3.5V20h-7z" fill="#f5b301" stroke="#17463d" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.5 19v-4h3v4" fill="#8a5a34"/>',
  aventure: '<circle cx="12" cy="12" r="9.5" fill="#fffaf0" stroke="#17463d" stroke-width="1.8"/><path d="M16.5 7.5l-2.8 6.2-6.2 2.8 2.8-6.2z" fill="#c9503a"/><circle cx="12" cy="12" r="1.5" fill="#fffaf0"/>',
  sortir: '<path d="M4 3h9v18H4z" fill="#a9763f" stroke="#17463d" stroke-width="1.6"/><circle cx="10.5" cy="12" r="1.1" fill="#f5b301"/><path d="M14 12h7M18 8.5l3.5 3.5-3.5 3.5" fill="none" stroke="#17463d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  sp: '<g fill="#f58cb4" stroke="#b84a7c">' + [0, 72, 144, 216, 288].map(a => `<ellipse cx="12" cy="6.5" rx="3.3" ry="4.6" transform="rotate(${a} 12 12)"/>`).join('') + '</g><circle cx="12" cy="12" r="2.8" fill="#ffe08a"/>',
  se: '<circle cx="12" cy="12" r="5.5" fill="#ffc21c" stroke="#c98500" stroke-width="1.3"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M12 1.5v3" stroke="#f0a000" stroke-width="2.4" stroke-linecap="round" transform="rotate(${a} 12 12)"/>`).join(''),
  sa: '<path d="M12 22c0-5 0-7 0-9M12 15C5 16 3 11 4 6c3 0 4 1 5 3 0-3 1-6 3-7 2 1 3 4 3 7 1-2 2-3 5-3 1 5-1 10-8 9z" fill="#e07a2c" stroke="#9a4412" stroke-width="1.5" stroke-linejoin="round"/>',
  sh: '<g stroke="#4d93c9" stroke-width="2.2" stroke-linecap="round">' + [0, 60, 120].map(a => `<path d="M12 2v20M9 4.5l3 3 3-3M9 19.5l3-3 3 3" fill="none" transform="rotate(${a} 12 12)"/>`).join('') + '</g>',
  main: '<path d="M8 13V5.5a1.7 1.7 0 013.4 0V11l6 1.3c1.5.3 2.3 1.5 2.1 3l-.8 6H10l-4.8-6.6c-1-1.4.8-3 2-2z" fill="#fff" stroke="#17463d" stroke-width="1.6" stroke-linejoin="round"/>',
};
export const ic = (k, t = 20) => `<svg class="ic" viewBox="0 0 24 24" width="${t}" height="${t}" aria-hidden="true">${D[k]}</svg>`;
export const NOMR = { francs: 'francs', nectar: 'nectar', bois: 'bois', pierre: 'pierre', gelee: 'gelée royale' };
export const cout = (e, c) => `<span class="cout">${Object.entries(c).map(([r, n]) => `<span class="${(r === 'gelee' ? e.gelee : e.res[r]) < n ? 'non' : ''}" title="${NOMR[r]}">${ic(r, 18)}${nf(n)}</span>`).join('')}</span>`;
export const gain = c => `<span class="cout">${Object.entries(c).filter(x => x[1]).map(([r, n]) => `<span title="${NOMR[r] || r}">${ic(r, 18)}+${nf(n)}</span>`).join('')}</span>`;
// Barre de temps : tenue à jour par la boucle, sans redessiner l'écran.
export const barre = (d, f) => `<div class="pg" data-d="${Math.round(d)}" data-f="${Math.round(f)}"><i></i><b></b></div>`;
export function tictac(racine, t) { for (const p of racine.querySelectorAll('[data-f]')) { const d = +p.dataset.d, f = +p.dataset.f; p.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, (t - d) / (f - d)))})`; const x = temps((f - t) / 1000); if (p.lastChild.textContent !== x) p.lastChild.textContent = x; } for (const p of racine.querySelectorAll('[data-prix]')) { const x = String(J.prixHate(+p.dataset.prix - t)); if (p.textContent !== x) p.textContent = x; } }
export const pot = (c, t = 44) => `<svg class="pot" viewBox="0 0 40 48" width="${t * .84}" height="${t}" aria-hidden="true"><path d="M8 11h24q5 4 5 9v19q0 6-6 6H9q-6 0-6-6V20q0-5 5-9z" style="fill:${c}" stroke="#00000022" stroke-width="1.5"/><path d="M8 20v17" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/><rect x="7" y="2.5" width="26" height="9" rx="2.5" fill="#17463d"/></svg>`;
export const fleur = (id, cl = '') => `<span class="pl ${cl}">${planche(id)}</span>`;
export const RARE = ['', 'Commune', 'Peu commune', 'Rare', 'Légendaire'];
export const etoiles = r => `<span class="et r${r}" title="${RARE[r]}">${'★'.repeat(r)}</span>`;
export const btn = (a, v, t, cl = '', off = '') => `<button class="b ${cl}" data-a="${a}" data-v="${h(v)}"${off ? ' disabled' : ''}>${t}</button>`;
export const vues = e => Object.keys(e.vues).length;
export { PL };
