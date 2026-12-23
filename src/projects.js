// Our work, one real job at a time. Everything shown under a project was shot at that project.
import projects from './projects.json';
import { openPhotos } from './work.js';

const list = document.querySelector('#project-list'), view = document.querySelector('#project-view');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && !reduced) e.target.play().catch(() => {}); else e.target.pause(); });

function compare(p) {
  const [a, b] = p.compare, range = make('input', { type: 'range', min: 0, max: 100, step: 0.5, value: 50 });
  range.setAttribute('aria-label', 'Compare before and after');
  const box = make('div', { className: 'compare' },
    make('img', { src: `/photos/${b}.jpg`, alt: `${p.name}, ${p.place}, after`, draggable: false }),
    make('img', { src: `/photos/${a}.jpg`, alt: `${p.name}, ${p.place}, before`, draggable: false, className: 'before' }),
    make('i'), make('span', { textContent: 'Before' }), make('span', { textContent: 'After' }), range);
  range.oninput = () => box.style.setProperty('--at', range.value + '%');
  return box;
}
function pane(p, q, photos) {
  let el;
  if (q.clip) {
    const v = make('video', { src: `/clips/${q.clip}.mp4`, poster: `/clips/${q.clip}.jpg`, muted: true, loop: true, playsInline: true, preload: 'none', controls: reduced });
    v.setAttribute('aria-label', `${q.c}, ${p.place}`); seen.observe(v);
    el = make('figure', { className: 'pane' }, v, make('figcaption', { textContent: q.c }));
  } else {
    el = make('button', { type: 'button', className: 'pane' }, make('img', { src: `/photos/${q.img}.jpg`, alt: '' }), make('span', { textContent: q.c }));
    el.onclick = () => openPhotos(photos.map((x) => ({ f: x.img, c: `${x.c}, ${p.place}` })), photos.indexOf(q), el);
  }
  el.style.setProperty('--r', q.r);
  return el;
}
function show(p) {
  for (const b of list.querySelectorAll('button')) b.setAttribute('aria-expanded', b.dataset.key === p.key);
  view.querySelectorAll('video').forEach((v) => seen.unobserve(v));
  const photos = (p.panes ?? []).filter((q) => q.img);
  view.replaceChildren(p.compare ? compare(p) : make('div', { className: 'panes' }, ...p.panes.map((q) => pane(p, q, photos))));
}
for (const p of projects) {
  const b = make('button', { type: 'button', textContent: p.name });
  b.dataset.key = p.key; b.onclick = () => show(p);
  list.append(make('li', {}, b, make('p', { textContent: `${p.place}. ${p.note}` })));
}
show(projects[0]);
