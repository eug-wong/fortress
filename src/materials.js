// The Materials page: pick a sample from the rail and the house puts it on.
import * as THREE from 'three';
import { makeStage } from './stage.js';
import { makeMaterials } from './kit.js';
import { buildHouse } from './house.js';
import { CATEGORIES } from './finishes.js';

const $ = (s) => document.querySelector(s), cats = $('#cats'), rail = $('#rail');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
const STACK = matchMedia('(max-width: 1100px) and (max-aspect-ratio: 1/1)');

/* ---------- Choices, kept in the address so a look can be shared ---------- */
const saved = new URLSearchParams(location.hash.slice(1));
const find = (c, k) => c.options.find((o) => o.key === k);
const picks = Object.fromEntries(CATEGORIES.map((c) => [c.key, find(c, saved.get(c.key)) || c.options[0]]));
let open = CATEGORIES[0], house = null;

const mats = makeMaterials(), own = {};
for (const c of CATEGORIES) for (const o of c.options) for (const k in o.set) own[k] ??= { ...pickOf(mats[k]) };
function pickOf(m) { return { color: '#' + m.color.getHexString(), map: m.map, roughness: m.roughness, metalness: m.metalness, bumpMap: m.bumpMap }; }
function wear(o) {
  for (const [k, v] of Object.entries(o.set)) {
    const m = mats[k]; if (v === null) { m.visible = false; continue; }
    const f = v === 'own' ? own[k] : v, map = (typeof f.map === 'function' ? f.map() : f.map) || null;
    m.visible = true; m.color.set(f.color || '#ffffff'); m.map = map; m.roughness = f.roughness ?? 0.8; m.metalness = f.metalness ?? 0; m.bumpMap = f.stucco || v === 'own' ? own[k].bumpMap : null; m.needsUpdate = true;
  }
}

/* ---------- Samples ---------- */
function sample(o) {
  const c = document.createElement('canvas'), w = (c.width = 252), h = (c.height = 300), g = c.getContext('2d');
  const [k, v] = Object.entries(o.set).find(([, v]) => v), f = v === 'own' ? own[k] : v, map = typeof f.map === 'function' ? f.map() : f.map;
  if (map) { const s = map.image.width, a = s * (s > 600 ? 0.5 : 0.62); g.drawImage(map.image, 0, 0, a * (w / h), a, 0, 0, w, h); } else { g.fillStyle = f.color; g.fillRect(0, 0, w, h); }
  if (o.look) for (let x = 42; x < w; x += 84) { const t = o.look === 'seam' ? 7 : 16; g.fillStyle = '#ffffff40'; g.fillRect(x - t, 0, t, h); g.fillStyle = '#00000045'; g.fillRect(x, 0, o.look === 'seam' ? 7 : 4, h); }
  const shine = g.createLinearGradient(0, 0, w, h); shine.addColorStop(0, `rgba(255,255,255,${f.metalness > 0.2 ? 0.34 : 0.12})`); shine.addColorStop(0.55, 'rgba(255,255,255,0)'); shine.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = shine; g.fillRect(0, 0, w, h);
  return c;
}

function drawCats() {
  if (!cats.children.length) for (const c of CATEGORIES) {
    if (c === CATEGORIES[0] || c.inside && !CATEGORIES[CATEGORIES.indexOf(c) - 1].inside) { const h = document.createElement('h2'); h.textContent = c.inside ? 'Inside' : 'Outside'; cats.append(h); }
    const b = document.createElement('button'); b.type = 'button'; b.dataset.key = c.key; b.append(c.name, document.createElement('span')); b.onclick = () => choose(c); cats.append(b);
  }
  for (const c of CATEGORIES) { const b = cats.querySelector(`[data-key=${c.key}]`); b.setAttribute('aria-pressed', c === open); b.lastChild.textContent = picks[c.key].name; }
  const changed = CATEGORIES.filter((c) => picks[c.key] !== c.options[0]);
  history.replaceState(null, '', changed.length ? '#' + changed.map((c) => `${c.key}=${picks[c.key].key}`).join('&') : location.pathname);
  $('#reset').hidden = !changed.length;
  const body = `Hi,\n\nHere are the materials I like:\n\n${CATEGORIES.map((c) => `${c.name}: ${picks[c.key].name} (${picks[c.key].line.toLowerCase()})`).join('\n')}\n\nSee them on the house: ${location.href}\n`;
  $('#send').href = `mailto:contact@fortressdevelopmentinc.com?subject=${encodeURIComponent('Materials for my project')}&body=${encodeURIComponent(body)}`;
}
function drawRail() {
  const line = document.createElement('i'); rail.setAttribute('aria-label', open.name);
  rail.replaceChildren(line, ...open.options.map((o, i) => {
    const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('small'); n.textContent = o.name; s.textContent = o.line;
    b.type = 'button'; b.className = 'hang'; b.style.setProperty('--i', i); b.setAttribute('role', 'radio'); b.append(sample(o), n, s); b.onclick = () => pick(o); return b;
  }));
  rail.scrollLeft = 0; rail.classList.remove('new'); void rail.offsetWidth; rail.classList.add('new');
  mark(); line.style.width = Math.max(rail.scrollWidth, rail.clientWidth) + 'px';
  const on = rail.querySelector('[aria-checked=true]'); rail.scrollLeft = on.offsetLeft + on.offsetWidth + 40 > rail.clientWidth ? on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2 : 0;
}
function mark() { [...rail.querySelectorAll('.hang')].forEach((b, i) => { const on = open.options[i] === picks[open.key]; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); }
function choose(c) { open = c; drawCats(); drawRail(); cats.querySelector(`[data-key=${c.key}]`).scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' }); house?.look(c); }
function pick(o) {
  if (o === picks[open.key]) return;
  picks[open.key] = o; drawCats(); mark(); if (house) house.dress(open, o); else wear(o);
  const b = rail.querySelector('[aria-checked=true]'); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
}
rail.addEventListener('keydown', (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault();
  const n = open.options.length, i = open.options.indexOf(picks[open.key]); pick(open.options[(i + d + n) % n]); rail.querySelector('[aria-checked=true]').focus({ preventScroll: true });
});
$('#reset').onclick = () => { for (const c of CATEGORIES) { picks[c.key] = c.options[0]; wear(c.options[0]); } drawCats(); mark(); house?.redraw(); $('#send').focus(); };

/* The boards swing a little as the rail is pulled along */
let sx = 0, swing = 0, sv = 0, sf = 0;
const sway = () => { const d = rail.scrollLeft - sx; sx = rail.scrollLeft; sv += (-swing * 0.09 + d * 0.035) - sv * 0.12; swing = Math.max(-9, Math.min(9, swing + sv)); rail.style.setProperty('--swing', swing.toFixed(2)); sf = Math.abs(swing) + Math.abs(sv) > 0.02 || d ? requestAnimationFrame(sway) : 0; };
if (!reduced) rail.addEventListener('scroll', () => { if (!sf) { sx = rail.scrollLeft - Math.sign(rail.scrollLeft - sx) * 4; sf = requestAnimationFrame(sway); } }, { passive: true });
rail.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && rail.scrollWidth > rail.clientWidth) { rail.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

addEventListener('hashchange', () => location.reload());
for (const c of CATEGORIES) wear(picks[c.key]);
drawCats(); drawRail();
try { house = start(); } catch (e) { console.warn('3D scene unavailable', e); document.documentElement.classList.add('flat'); }

function start() {
  const canvas = $('#scene'), { renderer, scene, camera, composer } = makeStage(canvas, small);
  const { parts: P, faces } = buildHouse(mats, small ? 0.35 : 1), root = new THREE.Group(); scene.add(root);
  for (const k of ['survey', 'works', 'grading', 'shop']) delete P[k];
  Object.values(P).forEach((g) => root.add(g)); faces.forEach((f) => root.add(f.skin, f.win));
  root.traverse((o) => { if (o.userData.line) o.visible = false; });

  const flat = (c) => ({ yaw: c.view.yaw, pitch: c.view.pitch, dist: c.view.dist, x: c.view.at[0], y: c.view.at[1], z: c.view.at[2], in: c.inside ? 1 : 0 });
  const cur = { ...flat(open), dist: flat(open).dist * 1.25, yaw: flat(open).yaw + 26 }, to = flat(open), turn = { x: 0, y: 0, tx: 0, ty: 0 };
  let pulse = null, dirty = true, raf = 0, last = 0, sized = '';

  // Layers leave from the top down on the way in, and settle back the same way out.
  const lift = (delay) => { const t = Math.min(1, Math.max(0, (cur.in * 1.5 - delay) / 0.9)); return t * t * (3 - 2 * t) * 34; };
  function apply() {
    const k = pulse ? Math.sin(Math.PI * pulse.t) : 0, m = pulse?.kind, up = m === 'roof' ? k * 0.7 : 0;
    P.metalL.position.set(-up * 0.3, lift(0) + up, 0); P.metalR.position.set(up * 0.3, lift(0) + up, 0); P.chimney.position.y = lift(0);
    P.deck.position.y = lift(0.06); P.rafters.position.y = lift(0.12); P.frameU.position.y = P.upper.position.y = lift(0.2); P.frameL.position.y = P.pergola.position.y = lift(0.34);
    faces.forEach((f, i) => {
      const y = lift(f.level ? 0.2 : 0.34), on = m === 'windows' ? 0 : (m === 'upper' && f.level) || (m === 'wing' && i > 7) || (m === 'lower' && i < 4) ? k * 0.45 : 0;
      f.skin.position.copy(f.dir).multiplyScalar(on).setY(y); f.win.position.copy(f.dir).multiplyScalar(on + (m === 'windows' ? k * 0.45 : 0)).setY(y); f.skin.visible = f.win.visible = y < 27;
    });
    for (const n of ['metalL', 'metalR', 'chimney', 'deck', 'rafters', 'frameU', 'upper', 'frameL', 'pergola']) P[n].visible = P[n].position.y < 27;

    // Fit the view into the space above the rail and beside the list.
    const cw = canvas.clientWidth, ch = canvas.clientHeight, r = rail.getBoundingClientRect(), x0 = STACK.matches ? 0 : r.left, y0 = $('.top').offsetHeight - (STACK.matches ? 26 : 0), y1 = (STACK.matches ? cats.getBoundingClientRect().top : r.top) - 4;
    const h = Math.min(y1 - y0, (cw - x0) / 1.42), d = (cur.dist * ch) / Math.max(120, h) * 0.86;
    const yaw = THREE.MathUtils.degToRad(cur.yaw + turn.x), pitch = THREE.MathUtils.degToRad(Math.min(82, Math.max(3, cur.pitch + turn.y))), c = new THREE.Vector3(cur.x, cur.y, cur.z);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(c); camera.lookAt(c);
    camera.setViewOffset(cw, ch, (cw - (x0 + cw)) / 2, (ch - (y0 + y1)) / 2, cw, ch); camera.updateProjectionMatrix();
  }
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; let move = 0, shift = 0;
    for (const k in to) { const d = to[k] - cur[k]; cur[k] += d * (1 - Math.exp(-(reduced ? 1e3 : k === 'in' ? 4.2 : 5.5) * dt)); if (Math.abs(d) < 1e-3) cur[k] = to[k]; else { move = 1; if (k === 'in') shift = 1; } }
    for (const [a, b] of [['x', 'tx'], ['y', 'ty']]) { const d = turn[b] - turn[a]; turn[a] += d * (1 - Math.exp(-14 * dt)); if (Math.abs(d) > 0.01) move = 1; }
    if (pulse) { pulse.t += dt / 0.46; if (!pulse.done && pulse.t >= 0.45) { wear(pulse.o); pulse.done = true; } if (pulse.t >= 1) pulse = null; move = shift = 1; }
    apply(); if (shift || dirty) renderer.shadowMap.needsUpdate = true; dirty = false; composer.render(dt); if (move) wake();
  }
  const wake = () => { if (!raf) { if (performance.now() - last > 100) last = performance.now() - 16; raf = requestAnimationFrame(frame); } };
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, k = [w, h, Math.min(devicePixelRatio, 1.75)].join(); if (k === sized) return wake(); sized = k;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(w, h, false); composer.setSize(w, h, false); camera.aspect = w / h; dirty = true; wake();
  };
  addEventListener('resize', fit); document.fonts?.ready.then(fit); fit();
  let grab = null;
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; grab = [e.clientX, e.clientY, turn.tx, turn.ty]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!grab) return; turn.tx = grab[2] - (e.clientX - grab[0]) * (e.pointerType === 'touch' ? 0.5 : 0.32); turn.ty = Math.max(-cur.pitch + 4, Math.min(60 - cur.pitch, grab[3] + (e.clientY - grab[1]) * 0.2)); wake(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null; });
  if (import.meta.env.DEV) window.__m = { cur, to, CATEGORIES, choose, pick };
  return {
    look(c) { Object.assign(to, flat(c)); turn.tx = 0; turn.ty = 0; turn.x = ((turn.x + 180) % 360 + 360) % 360 - 180; wake(); },
    dress(c, o) { if (pulse && !pulse.done) wear(pulse.o); if (c.moves && !reduced) pulse = { kind: c.moves, o, t: 0 }; else { wear(o); dirty = true; } wake(); },
    redraw() { pulse = null; dirty = true; wake(); },
  };
}
