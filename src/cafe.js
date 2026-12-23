// Commercial remodeling: a corner coffee shop. Walnut, cream, brass and Fortress blue throughout.
import * as THREE from 'three';

const T = Math.PI * 2, at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

export function cafe(P) {
  const p = P('shop'), w = 14.5, d = 9.6, h = 4.3, cx = 2.6, cz = -0.3;
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, F = 0.28; // F: finished floor
  const B = (m, x, y, z, a, b, c, rot) => p.box(m, x, y, z, a, b, c, rot, false);
  const cyl = (m, x, y, z, r, t, r2 = r, seg = 20) => p.add(m, new THREE.CylinderGeometry(r2, r, t, seg), at(x, y, z), false);
  const ball = (m, x, y, z, r, sy = 1) => p.add(m, new THREE.SphereGeometry(r, 16, 12), new THREE.Matrix4().makeScale(1, sy, 1).setPosition(x, y, z), false);
  const ring = (m, x, y, z, r, t, rx = 0, ry = 0, arc = T) => p.add(m, new THREE.TorusGeometry(r, t, 8, 28, arc), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z), false);
  // A flat panel that shows its whole texture once.
  const panel = (m, x, y, z, a, b, yaw = 0) => { const g = new THREE.PlaneGeometry(a, b).toNonIndexed(); g.userData.uv = true; p.add(m, g, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), false); };

  /* Shell */
  B('concrete', cx, 0.12, cz, w, 0.24, d); B('terrazzo', cx, 0.26, cz, w - 0.3, 0.04, d - 0.3);
  B('paver', 4.1, 0.05, 2.1, 19.4, 0.16, 16); // plaza over the whole frontage
  B('plaster', cx, h / 2, z0 + 0.1, w, h, 0.2); B('plaster', x0 + 0.1, h / 2, cz, 0.2, h, d);
  B('cream', cx, h - 0.12, cz, w - 0.3, 0.06, d - 0.3);
  B('plaster', cx, h + 0.3, cz, w + 0.3, 0.86, d + 0.3); B('gravel', cx, h + 0.74, cz, w - 0.3, 0.04, d - 0.3);
  B('steel', cx - 3, h + 1.1, cz - 1.5, 2.2, 0.75, 1.5); B('steel', cx + 2, h + 1.0, cz - 2, 1.5, 0.55, 1.5);
  const fz = z1 - 0.1, rx = x1 - 0.1, gh = h - 0.35, gy = 0.25 + gh / 2, door = 3.35;
  for (const x of [x0 + 0.1, -1.95, 0.6, door - 0.75, door + 0.75, 6.8, rx]) B('black', x, gy, fz, 0.07, gh, 0.14);
  for (let i = 0; i <= 3; i++) B('black', rx, gy, z0 + 0.2 + ((d - 0.3) * i) / 3, 0.14, gh, 0.07);
  for (const y of [0.3, h - 0.2]) { B('black', cx, y, fz, w - 0.2, 0.09, 0.14); B('black', rx, y, cz, 0.14, 0.09, d - 0.2); }
  B('black', door, 2.75, fz, 1.5, 0.07, 0.14);
  B('shopglass', cx, gy, fz, w - 0.2, gh, 0.03); B('shopglass', rx, gy, cz, 0.03, gh, d - 0.2);
  B('brass', door + 0.5, 1.4, fz + 0.12, 0.05, 1.1, 0.05); B('fabricBlue', door, 0.29, fz - 0.75, 1.3, 0.02, 0.85);
  // Striped awnings and the sign
  for (const [a, b] of [[x0 + 0.15, 0.6], [6.8 - 4.2 + 1.5, x1 - 0.1]]) {
    const n = Math.round((b - a) / 0.3), s = (b - a) / n;
    for (let i = 0; i < n; i++) { const m = i % 2 ? 'cream' : 'cobalt', x = a + (i + 0.5) * s; B(m, x, h - 0.2, z1 + 0.32, s, 0.05, 0.78, [0.4, 0, 0]); B(m, x, h - 0.41, z1 + 0.67, s, 0.15, 0.03); }
  }
  panel('cafeSign', door - 0.98, h + 0.3, z1 + 0.17, 2.9, 0.62);
  for (const x of [door - 2.1, door + 0.15]) { p.rod('brass', [x, h + 0.78, z1 + 0.16], [x, h + 0.9, z1 + 0.5], 0.02); ball('brass', x, h + 0.88, z1 + 0.52, 0.09); }

  /* Bar: tiled wall, shelves, menu boards */
  const bw = 7.6, bx = x0 + 0.3 + bw / 2; // back bar runs from the left wall
  B('tile', bx, 1.75, z0 + 0.23, bw, 2.95, 0.06);
  B('walnut', bx, 0.72, z0 + 0.55, bw, 0.88, 0.6); B('stone', bx, 1.18, z0 + 0.56, bw + 0.04, 0.05, 0.66);
  for (let i = 1; i < 9; i++) B('brass', bx - bw / 2 + (bw * i) / 9 - 0.08, 0.95, z0 + 0.87, 0.02, 0.16, 0.02);
  for (const y of [1.82, 2.32]) {
    B('walnut', bx - 1.9, y, z0 + 0.4, 3.4, 0.05, 0.3); B('walnut', bx + 1.95, y, z0 + 0.4, 3.3, 0.05, 0.3);
    for (const x of [-3.4, -0.4, 0.5, 3.4]) B('brass', bx + x, y - 0.09, z0 + 0.4, 0.025, 0.14, 0.26);
  }
  const shelf = (x, y, n, f) => { for (let i = 0; i < n; i++) f(x + i, y); };
  for (let i = 0; i < 9; i++) { const x = bx - 3.45 + i * 0.21; B(i % 3 === 1 ? 'fabricBlue' : 'kraft', x, 1.98, z0 + 0.4, 0.15, 0.27, 0.11); B('cream', x, 1.97, z0 + 0.458, 0.09, 0.08, 0.005); }
  for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) cyl('cream', bx - 1.35 + i * 0.13, 1.89 + k * 0.085, z0 + 0.4, 0.045, 0.08, 0.055, 12);
  for (let i = 0; i < 9; i++) { const x = bx + 0.5 + i * 0.17; cyl(i % 4 === 2 ? 'cobalt' : 'syrup', x, 1.96, z0 + 0.4, 0.045, 0.22, 0.045, 12); cyl('brass', x, 2.11, z0 + 0.4, 0.016, 0.08, 0.016, 8); }
  for (let i = 0; i < 6; i++) { cyl('jar', bx + 2.2 + i * 0.22, 1.95, z0 + 0.4, 0.075, 0.2, 0.075, 14); cyl('walnut', bx + 2.2 + i * 0.22, 2.07, z0 + 0.4, 0.08, 0.035, 0.08, 14); }
  for (let i = 0; i < 7; i++) cyl(i % 2 ? 'cream' : 'cobalt', bx - 3.3 + i * 0.2, 2.42, z0 + 0.4, 0.07, 0.15, 0.08, 14);
  plant(bx - 1.2, 2.35, z0 + 0.42, 0.24); plant(bx + 0.75, 2.35, z0 + 0.42, 0.2); plant(bx + 3.2, 2.35, z0 + 0.42, 0.24);
  for (let i = 0; i < 6; i++) B(i % 2 ? 'kraft' : 'fabricBlue', bx + 1.4 + i * 0.2, 2.48, z0 + 0.4, 0.15, 0.27, 0.11);
  for (let i = 0; i < 3; i++) { const x = bx - 2.45 + i * 2.45; B('walnut', x, 3.18, z0 + 0.62, 2.2, 0.92, 0.05, [0.12, 0, 0]); panel(`menu${i}`, x, 3.18, z0 + 0.665, 2.08, 0.8); }
  // Behind the bar: brewer, sink and cups
  B('steel', bx - 2.7, 1.45, z0 + 0.5, 0.5, 0.5, 0.36); B('black', bx - 2.7, 1.42, z0 + 0.69, 0.4, 0.25, 0.02);
  for (const s of [-0.12, 0.12]) cyl('jar', bx - 2.7 + s, 1.29, z0 + 0.75, 0.08, 0.16, 0.06);
  p.rod('brass', [bx, 1.2, z0 + 0.42], [bx, 1.55, z0 + 0.42], 0.018); ring('brass', bx, 1.55, z0 + 0.52, 0.1, 0.016, 0, Math.PI / 2, Math.PI);
  for (let i = 0; i < 5; i++) cyl('kraft', bx + 1.1 + i * 0.13, 1.36, z0 + 0.5, 0.045, 0.3, 0.055, 12);

  // Front counter in fluted walnut
  const kz = z0 + 2.35, kw = 6.2, kx = x0 + 0.95 + kw / 2;
  B('walnut', kx, 0.78, kz, kw, 1.0, 0.72); B('stone', kx, 1.31, kz, kw + 0.12, 0.07, 0.86); B('brass', kx, 0.36, kz + 0.385, kw, 0.12, 0.02);
  for (let i = 0; i < 62; i++) cyl('walnut', kx - kw / 2 + 0.05 + i * (kw / 62), 0.84, kz + 0.37, 0.036, 0.84, 0.036, 8);
  for (let i = 0; i < 7; i++) cyl('walnut', kx + kw / 2 + 0.005, 0.84, kz - 0.3 + i * 0.1, 0.036, 0.84, 0.036, 8);
  espresso(kx - 1.55, 1.345, kz); grinder(kx - 2.5, 1.345, kz); grinder(kx - 2.78, 1.345, kz);
  // Till, tip jar, cup stacks
  B('walnut', kx + 0.12, 1.42, kz + 0.02, 0.2, 0.15, 0.2); B('black', kx + 0.12, 1.6, kz - 0.02, 0.42, 0.3, 0.025, [-0.35, 0, 0]); cyl('jar', kx + 0.52, 1.44, kz + 0.18, 0.07, 0.18);
  for (let i = 0; i < 3; i++) cyl(i === 1 ? 'cobalt' : 'cream', kx - 0.62 + i * 0.13, 1.5, kz - 0.18, 0.045, 0.32, 0.058, 12);
  // Pastry case
  const cxs = kx + 2.05, cw = 1.75;
  B('walnut', cxs, 1.38, kz, cw, 0.07, 0.72);
  B('shopglass', cxs, 1.72, kz + 0.35, cw, 0.62, 0.015); B('shopglass', cxs, 2.03, kz, cw, 0.015, 0.7);
  for (const s of [-1, 1]) { B('shopglass', cxs + (s * cw) / 2, 1.72, kz, 0.015, 0.62, 0.7); for (const q of [-1, 1]) B('brass', cxs + (s * cw) / 2, 1.72, kz + q * 0.35, 0.025, 0.64, 0.025); }
  for (const q of [-1, 1]) B('brass', cxs, 2.04, kz + q * 0.35, cw, 0.025, 0.025);
  B('stone', cxs, 1.72, kz - 0.03, cw - 0.06, 0.02, 0.5);
  for (let i = 0; i < 8; i++) for (const q of [0.05, 0.22]) ring('pastry', cxs - 0.72 + i * 0.205, 1.46, kz + q, 0.055, 0.03, Math.PI / 2.3, 0, 4);
  for (let i = 0; i < 4; i++) ball('pastry', cxs - 0.7 + i * 0.17, 1.77, kz + 0.1, 0.065, 0.75);
  for (let i = 0; i < 4; i++) { cyl('cream', cxs + 0.02 + i * 0.15, 1.77, kz + 0.1, 0.045, 0.07, 0.055, 12); ball('choc', cxs + 0.02 + i * 0.15, 1.82, kz + 0.1, 0.056, 0.7); }
  cyl('cream', cxs + 0.7, 1.77, kz + 0.02, 0.12, 0.08); cyl('choc', cxs + 0.7, 1.82, kz + 0.02, 0.12, 0.03);
  // Globe pendants over the counter
  for (let i = 0; i < 4; i++) pendant(kx - 2.3 + i * 1.5, 2.85, kz + 0.1);

  /* Seating */
  // Window tables
  for (const [x, z] of [[5.45, 3.05], [8.1, 3.05], [8.1, 0.75]]) { cafeTable(x, z); cafeChair(x - 0.72, z, Math.PI / 2); cafeChair(x + 0.72, z, -Math.PI / 2); }
  // Channel-back banquette along the back wall
  const qx = 6.75, qw = 5.6, qz = z0 + 0.62;
  B('walnut', qx, 0.4, qz, qw, 0.24, 0.62); B('fabricBlue', qx, 0.6, qz + 0.03, qw, 0.17, 0.66);
  for (let i = 0; i < 28; i++) cyl('fabricBlue', qx - qw / 2 + 0.1 + i * 0.2, 0.98, qz - 0.22, 0.1, 0.62, 0.1, 10);
  B('walnut', qx, 1.32, qz - 0.26, qw, 0.06, 0.26);
  for (let i = 0; i < 3; i++) { const x = qx - 1.85 + i * 1.85; cafeTable(x, qz + 0.86, 0.36); cafeChair(x, qz + 1.55, Math.PI); }
  for (let i = 0; i < 3; i++) { const x = qx - 1.85 + i * 1.85; B('walnut', x, 2.3, z0 + 0.24, 1.0, 1.25, 0.05); panel(`art${i}`, x, 2.3, z0 + 0.27, 0.92, 1.17); }
  for (const s of [-0.925, 0.925]) { B('brass', qx + s, 2.25, z0 + 0.25, 0.06, 0.3, 0.05); ball('glow', qx + s, 2.45, z0 + 0.34, 0.1); }
  // Shared table with stools
  B('walnut', 3.55, 1.0, 1.0, 2.7, 0.07, 0.85); for (const s of [-1.1, 1.1]) for (const q of [-0.3, 0.3]) B('black', 3.55 + s, 0.63, 1.0 + q, 0.05, 0.7, 0.05); B('black', 3.55, 0.45, 1.0, 2.2, 0.04, 0.04);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) stool(2.55 + i * 0.67, 1.0 + s * 0.75);
  for (const x of [2.75, 3.55, 4.35]) pendant(x, 2.55, 1.0, 0.15);
  cup(2.9, 1.04, 1.15); cup(4.2, 1.04, 0.85); B('cream', 3.6, 1.05, 1.2, 0.3, 0.02, 0.22, [0, 0.3, 0]); cyl('cobalt', 3.55, 1.13, 0.95, 0.07, 0.18, 0.05); plant(3.55, 1.12, 0.95, 0.17, false);
  // Lounge corner in the window
  B('rug', -2.55, 0.295, 2.45, 2.9, 0.025, 2.3); armchair(-3.5, 2.7, Math.PI / 2.4); armchair(-1.65, 2.7, -Math.PI / 2.4);
  cyl('walnut', -2.58, 0.66, 2.75, 0.42, 0.05, 0.42, 28); cyl('brass', -2.58, 0.46, 2.75, 0.03, 0.36); cyl('brass', -2.58, 0.3, 2.75, 0.22, 0.03); cup(-2.72, 0.69, 2.82); cup(-2.42, 0.69, 2.66);
  // Retail shelf on the left wall
  for (const y of [0.55, 1.1, 1.65, 2.2]) B('walnut', x0 + 0.42, y, 0.95, 0.4, 0.05, 2.0);
  for (const z of [-0.05, 1.95]) B('brass', x0 + 0.42, 1.25, z, 0.36, 1.95, 0.03);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const z = 0.12 + i * 0.235, y = 0.575 + j * 0.55; if (j === 1 && i > 3) cyl(i % 2 ? 'cobalt' : 'cream', x0 + 0.45, y + 0.09, z, 0.07, 0.18, 0.075, 14); else { B((i + j) % 3 ? 'kraft' : 'fabricBlue', x0 + 0.45, y + 0.16, z, 0.13, 0.31, 0.17); B('cream', x0 + 0.518, y + 0.15, z, 0.005, 0.1, 0.1); } }
  plant(x0 + 0.44, 2.26, 0.4, 0.26); plant(x0 + 0.44, 2.26, 1.5, 0.22);
  tree(x0 + 0.65, 3.75, 1); tree(9.25, -1.35, 1.1); tree(1.35, 3.8, 0.8);

  /* Outside the door */
  for (const s of [-1.25, 1.2]) { B('walnut', door + s, 0.32, z1 + 0.42, 0.46, 0.5, 0.46); leaves(door + s, 0.5, z1 + 0.42, 0.42, 22); }
  for (const [x, z] of [[-1.6, 7.2], [6.6, 7.2], [10, 7.6]]) { // tables on the plaza
    p.frame(0, -0.15, 0); cafeTable(x, z, 0.46); p.frame(); cafeChair(x - 0.78, z, Math.PI / 2); cafeChair(x + 0.78, z, -Math.PI / 2);
    p.frame(); cyl('black', x, 1.4, z, 0.025, 2.5); p.add('cobalt', new THREE.ConeGeometry(1.35, 0.5, 8), at(x, 2.75, z), false); cyl('cream', x, 2.48, z, 1.36, 0.04, 1.36, 8);
  }
  return p.done();

  function pendant(x, y, z, r = 0.17) { p.rod('black', [x, h - 0.15, z], [x, y + r, z], 0.01); cyl('brass', x, y + r, z, 0.055, 0.09); ball('glow', x, y, z, r); }
  function cup(x, y, z) { cyl('cream', x, y + 0.008, z, 0.08, 0.012, 0.085); cyl('cream', x, y + 0.05, z, 0.034, 0.07, 0.05, 14); cyl('choc', x, y + 0.083, z, 0.043, 0.006, 0.043, 14); }
  function cafeTable(x, z, r = 0.42) { cyl('stone', x, 1.0, z, r, 0.04, r, 32); cyl('brass', x, 0.975, z, r + 0.008, 0.02, r + 0.008, 32); cyl('black', x, 0.63, z, 0.032, 0.7); cyl('black', x, 0.3, z, 0.24, 0.03, 0.2, 24); cup(x + 0.12, 1.02, z + 0.1); cyl('cobalt', x - 0.14, 1.07, z - 0.1, 0.035, 0.1, 0.028, 12); ball('plant', x - 0.14, 1.16, z - 0.1, 0.06); }
  function cafeChair(x, z, yaw) { // bentwood: round seat, hooped back
    p.frame(x, z > 5 ? 0.13 : F, z, yaw); cyl('walnut', 0, 0.46, 0, 0.21, 0.04, 0.21, 22); cyl('fabricBlue', 0, 0.49, 0, 0.18, 0.03, 0.18, 22);
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) p.rod('walnut', [a * 0.19, 0, b * 0.19], [a * 0.14, 0.45, b * 0.14], 0.016, 8);
    for (const a of [-1, 1]) p.rod('walnut', [a * 0.17, 0.45, -0.13], [a * 0.18, 0.74, -0.2], 0.016, 8);
    ring('walnut', 0, 0.74, -0.2, 0.18, 0.017, 0, 0, Math.PI); ring('walnut', 0, 0.68, -0.19, 0.1, 0.012); p.frame();
  }
  function stool(x, z) { p.frame(x, F, z); cyl('walnut', 0, 0.52, 0, 0.17, 0.05, 0.17, 22); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * T / 4, c = Math.cos(a), s = Math.sin(a); p.rod('black', [c * 0.19, 0, s * 0.19], [c * 0.11, 0.5, s * 0.11], 0.013, 6); } ring('brass', 0, 0.2, 0, 0.16, 0.01, Math.PI / 2); p.frame(); }
  function armchair(x, z, yaw) {
    p.frame(x, F, z, yaw); B('fabricBlue', 0, 0.28, 0.02, 0.78, 0.22, 0.72); B('fabricBlue', 0, 0.42, 0.06, 0.56, 0.12, 0.6);
    for (const s of [-1, 1]) { B('fabricBlue', s * 0.36, 0.44, 0, 0.13, 0.36, 0.74); for (const q of [-0.28, 0.28]) p.rod('walnut', [s * 0.32, 0, q], [s * 0.3, 0.18, q], 0.02, 8); }
    B('fabricBlue', 0, 0.6, -0.33, 0.82, 0.58, 0.14, [-0.14, 0, 0]); B('cream', 0.05, 0.6, -0.17, 0.4, 0.3, 0.1, [-0.3, 0, 0.08]); p.frame();
  }
  function espresso(x, y, z) { // two-group machine, working side to the barista
    B('cobalt', x, y + 0.27, z, 1.0, 0.36, 0.5); B('steel', x, y + 0.07, z, 1.02, 0.08, 0.54); B('brass', x, y + 0.27, z + 0.255, 0.96, 0.03, 0.01); B('steel', x, y + 0.465, z, 0.98, 0.03, 0.48);
    for (const s of [-0.45, 0.45]) for (const q of [-0.2, 0.2]) cyl('steel', x + s, y + 0.02, z + q, 0.03, 0.04);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) cyl('cream', x - 0.38 + i * 0.15, y + 0.52 + k * 0.065, z - 0.08 + 0.1 * (i % 2), 0.04, 0.06, 0.052, 12);
    for (const s of [-0.24, 0.24]) { cyl('steel', x + s, y + 0.18, z - 0.28, 0.05, 0.08); p.rod('walnut', [x + s, y + 0.15, z - 0.3], [x + s, y + 0.13, z - 0.48], 0.018, 8); }
  }
  function grinder(x, y, z) { B('black', x, y + 0.18, z, 0.18, 0.36, 0.24); cyl('jar', x, y + 0.46, z, 0.06, 0.2, 0.1); cyl('choc', x, y + 0.42, z, 0.058, 0.1, 0.078); cyl('black', x, y + 0.57, z, 0.1, 0.02); }
  function plant(x, y, z, r, pot = true) { if (pot) cyl('cream', x, y + r * 0.35, z, r * 0.36, r * 0.7, r * 0.46, 16); leaves(x, y + r * 0.7, z, r, 12); }
  function leaves(x, y, z, r, n) {
    for (let i = 0; i < n; i++) { const a = i * 2.4, t = 0.35 + 0.75 * ((i * 0.618) % 1), g = new THREE.SphereGeometry(r * 0.5, 8, 6);
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -a, t, 'YXZ')), s = new THREE.Matrix4().makeScale(0.42, 1.25, 0.12);
      const o = new THREE.Vector3(0, r * 0.62, 0).applyMatrix4(m); p.add(i % 3 ? 'plant' : 'plant2', g, m.multiply(s).setPosition(x - o.x * -1, y + o.y, z + o.z), false); }
  }
  function tree(x, z, s) { cyl('cream', x, F + 0.22 * s, z, 0.2 * s, 0.44 * s, 0.26 * s, 24); cyl('choc', x, F + 0.43 * s, z, 0.24 * s, 0.03, 0.24 * s, 24);
    for (const [a, b, q] of [[0, 1.0, 0], [0.14, 1.35, 0.06], [-0.12, 1.55, -0.05]]) { p.rod('walnut', [x, F + 0.4 * s, z], [x + a * s, F + b * s, z + q * s], 0.016 * s, 6); leaves(x + a * s, F + (b - 0.1) * s, z + q * s, 0.42 * s, 13); } }
}
