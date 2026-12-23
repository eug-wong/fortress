// The configurator: start from a look or change one part at a time, and the house wears it.
import * as THREE from 'three';
import { makeStage } from './stage.js';
import { makeMaterials } from './kit.js';
import { buildHouse } from './house.js';
import { AREAS, CATEGORIES, LOOKS, HOME } from './finishes.js';

const $ = (s) => document.querySelector(s), el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt) e.textContent = txt; return e; };
const parts = $('#parts'), rail = $('#rail'), spec = $('#spec');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
const glide = { block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' };

/* ---------- Choices, kept in the address so a house can be shared ---------- */
const saved = new URLSearchParams(location.hash.slice(1)), start0 = LOOKS[0].picks;
const find = (c, k) => c.options.find((o) => o.key === k), first = (c) => find(c, start0[c.key][0]);
const picks = Object.fromEntries(CATEGORIES.map((c) => [c.key, find(c, saved.get(c.key)) || first(c)]));
let area = AREAS[0], part = null, house = null;
const seen = {}; // the last part opened in each area
const lookOn = () => LOOKS.find((l) => CATEGORIES.every((c) => picks[c.key].key === l.picks[c.key][0]));

/* ---------- Materials ---------- */
const mats = makeMaterials();
const base = Object.fromEntries(['cedar', 'limestone', 'oak', 'walnut'].map((k) => [k, { map: mats[k].map }])); base.paverMap = mats.paver.map;
for (const z of ['up', 'low', 'wing']) for (const k of ['Wall', 'Board', 'Batten']) mats[z + k] = mats.plaster.clone();
mats.floorTile = mats.oak.clone();
const bump = mats.plaster.bumpMap, mapOf = (f) => (typeof f.map === 'function' ? f.map(base) : f.map) || null;
function wear(o) {
  for (const [k, f] of Object.entries(o.set)) {
    const m = mats[k]; if (!f) { m.visible = false; continue; }
    const map = mapOf(f), b = f.stucco ? bump : null, fresh = !m.map !== !map || !m.bumpMap !== !b;
    m.visible = true; m.color.set(f.color || '#ffffff'); m.map = map; m.roughness = f.roughness ?? 0.8; m.metalness = f.metalness ?? 0; m.bumpMap = b; if (fresh) m.needsUpdate = true;
  }
}

/* ---------- Samples ---------- */
function fill(g, o, x, y, w, h, metres = 0.75) {
  const f = o.m, map = mapOf(f);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (map) {
    const s = map.image.width, a = (s * metres) / 1.6;
    if (o.look === 'board') { g.save(); g.translate(x + w, y); g.rotate(Math.PI / 2); g.drawImage(map.image, 0, 0, a, a * (w / h), 0, 0, h, w); g.restore(); } else g.drawImage(map.image, 0, 0, a, a * (h / w), x, y, w, h);
    if (f.color) { g.globalCompositeOperation = 'multiply'; g.fillStyle = f.color; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; }
  } else { g.fillStyle = f.color; g.fillRect(x, y, w, h); }
  const n = { seam: 4, batten: 3, board: 5 }[o.look]; if (n) for (let i = 1; i < n; i++) { const q = x + (w * i) / n, t = { seam: 0.02, batten: 0.05, board: 0.008 }[o.look] * w; g.fillStyle = '#ffffff45'; if (o.look !== 'board') g.fillRect(q - t, y, t, h); g.fillStyle = '#00000050'; g.fillRect(q, y, Math.max(2, t * 0.5), h); }
  if (f.tile) { g.globalAlpha = 0.35; g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); for (let u = 0; u <= w; u += 8) g.lineTo(x + u, y + (i + 0.5) * (h / 7) + Math.sin(u / 17 + i * 2) * 6); g.stroke(); } g.globalAlpha = 1; }
  g.restore();
}
function sheen(g, w, h, k) { const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, `rgba(255,255,255,${k})`); s.addColorStop(0.55, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
function sample(c, o, w = 208, h = 208) { c.width = w; c.height = h; const g = c.getContext('2d'); fill(g, o, 0, 0, w, h); sheen(g, w, h, o.m.metalness > 0.2 ? 0.36 : 0.12); }
// A look is drawn as a little elevation of the house in its own materials.
function facade(c, look) {
  const w = (c.width = 360), h = (c.height = 250), g = c.getContext('2d'), o = (k) => find(CATEGORIES.find((q) => q.key === k), look.picks[k][0]);
  const shape = (pts, k, m) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); g.save(); g.beginPath(); pts.forEach((p) => g.lineTo(...p)); g.clip(); fill(g, o(k), x, y, Math.max(...xs) - x, Math.max(...ys) - y, m); g.restore(); };
  g.fillStyle = '#d9e4ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#8fa36f'; g.fillRect(0, 222, w, 28);
  shape([[62, 40], [88, 40], [88, 110], [62, 110]], 'chimney', 0.7); shape([[205, 150], [335, 150], [335, 222], [205, 222]], 'wing', 1.8); shape([[196, 152], [212, 112], [330, 112], [346, 152]], 'roof', 2.2);
  shape([[45, 222], [45, 150], [205, 150], [205, 222]], 'lower', 2.2); shape([[45, 150], [45, 105], [125, 38], [205, 105], [205, 150]], 'upper', 2.2);
  shape([[28, 118], [125, 34], [125, 18], [20, 109]], 'roof', 1.6); shape([[222, 118], [125, 34], [125, 18], [230, 109]], 'roof', 1.6);
  const win = (x, y, a, b) => { shape([[x - 4, y - 4], [x + a + 4, y - 4], [x + a + 4, y + b + 4], [x - 4, y + b + 4]], 'trim', 1); g.fillStyle = '#b9cfdc'; g.fillRect(x, y, a, b); };
  win(104, 80, 42, 58); win(60, 116, 22, 26); win(168, 116, 22, 26); win(58, 168, 34, 42); win(158, 168, 34, 42); win(222, 164, 98, 54); shape([[111, 164], [139, 164], [139, 222], [111, 222]], 'door', 0.8); sheen(g, w, h, 0.08);
}
// Boards are painted a few at a time so opening a long rail never stutters.
let queue = [], painting = 0;
const paintNext = () => { painting = 0; const t = performance.now(); while (queue.length && performance.now() - t < 7) queue.shift()(); if (queue.length) painting = requestAnimationFrame(paintNext); };
const later = (f, now) => { if (now) f(); else queue.push(f); if (!painting) painting = requestAnimationFrame(paintNext); };

/* ---------- What goes with what: finishes that share a look with the rest of your picks ---------- */
function fits(c) {
  const score = (o) => LOOKS.reduce((best, l) => { if (!l.picks[c.key].includes(o.key)) return best; let s = 0; for (const q of CATEGORIES) if (q !== c && l.picks[q.key].includes(picks[q.key].key)) s += (q.area === c.area ? 3 : 1) / l.picks[q.key].length; return Math.max(best, s); }, 0);
  return new Set(c.options.filter((o) => o !== picks[c.key]).map((o) => [o, score(o)]).filter(([, s]) => s > 3).sort((a, b) => b[1] - a[1]).slice(0, Math.min(4, Math.ceil(c.options.length / 3))).map(([o]) => o));
}

/* ---------- The dock ---------- */
const areaBtn = AREAS.map((a) => { const b = el('button', '', a.name); b.type = 'button'; b.onclick = () => openArea(a); $('#areas').append(b); return b; });
function openArea(a) { area = a; part = a.items ? seen[a.key] || a.items[0] : null; show(); }
function openPart(c) { area = c.area; part = seen[c.area.key] = c; show(); }
function show() {
  areaBtn.forEach((b, i) => b.setAttribute('aria-pressed', AREAS[i] === area)); document.body.classList.toggle('looking', !part);
  parts.replaceChildren(...(area.items || []).map((c) => { const b = el('button', '', c.name); b.type = 'button'; b.setAttribute('aria-pressed', c === part); b.onclick = () => openPart(c); return b; }));
  if (!part) parts.append(el('p', '', 'Whole houses, inside and out')); 
  parts.querySelector('[aria-pressed=true]')?.scrollIntoView({ ...glide, behavior: 'auto' }); areaBtn[AREAS.indexOf(area)].scrollIntoView({ ...glide, behavior: 'auto' });
  drawRail(); house?.look(part);
}
let boards = [];
function drawRail() {
  queue = []; const line = el('i'), kids = [line], tags = part && new Set(part.options.map((o) => o.family)).size > 1; let fam; boards = [];
  rail.setAttribute('aria-label', part ? part.name : 'Looks');
  (part ? part.options : LOOKS).forEach((o, i) => {
    if (tags && o.family !== fam) kids.push(el('span', 'tag', (fam = o.family)));
    const b = el('button', part ? 'hang' : 'hang look'), c = el('canvas'); b.type = 'button'; b.style.setProperty('--i', i); b.setAttribute('role', 'radio'); b.append(c, el('b', '', o.name)); b.onclick = () => (part ? pick(o) : wearLook(o));
    later(() => (part ? sample(c, o) : facade(c, o)), part && o === picks[part.key]); boards.push([b, o]); kids.push(b);
  });
  rail.replaceChildren(...kids); rail.classList.remove('new'); void rail.offsetWidth; rail.classList.add('new'); line.style.width = Math.max(rail.scrollWidth, rail.clientWidth) + 'px';
  mark(); const sel = rail.querySelector('[aria-checked=true]'); rail.scrollLeft = sel && sel.offsetLeft + sel.offsetWidth + 40 > rail.clientWidth ? sel.offsetLeft - (rail.clientWidth - sel.offsetWidth) / 2 : 0;
}
function mark() {
  const now = part ? picks[part.key] : lookOn(), good = part ? fits(part) : new Set();
  boards.forEach(([b, o], i) => { const sel = o === now; b.setAttribute('aria-checked', sel); b.tabIndex = sel || (!now && !i) ? 0 : -1; b.classList.toggle('fits', good.has(o)); b.title = good.has(o) ? 'Goes well with the rest of your picks' : ''; });
  const name = el('b', '', now ? now.name : 'Your own mix'); $('#now').replaceChildren(name, part ? (now.family ? `, ${now.family.toLowerCase()}` : '') : now ? `, ${now.line.toLowerCase()}` : ', made by you');
  const tip = $('#tip'); tip.className = good.size ? 'pairs' : ''; tip.replaceChildren(...(good.size ? [el('i'), el('span', '', 'Goes well with the rest of your picks')] : part ? [] : ['Drag to turn. Tap any part of the house to change it.']));
  const diff = CATEGORIES.filter((c) => picks[c.key] !== first(c)); history.replaceState(null, '', diff.length ? '#' + diff.map((c) => `${c.key}=${picks[c.key].key}`).join('&') : location.pathname);
}
const bring = () => rail.querySelector('[aria-checked=true]')?.scrollIntoView(glide);
function pick(o) { if (o === picks[part.key]) return; picks[part.key] = o; mark(); bring(); if (house) house.dress(part.moves, [o]); else wear(o); }
function wearAll(next) { Object.assign(picks, next); mark(); bring(); const all = CATEGORIES.map((c) => picks[c.key]); if (house) house.dress('all', all); else all.forEach(wear); }
function wearLook(l) { wearAll(Object.fromEntries(CATEGORIES.map((c) => [c.key, find(c, l.picks[c.key][0])]))); }
// A surprise starts from one look and draws only from finishes that belong with it.
let lastMix;
function mix() { let l; do l = LOOKS[(Math.random() * LOOKS.length) | 0]; while (l === lastMix); lastMix = l; wearAll(Object.fromEntries(CATEGORIES.map((c) => { const k = l.picks[c.key]; return [c.key, find(c, k[(Math.random() * k.length) | 0])]; }))); }
rail.addEventListener('keydown', (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault();
  const n = boards.length, i = boards.findIndex(([b]) => b === document.activeElement), b = boards[(i + d + n) % n][0]; b.click(); b.focus({ preventScroll: true });
});
let sx = 0, swing = 0, sv = 0, sf = 0; // the boards swing a little as the rail is pulled along
const sway = () => { const d = rail.scrollLeft - sx; sx = rail.scrollLeft; sv += (-swing * 0.09 + d * 0.035) - sv * 0.12; swing = Math.max(-9, Math.min(9, swing + sv)); rail.style.setProperty('--swing', swing.toFixed(2)); sf = Math.abs(swing) + Math.abs(sv) > 0.02 || d ? requestAnimationFrame(sway) : 0; };
if (!reduced) rail.addEventListener('scroll', () => { if (!sf) { sx = rail.scrollLeft - Math.sign(rail.scrollLeft - sx) * 4; sf = requestAnimationFrame(sway); } }, { passive: true });
rail.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && rail.scrollWidth > rail.clientWidth) { rail.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

/* ---------- Tools and the list of everything chosen ---------- */
$('#mix').onclick = mix;
$('#dusk').onclick = (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); house?.dusk(on); };
const setFull = (on) => { document.body.classList.toggle('full', on); $('#full').textContent = on ? 'Go back' : 'Full view'; $('#dock').inert = on; house?.full(on); };
$('#full').onclick = () => setFull(!document.body.classList.contains('full'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !spec.open && document.body.classList.contains('full')) setFull(false); });
const groups = AREAS.filter((a) => a.items), said = (c) => { const o = picks[c.key]; return o.name + (o.family && !['Painted', 'Metal'].includes(o.family) ? ` (${o.family.toLowerCase()})` : ''); };
$('#open').onclick = () => {
  $('#list').replaceChildren(...groups.flatMap((a) => [el('h3', '', a.name), ...a.items.map((c) => { const b = el('button'), s = el('canvas'); b.type = 'button'; sample(s, picks[c.key], 88, 72); b.append(s, el('span', '', c.name), el('b', '', picks[c.key].name)); b.onclick = () => { spec.close(); setFull(false); openPart(c); }; return b; })]));
  const body = `Hi,\n\nHere is the house I put together:\n\n${groups.map((a) => `${a.name}\n${a.items.map((c) => `${c.name}: ${said(c)}`).join('\n')}`).join('\n\n')}\n\nSee it in 3D: ${location.href}\n`;
  $('#send').href = `mailto:contact@fortressdevelopmentinc.com?subject=${encodeURIComponent('Materials for my project')}&body=${encodeURIComponent(body)}`; $('#copy').textContent = 'Copy link'; spec.showModal(); $('#list').scrollTop = 0;
};
$('#close').onclick = () => spec.close(); spec.addEventListener('click', (e) => { if (e.target === spec) spec.close(); });
$('#copy').onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; } catch { b.textContent = 'Copy the address bar'; } };
$('#reset').onclick = () => { spec.close(); wearLook(LOOKS[0]); };
$('#photo').onclick = () => {
  const c = el('canvas'), w = (c.width = 2400), h = (c.height = 2010), g = c.getContext('2d'), ph = 1240, F = (s, k = 500) => { g.font = `${k} ${s}px "Archivo Variable", sans-serif`; };
  g.fillStyle = '#f7f9fa'; g.fillRect(0, 0, w, h); house.shot(g, w, ph); g.fillStyle = '#0c1b33'; g.textBaseline = 'middle'; const cw = (w - 160) / 4;
  groups.forEach((a, i) => { const x = 80 + i * cw, two = a.items.length; F(38, 600); g.fillText(a.name, x, ph + 70); a.items.forEach((q, j) => { const y = ph + 142 + j * (two > 9 ? 54 : 66), s = el('canvas'); sample(s, picks[q.key], 88, 72); g.drawImage(s, x, y - 21, 52, 42); F(25); g.fillText(`${q.name}: ${picks[q.key].name}`, x + 68, y, cw - 90); }); });
  F(26); g.fillText('Designed at Fortress Development', 80, h - 40); c.toBlob((b) => { const a = el('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'my-fortress-house.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }, 'image/png');
};

addEventListener('hashchange', () => location.reload());
for (const c of CATEGORIES) wear(picks[c.key]);
try { house = begin(); } catch (e) { console.warn('3D scene unavailable', e); document.documentElement.classList.add('flat'); }
show(); house?.settle();

function begin() {
  const canvas = $('#scene'), dock = $('#dock'), { renderer, scene, camera, sun, shade, composer, bloom, DAY, NIGHT, GOLD } = makeStage(canvas, small);
  // Room lamps cast no shadows, so keep their light off the outside of the shell.
  const seal = (m) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 1 )')); }; m.customProgramCacheKey = () => 'sealed'; };
  for (const k of ['cedar', 'roofing', 'seam', 'limestone', 'sod', 'paver', 'grass', ...['up', 'low', 'wing'].flatMap((z) => [z + 'Wall', z + 'Board', z + 'Batten'])]) if (k !== 'grass') seal(mats[k]);
  const lamps = [[3.4, 2.2, 2.6, 20], [1.6, 2.5, -2.6, 24], [8.1, 2.7, -1.4, 34], [-0.1, 5.4, 3.3, 34], [1.6, 5.5, -3.6, 18], [-3.1, 5.7, -3.9, 9]].map(([x, y, z, i]) => { const l = new THREE.PointLight('#ffb766', 0, 9, 1.8); l.position.set(x, y, z); l.userData.i = i; scene.add(l); return l; });
  const { parts: P, faces } = buildHouse(mats, small ? 0.35 : 1, true), root = new THREE.Group(); scene.add(root);
  for (const k of ['survey', 'works', 'grading', 'shop']) delete P[k];
  Object.values(P).forEach((g) => root.add(g)); faces.forEach((f) => root.add(f.skin, f.win)); root.traverse((o) => { if (o.userData.line) o.visible = false; });

  // off: roof and upper shell lifted away; low: the upper floor too, leaving the ground floor open
  const flat = (c) => { const v = c?.view || HOME; return { yaw: v.yaw, pitch: v.pitch, dist: v.dist, x: v.at[0], y: v.at[1], z: v.at[2], off: c?.low || c?.up ? 1 : 0, low: c?.low ? 1 : 0, bath: c?.up ? 1 : 0 }; };
  const SIDE = matchMedia('(max-height: 520px) and (min-aspect-ratio: 1/1)'), PHONE = matchMedia('(max-width: 640px) and (max-aspect-ratio: 1/1)');
  const cur = { ...flat(null), n: 0, y0: 72, y1: 600, x1: innerWidth }, to = { ...cur }, turn = { x: 0, y: 0, tx: 0, ty: 0 }, tint = new THREE.Color();
  cur.dist *= 1.35; cur.yaw += 38; cur.pitch += 8;
  let pulse = null, dirty = true, raf = 0, last = 0, sized = '', spin = false, grab = null, open = null;
  const RATE = { off: 4.2, low: 4.2, bath: 4.2, n: 3, y0: 6, y1: 6, x1: 6 };
  const lift = (v, delay) => { const t = Math.min(1, Math.max(0, (v * 1.5 - delay) / 0.9)); return t * t * (3 - 2 * t) * 34; };
  function apply() {
    const k = pulse ? Math.sin(Math.PI * pulse.t) : 0, m = pulse?.kind, all = m === 'all', up = m === 'roof' || all ? k * 0.7 : 0, r = (d) => lift(cur.off, d), l = (d) => lift(cur.low, d);
    P.metalL.position.set(-up * 0.3, r(0) + up, 0); P.metalR.position.set(up * 0.3, r(0) + up, 0); P.chimney.position.y = r(0) + (all ? k * 0.5 : 0); P.deck.position.y = r(0.06); P.rafters.position.y = r(0.12); P.frameU.position.y = r(0.2); P.upper.position.y = l(0.26); P.frameL.position.y = P.pergola.position.y = l(0.36);
    faces.forEach((f, i) => {
      const y = f.level ? r(0.2) : l(0.36), on = all || (m === 'upper' && f.level) || (m === 'wing' && i > 7) || (m === 'lower' && i < 4) ? k * 0.45 : 0, g = m === 'windows' || (m === 'door' && i === 0) ? k * 0.4 : 0;
      f.skin.position.copy(f.dir).multiplyScalar(on).setY(y); f.win.position.copy(f.dir).multiplyScalar(on + g).setY(y); f.skin.visible = f.win.visible = y < 27;
    });
    for (const n of ['metalL', 'metalR', 'chimney', 'deck', 'rafters', 'frameU', 'upper', 'frameL', 'pergola']) P[n].visible = P[n].position.y < 27;

    const n = cur.n, low = n * n * (3 - 2 * n), u = low * 1.1; // day to dusk, on the same arc as the home page
    scene.background.lerpColors(DAY, GOLD, Math.sin(Math.PI * low) * 0.8).lerp(NIGHT, low);
    sun.position.set(-13 + 34 * u, Math.max(6, 24 * Math.cos(u * 1.3)), 19 - 4 * u); sun.position.lerp(tmp.set(-24, 22, -15), cur.bath * (1 - low)); sun.intensity = 3.1 - 2.2 * low - 0.5 * cur.bath * (1 - low); sun.color.set('#fff0d8').lerp(tint.set('#ffb067'), Math.sin(Math.PI * low)).lerp(tint.set('#7fa6ff'), low);
    scene.environmentIntensity = 0.7 - 0.42 * low; for (const q of lamps) q.intensity = q.userData.i * low * (1 - 0.58 * cur.off); lamps[5].intensity = lamps[5].userData.i * Math.max(low * 0.7, 0.18 * cur.bath); mats.glass.emissiveIntensity = 0.55 * low; bloom.intensity = 0.9 * low; shade.material.opacity = 0.2 - 0.12 * low;

    const cw = canvas.clientWidth, ch = canvas.clientHeight, h = Math.min(cur.y1 - cur.y0, cur.x1 / 1.36), d = ((cur.dist * ch) / Math.max(120, h)) * 0.86;
    const yaw = THREE.MathUtils.degToRad(cur.yaw + turn.x), pitch = THREE.MathUtils.degToRad(Math.min(82, Math.max(3, cur.pitch + turn.y))), c = tmp.set(cur.x, cur.y, cur.z);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(c); camera.lookAt(c);
    camera.setViewOffset(cw, ch, (cw - cur.x1) / 2, (ch - (cur.y0 + cur.y1)) / 2, cw, ch); camera.updateProjectionMatrix();
  }
  const tmp = new THREE.Vector3();
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; let move = 0, shift = 0;
    for (const k in to) { const d = to[k] - cur[k]; cur[k] += d * (1 - Math.exp(-(reduced ? 1e3 : RATE[k] || 4.6) * dt)); if (Math.abs(d) < 1e-3) cur[k] = to[k]; else { move = 1; if (k === 'off' || k === 'low' || k === 'n' || k === 'bath') shift = 1; } }
    if (spin && !grab) { turn.tx += 9 * dt; move = 1; }
    for (const [a, b] of [['x', 'tx'], ['y', 'ty']]) { const d = turn[b] - turn[a]; turn[a] += d * (1 - Math.exp(-14 * dt)); if (Math.abs(d) > 0.01) move = 1; }
    if (pulse) { pulse.t += dt / (pulse.kind === 'all' ? 0.8 : 0.46); if (!pulse.done && pulse.t >= 0.45) { pulse.list.forEach(wear); pulse.done = true; } if (pulse.t >= 1) pulse = null; move = shift = 1; }
    apply(); if (shift || dirty) renderer.shadowMap.needsUpdate = true; dirty = false; composer.render(dt); if (move) wake();
  }
  const wake = () => { if (!raf) { if (performance.now() - last > 100) last = performance.now() - 16; raf = requestAnimationFrame(frame); } };
  const room = () => { const full = document.body.classList.contains('full'), H = canvas.clientHeight; to.y0 = full ? 0 : $('.top').offsetHeight - (canvas.clientWidth < 641 ? 8 : 0); to.y1 = full ? H - 40 : SIDE.matches ? H - 40 : H - dock.offsetHeight - (PHONE.matches ? 40 : 0); to.x1 = canvas.clientWidth - (SIDE.matches && !full ? dock.offsetWidth : 0); $('#tools').style.transform = full && !SIDE.matches ? `translateY(${dock.offsetHeight}px)` : ''; };
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, k = [w, h, Math.min(devicePixelRatio, 1.75)].join(); room(); if (k === sized) return wake(); sized = k; cur.y0 = to.y0; cur.y1 = to.y1; cur.x1 = to.x1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(w, h, false); composer.setSize(w, h, false); camera.aspect = w / h; dirty = true; wake();
  };
  addEventListener('resize', fit); document.fonts?.ready.then(fit);

  /* Drag to turn, tap to pick the part you touched */
  const ROLE = {}; const roles = { roof: 'roofing seam', chimney: 'limestone', trim: 'trim', door: 'door doorLine', timber: 'cedar', paving: 'paver', pool: 'pool water', floor: 'floor floorTile', paint: 'paint', cabinet: 'cabinet', island: 'island', counter: 'counter', splash: 'splash', metal: 'kitMetal', bwall: 'bathWall', bfloor: 'bathFloor', vanity: 'bathVanity', vtop: 'bathTop', tub: 'tub', bmetal: 'bathMetal', upper: 'upWall upBoard upBatten', lower: 'lowWall lowBoard lowBatten', wing: 'wingWall wingBoard wingBatten' };
  for (const k in roles) for (const r of roles[k].split(' ')) ROLE[mats[r].uuid] = CATEGORIES.find((c) => c.key === k);
  const ray = new THREE.Raycaster();
  const touch = (e) => {
    const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
    const list = []; root.traverseVisible((o) => { if (o.isMesh && !o.isInstancedMesh && o.material.visible && o.material !== mats.shopglass) list.push(o); });
    const hit = ray.intersectObjects(list, false)[0]; if (!hit) return; const c = hit.object.material === mats.glass ? CATEGORIES.find((q) => q.key === 'trim') : ROLE[hit.object.material.uuid]; if (c && c !== part) openPart(c);
  };
  canvas.addEventListener('pointerdown', (e) => { if (e.button || grab) return; grab = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: turn.tx, ty: turn.ty, far: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (grab?.id !== e.pointerId) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.hypot(dx, dy)); if (grab.far < 6) return; turn.tx = grab.tx - dx * (e.pointerType === 'touch' ? 0.5 : 0.32); turn.ty = Math.max(4 - cur.pitch, Math.min(75 - cur.pitch, grab.ty + dy * 0.2)); wake(); });
  canvas.addEventListener('pointerup', (e) => { if (grab?.id !== e.pointerId) return; const tap = grab.far < 6; grab = null; if (tap && !spin) touch(e); wake(); }); canvas.addEventListener('pointercancel', () => { grab = null; wake(); });
  if (import.meta.env.DEV) window.__m = { cur, to, turn, CATEGORIES, AREAS, LOOKS, openPart, openArea, pick, picks };
  return {
    look(c) { open = c; Object.assign(to, flat(c)); turn.x = ((((turn.x + 180) % 360) + 360) % 360) - 180; turn.tx = 0; turn.ty = 0; const d = to.yaw - cur.yaw; if (Math.abs(d) > 180) cur.yaw += Math.sign(d) * 360; room(); wake(); },
    dress(kind, list) { if (pulse && !pulse.done) pulse.list.forEach(wear); if (kind && !reduced && !(to.off && kind !== 'all')) pulse = { kind: to.off ? 'swap' : kind, list, t: 0 }; else { list.forEach(wear); dirty = true; } wake(); },
    dusk(on) { to.n = on ? 1 : 0; wake(); },
    full(on) { spin = on && !reduced; room(); if (!on) this.look(open); wake(); },
    shot(g, w, h) { composer.render(0); const s = canvas.width / canvas.clientWidth, full = document.body.classList.contains('full'), y = (full ? 0 : to.y0) * s, H = (full ? canvas.clientHeight : to.y1) * s - y, X = to.x1 * s, k = Math.min(X / w, H / h), sw = w * k, sh = h * k; g.drawImage(canvas, (X - sw) / 2, y + (H - sh) / 2, sw, sh, 0, 0, w, h); },
    settle: fit,
  };
}
