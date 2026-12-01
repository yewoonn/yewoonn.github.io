// What's in the room and how the camera frames it. Edit this file to add, move or rename things.
import { THREE } from './three.js';

// Layout (metres; x right, z toward the visitor, y up; walls at x = ±3, back wall at z = -3):
// a small desk scene — the desk with the MacBook against the back wall, Yeba's two drawings pinned to
// the wall just above it, the window to its right with the plant under it, Nori sitting on the desk top
// left of the MacBook, Wei in her bed on the floor under the desk's right side (no drawer unit), a small rug in
// front of the desk. The door is on the left wall, out of the opening view.

// Things in the room. kind: 'desktop' opens the MacBook desktop, 'card' is a cat (hover card, click → its
// panel). The 'image' entries are the two wall drawings: room.js reads their `src`, but they are not
// clickable (the viewer is only used by Photos). Only the MacBook has an on-screen label (`marker`).
export const HOTSPOTS = [
    { id: 'desktop', kind: 'desktop', label: 'Open desktop ↗', desc: 'Browse my work on the MacBook', side: 'right', sideNarrow: 'bottom',
      anchor: [0.33, 1.17, -2.63], target: [0, 0.98, -2.32], dir: [0, 0.28, 1], size: 0.5 },   // the dot sits on the lid's top-right corner
    { id: 'yeba1',   kind: 'image', label: 'Yeba', desc: 'A drawing of Yeba by a friend', marker: false, src: 'assets/img/moments/yeba.jpg' },
    { id: 'yeba2',   kind: 'image', label: 'Yeba', desc: 'A drawing of Yeba by a friend', marker: false, src: 'assets/img/moments/yeba2.jpeg' },
];
export const DOOR = { id: 'door', label: '← Lobby', kind: 'exit', side: 'top', desc: 'Step back out to the entrance',
               anchor: [-2.93, 2.35, 1.6] };

// The two cats. Hovering one shows a card with its name and a short clip and floats a few hearts;
// clicking opens its panel. Files live in assets/img/cats/.
export const CATS = [
    { id: 'way',  name: 'Way',  kind: 'card', label: 'Way',  intro: 'Way is a little shy, but she is so adorable.',     photo: 'assets/img/cats/way-profile.jpg',  video: 'assets/img/cats/way.mp4' },
    { id: 'nori', name: 'Nori', kind: 'card', label: 'Nori', intro: 'Nori has a lot of curiosity, and a lot of energy.', photo: 'assets/img/cats/nori-2.jpg', video: 'assets/img/cats/nori.mp4' },
];

// The folders on the MacBook desktop (the content lives in index.html templates and the data modules).
export const FOLDERS = [   // app: which window opens the folder (finder shows it in place; photos/safari are their own apps)
    { id: 'about',       label: 'About Me',             app: 'finder' },
    { id: 'experiences', label: 'People & Experiences', app: 'finder' },
    { id: 'cats',        label: 'Cats',                 app: 'finder' },
    { id: 'moments',     label: 'Moments',              app: 'photos' },
];
// The Cats folder: one section per cat in CATS (intro and clip come from there), plus these photos.
export const CAT_PHOTOS = {
    nori: ['nori-1.jpg', 'nori-2.jpg', 'nori-3.jpg', 'nori-4.jpg'],
    way:  ['way-1.jpg', 'way-2.jpg', 'way-3.jpg', 'way-4.jpg'],
};
export const CV_URL = 'https://drive.google.com/file/d/1ta6kIAYb7hwDXzKqQ4mfRqlANlNm2J5w/view?usp=sharing';
export const CV_EMBED = 'https://drive.google.com/file/d/1ta6kIAYb7hwDXzKqQ4mfRqlANlNm2J5w/preview';
export const EMAIL = 'yewoonn02@gmail.com';
// The dock, left to right. `app` is a window id in ui.js; `disabled` tiles are decoration only.
export const APPS = [
    { id: 'finder',   label: 'Folders' },
    { id: 'photos',   label: 'Moments' },
    { id: 'contact',  label: 'Contact' },
    { id: 'terminal', label: 'Terminal' },
    { id: 'messages', label: 'Guestbook' },
    { id: 'cv',       label: 'CV' },
    { id: 'trash',    label: 'Archive', disabled: true },
];
// The song in Control Center. It plays from YouTube (the official video, embedded), so no audio file is
// published: Play opens a small visible "Now Playing" window with the player, as YouTube's terms require.
// To change the song, swap `youtube` (the id after watch?v=) and the title/artist.
export const MUSIC = { title: 'Symphony', artist: 'Clean Bandit feat. Zara Larsson', youtube: 'aatr_2MstrI' };
// The Terminal's little file system (`ls`, `cd`, `cat`). Folders have children; files have text.
export const TERMINAL_FS = [
    { name: 'about', children: [
        { name: 'bio.txt', text: 'Hi, this is Yewon Han. I am a Computer Science and Engineering graduate from Dongguk University. My research interests include representation learning, generalization under distribution shift, and biomedical AI. I am interested in how biological knowledge can guide transferable representations across diverse biological contexts.' },
        { name: 'interests.txt', text: 'Representation Learning / Generalization / Biomedical AI' },
        { name: 'contact.txt', text: `Email: ${EMAIL}\nGitHub: https://github.com/yewoonn\nLinkedIn: https://www.linkedin.com/in/han-yewon` },
    ] },
    { name: 'cats', children: [
        { name: 'nori.txt', text: 'Nori has a lot of curiosity, and a lot of energy. She sits on the desk, left of the MacBook.' },
        { name: 'way.txt',  text: 'Way is a little shy, but she is so adorable. She naps in the blue bed under the desk.' },
    ] },
    { name: 'skills.txt', text: '__SKILLS__' },
    { name: 'README.md',  text: 'Welcome to my corner. Try `help`, `ls`, `cat about/bio.txt`, `skills`, `open photos`, or leave a note with `open messages`.' },
];
// The Contact window's tiles.
export const SOCIALS = [
    // `sub` is the line under the name; `icon` is a key of SOCIAL_ICONS in ui.js; `bg` colours the icon tile.
    { label: 'GitHub',   sub: 'github.com/yewoonn',      icon: 'github',   href: 'https://github.com/yewoonn',            bg: '#24292f' },
    { label: 'LinkedIn', sub: 'in/han-yewon',            icon: 'linkedin', href: 'https://www.linkedin.com/in/han-yewon', bg: '#0a66c2' },
    { label: 'Email',    sub: EMAIL,                     icon: 'mail',     href: `mailto:${EMAIL}`,                       bg: '#0a84ff', copy: EMAIL },
    { label: 'Classic site', sub: 'yewoonn.github.io',   icon: 'globe',    href: '/',                                     bg: '#c8573c' },
];
// Shown in the Terminal window (same list as the classic site's CV page).
export const SKILLS = [
    { category: 'Programming',      items: ['Python', 'C/C++', 'Java', 'SQL'] },
    { category: 'Machine Learning', items: ['PyTorch', 'PyTorch Geometric', 'scikit-learn', 'Pandas', 'NumPy'] },
    { category: 'Web Development',  items: ['HTML', 'CSS', 'JavaScript', 'React'] },
    { category: 'Bioinformatics',   items: ['RDKit', 'Scanpy', 'Cytoscape'] },
];
export const DOCK = SOCIALS.slice(0, 3);   // kept for the lobby and older callers
export const byId = Object.fromEntries([...HOTSPOTS, ...CATS, ...FOLDERS.map((f) => ({ ...f, kind: 'folder' }))].map((h) => [h.id, h]));

// The cats in the room are GLB models (static poses, no animation), one per entry of CATS, in order.
// `height` is the model's height in metres after scaling; `position` is where it sits; `lift` raises it
// (Wei's bed cushion is 0.08 high; Nori's `position.y` is the desk top). With `faceVisitor` the model turns toward the camera
// when you walk in; `yaw` is an extra offset in radians (+ turns left).
export const CAT_MODELS = [
    { id: 'way',  src: 'assets/img/cats/way.glb',  fallback: null, height: 0.24, position: [0.6, 0, -2.25],   lift: 0.08,  faceVisitor: true, yaw: 0 },     // in the blue bed, under the desk's right side
    { id: 'nori', src: 'assets/img/cats/nori.glb', fallback: null, height: 0.32, position: [-0.55, 0.77, -2.25], lift: 0, faceVisitor: true, yaw: -0.15 }, // sitting on the desk top, left of the MacBook, turned a touch to the right so it meets the visitor's eye
];

// Photos used by the desktop folders (caption optional).
export const PHOTOS = {
    exercise: [
        { src: 'assets/img/moments/climbing.jpg',    caption: 'Climbing' },
        { src: 'assets/img/moments/jetski.jpg',      caption: 'Jet skiing' },
        { src: 'assets/img/moments/studyabroad.jpg', caption: '2 months living in the US' },
    ],
};

// Interior of the room: walls at x = ±3, back wall at z = back. It runs far toward +z (behind the
// camera) so there is always floor, wall and ceiling at the edges of the screen.
export const ROOM = { height: 2.9, back: -3, front: 7, depth: 10 };

// The opening view: an explicit camera in front of the desk, a little above it, looking slightly down
// at the desktop. Used on entry, on refresh and whenever the desktop or a panel closes.
export const OVERVIEW = {
    fov: 50,
    wide:   { position: new THREE.Vector3(0, 1.35, -0.3), target: new THREE.Vector3(0, 0.65, -2.3) },
    narrow: { position: new THREE.Vector3(0, 1.6, 3.3), target: new THREE.Vector3(0, 0.5, -2.3), look: true },
};
export const CAMERA_BOUNDS = { min: new THREE.Vector3(-2.7, 0.5, -2.2), max: new THREE.Vector3(2.75, 2.6, 6.5) };
export const KEEP_IN_VIEW = { narrow: [[0, 1, -2.3]].map((p) => new THREE.Vector3(...p)), wide: [[0, 1, -2.3]].map((p) => new THREE.Vector3(...p)) };

// Visitor counter shown in the lobby (see visitors.js); null keeps the page free of third-party calls.
export const VISITOR_COUNTER = null;

// Environment
export const params = new URLSearchParams(location.search);
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canHover = matchMedia('(hover: hover)').matches;
