// Small building kit: procedural materials, and a Part that batches geometry by material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 7;
export const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// Run something without disturbing the random sequence, then move it on by a fixed count, so the planting never changes.
export const steady = (n, f) => { const s = seed, r = f(); seed = (s + Math.imul(0x6d2b79f5, n)) | 0; return r; };
export const range = (a, b) => a + (b - a) * rnd();

export function canvasTex(size, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const grain = (base, dark, n = 90) => canvasTex(512, (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    const y = rnd() * s, a = range(1, 6);
    g.strokeStyle = dark; g.globalAlpha = range(0.03, 0.16); g.lineWidth = range(0.5, 3);
    g.beginPath();
    for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin((x / s) * Math.PI * 2) * a);
    g.stroke();
  }
});
export const speckle = (base, amt, n = 9000, big = 2) => canvasTex(512, (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    g.globalAlpha = rnd() * amt; g.fillStyle = rnd() > 0.5 ? '#fff' : '#000';
    const r = range(0.5, big); g.fillRect(rnd() * s, rnd() * s, r, r);
  }
});

// Blades are lit as if they all face up, so the lawn shades as one soft surface.
const upright = (m) => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>',
      'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
  };
  return m;
};

export function makeMaterials() {
  const S = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
  const stucco = speckle('#808080', 0.3, 14000, 3);
  const m = {
    plaster: S({ color: '#f3f4f2', roughness: 0.92, bumpMap: stucco, bumpScale: 0.6 }),
    board: S({ color: '#f6f6f3', roughness: 0.7 }),
    drywall: S({ color: '#e9ebea', roughness: 0.95 }),
    cobalt: S({ color: '#0b4bb8', roughness: 0.42, metalness: 0.25 }),
    cedar: S({ map: grain('#a98360', '#4c301c'), roughness: 0.7 }),
    pine: S({ map: grain('#e6d3b3', '#a07d55'), roughness: 0.8 }),
    ply: S({ map: grain('#d3b994', '#8a6a45', 160), roughness: 0.85 }),
    oak: S({ map: grain('#c4a988', '#70523a', 120), roughness: 0.55 }),
    walnut: S({ map: grain('#6e4a33', '#2b170c', 120), roughness: 0.5 }),
    concrete: S({ map: speckle('#a3a7a9', 0.1, 9000, 4), roughness: 0.9 }),
    paver: S({ map: speckle('#c9cac6', 0.08, 7000, 4), roughness: 0.9 }),
    black: S({ color: '#1c1f24', roughness: 0.45, metalness: 0.4 }),
    steel: S({ color: '#8d959c', roughness: 0.35, metalness: 0.85 }),
    rebar: S({ color: '#8a5138', roughness: 0.7, metalness: 0.4 }),
    pvc: S({ color: '#eef0ee', roughness: 0.4 }),
    copper: S({ color: '#c8743f', roughness: 0.3, metalness: 0.9 }),
    hat: S({ color: '#f3a93c', roughness: 0.6 }),
    fabric: S({ color: '#c9cfd3', roughness: 1 }),
    fabricBlue: S({ color: '#39588c', roughness: 1 }),
    linen: S({ color: '#f1efe9', roughness: 1 }),
    rug: S({ color: '#aab9cc', roughness: 1 }),
    stone: S({ color: '#f4f4f2', roughness: 0.25 }),
    sod: S({ map: speckle('#76865a', 0.08, 12000, 3), roughness: 1 }),
    soil: S({ map: speckle('#54463b', 0.2, 12000, 6), roughness: 1 }),
    clay: S({ map: speckle('#8f7a66', 0.1, 12000, 8), roughness: 1 }),
    gravel: S({ map: speckle('#a09c94', 0.4, 16000, 9), roughness: 1 }),
    bark: S({ map: grain('#8b7a68', '#3a2d22'), roughness: 1 }),
    leaf: S({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide }),
    grass: upright(S({ color: '#ffffff', roughness: 0.95, side: THREE.DoubleSide })),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#a9c1d2', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3,
      envMapIntensity: 1.6, depthWrite: false, emissive: '#ffb45e', emissiveIntensity: 0,
    }),
  };
  // Finishes the Materials page can change, each starting as a copy of the house's own.
  steady(0, () => Object.assign(m, cafeMaterials(S)));
  const roles = { roofing: 'cobalt', seam: 'cobalt', siding: 'plaster', batten: 'board', trim: 'black', floor: 'oak', paint: 'drywall', cabinet: 'walnut', island: 'cobalt', counter: 'stone', splash: 'stone', kitMetal: 'brass', door: 'walnut', doorLine: 'choc', bathWall: 'bathtile', bathFloor: 'terrazzo', bathVanity: 'walnut', bathTop: 'stone', bathMetal: 'brass', tub: 'cream' };
  for (const k in roles) m[k] = m[roles[k]].clone();
  return m;
}

// The coffee shop's own finishes, menus and sign.
function cafeMaterials(S) {
  const face = '"Archivo Variable", Archivo, sans-serif';
  const print = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const go = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; };
    go(); document.fonts?.load(`600 40px ${face}`).then(go, () => {});
    return t;
  };
  const menu = (title, rows) => S({ roughness: 0.9, map: print(1024, 394, (g, w, h) => {
    g.fillStyle = '#191c20'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3ead8'; g.textBaseline = 'middle';
    g.font = `600 62px ${face}`; g.textAlign = 'left'; g.fillText(title, 56, 66);
    g.font = `500 44px ${face}`;
    rows.forEach(([a, b], i) => { const y = 152 + i * 62; g.textAlign = 'left'; g.fillText(a, 56, y); g.textAlign = 'right'; g.fillText(b, w - 56, y); });
  }) });
  const art = (f) => S({ roughness: 0.9, map: print(512, 650, (g, w, h) => { g.fillStyle = '#f1e8d8'; g.fillRect(0, 0, w, h); f(g, w, h); }) });
  const disc = (g, c, x, y, r, a = 0, b = Math.PI * 2) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, a, b); g.fill(); };
  const tile = canvasTex(1024, (g, s) => { // stacked glazed tile, each a slightly different blue
    g.fillStyle = '#c9d3df'; g.fillRect(0, 0, s, s);
    const nx = 8, ny = 20, a = s / nx, b = s / ny;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { g.fillStyle = `hsl(${216 + range(-3, 3)} ${range(60, 74)}% ${range(33, 43)}%)`; g.fillRect(x * a + 2, y * b + 2, a - 4, b - 4); }
  });
  const terrazzo = canvasTex(1024, (g, s) => {
    g.fillStyle = '#e6e0d6'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1100; i++) { g.fillStyle = ['#b9b1a5', '#8d8477', '#f7f3ec', '#7d97c4', '#b98d63'][Math.floor(rnd() * 5)]; g.save(); g.translate(rnd() * s, rnd() * s); g.rotate(rnd() * 6); g.fillRect(0, 0, range(4, 15), range(3, 10)); g.restore(); }
  });
  const bathtile = canvasTex(1024, (g, s) => { // hand-glazed squares, no two quite the same white
    g.fillStyle = '#d5d2ca'; g.fillRect(0, 0, s, s); const n = 16, a = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = `hsl(${range(38, 50)} ${range(12, 24)}% ${range(87, 95)}%)`; g.fillRect(x * a + 1.5, y * a + 1.5, a - 3, a - 3); }
  });
  return {
    bathtile: S({ map: bathtile, roughness: 0.2 }), tile: S({ map: tile, roughness: 0.18 }), terrazzo: S({ map: terrazzo, roughness: 0.4 }),
    cream: S({ color: '#f4ecdd', roughness: 0.8 }), brass: S({ color: '#c79a52', roughness: 0.28, metalness: 0.85 }),
    kraft: S({ color: '#b78d5e', roughness: 0.95 }), choc: S({ color: '#3b2418', roughness: 0.7 }), pastry: S({ color: '#cf8f45', roughness: 0.65 }),
    syrup: S({ color: '#8a4b1e', roughness: 0.15 }), jar: S({ color: '#d5dcdc', roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false }),
    plant: S({ color: '#4d7046', roughness: 0.7 }), plant2: S({ color: '#6b8d57', roughness: 0.7 }),
    glow: S({ color: '#fff1d6', emissive: '#ffcf8a', emissiveIntensity: 1.1, roughness: 0.4 }),
    limestone: S({ roughness: 0.9, map: canvasTex(1024, (g, s) => { // coursed ashlar, random lengths
      g.fillStyle = '#bdb4a4'; g.fillRect(0, 0, s, s);
      const rows = 6, b = s / rows;
      for (let y = 0; y < rows; y++) { let x = -range(0, 200), end = s; const first = x; while (x < end) { let w = range(190, 420); if (x + w > s + first - 60) w = s + first - x; const l = range(76, 84); for (const ox of [0, s]) { g.fillStyle = `hsl(${range(36, 41)} ${range(14, 22)}% ${l}%)`; g.fillRect(x + ox + 2, y * b + 2, w - 4, b - 4); } x += w; if (x >= s + first - 1) break; } }
      for (let i = 0; i < 9000; i++) { g.globalAlpha = rnd() * 0.07; g.fillStyle = rnd() > 0.5 ? '#fff' : '#5b4a35'; g.fillRect(rnd() * s, rnd() * s, range(1, 7), range(1, 3)); }
    }) }),
    asphalt: S({ roughness: 0.95, map: speckle('#474c52', 26, 14000, 1.6) }), dirt: S({ roughness: 1, map: speckle('#8a6b4c', 30, 12000, 3) }), paper: S({ color: '#f7f9fa', roughness: 0.9 }),
    pool: S({ color: '#7fc4d4', roughness: 0.35 }), mirror: S({ color: '#dfe7ea', roughness: 0.05, metalness: 0.95 }),
    water: new THREE.MeshPhysicalMaterial({ color: '#4fb0cc', roughness: 0.06, transparent: true, opacity: 0.62, envMapIntensity: 1.5, depthWrite: false }),
    shopglass: new THREE.MeshPhysicalMaterial({ color: '#cfe0ea', roughness: 0.03, transparent: true, opacity: 0.1, envMapIntensity: 1.1, depthWrite: false }),
    cafeSign: S({ transparent: true, roughness: 0.6, map: print(1200, 256, (g, w, h) => { g.fillStyle = '#0b4bb8'; g.font = `640 210px ${face}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Corner Coffee', w / 2, h / 2 + 8, w - 20); }) }),
    menu0: menu('Coffee', [['Espresso', '3.5'], ['Cortado', '4.5'], ['Latte', '5.5'], ['Pour over', '6']]),
    menu1: menu('Cold', [['Cold brew', '5'], ['Iced latte', '5.75'], ['Iced matcha', '6'], ['Lemonade', '4.5']]),
    menu2: menu('Bakery', [['Croissant', '4.5'], ['Morning bun', '5'], ['Muffin', '4'], ['Cake slice', '6.5']]),
    art0: art((g, w) => { disc(g, '#0b4bb8', w / 2, 270, 130, 0, Math.PI); g.fillRect(w / 2 - 130, 262, 260, 10); g.strokeStyle = '#0b4bb8'; g.lineWidth = 24; g.beginPath(); g.arc(w / 2 + 130, 310, 44, -1.4, 1.5); g.stroke(); g.fillRect(w / 2 - 170, 430, 340, 20); }),
    art1: art((g, w, h) => { g.save(); g.translate(w / 2, h / 2); g.rotate(0.5); g.fillStyle = '#5a3420'; g.beginPath(); g.ellipse(0, 0, 130, 195, 0, 0, 7); g.fill(); g.strokeStyle = '#f1e8d8'; g.lineWidth = 16; g.beginPath(); g.moveTo(0, -195); g.bezierCurveTo(75, -60, -75, 60, 0, 195); g.stroke(); g.restore(); }),
    art2: art((g, w, h) => { disc(g, '#c79a52', w / 2, 240, 105); g.fillStyle = '#0b4bb8'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 430); g.quadraticCurveTo(w * 0.3, 280, w * 0.55, 430); g.quadraticCurveTo(w * 0.8, 540, w, 400); g.lineTo(w, h); g.fill(); }),
  };
}

const M = new THREE.Matrix4();
const TEX = 1.6; // metres per texture tile

export class Part {
  constructor(name, mats) {
    this.group = new THREE.Group();
    this.group.name = name;
    this.mats = mats;
    this.buckets = new Map();
    this.lines = [];
    this.xf = new THREE.Matrix4();
  }
  // Everything added after this is placed in the given frame.
  frame(x = 0, y = 0, z = 0, yaw = 0, roll = 0) {
    this.xf.makeRotationFromEuler(new THREE.Euler(0, yaw, roll, 'YXZ')).setPosition(x, y, z);
    return this;
  }
  add(mat, geo, local, edges = true) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (local) g.applyMatrix4(local);
    if (!g.userData.uv) worldUV(g);
    g.applyMatrix4(this.xf);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!this.buckets.has(mat)) this.buckets.set(mat, []);
    this.buckets.get(mat).push(g);
    if (edges) this.lines.push(new THREE.EdgesGeometry(g, 30));
    return this;
  }
  // Box by centre + size. Grain follows the longest side.
  box(mat, x, y, z, w, h, d, rot, edges = true) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    const dims = [w, h, d], long = dims.indexOf(Math.max(w, h, d));
    const ou = rnd() * 9, ov = rnd() * 9;
    for (let i = 0; i < p.count; i++) {
      const c = [p.getX(i), p.getY(i), p.getZ(i)];
      const nn = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), ax = nn.indexOf(Math.max(...nn));
      const rest = [0, 1, 2].filter((k) => k !== ax);
      let u = rest.includes(long) ? long : rest[0], v = rest.find((k) => k !== u);
      if (mat === 'limestone' && ax !== 1) [u, v] = [rest.find((k) => k !== 1), 1]; // stone courses stay level
      uv.setXY(i, c[u] / TEX + ou, c[v] / TEX + ov);
    }
    g.userData.uv = true;
    if (rot) M.makeRotationFromEuler(new THREE.Euler(...rot)); else M.identity();
    M.setPosition(x, y, z);
    return this.add(mat, g, M.clone(), edges);
  }
  // Round bar between two points.
  rod(mat, a, b, r, seg = 8, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const g = new THREE.CylinderGeometry(r2, r, d.length(), seg);
    const m = new THREE.Matrix4().makeRotationFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    m.setPosition(A.add(B).multiplyScalar(0.5));
    return this.add(mat, g, m, false);
  }
  done({ lines = false, cast = true } = {}) {
    for (const [mat, list] of this.buckets) {
      const mesh = new THREE.Mesh(mergeGeometries(list), this.mats[mat]);
      const clear = /glass$|^jar$|^water$/.test(mat);
      mesh.castShadow = cast && !clear && mat !== 'glow';
      mesh.receiveShadow = !clear;
      if (clear) mesh.renderOrder = 2;
      this.group.add(mesh);
    }
    if (lines) {
      const l = new THREE.LineSegments(mergeGeometries(this.lines), this.mats.line);
      l.userData.line = true;
      this.group.add(l);
    }
    this.buckets.clear(); this.lines = [];
    return this.group;
  }
}

function worldUV(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [u, v] = ay > ax && ay > az ? [x, z] : ax > az ? [z, y] : [x, y];
    uv[i * 2] = u / TEX; uv[i * 2 + 1] = v / TEX;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
