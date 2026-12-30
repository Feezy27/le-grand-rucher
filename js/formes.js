// Formes simples, colorées par sommet, soudées en un seul maillage.
import * as T from './three.module.min.js';
import { smooth, bruit } from './util.js';
export const uni = { temps: { value: 0 }, vent: { value: .5 }, neige: { value: 0 }, roux: { value: 0 }, nuit: { value: 0 }, pres: { value: new T.Vector2(1e6, 1e6) }, rPres: { value: 0 } };
const V = new T.Vector3();
export const C = h => new T.Color(h);
export function teinter(geo, coul, f) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = C(coul), p = geo.attributes.position, t = new T.Color();
  for (let i = 0; i < n; i++) { t.copy(c); if (f) f(t, p.getX(i), p.getY(i), p.getZ(i)); a[i * 3] = t.r; a[i * 3 + 1] = t.g; a[i * 3 + 2] = t.b; }
  geo.setAttribute('color', new T.BufferAttribute(a, 3)); return geo;
}
export function souder(liste) {
  const l = liste.flat().filter(Boolean).map(g => g.index ? g.toNonIndexed() : g), n = l.reduce((s, g) => s + g.attributes.position.count, 0), out = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of l) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, 3)); }
  return out;
}
export const mettre = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
export const boite = (l, h, p, x, y, z, c, ry = 0, rx = 0, rz = 0) => teinter(mettre(new T.BoxGeometry(l, h, p), x, y, z, ry, rx, rz), c);
export const cyl = (r1, r2, h, x, y, z, c, n = 8, ry = 0, rx = 0, rz = 0) => teinter(mettre(new T.CylinderGeometry(r1, r2, h, fin ? n : Math.min(n, 4)), x, y, z, ry, rx, rz), c);
export const cone = (r, h, x, y, z, c, n = 8, f) => teinter(mettre(new T.ConeGeometry(r, h, n), x, y, z), c, f);
export const sphere = (r, x, y, z, c, d = 1, sy = 1, f) => { const g = new T.IcosahedronGeometry(r, d); g.scale(1, sy, 1); g.translate(x, y, z); return teinter(g, c, f); };
export const tore = (r, e, x, y, z, c, rx = Math.PI / 2, n = 14) => teinter(mettre(new T.TorusGeometry(r, e, 5, n), x, y, z, 0, rx), c);
export function toit(l, h, p, x, y, z, c, ry = 0) {
  const a = l / 2, b = p / 2, v = [-a,0,b, a,0,b, a,h,0, -a,0,b, a,h,0, -a,h,0, a,0,-b, -a,0,-b, -a,h,0, a,0,-b, -a,h,0, a,h,0, a,0,b, a,0,-b, a,h,0, -a,0,-b, -a,0,b, -a,h,0];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.rotateY(ry); g.translate(x, y, z); return teinter(g, c);
}
let fin = 1; // 0 : formes allégées, pour ce qui est loin
export const alleger = f => { fin = 0; const g = f(); fin = 1; return g; };
export function boule(r, detail, graine, x = 0, y = 0, z = 0, ec = .22, sy = 1) {
  const g = new T.IcosahedronGeometry(r, fin ? detail : 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = 1 + (bruit(V.x * 2.3 + graine, V.y * 2.3 + V.z * 1.7) - .5) * ec * 2; p.setXYZ(i, V.x * k, V.y * k * sy, V.z * k); }
  g.computeVertexNormals(); g.translate(x, y, z); return g;
}
// Une matière pour tout : balancement du vent, feuilles qui roussissent en automne, neige sur le dessus en hiver.
export function matiere(opt = {}, balance = 0, dehors = true, loin = false) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...opt }); if (!balance && !dehors) return m;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTemps: uni.temps, uVent: uni.vent, uNeige: uni.neige, uRoux: uni.roux, uNuit: uni.nuit, uPres: uni.pres, uRPres: uni.rPres }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTemps,uVent,uRPres;uniform vec2 uPres;varying vec3 vMo;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        vMo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #else
        vec3 ip=vec3(0.);
        vMo=(modelMatrix*vec4(position,1.)).xyz;
      #endif
      ${balance ? `transformed.x+=${balance.toFixed(3)}*uVent*max(0.,position.y)*sin(uTemps*1.5+ip.x*.35+ip.z*.2+position.y);` : ''}
      ${loin ? 'if(distance(ip.xz,uPres)<uRPres)transformed=vec3(0.);' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNeige,uRoux,uNuit;varying vec3 vMo;' + SUD).replace('#include <color_fragment>', `#include <color_fragment>
      ${balance ? `{vec3 k=diffuseColor.rgb;float v=smoothstep(.02,.12,k.g-max(k.r,k.b))*smoothstep(-.03,.03,k.r-k.b)*uRoux*sud(vMo.z);float l=dot(k,vec3(.3,.6,.1));float h=fract(sin(dot(floor(vMo.xz*.22),vec2(12.9,78.2)))*43758.5);diffuseColor.rgb=mix(k,l*mix(vec3(2.5,1.15,.25),vec3(2.3,.7,.3),h),v*.9);}` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {float fe=1.-smoothstep(.015,.04,distance(vColor,vec3(.212,.468,.624))),la=1.-smoothstep(.03,.07,min(distance(vColor,vec3(1.,.745,.254)),distance(vColor,vec3(1.,.815,.392))));totalEmissiveRadiance+=vec3(1.,.56,.13)*uNuit*(fe*1.1+la*1.5);diffuseColor.rgb*=1.-.8*uNuit*fe;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 wn=inverseTransformDirection(normal,viewMatrix);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.95,1.),smoothstep(.55,.97,wn.y)*uNeige*sud(vMo.z));}`); };
  m.customProgramCacheKey = () => 'c' + balance + (opt.side || 0) + dehors + loin; return m;
}
// Il ne neige pas sur la côte, tout au sud.
export const SUD = 'float sud(float z){return 1.-smoothstep(300.,400.,z);}';
const bas = (y0, y1, k = .62) => (t, x, y) => t.multiplyScalar(k + (1.04 - k) * smooth(y0, y1, y));
const feuil = (c, l, y0 = 1, y1 = 3.6) => l.map(([r, x, y, z, sy], i) => teinter(boule(r, 1, i * 7 + r, x, y, z, .2, sy || 1), c, bas(y0, y1)));
const TR = '#6b5238';
export const ARBRES = {
  sapin: () => souder([cyl(.13, .22, 1.4, 0, .5, 0, '#5a4632', 5), [0, 1, 2, 3].map(i => { const g = new T.ConeGeometry(1.25 - i * .27, 1.7, 7); g.rotateY(i * .5); g.translate(0, 1.4 + i * .93, 0); return teinter(g, '#3f7350', bas(.6, 4.8, .55)); })]),
  feuillu: (c = '#6fa83f') => souder([cyl(.12, .24, 2.2, 0, 1, 0, TR, 6), feuil(c, [[1.25, 0, 2.7, 0], [.95, .8, 2.3, .3], [.9, -.7, 2.4, -.4], [.85, .1, 3.5, -.2]])]),
  cypres: () => souder([cyl(.1, .14, .6, 0, .3, 0, TR, 5), teinter(boule(.62, 1, 3, 0, 2.5, 0, .12, 3.6), '#476b42', bas(.4, 4.6, .55))]),
  olivier: () => souder([cyl(.16, .3, 1.3, 0, .6, 0, '#7d6a52', 5, 0, 0, .15), feuil('#94a878', [[.95, -.2, 1.9, 0, .8], [.75, .6, 1.75, .3, .8], [.7, -.7, 1.7, -.3, .8]], .9, 2.6)]),
  palmier: () => { const l = []; for (let i = 0; i < 6; i++) l.push(cyl(.14, .165, .72, i * i * .035, .3 + i * .6, 0, i % 2 ? '#9b7b52' : '#8a6b45', 6, 0, 0, -Math.atan(i * .07 / .6))); for (let i = 0; i < 8; i++) { const a = i * .785, g = new T.BufferGeometry(), v = []; const P = [[0, 0, 0], [.75, .32, .3], [1.5, .1, .27], [2.15, -.55, 0]]; for (let k = 0; k < 3; k++) { const p = P[k], q = P[k + 1]; v.push(p[0], p[1], -p[2], p[0], p[1], p[2], q[0], q[1], q[2], p[0], p[1], -p[2], q[0], q[1], q[2], q[0], q[1], -q[2]); } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.rotateY(a); g.translate(.95, 3.6, 0); l.push(teinter(g, '#5f9e46', (t, x, y) => t.multiplyScalar(.75 + .3 * smooth(2.8, 4, y)))); } l.push(sphere(.17, .8, 3.45, .2, '#8a5a2c', 0), sphere(.17, 1.12, 3.45, -.1, '#8a5a2c', 0)); return souder(l); },
  pin: () => souder([cyl(.12, .24, 3, .1, 1.4, 0, '#8a5f43', 5, 0, 0, -.06), feuil('#5c8a4c', [[1.15, .1, 3.2, 0, .5], [.85, .9, 3, .3, .5], [.8, -.7, 3.05, -.3, .5]], 2.4, 3.6)]),
  pleureur: () => souder([cyl(.16, .3, 2.1, 0, 1, 0, '#6d5c42', 6), feuil('#90ae5e', [[1.15, 0, 2.8, 0, .7]], 1.6, 3.4), Array.from({ length: 11 }, (_, i) => { const a = i * .571, r = 1.15; const g = new T.ConeGeometry(.3, 2.1, 4); g.rotateX(Math.PI); g.translate(Math.cos(a) * r, 1.75, Math.sin(a) * r); return teinter(g, '#90ae5e', bas(.4, 2.8)); })]),
  bouleau: () => souder([cyl(.08, .13, 2.8, 0, 1.4, 0, '#e8e4da', 5), [.6, 1.1, 1.7, 2.1].map((y, i) => boite(.2, .06, .2, 0, y, 0, '#4a463f', i)), feuil('#a8b94c', [[.72, 0, 3, 0, 1.25], [.55, .4, 2.4, .2, 1.2], [.52, -.4, 2.6, -.2, 1.2]], 1.6, 3.8)]),
};
// Plantes à cueillir : une touffe par lieu, bien visible.
const h7 = i => { const x = Math.sin(i * 127.1 + 7) * 43758.5; return x - Math.floor(x); };
const petite = (n, ray, f) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = ray * Math.sqrt((i + .5) / n); return f(Math.cos(a) * d, Math.sin(a) * d, i, h7(i)); });
const tigeV = (x, z, h, c = '#5e8a3e') => cyl(.025, .035, h, x, h / 2, z, c, 4);
const feuilles = (r, n = 8, c = '#5d9140') => petite(n, r, (x, z, i, k) => { const g = new T.ConeGeometry(.13, .55 + k * .3, 3); g.rotateZ((k - .5) * 1.3); g.rotateY(i * 1.7); g.translate(x, .22, z); return teinter(g, c); });
// La même plante hors saison : du vert, sans une fleur.
export function plante3DVerte(p) {
  if (p.f === 'arbre') return ARBRES.feuillu('#82a857'); if (p.f === 'sapin') return ARBRES.sapin();
  return p.f === 'buisson' ? souder([[.6, 0, .45, 0], [.5, .6, .4, .3], [.5, -.5, .4, -.35]].map(([r, x, y, z], i) => teinter(boule(r, 1, i * 5, x, y, z, .22), '#5f8450', bas(0, 1.2)))) : souder([feuilles(.8, 7)]);
}
export function plante3D(p) {
  const c = p.couleur, clair = '#fff';
  switch (p.f) {
    case 'capitule': return souder([feuilles(1), petite(9, 1.05, (x, z, i, k) => { const h = .45 + k * .4, l = [tigeV(x, z, h)]; const g = new T.CylinderGeometry(.2, .07, .1, 8); g.rotateX((k - .5) * .7); g.translate(x, h + .03, z); l.push(teinter(g, c), sphere(.075, x, h + .09, z, ['#f7c80e', '#f2c21a'].includes(c) ? '#e09a10' : '#f2cf4a', 0)); return l; }).flat()]);
    case 'boule': return souder([feuilles(1.05, 10), petite(11, 1.05, (x, z, i, k) => { const h = .4 + k * .45; return [tigeV(x, z, h), sphere(.15, x, h + .06, z, c, 0, 1, (t, X, Y) => t.multiplyScalar(.85 + (Y - h) * .7))]; }).flat()]);
    case 'epi': return souder([feuilles(.95, 9, p.id === 'lavande' ? '#8fa58a' : '#5d9140'), petite(12, 1, (x, z, i, k) => { const h = .55 + k * .5; return [tigeV(x, z, h), cyl(.045, .1, .5, x, h + .15, z, c, 6), cyl(.02, .06, .16, x, h + .46, z, c, 5)]; }).flat()]);
    case 'ombelle': return souder([feuilles(1, 9), petite(8, 1, (x, z, i, k) => { const h = .75 + k * .5; return [tigeV(x, z, h, '#8a5f4c'), sphere(.23, x, h + .05, z, c, 0, .5), sphere(.14, x + .18, h - .04, z + .05, c, 0, .6)]; }).flat()]);
    case 'buisson': return souder([[[.75, 0, .6, 0], [.6, .7, .5, .3], [.6, -.6, .5, -.35], [.5, .1, .5, .8]].map(([r, x, y, z], i) => teinter(boule(r, 1, i * 5, x, y, z, .22), ['romarin', 'thym'].includes(p.id) ? '#7f9a7c' : '#4f8040', bas(0, 1.2))), Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, u = .15 + .85 * h7(i), R = 1.22 * Math.sqrt(1 - u * u * .7); return sphere(.12, Math.cos(a) * R, .25 + u * 1.05, Math.sin(a) * R, c, 0); })]);
    case 'sapin': return souder([ARBRES.sapin(), Array.from({ length: 22 }, (_, i) => { const u = h7(i), a = i * 2.4, R = 1.15 * (1 - u * .8); return sphere(.1, Math.cos(a) * R, 1 + u * 3.2, Math.sin(a) * R, '#f0a21c', 0); })]);
    default: { const pale = ['#c9d36a', '#d9c14a', '#e6d75a', '#eae29a', '#efe6a8'].includes(c); return souder([ARBRES.feuillu(pale ? '#7fae45' : '#82b257'), Array.from({ length: 44 }, (_, i) => { const u = h7(i), a = i * 2.4, y = 1.7 + u * 2.6, R = 1.75 * Math.sin(Math.min(1, (y - 1.1) / 3.4) * 2.9) + .15; return sphere(.17 + h7(i + 9) * .1, Math.cos(a) * R, y, Math.sin(a) * R, i % 9 === 4 && ['oranger', 'arbousier'].includes(p.id) ? p.id === 'oranger' ? '#f08a1c' : '#d9402c' : c, 0); })]); }
  }
}
export const boisMort = () => souder([cyl(.17, .2, 1.7, 0, .18, 0, '#8a6440', 7, .3, 0, Math.PI / 2), cyl(.13, .15, 1.3, .1, .16, .4, '#9b7148', 7, -.2, 0, Math.PI / 2), cyl(.12, .14, 1.2, 0, .44, .2, '#7c5836', 7, .1, 0, Math.PI / 2), cyl(.171, .171, .02, .84, .18, -.25, '#e2c08e', 7, .3, 0, Math.PI / 2)]);
export const tasPierre = () => souder([[.42, 0, .2, 0], [.34, .5, .16, .2], [.3, -.42, .14, .25], [.27, .05, .5, .1]].map(([r, x, y, z], i) => teinter(boule(r, 0, i * 3, x, y, z, .2, .8), ['#a7adb0', '#959b9e', '#b4b8ba', '#9ea4a8'][i])));
export const rocher = () => teinter(boule(1, 1, 5, 0, .35, 0, .3, .75), '#9a9d9c', (t, x, y) => t.multiplyScalar(.75 + .35 * smooth(-.2, 1, y)));
export const coffreG = () => souder([boite(1, .5, .66, 0, .27, 0, '#8a5a30'), cyl(.33, .33, 1, 0, .52, 0, '#a06a38', 10, 0, 0, Math.PI / 2), boite(.12, .62, .7, -.36, .32, 0, '#e2b53c'), boite(.12, .62, .7, .36, .32, 0, '#e2b53c'), boite(.18, .2, .06, 0, .48, .36, '#f5cf4a')]);
export const essaimG = () => souder([cyl(.16, .26, 1.9, 0, .9, 0, TR, 6), cyl(.08, .11, 1.3, .55, 1.8, 0, TR, 5, 0, 0, 1.35), teinter(boule(.4, 2, 4, .85, 1.35, 0, .2, 1.5), '#c98a22', (t, x, y, z) => t.multiplyScalar(.6 + .7 * bruit(x * 14, y * 14 + z * 9))), feuil('#86a848', [[.6, .1, 2.2, 0, .7], [.45, .9, 2.15, .1, .7]], 1.8, 2.6)]);
// Trois tailles de nid : une balle, un ballon, puis un monstre percé de trous.
export const NIDS = [{ x: .95, y: 2.75, r: .52 }, { x: 1.15, y: 2.7, r: .95 }, { x: 1.7, y: 4.1, r: 1.55 }];
const boulNid = (r, x, y) => teinter(boule(r, 2, 8, x, y, 0, .08, 1.3), '#b98f62', (t, a, b) => t.multiplyScalar(.75 + .35 * Math.abs(Math.sin(b * 7 / Math.max(.8, r)))));
export const nidG = (k = 1) => k === 1 ? nidM() : k === 0 ? souder([cyl(.18, .28, 4, 0, 1.9, 0, TR, 6), cyl(.07, .12, 1.5, .6, 3.6, 0, TR, 5, 0, 0, 1.2), feuil('#7f9246', [[.95, -.3, 4.4, 0, .8], [.7, .6, 4.5, .4, .8]], 3.5, 5.2), boulNid(.52, .95, 2.75), cyl(.1, .1, .08, .95, 2.5, .48, '#2a1c12', 8, 0, Math.PI / 2)])
  : souder([cyl(.36, .6, 7, 0, 3.4, 0, TR, 7), cyl(.18, .28, 2.8, 1.1, 6.3, 0, TR, 6, 0, 0, 1.15), cyl(.12, .2, 2, -.8, 5.6, .2, TR, 5, 0, 0, -1), feuil('#7f8a40', [[1.5, -.7, 7.6, 0, .75], [1.2, 1.3, 7.7, .6, .75], [1, -1.6, 6.4, .3, .8]], 5.6, 9), boulNid(1.55, 1.7, 4.1), boulNid(.7, 2.7, 3.1), boulNid(.62, .9, 5.4), ...[[1.7, 3.3, 1.45, 0], [2.4, 4.7, 1.2, .5], [1, 4.2, 1.35, -.45], [1.7, 3.4, -1.45, 0], [3.2, 4.2, 0, 1.57]].map(([x, y, z, a]) => { const g = new T.CylinderGeometry(.24, .24, .14, 9); g.rotateX(Math.PI / 2); g.rotateY(a); g.translate(x, y, z); return teinter(g, '#2a1c12'); })]);
const nidM = () => souder([cyl(.22, .34, 4.2, 0, 2, 0, TR, 6), cyl(.1, .16, 1.9, .8, 3.7, 0, TR, 5, 0, 0, 1.2), feuil('#7f9246', [[1.1, -.3, 4.6, 0, .8], [.8, .7, 4.7, .5, .8]], 3.6, 5.4), teinter(boule(.95, 2, 8, 1.15, 2.7, 0, .08, 1.3), '#b98f62', (t, x, y) => t.multiplyScalar(.75 + .35 * Math.abs(Math.sin(y * 7)))), cyl(.16, .16, .1, 1.15, 2.2, .86, '#2a1c12', 8, 0, Math.PI / 2)]);

// ---------- Le bois et la pierre qui se méritent ----------
export const arbreCroix = () => souder([cyl(.3, .46, 3.6, 0, 1.7, 0, '#7a5534', 8), [0, Math.PI / 2, Math.PI, -Math.PI / 2].flatMap(a => [.7, -.7].map(q => boite(.12, .7, .06, Math.sin(a) * .43, 1.25, Math.cos(a) * .43, '#fbf7ea', a, 0, q).toNonIndexed())), feuil('#9cc04a', [[1.5, 0, 4.4, 0, .85], [1.1, 1, 3.8, .4, .85], [1.05, -.9, 3.9, -.4, .85], [1, .1, 5.4, -.1, .9]], 3, 6)]);
export const souche = () => souder([cyl(.44, .56, .5, 0, .2, 0, '#7a5534', 8), cyl(.42, .42, .04, 0, .46, 0, '#e9c795', 8), cyl(.24, .24, .02, 0, .49, 0, '#cf9f62', 8), boite(.5, .3, .25, .5, .1, .1, '#6d4a2c', .4)]);
export const filon = () => souder([[1.15, 0, .55, 0], [.8, 1, .4, .35], [.75, -.95, .38, -.2], [.6, .1, 1.35, -.15]].map(([r, x, y, z], i) => teinter(boule(r, 1, i * 4, x, y, z, .24, .85), ['#8d959b', '#7f878d', '#9aa2a7', '#a4acb0'][i], bas(-.2, 1.4, .7))).concat([[.5, 1.35, .7, .3], [-.5, 1.1, .75, -.4], [1.2, .85, .6, .2], [-1.1, .8, .4, -.3], [.1, 1.85, .2, .1], [0, .8, 1.15, .5]].map(([x, y, z, q]) => { const g = new T.OctahedronGeometry(.24); g.scale(.7, 1.7, .7); g.rotateZ(-q); g.translate(x, y, z); return teinter(g, '#7fe0ff'); })));
export const gravats = () => souder([[.4, .5, .3], [.3, -.6, .1], [.34, .1, -.5], [.22, -.1, .6]].map(([r, x, z], i) => teinter(boule(r, 0, i, x, .08, z, .2, .5), ['#8d959b', '#7f878d'][i % 2])));
export const OUTILS = {
  hache: () => souder([boite(.05, .8, .05, 0, 0, 0, '#a9763f'), boite(.05, .22, .3, 0, .34, .1, '#8f9ba3'), boite(.03, .3, .06, 0, .34, .27, '#dfe7ea')]),
  pioche: () => souder([boite(.05, .85, .05, 0, 0, 0, '#a9763f'), boite(.06, .08, .42, 0, .4, 0, '#7f8b93'), boite(.05, .07, .2, 0, .35, .28, '#cfd8dc', 0, .5), boite(.05, .07, .2, 0, .35, -.28, '#cfd8dc', 0, -.5)]),
  marteau: () => souder([boite(.045, .5, .045, 0, 0, 0, '#a9763f'), boite(.12, .14, .3, 0, .27, 0, '#7f8b93')]),
  burin: () => souder([boite(.045, .4, .045, 0, 0, 0, '#a9763f'), boite(.14, .16, .2, 0, .22, 0, '#8a5a30')]),
  arrosoir: () => souder([cyl(.15, .17, .3, 0, -.12, .12, '#5f9fb0', 8), boite(.05, .05, .34, 0, -.02, .38, '#5f9fb0', 0, -.5), boite(.04, .04, .3, 0, .1, .1, '#3f7a8a')]),
  enfumoir: () => souder([cyl(.1, .1, .26, 0, -.08, .1, '#c9d0d2', 8), cone(.1, .14, 0, .12, .1, '#aab4b8', 8), boite(.16, .2, .08, 0, -.08, -.04, '#8a5a34')]),
  faux: () => souder([boite(.05, 1.5, .05, 0, -.3, 0, '#a9763f'), boite(.03, .08, .85, 0, -1.02, .4, '#dfe7ea')]),
  canne: () => souder([boite(.04, 2.6, .04, 0, 1, 0, '#a9763f'), boite(.012, 1.9, .012, 0, 1.35, 0.01, '#fff')]),
};
