// One scene per service. Each shows the lot at the stage where that work happens.
import * as THREE from 'three';
import { W, D, WX, WZ, wz, Y0, WH, WRISE, structure } from './plan.js';

const HP = Math.PI / 2;
export const LOT = { X: [-8.8, 14.6], Z: [-8.6, 10.6] };
const cx = (LOT.X[0] + LOT.X[1]) / 2, cz = (LOT.Z[0] + LOT.Z[1]) / 2, lw = LOT.X[1] - LOT.X[0], ld = LOT.Z[1] - LOT.Z[0];
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const helpers = (p) => ({
  B: (m, x, y, z, a, b, c, rot) => p.box(m, x, y, z, a, b, c, rot, false),
  cyl: (m, x, y, z, r, t, r2 = r, seg = 20) => p.add(m, new THREE.CylinderGeometry(r2, r, t, seg), T(x, y, z), false),
  ball: (m, x, y, z, r) => p.add(m, new THREE.SphereGeometry(r, 14, 10), T(x, y, z), false),
  wheel: (x, y, z, r, w) => { for (const [m, q, t] of [['black', r, w], ['steel', r * 0.5, w + 0.03]]) p.add(m, new THREE.CylinderGeometry(q, q, t, 24), new THREE.Matrix4().makeRotationX(HP).setPosition(x, y, z), false); },
  stake: (x, z, h = 0.8, y = 0) => { p.box('pine', x, y + h / 2, z, 0.07, h, 0.07, null, false); p.box('hat', x, y + h - 0.08, z, 0.09, 0.16, 0.09, null, false); },
  person: (x, y, z, yaw, vest = 'hat') => {
    p.frame(x, y, z, yaw);
    for (const s of [-0.1, 0.1]) { p.rod('fabricBlue', [s, 0.06, 0], [s, 0.86, 0], 0.075, 10); p.box('choc', s, 0.05, 0.05, 0.12, 0.1, 0.28, null, false); }
    p.rod(vest, [0, 0.84, 0], [0, 1.42, 0], 0.17, 14, 0.2); p.rod('cream', [0, 1.0, 0], [0, 1.07, 0], 0.186, 14);
    for (const s of [-1, 1]) { p.rod('linen', [s * 0.23, 1.38, 0], [s * 0.27, 1.08, 0.08], 0.055, 8); p.rod('linen', [s * 0.27, 1.08, 0.08], [s * 0.16, 1.02, 0.34], 0.045, 8); }
    p.add('kraft', new THREE.SphereGeometry(0.115, 14, 10), T(0, 1.58, 0), false);
    p.add('cobalt', new THREE.SphereGeometry(0.14, 16, 8, 0, 6.3, 0, HP), T(0, 1.61, 0), false); p.add('cobalt', new THREE.CylinderGeometry(0.17, 0.17, 0.02, 18), T(0, 1.61, 0.03), false);
    p.frame();
  },
});

// Pre-construction: the lot is staked, and the house rises off its own floor plan as a line drawing.
export function survey(p, plan, shell) {
  const { B, cyl, stake, person } = helpers(p);
  B('sod', cx, -0.03, cz, lw - 0.01, 0.06, ld - 0.01);
  const s = { x0: -6.1, x1: 13.7, z0: -6.9, z1: 7.9 };
  B('paper', (s.x0 + s.x1) / 2, 0.035, (s.z0 + s.z1) / 2, s.x1 - s.x0, 0.03, s.z1 - s.z0);
  const y = 0.056, L = (x0, z0, x1, z1, t = 0.03, m = 'cobalt') => { const n = Math.hypot(x1 - x0, z1 - z0); if (n > 0.02) B(m, (x0 + x1) / 2, y, (z0 + z1) / 2, n, 0.012, t, [0, -Math.atan2(z1 - z0, x1 - x0), 0]); };
  const rect = (x, z, a, b, t = 0.025) => { L(x - a / 2, z - b / 2, x + a / 2, z - b / 2, t); L(x - a / 2, z + b / 2, x + a / 2, z + b / 2, t); L(x - a / 2, z - b / 2, x - a / 2, z + b / 2, t); L(x + a / 2, z - b / 2, x + a / 2, z + b / 2, t); };
  rect((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0 - 0.5, s.z1 - s.z0 - 0.5, 0.04);
  // Outside walls, with the windows drawn as thin double lines
  for (const { len, open, x, z, yaw } of shell) {
    p.frame(x, 0, z, yaw); let c = -len / 2;
    for (const o of [...open].sort((a, b) => a.x - b.x)) { L(c, 0, o.x, 0, 0.2); if (!o.bare) { L(o.x, -0.08, o.x + o.w, -0.08, 0.025); L(o.x, 0.08, o.x + o.w, 0.08, 0.025); } c = o.x + o.w; }
    L(c, 0, len / 2, 0, 0.2); p.frame();
  }
  for (const [axis, at, a, b, doors] of plan) { // partitions and door swings
    let c = a; const seg = (u, v) => (axis === 'x' ? L(at, u, at, v, 0.12) : L(u, at, v, at, 0.12));
    for (const [d0, d1, swing] of doors) {
      seg(c, d0); c = d1; if (!swing) continue;
      const w = d1 - d0, s0 = axis === 'x' ? -HP : 0; let q;
      p.frame(axis === 'x' ? at : d0, 0, axis === 'x' ? d0 : at, s0);
      const dir = Math.sign(swing); L(0, 0, 0, -dir * w, 0.03);
      for (let i = 0; i <= 8; i++) { const t = (i / 8) * HP, n = [Math.cos(t) * w, -dir * Math.sin(t) * w]; if (q) L(...q, ...n, 0.02); q = n; }
      p.frame();
    }
    seg(c, b);
  }
  for (let i = 0; i < 17; i++) L(0.3, 3.92 - i * 0.272, 1.36, 3.92 - i * 0.272, 0.018);
  rect(1.85, -2.85, 3.2, 1.2); rect(2.95, 2.55, 1.05, 2.7); rect(8.1, -0.35, 3, 1); rect(8.1, -1.85, 1.5, 0.8); rect(-2.85, 2.3, 1.7, 0.75);
  // Dimension strings along the front and the side
  const dim = (pts, f) => { for (let i = 1; i < pts.length; i++) L(...f(pts[i - 1]), ...f(pts[i]), 0.02); for (const q of pts) { const [a, b] = f(q); L(a - 0.13, b + 0.13, a + 0.13, b - 0.13, 0.045); } };
  dim([-W / 2, -1.45, 1.42, W / 2], (q) => [q, 6.5]); dim([-W / 2, W / 2, W / 2 + WX], (q) => [q, 7.1]); dim([-D / 2, wz - WZ / 2, wz + WZ / 2, D / 2], (q) => [12.9, q]);
  // Corner stakes, string line, and a surveyor at the instrument
  const c = [[-7.4, -7.3], [14.1, -7.3], [14.1, 9.3], [-7.4, 9.3]];
  c.forEach(([x, z], i) => { stake(x, z, 1); const n = c[(i + 1) % 4]; p.rod('hat', [x, 0.72, z], [n[0], 0.72, n[1]], 0.018, 6); });
  for (const [x, z] of [[-1, 9.3], [5.5, 9.3], [14.1, 1]]) stake(x, z, 0.9);
  const tx = 2.6, tz = 8.75; for (let i = 0; i < 3; i++) p.rod('hat', [tx, 1.25, tz], [tx + Math.cos(i * 2.1 + 0.5) * 0.5, 0, tz + Math.sin(i * 2.1 + 0.5) * 0.5], 0.03, 8);
  cyl('black', tx, 1.29, tz, 0.12, 0.08); B('cobalt', tx, 1.46, tz, 0.22, 0.28, 0.2); p.rod('black', [tx - 0.2, 1.48, tz], [tx + 0.2, 1.48, tz], 0.06, 12);
  person(tx + 0.75, 0, tz + 0.1, -HP);
  person(-4.7, 0, 8.9, 2.4); 
}

// Site management: framed, half-sheathed, with every trade's materials where they need to be.
export function works(p) {
  const { B, cyl, wheel, person } = helpers(p);
  structure(p, 'ply');
  // Main stair, roughed in
  for (let i = 0; i < 17; i++) B('pine', 0.8, Y0 + 0.04 + (i + 1) * 0.183, 3.92 - i * 0.272, 1.1, 0.04, 0.28);
  for (const x of [0.3, 1.3]) p.rod('pine', [x, Y0, 4.1], [x, Y0 + 3.1, -0.5], 0.07, 4);
  // Plywood going down on the wing roof
  const a = Math.atan2(WRISE, WZ / 2), L = Math.hypot(WZ / 2, WRISE) + 0.5, f = new THREE.Matrix4().makeRotationY(HP).setPosition(W / 2 + WX / 2, Y0 + WH + WRISE, wz);
  p.xf.copy(f).multiply(new THREE.Matrix4().makeRotationZ(a));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if (i + (2 - j) < 5) B('ply', -((j + 0.5) * L) / 3, 0.29, -3.5 + (i + 0.5) * 1.4, L / 3 - 0.02, 0.03, 1.38);
  p.frame();
  // Scaffold across the front gable
  const sx = [-5.1, -2.55, 0, 2.55, 4.9], z0 = 6.0, z1 = 7.05, lifts = [2.2, 4.3, 6.4];
  for (const x of sx) { for (const z of [z0, z1]) { p.rod('steel', [x, 0, z], [x, 7.5, z], 0.035, 8); B('pine', x, -0.02, z, 0.3, 0.05, 0.3); } for (const h of lifts) p.rod('steel', [x, h, z0], [x, h, z1], 0.03, 8); }
  for (const h of lifts) {
    for (const z of [z0, z1]) p.rod('steel', [sx[0], h, z], [sx[4], h, z], 0.03, 8);
    for (const q of [0.5, 1.0]) p.rod('steel', [sx[0], h + q, z1], [sx[4], h + q, z1], 0.026, 8);
    for (let i = 0; i < 4; i++) B('oak', (sx[0] + sx[4]) / 2, h + 0.06, z0 + 0.15 + i * 0.25, sx[4] - sx[0], 0.05, 0.23);
    B('cobalt', (sx[0] + sx[4]) / 2, h + 0.17, z1, sx[4] - sx[0], 0.17, 0.03);
  }
  for (let i = 0; i < 3; i++) p.rod('steel', [sx[i % 2 ? 1 : 0], i ? lifts[i - 1] : 0, z1 + 0.04], [sx[i % 2 ? 0 : 1], lifts[i], z1 + 0.04], 0.026, 8);
  person(-1.4, 4.39, 6.45, Math.PI); person(2.9, 2.29, 6.45, Math.PI - 0.6);
  // Crane, lowering plywood for the roof deck
  const kx = 9.2, kz = 3.7;
  p.frame(kx, -0.08, kz, 0);
  B('black', 0, 0.62, 0, 5.6, 0.3, 1.6); for (const x of [-2.1, -0.9, 1.5, 2.3]) for (const z of [-0.95, 0.95]) wheel(x, 0.46, z, 0.46, 0.36);
  B('hat', 2.3, 1.45, 0, 1.2, 1.35, 1.9); B('glass', 2.92, 1.7, 0, 0.03, 0.65, 1.6); B('black', 2.9, 1.7, 0, 0.02, 0.62, 1.55); B('black', 2.35, 1.72, 0.96, 0.7, 0.55, 0.02);
  for (const x of [-2.5, 0.6]) for (const z of [-1.75, 1.75]) { B('steel', x, 0.62, z / 2, 0.2, 0.18, 1.8); p.rod('steel', [x, 0.05, z], [x, 0.7, z], 0.06, 10); B('oak', x, 0.05, z, 0.6, 0.1, 0.6); }
  cyl('black', -0.9, 0.86, 0, 0.75, 0.2); B('hat', -0.5, 1.4, 0, 2.4, 0.9, 1.4); B('concrete', 0.95, 1.4, 0, 0.7, 1.0, 1.7); B('hat', -1.4, 1.55, 0.95, 1.0, 1.2, 0.65); B('black', -1.45, 1.75, 1.28, 0.75, 0.6, 0.02); B('black', -1.91, 1.75, 0.95, 0.02, 0.6, 0.5);
  p.frame();
  const A = new THREE.Vector3(kx - 0.2, 1.7, kz - 0.1), E = new THREE.Vector3(1.2, 14.3, 0.4), at = (t) => A.clone().lerp(E, t).toArray();
  p.rod('hat', at(0), at(0.45), 0.24, 4); p.rod('hat', at(0.4), at(0.75), 0.18, 4); p.rod('hat', at(0.7), at(1), 0.125, 4); p.rod('steel', [kx - 1.3, 1.7, kz - 0.5], at(0.22), 0.09, 10);
  const hook = 12.75; p.rod('black', E.toArray(), [E.x, hook, E.z], 0.02, 6); cyl('hat', E.x, hook, E.z, 0.1, 0.25);
  const by = 10.75; for (let k = 0; k < 12; k++) B('ply', E.x + (k % 3) * 0.012, by + k * 0.04, E.z, 2.44, 0.034, 1.22);
  for (const x of [-0.75, 0.75]) { B('pine', E.x + x, by - 0.07, E.z, 0.09, 0.09, 1.4); for (const z of [-0.66, 0.66]) { p.rod('cobalt', [E.x, hook - 0.1, E.z], [E.x + x, by + 0.46, E.z + z], 0.016, 6); p.rod('cobalt', [E.x + x, by + 0.46, E.z + z], [E.x + x, by - 0.1, E.z + z], 0.016, 6); } }
  // Lumber, sheet goods and stone, stacked in the order they go in
  p.frame(1.7, -0.08, 9.3, 0);
  for (const x of [-1.2, 0, 1.2]) B('oak', x, 0.06, 0, 0.12, 0.12, 1.1);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) B('pine', (j % 2) * 0.05, 0.18 + j * 0.115, -0.47 + i * 0.155, 3.6, 0.105, 0.145);
  for (const x of [-1.1, 1.1]) B('black', x, 0.42, 0, 0.05, 0.62, 1.1);
  p.frame(-2.2, -0.08, 9.3, 0); for (const x of [-0.9, 0.9]) B('oak', x, 0.06, 0, 0.12, 0.12, 1.2); for (let j = 0; j < 14; j++) B('ply', (j % 3) * 0.012, 0.15 + j * 0.035, 0, 2.44, 0.03, 1.22);
  for (const x of [-7.4, -5.9]) { p.frame(x, -0.08, 5.6, 0.05); for (const z of [-0.4, 0, 0.4]) B('oak', 0, 0.06, z, 1.1, 0.12, 0.1); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) B('limestone', -0.36 + i * 0.36, 0.24 + j * 0.23, -0.24 + k * 0.48, 0.34, 0.21, 0.46); }
  // Drawings on the table, foreman and client
  p.frame(-5.0, -0.08, 9.2, 0.25); B('ply', 0, 0.92, 0, 1.7, 0.05, 0.9); for (const x of [-0.65, 0.65]) for (const s of [-1, 1]) p.rod('pine', [x, 0.9, s * 0.1], [x, 0, s * 0.38], 0.035, 4);
  B('paper', 0, 0.955, 0, 1.2, 0.012, 0.75); for (const [u, v, w, h] of [[-0.2, 0, 0.5, 0.45], [0.25, 0.05, 0.4, 0.28]]) { B('cobalt', u, 0.963, v - h / 2, w, 0.004, 0.02); B('cobalt', u, 0.963, v + h / 2, w, 0.004, 0.02); B('cobalt', u - w / 2, 0.963, v, 0.02, 0.004, h); B('cobalt', u + w / 2, 0.963, v, 0.02, 0.004, h); }
  person(-5.4, -0.08, 8.35, 0.2); person(-4.4, -0.08, 8.45, -0.1, 'linen');
  // Barrier along the open pool dig
  for (const x of [5.2, 7.5, 9.8, 12.0]) { p.rod('hat', [x, -0.08, 10.2], [x, 1, 10.2], 0.03, 8); } for (const h of [0.5, 0.95]) p.rod('hat', [5.2, h, 10.2], [12.0, h, 10.2], 0.025, 8);
}

// Grading: rough ground on the left, a level drained pad in the middle, finished parking on the right.
export function grading(p) {
  const { B, cyl, wheel, stake, person } = helpers(p);
  const ss = THREE.MathUtils.smoothstep, hump = (x, z, a, b, r) => Math.exp(-((x - a) ** 2 + (z - b) ** 2) / r);
  const height = (x, z) => {
    const r = 1 - ss(x + 0.7 * Math.sin(z * 0.55 + 1), -4.2, -1.2);
    const rough = 0.5 + 0.28 * Math.sin(x * 1.1 + z * 0.7) + 0.2 * Math.sin(z * 1.7 - x * 0.6) + 0.07 * Math.sin(x * 4.1 + z * 3.3) + 0.05 * Math.sin(z * 6.3 - x * 2.7);
    let h = 0.02 + r * Math.max(0.05, rough) * ss(z, -8, -6.6) + 1.5 * hump(x, z, -2.2, -4.3, 2.2) + 0.012 * Math.sin(x * 7 + z * 5);
    const t = Math.abs(x - 2.9); if (z > -5.1 && z < 5.3) h -= 0.42 * (1 - ss(t, 0.3, 0.55)) * ss(z, -5.1, -4.6) * (1 - ss(z, 4.8, 5.3)); // the drain trench
    return h;
  };
  const nx = 200, nz = 164, terrain = new THREE.PlaneGeometry(lw - 0.02, ld - 0.02, nx, nz).rotateX(-HP).translate(cx, 0, cz), q = terrain.attributes.position;
  for (let i = 0; i < q.count; i++) q.setY(i, height(q.getX(i), q.getZ(i)));
  terrain.computeVertexNormals();
  const uv = terrain.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / 3, q.getZ(i) / 3);
  const flat = terrain.toNonIndexed(); flat.userData.uv = true; p.add('dirt', flat, null, false);
  // Close the cut edges of the ground
  const strip = (n, at) => { const v = []; for (let i = 0; i < n; i++) { const [a, b] = [at(i / n), at((i + 1) / n)], A = [a[0], height(...a), a[1]], C = [b[0], height(...b), b[1]], a0 = [a[0], -0.09, a[1]], c0 = [b[0], -0.09, b[1]]; v.push(...a0, ...c0, ...C, ...a0, ...C, ...A); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); p.add('soil', g, null, false); };
  const [x0, x1] = [LOT.X[0] + 0.01, LOT.X[1] - 0.01], [z0, z1] = [LOT.Z[0] + 0.01, LOT.Z[1] - 0.01];
  strip(200, (t) => [x0 + t * (x1 - x0), z1]); strip(160, (t) => [x1, z1 - t * (z1 - z0)]); strip(160, (t) => [x0, z0 + t * (z1 - z0)]);
  // Drain run in gravel, falling to a catch basin
  B('gravel', 2.9, -0.36, 0.1, 0.6, 0.08, 10); p.rod('pvc', [2.9, -0.2, -4.7], [2.9, -0.24, 4.7], 0.1, 16); for (let z = -4; z < 4.8; z += 1.6) p.rod('pvc', [2.9, -0.21, z - 0.09], [2.9, -0.21, z + 0.09], 0.13, 16);
  B('concrete', 2.9, 0.0, 5.7, 1.0, 0.24, 1.0); B('black', 2.9, 0.125, 5.7, 0.74, 0.02, 0.74); for (let i = 0; i < 6; i++) B('steel', 2.6 + i * 0.12, 0.14, 5.7, 0.05, 0.02, 0.72);
  // Parking: base course showing at the edge, asphalt, kerb, bays and a drain
  const ax0 = 5.4, ax1 = 14.35, az0 = -5.2, az1 = 10.35; B('gravel', (ax0 + ax1) / 2 - 0.25, 0.03, (az0 + az1) / 2, ax1 - ax0 + 0.5, 0.06, az1 - az0); B('asphalt', (ax0 + ax1) / 2, 0.07, (az0 + az1) / 2, ax1 - ax0, 0.08, az1 - az0);
  B('concrete', ax1 + 0.06, 0.12, (az0 + az1) / 2, 0.16, 0.24, az1 - az0); B('concrete', (ax0 + ax1) / 2, 0.12, az0 - 0.08, ax1 - ax0 + 0.2, 0.24, 0.16);
  for (let i = 0; i < 6; i++) { const z = -3.6 + i * 2.65; B('paper', 11.85, 0.113, z, 4.7, 0.008, 0.11); if (i < 5) B('concrete', 13.75, 0.17, z + 1.32, 0.16, 0.13, 1.7); }
  B('black', 7.4, 0.115, 4.4, 0.6, 0.012, 0.6); for (let i = 0; i < 5; i++) B('steel', 7.2 + i * 0.1, 0.125, 4.4, 0.04, 0.012, 0.56);
  // Roller finishing the asphalt
  p.frame(7.5, 0.11, -1.2, HP);
  for (const x of [-1.15, 1.15]) p.add('steel', new THREE.CylinderGeometry(0.55, 0.55, 1.5, 32), new THREE.Matrix4().makeRotationX(HP).setPosition(x, 0.55, 0), false);
  for (const s of [-0.8, 0.8]) B('hat', 0, 0.75, s, 2.6, 0.22, 0.07); B('hat', 0.65, 1.15, 0, 1.2, 0.65, 1.3); B('hat', -0.5, 0.95, 0, 1.2, 0.35, 1.3); B('black', -0.55, 1.3, 0, 0.5, 0.12, 0.5); B('black', -0.82, 1.55, 0, 0.1, 0.5, 0.5);
  for (const x of [-1.0, 0.1]) for (const s of [-0.58, 0.58]) p.rod('black', [x, 1.1, s], [x, 2.45, s], 0.03, 8); B('hat', -0.45, 2.48, 0, 1.4, 0.07, 1.4);
  // Excavator cutting into the high side
  p.frame(-0.6, 0.02, 0.9, 0.18);
  for (const s of [-0.95, 0.95]) { B('black', 0, 0.38, s, 2.7, 0.56, 0.5); for (const x of [-1.35, 1.35]) p.add('black', new THREE.CylinderGeometry(0.28, 0.28, 0.5, 20), new THREE.Matrix4().makeRotationX(HP).setPosition(x, 0.38, s), false); for (let i = 0; i < 13; i++) B('steel', -1.35 + i * 0.225, 0.67, s, 0.08, 0.04, 0.5); for (const x of [-1.2, -0.4, 0.4, 1.2]) wheel(x, 0.36, s, 0.2, 0.53); }
  cyl('black', 0, 0.8, 0, 0.6, 0.25); B('hat', 0.55, 1.35, 0, 2.2, 0.85, 1.95); B('black', 1.55, 1.3, 0, 0.35, 0.95, 1.98); B('hat', -0.75, 1.65, 0.62, 1.2, 1.5, 0.75); B('black', -0.8, 1.88, 1.0, 0.9, 0.75, 0.02); B('black', -1.36, 1.88, 0.62, 0.02, 0.85, 0.6); B('hat', -0.75, 2.43, 0.62, 1.3, 0.07, 0.85); cyl('black', 0.9, 1.95, -0.5, 0.06, 0.5);
  const beam = (a, b, t, w) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]); B('hat', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.25, n, t, w, [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]); };
  beam([-0.6, 1.4], [-2.3, 3.5], 0.42, 0.34); beam([-2.2, 3.55], [-4.0, 3.3], 0.36, 0.32); beam([-3.75, 3.6], [-4.55, 1.55], 0.28, 0.26);
  p.rod('steel', [-1.0, 1.2, -0.02], [-2.3, 3.2, -0.02], 0.06, 10); p.rod('steel', [-2.4, 3.85, -0.25], [-3.75, 3.65, -0.25], 0.06, 10); p.rod('steel', [-3.95, 3.3, -0.25], [-4.75, 1.75, -0.25], 0.05, 10);
  B('black', -4.35, 1.05, -0.25, 0.1, 0.85, 1.0, [0, 0, 0.25]); B('black', -4.62, 0.72, -0.25, 0.7, 0.1, 1.0, [0, 0, -0.25]); for (const s of [-0.73, 0.23]) B('black', -4.62, 1.0, s, 0.55, 0.6, 0.05, [0, 0, 0.1]); for (let i = 0; i < 5; i++) B('steel', -4.99, 0.84, -0.65 + i * 0.2, 0.2, 0.06, 0.09, [0, 0, -0.25]);
  p.add('dirt', new THREE.SphereGeometry(0.4, 14, 8), new THREE.Matrix4().makeScale(0.85, 0.7, 1.1).setPosition(-4.62, 1.02, -0.25), false);
  p.frame();
  // Grade stakes and level string
  const row = [[1.1, 9.6], [1.1, 7.4], [4.7, 7.4], [4.7, 9.6]]; row.forEach(([x, z], i) => { stake(x, z, 0.85, 0); const n = row[(i + 1) % 4]; p.rod('hat', [x, 0.6, z], [n[0], 0.6, n[1]], 0.016, 6); });
  person(0.2, 0.02, 6.4, -2.3); 
}
