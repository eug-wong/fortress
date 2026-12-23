// The house as a floor plan. Street is +z, garden is -z. Every room has a door, and every door opens off a hall.
//
//  Ground   study | foyer + stair | dining        Upstairs   bed 2 | void + stair | bed 3
//           powder|  hall         | (open)                   bath  | gallery      | linen
//           pantry|  kitchen          > great room           bath < closet < primary bedroom
//           mud   |                                 
import * as THREE from 'three';

export const W = 9, D = 11, WX = 7.5, WZ = 6, wz = -1.6; // main house, great-room wing
export const Y0 = 0.3, H1 = 3, FL = 0.3, Y1 = Y0 + H1 + FL, H2 = 2.5, RISE = 3.6, WH = 3, WRISE = 2.2;
export const STACK = { x: -3.92, z: 3.9, w: 0.95, d: 1.3 }; // one chimney: study fireplace, bedroom above, roof
const HP = Math.PI / 2, X = W / 2 - 0.16, Z = D / 2 - 0.16;
const VOID = { x0: -1.39, x1: 1.36, z0: 1.45, z1: Z }, WELL = { x0: 0.24, x1: 1.36, z0: -0.72, z1: 1.45 };

function kit(p, y) {
  const at = (x, h, z) => new THREE.Matrix4().makeTranslation(x, h, z);
  const k = {
    p, y,
    b: (m, x, h, z, a, b, c, rot) => p.box(m, x, y + h, z, a, b, c, rot, false),
    slab: (m, x, h, z, a, b, c) => p.add(m, new THREE.BoxGeometry(a, b, c), at(x, y + h, z), false), // patterns line up across pieces
    cyl: (m, x, h, z, r, t, r2 = r, seg = 22) => p.add(m, new THREE.CylinderGeometry(r2, r, t, seg), at(x, y + h, z), false),
    ball: (m, x, h, z, r, sy = 1) => p.add(m, new THREE.SphereGeometry(r, 16, 12), new THREE.Matrix4().makeScale(1, sy, 1).setPosition(x, y + h, z), false),
    rod: (m, a, b, r = 0.015) => p.rod(m, [a[0], y + a[1], a[2]], [b[0], y + b[1], b[2]], r, 8),
    // Furniture is drawn facing +z, then placed and turned.
    put: (x, z, yaw, f) => { p.frame(x, y, z, yaw); const s = k.y; k.y = 0; y = 0; f(); y = s; k.y = s; p.frame(); },
    // A partition with doors: [from, to, swing] ; no swing means a cased opening.
    wall: (axis, at0, a, b, h, doors = []) => {
      p.walls?.push([axis, at0, a, b, doors]);
      const seg = (u0, u1, v0, v1, m = 'paint', t = 0.12) => u1 - u0 > 0.01 && (axis === 'x'
        ? k.b(m, at0, (v0 + v1) / 2, (u0 + u1) / 2, t, v1 - v0, u1 - u0) : k.b(m, (u0 + u1) / 2, (v0 + v1) / 2, at0, u1 - u0, v1 - v0, t));
      let c = a;
      for (const [d0, d1, swing, top = 2.25] of doors) {
        seg(c, d0, 0, h); seg(d0, d1, top, h); c = d1;
        seg(d0, d0 + 0.05, 0, top, 'walnut', 0.17); seg(d1 - 0.05, d1, 0, top, 'walnut', 0.17); seg(d0, d1, top - 0.05, top, 'walnut', 0.17);
        if (!swing) continue;
        const w = d1 - d0 - 0.12;
        k.put(axis === 'x' ? at0 : d0 + 0.06, axis === 'x' ? d0 + 0.06 : at0, (axis === 'x' ? -HP : 0) + swing, () => {
          k.b('walnut', w / 2, top / 2 - 0.03, 0, w, top - 0.1, 0.045); k.b('brass', w - 0.08, 1.02, 0, 0.12, 0.025, 0.13);
        });
      }
      seg(c, b, 0, h);
    },
    plant: (x, h, z, r, pot = 'cream') => {
      k.cyl(pot, x, h + r * 0.4, z, r * 0.42, r * 0.8, r * 0.55);
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, t = 0.3 + 0.75 * ((i * 0.618) % 1), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -a, t, 'YXZ'));
        const o = new THREE.Vector3(0, r * 0.75, 0).applyMatrix4(m);
        p.add(i % 3 ? 'plant' : 'plant2', new THREE.SphereGeometry(r * 0.6, 8, 6), m.multiply(new THREE.Matrix4().makeScale(0.4, 1.3, 0.12)).setPosition(x + o.x, y + h + r * 0.8 + o.y, z + o.z), false);
      }
    },
    chair: (x, z, yaw, m = 'linen') => k.put(x, z, yaw, () => {
      k.b(m, 0, 0.46, 0, 0.48, 0.08, 0.47); k.b(m, 0, 0.74, -0.22, 0.48, 0.42, 0.06, [-0.1, 0, 0]);
      for (const a of [-0.2, 0.2]) for (const c of [-0.19, 0.19]) k.b('walnut', a, 0.21, c, 0.035, 0.42, 0.035);
    }),
    sofa: (x, z, yaw, w) => k.put(x, z, yaw, () => {
      k.b('linen', 0, 0.25, 0, w, 0.24, 1); k.b('linen', 0, 0.52, -0.4, w, 0.44, 0.2); for (const s of [-1, 1]) k.b('linen', s * (w / 2 - 0.11), 0.42, 0, 0.22, 0.4, 1);
      const n = Math.round(w / 0.95), c = (w - 0.46) / n;
      for (let i = 0; i < n; i++) { const u = -w / 2 + 0.23 + (i + 0.5) * c; k.b('cream', u, 0.44, 0.09, c - 0.03, 0.16, 0.78); k.b('cream', u, 0.66, -0.24, c - 0.05, 0.36, 0.17, [-0.15, 0, 0]); }
      k.b('fabricBlue', -w / 2 + 0.45, 0.68, -0.08, 0.42, 0.4, 0.13, [-0.3, 0.25, 0]); k.b('kraft', w / 2 - 0.45, 0.66, -0.08, 0.4, 0.36, 0.12, [-0.3, -0.2, 0]);
      for (const s of [-1, 1]) for (const c2 of [-0.4, 0.4]) k.b('walnut', s * (w / 2 - 0.12), 0.06, c2, 0.05, 0.13, 0.05);
    }),
    lounge: (x, z, yaw, m = 'fabricBlue') => k.put(x, z, yaw, () => {
      k.b(m, 0, 0.36, 0.02, 0.74, 0.18, 0.72); k.b(m, 0, 0.66, -0.33, 0.76, 0.56, 0.14, [-0.18, 0, 0]);
      for (const s of [-1, 1]) { k.b('walnut', s * 0.4, 0.55, 0, 0.05, 0.05, 0.72); for (const c of [-0.32, 0.32]) k.b('walnut', s * 0.4, 0.27, c, 0.045, 0.54, 0.045); }
    }),
    bed: (x, z, yaw, w, cover) => k.put(x, z, yaw, () => { // head at local -z
      k.b('walnut', 0, 0.17, 0, w + 0.1, 0.16, 2.12); k.b('cream', 0, 0.38, 0, w, 0.28, 2.04); k.b(cover, 0, 0.45, 0.38, w + 0.07, 0.2, 1.36); k.b('linen', 0, 0.565, 0.72, w + 0.09, 0.04, 0.55);
      k.b('linen', 0, 0.72, -1.08, w + 0.24, 1.1, 0.1); for (let i = 1; i < 6; i++) k.b('fabric', -w / 2 - 0.12 + ((w + 0.24) * i) / 6, 0.75, -1.025, 0.012, 1.0, 0.012);
      for (const s of [-1, 1]) { k.b('cream', (s * w) / 4, 0.62, -0.76, w / 2 - 0.12, 0.17, 0.42, [0.3, 0, 0]); k.b('fabricBlue', (s * w) / 5, 0.62, -0.5, w / 3, 0.15, 0.32, [0.35, 0, 0]);
        k.b('walnut', s * (w / 2 + 0.38), 0.26, -0.85, 0.5, 0.42, 0.42); k.b('brass', s * (w / 2 + 0.38), 0.3, -0.635, 0.14, 0.02, 0.02); k.cyl('brass', s * (w / 2 + 0.38), 0.58, -0.88, 0.025, 0.24); k.cyl('glow', s * (w / 2 + 0.38), 0.78, -0.88, 0.13, 0.19, 0.09); }
    }),
    vanity: (x, z, yaw, w, bowls = 1) => k.put(x, z, yaw, () => { // back at local -z
      k.b('bathVanity', 0, 0.55, 0, w, 0.5, 0.52); k.b('bathTop', 0, 0.83, 0, w + 0.03, 0.05, 0.55); for (let i = 1; i < bowls * 2; i++) k.b('black', (w * i) / (bowls * 2) - w / 2, 0.55, 0.262, 0.008, 0.46, 0.004); for (let i = 0; i < bowls * 2; i++) k.b('bathMetal', (w * (i + 0.5)) / (bowls * 2) - w / 2, 0.72, 0.27, 0.16, 0.016, 0.02); k.b('bathMetal', 0, 1.62, -0.235, w * 0.86, 0.95, 0.02); k.b('mirror', 0, 1.62, -0.22, w * 0.86 - 0.05, 0.9, 0.015);
      for (let i = 0; i < bowls; i++) { const u = (i + 0.5) * (w / bowls) - w / 2; k.cyl('cream', u, 0.87, 0.02, 0.17, 0.06, 0.2); k.rod('bathMetal', [u, 0.85, -0.2], [u, 1.08, -0.2]); k.rod('bathMetal', [u, 1.08, -0.2], [u, 1.08, -0.06]); }
    }),
    wc: (x, z, yaw) => k.put(x, z, yaw, () => { k.b('cream', 0, 0.55, -0.2, 0.4, 0.5, 0.17); k.b('cream', 0, 0.22, 0.06, 0.3, 0.38, 0.4); k.cyl('cream', 0, 0.42, 0.14, 0.2, 0.06, 0.21); }),
    pendant: (x, h, z, r, top) => { k.rod('black', [x, h, z], [x, top, z], 0.008); k.ball('glow', x, h, z, r); k.cyl('brass', x, h + r, z, 0.04, 0.06); },
    fire: (z, h) => { // the chimney breast, against the left wall
      const { x, w, d } = STACK; k.b('limestone', x, h / 2, z, w, h, d); k.b('stone', x + w / 2 + 0.06, 0.05, z, 0.45, 0.1, d + 0.3); k.b('black', x + w / 2 + 0.005, 0.62, z, 0.03, 0.75, 0.92);
      for (const q of [-0.18, 0, 0.18]) k.ball('glow', x + w / 2 + 0.01, 0.36, z + q, 0.07, 1.6); k.b('walnut', x + w / 2 + 0.08, 1.3, z, 0.24, 0.09, d + 0.1);
    },
  };
  return k;
}

export function groundFloor(r, dress) {
  const plank = (x0, x1, z0, z1) => { const n = Math.round((x1 - x0) / 0.24), b = (x1 - x0) / n; for (let i = 0; i < n; i++) r.box('floor', x0 + (i + 0.5) * b, Y0 + 0.02, (z0 + z1) / 2, b - 0.006, 0.04, z1 - z0, null, false); };
  plank(-X, W / 2, -Z, Z); plank(W / 2, W / 2 + WX - 0.16, wz - WZ / 2 + 0.16, wz + WZ / 2 - 0.16);
  const k = kit(r, Y0 + 0.04), { b, cyl, wall } = k, h = 2.92;

  if (dress) { k.slab('floorTile', (W / 2 - X) / 2, 0, 0, W / 2 + X, 0.008, 2 * Z); k.slab('floorTile', W / 2 + (WX - 0.16) / 2, 0, wz, WX - 0.16, 0.008, WZ - 0.32); }
  wall('x', -1.45, -Z, Z, h, [[-1.95, -1.12, 1.35], [-0.45, 0.35, 1.3], [1.9, 3.5, 0, 2.5]]);
  wall('z', 1.1, -X, -1.45, h); wall('z', -1.0, -X, -1.45, h); wall('z', -3.3, -X, -1.45, h, [[-2.5, -1.65, -1.3]]);
  wall('x', 1.42, -0.75, Z, h, [[4.1, 5.2, 0, 2.5]]); wall('z', -0.75, 0.24, 1.48, h);

  // Stair: 18 risers up to the gallery, closed in below for storage.
  for (let i = 0; i < 17; i++) {
    const z = 3.92 - i * 0.272, y = (i + 1) * 0.183;
    b('floor', 0.8, y - 0.02, z, 1.12, 0.045, 0.31); b('paint', 0.82, (y - 0.04) / 2, z, 1.06, y - 0.04, 0.272);
    k.rod('black', [0.29, y, z], [0.29, y + 0.92, z], 0.009);
  }
  k.rod('brass', [0.29, 1.12, 4.0], [0.29, 4.2, -0.58], 0.024); k.rod('black', [0.29, 0, 4.0], [0.29, 1.12, 4.0], 0.02);

  // Foyer
  b('rug', -0.6, 0.008, 2.9, 1.15, 0.016, 3.6); b('walnut', -1.17, 0.42, 4.35, 0.38, 0.07, 1.3); for (const z of [3.8, 4.9]) b('black', -1.17, 0.2, z, 0.34, 0.4, 0.04);
  b('brass', -1.375, 1.65, 4.35, 0.02, 1.1, 0.8); b('mirror', -1.36, 1.65, 4.35, 0.02, 1.04, 0.74);

  // Study, around the fireplace
  k.fire(STACK.z, h); b('rug', -2.75, 0.008, 3.35, 2.1, 0.016, 2.8);
  b('walnut', -2.85, 0.74, 2.3, 1.7, 0.05, 0.75); for (const s of [-0.75, 0.75]) b('walnut', -2.85 + s, 0.36, 2.3, 0.06, 0.72, 0.68); b('black', -2.85, 0.98, 2.4, 0.62, 0.38, 0.025); k.chair(-2.85, 1.75, 0, 'fabricBlue');
  b('walnut', -2.95, 1.35, 1.2, 2.7, 2.7, 0.04); for (let j = 0; j < 6; j++) b('walnut', -2.95, 0.06 + j * 0.5, 1.33, 2.7, 0.04, 0.28);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 26; i++) if ((i * 7 + j * 5) % 11 > 1) b(['fabricBlue', 'cream', 'kraft', 'choc', 'linen'][(i * 3 + j) % 5], -4.2 + i * 0.1, 0.08 + j * 0.5 + 0.17, 1.33, 0.07, 0.28 + 0.06 * ((i * 5) % 3) / 2, 0.2);
  k.lounge(-2.35, 4.6, -2.3);

  // Powder room, pantry and laundry, mudroom
  k.vanity(-2.4, -0.68, 0, 0.9); k.wc(-3.95, 0.1, HP);
  for (let j = 0; j < 5; j++) { b('walnut', -4.13, 0.3 + j * 0.45, -2.15, 0.4, 0.04, 2.0); for (let i = 0; i < 9; i++) if ((i + j) % 4) cyl(['jar', 'cream', 'kraft'][(i + j) % 3], -4.13, 0.43 + j * 0.45, -3.0 + i * 0.21, 0.07, 0.2); }
  for (const x of [-3.2, -2.5]) { b('cream', x, 0.44, -1.4, 0.62, 0.86, 0.64); cyl('steel', x, 0.5, -1.72, 0.01, 0.01); }
  b('walnut', -4.05, 0.45, -4.6, 0.45, 0.08, 1.3); b('walnut', -4.25, 1.2, -4.6, 0.05, 1.6, 1.3); for (let i = 0; i < 4; i++) b('brass', -4.18, 1.6, -5.05 + i * 0.3, 0.1, 0.03, 0.03);

  // Kitchen: a cooking wall, a sink run under the garden window, and an island
  b('cabinet', -1.06, 1.3, -4.9, 0.66, 2.6, 0.86); b('cabinet', -1.06, 1.3, -2.42, 0.66, 2.6, 0.72); b('steel', -0.72, 1.35, -4.9, 0.03, 2.0, 0.8);
  b('black', -0.72, 1.35, -2.42, 0.03, 1.15, 0.6); b('cabinet', -1.06, 0.45, -3.62, 0.66, 0.9, 1.68); b('counter', -1.05, 0.92, -3.62, 0.7, 0.05, 1.68); b('steel', -1.03, 0.47, -3.62, 0.72, 0.88, 1.05); b('black', -1.05, 0.955, -3.62, 0.56, 0.02, 0.95);
  k.slab('splash', -1.375, 1.5, -3.62, 0.03, 1.1, 1.68); b('cream', -1.1, 2.35, -3.62, 0.56, 0.55, 1.15); b('kitMetal', -1.1, 2.06, -3.62, 0.6, 0.05, 1.19);
  b('cabinet', 1.85, 0.45, -5.0, 4.85, 0.9, 0.62); b('counter', 1.85, 0.925, -5.0, 4.9, 0.05, 0.66); b('steel', 2.1, 0.94, -5.0, 0.75, 0.03, 0.42); k.rod('kitMetal', [2.1, 0.95, -5.2], [2.1, 1.35, -5.2]); k.rod('kitMetal', [2.1, 1.35, -5.2], [2.1, 1.33, -4.98]);
  for (let i = 1; i < 8; i++) b('kitMetal', -0.5 + i * 0.6, 0.78, -4.68, 0.18, 0.018, 0.02);
  b('island', 1.85, 0.44, -2.95, 2.9, 0.88, 0.85); b('counter', 1.85, 0.92, -2.85, 3.2, 0.06, 1.2); for (const s of [-1.57, 1.57]) b('counter', 1.85 + s, 0.45, -2.85, 0.06, 0.9, 1.2);
  for (let i = 0; i < 4; i++) { const x = 0.8 + i * 0.7; k.put(x, -1.98, Math.PI, () => { b('linen', 0, 0.66, 0, 0.42, 0.07, 0.4); b('linen', 0, 0.86, -0.19, 0.42, 0.22, 0.05); for (const u of [-0.17, 0.17]) for (const v of [-0.16, 0.16]) b('black', u, 0.32, v, 0.022, 0.63, 0.022); }); }
  for (const x of [0.95, 1.85, 2.75]) k.pendant(x, 1.95, -2.85, 0.15, h); cyl('cream', 2.5, 0.99, -2.8, 0.13, 0.08, 0.2); for (let i = 0; i < 5; i++) k.ball('hat', 2.42 + (i % 3) * 0.08, 1.05, -2.86 + (i % 2) * 0.1, 0.045); k.plant(1.1, 0.95, -2.75, 0.2, 'cobalt');

  // Dining, with doors to the terrace
  b('rug', 2.95, 0.008, 2.55, 2.4, 0.016, 3.7); b('walnut', 2.95, 0.74, 2.55, 1.05, 0.06, 2.7); for (const s of [-0.95, 0.95]) b('walnut', 2.95, 0.36, 2.55 + s, 0.65, 0.72, 0.09);
  for (let i = 0; i < 3; i++) { k.chair(2.17, 1.75 + i * 0.8, HP); k.chair(3.73, 1.75 + i * 0.8, -HP); } k.chair(2.95, 0.88, 0); k.chair(2.95, 4.22, Math.PI);
  b('brass', 2.95, 2.0, 2.55, 0.03, 0.03, 1.9); for (const s of [-0.8, 0.8]) k.rod('brass', [2.95, 2.0, 2.55 + s], [2.95, h, 2.55 + s], 0.008); for (let i = 0; i < 6; i++) k.ball('glow', 2.95, 1.92, 1.7 + i * 0.34, 0.085); k.plant(2.95, 0.77, 2.55, 0.18);

  // Great room: seating around a stone hearth wall, piano by the glass
  const gx = 8.1, back = wz - WZ / 2 + 0.16;
  b('limestone', gx, 1.6, back + 0.2, 2.5, 3.2, 0.4); b('black', gx, 0.62, back + 0.41, 1.7, 0.45, 0.03); for (let i = 0; i < 8; i++) k.ball('glow', gx - 0.7 + i * 0.2, 0.47, back + 0.42, 0.05, 1.7); b('stone', gx, 0.17, back + 0.45, 4.2, 0.1, 0.6); b('black', gx, 1.75, back + 0.42, 1.6, 0.92, 0.04);
  b('rug', gx, 0.008, -1.7, 4.2, 0.016, 3.3); k.sofa(gx, -0.35, Math.PI, 3); k.lounge(gx - 1.85, -1.75, HP - 0.15); k.lounge(gx + 1.85, -1.75, -HP + 0.15);
  b('walnut', gx, 0.34, -1.85, 1.5, 0.07, 0.8); b('walnut', gx, 0.15, -1.85, 1.2, 0.3, 0.5); b('cream', gx + 0.35, 0.4, -1.8, 0.35, 0.05, 0.25); k.plant(gx - 0.35, 0.37, -1.9, 0.14);
  k.plant(5.3, 0, -4.0, 0.62); k.plant(11.3, 0, 0.85, 0.6);
  k.put(11.05, -3.3, 0, () => { b('black', 0, 0.72, 0, 1.45, 0.26, 1.0); b('black', -0.25, 0.72, -0.75, 0.95, 0.26, 0.6); b('cream', 0, 0.76, 0.55, 1.3, 0.03, 0.14); b('black', 0, 0.68, 0.56, 1.45, 0.1, 0.2); b('black', -0.15, 1.2, -0.35, 1.3, 0.03, 1.4, [0, 0, 0.6]); for (const [u, v] of [[-0.6, 0.4], [0.6, 0.4], [-0.3, -0.9]]) b('black', u, 0.3, v, 0.08, 0.6, 0.08); b('black', 0, 0.46, 1.05, 0.8, 0.08, 0.35); for (const u of [-0.33, 0.33]) b('black', u, 0.21, 1.05, 0.05, 0.42, 0.3); });
}

// Joists and boards for the upper floor, with the foyer void and stairwell left open.
export function structure(u, boards = 'floor') {
  const holes = [VOID, WELL], cut = (a, b, list) => list.reduce((s, [p, q]) => s.flatMap(([m, n]) => [[m, Math.min(n, p)], [Math.max(m, q), n]]).filter(([m, n]) => n - m > 0.02), [[a, b]]);
  for (let z = -Z + 0.05; z <= Z; z += 0.45) for (const [a, b] of cut(-X, X, holes.filter((o) => z > o.z0 - 0.03 && z < o.z1 + 0.03).map((o) => [o.x0, o.x1]))) u.box('pine', (a + b) / 2, Y1 - 0.17, z, b - a, 0.22, 0.05, null, false);
  const n = 34, w = (2 * X) / n;
  for (let i = 0; i < n; i++) { const x = -X + (i + 0.5) * w; for (const [a, b] of cut(-Z, Z, holes.filter((o) => x > o.x0 && x < o.x1).map((o) => [o.z0, o.z1]))) u.box(boards, x, Y1 - 0.03, (a + b) / 2, w - 0.002, 0.05, b - a, null, false); }
}

export function upperFloor(u) {
  structure(u);
  const k = kit(u, Y1), { b, wall } = k, h = 2.42;

  wall('x', -1.45, -1.95, Z, h, [[-1.65, -0.85, 1.35], [0.3, 1.15, 1.35]]); wall('z', 0.05, -X, -1.45, h);
  wall('x', 1.42, -0.65, Z, h); wall('z', -0.65, 1.42, X, h, [[1.6, 2.45, -1.3]]);
  wall('z', -1.95, -X, X, h, [[-0.25, 1.15, 1.35]]);
  wall('x', -0.65, -Z, -1.95, h, [[-3.0, -2.15, -1.35]]); wall('x', -1.9, -Z, -1.95, h, [[-3.0, -2.15]]);
  // Linen cupboard at the end of the hall
  b('walnut', 4.0, 1.15, -1.3, 0.62, 2.3, 1.16); for (const s of [-0.05, 0.05]) b('brass', 3.67, 1.1, -1.3 + s, 0.03, 0.4, 0.02);

  // Gallery rail, console and chandelier
  const rail = (a, c) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), xx = a[0] !== c[0]; b('glass', (a[0] + c[0]) / 2, 0.5, (a[1] + c[1]) / 2, xx ? L : 0.02, 0.9, xx ? 0.02 : L); k.rod('brass', [a[0], 1.0, a[1]], [c[0], 1.0, c[1]], 0.022); };
  rail([-1.38, 1.42], [0.24, 1.42]); rail([0.21, 1.42], [0.21, -0.72]);
  b('rug', -0.6, 0.008, -0.1, 1.0, 0.016, 2.6);
  [[-0.35, 1.7, 3.0], [0.05, 1.25, 3.5], [-0.5, 0.75, 3.7], [0.15, 0.3, 3.05], [-0.25, -0.2, 3.4]].forEach(([x, y, z]) => k.pendant(x, y, z, 0.16, 4.6));

  // Bedroom 2, with the chimney breast
  k.fire(STACK.z, 2.42); k.bed(-3.2, 1.55, HP, 1.5, 'fabricBlue'); b('rug', -2.6, 0.008, 1.6, 2.2, 0.016, 2.6); b('walnut', -2.35, 0.74, 4.95, 1.5, 0.05, 0.55); for (const s of [-0.68, 0.68]) b('walnut', -2.35 + s, 0.36, 4.95, 0.05, 0.72, 0.5); k.chair(-2.35, 4.35, 0);
  // Hall bath
  b('tub', -3.95, 0.3, -0.95, 0.75, 0.58, 1.75); b('stone', -3.95, 0.56, -0.95, 0.55, 0.08, 1.5); k.vanity(-2.75, -0.26, Math.PI, 1.1); k.wc(-2.5, -1.62, 0); k.slab('bathFloor', -2.95, 0.004, -0.95, 2.8, 0.012, 1.85);
  // Bedroom 3
  k.bed(2.58, 3.0, HP, 1.5, 'linen'); b('rug', 3.0, 0.008, 3.0, 2.2, 0.016, 2.6); b('walnut', 4.02, 1.05, 0.55, 0.6, 2.1, 1.8); for (const s of [-0.05, 0.05]) b('brass', 3.71, 1.05, 0.55 + s, 0.03, 0.4, 0.02); k.lounge(3.6, 4.75, -2.5); k.plant(1.85, 0, 4.95, 0.34);
  // Primary bedroom: bed faces the closet wall, garden window alongside
  k.bed(3.18, -3.62, -HP, 1.9, 'fabric'); b('rug', 2.3, 0.008, -3.62, 3.2, 0.016, 2.8); b('linen', 1.72, 0.42, -3.62, 0.45, 0.12, 1.6); for (const s of [-0.7, 0.7]) b('walnut', 1.72, 0.18, -3.62 + s, 0.4, 0.36, 0.05);
  k.lounge(0.25, -4.7, 0.9); k.plant(-0.2, 0, -3.75, 0.36);
  // Walk-in closet
  for (const [x, s] of [[-0.97, -1]]) { b('walnut', x, 1.0, -4.25, 0.48, 0.05, 2.0); b('walnut', x, 2.0, -4.25, 0.48, 0.05, 2.0); b('walnut', x - s * 0.22, 1.05, -4.25, 0.03, 2.1, 2.0); k.rod('brass', [x, 1.9, -5.2], [x, 1.9, -3.3]); for (let i = 0; i < 15; i++) b(['fabricBlue', 'cream', 'linen', 'kraft', 'black'][(i * 3) % 5], x, 1.47, -5.12 + i * 0.125, 0.4, 0.78, 0.05); for (let i = 0; i < 5; i++) b(['kraft', 'cream'][i % 2], x, 0.18, -5.05 + i * 0.4, 0.34, 0.3, 0.3); }
  // Primary bath: tub under the window, double vanity on the closet wall, walk-in shower at the far end
  k.slab('bathFloor', -3.15, 0.006, -3.68, 2.38, 0.016, 3.32);
  k.slab('bathWall', -3.15, h / 2, -2.025, 2.36, h, 0.02); k.slab('bathWall', -1.975, h / 2, -4.17, 0.02, h, 2.34);
  k.vanity(-2.25, -4.3, -HP, 1.9, 2); for (const z of [-5.27, -3.28]) { k.rod('bathMetal', [-2.0, 1.72, z], [-2.08, 1.72, z], 0.012); k.cyl('glow', -2.08, 1.72, z, 0.04, 0.3); }
  const bowl = new THREE.LatheGeometry([[0.001, 0], [0.31, 0], [0.36, 0.1], [0.41, 0.42], [0.43, 0.57], [0.42, 0.585], [0.395, 0.57], [0.36, 0.3], [0.28, 0.14], [0.001, 0.13]].map((q) => new THREE.Vector2(...q)), 48);
  u.add('tub', bowl, new THREE.Matrix4().makeScale(1, 1, 1.95).setPosition(-3.72, Y1 + 0.01, -4.42), false);
  k.rod('bathMetal', [-3.16, 0, -4.42], [-3.16, 0.92, -4.42], 0.018); k.rod('bathMetal', [-3.16, 0.92, -4.42], [-3.4, 0.9, -4.42], 0.018); k.rod('bathMetal', [-3.16, 0.7, -4.34], [-3.16, 0.7, -4.5], 0.014);
  k.cyl('walnut', -3.16, 0.23, -5.05, 0.17, 0.44, 0.15); k.b('linen', -3.16, 0.48, -5.05, 0.24, 0.07, 0.18); k.b('cream', -3.16, 0.54, -5.05, 0.22, 0.05, 0.16); b('rug', -2.88, 0.022, -4.3, 0.45, 0.018, 1.3);
  k.b('bathTop', -3.84, 0.03, -3.02, 1.02, 0.06, 0.1); k.b('shopglass', -3.33, 1.08, -2.53, 0.015, 2.04, 0.98); k.rod('bathMetal', [-3.33, 2.1, -3.02], [-3.33, 2.1, -2.04], 0.014); k.rod('bathMetal', [-3.33, 0.05, -3.02], [-3.33, 2.1, -3.02], 0.014);
  k.rod('bathMetal', [-3.84, 2.18, -2.03], [-3.84, 2.18, -2.42], 0.014); k.cyl('bathMetal', -3.84, 2.15, -2.45, 0.15, 0.02); k.rod('bathMetal', [-3.52, 1.0, -2.07], [-3.52, 1.75, -2.07], 0.012); k.cyl('bathMetal', -3.84, 1.1, -2.06, 0.05, 0.05); k.b('bathTop', -4.12, 1.2, -2.03, 0.34, 0.34, 0.015); k.cyl('jar', -4.18, 1.14, -2.07, 0.03, 0.15); k.cyl('kraft', -4.06, 1.12, -2.07, 0.03, 0.12);
  k.wc(-2.94, -2.34, Math.PI);
}
