// 2D layer: chips, markers, the detail panel and the cat card. Works even without WebGL.
import { THREE } from './three.js';
import { HOTSPOTS, DOOR, CATS, byId, PHOTOS } from './config.js';
import { RECOGNITION, latestYear } from './recognition.js';
import { sortedNews, newsYear, newsMonth, SHOW_FIRST } from './news.js';

const $ = (s) => document.querySelector(s);

export const body = document.body;
export const canvas = $('#scene');
const chips = $('#chips');
export const panel = $('#panel');
const panelBody = $('#panel-body');
const panelTitle = $('#panel-title');
const panelEyebrow = $('#panel-eyebrow');
const footPrev = $('#foot-prev');
const footNext = $('#foot-next');
const footCount = $('#foot-count');
export const tooltip = $('#tooltip');
export const markerLayer = $('#markers');

// `inside` is false while the visitor is still at the lobby door.
// `current` is the hotspot whose panel is open (null in the overview).
export const state = { inside: false, current: null };

// The 3D view plugs into these once it's ready.
export const view = { focus() {}, hover() {}, layout() {} };

for (const h of HOTSPOTS) {
    const b = document.createElement('button');
    b.className = 'chip-btn';
    b.dataset.id = h.id;
    b.innerHTML = `<span class="num">${h.index + 1}</span>${h.label}`;
    b.addEventListener('click', () => (state.current?.id === h.id ? closePanel() : openPanel(h.id)));
    b.addEventListener('pointerenter', () => view.hover(h.id));
    b.addEventListener('pointerleave', () => view.hover(null));
    chips.append(b);
}

export const markers = [...HOTSPOTS, DOOR].map((h, i) => {
    const el = document.createElement('button');
    el.className = 'marker is-hidden';
    el.dataset.kind = h.kind;
    el.dataset.side = h.side;
    el.style.setProperty('--i', i);
    el.setAttribute('aria-label', h.kind === 'exit' ? 'Leave the office, back to the lobby' : `Open ${h.label}: ${h.desc}`);
    // Panel markers carry their tour number, matching the numbered chips at the bottom.
    const num = h.kind === 'panel' ? `<span class="num">${h.index + 1}</span>` : '';
    el.innerHTML = `<span class="marker-dot"></span><span class="marker-label">${num}${h.label}<span class="marker-desc">${h.desc}</span></span>`;
    if (h.kind === 'exit') el.dataset.action = 'exit';  // handled in lobby.js
    else el.addEventListener('click', () => openPanel(h.id));
    el.addEventListener('pointerenter', () => view.hover(h.id));
    el.addEventListener('pointerleave', () => view.hover(null));
    el.addEventListener('focus', () => view.hover(h.id));
    el.addEventListener('blur', () => view.hover(null));
    markerLayer.append(el);
    return { def: h, el, label: el.querySelector('.marker-label'), side: h.side, anchor: new THREE.Vector3(...h.anchor),
             x: 0, y: 0, lx: 0, ly: 0, lw: 0, lh: 0, placed: false };
});
// Thin leader lines keep a label tied to its dot when it has to move away from it.
const SVG_NS = 'http://www.w3.org/2000/svg';
const leaders = document.createElementNS(SVG_NS, 'svg');
leaders.id = 'leaders';
markerLayer.prepend(leaders);
for (const m of markers) {
    m.line = document.createElementNS(SVG_NS, 'line');
    leaders.append(m.line);
}
export function measureLabels() {
    for (const m of markers) { m.lw = m.label.offsetWidth; m.lh = m.label.offsetHeight; }
}

// ---------- Recognition: one list component for every entry ----------
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function renderRecognition() {
    const frag = document.createDocumentFragment();
    for (const section of RECOGNITION) {
        frag.append(el('h3', 'p-sub', section.heading));
        const ul = el('ul', 'rlist');
        [...section.items].sort((a, b) => latestYear(b.year) - latestYear(a.year)).forEach((it) => {
            const li = el('li', 'ritem');
            li.append(el('span', 'ritem-cat', it.category));
            const title = it.href ? el('a', 'ritem-title', it.title) : el('span', 'ritem-title', it.title);
            if (it.href) { title.href = it.href; title.target = '_blank'; title.rel = 'noopener'; }
            if (it.official && it.official !== it.title) title.title = it.official;
            li.append(title);
            li.append(el('span', 'ritem-detail', it.detail || ''));
            li.append(el('span', 'ritem-year', it.year));
            ul.append(li);
        });
        frag.append(ul);
    }
    return frag;
}

// ---------- News: a year-by-year list, the latest SHOW_FIRST shown, the rest behind a button ----------
function renderNews() {
    const frag = document.createDocumentFragment();
    const items = sortedNews();
    // `openYear`: a year whose heading was already printed, so the list continues under it
    const build = (list, into, openYear = null) => {
        let year = openYear, group = null;
        for (const n of list) {
            const y = newsYear(n);
            if (y !== year || !group) {
                if (y !== year) into.append(el('h3', 'nyear', y));
                year = y;
                group = el('ul', 'nlist');
                into.append(group);
            }
            const li = el('li', 'nitem');
            li.append(el('span', 'nitem-month', newsMonth(n)));
            const body = el('div', 'nitem-body');
            const title = n.href ? el('a', 'nitem-title', n.title) : el('span', 'nitem-title', n.title);
            if (n.href) { title.href = n.href; title.target = '_blank'; title.rel = 'noopener'; }
            body.append(title);
            if (n.detail) body.append(el('span', 'nitem-detail', n.detail));
            if (n.paper) { const p = el('a', 'nitem-paper', 'Paper \u2197'); p.href = n.paper; p.target = '_blank'; p.rel = 'noopener'; body.append(p); }
            li.append(body);
            group.append(li);
        }
    };
    const recent = el('div', 'nrecent');
    build(items.slice(0, SHOW_FIRST), recent);
    frag.append(recent);
    const rest = items.slice(SHOW_FIRST);
    if (rest.length) {
        const more = el('div', 'nmore');
        more.id = 'news-earlier';
        more.hidden = true;
        // the fold continues the last shown year without repeating its heading
        build(rest, more, newsYear(items[SHOW_FIRST - 1]));
        const btn = el('button', 'nmore-btn', `Earlier updates (${rest.length})`);
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'news-earlier');
        btn.addEventListener('click', () => {
            const open = more.hidden;
            more.hidden = !open;
            btn.setAttribute('aria-expanded', String(open));
            btn.textContent = open ? 'Show fewer' : `Earlier updates (${rest.length})`;
        });
        frag.append(btn, more);
    }
    return frag;
}

export function openPanel(id) {
    const def = byId[id];
    if (!def || def.kind !== 'panel') return;
    hideCard();
    state.current = def;
    panelEyebrow.textContent = id === 'news' ? '' : def.object;
    panelEyebrow.hidden = id === 'news';
    panelTitle.textContent = def.label;
    panelBody.replaceChildren(id === 'recognition' ? renderRecognition() : id === 'news' ? renderNews() : document.getElementById(`tpl-${id}`).content.cloneNode(true));
    panelBody.scrollTop = 0;
    panelBody.querySelectorAll('video').forEach((v) => { v.muted = true; v.play().catch(() => {}); });
    // Photo galleries (Mentoring, Movement) are filled from PHOTOS in config.js.
    for (const box of panelBody.querySelectorAll('[data-gallery]')) {
        const photos = PHOTOS[box.dataset.gallery] || [];
        if (!photos.length) {
            box.className = 'gallery-empty';
            box.textContent = box.dataset.empty || 'Photos are on their way.';
            continue;
        }
        box.className = 'gallery';
        box.replaceChildren(...photos.map((p) => {
            const f = document.createElement('figure');
            const img = document.createElement('img');
            img.src = p.src;
            img.alt = p.caption || '';
            img.loading = 'lazy';
            f.append(img);
            if (p.caption) {
                const cap = document.createElement('figcaption');
                cap.textContent = p.caption;
                f.append(cap);
            }
            return f;
        }));
    }

    const n = HOTSPOTS.length;
    const prev = HOTSPOTS[(def.index + n - 1) % n];
    const next = HOTSPOTS[(def.index + 1) % n];
    footPrev.textContent = `← ${prev.label}`;
    footPrev.dataset.target = prev.id;
    footNext.textContent = `${next.label} →`;
    footNext.dataset.target = next.id;
    footCount.textContent = `${def.index + 1} / ${n}`;

    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    body.classList.add('is-focused');
    chips.querySelectorAll('[data-id]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === id)));
    history.replaceState(null, '', `#${id}`);
    panelTitle.focus({ preventScroll: true });
    view.focus(def);
}

// A small card beside the pointer while a cat is hovered: its name, a line, and a short clip.
const card = $('#card');
let cardFor = null;
export function showCard(id, x, y) {
    const cat = CATS.find((c) => c.id === id);
    if (!cat) return;
    if (cardFor !== id) {
        card.querySelector('.card-name').textContent = cat.name;
        card.querySelector('.card-text').textContent = cat.intro || '';
        const v = card.querySelector('.card-video');
        v.hidden = !cat.video;
        if (cat.video) { v.src = cat.video; if (cat.photo) v.poster = cat.photo; }
        cardFor = id;
    }
    card.hidden = false;
    card.querySelector('.card-video').play().catch(() => {});
    const w = card.offsetWidth, h = card.offsetHeight;
    card.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, x + 18))}px`;
    card.style.top = `${Math.max(56, Math.min(innerHeight - h - 16, y - h / 2))}px`;
    card.classList.add('show');
}
export function hideCard() {
    if (card.hidden) return;
    card.classList.remove('show');
    card.hidden = true;
    card.querySelector('.card-video').pause();
}

export function closePanel() {
    if (!state.current) return;
    state.current = null;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    body.classList.remove('is-focused');
    chips.querySelectorAll('[data-id]').forEach((b) => b.setAttribute('aria-current', 'false'));
    panelBody.querySelectorAll('video').forEach((v) => v.pause());
    history.replaceState(null, '', '#office');
    view.focus(null);
}

document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'tour') openPanel(HOTSPOTS[0].id);
    else if (action === 'close') closePanel();
    else if (action === 'prev' || action === 'next') openPanel(el.dataset.target);
    else if (action === 'home') { e.preventDefault(); closePanel(); }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePanel();
    if (!state.current || e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') footNext.click();
    if (e.key === 'ArrowLeft') footPrev.click();
});

export function showSceneError(err) {
    console.error('[office] 3D scene unavailable:', err);
    body.classList.add('no-webgl');
    markerLayer.remove();
    canvas.classList.remove('ready');
    const el = $('#scene-error');
    el.innerHTML = 'The 3D office isn’t available on this device — use the sections below, or visit the ' +
        '<a href="/">classic homepage</a>.<small></small>';
    el.querySelector('small').textContent = String(err?.message || err);
    el.hidden = false;
}
