import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, BloomEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { makeMaterials } from './kit.js';
import { buildHouse } from './house.js';

/* ---------- Poses. Heights are metres each layer rises; out is how far walls pull away. ---------- */
const BASE = {
  metal: 0, deck: 0, rafters: 0, skinL: 0, skinU: 0, out: 0, glass: 0, frameU: 0, upper: 0, frameL: 0, rooms: 0, slab: 0, pergola: 0,
  spread: 0, shop: 0, yard: 1, survey: 0, works: 0, grading: 0, tx: 2.4, tz: 0, sweep: 14, ink: 0, hour: 10.5, yaw: 32, pitch: 15, dist: 86, ty: 3.8, fw: 1, fh: 0.6, fx: 0, fy: 0, floor: 0,
};
const p = (o) => ({ ...BASE, ...o });
const AWAY = { metal: 40, deck: 38, rafters: 36, skinL: 30, skinU: 34, frameU: 34, upper: 32, frameL: 30, rooms: 28, slab: 26 };
const POSES = {
  hero: p({}),
  roof: p({ metal: 5.4, deck: 3.4, rafters: 1.4, spread: 0.6, yaw: 27, pitch: 17, dist: 82, ty: 7.6 }),
  walls: p({ metal: 34, deck: 32, rafters: 28, skinU: 1.6, out: 2.6, glass: 1.6, yaw: 36, pitch: 18, dist: 92, ty: 4.8 }),
  frame: p({ metal: 32, deck: 30, rafters: 5, out: 32, glass: 3, frameU: 2.8, upper: 1.2, yaw: 24, pitch: 13, dist: 80, ty: 6.6 }),
  rooms: p({ metal: 34, deck: 32, rafters: 28, skinU: 4, out: 32, frameU: 26, upper: 8.6, frameL: 26, pergola: 30, yaw: 22, pitch: 42, dist: 88, ty: 5 }),
  slab: p({ ...AWAY, out: 32, slab: 4.6, rooms: 26, upper: 28, yaw: 32, pitch: 21, dist: 86, ty: 1.9 }),
  ground: p({ ...AWAY, out: 32, yaw: 40, pitch: 27, dist: 84, ty: 0.2 }),
  wide: p({ metal: 17, deck: 15, rafters: 13, skinL: 3.4, skinU: 9.4, out: 4.4, glass: 1.4, frameU: 10.6, upper: 8.4, frameL: 5.6, rooms: 3.4, slab: 1.8, spread: 1.0, yaw: 34, pitch: 13, dist: 116, ty: 12.4 }),
  dusk: p({ hour: 20.5, yaw: 26, pitch: 9, dist: 76, ty: 4 }),
};
const GONE = { ...AWAY, out: 32, pergola: 30, yard: 0 };
const SERVICES = {
  residential: p({ yaw: 20, pitch: 8, dist: 72, ty: 4.1 }),
  commercial: p({ ...AWAY, pergola: 30, shop: 1, yaw: 24, pitch: 8.5, dist: 66, ty: 1.9 }),
  precon: p({ survey: 1, yard: 0, pergola: 30, sweep: -1.2, ink: 1, yaw: 30, pitch: 26, dist: 84, ty: 3 }),
  site: p({ ...GONE, frameL: 0, frameU: 0, rafters: 0, slab: 0, works: 1, yaw: 31, pitch: 12, dist: 96, ty: 6.2 }),
  grading: p({ ...GONE, grading: 1, yaw: 24, pitch: 25, dist: 76, ty: 0.4 }),
  landscape: p({ yaw: 38, pitch: 23, dist: 70, ty: 3.4, tx: 5.0, tz: 2.6 }),
};
// What each scene covers, measured on screen: width, height and centre offset as fractions of the view height.
// Phones and tablets use it to fit the whole scene into the space the text leaves free.
const FIT = {
  hero: [0.99, 0.59, -0.01, 0.05], roof: [1.01, 0.83, -0.01, 0.09], walls: [0.93, 0.57, -0.01, 0.09], frame: [1.03, 0.78, -0.02, 0.06], rooms: [0.91, 0.86, -0.01, 0.06],
  slab: [0.99, 0.52, -0.01, 0.06], ground: [1.03, 0.62, -0.01, 0.02], wide: [0.74, 0.84, 0, 0.03], dusk: [1.1, 0.59, -0.02, 0.04],
  residential: [1.13, 0.61, -0.02, 0.04], commercial: [1.26, 0.47, -0.02, 0.05], precon: [1, 0.71, -0.01, 0.05], site: [0.88, 0.59, -0.01, 0.06], grading: [1.1, 0.62, -0.02, 0.03], landscape: [1.19, 0.81, -0.03, 0.02],
};
for (const set of [POSES, SERVICES]) for (const k in set) [set[k].fw, set[k].fh, set[k].fx, set[k].fy] = FIT[k];
const CALLS = {
  roof: [['metalR', [2.4, 8.1, 3.2], 'Standing-seam metal'], ['deck', [4.3, 6.5, 5], 'Plywood deck'], ['rafters', [4.3, 6.2, 4.6], 'Rafters']],
  walls: [['skin4', [2.0, 6.7, 5.6], 'Board and batten'], ['skin10', [12.1, 2.4, 0.9], 'Cedar siding'], ['skin0', [4.1, 2.4, 5.6], 'Limestone']],
  frame: [['frameU', [2.8, 7.4, 5.5], 'Gable studs'], ['upper', [4.3, 3.4, 3.4], 'Floor joists'], ['frameL', [3.2, 3.2, 5.5], 'Window header']],
  rooms: [['upper', [3.2, 4.3, -3.6], 'Primary suite'], ['upper', [0, 4.6, 1.42], 'Gallery'], ['rooms', [2.6, 1.3, -2.8], 'Kitchen'], ['rooms', [9.4, 0.9, -0.4], 'Great room'], ['rooms', [-2.9, 1.1, 2.3], 'Study']],
  slab: [['slab', [11.8, 0.2, 1], 'Concrete slab'], ['ground', [3.6, -0.42, 4.9], 'Rebar mat']],
  residential: [['skin4', [0, 6.6, 5.6], 'Double-height entry'], ['skin8', [5.3, 3.1, 1.55], 'Great room']],
  commercial: [['shop', [1.2, 1.5, 0], 'Coffee bar'], ['shop', [10, 2.75, 7.6], 'Street seating']],
  precon: [['survey', [13.7, 0.05, 4.5], 'Floor plan'], ['survey', [2.6, 1.5, 8.75], 'Survey'], ['metalR', [2.4, 8.2, 5], 'Roofline']],
  site: [['works', [2.42, 10.95, 0.4], 'Plywood for the roof'], ['works', [-5.1, 6.6, 7.05], 'Scaffold'], ['works', [3.4, 0.4, 9.6], 'Lumber']],
  grading: [['grading', [-2.2, 3.4, 1.2], 'Cut to grade'], ['grading', [2.9, 0.1, 2.5], 'Drain run'], ['grading', [12.4, 0.12, 5.7], 'Parking lot']],
  landscape: [['pergola', [11.3, 2.8, 2.2], 'Pergola'], ['yard', [6.4, 0.6, 6.25], 'Lavender'], ['yard', [12.9, 0.4, 9.1], 'Pool terrace']],
  ground: [['pool', [10.9, 0.1, 9.8], 'Pool'], ['pergola', [11.3, 2.8, 2.2], 'Pergola'], ['ground', [2.1, -0.42, 0.2], 'Drains']],
};

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Same conditions as the stylesheet: text under the scene, or a phone held sideways.
const STACK = matchMedia('(max-width: 1100px) and (max-aspect-ratio: 1/1)'), SHORT = matchMedia('(max-height: 520px) and (min-aspect-ratio: 1/1)');
const touch = matchMedia('(pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;

/* ---------- Services (works without WebGL) ---------- */
let wake = () => {};
let service = 'residential';
const buttons = $$('#service-list button');
buttons.forEach((b) => b.addEventListener('click', () => {
  service = b.dataset.service;
  buttons.forEach((x) => x.setAttribute('aria-expanded', x === b));
  wake();
}));

try { start(); } catch (e) { console.warn('3D scene unavailable', e); $('#scene').remove(); document.documentElement.classList.add('flat'); }

function start() {
  const canvas = $('#scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const DAY = new THREE.Color('#d9e4ec'), NIGHT = new THREE.Color('#0d2350'), GOLD = new THREE.Color('#ecd9c8');
  scene.background = DAY.clone();
  const camera = new THREE.PerspectiveCamera(20, 1, 8, 520);

  /* Light: a soft-box studio for reflections, one low sun, and lamps for dusk */
  const pm = new THREE.PMREMGenerator(renderer), studio = new THREE.Scene();
  const card = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  studio.background = new THREE.Color('#9db4c6').multiplyScalar(0.75);
  card('#ffffff', 5, 0, 9, 0, 12, 12); card('#fff3df', 6, 9, 5, 6, 5, 7); card('#cfe2ff', 2.4, -9, 3, 3, 6, 8); card('#58606a', 0.5, 0, -7, 0, 20, 20);
  scene.environment = pm.fromScene(studio, 0.03).texture;

  const sun = new THREE.DirectionalLight('#fff0d8', 3.1);
  sun.position.set(-13, 24, 19); sun.target.position.set(1, 3, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 29, bottom: -18, near: 1, far: 86 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const lamps = [[2.9, 2.4, 2.6, 24], [1.6, 2.5, -2.6, 24], [8.1, 2.7, -1.4, 34], [-0.1, 5.4, 3.3, 34], [1.6, 5.5, -3.6, 18]].map(([x, y, z, i]) => {
    const l = new THREE.PointLight('#ffb766', 0, 9, 1.8); l.position.set(x, y, z); l.userData.i = i; scene.add(l); return l;
  });

  const mats = makeMaterials();
  mats.line = new THREE.LineBasicMaterial({ color: '#0b4bb8' });
  const { parts, faces, soft } = buildHouse(mats, small ? 0.35 : 1);
  const house = new THREE.Group(); scene.add(house);
  Object.values(parts).forEach((g) => house.add(g));
  faces.forEach((f, i) => { house.add(f.skin, f.win); parts['skin' + i] = f.skin; });

  /* Clip planes turn the house into its own drawing. The ground never clips. */
  const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 14), above = new THREE.Plane(new THREE.Vector3(0, 1, 0), -14);
  const cut = new THREE.MeshBasicMaterial({ color: '#0b4bb8', side: THREE.BackSide, clippingPlanes: [below] }), caps = [];
  const clipped = new Map();
  // Interior lamps cast no shadows, so keep their light off the outside of the shell.
  const sealed = new Set([mats.board, mats.cedar, mats.cobalt, mats.limestone]);
  const seal = (m) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 1 )')); }; m.customProgramCacheKey = () => 'sealed'; };
  const open = new Set(['ground', 'yard', 'pool', 'shop', 'pergola', 'survey', 'works', 'grading'].map((k) => parts[k])); // never cut
  house.traverse((o) => {
    if (!o.material) return;
    let q = o; while (q.parent !== house) q = q.parent;
    if (open.has(q)) return;
    if (!clipped.has(o.material)) { const c = o.material.clone(); c.clippingPlanes = [o.userData.line ? above : below]; c.clipShadows = true; if (sealed.has(o.material)) seal(c); clipped.set(o.material, c); }
    const raw = o.material;
    o.material = clipped.get(raw);
    // Seeing the back of a surface means looking into a cut: fill it, like the solid walls on a plan.
    if (!o.userData.line && raw !== mats.glass) caps.push([o.parent, new THREE.Mesh(o.geometry, cut)]);
  });
  for (const [g, m] of caps) g.add(m);
  const lines = []; house.traverse((o) => { if (o.userData.line) lines.push(o); });
  const glassMats = [mats.glass, clipped.get(mats.glass)];

  const shade = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ color: '#17325c', opacity: 0.2 }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = -2.6; shade.receiveShadow = true; scene.add(shade);

  /* Post */
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));
  const ao = new N8AOPostPass(scene, camera, 100, 100);
  Object.assign(ao.configuration, { aoRadius: 1.5, distanceFalloff: 1, intensity: 2.6, halfRes: true, depthAwareUpsampling: true, gammaCorrection: false });
  ao.configuration.color = new THREE.Color('#0c1b33');
  ao.setQualityMode(small ? 'Performance' : 'Medium');
  composer.addPass(ao);
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, intensity: 0, radius: 0.7 });
  composer.addPass(new EffectPass(camera, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new SMAAEffect()));

  /* ---------- State ---------- */
  const keys = Object.keys(BASE);
  const cur = reduced || scrollY > innerHeight * 0.5 ? { ...POSES.hero } : { ...POSES.wide, yaw: 62, dist: 92 };
  const target = { ...POSES.hero };
  const secs = $$('[data-pose]').map((el) => ({ el, pose: el.dataset.pose, copy: $('.copy', el) }));
  const solid = $('.solid'), top = $('.top');
  let first = true, scale = 1, sized = '', marks = [], W = 0, H = 0, solidTop = 0, solidBot = 0;

  // Where a section's text sits best: centred on desktop, at the bottom edge on phones.
  const restAt = (s) => (!STACK.matches ? s.y0 + s.h / 2 - H / 2 : s.y0 + s.h - H);

  function measure() {
    // A phone's address bar sliding away is not a resize; reacting to it would make the scene jump.
    if (!touch || W !== innerWidth || Math.abs(H - innerHeight) > 130) { W = innerWidth; H = innerHeight; }
    for (const s of secs) { const r = s.el.getBoundingClientRect(); s.y0 = r.top + scrollY; s.h = r.height; }
    // Each pose holds while its section sits centred, then blends to the next.
    const max = document.documentElement.scrollHeight - H;
    marks = secs.map((s) => ({ ...s, at: Math.min(max, Math.max(0, restAt(s))) }));
    marks[0].at = 0;
    for (const m of marks) { const t = m.copy.getBoundingClientRect().top; m.floor = getComputedStyle(m.copy).position === 'fixed' ? t : t + scrollY - m.at; } // where the text starts
    const r = solid.getBoundingClientRect(); solidTop = r.top + scrollY; solidBot = r.bottom + scrollY;
    if (first) cur.floor = marks[0].floor;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const size = [cw, ch, Math.min(devicePixelRatio, 1.75) * scale].join();
    if (size !== sized) { sized = size; renderer.setPixelRatio(+size.split(',')[2]); renderer.setSize(cw, ch, false); composer.setSize(cw, ch, false); }
    camera.aspect = cw / ch;
    wake();
  }
  const poseOf = (n) => (n === 'service' ? SERVICES[service] : POSES[n]);

  let active = '';
  function readScroll() {
    if (import.meta.env.DEV && window.__force) { Object.assign(target, BASE, window.__force); return; }
    const y = scrollY; let i = 0;
    while (i < marks.length - 2 && y > marks[i + 1].at) i++;
    const a = marks[i], b = marks[i + 1];
    let t = Math.min(1, Math.max(0, (y - a.at) / Math.max(1, b.at - a.at)));
    const raw = t;
    const hold = b.pose === 'dusk' || i === 0 ? 0 : 0.16;
    t = Math.min(1, Math.max(0, (t - hold) / (1 - 2 * hold)));
    t = t * t * (3 - 2 * t);
    const A = poseOf(a.pose), B = poseOf(b.pose);
    for (const k of keys) target[k] = A[k] + (B[k] - A[k]) * t;
    target.floor = a.floor + (b.floor - a.floor) * t;
    // Behind the solid section, jump straight to dusk so the contact view is ready.
    if (y > solidTop) Object.assign(target, POSES.dusk, { floor: marks.at(-1).floor });
    active = (t < 0.5 ? a : b).pose;
    for (const s of secs) {
      s.el.classList.toggle('on', s.pose === active);
      if (STACK.matches) { // text is pinned under the scene; one block fades out before the next fades in
        const o = s.pose === 'dusk' ? 1 : y > solidTop ? 0 : s.pose === a.pose ? (b.pose === 'dusk' ? 1 : 1 - (raw - 0.16) / 0.14) : s.pose === b.pose ? (raw - 0.7) / 0.14 : 0;
        s.copy.style.opacity = Math.min(1, Math.max(0, o)); s.copy.classList.toggle('live', o > 0.5);
      } else s.copy.style.opacity = s.el.classList.contains('step') ? Math.min(1, Math.max(0, 1.7 - (Math.abs(restAt(s) - y) / (H * 0.62)) * 1.7)) : '';
    }
    top.classList.toggle('on-dark', y > solidBot - 60);
    top.classList.toggle('away', y > solidTop - 80 && y < solidBot - 60);
  }

  /* Drag to look around; it eases back when released */
  const look = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, tpx: 0, tpy: 0, down: false };
  const interactive = (e) => e.target.closest('a, button, input, dialog, .solid');
  addEventListener('pointerdown', (e) => { if (e.button || interactive(e)) return; look.down = true; look.sx = e.clientX; look.sy = e.clientY; look.ox = look.tx; look.oy = look.ty; document.body.style.cursor = 'grabbing'; if (e.pointerType !== 'touch') e.preventDefault(); });
  addEventListener('pointermove', (e) => {
    const finger = e.pointerType === 'touch'; // sideways swipes turn the house, vertical ones scroll
    if (finger && !look.down) return;
    if (look.down) { look.tx = look.ox - (e.clientX - look.sx) * (finger ? 0.45 : 0.28); if (!finger) look.ty = Math.max(-14, Math.min(34, look.oy + (e.clientY - look.sy) * 0.14)); }
    else if (!reduced) { look.tpx = (e.clientX / W - 0.5) * -5; look.tpy = (e.clientY / H - 0.5) * 3; }
    wake();
  });
  const release = () => { if (!look.down) return; look.down = false; document.body.style.cursor = ''; look.tx = look.ty = 0; wake(); };
  addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', release);

  /* Callouts */
  const box = $('#callouts'), calls = [];
  for (const [pose, list] of Object.entries(CALLS)) for (const [part, at, text] of list) {
    const el = document.createElement('div'); el.className = 'call'; el.innerHTML = '<i></i><b></b>'; el.lastChild.textContent = text; box.append(el);
    calls.push({ pose, part: parts[part], at: new THREE.Vector3(...at), el });
  }

  const v = new THREE.Vector3();
  function apply() {
    const c = cur, P = parts;
    P.metalL.position.set(-c.spread, c.metal, 0); P.metalR.position.set(c.spread, c.metal, 0);
    P.chimney.position.set(-c.spread * 1.6, c.metal * 1.03, 0);
    P.deck.position.y = c.deck; P.rafters.position.y = c.rafters;
    P.frameU.position.y = c.frameU; P.upper.position.y = c.upper; P.frameL.position.y = c.frameL;
    P.rooms.position.y = c.rooms; P.slab.position.y = c.slab; P.pergola.position.y = c.pergola;
    for (const f of faces) {
      const y = f.level ? c.skinU : c.skinL;
      f.skin.position.copy(f.dir).multiplyScalar(c.out).setY(y);
      f.win.position.copy(f.dir).multiplyScalar(c.out + c.glass).setY(y);
      f.skin.visible = f.win.visible = c.out < 30;
    }
    for (const k of ['metalL', 'metalR', 'chimney', 'deck', 'rafters', 'frameU', 'upper', 'frameL', 'rooms', 'slab', 'pergola']) P[k].visible = P[k].position.y < 25;
    for (const k of ['shop', 'yard', 'survey', 'works', 'grading']) { P[k].visible = c[k] > 0.004; P[k].scale.y = Math.max(0.004, c[k]); }
    P.yard.position.y = -0.1 * (1 - c.yard);
    const wet = Math.min(c.yard, 1 - c.shop); P.pool.visible = wet > 0.004; P.pool.scale.y = Math.max(0.004, wet); P.pool.position.y = -0.1 * (1 - wet);
    below.constant = c.sweep > 13.9 ? 200 : c.sweep; above.constant = -c.sweep;
    for (const l of lines) l.visible = c.ink > 0.5;
    for (const [, m] of caps) m.visible = c.sweep < 13.9;

    const n = THREE.MathUtils.smoothstep(c.hour, 18, 20.2), low = THREE.MathUtils.smoothstep(Math.abs(c.hour - 12.4), 3.4, 6.2);
    scene.background.lerpColors(DAY, GOLD, low * 0.85).lerp(NIGHT, n);
    const u = (c.hour - 10.5) / 9;
    sun.position.set(-13 + 34 * u, Math.max(6, 24 * Math.cos(u * 1.3)), 19 - 4 * u);
    sun.intensity = 3.1 - 2.55 * n; sun.color.set('#fff0d8').lerp(v2.set('#ffb067'), low).lerp(v2.set('#7fa6ff'), n);
    cut.color.set('#0b4bb8').lerp(v2.set('#5b8fe8'), n);
    scene.environmentIntensity = 0.62 - 0.46 * n;
    lamps.forEach((l, i) => { l.intensity = l.userData.i * Math.max(n, i < 3 ? 0.5 * c.shop * c.shop : 0); }); // the shop has its lights on by day
    for (const g of glassMats) g.emissiveIntensity = 0.55 * n;
    bloom.intensity = 0.9 * n; shade.material.opacity = 0.2 - 0.15 * low;

    const yaw = THREE.MathUtils.degToRad(c.yaw + look.x + look.px), pitch = THREE.MathUtils.degToRad(Math.min(80, Math.max(3, c.pitch + look.y + look.py)));
    const cw = canvas.clientWidth, ch = canvas.clientHeight, fit = STACK.matches || SHORT.matches;
    let d = c.dist * Math.max(1, 1.62 / camera.aspect), ox = -cw * 0.2, oy = 0;
    if (fit) { // place the scene in the free part of the screen, whole
      const [x0, x1, y0, y1] = STACK.matches ? [W * 0.02, W * 0.98, 88, Math.max(200, c.floor - 16)] : [W * 0.45, W * 0.99, 10, H - 10];
      const k = Math.min((x1 - x0) / c.fw, (y1 - y0) / c.fh); // pixels per unit of FIT
      d = (c.dist * ch) / k; ox = cw / 2 + c.fx * k - (x0 + x1) / 2; oy = ch / 2 + c.fy * k - (y0 + y1) / 2;
    }
    v.set(c.tx, c.ty, c.tz);
    camera.position.set(v.x + Math.sin(yaw) * Math.cos(pitch) * d, v.y + Math.sin(pitch) * d, v.z + Math.cos(yaw) * Math.cos(pitch) * d);
    camera.lookAt(v);
    camera.setViewOffset(cw, ch, ox, oy, cw, ch);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();

    const shown = active === 'service' ? service : active, settled = Math.abs(cur.ty - target.ty) < 1.2 && Math.abs(cur.dist - target.dist) < 3 && Math.abs(cur.yaw - target.yaw) < 3;
    for (const q of calls) {
      const on = q.pose === shown && settled && !fit;
      q.el.classList.toggle('on', on);
      if (q.pose !== shown) continue;
      v.copy(q.at).add(q.part.position).project(camera);
      q.el.style.transform = `translate(${((v.x + 1) / 2) * cw}px, ${((1 - v.y) / 2) * ch}px)`;
    }
  }
  const v2 = new THREE.Color();

  /* ---------- Loop: only draws while something is moving ---------- */
  let raf = 0, last = 0, slow = 0;
  const intro = performance.now();
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    readScroll();
    const hidden = scrollY > solidTop && scrollY + H < solidBot;
    const rate = reduced ? 1e3 : now - intro < 2600 && scrollY < 40 ? 2.6 : 9;
    let move = 0;
    for (const k of keys) { const d = target[k] - cur[k]; cur[k] += d * (1 - Math.exp(-rate * dt)); if (Math.abs(d) < 1e-3) cur[k] = target[k]; else move = Math.max(move, Math.abs(d)); }
    let turn = 0;
    for (const [a, b, r] of [['x', 'tx', look.down ? 18 : 5], ['y', 'ty', look.down ? 18 : 5], ['px', 'tpx', 4], ['py', 'tpy', 4]]) { const d = look[b] - look[a]; look[a] += d * (1 - Math.exp(-r * dt)); turn = Math.max(turn, Math.abs(d)); }
    if (!hidden) {
      apply();
      if (move > 0 || first) renderer.shadowMap.needsUpdate = true;
      first = false;
      composer.render(dt);
      // Drop resolution once if this machine can't keep up.
      if (dt > 0.026) slow++; else slow = Math.max(0, slow - 0.5);
      if (slow > 40 && scale > 0.6) { scale -= 0.2; slow = 0; measure(); }
    }
    if (move > 0 || turn > 0.004) wake();
  }
  wake = () => { if (!raf) { if (performance.now() - last > 100) last = performance.now() - 16; raf = requestAnimationFrame(frame); } };
  addEventListener('scroll', wake, { passive: true });
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(measure, 60); }).observe(document.body);
  addEventListener('resize', measure);
  measure();
  if (import.meta.env.DEV) window.__f = { POSES, SERVICES, cur, target, renderer, parts, marks: () => marks };
}
