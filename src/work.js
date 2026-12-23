// Portfolio: category filter, justified rows, and a full-screen viewer.
import groups from './work.json';

const tabs = document.querySelector('#work-tabs'), grid = document.querySelector('#work-grid'), box = document.querySelector('#viewer');
const big = box.querySelector('img'), cap = box.querySelector('p');
let list = [], at = 0, opener = null;

function show(key) {
  const g = groups.find((x) => x.key === key);
  for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.key === key);
  grid.replaceChildren(...g.items.map((p, i) => {
    const r = p.w / p.h, b = document.createElement('button');
    b.type = 'button'; b.className = 'shot'; b.style.setProperty('--r', r.toFixed(3));
    const im = new Image(); im.loading = i < 4 ? 'eager' : 'lazy'; im.decoding = 'async'; im.width = p.w; im.height = p.h; im.alt = '';
    im.srcset = `/photos/${p.f}-s.jpg ${p.s}w, /photos/${p.f}.jpg ${p.w}w`;
    im.sizes = `(max-width: 820px) 92vw, ${Math.round(r * 30)}vw`; im.src = `/photos/${p.f}-s.jpg`;
    const s = document.createElement('span'); s.textContent = p.c;
    b.append(im, s);
    b.onclick = () => openPhotos(g.items, i, b);
    return b;
  }));
}
export function openPhotos(items, i, from) { list = items; opener = from; open(i); }
function open(i) {
  at = (i + list.length) % list.length;
  const p = list[at];
  big.src = `/photos/${p.f}.jpg`; big.width = p.w ?? 1200; big.height = p.h ?? 1600; big.alt = p.c;
  cap.textContent = `${p.c} (${at + 1} of ${list.length})`;
  if (!box.open) box.showModal();
  new Image().src = `/photos/${list[(at + 1) % list.length].f}.jpg`;
}
for (const g of groups) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.key = g.key; b.textContent = g.label; b.onclick = () => show(g.key);
  tabs.append(b);
}
box.querySelector('.prev').onclick = () => open(at - 1);
box.querySelector('.next').onclick = () => open(at + 1);
box.querySelector('.close').onclick = () => box.close();
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
box.addEventListener('close', () => opener?.focus({ preventScroll: true }));
box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') open(at - 1); if (e.key === 'ArrowRight') open(at + 1); });
let x0 = null;
box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
box.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) open(at + (d < 0 ? 1 : -1)); });
show('homes');
