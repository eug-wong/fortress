// The Fortress logo, built for real: front gable, chimney, cobalt roof. Units are metres.
import * as THREE from 'three';
import { Part, rnd, range, steady } from './kit.js';
import { cafe } from './cafe.js';
import { LOT, survey, works, grading } from './scenes.js';
import { W, D, WX, WZ, wz, Y0, H1, FL, Y1, H2, RISE, WH, WRISE, STACK, groundFloor, upperFloor } from './plan.js';

const T = 0.14;           // stud depth
const HP = Math.PI / 2;

export function buildHouse(mats, quality, dress = false) { // dress: every wall carries every kind of cladding, shown or hidden by its material
  const parts = {};
  const P = (n) => new Part(n, mats);

  // Shell and windows are one group per wall, so each face can pull away along its own normal.
  const faces = [], shell = [];
  const frameL = P('frameL'), frameU = P('frameU');

  function wall({ level, len, h, rise = 0, open = [], x, z, yaw, y, clad = 'plaster', frame, extra }) {
    const top = (px) => h + rise * (1 - Math.min(1, Math.abs(px) / (len / 2)));
    const spans = (px, pad = 0) => {
      let s = [[0, top(px)]];
      for (const o of open) if (px > o.x - pad && px < o.x + o.w + pad)
        s = s.flatMap(([a, b]) => [[a, Math.min(b, o.y)], [Math.max(a, o.y + o.h), b]]).filter(([a, b]) => b - a > 0.03);
      return s;
    };
    // Skin
    const skin = P('skin').frame(x, y, z, yaw);
    const e = rise ? 0 : 0.0;
    const sh = new THREE.Shape([[-len / 2 - e, 0], [len / 2 + e, 0], [len / 2 + e, h], ...(rise ? [[0, h + rise]] : []), [-len / 2 - e, h]].map((p) => new THREE.Vector2(...p)));
    for (const o of open) sh.holes.push(new THREE.Path([[o.x, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h], [o.x + o.w, o.y]].map((p) => new THREE.Vector2(...p))));
    const zone = { stone: 'low', board: 'up', cedar: 'wing' }[clad];
    skin.add(dress ? zone + 'Wall' : clad === 'cedar' ? 'black' : clad === 'stone' ? 'limestone' : clad === 'board' ? 'siding' : 'plaster', new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }));
    const slats = (mat, step, bw, bt) => {
      for (let px = -len / 2 + step / 2; px < len / 2; px += step)
        for (const [a, b] of spans(px, bw / 2)) skin.box(mat, px, (a + b) / 2, 0.1 + bt / 2, bw, b - a - (rise ? 0.05 : 0), bt, null, false);
    };
    if (dress) steady(0, () => { slats(zone + 'Board', 0.16, 0.145, 0.035); slats(zone + 'Batten', 0.42, 0.05, 0.03); });
    else if (clad === 'cedar') slats('cedar', 0.16, 0.145, 0.035); else if (clad === 'board') slats('batten', 0.42, 0.05, 0.03);
    extra?.(skin);
    if (!level) shell.push({ len, open, x, z, yaw });
    // Windows
    const win = P('win').frame(x, y, z, yaw);
    for (const o of open) {
      if (o.bare) continue; // an opening between rooms
      const f = 0.07, cx = o.x + o.w / 2, cy = o.y + o.h / 2, m = 'trim';
      win.box(m, cx, o.y + f / 2, 0.07, o.w, f, 0.16).box(m, cx, o.y + o.h - f / 2, 0.07, o.w, f, 0.16);
      win.box(m, o.x + f / 2, cy, 0.07, f, o.h, 0.16).box(m, o.x + o.w - f / 2, cy, 0.07, f, o.h, 0.16);
      if (o.door) {
        win.box('door', cx, cy, 0.05, o.w - 0.12, o.h - 0.12, 0.06);
        for (let q = o.x + 0.2; q < o.x + o.w - 0.1; q += 0.14) win.box('doorLine', q, cy, 0.083, 0.012, o.h - 0.14, 0.006, null, false);
        win.box('brass', o.x + o.w - 0.2, cy - 0.1, 0.14, 0.035, 1.5, 0.035, null, false);
        continue;
      }
      win.box('glass', cx, cy, 0.06, o.w - f, o.h - f, 0.02, null, false);
      for (let i = 1; i < (o.nx || 1); i++) win.box('trim', o.x + (o.w * i) / o.nx, cy, 0.07, 0.045, o.h, 0.1);
      for (let i = 1; i < (o.ny || 1); i++) win.box('trim', cx, o.y + (o.h * i) / o.ny, 0.07, o.w, 0.03, 0.08);
    }
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    faces.push({ level, dir, skin: skin.done({ lines: true }), win: win.done({ lines: true }) });

    // Studs: 400mm centres, doubled at openings, with plates and headers.
    frame.frame(x, y, z, yaw);
    const zc = -T / 2 - 0.01, st = 0.045;
    const stud = (px) => { for (const [a, b] of spans(px)) frame.box('pine', px, (a + b) / 2, zc, st, b - a, T, null, false); };
    for (let px = -len / 2 + st; px < len / 2; px += 0.4) stud(px);
    stud(len / 2 - st);
    const base = (px0, px1, yy) => frame.box('pine', (px0 + px1) / 2, yy, zc, px1 - px0, st, T, null, false);
    base(-len / 2, len / 2, h - st / 2); base(-len / 2, len / 2, h - st * 1.5 - 0.004);
    let cur = -len / 2;
    for (const o of [...open].filter((o) => o.y < 0.1).sort((a, b) => a.x - b.x)) { base(cur, o.x, st / 2); cur = o.x + o.w; }
    base(cur, len / 2, st / 2);
    for (const o of open) {
      for (const px of [o.x - st / 2, o.x + o.w + st / 2]) frame.box('pine', px, o.y + o.h / 2, zc, st, o.h, T, null, false);
      frame.box('ply', o.x + o.w / 2, o.y + o.h + 0.1, zc, o.w + 0.2, 0.2, T + 0.01, null, false);
      if (o.y > 0.1) base(o.x, o.x + o.w, o.y - st / 2);
    }
    if (rise) for (const s of [-1, 1]) {
      const L = Math.hypot(len / 2, rise);
      frame.box('pine', (s * len) / 4, h + rise / 2 - 0.03, zc, L, st, T, [0, 0, -s * Math.atan2(rise, len / 2)], false);
    }
  }

  // Limestone below, board and batten above, cedar on the wing. Windows line up floor to floor.
  const g0 = { level: 0, h: H1 + FL, y: Y0, clad: 'stone', frame: frameL }, g1 = { level: 1, h: H2, y: Y1, clad: 'board', frame: frameU };
  wall({ ...g0, len: W, x: 0, z: D / 2, yaw: 0, open: [
    { x: -1.35, y: 0.02, w: 0.75, h: 2.85 }, { x: -0.56, y: 0.02, w: 1.12, h: 2.85, door: true }, { x: 0.6, y: 0.02, w: 0.75, h: 2.85 },
    { x: -3.75, y: 0.3, w: 1.7, h: 2.57, nx: 2 }, { x: 2.05, y: 0.3, w: 1.7, h: 2.57, nx: 2 }],
    extra: (s) => { s.box('trim', 0, 3.06, 0.95, 4.1, 0.1, 1.75).box('cedar', 0, 3.0, 0.95, 3.96, 0.03, 1.62); for (const q of [-1.85, 1.85]) s.box('trim', q, 1.5, 1.68, 0.09, 3.05, 0.09); } });
  wall({ ...g0, len: D + 0.2, x: -W / 2, z: 0, yaw: -HP, open: [
    { x: 1.75, y: 0.9, w: 1.1, h: 1.95 }, { x: -0.2, y: 1.6, w: 0.6, h: 1.1 }, { x: -4.9, y: 1.2, w: 1.1, h: 1.5 }] });
  wall({ ...g0, len: D + 0.2, x: W / 2, z: 0, yaw: HP, open: [
    { x: -4.4, y: 0.02, w: 2.7, h: 2.85, nx: 3 }, { x: -0.3, y: 0.02, w: 4.4, h: 2.75, bare: true }] });
  wall({ ...g0, len: W, x: 0, z: -D / 2, yaw: Math.PI, open: [
    { x: -3.7, y: 1.02, w: 3.4, h: 1.75, nx: 3 }, { x: 2.1, y: 0.02, w: 0.95, h: 2.45, door: true }] });
  wall({ ...g1, len: W, rise: RISE, x: 0, z: D / 2, yaw: 0, open: [
    { x: -1.35, y: 0.12, w: 2.7, h: 4.3, nx: 3, ny: 4 }, { x: -3.4, y: 0.55, w: 1.0, h: 2.0 }, { x: 2.4, y: 0.55, w: 1.0, h: 2.0 }] });
  wall({ ...g1, len: W, rise: RISE, x: 0, z: -D / 2, yaw: Math.PI, open: [
    { x: -3.9, y: 0.3, w: 3.6, h: 2.1, nx: 3 }, { x: 2.7, y: 1.1, w: 1.2, h: 1.3 }] });
  wall({ ...g1, len: D + 0.2, x: -W / 2, z: 0, yaw: -HP, open: [
    { x: 1.3, y: 1.35, w: 1.3, h: 0.85 }, { x: -1.4, y: 1.3, w: 0.9, h: 0.9 }, { x: -4.1, y: 1.3, w: 1.4, h: 0.9 }] });
  wall({ ...g1, len: D + 0.2, x: W / 2, z: 0, yaw: HP, open: [{ x: -4.6, y: 0.55, w: 2.4, h: 1.42, nx: 2 }] });
  const wingX = W / 2 + WX / 2 + 0.1, gw = { level: 0, h: WH, y: Y0, clad: 'cedar', frame: frameL };
  wall({ ...gw, len: WX - 0.1, x: wingX, z: wz + WZ / 2, yaw: 0, open: [{ x: -3.3, y: 0.02, w: 6.5, h: 2.7, nx: 4 }] });
  wall({ ...gw, len: WX - 0.1, x: wingX, z: wz - WZ / 2, yaw: Math.PI, open: [{ x: -3.2, y: 0.02, w: 1.5, h: 2.7 }, { x: 1.6, y: 0.02, w: 1.6, h: 2.7 }] });
  wall({ ...gw, len: WZ, rise: WRISE, x: W / 2 + WX, z: wz, yaw: HP, open: [{ x: -2.1, y: 0.02, w: 4.2, h: 3.35, nx: 4, ny: 2 }] });
  parts.frameL = frameL.done(); parts.frameU = frameU.done();

  // Roof: metal, plywood deck, rafters. Metal splits at the ridge.
  const metalL = P('metalL'), metalR = P('metalR'), deck = P('deck'), rafters = P('rafters');
  function roof({ w, d, eave, rise, x, z, yaw, oh = [0.45, 0.45] }) {
    const a = Math.atan2(rise, w / 2), L = Math.hypot(w / 2, rise) + 0.5;
    const len = d + oh[0] + oh[1], zc = (oh[1] - oh[0]) / 2;
    const place = (p, s) => {
      const f = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, eave + rise, z);
      p.xf.copy(f).multiply(new THREE.Matrix4().makeRotationZ(s > 0 ? -a : a));
    };
    for (const s of [-1, 1]) {
      const m = yaw ? (s > 0 ? metalR : metalR) : s > 0 ? metalR : metalL;
      place(m, s);
      const span = (h) => { const t = h * Math.tan(a); return [s * (L - t) / 2, L + t]; }; // each layer runs up to meet at the ridge
      m.box('roofing', span(0.34)[0], 0.34, zc, span(0.34)[1], 0.05, len);
      m.box('trim', s * (L + 0.02), 0.2, zc, 0.04, 0.36, len + 0.08, null, false); // eave and rake trim
      for (const q of yaw ? [1] : [-1, 1]) m.box('trim', span(0.2)[0], 0.2, zc + q * (len / 2 + 0.02), span(0.2)[1], 0.32, 0.04, null, false);
      m.box('roofing', s * (0.11 - 0.42 * Math.tan(a)), 0.43, zc, 0.24, 0.03, len + 0.04, null, false);
      for (let q = -len / 2 + 0.02; q <= len / 2; q += (len - 0.04) / Math.round(len / 0.45)) m.box('seam', span(0.385)[0], 0.385, zc + q, span(0.385)[1], 0.06, 0.03, null, false);
      place(deck, s);
      const n = Math.round(len / 1.3), n2 = 3;
      for (let i = 0; i < n; i++) for (let j = 0; j < n2; j++)
        deck.box('ply', s * ((j + 0.5) * L) / n2, 0.285, zc - len / 2 + ((i + 0.5) * len) / n, L / n2 - 0.015, 0.03, len / n - 0.015, null, false);
      place(rafters, s);
      const rn = Math.round(len / 0.55);
      for (let i = 0; i <= rn; i++) rafters.box('pine', (s * L) / 2, 0.16, zc - len / 2 + 0.03 + ((len - 0.06) * i) / rn, L, 0.2, 0.05, null, false);
    }
    rafters.xf.makeRotationY(yaw).setPosition(x, eave + rise, z);
    rafters.box('pine', 0, 0.1, zc, 0.07, 0.3, len, null, false);
    for (let q = -d / 2 + 0.6; q < d / 2 - 0.3; q += 1.1) rafters.box('pine', 0, -rise * 0.55, q, w * 0.56, 0.14, 0.05, null, false);
  }
  roof({ w: W, d: D, eave: Y1 + H2, rise: RISE, x: 0, z: 0, yaw: 0, oh: [0.45, 0.8] });
  roof({ w: WZ, d: WX, eave: Y0 + WH, rise: WRISE, x: wingX - 0.1, z: wz, yaw: HP, oh: [-0.12, 1.1] });
  // Chimney, on the left slope as in the logo, straight above both fireplaces.
  const chim = P('chimney'), ct = 10.35, cb = Y1 + H2 + 0.25;
  chim.box('limestone', STACK.x, (ct + cb) / 2, STACK.z, STACK.w, ct - cb, STACK.d).box('black', STACK.x, ct + 0.05, STACK.z, STACK.w + 0.14, 0.1, STACK.d + 0.14).box('black', STACK.x, ct + 0.34, STACK.z, STACK.w - 0.1, 0.05, STACK.d - 0.1);
  for (const a of [-0.36, 0.36]) for (const b of [-0.52, 0.52]) chim.box('black', STACK.x + a, ct + 0.2, STACK.z + b, 0.05, 0.25, 0.05);
  parts.metalL = metalL.done({ lines: true }); parts.metalR = metalR.done({ lines: true });
  parts.deck = deck.done(); parts.rafters = rafters.done(); parts.chimney = chim.done({ lines: true });

  const u = P('upper'); steady(560, () => upperFloor(u)); parts.upper = u.done();
  const r = P('rooms'); r.walls = []; steady(906, () => groundFloor(r, dress)); parts.rooms = r.done();
  for (const [k, f] of Object.entries({ survey: (p) => survey(p, r.walls, shell), works, grading })) { const p = P(k); f(p); parts[k] = p.done(); }

  // Foundation: slab with turned-down edge, pipes already through it.
  const s = P('slab');
  s.box('concrete', 0, Y0 - 0.12, 0, W, 0.24, D).box('concrete', W / 2 + WX / 2, Y0 - 0.12, wz, WX, 0.24, WZ);
  for (const [x, z, w, d] of [[0, D / 2 - 0.2, W, 0.4], [0, -D / 2 + 0.2, W, 0.4], [-W / 2 + 0.2, 0, 0.4, D], [W / 2 - 0.2, 0, 0.4, D], [W / 2 + WX / 2, wz + WZ / 2 - 0.2, WX, 0.4], [W / 2 + WX / 2, wz - WZ / 2 + 0.2, WX, 0.4], [W / 2 + WX - 0.2, wz, 0.4, WZ]])
    s.box('concrete', x, Y0 - 0.42, z, w, 0.36, d);
  for (const [x, z] of [[2.1, -5.1], [2.7, -5.1], [-3.4, -4.7], [-2.7, -1.5], [-3.9, 0.1]]) s.rod('pvc', [x, Y0 - 0.6, z], [x, Y0 + 0.02, z], 0.07, 14);
  for (let i = 0; i < 25; i++) { const x = -W / 2 + 0.2 + i * 0.358; for (const z of [D / 2 - 0.08, -D / 2 + 0.08]) s.rod('steel', [x, Y0 - 0.05, z], [x, Y0 + 0.03, z], 0.018, 6); }
  parts.slab = s.done({ lines: true });

  // Steel and cedar pergola over the terrace, set for an outdoor lunch
  const g = P('pergola');
  const [gx0, gx1, gz0, gz1] = [5.5, 11.3, 2.2, 5.3], gm = (gx0 + gx1) / 2, gc = (gz0 + gz1) / 2;
  for (const x of [gx0, gx1]) for (const z of [gz0, gz1]) g.box('trim', x, 1.4, z, 0.12, 2.65, 0.12);
  for (const z of [gz0, gz1]) g.box('trim', gm, 2.75, z, gx1 - gx0 + 0.12, 0.18, 0.12);
  for (const x of [gx0, gx1]) g.box('trim', x, 2.75, gc, 0.12, 0.18, gz1 - gz0);
  for (let x = gx0 + 0.2; x < gx1 - 0.1; x += 0.27) g.box('cedar', x, 2.77, gc, 0.045, 0.15, gz1 - gz0 - 0.12, null, false);
  g.box('oak', 7.3, 0.8, gc, 2.6, 0.06, 1.0); for (const x of [6.3, 8.3]) g.box('oak', x, 0.44, gc, 0.09, 0.7, 0.75);
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const x = 6.35 + i * 0.63, z = gc + q * 0.82; g.box('oak', x, 0.5, z, 0.46, 0.05, 0.44, null, false).box('linen', x, 0.55, z, 0.42, 0.06, 0.4, null, false).box('oak', x, 0.78, z + q * 0.21, 0.46, 0.3, 0.04, null, false); for (const a of [-0.19, 0.19]) for (const c of [-0.18, 0.18]) g.box('oak', x + a, 0.29, z + c, 0.04, 0.42, 0.04, null, false); }
  g.box('oak', 10.15, 0.3, gc, 0.8, 0.3, 2.2).box('linen', 10.2, 0.52, gc, 0.78, 0.16, 2.1).box('linen', 10.5, 0.75, gc, 0.18, 0.42, 2.1).box('fabricBlue', 10.38, 0.75, gc - 0.7, 0.14, 0.38, 0.4, [0, 0, 0.2]);
  parts.pergola = g.done();

  parts.shop = steady(0, () => cafe(P));
  const { ground, yard, pool, soft } = buildGround(P, mats, quality, { W, D, WX, WZ, wz });
  Object.assign(parts, { ground, yard, pool });
  return { parts, faces, soft };
}

function buildGround(P, mats, quality, { W, D, WX, WZ, wz }) {
  const { X, Z } = LOT, base = P('ground'); let p = base; // the ground itself; everything planted or paved goes in the yard
  const parts0 = {};
  const PL = { x0: 5, x1: 11.4, z0: 6.9, z1: 9.7 }; // pool
  const cx = (X[0] + X[1]) / 2, cz = (Z[0] + Z[1]) / 2, w = X[1] - X[0], d = Z[1] - Z[0];
  // Lot outline with the excavation cut out of the top layers.
  const e = 0.12, hx = W / 2 + e, hz = D / 2 + e, wx = W / 2 + WX + e, z0 = wz - WZ / 2 - e, z1 = wz + WZ / 2 + e;
  const V = (a) => a.map(([x, z]) => new THREE.Vector2(x, -z));
  const lot = () => { const s = new THREE.Shape(V([[X[0], Z[0]], [X[1], Z[0]], [X[1], Z[1]], [X[0], Z[1]]]));
    s.holes.push(new THREE.Path(V([[-hx, -hz], [hx, -hz], [hx, z0], [wx, z0], [wx, z1], [hx, z1], [hx, hz], [-hx, hz]])));
    s.holes.push(new THREE.Path(V([[PL.x0, PL.z0], [PL.x1, PL.z0], [PL.x1, PL.z1], [PL.x0, PL.z1]]))); return s; };
  const layer = (mat, top, t) => p.add(mat, new THREE.ExtrudeGeometry(lot(), { depth: t, bevelEnabled: false }), new THREE.Matrix4().makeRotationX(-HP).setPosition(0, top - t, 0));
  layer('soil', -0.08, 0.54);
  p.box('gravel', cx, -0.72, cz, w, 0.2, d).box('clay', cx, -1.32, cz, w, 1.0, d);
  // What's under the slab: rebar mat and drain runs.
  const bar = (a, b) => p.rod('rebar', a, b, 0.022, 6);
  for (let x = -hx + 0.35; x < hx; x += 0.4) bar([x, -0.46, -hz + 0.2], [x, -0.46, hz - 0.2]);
  for (let z = -hz + 0.35; z < hz; z += 0.4) bar([-hx + 0.2, -0.42, z], [hx - 0.2, -0.42, z]);
  for (let x = hx + 0.2; x < wx; x += 0.4) bar([x, -0.46, z0 + 0.2], [x, -0.46, z1 - 0.2]);
  for (let z = z0 + 0.3; z < z1; z += 0.4) bar([hx, -0.42, z], [wx - 0.2, -0.42, z]);
  const pipe = (...pts) => { for (let i = 1; i < pts.length; i++) p.rod('pvc', pts[i - 1], pts[i], 0.075, 14); for (const q of pts) p.add('pvc', new THREE.SphereGeometry(0.1, 14, 10), new THREE.Matrix4().makeTranslation(...q), false); };
  const py = -0.54; pipe([2.1, py, -5.1], [2.1, py, 1.4], [2.1, py, 5.3]); pipe([-3.4, py, -4.7], [2.1, py, -2.4]); pipe([-3.9, py, 0.1], [2.1, py, 1.4]);

  // Garden wall behind
  p.box('plaster', cx, 0.7, Z[0] + 0.25, w, 1.4, 0.22).box('paver', cx, 1.43, Z[0] + 0.25, w + 0.05, 0.07, 0.32);
  p = P('yard'); layer('sod', 0, 0.08); const lawn = p;

  // Terrace and entry walk in large pavers with grass joints
  const pav = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) pav.push([5.4 + i * 1.42, 2.25 + j * 1.42, 1.3, 1.3]);
  for (let i = 0; i < 4; i++) pav.push([0, 6.35 + i * 1.12, 2.7, 0.98]);
  for (let j = 0; j < 2; j++) pav.push([12.98, 7.62 + j * 1.42, 2.3, 1.3]); // loungers
  for (let j = 0; j < 1; j++) pav.push([10.8, 6.28, 2.6, 0.62]); // step down to the pool
  for (const [x, z, a, b] of pav) p.box('paver', x, 0.03, z, a, 0.1, b);
  // Pool: tiled basin, stone coping and a raised spa
  p = P('pool');
  const pw = PL.x1 - PL.x0, pd = PL.z1 - PL.z0, px = (PL.x0 + PL.x1) / 2, pz = (PL.z0 + PL.z1) / 2, B = (...a) => p.box(...a, null, false);
  B('pool', px, -0.6, pz, pw, 0.06, pd); for (const z of [PL.z0, PL.z1]) { B('pool', px, -0.28, z, pw, 0.62, 0.05); B('paver', px, 0.05, z, pw + 0.7, 0.1, 0.36); } for (const x of [PL.x0, PL.x1]) { B('pool', x, -0.28, pz, 0.05, 0.62, pd); B('paver', x, 0.05, pz, 0.36, 0.1, pd + 0.36); }
  B('water', px, -0.06, pz, pw - 0.05, 0.02, pd - 0.05); for (let i = 0; i < 3; i++) B('pool', PL.x1 - 2.6 + 0.0, -0.5 + i * 0.12, PL.z0 + 0.7 - i * 0.2, 1.4, 0.12, 1.4 - i * 0.4);
  const sx = PL.x0 + 1.05; for (const q of [-1, 1]) { B('limestone', sx, 0.0, pz + q * 0.95, 2.1, 0.75, 0.2); B('limestone', sx + q * 0.95, 0.0, pz, 0.2, 0.75, 1.7); } B('pool', sx, -0.1, pz, 1.7, 0.1, 1.7); B('water', sx, 0.3, pz, 1.72, 0.02, 1.72);
  // Loungers beside the pool, facing it, with a table between
  for (const z of [7.55, 9.1]) { const q = (...a) => p.box(...a, null, false); q('oak', 12.95, 0.28, z, 1.95, 0.07, 0.68); for (const a of [12.15, 13.75]) for (const c of [-0.27, 0.27]) q('oak', a, 0.16, z + c, 0.07, 0.2, 0.07); q('linen', 12.6, 0.36, z, 1.2, 0.1, 0.62); p.box('linen', 13.47, 0.54, z, 0.85, 0.1, 0.62, [0, 0, 0.55], false); p.box('fabricBlue', 13.6, 0.7, z, 0.3, 0.1, 0.46, [0, 0, 0.55], false); }
  p.add('oak', new THREE.CylinderGeometry(0.24, 0.2, 0.4, 20), new THREE.Matrix4().makeTranslation(13.2, 0.28, 8.33), false);
  parts0.pool = p.done(); p = lawn;
  // Planting beds: along the left, and lavender between terrace and pool
  p.box('soil', 7.05, 0.04, 6.25, 4.3, 0.1, 0.55).box('soil', 13.3, 0.04, 6.25, 1.6, 0.1, 0.55);
  p.box('soil', -7.7, 0.04, -1, 1.3, 0.1, 13);
  for (const x of [-3.05, 3.05]) p.box('soil', x, 0.04, 6.1, 2.7, 0.1, 0.85); // beds either side of the door
  const ground = base.done(), yard = lawn.done();

  const soft = []; // instanced greenery
  const inst = (geo, n, fill, cast, mat = mats.leaf, to = ground) => {
    const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { fill(o, c, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); }
    m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); to.add(m); soft.push(m); return m;
  };
  const blocked = (x, z) => (Math.abs(x) < hx + 0.04 && Math.abs(z) < hz + 0.04) || (x > 0 && x < wx + 0.04 && z > z0 - 0.04 && z < z1 + 0.04) ||
    pav.some(([a, b, c, f]) => Math.abs(x - a) < c / 2 + 0.01 && Math.abs(z - b) < f / 2 + 0.01) || z < Z[0] + 1.15 || (Math.abs(z - 6.25) < 0.3 && ((x > 4.9 && x < 9.2) || (x > 12.5 && x < 14.1))) || (x < -7.02 && x > -8.38 && z < 5.5 && z > -7.5) ||
    (x > PL.x0 - 0.4 && x < PL.x1 + 0.4 && z > PL.z0 - 0.22 && z < PL.z1 + 0.22) || (Math.abs(Math.abs(x) - 3.05) < 1.37 && Math.abs(z - 6.1) < 0.45);
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.014, 0, 0, 0.014, 0, 0, 0.012, 0.1, 0.03], 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  blade.setAttribute('uv', new THREE.Float32BufferAttribute(6, 2));
  inst(blade, Math.round(110000 * quality), (o, c) => {
    let x, z; do { x = range(X[0] + 0.03, X[1] - 0.03); z = range(Z[0], Z[1] - 0.03); } while (blocked(x, z));
    o.position.set(x, 0, z); o.rotation.set(range(-0.4, 0.4), rnd() * 6.28, range(-0.4, 0.4)); o.scale.set(range(0.9, 1.6), range(0.5, 1.15), 1);
    c.setHSL(range(0.21, 0.26), range(0.2, 0.3), range(0.3, 0.42));
  }, false, mats.grass, yard);

  // Olive trees
  const leaf = new THREE.PlaneGeometry(0.07, 0.24, 1, 1);
  const tips = [], wood = P('wood');
  const grow = (a, dir, len, r, n) => {
    const b = a.clone().addScaledVector(dir, len);
    wood.rod('bark', a.toArray(), b.toArray(), r, 8, r * 0.72);
    if (n <= 1) tips.push(b.clone(), a.clone().lerp(b, 0.5));
    if (!n) return;
    const k = n > 2 ? 3 : 2 + (rnd() > 0.5);
    for (let i = 0; i < k; i++) grow(b, dir.clone().add(new THREE.Vector3(range(-0.85, 0.85), range(-0.1, 0.6), range(-0.85, 0.85))).normalize(), len * range(0.66, 0.85), r * 0.66, n - 1);
  };
  for (const [x, z, s] of [[-6.3, 7.9, 1.25], [12.6, -6.4, 1.45], [-6.9, -6.2, 1.3]]) {
    grow(new THREE.Vector3(x, 0, z), new THREE.Vector3(range(-0.12, 0.12), 1, 0.05).normalize(), s, 0.13, 4);
  }
  ground.add(wood.done());
  inst(leaf, Math.round(17000 * Math.max(0.5, quality)), (o, c) => {
    const t = tips[(rnd() * tips.length) | 0], q = 0.42;
    o.position.set(t.x + range(-q, q), t.y + range(-q * 0.7, q), t.z + range(-q, q));
    o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.setScalar(range(0.7, 1.25));
    c.setHSL(range(0.2, 0.26), range(0.14, 0.26), range(0.3, 0.52));
  }, true);
  // Agaves and grasses in the bed
  const agave = new THREE.ConeGeometry(0.055, 0.75, 4).scale(1, 1, 0.35).translate(0, 0.37, 0);
  const plants = []; for (let z = -7; z < 5.3; z += 0.72) plants.push([-7.7 + range(-0.3, 0.3), z, range(0.7, 1.35)]);
  const door = [[-4.1, 6.15, 0.75], [-3.3, 6.05, 0.95], [-2.5, 6.2, 0.7], [2.1, 6.15, 0.7], [2.9, 6.05, 0.95], [3.8, 6.2, 0.75]];
  plants.push([14.1, 5.2, 1.1], [14.1, 4.3, 0.8]);
  for (const [list, to] of [[plants, yard], [door, parts0.pool]]) inst(agave, list.length * 26, (o, c, i) => {
    const [x, z, s] = list[(i / 26) | 0], k = i % 26, tilt = 0.25 + (k / 26) * 1.05;
    o.position.set(x, 0.05, z); o.rotation.set(tilt, k * 2.4, 0, 'YXZ'); o.scale.setScalar(s * range(0.8, 1.1));
    c.setHSL(range(0.36, 0.45), range(0.1, 0.2), range(0.36, 0.5));
  }, true, mats.leaf, to);
  // Lavender: grey-green stems, purple heads
  const sprig = new THREE.ConeGeometry(0.022, 0.5, 3).translate(0, 0.25, 0), head = new THREE.CylinderGeometry(0.012, 0.03, 0.2, 5).translate(0, 0.52, 0), tufts = [];
  for (let x = 5.05; x < 14; x += 0.4) if (x < 9.1 || x > 12.6) tufts.push([x, 6.25 + range(-0.08, 0.08)]);
  const lav = []; for (const [x, z] of tufts) for (let k = 0; k < 30; k++) lav.push([x + range(-0.13, 0.13), z + range(-0.13, 0.13), range(-0.5, 0.5), range(-0.5, 0.5), range(0.75, 1.15)]);
  for (const [geo, fill] of [[sprig, (c) => c.setHSL(range(0.28, 0.36), 0.16, range(0.36, 0.5))], [head, (c) => c.setHSL(range(0.7, 0.75), range(0.3, 0.42), range(0.45, 0.62))]])
    inst(geo, lav.length, (o, c, i) => { const [x, z, a, b, s] = lav[i]; o.position.set(x, 0.06, z); o.rotation.set(a, 0, b); o.scale.setScalar(s); fill(c); }, true, mats.leaf, parts0.pool);
  // Clipped hedge in front of the garden wall
  inst(leaf, Math.round(9000 * Math.max(0.5, quality)), (o, c) => {
    o.position.set(range(X[0] + 0.1, X[1] - 0.1), range(0.05, 1.25), Z[0] + 0.75 + range(-0.3, 0.3));
    o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.setScalar(range(0.6, 1)); c.setHSL(range(0.27, 0.32), range(0.2, 0.32), range(0.2, 0.34));
  }, true);
  return { ground, yard, pool: parts0.pool, soft };
}
