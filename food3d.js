// Bun & Steam: realistic 3D food renderer (three.js). Live builder/hero view + still renders for cards.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let R;
try { R = new THREE.WebGLRenderer({antialias: true, alpha: true}); } catch (e) { R = null; }
if (R && R.getContext()) start();

function start() {
const V3 = THREE.Vector3, C = c => new THREE.Color(c);
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .82;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';

const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(R);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
const key = new THREE.DirectionalLight(0xfff0dc, 2.4); key.position.set(-3, 7, 4); key.castShadow = true;
Object.assign(key.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 25});
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0012; key.shadow.normalBias = .045; key.shadow.radius = 5;
const rim = new THREE.DirectionalLight(0xffc9a0, 1.1); rim.position.set(3, 3, -5);
scene.add(key, rim);
const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({opacity: .3}));
catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; scene.add(catcher);
const cam = new THREE.PerspectiveCamera(30, 1.5, .1, 100);

/* ---------- helpers ---------- */
function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) % 233280; s = s || 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const MATS = {};
function mat(k, p) { return MATS[k] || (MATS[k] = new THREE.MeshPhysicalMaterial(p)); }
function mesh(g, m, cast = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; }

const crust = tex(512, 512, (x, w, h) => { const r = rng('crust'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = 215 + r() * 40 | 0; x.fillStyle = `rgba(${v},${v - 18},${v - 45},${.25 + r() * .35})`; x.beginPath(); x.ellipse(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); x.fill(); } });
const grill = tex(512, 512, (x, w, h) => { const r = rng('grill'); const g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#8e3219'); g.addColorStop(.5, '#b4492a'); g.addColorStop(1, '#8e3219'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < .5 ? '60,15,5' : '230,120,80'},${r() * .12})`; x.fillRect(r() * w, r() * h, 2 + r() * 8, 2 + r() * 3); }
  x.filter = 'blur(4px)'; x.strokeStyle = 'rgba(45,14,6,.85)'; x.lineWidth = 16; x.lineCap = 'round';
  for (const u0 of [.12, .62]) for (let v = 30; v < h; v += 62) { x.beginPath(); x.moveTo(u0 * w, v); x.lineTo((u0 + .22) * w, v + 34); x.stroke(); } });
const wood = tex(512, 512, (x, w, h) => { const r = rng('wood'); x.fillStyle = '#b07a46'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(${r() < .5 ? '80,45,20' : '220,170,110'},${.08 + r() * .18})`; x.lineWidth = 1 + r() * 4; x.beginPath(); const y = r() * h; x.moveTo(0, y); x.bezierCurveTo(w * .3, y + r() * 20 - 10, w * .6, y + r() * 20 - 10, w, y + r() * 10 - 5); x.stroke(); } });
const kraft = tex(512, 256, (x, w, h) => { const r = rng('kraft'); x.fillStyle = '#c7955c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(90,55,20,${r() * .12})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1); } });
const kraftPrint = tex(512, 256, (x, w, h) => { x.drawImage(kraft.image, 0, 0); x.fillStyle = '#b9361d'; x.font = 'bold 64px "Lilita One", Impact, sans-serif'; x.textAlign = 'center'; x.fillText('Bun & Steam', w / 2, h / 2 + 10); x.font = '600 26px Outfit, sans-serif'; x.fillStyle = '#5a2a12'; x.fillText('hot dogs · momos · Karachi', w / 2, h / 2 + 52); });
function canTex(col, label) { return tex(512, 256, (x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(0, h * .38, w, h * .26); x.fillStyle = col; x.font = 'bold 30px Outfit, sans-serif'; x.textAlign = 'center'; for (const f of [.125, .375, .625, .875]) x.fillText(label, w * f, h * .57); }); }

const M = {
  plate: () => mat('plate', {color: '#fbf8f2', roughness: .16, clearcoat: 1, clearcoatRoughness: .06}),
  bun: () => mat('bun', {vertexColors: true, map: crust, roughness: .62, sheen: .35, sheenColor: C('#fff0d0'), sheenRoughness: .6}),
  sausage: () => mat('sausage', {map: grill, roughness: .3, clearcoat: .8, clearcoatRoughness: .18}),
  sauce: c => mat('sauce' + c, {color: c, roughness: .16, clearcoat: 1, clearcoatRoughness: .05}),
  cheese: () => mat('cheese', {color: '#ffb31c', roughness: .26, clearcoat: .7, clearcoatRoughness: .2, sheen: .4, sheenColor: C('#fff2a0'), side: THREE.DoubleSide}),
  momo: f => mat('momo' + f, {vertexColors: true, roughness: f ? .5 : .4, clearcoat: f ? .15 : .45, clearcoatRoughness: .35, sheen: .25, sheenColor: C('#fff4e4'), sheenRoughness: .5, emissive: C('#3a2410'), emissiveIntensity: .06}),
  matte: c => mat('matte' + c, {color: c, roughness: .6}),
  gloss: c => mat('gloss' + c, {color: c, roughness: .25, clearcoat: .6}),
  oil: () => mat('oil', {color: '#c9300a', roughness: .04, clearcoat: 1, transparent: true, opacity: .7, depthWrite: false}),
  wood: () => mat('wood', {map: wood, roughness: .55, clearcoat: .2}),
  kraft: () => mat('kraft', {map: kraft, roughness: .85, side: THREE.DoubleSide}),
  kraftP: () => mat('kraftP', {map: kraftPrint, roughness: .85}),
  metal: () => mat('metal', {color: '#d7d7d7', metalness: 1, roughness: .28}),
  pan: () => mat('pan', {color: '#2a2725', metalness: .75, roughness: .38, clearcoat: .3}),
  paper: () => mat('paper', {color: '#e9d3ae', roughness: .92, side: THREE.DoubleSide}),
  leaf: () => mat('leaf', {color: '#3f8f2c', roughness: .4, clearcoat: .5, side: THREE.DoubleSide}),
};

/* ---------- plate, bowl ---------- */
function plateGeo(r = 1.75) { const p = [[0, 0], [r * .7, 0], [r * .83, .02], [r * .93, .08], [r, .13], [r * 1.01, .115], [r * .96, .06], [r * .8, -.03], [r * .5, -.04], [0, -.04]].map(([a, b]) => new THREE.Vector2(a, b + .04));
  return new THREE.LatheGeometry(p, 96); }
const PT = .045; // plate / pan floor top
function pan() { const g = new THREE.Group(); const prof = [[0, .02], [1.62, .02], [1.75, .06], [1.86, .3], [1.92, .33], [1.97, .31], [1.9, .05], [1.78, -.02], [0, -.02]].map(([a, b]) => new THREE.Vector2(a, b + .025));
  g.add(mesh(new THREE.LatheGeometry(prof, 96), M.pan()));
  const h = mesh(new THREE.CylinderGeometry(.09, .11, 1.5, 20), mat('handle', {color: '#1a1512', roughness: .5})); h.rotation.z = Math.PI / 2 - .12; h.position.set(-2.6, .38, 0); g.add(h);
  return g; }
function leaves(r, n, area) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const lf = new THREE.Group();
    for (let k = 0; k < 3; k++) { const l = mesh(new THREE.CircleGeometry(.07, 7), M.leaf(), false); l.scale.set(1, .8, 1); l.position.set(Math.cos(k * 2.1) * .06, 0, Math.sin(k * 2.1) * .06); l.rotation.set(-Math.PI / 2 + (r() - .5) * .6, 0, k); lf.add(l); }
    area(lf, r); g.add(lf); } return g; }
function bowl(sauce, seed) { const g = new THREE.Group();
  const prof = [[0, .01], [.2, .01], [.3, .05], [.37, .17], [.39, .24], [.36, .24], [.31, .12], [.2, .085], [0, .08]].map(([a, b]) => new THREE.Vector2(a, b));
  g.add(mesh(new THREE.LatheGeometry(prof, 64), M.plate()));
  const s = mesh(new THREE.CircleGeometry(.315, 48), sauce === 'mayo' ? mat('mayo', {color: '#f5ecd6', roughness: .3, clearcoat: .5}) : M.sauce('#a91f0d'), false);
  s.rotation.x = -Math.PI / 2; s.position.y = .17; g.add(s);
  if (sauce !== 'mayo') { const r = rng(seed); for (let i = 0; i < 22; i++) { const f = mesh(new THREE.BoxGeometry(.03, .006, .018), M.matte(i % 3 ? '#5e0d04' : '#e8c34a'), false); const a = r() * 6.28, d = r() * .27; f.position.set(Math.cos(a) * d, .175, Math.sin(a) * d); f.rotation.y = r() * 3; g.add(f); } }
  else { const sw = mesh(new THREE.TorusGeometry(.12, .025, 8, 32, 4.5), mat('mayo', {}), false); sw.rotation.x = -Math.PI / 2; sw.position.y = .18; g.add(sw); }
  return g; }

/* ---------- hot dog ---------- */
const BUNC = .35, SR = .25, SC = BUNC + .28; // bun centre y, sausage radius, sausage centre y
function yBun(z) { const q = 1 - (z / .48) ** 2; return q <= 0 ? 0 : .37 * Math.sqrt(q) * (1 - .8 * Math.exp(-((z / .2) ** 2))); }
function bunGeo(len) { const g = new THREE.CapsuleGeometry(.5, len, 20, 64); g.rotateZ(Math.PI / 2);
  const p = g.attributes.position, col = [], c = new THREE.Color(), r = rng('bun');
  const top1 = C('#cf8f45'), top2 = C('#a8621f'), crumb = C('#f3dcb2'), bot = C('#dcae6e');
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    y *= .74; z *= .96; if (y > 0) y -= Math.exp(-((z / .2) ** 2)) * y * .8; else y *= .75;
    const n = (r() - .5) * .006; p.setXYZ(i, x, y + n, z);
    const cr = y > 0 ? Math.exp(-((z / .17) ** 2)) : 0;
    c.copy(y > 0 ? top1 : bot).lerp(top2, Math.max(0, y) / .37 * .7); c.lerp(crumb, cr); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
function onSausage(z, lift) { const rr = SR + lift; return SC + Math.sqrt(Math.max(0, rr * rr - z * z)); }
function sauceTube(color, amp, freq, rad, lift, phase, x0 = -1.75, x1 = 1.75) { const pts = [];
  for (let i = 0; i <= 80; i++) { const x = x0 + (x1 - x0) * i / 80, z = amp * Math.sin(freq * x + phase); pts.push(new V3(x, onSausage(z, lift), z)); }
  const g = new THREE.Group(), cu = new THREE.CatmullRomCurve3(pts);
  g.add(mesh(new THREE.TubeGeometry(cu, 240, rad, 10), M.sauce(color)));
  for (const p of [pts[0], pts[pts.length - 1]]) { const e = mesh(new THREE.SphereGeometry(rad, 12, 8), M.sauce(color)); e.position.copy(p); g.add(e); }
  return g; }
function cheeseGeo() { const nx = 110, half = 10, r = rng('cheese');
  const drips = [...Array(9)].map((_, i) => ({x: -1.6 + i * .4 + (r() - .5) * .18, w: .07 + r() * .06, l: .4 + r() * .6, s: r() < .5 ? -1 : 1}));
  const pos = [], idx = [];
  for (let i = 0; i <= nx; i++) { const x = -1.82 + 3.64 * i / nx, edge = sm(1.82, 1.6, Math.abs(x));
    const row = [];
    for (const sgn of [-1, 1]) { let ext = .05; drips.forEach(d => { if (d.s === sgn) ext = Math.max(ext, .05 + Math.exp(-(((x - d.x) / d.w) ** 2)) * d.l * .32); });
      const th = 1.15 * edge + .05, side = [];
      for (let k = 0; k <= half; k++) { const t = th * k / half, rr = SR + .02; side.push([SC + rr * Math.cos(t), rr * Math.sin(t)]); }
      for (let k = 1; k <= half; k++) { const z = .26 + ext * k / half * edge; side.push([BUNC + yBun(Math.min(z, .479)) + .022 - (z > .44 ? (z - .44) * 1.5 : 0), z]); }
      if (sgn < 0) row.push(...side.reverse().map(([y, z]) => [y, -z])); else row.push(...side.slice(1));
    }
    row.forEach(([y, z]) => pos.push(x, y, z)); }
  const w = (half * 2 + 1) * 2 - 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const DOGTOP = {
  slaw(r) { const g = new THREE.Group(); const base = mesh(new THREE.CapsuleGeometry(.11, 3.1, 8, 16), mat('slawb', {color: '#f4f0e0', roughness: .35, clearcoat: .6}));
    base.rotation.z = Math.PI / 2; base.scale.set(1, .45, 1.3); base.position.y = SC + SR - .01; g.add(base);
    for (let i = 0; i < 140; i++) { const z = (r() - .5) * .3, s = mesh(new THREE.BoxGeometry(.16 + r() * .08, .014, .014), M.gloss(['#f3f1dc', '#b9d37c', '#8f3a6e', '#e6eccd'][i % 4]), false);
      s.position.set((r() - .5) * 3.3, onSausage(z, .04), z); s.rotation.set(r(), r() * 3, r() * .5); g.add(s); } return g; },
  cheese() { return mesh(cheeseGeo(), M.cheese()); },
  caramel(r) { const g = new THREE.Group(); for (let i = 0; i < 26; i++) { const x = (r() - .5) * 3.2, z0 = (r() - .5) * .25, pts = [];
      for (let k = 0; k < 5; k++) { const x2 = x + k * .05, z = z0 + Math.sin(k + r()) * .06; pts.push(new V3(x2, onSausage(z, .05), z)); }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .018, 6), mat('caramel', {color: '#a8611f', roughness: .2, clearcoat: 1, transparent: true, opacity: .93}))); } return g; },
  pickle(r) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const x = -1.35 + i * .54 + (r() - .5) * .1, z = (r() - .5) * .12;
      const p = new THREE.Group(), skin = new THREE.CylinderGeometry(.15, .15, .035, 28), pos = skin.attributes.position;
      for (let k = 0; k < pos.count; k++) { const a = Math.atan2(pos.getZ(k), pos.getX(k)), f = 1 + .05 * Math.sin(a * 14); pos.setX(k, pos.getX(k) * f); pos.setZ(k, pos.getZ(k) * f); } skin.computeVertexNormals();
      p.add(mesh(skin, M.gloss('#5f8a2a'))); const fl = mesh(new THREE.CylinderGeometry(.128, .128, .037, 28), mat('pickf', {color: '#c9dc86', roughness: .2, clearcoat: 1}), false); p.add(fl);
      for (let k = 0; k < 6; k++) { const sd = mesh(new THREE.SphereGeometry(.014, 6, 4), M.gloss('#f1ecc8'), false); const a = k / 6 * 6.28; sd.position.set(Math.cos(a) * .055, .02, Math.sin(a) * .055); p.add(sd); }
      p.position.set(x, onSausage(z, .03), z); p.rotation.set(Math.asin(z / SR) + (r() - .5) * .3, r() * 3, (r() - .5) * .3); g.add(p); } return g; },
  jalapeno(r) { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const x = -1.55 + i * .39 + (r() - .5) * .08, z = (r() - .5) * .3;
      const p = new THREE.Group(); const ring = mesh(new THREE.TorusGeometry(.105, .026, 10, 28), M.gloss('#2f6b1c')); ring.rotation.x = Math.PI / 2; p.add(ring);
      p.add(mesh(new THREE.CylinderGeometry(.09, .09, .022, 24), mat('jalf', {color: '#a9cf6a', roughness: .3, clearcoat: .8}), false));
      for (let k = 0; k < 5; k++) { const sd = mesh(new THREE.SphereGeometry(.016, 6, 4), M.gloss('#f2efcf'), false); sd.scale.y = .5; sd.position.set((r() - .5) * .07, .014, (r() - .5) * .07); p.add(sd); }
      p.position.set(x, onSausage(z, .045), z); p.rotation.set(Math.asin(Math.max(-.9, Math.min(.9, z / SR))) + (r() - .5) * .4, r() * 3, (r() - .5) * .4); g.add(p); } return g; },
  house(r) { const g = new THREE.Group(); for (let i = 0; i < 13; i++) { const z = (r() - .5) * .16, b = mesh(new THREE.SphereGeometry(.06, 16, 10), M.sauce('#ee8a5c'));
      b.scale.set(1.1, .45, 1); b.position.set(-1.6 + i * .27, onSausage(z, .02), z); g.add(b); } return g; },
  ketchup() { return sauceTube('#b8160f', .1, 5.2, .042, .05, 1.2); },
  mustard() { return sauceTube('#f2b11a', .13, 4.2, .048, .075, 0); },
  chilli() { return sauceTube('#7e0f06', .09, 11, .018, .095, .5); },
  crispy(r) { const g = new THREE.Group(); for (let i = 0; i < 70; i++) { const z = (r() - .5) * .36, c = mesh(new THREE.TorusGeometry(.045 + r() * .02, .013, 6, 12, 2 + r() * 2), M.matte(['#a35d1f', '#c47b2d', '#7f4514'][i % 3]));
      c.position.set((r() - .5) * 3.3, onSausage(z, .1 + r() * .04), z); c.rotation.set(r() * 3, r() * 3, r() * 3); g.add(c); } return g; },
};
const DOG_ORDER = ['slaw', 'cheese', 'caramel', 'pickle', 'jalapeno', 'house', 'ketchup', 'mustard', 'chilli', 'crispy'];
function hotdog(cfg, onDrop) { const g = new THREE.Group(), t = new Set(cfg.t || []);
  const bun = mesh(bunGeo(3.0), M.bun()); bun.position.y = BUNC; g.add(bun);
  if (cfg.bun === 'sesame') { const r = rng('sesame'); for (let i = 0; i < 90; i++) { const x = (r() - .5) * 3.1, z = (r() < .5 ? -1 : 1) * (.28 + r() * .16), s = mesh(new THREE.SphereGeometry(.022, 8, 6), M.gloss('#fbf1d6'), false);
      s.scale.set(1.5, .6, .9); s.position.set(x, BUNC + yBun(z) + .005, z); s.rotation.set(Math.atan2(z, 1) * .6, r() * 3, 0); g.add(s); } }
  const sg = new THREE.CapsuleGeometry(SR, 3.62, 16, 48); sg.rotateZ(Math.PI / 2);
  const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i); sp.setY(i, sp.getY(i) + .03 * (x / 2) ** 2); } sg.computeVertexNormals();
  const s = mesh(sg, M.sausage()); s.position.y = SC; g.add(s);
  DOG_ORDER.forEach(id => { if (t.has(id)) { const tg = DOGTOP[id](rng('d' + id)); tg.userData.top = id; g.add(tg); onDrop && onDrop(tg); } });
  return g; }

/* ---------- momos ---------- */
function momoPoint(phi, h, out = 0) { const t = h * Math.PI / 2; let r = .5 * Math.cos(t), y = .5 * Math.sin(t);
  r *= (1 + Math.sin(phi * 13) * .065 * sm(.22, .9, h)) * (1 - .22 * sm(.72, 1, h)) * 1.06;
  y = y * .86 + .15 * sm(.8, 1, h); const tw = phi + .55 * h * h;
  const p = new V3(r * Math.cos(tw), y, r * Math.sin(tw)); if (out) { const n = p.clone().sub(new V3(0, .08, 0)).normalize(); p.addScaledVector(n, out); } return p; }
const MOMO_GEO = {};
function momoGeo(fried) { if (MOMO_GEO[fried]) return MOMO_GEO[fried]; const NP = 104, NH = 44, pos = [], col = [], idx = [];
  const dough = C('#ecdcc2'), ridge = C('#faf1e2'), valley = C('#d2b893'), gold = C('#c47a2a'), dark = C('#7e4313'), c = new THREE.Color();
  for (let j = 0; j <= NH; j++) for (let i = 0; i <= NP; i++) { const phi = i / NP * Math.PI * 2, h = j / NH, p = momoPoint(phi, h); pos.push(p.x, p.y, p.z);
    const pl = Math.sin(phi * 13) * sm(.22, .9, h); c.copy(dough).lerp(pl > 0 ? ridge : valley, Math.abs(pl) * .8);
    if (fried) { c.lerp(gold, 1 - sm(.04, .34, h)); c.lerp(dark, 1 - sm(0, .12, h)); } col.push(c.r, c.g, c.b); }
  for (let j = 0; j < NH; j++) for (let i = 0; i < NP; i++) { const a = j * (NP + 1) + i, b = a + NP + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return MOMO_GEO[fried] = g; }
function placeOn(m, p) { return p.clone().applyEuler(new THREE.Euler(0, m.ry, 0)).multiplyScalar(m.s).add(m.pos); }
function orient(obj, m, phi, h) { const n = momoPoint(phi, h).sub(new V3(0, .08, 0)).normalize().applyEuler(new THREE.Euler(0, m.ry, 0)); obj.quaternion.setFromUnitVectors(new V3(0, 1, 0), n); }
const MOTOP = {
  oil(r, ms) { const g = new THREE.Group(); const pool = mesh(new THREE.RingGeometry(.25, 1.3, 64), M.oil(), false); pool.rotation.x = -Math.PI / 2; pool.position.y = PT + .004; pool.receiveShadow = false; g.add(pool);
    ms.forEach(m => { const a = r() * 6.28, pts = []; for (let k = 0; k <= 10; k++) { const ph = a + k / 10 * 2.6, h = .5 + .42 * Math.sin(k / 10 * Math.PI); pts.push(placeOn(m, momoPoint(ph, h, .012))); }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .024, 8), mat('oild', {color: '#c4300b', roughness: .08, clearcoat: 1, transparent: true, opacity: .88})));
      for (let k = 0; k < 9; k++) { const ph = r() * 6.28, h = .3 + r() * .6, f = mesh(new THREE.BoxGeometry(.03, .008, .018), M.matte('#6a0f05'), false); f.position.copy(placeOn(m, momoPoint(ph, h, .01))); orient(f, m, ph, h); g.add(f); } });
    return g; },
  csauce(r, ms) { const g = new THREE.Group(); ms.forEach(m => { const a = r() * 6.28, pts = []; for (let k = 0; k <= 12; k++) { const ph = a + k / 12 * 4, h = .55 + .35 * Math.sin(k / 12 * Math.PI) + .05 * Math.sin(k * 2); pts.push(placeOn(m, momoPoint(ph, Math.min(.97, h), .02))); }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .036, 8), M.cheese())); }); return g; },
  sesame(r, ms) { const g = new THREE.Group(); ms.forEach(m => { for (let k = 0; k < 22; k++) { const ph = r() * 6.28, h = .35 + r() * .55, s = mesh(new THREE.SphereGeometry(.02, 8, 6), M.gloss(k % 5 ? '#fbf2da' : '#2b2118'), false);
      s.scale.set(1.6, .5, .9); s.position.copy(placeOn(m, momoPoint(ph, h, .008))); orient(s, m, ph, h); g.add(s); } }); return g; },
  spring(r, ms) { const g = new THREE.Group(); ms.forEach(m => { for (let k = 0; k < 9; k++) { const ph = r() * 6.28, h = .4 + r() * .5, ring = mesh(new THREE.TorusGeometry(.04, .013, 6, 16), M.gloss(k % 3 ? '#4f9a2c' : '#d5e9a8'));
      ring.position.copy(placeOn(m, momoPoint(ph, h, .02))); orient(ring, m, ph, h); ring.rotateX(Math.PI / 2); g.add(ring); } });
    for (let k = 0; k < 14; k++) { const a = r() * 6.28, d = 1.2 + r() * .3, ring = mesh(new THREE.TorusGeometry(.04, .013, 6, 16), M.gloss('#4f9a2c')); ring.rotation.x = Math.PI / 2; ring.position.set(Math.cos(a) * d, PT + .015, Math.sin(a) * d); g.add(ring); }
    return g; },
  garlic(r, ms) { const g = new THREE.Group(); ms.forEach(m => { for (let k = 0; k < 14; k++) { const ph = r() * 6.28, h = .45 + r() * .5, f = mesh(new THREE.BoxGeometry(.05, .012, .035), M.matte(k % 2 ? '#d6a24e' : '#b27a2c'));
      f.position.copy(placeOn(m, momoPoint(ph, h, .012))); orient(f, m, ph, h); f.rotateY(r() * 3); g.add(f); } }); return g; },
};
function momos(cfg, onDrop, n = 6, dips = true) { const g = new THREE.Group(), t = new Set(cfg.t || []), fried = cfg.st === 'fried';
  g.add(n > 3 ? pan() : mesh(plateGeo(1.75), M.plate()));
  const ms = []; const r = rng('layout' + n);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + .3, d = n > 1 ? .8 : 0; const m = {pos: new V3(Math.cos(a) * d, PT - .005, Math.sin(a) * d), ry: r() * 6.28, s: .92}; ms.push(m);
    const o = mesh(momoGeo(fried), M.momo(fried)); o.position.copy(m.pos); o.rotation.y = m.ry; o.scale.setScalar(m.s); g.add(o);
    if (cfg.fl === 'cheese' && i % 2 === 0) { const ch = mesh(new THREE.SphereGeometry(.14, 20, 12), M.cheese()); ch.scale.set(1, .5, .8); ch.position.copy(placeOn(m, momoPoint(1.2, .12, .02))); g.add(ch); } }
  if (n > 3) g.add(leaves(rng('cor'), 10, (lf, r) => { const m = ms[Math.floor(r() * ms.length)], ph = r() * 6.28, h = .5 + r() * .35; lf.position.copy(placeOn(m, momoPoint(ph, h, .03))); lf.rotation.y = r() * 6; }));
  ['oil', 'csauce', 'sesame', 'spring', 'garlic'].forEach(id => { if (t.has(id)) { const tg = MOTOP[id](rng('m' + id), ms); tg.userData.top = id; g.add(tg); onDrop && onDrop(tg); } });
  if (dips) { const list = ['sz']; if (t.has('mayo')) list.push('mayo'); if (t.has('xszech')) list.push('xszech');
    list.forEach((d, i) => { const b = bowl(d === 'mayo' ? 'mayo' : 'sz', d); b.scale.setScalar(1.15); b.position.set(2.55, 0, -.75 + i * .95); if (d !== 'sz') { b.userData.top = d; onDrop && onDrop(b); } g.add(b); }); }
  g.userData.steam = !fried; return g; }

/* ---------- other items ---------- */
function plateDog(cfg, onDrop) { const g = new THREE.Group();
  const bg = new THREE.BoxGeometry(5.4, .18, 2.5, 1, 1, 1); const bd = mesh(bg, M.wood()); bd.position.y = .09; g.add(bd);
  const pg = new THREE.PlaneGeometry(4.6, 2.1, 40, 20), pp = pg.attributes.position, r = rng('paper');
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), edge = Math.max(Math.abs(x) / 2.3, Math.abs(y) / 1.05); pp.setZ(i, (r() - .5) * .012 + sm(.75, 1, edge) * .12 * (Math.sin(x * 3 + y * 5) * .5 + .5)); }
  pg.computeVertexNormals(); const paper = mesh(pg, M.paper(), false); paper.rotation.x = -Math.PI / 2; paper.rotation.z = .06; paper.position.y = .185; g.add(paper);
  const d = hotdog(cfg, onDrop); d.position.y = .2; g.add(d); return g; }
function can(col, label) { const g = new THREE.Group(); const body = mesh(new THREE.CylinderGeometry(.33, .33, 1.15, 48, 1, true), [mat('can' + label, {map: canTex(col, label), roughness: .25, metalness: .45, clearcoat: 1})][0]); body.position.y = .62; g.add(body);
  const top = mesh(new THREE.CylinderGeometry(.3, .33, .08, 48), M.metal()); top.position.y = 1.23; g.add(top); const bot = mesh(new THREE.CylinderGeometry(.33, .3, .06, 48), M.metal()); bot.position.y = .03; g.add(bot);
  const tab = mesh(new THREE.BoxGeometry(.12, .01, .2), M.metal()); tab.position.set(0, 1.275, .08); g.add(tab); return g; }
function board(r = 2.4) { const b = mesh(new THREE.CylinderGeometry(r, r, .14, 72), M.wood()); b.position.y = .07; return b; }
function combo() { const g = new THREE.Group(); g.add(board(2.5)); const top = .14;
  const d = hotdog({t: ['mustard', 'ketchup']}); d.scale.setScalar(.62); d.position.set(-.2, top, .95); d.rotation.y = .12; g.add(d);
  const m = momos({st: 'steamed'}, null, 3, false); m.scale.setScalar(.62); m.position.set(-.45, top, -.75); g.add(m);
  const b = bowl('sz', 'c'); b.position.set(.85, top, -.35); b.scale.setScalar(.9); g.add(b);
  const c = can('#c8161d', 'Cola'); c.position.set(1.65, top, .05); c.scale.setScalar(.85); g.add(c); g.userData.steam = true; return g; }
function officeBox() { const g = new THREE.Group(), W = 3.6, D = 2.3, H = .55, T = .04;
  const fl = mesh(new THREE.BoxGeometry(W, T, D), M.kraft()); fl.position.y = T / 2; g.add(fl);
  const front = mesh(new THREE.BoxGeometry(W, H, T), [M.kraft(), M.kraft(), M.kraft(), M.kraft(), M.kraftP(), M.kraft()]); front.position.set(0, H / 2, D / 2); g.add(front);
  const back = mesh(new THREE.BoxGeometry(W, H, T), M.kraft()); back.position.set(0, H / 2, -D / 2); g.add(back);
  for (const s of [-1, 1]) { const w = mesh(new THREE.BoxGeometry(T, H, D), M.kraft()); w.position.set(s * W / 2, H / 2, 0); g.add(w); }
  const lidP = new THREE.Group(); lidP.position.set(0, H, -D / 2); const lid = mesh(new THREE.BoxGeometry(W, T, D), M.kraft()); lid.position.set(0, 0, -D / 2); lidP.add(lid); lidP.rotation.x = -1.95; g.add(lidP);
  [[-1.05, .5, ['mustard']], [-1.05, -.45, ['cheese', 'ketchup']]].forEach(([x, z, t]) => { const d = hotdog({t}); d.scale.setScalar(.36); d.position.set(x + .1, T, z); d.rotation.y = Math.PI / 2; d.rotation.y = 0; d.scale.set(.33, .36, .36); g.add(d); });
  for (let i = 0; i < 6; i++) { const m = mesh(momoGeo(i > 2), M.momo(i > 2)); m.scale.setScalar(.5); m.position.set(.35 + (i % 3) * .5, T, -.45 + Math.floor(i / 3) * .7); m.rotation.y = i; g.add(m); }
  const b1 = bowl('sz', 'b1'); b1.scale.setScalar(.75); b1.position.set(1.4, T, -.6); g.add(b1); const b2 = bowl('mayo', 'b2'); b2.scale.setScalar(.75); b2.position.set(1.4, T, .5); g.add(b2);
  g.rotation.y = -.15; return g; }

function build(cfg, onDrop) { switch (cfg.k) {
  case 'dog': return plateDog(cfg, onDrop);
  case 'mo': return momos(cfg, onDrop);
  case 'combo': return combo();
  case 'box': return officeBox();
  case 'dip': { const g = new THREE.Group(); const a = bowl('sz', 'd1'), b = bowl('mayo', 'd2'); a.scale.setScalar(2.2); b.scale.setScalar(2.2); a.position.x = -.55; b.position.set(.6, 0, .25); g.add(a, b); return g; }
  case 'drink': { const g = new THREE.Group(), a = can('#c8161d', 'Cola'), b = can('#3d9a3a', 'Lemon'); a.position.x = -.4; b.position.set(.42, 0, .2); b.rotation.y = .8; g.add(a, b); return g; }
  case 'build': return plateDog({t: ['cheese', 'jalapeno', 'mustard', 'crispy'], bun: 'sesame'});
  default: return plateDog({t: ['mustard']}); } }

/* ---------- framing ---------- */
function frame(obj, aspect, polar = 1.0, az = .5, pad = 1.08) { const box = new THREE.Box3().setFromObject(obj), s = new THREE.Sphere(); box.getBoundingSphere(s);
  cam.aspect = aspect; const tgt = s.center.clone(); tgt.y *= .6;
  const dir = new V3(Math.sin(polar) * Math.sin(az), Math.cos(polar), Math.sin(polar) * Math.cos(az));
  const corners = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new V3(x, y, z));
  let lo = 1, hi = 40; for (let it = 0; it < 22; it++) { const d = (lo + hi) / 2; cam.position.copy(tgt).addScaledVector(dir, d); cam.lookAt(tgt); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const ok = corners.every(c => { const p = c.clone().project(cam); return Math.abs(p.x) < 1 / pad && Math.abs(p.y) < 1 / pad; }); if (ok) hi = d; else lo = d; }
  cam.position.copy(tgt).addScaledVector(dir, hi); cam.lookAt(tgt); cam.updateProjectionMatrix(); return tgt; }
function dispose(o) { o.traverse(c => { if (c.geometry && !Object.values(MOMO_GEO).includes(c.geometry)) c.geometry.dispose(); }); }

/* ---------- steam ---------- */
const steamTex = tex(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
const steam = new THREE.Group(); steam.userData = {cx: 0, cz: 0}; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: steamTex, transparent: true, depthWrite: false, opacity: 0})); s.userData = {ph: i / 26, x: (Math.random() - .5) * 1.3, z: (Math.random() - .5) * 1.3}; steam.add(s); }

/* ---------- live view ---------- */
let host = null, food = null, ctl = null, raf = 0, drops = [], liveCfgKey = '', heroMode = false;
const ro = new ResizeObserver(() => { if (host) size(); });
function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
function setFood(cfg, newIds) { if (food) { scene.remove(food); dispose(food); } drops = [];
  const nw = new Set(newIds || []); food = build(cfg, tg => { if (nw.has(tg.userData.top) && !reduce) { tg.userData.y0 = tg.position.y; tg.position.y += 2.2; drops.push({o: tg, t0: performance.now()}); } });
  scene.add(food); steam.visible = !!food.userData.steam && !reduce; steam.userData.cx = cfg.k === 'combo' ? -.45 : 0; steam.userData.cz = cfg.k === 'combo' ? -.75 : 0; }
function mount(el, cfg, newIds, hero) { const k = JSON.stringify(cfg);
  if (host !== el) { if (host) { ro.unobserve(host); host.classList.remove('has3d'); host.parentNode && host.parentNode.classList.remove('has3d'); } host = el; el.appendChild(R.domElement); ro.observe(el); el.parentNode.classList.add('has3d'); size();
    if (ctl) ctl.dispose(); ctl = new OrbitControls(cam, R.domElement); ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.minPolarAngle = .55; ctl.maxPolarAngle = 1.25; ctl.autoRotate = !reduce; R.domElement.style.touchAction = 'pan-y'; liveCfgKey = ''; }
  heroMode = !!hero; ctl.autoRotateSpeed = hero ? 1.4 : .8;
  if (k !== liveCfgKey) { const first = !liveCfgKey; setFood(cfg, newIds); liveCfgKey = k; if (first || cfg.k !== mount.lastK) { const t = frame(food, cam.aspect, hero ? .98 : .95, .45, hero ? .98 : 1.0); ctl.target.copy(t); } mount.lastK = cfg.k; }
  scene.add(steam); if (!raf) loop(); }
function unmount() { cancelAnimationFrame(raf); raf = 0; if (host) { ro.unobserve(host); host.parentNode && host.parentNode.classList.remove('has3d'); host = null; } }
function loop() { raf = requestAnimationFrame(loop); const now = performance.now();
  drops = drops.filter(d => { const p = Math.min(1, (now - d.t0) / 650); const b = p < 1 ? (1 - p) ** 3 : 0; d.o.position.y = d.o.userData.y0 + 2.2 * b - Math.sin(p * Math.PI) * .03 * (1 - p); return p < 1; });
  if (steam.visible) steam.children.forEach(s => { const u = (s.userData.ph + now / 4200) % 1; s.position.set(steam.userData.cx + s.userData.x * (1 + u * .4), .7 + u * 1.6, steam.userData.cz + s.userData.z); s.scale.setScalar(.25 + u * .7); s.material.opacity = Math.sin(u * Math.PI) * .22; });
  ctl.update(); R.render(scene, cam); }

/* ---------- still renders for cards ---------- */
const cache = new Map();
function snap(cfg) { const k = JSON.stringify(cfg); if (cache.has(k)) return cache.get(k);
  const g = build(cfg); const was = steam.visible; steam.visible = false; const pr = R.getPixelRatio(), sz = new THREE.Vector2(); R.getSize(sz);
  const camState = {p: cam.position.clone(), q: cam.quaternion.clone(), a: cam.aspect};
  if (food) food.visible = false; scene.add(g);
  R.setPixelRatio(1); R.setSize(720, 486, false); frame(g, 720 / 486, .98, .5, .94); R.render(scene, cam);
  const url = R.domElement.toDataURL('image/webp', .9); scene.remove(g); dispose(g); if (food) food.visible = true; steam.visible = was;
  cam.position.copy(camState.p); cam.quaternion.copy(camState.q); cam.aspect = camState.a; cam.updateProjectionMatrix();
  R.setPixelRatio(pr); if (sz.x && host) R.setSize(sz.x, sz.y, false); cache.set(k, url); return url; }
let queued = false;
function hydrate() { queued = false; const el = document.querySelector('.a3:not([data-done])'); if (!el) return;
  if (!el.offsetParent && !el.closest('[data-view]:not([hidden])')) { el.dataset.done = 'later'; schedule(); return; }
  try { const cfg = JSON.parse(el.dataset.cfg); const url = snap(cfg); el.innerHTML = `<img src="${url}" alt="" decoding="async">`; } catch (e) {}
  el.dataset.done = '1'; schedule(); }
function schedule() { if (queued) return; queued = true; window.requestIdleCallback ? requestIdleCallback(hydrate, {timeout: 300}) : setTimeout(hydrate, 16); }
function rehydrateVisible() { document.querySelectorAll('.a3[data-done=later]').forEach(e => { if (e.closest('[data-view]:not([hidden])')) delete e.dataset.done; }); schedule(); }
new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true});

/* ---------- wiring with the page ---------- */
function onView() { unmount(); rehydrateVisible(); }
addEventListener('bs-view', onView);
document.documentElement.classList.add('three-ok');
onView(); schedule();
}
