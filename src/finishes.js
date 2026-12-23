// Everything in the wardrobe. A finish says what a material looks like; a category says which part of the house wears it.
// Walls, tiles, cabinets, countertops and metals are shared lists, so anything that works in one place can go in the others.
import { canvasTex, grain, speckle, range, rnd } from './kit.js';

const SIZE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 512 : 1024;
const once = (f) => { let t; return (m) => (t ??= f(m)); };
const draw = (f) => once(() => canvasTex(SIZE, (g, s) => { g.scale(s / 1024, s / 1024); f(g, 1024); }));
const wood = (a, b, n = 120) => once(() => grain(a, b, n));
const hsl = (h, s, l) => `hsl(${range(...h)} ${range(...s)}% ${range(...l)}%)`;
const dust = (g, s, n = 7000, a = 0.08) => { for (let i = 0; i < n; i++) { g.globalAlpha = rnd() * a; g.fillStyle = rnd() > 0.5 ? '#fff' : '#000'; g.fillRect(rnd() * s, rnd() * s, range(1, 6), range(1, 3)); } g.globalAlpha = 1; };

/* ---------- Patterns. One texture covers 1.6 m. ---------- */
const courses = ({ cols, rows, joint, gap = 5, h, s: sat, l, half = true, shade = 0, round = 0 }) => draw((g, s) => {
  g.fillStyle = joint; g.fillRect(0, 0, s, s); const a = s / cols, b = s / rows;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const c = hsl(h, sat, l), x0 = x * a + (half && y % 2 ? a / 2 : 0);
    for (const o of [0, -s]) {
      const r = [x0 + o + gap / 2, y * b + gap / 2, a - gap, b - gap]; g.fillStyle = c; g.fillRect(...r);
      if (shade) { const k = g.createLinearGradient(0, r[1], 0, r[1] + r[3]); k.addColorStop(0, `rgba(0,0,0,${shade})`); k.addColorStop(0.5, 'rgba(0,0,0,0)'); k.addColorStop(1, `rgba(255,255,255,${shade * 0.35})`); g.fillStyle = k; g.fillRect(...r); }
      if (round) { const k = g.createLinearGradient(r[0], 0, r[0] + r[2], 0); k.addColorStop(0, `rgba(0,0,0,${round})`); k.addColorStop(0.45, `rgba(255,255,255,${round * 0.45})`); k.addColorStop(1, `rgba(0,0,0,${round})`); g.fillStyle = k; g.fillRect(...r); }
    }
  }
  dust(g, s);
});
const ashlar = (joint, h, sat, l, rows = 9, n = 5) => draw((g, s) => {
  g.fillStyle = joint; g.fillRect(0, 0, s, s); const b = s / rows;
  for (let y = 0; y < rows; y++) { const w = Array.from({ length: n }, () => range(0.6, 1.5)), t = w.reduce((p, q) => p + q); let x = 0; for (const q of w) { const d = (q / t) * s; g.fillStyle = hsl(h, sat, l); g.fillRect(x + 2, y * b + 2, d - 4, b - 4); x += d; } }
  dust(g, s, 12000, 0.1);
});
const field = draw((g, s) => { // rounded fieldstones packed in mortar
  g.fillStyle = '#8d877c'; g.fillRect(0, 0, s, s); const n = 8, a = s / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const cx = (x + 0.5 + (y % 2) * 0.5) * a + range(-10, 10), cy = (y + 0.5) * a + range(-8, 8), r = Array.from({ length: 9 }, () => range(0.46, 0.6) * a), c = rnd() > 0.35 ? hsl([28, 42], [8, 20], [42, 66]) : hsl([200, 220], [4, 9], [40, 58]);
    for (const ox of [0, -s, s]) for (const oy of [0, -s, s]) { const p = r.map((q, i) => { const t = (i / 9) * Math.PI * 2; return [cx + ox + Math.cos(t) * q * 1.08, cy + oy + Math.sin(t) * q * 0.92]; }); g.fillStyle = c; g.beginPath(); p.forEach((q, i) => { const m = p[(i + 1) % 9], e = [(q[0] + m[0]) / 2, (q[1] + m[1]) / 2]; i ? g.quadraticCurveTo(...q, ...e) : g.moveTo(...e); }); const f = p[0], e = [(f[0] + p[1][0]) / 2, (f[1] + p[1][1]) / 2]; g.quadraticCurveTo(...f, ...e); g.fill(); }
  }
  dust(g, s, 14000, 0.12);
});
const veins = (base, vein, n, alpha, tile = 0) => draw((g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s); g.strokeStyle = vein; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x0 = rnd() * s, y0 = rnd() * s, slope = range(0.5, 1.1), p = [[0, 0]]; for (let k = 1; k < 26; k++) p.push([k * 26, k * 26 * slope + range(-24, 24)]);
    const w = range(1, 7), al = range(0.25, 1) * alpha;
    for (const [m, q] of [[6, 0.12], [2.2, 0.3], [0.7, 0.8]]) for (const ox of [0, -s]) for (const oy of [0, -s]) { g.globalAlpha = al * q; g.lineWidth = w * m; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x0 + x + ox, y0 + y + oy)); g.stroke(); }
  }
  g.globalAlpha = 0.35; g.lineWidth = 4; g.strokeStyle = '#8d8a85'; for (let i = 0; i < tile; i++) { const q = (i * s) / tile + 2; g.beginPath(); g.moveTo(q, 0); g.lineTo(q, s); g.moveTo(0, q); g.lineTo(s, q); g.stroke(); } g.globalAlpha = 1;
});
const travertine = draw((g, s) => {
  g.fillStyle = '#d9c6a8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 150; i++) { const y = rnd() * s, h = range(2, 26); g.globalAlpha = range(0.05, 0.22); g.fillStyle = rnd() > 0.5 ? '#f0e4cf' : '#b2946c'; g.fillRect(0, y, s, h); }
  for (let i = 0; i < 500; i++) { g.globalAlpha = range(0.15, 0.4); g.fillStyle = '#8f7350'; g.fillRect(rnd() * s, rnd() * s, range(4, 26), range(1, 4)); }
  g.globalAlpha = 0.4; g.fillStyle = '#a48b68'; for (const q of [0, 512]) { g.fillRect(q, 0, 4, s); g.fillRect(0, q, s, 4); } g.globalAlpha = 1;
});
const hex = (joint, h, sat, l) => draw((g, s) => {
  g.fillStyle = joint; g.fillRect(0, 0, s, s); const nx = 14, ny = 16, a = s / nx, b = s / ny, R = b / 1.5;
  for (let y = -1; y <= ny; y++) for (let x = -1; x <= nx; x++) { const cx = (x + 0.5 + (y & 1) * 0.5) * a, cy = (y + 0.5) * b; g.fillStyle = hsl(h, sat, l); g.beginPath(); for (let i = 0; i < 6; i++) { const t = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(cx + Math.cos(t) * (a / 1.732 - 3.5), cy + Math.sin(t) * (R - 3.5)); } g.fill(); }
});
const checker = (a, b, n = 4) => draw((g, s) => { const k = s / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * k, y * k, k, k); } dust(g, s, 9000, 0.06); g.globalAlpha = 0.4; g.fillStyle = '#8d8a85'; for (let i = 0; i < n; i++) { g.fillRect(i * k - 1, 0, 3, s); g.fillRect(0, i * k - 1, s, 3); } g.globalAlpha = 1; });
const herring = (joint, h, sat, l, reps = 2, n = 4, gap = 3, streak = 0.16) => draw((g, s) => { // planks at right angles, stepping one along each row
  const N = 2 * n * reps, u = s / N; g.fillStyle = joint; g.fillRect(0, 0, s, s);
  const plank = (x, y, w, d) => { const c = hsl(h, sat, l), k = Array.from({ length: 7 }, () => [rnd(), range(0.3, 1) * streak]); for (const ox of [0, -s]) for (const oy of [0, -s]) { const X = x * u + ox + gap / 2, Y = y * u + oy + gap / 2, W = w * u - gap, D = d * u - gap; g.fillStyle = c; g.fillRect(X, Y, W, D); g.fillStyle = '#2b170c'; for (const [p, a] of k) { g.globalAlpha = a; w > d ? g.fillRect(X, Y + p * D * 0.95, W, 1.5) : g.fillRect(X + p * W * 0.95, Y, 1.5, D); } g.globalAlpha = 1; } };
  for (let r = 0; r < N; r++) for (let m = 0; m < reps; m++) { plank((r + 2 * n * m) % N, r, n, 1); plank((r + 2 * n - 1 + 2 * n * m) % N, r, 1, n); }
});
const star = draw((g, s) => { // encaustic cement tile, 20 cm
  const n = 8, k = s / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.save(); g.translate((x + 0.5) * k, (y + 0.5) * k); g.fillStyle = '#efe9dc'; g.fillRect(-k / 2, -k / 2, k, k); g.fillStyle = '#2f5a86'; g.beginPath(); for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8, r = k * (i % 2 ? 0.2 : 0.46); g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.fill(); g.fillStyle = '#d79a4a'; g.beginPath(); g.arc(0, 0, k * 0.1, 0, 7); g.fill(); g.fillStyle = '#2f5a86'; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo((a * k) / 2, (b * k) / 2); g.arc((a * k) / 2, (b * k) / 2, k * 0.16, 0, 7); g.fill(); } g.strokeStyle = '#bdb6a6'; g.lineWidth = 2; g.strokeRect(-k / 2, -k / 2, k, k); g.restore(); }
  dust(g, s, 6000, 0.08);
});
const blocks = draw((g, s) => { for (let y = 0; y < 14; y++) { g.fillStyle = hsl([26, 32], [30, 42], [48, 62]); g.fillRect(0, (y * s) / 14, s, s / 14 + 1); } g.fillStyle = '#3a200e'; for (let i = 0; i < 400; i++) { g.globalAlpha = 0.08; g.fillRect(rnd() * s, rnd() * s, range(30, 200), 2); } g.globalAlpha = 1; });
const chips = (base, cols) => draw((g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < 1100; i++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; g.save(); g.translate(rnd() * s, rnd() * s); g.rotate(rnd() * 6); g.fillRect(0, 0, range(4, 15), range(3, 10)); g.restore(); } });
const mottle = (base, cols, n, r, a) => draw((g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { const x = rnd() * s, y = rnd() * s, q = range(...r); g.globalAlpha = range(0.3, 1) * a; g.fillStyle = cols[(rnd() * cols.length) | 0]; for (const ox of [0, -s, s]) for (const oy of [0, -s, s]) { if (x + ox < -q || x + ox > s + q || y + oy < -q || y + oy > s + q) continue; g.beginPath(); g.arc(x + ox, y + oy, q, 0, 7); g.fill(); } } g.globalAlpha = 1; });
const solar = draw((g, s) => { g.fillStyle = '#0a0f1a'; g.fillRect(0, 0, s, s); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = hsl([214, 222], [40, 50], [13, 16]); g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122); g.fillStyle = '#5b7196'; g.globalAlpha = 0.35; for (const q of [32, 64, 96]) g.fillRect(x * 128 + q, y * 128 + 3, 1.5, 122); g.globalAlpha = 1; } });
const lapped = draw((g, s) => { const n = 10, b = s / n; for (let y = 0; y < n; y++) { const k = g.createLinearGradient(0, y * b, 0, y * b + b); k.addColorStop(0, '#8b8b8b'); k.addColorStop(0.1, '#dcdcdc'); k.addColorStop(0.8, '#ffffff'); k.addColorStop(0.95, '#f4f4f4'); k.addColorStop(0.96, '#7a7a7a'); k.addColorStop(1, '#707070'); g.fillStyle = k; g.fillRect(0, y * b, s, b); } });

/* ---------- Finishes: [key, name, family, material, look] ---------- */
const O = (key, name, family, m, look) => ({ key, name, family, m, look });
const paintd = (color, roughness = 0.55) => ({ color, roughness });
const W = { cedar: (m) => m.cedar.map, honey: wood('#c78f51', '#6e3f17'), walnut: wood('#5d3d29', '#22120a'), silver: wood('#a19c93', '#57524b'), charred: wood('#2a2a2b', '#000000', 170), oak: wood('#d0b48d', '#8a6a45'), dark: (m) => m.walnut.map };
const terrazzo = chips('#e6e0d6', ['#b9b1a5', '#8d8477', '#f7f3ec', '#7d97c4', '#b98d63']);
const marble = veins('#f1f0ee', '#6d7278', 9, 0.7), nero = veins('#1b1c1f', '#e8e3d9', 8, 0.6), soap = veins('#4a5354', '#c3cccb', 5, 0.35), crete = once(() => speckle('#a7a9a8', 0.1, 9000, 4));

const bb = (k, n, color) => O('bb-' + k, n, 'Board and batten', { batten: true, color, roughness: 0.75 }, 'batten');
const lap = (k, n, color) => O('lap-' + k, n, 'Lap siding', { map: lapped, color, roughness: 0.75 });
const stucco = (k, n, color) => O('stucco-' + k, n, 'Stucco', { color, roughness: 0.95, stucco: true });
const brick = (k, n, joint, h, s, l) => O('brick-' + k, n, 'Brick', { map: courses({ cols: 8, rows: 22, joint, gap: 6, h, s, l }), roughness: 0.9 });
const stone = (k, n, map) => O(k, n, 'Stone', { map, roughness: 0.9 });
const board = (k, n) => O(k, n, 'Wood', { boards: true, map: W[k], roughness: 0.7 }, 'board');
const WALLS = [
  bb('white', 'Soft white', '#f4f5f2'), bb('cream', 'Cream', '#ece2cc'), bb('sage', 'Sage', '#8f9c86'), bb('blue', 'Slate blue', '#667d92'), bb('navy', 'Navy', '#22344f'), bb('charcoal', 'Charcoal', '#34383c'), bb('black', 'Black', '#17191b'),
  lap('white', 'White', '#f7f7f4'), lap('greige', 'Greige', '#c9beac'), lap('grey', 'Dove gray', '#a9afb2'), lap('blue', 'Harbor blue', '#8aa5ba'), lap('green', 'Forest', '#40584a'), lap('yellow', 'Butter', '#ecd592'),
  stucco('white', 'Chalk white', '#f6f3ec'), stucco('sand', 'Warm sand', '#e2d0b4'), stucco('clay', 'Desert clay', '#c58c6c'), stucco('grey', 'Cool gray', '#b3b6b6'),
  brick('red', 'Red brick', '#b9aa98', [9, 17], [36, 50], [32, 45]), brick('white', 'Painted white', '#cfccc4', [40, 48], [6, 14], [87, 94]), brick('wash', 'Whitewashed', '#d9d2c6', [14, 26], [14, 28], [64, 84]), brick('buff', 'Buff', '#c9bda6', [30, 38], [30, 44], [58, 72]), brick('charcoal', 'Charcoal brick', '#1f2022', [210, 230], [3, 8], [20, 31]),
  stone('limestone', 'Limestone', (m) => m.limestone.map), stone('ledge', 'Gray ledgestone', ashlar('#4b4e50', [200, 220], [3, 9], [42, 64], 14, 5)), stone('fieldstone', 'Fieldstone', field), stone('sandstone', 'Sandstone', ashlar('#a58b68', [32, 38], [32, 46], [62, 76])), stone('basalt', 'Basalt', ashlar('#1b1d20', [210, 225], [4, 9], [19, 31], 12, 4)),
  board('cedar', 'Cedar'), board('honey', 'Honey stain'), board('walnut', 'Walnut stain'), board('silver', 'Silvered'), board('charred', 'Charred'),
  O('corten', 'Weathered steel', 'Metal', { map: mottle('#8a4a28', ['#b5652f', '#6a3218', '#a2552a', '#4c2413'], 900, [6, 60], 0.16), roughness: 0.85 }), O('zinc', 'Zinc panel', 'Metal', { map: courses({ cols: 2, rows: 4, joint: '#5a6268', gap: 5, h: [200, 210], s: [5, 9], l: [58, 63], half: false }), roughness: 0.45, metalness: 0.45 }),
];

const PAINT = (extra = []) => [...extra, O('white', 'White', 'Painted', paintd('#f1f1ed')), O('cream', 'Cream', 'Painted', paintd('#e9dfc9')), O('fog', 'Fog blue', 'Painted', paintd('#a9bac6')), O('sage', 'Sage', 'Painted', paintd('#84937c')), O('green', 'Forest green', 'Painted', paintd('#24483a')), O('teal', 'Teal', 'Painted', paintd('#1f6269')), O('navy', 'Navy', 'Painted', paintd('#1f3254')), O('cobalt', 'Cobalt', 'Painted', { color: '#0b4bb8', roughness: 0.42, metalness: 0.1 }), O('clay', 'Clay pink', 'Painted', paintd('#b9836b')), O('black', 'Soft black', 'Painted', paintd('#292b2d'))];
const CABINETS = PAINT([O('walnut', 'Walnut', 'Wood', { map: W.dark, roughness: 0.5 }), O('oak', 'White oak', 'Wood', { map: W.oak, roughness: 0.55 }), O('ash', 'Black ash', 'Wood', { map: W.charred, roughness: 0.5 })]);
const TOPS = [
  O('quartz', 'White quartz', 'Polished', { color: '#f4f4f2', roughness: 0.25 }), O('marble', 'Veined marble', 'Polished', { map: marble, roughness: 0.2 }), O('black-marble', 'Black marble', 'Polished', { map: nero, roughness: 0.2 }), O('green-marble', 'Green marble', 'Polished', { map: veins('#2b4a3d', '#cfdccf', 10, 0.6), roughness: 0.2 }),
  O('granite', 'Speckled granite', 'Polished', { map: chips('#8f8a84', ['#2c2b2b', '#c9c2b8', '#5e5955', '#e4ded4', '#7c5f4b']), roughness: 0.25 }), O('terrazzo', 'Terrazzo', 'Polished', { map: terrazzo, roughness: 0.35 }),
  O('soapstone', 'Soapstone', 'Honed', { map: soap, roughness: 0.6 }), O('travertine', 'Travertine', 'Honed', { map: travertine, roughness: 0.6 }), O('concrete', 'Concrete', 'Honed', { map: crete, roughness: 0.7 }), O('butcher', 'Butcher block', 'Wood', { map: blocks, roughness: 0.55 }),
];
const sq = (k, n, joint, h, s, l) => O('zel-' + k, n, 'Handmade squares', { map: courses({ cols: 16, rows: 16, joint, gap: 4, h, s, l, half: false }), roughness: 0.18 });
const TILES = [
  sq('pearl', 'Pearl', '#d5d2ca', [38, 50], [12, 24], [86, 95]), sq('sky', 'Sky', '#dfe5e8', [200, 208], [24, 38], [66, 80]), sq('cobalt', 'Cobalt', '#c9d3df', [214, 222], [58, 74], [32, 46]), sq('emerald', 'Emerald', '#c3cfc6', [152, 164], [34, 50], [22, 36]), sq('terra', 'Terracotta', '#d8c4b0', [12, 20], [44, 58], [46, 60]),
  O('subway', 'White subway', 'Classic', { map: courses({ cols: 10, rows: 20, joint: '#c6c8c8', gap: 4, h: [60, 80], s: [2, 5], l: [94, 97] }), roughness: 0.15 }), O('subway-grey', 'Gray subway', 'Classic', { map: courses({ cols: 10, rows: 20, joint: '#e3e4e3', gap: 4, h: [200, 210], s: [4, 8], l: [58, 66] }), roughness: 0.15 }), O('herring-marble', 'Marble herringbone', 'Classic', { map: herring('#cfccc6', [40, 60], [2, 6], [84, 95], 4, 4, 3, 0.05), roughness: 0.25 }),
  O('stack-sage', 'Sage', 'Stacked', { map: courses({ cols: 6, rows: 20, joint: '#d8dad0', gap: 4, h: [96, 110], s: [12, 18], l: [54, 61], half: false }), roughness: 0.2 }), O('stack-teal', 'Teal', 'Stacked', { map: courses({ cols: 6, rows: 20, joint: '#cfdada', gap: 4, h: [180, 187], s: [42, 54], l: [27, 34], half: false }), roughness: 0.2 }), O('finger-white', 'White', 'Slim mosaic', { map: courses({ cols: 56, rows: 9, joint: '#c9c7c0', gap: 4, h: [40, 60], s: [6, 12], l: [90, 96], half: false }), roughness: 0.2 }), O('finger-green', 'Moss', 'Slim mosaic', { map: courses({ cols: 56, rows: 9, joint: '#a9ae98', gap: 4, h: [92, 110], s: [22, 32], l: [30, 40], half: false }), roughness: 0.2 }),
  O('slab-marble', 'Marble', 'Full slab', { map: marble, roughness: 0.2 }), O('slab-black', 'Black marble', 'Full slab', { map: nero, roughness: 0.2 }), O('slab-green', 'Green marble', 'Full slab', { map: TOPS[3].m.map, roughness: 0.2 }), O('travertine', 'Travertine', 'Full slab', { map: travertine, roughness: 0.6 }), O('plaster', 'Warm plaster', 'Seamless', { color: '#d9cdbb', roughness: 0.95, stucco: true }),
];
const METALS = [O('brass', 'Brass', '', { color: '#c79a52', roughness: 0.28, metalness: 0.85 }), O('nickel', 'Polished nickel', '', { color: '#d8d5cd', roughness: 0.14, metalness: 0.95 }), O('steel', 'Brushed steel', '', { color: '#9aa1a6', roughness: 0.4, metalness: 0.85 }), O('black', 'Matte black', '', { color: '#1b1d20', roughness: 0.6, metalness: 0.3 }), O('bronze', 'Aged bronze', '', { color: '#5a4432', roughness: 0.4, metalness: 0.65 }), O('copper', 'Copper', '', { color: '#c47145', roughness: 0.26, metalness: 0.9 })];
const slate = courses({ cols: 3, rows: 3, joint: '#24282b', gap: 5, h: [200, 220], s: [5, 11], l: [27, 36], half: false }), terracotta = courses({ cols: 6, rows: 6, joint: '#cdb79d', gap: 8, h: [13, 21], s: [42, 54], l: [44, 56], half: false }), limeTile = courses({ cols: 2, rows: 2, joint: '#bcb3a3', gap: 5, h: [36, 42], s: [14, 22], l: [76, 82], half: false });
const shingle = (joint, h, s, l) => ({ map: courses({ cols: 7, rows: 10, joint, gap: 4, h, s, l, shade: 0.35 }), roughness: 0.95 });

/* ---------- How a pick lands on the house ---------- */
const on = (...roles) => (o) => Object.fromEntries(roles.map((r) => [r, o.m]));
const clad = (z) => ({ m }) => m.boards ? { [z + 'Wall']: { color: '#1a1714', roughness: 0.9 }, [z + 'Board']: m, [z + 'Batten']: null } : { [z + 'Wall']: m, [z + 'Board']: null, [z + 'Batten']: m.batten ? m : null };
const V = (yaw, pitch, dist, ...at) => ({ yaw, pitch, dist, at });
const metalRoof = (k, n, color, metalness = 0.3, roughness = 0.42) => O(k, n, 'Metal', { color, metalness, roughness, seams: true }, 'seam');

export const HOME = V(28, 14, 67, 2.4, 3.2, 0);
export const AREAS = [
  { key: 'looks', name: 'Looks' },
  { key: 'outside', name: 'Outside', items: [
    { key: 'roof', name: 'Roof', moves: 'roof', view: V(30, 24, 68, 2.4, 3.3, 0), put: ({ m }) => ({ roofing: m, seam: m.seams ? m : null }), options: [
      metalRoof('cobalt', 'Cobalt', '#0b4bb8', 0.25), metalRoof('black', 'Black', '#17191c'), metalRoof('charcoal', 'Charcoal', '#2b3036', 0.35, 0.45), metalRoof('zinc', 'Zinc', '#8f9aa1', 0.6), metalRoof('white', 'White', '#eef0ef', 0.1), metalRoof('forest', 'Forest green', '#24483a'), metalRoof('barn', 'Barn red', '#7a231c'), metalRoof('copper', 'Copper', '#a9582f', 0.7, 0.4),
      O('asphalt', 'Charcoal', 'Shingles', shingle('#1c1d1f', [210, 230], [3, 7], [22, 33])), O('weathered', 'Weathered wood', 'Shingles', shingle('#3a332b', [28, 36], [10, 20], [32, 46])), O('pewter', 'Pewter', 'Shingles', shingle('#4c5053', [200, 215], [3, 7], [46, 60])),
      O('shake', 'Cedar shake', 'Shingles', { map: courses({ cols: 9, rows: 7, joint: '#4a3423', gap: 6, h: [24, 32], s: [20, 36], l: [38, 54], shade: 0.45 }), roughness: 0.9 }), O('silver-shake', 'Silvered shake', 'Shingles', { map: courses({ cols: 9, rows: 7, joint: '#4a4744', gap: 6, h: [30, 45], s: [4, 10], l: [50, 66], shade: 0.45 }), roughness: 0.9 }),
      O('slate', 'Gray slate', 'Slate and tile', { map: courses({ cols: 6, rows: 7, joint: '#1d2329', h: [205, 220], s: [6, 14], l: [27, 41], shade: 0.4 }), roughness: 0.8 }), O('green-slate', 'Green slate', 'Slate and tile', { map: courses({ cols: 6, rows: 7, joint: '#1f2824', h: [140, 175], s: [8, 16], l: [30, 44], shade: 0.4 }), roughness: 0.8 }),
      O('clay', 'Flat clay', 'Slate and tile', { map: courses({ cols: 7, rows: 6, joint: '#5d2c1b', gap: 9, h: [12, 20], s: [44, 58], l: [40, 53], half: false, shade: 0.45 }), roughness: 0.85 }), O('spanish', 'Spanish barrel', 'Slate and tile', { map: courses({ cols: 8, rows: 5, joint: '#4a2415', gap: 6, h: [12, 26], s: [40, 60], l: [40, 60], half: false, shade: 0.3, round: 0.5 }), roughness: 0.85 }), O('concrete', 'Concrete tile', 'Slate and tile', { map: courses({ cols: 5, rows: 6, joint: '#5b5a56', gap: 6, h: [30, 50], s: [4, 9], l: [56, 66], shade: 0.35 }), roughness: 0.9 }),
      O('solar', 'Solar glass', 'Green', { map: solar, roughness: 0.18, metalness: 0.4 }), O('living', 'Living roof', 'Green', { map: mottle('#5d7043', ['#7d8f4d', '#48602f', '#9aa35b', '#b06a5c', '#6f8a4a'], 2600, [5, 22], 0.6), roughness: 1 }),
    ] },
    { key: 'upper', name: 'Upper walls', moves: 'upper', view: V(24, 10, 65, 2.4, 3.6, 0), put: clad('up'), options: WALLS },
    { key: 'lower', name: 'Lower walls', moves: 'lower', view: V(16, 9, 63, 2.6, 3.5, 0), put: clad('low'), options: WALLS },
    { key: 'wing', name: 'Garden room', moves: 'wing', view: V(50, 13, 58, 5, 2.6, 0), put: clad('wing'), options: WALLS },
    { key: 'chimney', name: 'Chimney', view: V(-34, 17, 60, 0.6, 4, 0.5), put: on('limestone'), options: WALLS.filter((o) => ['Stone', 'Brick', 'Stucco'].includes(o.family)) },
    { key: 'trim', name: 'Windows and trim', moves: 'windows', view: V(20, 8, 63, 2.5, 3.5, 0), put: on('trim'), options: [
      O('black', 'Black', 'Metal', { color: '#1c1f24', metalness: 0.4, roughness: 0.45 }), O('bronze', 'Bronze', 'Metal', { color: '#5a4432', metalness: 0.6, roughness: 0.4 }), O('silver', 'Silver', 'Metal', { color: '#b4babd', metalness: 0.7, roughness: 0.4 }), O('white', 'White', 'Painted', paintd('#f3f4f2', 0.5)), O('greige', 'Greige', 'Painted', paintd('#b8ab98', 0.5)), O('green', 'Deep green', 'Painted', paintd('#21402f', 0.5)), O('navy', 'Navy', 'Painted', paintd('#1f3254', 0.5)), O('oak', 'Natural oak', 'Wood', { map: wood('#c4a47a', '#70523a'), roughness: 0.6 }), O('walnut', 'Walnut', 'Wood', { map: W.walnut, roughness: 0.6 })] },
    { key: 'door', name: 'Front door', moves: 'door', view: V(9, 7, 27, 0.2, 2.2, 5.5), put: on('door'), options: [
      O('walnut', 'Walnut', 'Wood', { map: W.dark, roughness: 0.5 }), O('oak', 'White oak', 'Wood', { map: W.oak, roughness: 0.55 }), O('black', 'Black', 'Painted', paintd('#1a1c1f', 0.35)), O('white', 'White', 'Painted', paintd('#f3f3ef', 0.4)), O('red', 'Heritage red', 'Painted', paintd('#9c2520', 0.35)), O('cobalt', 'Cobalt', 'Painted', paintd('#0b4bb8', 0.35)), O('teal', 'Teal', 'Painted', paintd('#1f6f74', 0.35)), O('sage', 'Sage', 'Painted', paintd('#8a9a80', 0.4)), O('green', 'Racing green', 'Painted', paintd('#173a2a', 0.3)), O('yellow', 'Marigold', 'Painted', paintd('#e9a52b', 0.35))] },
    { key: 'timber', name: 'Porch and pergola', view: V(44, 12, 38, 8, 1.7, 3), put: on('cedar'), options: [...['cedar', 'honey', 'walnut', 'silver', 'charred'].map((k) => ({ ...WALLS.find((o) => o.key === k), m: { map: W[k], roughness: 0.7 } })), O('white', 'White', 'Painted', paintd('#f3f4f2')), O('black', 'Black', 'Painted', paintd('#1c1f24'))] },
    { key: 'paving', name: 'Paving', view: V(34, 38, 44, 7.6, 0, 4.6), put: on('paver'), options: [
      O('concrete', 'Smooth concrete', 'Concrete', { map: (m) => m.paverMap, roughness: 0.9 }), O('porcelain', 'White porcelain', 'Concrete', { color: '#eceae4', roughness: 0.6 }), O('limestone', 'Limestone', 'Stone', { map: limeTile, roughness: 0.9 }), O('travertine', 'Travertine', 'Stone', { map: travertine, roughness: 0.8 }), O('bluestone', 'Bluestone', 'Stone', { map: courses({ cols: 3, rows: 4, joint: '#59636b', gap: 6, h: [205, 218], s: [8, 15], l: [44, 56] }), roughness: 0.9 }), O('slate', 'Slate', 'Stone', { map: slate, roughness: 0.85 }), O('terracotta', 'Terracotta', 'Tile', { map: terracotta, roughness: 0.85 }), O('brick', 'Herringbone brick', 'Brick', { map: herring('#8f8171', [10, 18], [34, 48], [34, 48], 4, 2, 5, 0.04), roughness: 0.95 }), O('deck', 'Cedar deck', 'Wood', { map: W.cedar, roughness: 0.75 })] },
    { key: 'pool', name: 'Pool', view: V(30, 34, 36, 8.4, 0, 7.2), put: ({ m }) => ({ pool: { color: m.tile, roughness: 0.35 }, water: { color: m.color, roughness: 0.06 } }), options: [
      O('blue', 'Clear blue', '', { color: '#4fb0cc', tile: '#7fc4d4' }), O('deep', 'Deep blue', '', { color: '#1f6fae', tile: '#2d6ea8' }), O('emerald', 'Emerald', '', { color: '#2f9a86', tile: '#4aa28c' }), O('pebble', 'Pebble gray', '', { color: '#7fa3ab', tile: '#a7aca6' }), O('black', 'Black lagoon', '', { color: '#1e3b45', tile: '#1d262b' })] },
  ] },
  { key: 'inside', name: 'Inside', items: [
    { key: 'floor', name: 'Floors', low: 1, view: V(24, 42, 60, 3.4, 0.2, 0), put: ({ m }) => m.wood ? { floor: m, floorTile: null } : { floorTile: m }, options: [
      O('oak', 'Natural oak', 'Hardwood', { wood: true, map: (m) => m.oak.map, roughness: 0.55 }), ...[['pale', 'Pale oak', '#dccbb2', '#a98d6b'], ['honey', 'Honey oak', '#c08a4e', '#6b3f19'], ['walnut', 'Walnut', '#6e4a33', '#2b170c'], ['smoked', 'Smoked oak', '#453930', '#150d08'], ['grey', 'Gray wash', '#a9a49c', '#5f5a53']].map(([k, n, a, b]) => O(k, n, 'Hardwood', { wood: true, map: wood(a, b), roughness: 0.55 })),
      O('herring-oak', 'Oak', 'Herringbone', { map: herring('#6e5236', [30, 35], [30, 40], [60, 71]), roughness: 0.5 }), O('herring-walnut', 'Walnut', 'Herringbone', { map: herring('#1f120a', [20, 26], [30, 40], [24, 35]), roughness: 0.5 }),
      O('concrete', 'Polished concrete', 'Stone and tile', { map: crete, roughness: 0.3 }), O('limestone', 'Limestone', 'Stone and tile', { map: limeTile, roughness: 0.6 }), O('travertine', 'Travertine', 'Stone and tile', { map: travertine, roughness: 0.5 }), O('terracotta', 'Terracotta', 'Stone and tile', { map: terracotta, roughness: 0.75 }), O('checker', 'Checkerboard marble', 'Stone and tile', { map: checker('#efeeea', '#2a2c2f'), roughness: 0.25 })] },
    { key: 'paint', name: 'Wall color', low: 1, view: V(30, 34, 47, 1.8, 0.6, 0), put: on('paint'), options: [['white', 'Gallery white', '#e9ebea'], ['cream', 'Cream', '#eadfc8'], ['greige', 'Greige', '#cbbfae'], ['mist', 'Mist', '#c5d0d4'], ['sage', 'Sage', '#a7b19c'], ['olive', 'Olive', '#6d704f'], ['clay', 'Clay', '#c08f76'], ['blush', 'Blush', '#dfc0b2'], ['ochre', 'Ochre', '#c99a4b'], ['blue', 'Dusty blue', '#8ba1b5'], ['forest', 'Forest', '#2f4a3d'], ['ink', 'Ink', '#26334a']].map(([k, n, c]) => O(k, n, '', { color: c, roughness: 0.95 })) },
  ] },
  { key: 'kitchen', name: 'Kitchen', items: [
    { key: 'cabinet', name: 'Cabinets', low: 1, view: V(33, 24, 25, 1.7, 0.8, -3.6), put: on('cabinet'), options: CABINETS },
    { key: 'island', name: 'Island', low: 1, view: V(28, 25, 22, 1.9, 0.6, -3), put: on('island'), options: CABINETS },
    { key: 'counter', name: 'Countertops', low: 1, view: V(28, 38, 22, 1.8, 0.7, -3.3), put: on('counter'), options: TOPS },
    { key: 'splash', name: 'Backsplash', low: 1, view: V(66, 20, 17, -0.6, 1.3, -3.5), put: on('splash'), options: TILES },
    { key: 'metal', name: 'Taps and handles', low: 1, view: V(24, 27, 15, 1.6, 1, -4.4), put: on('kitMetal'), options: METALS },
  ] },
  { key: 'bathroom', name: 'Bathroom', items: [
    { key: 'bwall', name: 'Wall tile', up: 1, view: V(-124, 30, 17, -3.1, 4.4, -3.6), put: on('bathWall'), options: TILES },
    { key: 'bfloor', name: 'Floor tile', up: 1, view: V(-112, 50, 17, -3.15, 3.9, -3.7), put: on('bathFloor'), options: [
      O('terrazzo', 'Terrazzo', 'Mosaic', { map: terrazzo, roughness: 0.4 }), O('hex-white', 'White hexagon', 'Mosaic', { map: hex('#9a9c9b', [50, 70], [2, 6], [92, 97]), roughness: 0.3 }), O('hex-black', 'Black hexagon', 'Mosaic', { map: hex('#6c6d6d', [210, 220], [3, 7], [13, 19]), roughness: 0.4 }), O('star', 'Blue star', 'Patterned', { map: star, roughness: 0.6 }), O('checker', 'Checkerboard', 'Patterned', { map: checker('#efeeea', '#2a2c2f', 8), roughness: 0.3 }), O('checker-sage', 'Sage checkerboard', 'Patterned', { map: checker('#f0ede4', '#93a287', 8), roughness: 0.3 }),
      O('marble', 'Marble', 'Stone', { map: veins('#f1f0ee', '#6d7278', 9, 0.6, 3), roughness: 0.25 }), O('travertine', 'Travertine', 'Stone', { map: travertine, roughness: 0.6 }), O('slate', 'Slate', 'Stone', { map: slate, roughness: 0.7 }), O('terracotta', 'Terracotta', 'Stone', { map: terracotta, roughness: 0.75 }), O('wood', 'Oak-look plank', 'Wood look', { map: herring('#6e5236', [30, 35], [26, 36], [60, 70], 4), roughness: 0.5 })] },
    { key: 'vanity', name: 'Vanity', up: 1, view: V(-104, 20, 12.5, -2.7, 4.5, -4.2), put: on('bathVanity'), options: CABINETS },
    { key: 'vtop', name: 'Vanity top', up: 1, view: V(-104, 36, 12, -2.6, 4.4, -4.2), put: on('bathTop'), options: TOPS },
    { key: 'tub', name: 'Bathtub', up: 1, view: V(-128, 28, 12, -3.5, 4.1, -4.2), put: on('tub'), options: [O('white', 'Gloss white', 'Enamel', { color: '#f8f6f0', roughness: 0.2 }), O('black', 'Matte black', 'Enamel', { color: '#202224', roughness: 0.6 }), O('sage', 'Sage', 'Enamel', { color: '#93a287', roughness: 0.3 }), O('blush', 'Blush', 'Enamel', { color: '#d9ab9a', roughness: 0.3 }), O('stone', 'Stone resin', 'Natural', { map: crete, roughness: 0.8 }), O('copper', 'Copper', 'Natural', { color: '#c06c40', roughness: 0.28, metalness: 0.85 })] },
    { key: 'bmetal', name: 'Taps and shower', up: 1, view: V(-140, 24, 13.5, -3.2, 4.6, -3.4), put: on('bathMetal'), options: METALS },
  ] },
];
export const CATEGORIES = AREAS.flatMap((a) => (a.items || []).map((c) => Object.assign(c, { area: a })));
for (const c of CATEGORIES) c.options = c.options.map((o) => ({ ...o, set: c.put(o) }));

/* ---------- Whole looks. The first finish in each list is the look; the rest sit well with it. ---------- */
const L = (key, name, line, picks) => ({ key, name, line, picks: Object.fromEntries(Object.entries(picks).map(([k, v]) => [k, v.split(' ')])) });
export const LOOKS = [
  L('classic', 'Fortress classic', 'Limestone, white boards and a cobalt roof', { roof: 'cobalt charcoal slate', upper: 'bb-white lap-white bb-cream', lower: 'limestone ledge brick-white', wing: 'cedar honey walnut', chimney: 'limestone ledge', trim: 'black bronze', door: 'walnut cobalt black', timber: 'cedar walnut', paving: 'concrete limestone bluestone', pool: 'blue deep', floor: 'oak pale herring-oak', paint: 'white cream mist', cabinet: 'walnut white navy', island: 'cobalt walnut navy', counter: 'quartz marble', splash: 'slab-marble zel-pearl zel-cobalt', metal: 'brass nickel', bwall: 'zel-pearl subway zel-cobalt', bfloor: 'terrazzo hex-white marble', vanity: 'walnut oak navy', vtop: 'quartz marble', tub: 'white stone', bmetal: 'brass nickel' }),
  L('farmhouse', 'Modern farmhouse', 'All white boards, black windows, warm oak', { roof: 'black charcoal asphalt', upper: 'bb-white lap-white', lower: 'bb-white brick-wash lap-white', wing: 'bb-white honey', chimney: 'brick-white fieldstone', trim: 'black', door: 'oak black sage', timber: 'honey cedar', paving: 'bluestone concrete', pool: 'blue', floor: 'pale oak', paint: 'white cream', cabinet: 'white oak cream', island: 'sage black navy', counter: 'marble quartz butcher', splash: 'subway herring-marble', metal: 'black brass', bwall: 'subway finger-white', bfloor: 'hex-black checker', vanity: 'oak white', vtop: 'quartz marble', tub: 'white black', bmetal: 'black brass' }),
  L('coastal', 'Coastal', 'Harbor blue, white trim and silvered cedar', { roof: 'silver-shake pewter zinc', upper: 'lap-blue lap-white bb-blue', lower: 'lap-white lap-blue fieldstone', wing: 'silver lap-white', chimney: 'fieldstone ledge', trim: 'white', door: 'yellow teal white', timber: 'white silver', paving: 'limestone bluestone', pool: 'blue emerald', floor: 'grey pale', paint: 'mist white blue', cabinet: 'white fog', island: 'fog navy oak', counter: 'marble quartz', splash: 'zel-sky zel-pearl', metal: 'nickel steel', bwall: 'zel-sky finger-white', bfloor: 'hex-white marble', vanity: 'white fog oak', vtop: 'marble quartz', tub: 'white', bmetal: 'nickel steel' }),
  L('spanish', 'Spanish courtyard', 'Chalk stucco, barrel tile and hand-painted floors', { roof: 'spanish clay', upper: 'stucco-white stucco-sand', lower: 'stucco-white stucco-sand', wing: 'stucco-white walnut', chimney: 'stucco-white stucco-sand', trim: 'walnut bronze', door: 'teal walnut', timber: 'walnut honey', paving: 'terracotta travertine', pool: 'deep emerald', floor: 'terracotta walnut', paint: 'cream clay ochre', cabinet: 'walnut green teal', island: 'teal green walnut', counter: 'butcher soapstone travertine', splash: 'zel-cobalt zel-terra zel-emerald', metal: 'bronze brass', bwall: 'zel-emerald zel-cobalt plaster', bfloor: 'star terracotta', vanity: 'walnut green', vtop: 'travertine soapstone', tub: 'white copper', bmetal: 'brass copper bronze' }),
  L('nordic', 'Black and cedar', 'Charred timber outside, pale oak within', { roof: 'black solar charcoal', upper: 'charred bb-black', lower: 'charred basalt brick-charcoal', wing: 'cedar honey charred', chimney: 'basalt brick-charcoal', trim: 'black', door: 'oak yellow', timber: 'cedar black', paving: 'slate concrete', pool: 'black deep', floor: 'pale smoked', paint: 'white greige', cabinet: 'oak ash black', island: 'ash black oak', counter: 'soapstone concrete black-marble', splash: 'plaster finger-white slab-black', metal: 'black steel', bwall: 'plaster finger-white', bfloor: 'slate wood', vanity: 'oak ash', vtop: 'soapstone concrete', tub: 'black stone', bmetal: 'black steel' }),
  L('brick', 'Brick and slate', 'Red brick, white windows, marble and brass', { roof: 'slate green-slate weathered', upper: 'brick-red lap-greige lap-white', lower: 'brick-red', wing: 'lap-white brick-red', chimney: 'brick-red', trim: 'white black green', door: 'green red black', timber: 'white walnut', paving: 'brick bluestone', pool: 'deep blue', floor: 'herring-oak honey herring-walnut', paint: 'sage cream forest', cabinet: 'navy white green', island: 'walnut navy', counter: 'marble granite', splash: 'herring-marble subway', metal: 'brass nickel', bwall: 'herring-marble subway', bfloor: 'checker marble hex-white', vanity: 'navy white green', vtop: 'marble', tub: 'white black', bmetal: 'nickel brass' }),
  L('lodge', 'Mountain lodge', 'Fieldstone, dark timber and copper', { roof: 'shake weathered living', upper: 'walnut honey lap-green', lower: 'fieldstone ledge', wing: 'walnut honey', chimney: 'fieldstone ledge', trim: 'bronze green', door: 'green walnut', timber: 'walnut honey', paving: 'slate bluestone', pool: 'emerald pebble', floor: 'honey walnut smoked', paint: 'cream olive greige', cabinet: 'green walnut', island: 'walnut green', counter: 'granite soapstone butcher', splash: 'finger-green travertine', metal: 'copper bronze', bwall: 'finger-green travertine', bfloor: 'slate terracotta', vanity: 'walnut green', vtop: 'soapstone granite green-marble', tub: 'copper stone', bmetal: 'copper bronze' }),
  L('desert', 'Desert modern', 'Clay, sandstone and weathered steel', { roof: 'concrete copper white', upper: 'stucco-sand stucco-clay', lower: 'sandstone stucco-clay', wing: 'corten stucco-clay walnut', chimney: 'sandstone stucco-clay', trim: 'bronze black', door: 'teal yellow walnut', timber: 'walnut black', paving: 'travertine limestone', pool: 'emerald pebble', floor: 'travertine concrete limestone', paint: 'blush clay cream', cabinet: 'oak clay cream', island: 'clay oak', counter: 'travertine concrete', splash: 'zel-terra travertine plaster', metal: 'brass bronze', bwall: 'travertine zel-terra plaster', bfloor: 'terracotta travertine', vanity: 'oak clay', vtop: 'travertine concrete', tub: 'blush stone', bmetal: 'brass copper' }),
  L('midcentury', 'Mid-century', 'Buff brick, honey timber and a marigold door', { roof: 'white concrete pewter', upper: 'bb-cream honey bb-sage', lower: 'brick-buff', wing: 'honey walnut', chimney: 'brick-buff', trim: 'black bronze', door: 'yellow teal red', timber: 'honey', paving: 'porcelain concrete', pool: 'blue emerald', floor: 'walnut checker honey', paint: 'white ochre olive', cabinet: 'walnut teal', island: 'teal white walnut', counter: 'terrazzo quartz', splash: 'stack-sage stack-teal', metal: 'brass', bwall: 'stack-teal stack-sage', bfloor: 'terrazzo checker-sage', vanity: 'walnut oak', vtop: 'quartz terrazzo', tub: 'white sage', bmetal: 'brass' }),
  L('loft', 'City loft', 'Zinc, charcoal brick and black marble', { roof: 'charcoal black zinc', upper: 'zinc bb-charcoal', lower: 'brick-charcoal brick-red', wing: 'zinc corten charred', chimney: 'brick-charcoal', trim: 'black silver', door: 'red black', timber: 'black charred', paving: 'concrete porcelain', pool: 'black deep', floor: 'concrete herring-walnut smoked', paint: 'ink greige white', cabinet: 'black walnut fog', island: 'walnut black', counter: 'black-marble concrete', splash: 'slab-black subway-grey', metal: 'steel black', bwall: 'slab-black subway-grey', bfloor: 'marble hex-black', vanity: 'ash walnut', vtop: 'black-marble concrete', tub: 'stone black', bmetal: 'steel black' }),
];
