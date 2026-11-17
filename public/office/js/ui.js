// 2D layer: the one marker, the cat panel and hover card, the picture viewer, and the MacBook desktop
// (folders → one content window). Works without WebGL.
import { THREE } from './three.js';
import { HOTSPOTS, DOOR, CATS, CAT_PHOTOS, FOLDERS, APPS, SOCIALS, MUSIC, CV_URL, CV_EMBED, EMAIL, byId, PHOTOS, reduceMotion, canHover } from './config.js';
import { mountTerminal } from './terminal.js';
import { loadNotes, addNote, LIMITS } from './guestbook.js';
import { EXPERIENCES, MOMENTS } from './experiences.js';
import { seoulNow } from './clock.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export const body = document.body;
export const canvas = $('#scene');
export const panel = $('#panel');
const panelBody = $('#panel-body');
const panelTitle = $('#panel-title');
const panelEyebrow = $('#panel-eyebrow');
export const tooltip = $('#tooltip');
export const markerLayer = $('#markers');

// `inside` is false while the visitor is still at the lobby door. `current` is what the camera is
// focused on (a cat's panel or the MacBook while the desktop is open), null in the overview.
export const state = { inside: false, current: null, desktop: false };
// Where the visitor is right now, for the time-on-section tracker (js/dwell.js): the lobby, the 3D room,
// a cat's panel, or on the MacBook the front window (a Finder folder by its id, Photos as "moments").
export function whereAmI() {
    if (!state.inside) return 'lobby';
    if (state.desktop) {
        const w = topWin();
        if (!w) return 'desktop';
        if (w.id === 'finder') return finder.location && finder.location !== 'desktop' ? finder.location : 'desktop';
        return w.id === 'photos' ? 'moments' : w.id;
    }
    if (state.current?.kind === 'card') return `cat-${state.current.id}`;
    return 'room';
}
// The 3D view plugs into these once it's ready.
export const view = { focus() {}, hover() {}, layout() {} };

/* ---------- markers: only objects with a label (the MacBook) and the door ---------- */
export const markers = [...HOTSPOTS.filter((h) => h.marker !== false && h.anchor), DOOR].map((h, i) => {
    const btn = el('button', 'marker is-hidden');
    btn.dataset.kind = h.kind;
    btn.dataset.side = h.side;
    btn.style.setProperty('--i', i);
    btn.setAttribute('aria-label', h.kind === 'exit' ? 'Leave the corner, back to the lobby' : h.desc);
    btn.innerHTML = `<span class="marker-dot"></span><span class="marker-label">${h.label}</span>`;
    if (h.kind === 'exit') btn.dataset.action = 'exit';           // handled in lobby.js
    else btn.addEventListener('click', () => activate(h.id));
    btn.addEventListener('pointerenter', () => view.hover(h.id));
    btn.addEventListener('pointerleave', () => view.hover(null));
    btn.addEventListener('focus', () => view.hover(h.id));
    btn.addEventListener('blur', () => view.hover(null));
    markerLayer.append(btn);
    return { def: h, el: btn, label: btn.querySelector('.marker-label'), side: h.side, anchor: new THREE.Vector3(...h.anchor),
             x: 0, y: 0, lx: 0, ly: 0, lw: 0, lh: 0, placed: false };
});
const SVG_NS = 'http://www.w3.org/2000/svg';
const leaders = document.createElementNS(SVG_NS, 'svg');
leaders.id = 'leaders';
markerLayer.prepend(leaders);
for (const m of markers) { m.line = document.createElementNS(SVG_NS, 'line'); leaders.append(m.line); }
export function measureLabels() { for (const m of markers) { m.lw = m.label.offsetWidth; m.lh = m.label.offsetHeight; } }

// What a click on an object does, by its kind.
export function activate(id, opener) {
    const def = byId[id];
    if (!def) return;
    if (def.kind === 'desktop') openDesktop(null, opener);
    else if (def.kind === 'folder') openDesktop(id, opener);
    else if (def.kind === 'image') openViewer(def, opener);
    else if (def.kind === 'card') openPanel(id);
}

/* ---------- the side panel: a cat's introduction ---------- */
export function openPanel(id) {
    const cat = CATS.find((c) => c.id === id);
    if (!cat) return;
    hideCard();
    state.current = cat;
    panelEyebrow.textContent = 'The cat';
    panelTitle.textContent = cat.name;
    const frag = document.createDocumentFragment();
    if (cat.video) {
        const v = el('video', 'cat-video');
        Object.assign(v, { src: cat.video, muted: true, loop: true, playsInline: true, preload: 'metadata' });
        v.setAttribute('playsinline', '');
        if (cat.photo) v.poster = cat.photo;
        frag.append(v);
    }
    frag.append(el('p', 'p-lead', cat.intro));
    panelBody.replaceChildren(frag);
    panelBody.scrollTop = 0;
    panelBody.querySelectorAll('video').forEach((v) => v.play().catch(() => {}));
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    body.classList.add('is-focused');
    history.replaceState(null, '', `#${id}`);
    panelTitle.focus({ preventScroll: true });
    view.focus(null);
}
export function closePanel() {
    if (!state.current || state.desktop) return;
    state.current = null;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    body.classList.remove('is-focused');
    panelBody.querySelectorAll('video').forEach((v) => v.pause());
    history.replaceState(null, '', '#office');
    view.focus(null);
}

/* ---------- the cat hover card ---------- */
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

/* ---------- the picture viewer (the Yeba drawings) ---------- */
const viewer = $('#viewer');
const viewerImg = viewer.querySelector('img');
let viewerOpener = null;
export function openViewer(def, opener) {
    viewerOpener = opener || document.activeElement;
    viewerImg.src = def.src;
    viewerImg.alt = def.desc || def.label || '';
    viewer.hidden = false;
    viewer.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => viewer.classList.add('show'));
    viewer.querySelector('.viewer-close').focus({ preventScroll: true });
}
export function closeViewer() {
    if (viewer.hidden) return;
    viewer.classList.remove('show');
    viewer.hidden = true;
    viewer.setAttribute('aria-hidden', 'true');
    if (viewerOpener?.focus && viewerOpener.isConnected) viewerOpener.focus({ preventScroll: true });
    viewerOpener = null;
}
viewer.addEventListener('click', (e) => { if (e.target === viewer || e.target.closest('.viewer-close')) closeViewer(); });

/* ---------- the MacBook desktop, after macOS: menu bar, welcome text, folders, windows, dock ---------- */
const desktop = $('#desktop');
const grid = desktop.querySelector('.dt-folders');
const dock = desktop.querySelector('.dt-dock');
const winLayer = desktop.querySelector('.dt-windows');
let desktopOpener = null, lastFolderBtn = null, zTop = 10;
const narrow = () => innerWidth <= 820;
const SVG = {
    folder: `<svg viewBox="0 0 64 52" aria-hidden="true"><defs><linearGradient id="fdb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8dc7ea"/><stop offset="1" stop-color="#5ea6d8"/></linearGradient><linearGradient id="fdf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f8"/><stop offset="1" stop-color="#7cbce6"/></linearGradient></defs><path fill="url(#fdb)" d="M4 9a4 4 0 0 1 4-4h15l5 5h28a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path fill="url(#fdf)" d="M4 18a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/></svg>`,
    search: `<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    panel: `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 4v16" stroke="currentColor" stroke-width="1.8"/></svg>`,
    share: `<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    plus: `<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    shield: `<svg viewBox="0 0 24 24"><path d="M12 3 5 6v6c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 3v18" stroke="currentColor" stroke-width="1.8"/></svg>`,
    download: `<svg viewBox="0 0 24 24"><path d="M12 4v11M8 11l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 19h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    check: `<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    flag: `<svg viewBox="0 0 24 24"><path d="M6 21V4h11l-2 4 2 4H6" fill="currentColor"/></svg>`,
    mail: `<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 7.2l8 5.6 8-5.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    lib: `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m3 16 5-5 4 4 3-3 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    heart: `<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    home: `<svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V20h-5.5v-5h-5v5H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
};
const icon = (k, cls = 'dt-ico') => `<span class="${cls}" aria-hidden="true">${SVG[k]}</span>`;
const FOLDER_IMG = `<img src="assets/img/dock/folder.png" alt="" width="64" height="60">`;

// Drag by pointer. `handle` moves `target`; a press that never moves still counts as a click.
function draggable(target, handle = target, { onClick } = {}) {
    let start = null, moved = false, base = { x: 0, y: 0 };
    handle.addEventListener('pointerdown', (e) => {
        const ctl = e.target.closest('button, a, input');
        if (e.button !== 0 || narrow() || (ctl && ctl !== handle)) return;
        start = { x: e.clientX, y: e.clientY };
        moved = false;
        base = { x: parseFloat(target.dataset.dx || 0), y: parseFloat(target.dataset.dy || 0) };
        handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
        if (!start) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true;
        target.dataset.dx = base.x + dx;
        target.dataset.dy = base.y + dy;
        target.style.translate = `${base.x + dx}px ${base.y + dy}px`;
    });
    const end = () => { if (start && moved) target.dataset.dragged = '1'; start = null; };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    if (onClick) target.addEventListener('click', (e) => {
        if (target.dataset.dragged) { delete target.dataset.dragged; e.preventDefault(); return; }
        onClick(e);
    });
}

/* the folders on the desktop, a column from the top left */
for (const f of FOLDERS) {
    const b = el('button', 'dt-folder');
    b.type = 'button';
    b.dataset.folder = f.id;
    b.setAttribute('role', 'listitem');
    b.innerHTML = `<span class="dt-folder-icon">${FOLDER_IMG}</span><span class="dt-folder-name">${f.label}</span>`;
    draggable(b, b, { onClick: () => openFolder(f.id, b) });
    grid.append(b);
}

/* the welcome text: one span per letter so the weight can follow the pointer */
for (const node of desktop.querySelectorAll('.dt-welcome [data-text]')) {
    const text = node.dataset.text, title = node.classList.contains('dt-welcome-title');
    const [min, max, base] = title ? [400, 900, 400] : [100, 400, 100];
    node.innerHTML = [...text].map((ch) => `<span style="font-variation-settings:'wght' ${base}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
    if (!canHover || reduceMotion) continue;
    const letters = [...node.children];
    node.addEventListener('mousemove', (e) => {
        for (const l of letters) {
            const r = l.getBoundingClientRect();
            const d = Math.abs(e.clientX - (r.left + r.width / 2));
            const k = Math.exp(-(d * d) / 2000);
            l.style.fontVariationSettings = `'wght' ${Math.round(min + (max - min) * k)}`;
        }
    });
    node.addEventListener('mouseleave', () => { for (const l of letters) l.style.fontVariationSettings = `'wght' ${base}`; });
}

/* ---------- windows ---------- */
const WIN = {};
function makeWindow(id, { title, cls = '', head = '', lights = true }) {
    const w = el('section', `dt-win ${cls}`.trim());
    w.dataset.app = id;
    w.hidden = true;
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-label', title);
    w.innerHTML = `<div class="dt-win-head">${lights ? `<div class="dt-lights">
            <button class="dt-light dt-win-close" type="button" data-dt="close" aria-label="Close ${title}"></button>
            <button class="dt-light dt-win-min" type="button" data-dt="close" aria-label="Minimize ${title}"></button>
            <button class="dt-light dt-win-zoom" type="button" data-dt="zoom" aria-label="Zoom ${title}"></button>
        </div>` : ''}${head}</div><div class="dt-win-body"></div>`;
    winLayer.append(w);
    const it = WIN[id] = { id, el: w, head: w.querySelector('.dt-win-head'), body: w.querySelector('.dt-win-body'), title: w.querySelector('.dt-win-title') };
    w.addEventListener('pointerdown', () => focusApp(id));
    draggable(w, it.head);
    return it;
}
const openWins = () => Object.values(WIN).filter((w) => !w.el.hidden);
const HASH_FOR = { photos: 'moments' };
const hashFor = (w) => (w ? (w.id === 'finder' ? (w.location === 'desktop' ? 'desktop' : w.location) : HASH_FOR[w.id]) : null) || 'desktop';
const topWin = () => openWins().sort((a, b) => (+b.el.style.zIndex || 0) - (+a.el.style.zIndex || 0))[0];
function focusApp(id) { const w = WIN[id]; if (w) w.el.style.zIndex = ++zTop; }
export function openApp(id, opener) {
    const w = WIN[id];
    if (!w) return;
    if (opener) lastFolderBtn = opener;
    const fresh = w.el.hidden;
    w.el.hidden = false;
    focusApp(id);
    if (fresh) { w.el.classList.remove('pop'); void w.el.offsetWidth; w.el.classList.add('pop'); w.body.scrollTop = 0; }
    (w.title || w.el.querySelector('h2') || w.el.querySelector('.dt-win-close')).focus({ preventScroll: true });
    return w;
}
export function closeApp(id, refocus = true) {
    const w = WIN[id];
    if (!w || w.el.hidden) return;
    w.el.hidden = true;
    w.el.classList.remove('is-zoomed', 'pop');
    if (id === 'finder') { finder.location = null; finderHistory.length = 0; }
    w.body.querySelectorAll('video').forEach((v) => v.pause());
    if (id === 'music') stopMusic();
    grid.querySelectorAll('.dt-folder[aria-current="true"]').forEach((b) => b.setAttribute('aria-current', 'false'));
    if (state.desktop) {
        const top = topWin();
        history.replaceState(null, '', `#${hashFor(top)}`);
        if (refocus) (top ? top.title || top.el.querySelector('.dt-win-close') : lastFolderBtn?.isConnected ? lastFolderBtn : grid.querySelector('.dt-folder'))?.focus({ preventScroll: true });
    }
}
function closeAllApps() { for (const id of Object.keys(WIN)) closeApp(id, false); }

/* Finder: a sidebar (Favorites, Folders) and the folder's contents */
const FINDER_FOLDERS = FOLDERS.filter((f) => f.app === 'finder');
const finder = makeWindow('finder', { title: 'Finder', cls: 'dt-window dt-finder', head: `
    <div class="dt-nav"><button class="dt-tool dt-win-back" type="button" data-dt="back" aria-label="Back">‹</button><button class="dt-tool" type="button" disabled aria-label="Forward">›</button></div>
    <h2 class="dt-win-title" tabindex="-1">Desktop</h2>${icon('search', 'dt-ico dt-head-ico')}` });
finder.body.innerHTML = `<aside class="dt-side"><h3>Favorites</h3><ul><li><button type="button" data-loc="desktop">${icon('home')}Desktop</button></li><li><button type="button" data-loc="photos-app">${icon('lib')}Moments</button></li></ul>
    <h3>Folders</h3><ul>${FINDER_FOLDERS.map((f) => `<li><button type="button" data-loc="${f.id}">${icon('folder', 'dt-ico dt-ico-folder')}${f.label}</button></li>`).join('')}</ul></aside><div class="dt-content"></div>`;
const finderContent = finder.body.querySelector('.dt-content');
const finderHistory = [];
function finderGo(loc, push = true) {
    if (loc === 'photos-app') return openApp('photos');
    if (push && finder.location && finder.location !== loc) finderHistory.push(finder.location);
    finder.location = loc;
    const f = FOLDERS.find((x) => x.id === loc);
    finder.title.textContent = f ? f.label : 'Desktop';
    finder.body.querySelectorAll('[data-loc]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.loc === loc)));
    grid.querySelectorAll('.dt-folder').forEach((b) => b.setAttribute('aria-current', String(b.dataset.folder === loc)));
    if (f) finderContent.replaceChildren(FOLDER_RENDER[loc]());
    else {
        const ul = el('ul', 'dt-fd-grid');
        for (const x of FOLDERS) { const li = el('li'); li.innerHTML = `<button type="button" class="dt-folder" data-loc="${x.id}"><span class="dt-folder-icon">${FOLDER_IMG}</span><span class="dt-folder-name">${x.label}</span></button>`; ul.append(li); }
        finderContent.replaceChildren(ul);
    }
    finderContent.scrollTop = 0;
    if (state.desktop) history.replaceState(null, '', `#${f ? loc : 'desktop'}`);
    openApp('finder');
}
finder.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-loc]');
    if (!b) return;
    const f = FOLDERS.find((x) => x.id === b.dataset.loc);
    if (f && f.app !== 'finder') return openFolder(f.id, b);
    finderGo(b.dataset.loc);
});

/* Photos: Moments as a library with a sidebar and a mosaic */
const photos = makeWindow('photos', { title: 'Moments', cls: 'dt-photos', head: `
    <h2 class="dt-win-title" tabindex="-1">Moments</h2><div class="dt-head-icos">${icon('mail', 'dt-ico dt-head-ico')}${icon('search', 'dt-ico dt-head-ico')}</div>` });
photos.body.innerHTML = `<aside class="dt-side"><h3>Photos</h3><ul><li><button type="button" data-album="all" aria-current="true">${icon('lib')}Library</button></li>${MOMENTS.map((m, i) => `<li><button type="button" data-album="${i}">${icon(i % 2 ? 'heart' : 'home')}${m.title}</button></li>`).join('')}</ul></aside><div class="dt-content dt-album"></div>`;
const album = photos.body.querySelector('.dt-album');
function showAlbum(key) {
    photos.body.querySelectorAll('[data-album]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.album === key)));
    const sections = key === 'all' ? MOMENTS : [MOMENTS[+key]];
    const frag = document.createDocumentFragment();
    for (const m of sections) {
        frag.append(el('h3', 'dt-album-title', m.title));
        if (m.text) frag.append(el('p', 'dt-album-text', m.text));
        const list = typeof m.photos === 'string' ? PHOTOS[m.photos] || [] : m.photos;
        frag.append(gallery(list, { cls: 'dt-mosaic' }));
    }
    album.replaceChildren(frag);
    album.scrollTop = 0;
}
showAlbum('all');
photos.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-album]');
    if (b) return showAlbum(b.dataset.album);
    const img = e.target.closest('.dt-mosaic img');
    if (img) openViewer({ src: img.getAttribute('src'), label: img.alt || 'Photo' }, img);
});

/* Contact */
const contact = makeWindow('contact', { title: 'Contact', cls: 'dt-contact', head: `<h2 class="dt-win-title" tabindex="-1">Contact Me</h2>` });
const SOCIAL_ICONS = {
    github: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
};
const COPY_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
contact.body.innerHTML = `<div class="dt-card-head"><img class="dt-avatar" src="assets/img/profile.jpg" alt="Yewon Han"><div><h3>Yewon Han</h3><p class="dt-card-role">B.S. in Computer Science and Engineering · Dongguk University</p></div></div>
    <p>Representation learning, generalization, biomedical AI, or the cats — I'm glad to talk about any of it.</p>
    <ul class="dt-socials">${SOCIALS.map((s) => `<li><a href="${s.href}" ${s.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><span class="dt-social-ico" style="background:${s.bg}" aria-hidden="true">${SOCIAL_ICONS[s.icon] || ''}</span><span class="dt-social-txt"><b>${s.label}</b><small>${s.sub || ''}</small></span><span class="dt-social-go" aria-hidden="true">↗</span></a>${s.copy ? `<button type="button" class="dt-social-copy" data-copy="${s.copy}" aria-label="Copy ${s.copy}">${COPY_SVG}<span>Copy</span></button>` : ''}</li>`).join('')}</ul>`;
contact.body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch { return; }
    b.classList.add('is-done');
    b.querySelector('span').textContent = 'Copied';
    clearTimeout(b.timer);
    b.timer = setTimeout(() => { b.classList.remove('is-done'); b.querySelector('span').textContent = 'Copy'; }, 1600);
});

/* Terminal: interactive (see terminal.js) */
const terminal = makeWindow('terminal', { title: 'Terminal', cls: 'dt-terminal', head: `<h2 class="dt-win-title" tabindex="-1">yewon — zsh — 80×24</h2>` });
const term = mountTerminal(terminal.body, { openApp: (id) => launch(id) });

/* Messages: the guestbook, dressed as macOS Messages — a sidebar of conversations (one per visitor, with
   a search field), a "Leave a note" thread to write in, iMessage bubbles with tails */
const COMPOSE_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M12 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5V12M18.4 3.6a2 2 0 0 1 2.8 2.8L12 15.6 8.5 16.5l.9-3.5z"/></svg>';
const messages = makeWindow('messages', { title: 'Guestbook', cls: 'dt-messages', head: `<h2 class="dt-win-title dt-sr" tabindex="-1">Messages</h2><button type="button" class="dt-msg-compose" data-conv="new" aria-label="Leave a note">${COMPOSE_SVG}</button>` });
messages.body.innerHTML = `<aside class="dt-msg-side"><label class="dt-msg-search">${icon('search', 'dt-ico')}<input type="search" placeholder="Search" aria-label="Search notes"></label><ul class="dt-msg-convs"></ul><p class="dt-msg-status dt-msg-side-status">Loading…</p></aside>
    <div class="dt-msg"><div class="dt-msg-head"><button type="button" class="dt-msg-back" aria-label="Back to the list">‹</button><span class="dt-msg-avatar"></span><b class="dt-msg-title"></b></div>
    <div class="dt-msg-list" aria-live="polite"></div>
    <form class="dt-msg-form"><label class="dt-msg-from">From:<input class="dt-msg-name" maxlength="${LIMITS.name}" placeholder="your name (optional)" aria-label="Your name" autocomplete="nickname"></label><div class="dt-msg-row"><span class="dt-msg-plus" aria-hidden="true">+</span><div class="dt-msg-pill"><input class="dt-msg-text" maxlength="${LIMITS.text}" placeholder="iMessage" aria-label="Your note" required><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg></button></div></div><p class="dt-msg-err" role="alert"></p></form></div>`;
const msgPane = messages.body.querySelector('.dt-msg'), msgConvs = messages.body.querySelector('.dt-msg-convs'), msgSideStatus = messages.body.querySelector('.dt-msg-side-status');
const msgList = messages.body.querySelector('.dt-msg-list'), msgForm = messages.body.querySelector('.dt-msg-form'), msgErr = messages.body.querySelector('.dt-msg-err');
const msgTitle = messages.body.querySelector('.dt-msg-title'), msgHeadAvatar = messages.body.querySelector('.dt-msg-head .dt-msg-avatar');
const msgSearch = messages.body.querySelector('.dt-msg-search input'), msgText = msgForm.querySelector('.dt-msg-text');
const WELCOME = "Hi! This is my guestbook. Leave a note and I'll read it 👋";
const CAT_TEASER = "Psst… Nori & Way here 🐾 Yewon is teaching us to reply to your notes ourselves. Stay tuned, we'll be answering soon!";
const noteDate = (iso, long = true) => { try { return new Intl.DateTimeFormat('en-US', long ? { month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' }).format(new Date(iso)); } catch { return ''; } };
const initial = (name) => (name || 'A').trim().charAt(0).toUpperCase();
const escHtml = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
let notes = [], notesLoaded = false, currentConv = 'new', mine = [];   // `mine`: notes sent from this browser in this session
// One message: the sender's name above (as in a group chat), the bubble, the date under it.
function bubble(text, who, name, date) {
    const item = el('div', `dt-msg-item ${who}`);
    if (name) item.append(el('span', 'dt-msg-sender', name));
    item.append(el('div', 'dt-msg-bubble', text));
    if (date) item.append(el('time', 'dt-msg-time', noteDate(date)));
    return item;
}
function welcomeBubbles() {   // Yewon's hello, then a teaser from the cats with a "typing" indicator
    const cats = bubble(CAT_TEASER, 'them', 'Nori & Way');
    cats.querySelector('.dt-msg-sender').append(el('span', 'dt-msg-soon', 'coming soon'));
    const typing = el('div', 'dt-msg-item them');
    const dots = el('div', 'dt-msg-bubble dt-msg-typing');
    dots.setAttribute('aria-label', 'The cats are typing');
    dots.append(el('span'), el('span'), el('span'));
    typing.append(dots);
    return [el('p', 'dt-msg-stamp', 'iMessage'), bubble(WELCOME, 'them', 'Yewon'), cats, typing];
}
function markDelivered() {   // "Delivered" under the visitor's last note, like iMessage
    msgList.querySelectorAll('.dt-msg-delivered').forEach((d) => d.remove());
    const last = [...msgList.querySelectorAll('.dt-msg-item.me')].pop();
    if (last) last.append(el('span', 'dt-msg-delivered', 'Delivered'));
}
function conversations() {   // group the notes by name, newest thread first
    const by = new Map();
    for (const n of notes) { const k = n.name || 'Anonymous'; if (!by.has(k)) by.set(k, []); by.get(k).push(n); }
    return [...by.entries()].map(([name, list]) => ({ name, list, last: list[list.length - 1] })).sort((a, b) => (b.last.date || '').localeCompare(a.last.date || ''));
}
function renderConvs() {
    const q = msgSearch.value.trim().toLowerCase();
    const row = (key, avatar, avatarCls, name, preview, time) => `<li><button type="button" data-conv="${encodeURIComponent(key)}" aria-current="${currentConv === key}"><span class="dt-msg-avatar ${avatarCls}">${avatar}</span><span class="dt-msg-who"><span class="dt-msg-top"><b>${escHtml(name)}</b><time>${time}</time></span><small>${escHtml(preview)}</small></span></button></li>`;
    const rows = q ? [] : [row('new', COMPOSE_SVG, 'dt-msg-avatar-new', 'Leave a note', 'Say hi 👋 Nori & Way are learning to reply.', '')];
    for (const c of conversations()) {
        if (q && !c.name.toLowerCase().includes(q) && !c.list.some((n) => n.text.toLowerCase().includes(q))) continue;
        rows.push(row(c.name, initial(c.name), '', c.name, c.last.text.slice(0, 90), noteDate(c.last.date, false)));
    }
    msgConvs.innerHTML = rows.join('') || '<li class="dt-msg-none">No results</li>';
    msgSideStatus.hidden = notesLoaded;
}
function showConv(key) {
    currentConv = key;
    msgConvs.querySelectorAll('[data-conv]').forEach((b) => b.setAttribute('aria-current', String(decodeURIComponent(b.dataset.conv) === key)));
    msgList.replaceChildren(...welcomeBubbles());
    msgErr.textContent = '';
    msgForm.hidden = key !== 'new';
    msgPane.classList.add('is-chat');
    if (key === 'new') {
        msgTitle.textContent = 'Leave a note';
        msgHeadAvatar.innerHTML = COMPOSE_SVG;
        msgHeadAvatar.classList.add('dt-msg-avatar-new');
        for (const n of mine) msgList.append(bubble(n.text, 'me', null, n.date));
        if (!notesLoaded) msgList.append(el('p', 'dt-msg-status', 'Loading notes…'));
        else if (!notes.length) msgList.append(el('p', 'dt-msg-status', 'No notes yet. Be the first!'));
    } else {
        const c = conversations().find((x) => x.name === key);
        msgTitle.textContent = key;
        msgHeadAvatar.textContent = initial(key);
        msgHeadAvatar.classList.remove('dt-msg-avatar-new');
        for (const n of c?.list || []) msgList.append(bubble(n.text, 'me', null, n.date));
    }
    markDelivered();
    msgList.scrollTop = msgList.scrollHeight;
}
async function loadGuestbook() {
    if (notesLoaded) return;
    showConv(currentConv);
    try {
        notes = await loadNotes();
        notesLoaded = true;
        msgSideStatus.hidden = true;
        renderConvs();
        showConv(currentConv);
        msgPane.classList.remove('is-chat');
    } catch (err) {
        const why = /permission|denied/i.test(String(err?.code || err)) ? 'The guestbook is not switched on yet (Firestore rules).' : 'Could not load the notes right now.';
        msgSideStatus.textContent = why;
        msgList.querySelector('.dt-msg-status')?.replaceWith(el('p', 'dt-msg-status', why));
        console.warn('[office] guestbook:', err);
    }
}
messages.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-conv]');
    if (b) { showConv(decodeURIComponent(b.dataset.conv)); if (b.dataset.conv === 'new') msgText.focus({ preventScroll: true }); return; }
    if (e.target.closest('.dt-msg-back')) msgPane.classList.remove('is-chat');
});
msgSearch.addEventListener('input', renderConvs);
const syncSend = () => msgForm.classList.toggle('has-text', msgText.value.trim().length > 0);
msgText.addEventListener('input', syncSend);
msgForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    msgErr.textContent = '';
    const name = msgForm.querySelector('.dt-msg-name').value, text = msgText.value;
    const btn = msgForm.querySelector('button');
    btn.disabled = true;
    try {
        const n = await addNote({ name, text });
        notes.push(n);
        mine.push(n);
        renderConvs();
        msgList.querySelector('.dt-msg-status')?.remove();
        msgList.append(bubble(n.text, 'me', null, n.date));   // each thread is that visitor ↔ Yewon: the visitor's notes blue on the right, Yewon's gray on the left
        markDelivered();
        msgList.scrollTop = msgList.scrollHeight;
        msgText.value = '';
        syncSend();
    } catch (err) {
        const m = String(err?.message || err?.code || err);
        msgErr.textContent = m === 'cooldown' ? 'Please wait a moment before sending another note.' : m === 'empty' ? 'Write something first.' : /permission|denied/i.test(m) ? 'The guestbook is not switched on yet.' : 'Could not send. Please try again.';
    } finally { btn.disabled = false; }
});
renderConvs();
showConv('new');
msgPane.classList.remove('is-chat');

/* CV: the PDF from Google Drive */
const cv = makeWindow('cv', { title: 'CV', cls: 'dt-cv', head: `<h2 class="dt-win-title" tabindex="-1">CV.pdf</h2><a class="dt-ico dt-head-ico" href="${CV_URL}" target="_blank" rel="noopener" aria-label="Open the CV in Google Drive">${SVG.download}</a>` });
cv.body.innerHTML = `<iframe title="CV (PDF)" loading="lazy" allow="autoplay"></iframe><p class="dt-cv-note">If the preview does not load, <a href="${CV_URL}" target="_blank" rel="noopener">open the CV in Google Drive ↗</a>.</p>
    <div class="dt-cv-card"><span class="dt-cv-doc" aria-hidden="true">CV</span><b>Yewon_CV.pdf</b><small>Curriculum vitae · Google Drive</small><a class="dt-cv-open" href="${CV_URL}" target="_blank" rel="noopener">Open the CV ↗</a></div>`;
const cvFrame = cv.body.querySelector('iframe');

/* the dock: app icons are PNGs in assets/img/dock (one per app id); the Room tile is drawn in CSS */
const DOCK_IMG = new Set(['finder', 'photos', 'contact', 'terminal', 'cv', 'trash']);
function dockItem(d) {
    const a = el('button', 'dt-dock-item');
    a.type = 'button';
    a.dataset.ico = d.id;
    a.dataset.open = d.id;
    a.disabled = !!d.disabled;
    a.setAttribute('aria-label', d.label);
    const img = DOCK_IMG.has(d.id) ? `<img src="assets/img/dock/${d.id}.png" alt="" loading="lazy">` : '';
    if (img) a.classList.add('has-img');
    a.innerHTML = `<span class="dt-dock-icon" aria-hidden="true">${img}</span><span class="dt-dock-label">${d.label}</span>`;
    return a;
}
for (const d of APPS) dock.append(dockItem(d));
const roomItem = dockItem({ id: 'room', label: 'Back to room' });
delete roomItem.dataset.open;
roomItem.dataset.dt = 'room';
dock.append(el('span', 'dt-dock-sep'), roomItem);
if (canHover && !reduceMotion) {
    const icons = () => [...dock.querySelectorAll('.dt-dock-item')];
    dock.addEventListener('mousemove', (e) => {
        for (const ic of icons()) {
            const r = ic.getBoundingClientRect();
            const d = Math.abs(e.clientX - (r.left + r.width / 2));
            const k = Math.exp(-(d * d) / 2000);
            ic.style.transform = `translateY(${(-14 * k).toFixed(1)}px) scale(${(1 + 0.28 * k).toFixed(3)})`;
        }
    });
    dock.addEventListener('mouseleave', () => { for (const ic of icons()) ic.style.transform = ''; });
}

/* the menu-bar clock, like macOS: "Fri Oct 30  9:51 PM" in Seoul time */
const dtClock = $('#dt-clock');
function tickDtClock() {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
    dtClock.textContent = f.format(new Date()).replace(',', '').replace(/(\d) (\d)/, '$1  $2');
}
tickDtClock();
setInterval(tickDtClock, 20_000);

const FOLDER_RENDER = {
    about: () => tpl('tpl-about'),
    experiences: renderExperiences,
    cats: renderCats,
    moments: renderMoments,
};
function tpl(id) { return document.getElementById(id).content.cloneNode(true); }

export function openDesktop(folderId, opener) {
    desktopOpener = opener || document.activeElement;
    hideCard();
    if (state.current && !state.desktop) closePanel();
    state.current = byId.desktop;
    state.desktop = true;
    body.classList.add('is-focused', 'desktop-opening');
    view.focus(byId.desktop);
    // the camera leans in toward the MacBook first, then the desktop spreads out of its screen
    const delay = reduceMotion || !canHover || narrow() ? 0 : 650;
    clearTimeout(openDesktop.timer);
    openDesktop.timer = setTimeout(() => {
        desktop.hidden = false;
        desktop.setAttribute('aria-hidden', 'false');
        requestAnimationFrame(() => desktop.classList.add('show'));
        body.classList.remove('desktop-opening');
        body.classList.add('desktop-open');
        if (folderId) openFolder(folderId, grid.querySelector(`[data-folder="${folderId}"]`));
        else { history.replaceState(null, '', '#desktop'); (topWin()?.title || grid.querySelector('.dt-folder'))?.focus({ preventScroll: true }); }
    }, delay);
}
export function closeDesktop() {
    if (!state.desktop) return;
    clearTimeout(openDesktop.timer);
    desktop.classList.remove('show');
    desktop.hidden = true;
    desktop.setAttribute('aria-hidden', 'true');
    body.classList.remove('desktop-open', 'desktop-opening', 'is-focused');
    state.desktop = false;
    state.current = null;
    closeAllApps();
    closeCC();
    history.replaceState(null, '', '#office');
    view.focus(null);
    const back = desktopOpener?.isConnected ? desktopOpener : markers.find((m) => m.def.id === 'desktop')?.el;
    back?.focus?.({ preventScroll: true });
    desktopOpener = null;
}
// A folder opens in the app that owns it: Finder in place, Moments in Photos.
function openFolder(id, btn) {
    const f = FOLDERS.find((x) => x.id === id);
    if (!f) return;
    lastFolderBtn = btn || grid.querySelector(`[data-folder="${id}"]`);
    if (f.app === 'finder') finderGo(id);
    else {
        openApp(f.app);
        if (f.app === 'photos') showAlbum('all');
        grid.querySelectorAll('.dt-folder').forEach((b) => b.setAttribute('aria-current', String(b.dataset.folder === id)));
        if (state.desktop) history.replaceState(null, '', `#${id}`);
    }
}
function closeWindow(refocus = true) {   // closes the front window
    const top = topWin();
    if (top) closeApp(top.id, refocus);
}
function launch(id, opener, folder) {
    if (id === 'finder') return finderGo(folder || finder.location || 'desktop');
    if (id === 'cv' && !cvFrame.src && !matchMedia('(max-width: 560px)').matches) cvFrame.src = CV_EMBED;   // phones get a card instead (Drive's preview is unreadable that narrow)
    openApp(id, opener);
    if (id === 'terminal') term.focus();
    if (id === 'messages') loadGuestbook();
}
desktop.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o && !o.disabled) { launch(o.dataset.open, o, o.dataset.folder); return; }
    const b = e.target.closest('[data-dt]');
    if (!b) return;
    const w = b.closest('.dt-win');
    if (b.dataset.dt === 'cc') toggleCC();
    else if (b.dataset.dt === 'close') closeApp(w.dataset.app);
    else if (b.dataset.dt === 'back') { if (finderHistory.length) finderGo(finderHistory.pop(), false); else closeApp('finder'); }
    else if (b.dataset.dt === 'zoom') w.classList.toggle('is-zoomed');
    else if (b.dataset.dt === 'theme') document.getElementById('clock').click();
    else if (b.dataset.dt === 'room') closeDesktop();
});
/* ---------- Control Center and the song ---------- */
const cc = $('#dt-cc'), ccBtn = $('#dt-cc-btn'), dim = desktop.querySelector('.dt-dim');
const ccState = { wifi: true, bluetooth: true, airdrop: true, fullscreen: false, volume: 0.7 };
function toggleCC(force) {
    const open = force ?? cc.hidden;
    cc.hidden = !open;
    ccBtn.setAttribute('aria-expanded', String(open));
    ccBtn.classList.toggle('is-active', open);
    if (open) cc.querySelector('button, input')?.focus({ preventScroll: true });
}
const closeCC = () => { if (!cc.hidden) toggleCC(false); };
document.addEventListener('pointerdown', (e) => { if (!cc.hidden && !e.target.closest('#dt-cc, #dt-cc-btn')) closeCC(); });
function setToggle(btn, on) {
    btn.setAttribute('aria-pressed', String(on));
    const small = btn.querySelector('small[data-on]');
    if (small) small.textContent = on ? small.dataset.on : small.dataset.off;
}
cc.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cc]');
    if (!b || b.tagName === 'INPUT') return;
    const k = b.dataset.cc;
    if (k === 'wifi' || k === 'bluetooth' || k === 'airdrop') {
        ccState[k] = !ccState[k];
        setToggle(b, ccState[k]);
        if (k === 'wifi') $('#dt-wifi').classList.toggle('is-off', !ccState.wifi);
    } else if (k === 'fullscreen') {
        if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (k === 'play') {
        if (!ytFrame) startMusic(); else ytCommand(musicPlaying ? 'pauseVideo' : 'playVideo');
    }
});
document.addEventListener('fullscreenchange', () => setToggle(cc.querySelector('[data-cc="fullscreen"]'), !!document.fullscreenElement));
cc.addEventListener('input', (e) => {
    const r = e.target.closest('input[data-cc]');
    if (!r) return;
    if (r.dataset.cc === 'brightness') dim.style.opacity = ((100 - r.value) / 100 * 0.85).toFixed(3);
    if (r.dataset.cc === 'volume') { ccState.volume = r.value / 100; ytCommand('setVolume', [Math.round(ccState.volume * 100)]); }
});
const themeLabel = cc.querySelector('.cc-theme-label');
const syncTheme = () => { themeLabel.textContent = body.dataset.theme === 'night' ? 'Dark Mode' : 'Light Mode'; };
new MutationObserver(syncTheme).observe(body, { attributes: true, attributeFilter: ['data-theme'] });
syncTheme();
// The song: MUSIC in config.js, played by an embedded YouTube player in a small "Now Playing" window.
// Control Center's button starts it (opening the window), then pauses/resumes it through the player's
// postMessage API; the player reports its state back, so pausing inside the video keeps the button in step.
// Closing the window stops the song.
const ccTitle = cc.querySelector('.cc-title'), ccArtist = cc.querySelector('.cc-artist'), ccPlay = cc.querySelector('.cc-play'), ccCover = cc.querySelector('.cc-cover');
const YT_ORIGIN = 'https://www.youtube-nocookie.com';
ccTitle.textContent = MUSIC.title;
ccArtist.textContent = MUSIC.artist;
ccCover.innerHTML = `<img src="https://i.ytimg.com/vi/${MUSIC.youtube}/mqdefault.jpg" alt="">`;
const music = makeWindow('music', { title: 'Now Playing', cls: 'dt-music', head: `<h2 class="dt-win-title" tabindex="-1">Now Playing</h2>` });
music.body.innerHTML = `<div class="dt-music-player"></div><div class="dt-music-meta"><b>${MUSIC.title}</b><small>${MUSIC.artist}</small></div>`;
const musicSlot = music.body.querySelector('.dt-music-player');
let ytFrame = null, musicPlaying = false;
function setMusicState(playing) {
    musicPlaying = playing;
    ccPlay.setAttribute('aria-pressed', String(playing));
    ccPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    cc.classList.toggle('is-playing', playing);
}
function ytCommand(func, args = []) {
    ytFrame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), YT_ORIGIN);
}
function startMusic() {   // runs inside the click, so the browser lets the video start with sound
    const id = MUSIC.youtube;
    ytFrame = el('iframe');
    ytFrame.title = `${MUSIC.title} — ${MUSIC.artist} (YouTube)`;
    ytFrame.allow = 'autoplay; encrypted-media; picture-in-picture';
    ytFrame.src = `${YT_ORIGIN}/embed/${id}?autoplay=1&enablejsapi=1&rel=0&playsinline=1&loop=1&playlist=${id}&origin=${encodeURIComponent(location.origin)}`;
    ytFrame.addEventListener('load', () => {
        ytFrame?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), YT_ORIGIN);
        ytCommand('setVolume', [Math.round(ccState.volume * 100)]);
    });
    musicSlot.replaceChildren(ytFrame);
    openApp('music');
    cc.querySelector('[data-cc="play"]').focus({ preventScroll: true });
    setMusicState(false);   // the player reports "playing" once it really starts (autoplay can be blocked)
}
function stopMusic() {
    ytFrame = null;
    musicSlot.replaceChildren();
    setMusicState(false);
}
window.addEventListener('message', (e) => {
    if (!ytFrame || e.source !== ytFrame.contentWindow) return;
    let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    const st = d?.info?.playerState;
    if (st === 1) setMusicState(true);
    else if (st === 2 || st === 0) setMusicState(false);
});

// Keep keyboard focus inside whichever layer is open (the viewer above the desktop above the room).
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (!viewer.hidden) closeViewer();
        else if (state.desktop && !cc.hidden) { closeCC(); ccBtn.focus(); }
        else if (state.desktop && topWin()) closeWindow();
        else if (state.desktop) closeDesktop();
        else closePanel();
        return;
    }
    if (e.key !== 'Tab') return;
    const layer = !viewer.hidden ? viewer : state.desktop && !desktop.hidden ? desktop : null;
    if (!layer) return;
    const focusable = [...layer.querySelectorAll('a[href], button:not([disabled]), video, iframe, [tabindex]:not([tabindex="-1"])')].filter((n) => n.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/* ---------- folder contents ---------- */
function gallery(list, opts = {}) {
    const box = el('div', opts.cls || 'gallery');
    for (const p of list) {
        const f = el('figure');
        const img = el('img');
        img.src = p.src;
        img.alt = p.caption || '';
        img.loading = 'lazy';
        f.append(img);
        if (p.caption) f.append(el('figcaption', null, p.caption));
        box.append(f);
    }
    return box;
}
function renderExperiences() {
    const frag = document.createDocumentFragment();
    frag.append(el('p', 'p-lead', EXPERIENCES.intro));
    const ul = el('ul', 'timeline');
    for (const r of EXPERIENCES.roles) {
        const li = el('li');
        li.append(el('b', null, r.title), el('span', null, `${r.period} · ${r.detail}`));
        ul.append(li);
    }
    frag.append(ul);
    for (const y of EXPERIENCES.years) {
        frag.append(el('h3', 'p-sub', y.year));
        frag.append(gallery(y.photos));
    }
    if (EXPERIENCES.undated.length) {
        frag.append(el('h3', 'p-sub', 'More'));
        frag.append(gallery(EXPERIENCES.undated));
    }
    return frag;
}
function renderMoments() {
    const frag = document.createDocumentFragment();
    for (const m of MOMENTS) {
        frag.append(el('h3', 'p-sub', m.title));
        if (m.text) frag.append(el('p', null, m.text));
        const list = typeof m.photos === 'string' ? PHOTOS[m.photos] || [] : m.photos;
        if (list.length) frag.append(gallery(list));
    }
    return frag;
}
function renderCats() {   // one section per cat: intro, clip, photos (click a photo for the lightbox)
    const frag = document.createDocumentFragment();
    frag.append(el('p', 'p-lead', 'Meet my roommates. They supervise everything that happens at this desk.'));
    for (const c of CATS) {
        const sec = el('section', 'cat-sec');
        const head = el('div', 'cat-head');
        const avatar = el('img', 'cat-avatar');
        avatar.src = c.photo; avatar.alt = '';
        const who = el('div');
        who.append(el('h3', 'cat-name', c.name), el('p', 'cat-intro', c.intro));
        head.append(avatar, who);
        sec.append(head);
        if (c.video) {
            const v = el('video', 'cat-video');
            Object.assign(v, { src: c.video, poster: c.photo, controls: true, muted: true, loop: true, playsInline: true, preload: 'none' });
            v.setAttribute('aria-label', `A clip of ${c.name}`);
            sec.append(v);
        }
        const pics = (CAT_PHOTOS[c.id] || []).map((f) => ({ src: `assets/img/cats/${f}`, caption: null }));
        if (pics.length) { const g = gallery(pics, { cls: 'gallery cat-gallery' }); g.querySelectorAll('img').forEach((img) => { img.alt = `${c.name}`; }); sec.append(g); }
        frag.append(sec);
    }
    return frag;
}
finderContent.addEventListener('click', (e) => {
    const img = e.target.closest('.cat-gallery img');
    if (img) openViewer({ src: img.getAttribute('src'), label: img.alt || 'Photo' }, img);
});

document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const action = a.dataset.action;
    if (action === 'close') closePanel();
    else if (action === 'home') { e.preventDefault(); closeDesktop(); closePanel(); }
});

export function showSceneError(err) {
    console.error('[office] 3D scene unavailable:', err);
    body.classList.add('no-webgl');
    markerLayer.remove();
    canvas.classList.remove('ready');
    const box = $('#scene-error');
    box.innerHTML = 'The 3D office isn’t available on this device — <button type="button" class="btn btn-primary" data-dt-open>open the desktop</button> instead, or visit the <a href="/">classic homepage</a>.<small></small>';
    box.querySelector('small').textContent = String(err?.message || err);
    box.querySelector('[data-dt-open]').addEventListener('click', () => openDesktop());
    box.hidden = false;
}
