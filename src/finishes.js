// Every finish in the wardrobe. `set` lists which house materials change, and to what.
import { canvasTex, grain, speckle, range, rnd } from './kit.js';

const once = (f) => { let t; return () => (t ??= f()); };
const wood = (a, b, n = 120) => once(() => grain(a, b, n));
// Laid in courses: bricks, slates, tiles and shingles. One texture covers 1.6 m of wall.
const courses = ({ cols, rows, joint, gap = 5, hue, sat, light, half = true, shade = 0 }) => once(() => canvasTex(1024, (g, s) => {
  g.fillStyle = joint; g.fillRect(0, 0, s, s); const a = s / cols, b = s / rows;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const c = `hsl(${range(...hue)} ${range(...sat)}% ${range(...light)}%)`, x0 = x * a + (half && y % 2 ? a / 2 : 0);
    for (const o of [0, -s]) { g.fillStyle = c; g.fillRect(x0 + o + gap / 2, y * b + gap / 2, a - gap, b - gap); if (shade) { const l = g.createLinearGradient(0, y * b, 0, y * b + b); l.addColorStop(0, `rgba(0,0,0,${shade})`); l.addColorStop(0.5, 'rgba(0,0,0,0)'); l.addColorStop(1, `rgba(255,255,255,${shade * 0.35})`); g.fillStyle = l; g.fillRect(x0 + o + gap / 2, y * b + gap / 2, a - gap, b - gap); } }
  }
  for (let i = 0; i < 9000; i++) { g.globalAlpha = rnd() * 0.08; g.fillStyle = rnd() > 0.5 ? '#fff' : '#000'; g.fillRect(rnd() * s, rnd() * s, range(1, 6), range(1, 3)); }
}));
const ashlar = (joint, hue, sat, light) => once(() => canvasTex(1024, (g, s) => {
  g.fillStyle = joint; g.fillRect(0, 0, s, s); const rows = 9, b = s / rows;
  for (let y = 0; y < rows; y++) { const w = Array.from({ length: 5 }, () => range(0.6, 1.5)), t = w.reduce((p, q) => p + q); let x = 0; for (const q of w) { const d = (q / t) * s; g.fillStyle = `hsl(${range(...hue)} ${range(...sat)}% ${range(...light)}%)`; g.fillRect(x + 2, y * b + 2, d - 4, b - 4); x += d; } }
  for (let i = 0; i < 12000; i++) { g.globalAlpha = rnd() * 0.1; g.fillStyle = rnd() > 0.5 ? '#fff' : '#000'; g.fillRect(rnd() * s, rnd() * s, range(1, 8), range(1, 3)); }
}));
const veins = (base, vein, n, alpha) => once(() => canvasTex(1024, (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s); g.strokeStyle = vein; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x0 = rnd() * s, y0 = rnd() * s, slope = range(0.5, 1.1), pts = [[0, 0]]; for (let k = 1; k < 26; k++) pts.push([k * 26, k * 26 * slope + range(-24, 24)]);
    const w = range(1, 7), al = range(0.25, 1) * alpha;
    for (const [m, q] of [[6, 0.12], [2.2, 0.3], [0.7, 0.8]]) for (const ox of [0, -s]) for (const oy of [0, -s]) { g.globalAlpha = al * q; g.lineWidth = w * m; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x0 + x + ox, y0 + y + oy)); g.stroke(); }
  }
}));
const blocks = (a, b) => once(() => canvasTex(512, (g, s) => { for (let y = 0; y < 14; y++) { g.fillStyle = `hsl(${range(26, 32)} ${range(30, 42)}% ${range(a, b)}%)`; g.fillRect(0, (y * s) / 14, s, s / 14 + 1); } for (let i = 0; i < 300; i++) { g.globalAlpha = 0.08; g.fillStyle = '#3a200e'; g.fillRect(rnd() * s, rnd() * s, range(20, 120), 1.5); } }));

const metal = (key, name, color, m = 0.25, r = 0.42) => ({ key, name, line: 'Standing-seam metal', look: 'seam', set: { roofing: { color, metalness: m, roughness: r }, seam: { color, metalness: m, roughness: r } } });
const laid = (key, name, line, map, r = 0.85) => ({ key, name, line, set: { roofing: { map, roughness: r }, seam: null } });
const batten = (key, name, color) => ({ key, name, line: 'Board and batten', look: 'batten', set: { siding: { color, roughness: 0.8 }, batten: { color, roughness: 0.7 } } });
const flat = (role, key, name, line, color, more = {}) => ({ key, name, line, set: { [role]: { color, ...more } } });
const mapped = (role, key, name, line, map, more = {}) => ({ key, name, line, set: { [role]: { map, ...more } } });

export const CATEGORIES = [
  { key: 'roof', name: 'Roof', moves: 'roof', view: { yaw: 30, pitch: 24, dist: 72, at: [2.4, 3.3, 0] }, options: [
    metal('cobalt', 'Cobalt', '#0b4bb8'), metal('charcoal', 'Charcoal', '#2b3036', 0.35, 0.45), metal('zinc', 'Zinc', '#8f9aa1', 0.6, 0.42), metal('forest', 'Forest green', '#24483a'), metal('copper', 'Copper', '#a9582f', 0.7, 0.4),
    laid('slate', 'Slate', 'Natural tile', courses({ cols: 6, rows: 7, joint: '#1d2329', hue: [205, 220], sat: [6, 14], light: [27, 41], shade: 0.4 })),
    laid('clay', 'Clay', 'Tile', courses({ cols: 7, rows: 6, joint: '#5d2c1b', gap: 9, hue: [12, 20], sat: [44, 58], light: [40, 53], half: false, shade: 0.45 })),
    laid('cedar-shake', 'Cedar shake', 'Split shingles', courses({ cols: 9, rows: 7, joint: '#4a3423', gap: 6, hue: [24, 32], sat: [20, 36], light: [38, 54], shade: 0.45 })),
  ] },
  { key: 'siding', name: 'Siding', moves: 'upper', view: { yaw: 24, pitch: 10, dist: 69, at: [2.4, 3.6, 0] }, options: [
    batten('white', 'Soft white', '#f4f5f2'), batten('sage', 'Sage', '#8f9c86'), batten('navy', 'Navy', '#22344f'), batten('charcoal', 'Charcoal', '#34383c'),
    { key: 'stucco', name: 'Warm stucco', line: 'Smooth plaster', set: { siding: { color: '#e4d6c0', roughness: 0.95, stucco: true }, batten: null } },
    { key: 'brick', name: 'Painted brick', line: 'White brick', set: { siding: { map: courses({ cols: 8, rows: 22, joint: '#cfccc4', gap: 5, hue: [40, 48], sat: [6, 14], light: [87, 94] }) }, batten: null } },
  ] },
  { key: 'stone', name: 'Stone', moves: 'lower', view: { yaw: 16, pitch: 9, dist: 67, at: [2.6, 3.7, 0] }, options: [
    { key: 'limestone', name: 'Limestone', line: 'Cut blocks', set: { limestone: 'own' } },
    mapped('limestone', 'ledge', 'Grey ledgestone', 'Stacked stone', ashlar('#4b4e50', [200, 220], [3, 9], [42, 64])), mapped('limestone', 'basalt', 'Basalt', 'Dark stacked stone', ashlar('#1b1d20', [210, 225], [4, 9], [19, 31])),
    mapped('limestone', 'red-brick', 'Red brick', 'Running bond', courses({ cols: 8, rows: 22, joint: '#b9aa98', gap: 6, hue: [9, 17], sat: [36, 50], light: [32, 45] })),
    mapped('limestone', 'sand', 'Sandstone', 'Stacked stone', ashlar('#a58b68', [32, 38], [32, 46], [62, 76])),
  ] },
  { key: 'wood', name: 'Wood', moves: 'wing', view: { yaw: 48, pitch: 14, dist: 71, at: [2.6, 3.3, 0] }, options: [
    { key: 'cedar', name: 'Cedar', line: 'Clear finish', set: { cedar: 'own' } }, mapped('cedar', 'honey', 'Honey', 'Warm stain', wood('#c78f51', '#6e3f17')), mapped('cedar', 'walnut', 'Walnut', 'Dark stain', wood('#5d3d29', '#22120a')),
    mapped('cedar', 'silver', 'Silvered', 'Weathered grey', wood('#a19c93', '#57524b')), mapped('cedar', 'charred', 'Charred', 'Blackened wood', wood('#2a2a2b', '#000000', 170)),
  ] },
  { key: 'trim', name: 'Windows and trim', moves: 'windows', view: { yaw: 20, pitch: 8, dist: 67, at: [2.5, 3.7, 0] }, options: [
    flat('trim', 'black', 'Black', 'Metal', '#1c1f24', { metalness: 0.4, roughness: 0.45 }), flat('trim', 'bronze', 'Bronze', 'Metal', '#5a4432', { metalness: 0.6, roughness: 0.4 }), flat('trim', 'white', 'White', 'Painted', '#f3f4f2', { roughness: 0.5 }),
    mapped('trim', 'oak', 'Natural oak', 'Wood', wood('#c4a47a', '#70523a')), flat('trim', 'green', 'Deep green', 'Painted', '#21402f', { roughness: 0.5 }),
  ] },
  { key: 'floor', name: 'Floors', inside: true, view: { yaw: 24, pitch: 42, dist: 66, at: [3.2, 0.2, 0.6] }, options: [
    { key: 'oak', name: 'Natural oak', line: 'Hardwood', set: { floor: 'own' } }, mapped('floor', 'pale', 'Pale oak', 'Hardwood', wood('#dccbb2', '#a98d6b')), mapped('floor', 'honey', 'Honey oak', 'Hardwood', wood('#c08a4e', '#6b3f19')),
    mapped('floor', 'walnut', 'Walnut', 'Hardwood', wood('#6e4a33', '#2b170c')), mapped('floor', 'smoked', 'Smoked oak', 'Hardwood', wood('#453930', '#150d08')), mapped('floor', 'grey', 'Grey wash', 'Hardwood', wood('#a9a49c', '#5f5a53')),
  ] },
  { key: 'paint', name: 'Walls', inside: true, view: { yaw: 30, pitch: 34, dist: 50, at: [1.6, 0.6, 0] }, options: [
    flat('paint', 'white', 'Gallery white', 'Paint', '#e9ebea'), flat('paint', 'cream', 'Cream', 'Paint', '#eadfc8'), flat('paint', 'sage', 'Sage', 'Paint', '#a7b19c'), flat('paint', 'clay', 'Clay', 'Paint', '#c08f76'), flat('paint', 'blue', 'Dusty blue', 'Paint', '#8ba1b5'), flat('paint', 'ink', 'Ink', 'Paint', '#26334a'),
  ] },
  { key: 'cabinet', name: 'Cabinets', inside: true, view: { yaw: 33, pitch: 24, dist: 26, at: [1.9, 0.9, -3.4] }, options: [
    { key: 'walnut', name: 'Walnut', line: 'Wood', set: { cabinet: 'own' } }, mapped('cabinet', 'oak', 'White oak', 'Wood', wood('#d0b48d', '#8a6a45')), flat('cabinet', 'white', 'White', 'Painted', '#f1f1ed', { roughness: 0.5 }), flat('cabinet', 'sage', 'Sage', 'Painted', '#84937c', { roughness: 0.55 }), flat('cabinet', 'navy', 'Navy', 'Painted', '#1f3254', { roughness: 0.5 }), flat('cabinet', 'black', 'Soft black', 'Painted', '#292b2d', { roughness: 0.55 }),
  ] },
  { key: 'island', name: 'Island', inside: true, view: { yaw: 28, pitch: 25, dist: 23, at: [2, 0.7, -2.9] }, options: [
    flat('island', 'cobalt', 'Cobalt', 'Painted', '#0b4bb8', { metalness: 0.1 }), mapped('island', 'walnut', 'Walnut', 'Wood', wood('#6e4a33', '#2b170c')), mapped('island', 'oak', 'White oak', 'Wood', wood('#d0b48d', '#8a6a45')), flat('island', 'white', 'White', 'Painted', '#f1f1ed'), flat('island', 'green', 'Forest green', 'Painted', '#24483a'), flat('island', 'black', 'Soft black', 'Painted', '#292b2d'),
  ] },
  { key: 'counter', name: 'Countertops', inside: true, view: { yaw: 28, pitch: 38, dist: 23, at: [1.9, 0.8, -3.2] }, options: [
    flat('counter', 'quartz', 'White quartz', 'Polished', '#f4f4f2', { roughness: 0.25 }), mapped('counter', 'marble', 'Veined marble', 'Polished', veins('#f1f0ee', '#6d7278', 9, 0.7), { roughness: 0.2 }), mapped('counter', 'black-marble', 'Black marble', 'Polished', veins('#1b1c1f', '#e8e3d9', 8, 0.6), { roughness: 0.2 }),
    mapped('counter', 'soapstone', 'Soapstone', 'Honed', veins('#4a5354', '#c3cccb', 5, 0.35), { roughness: 0.6 }), mapped('counter', 'concrete', 'Concrete', 'Honed', once(() => speckle('#a7a9a8', 0.1, 9000, 4)), { roughness: 0.7 }), mapped('counter', 'butcher', 'Butcher block', 'Oiled wood', blocks(48, 62), { roughness: 0.55 }),
  ] },
];
