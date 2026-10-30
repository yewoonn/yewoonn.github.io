// What's in the room and how the camera frames it. Edit this file to add, move or rename sections.
import { THREE } from './three.js';

// Layout (metres; x right, z toward the visitor, y up; walls at x = ±3, back wall at z = -3):
//   left wall   – the door (front), the big corkboard (mentoring) and, on the floor, the gym corner
//   back wall   – the bookshelf (about), the calendar (news), the wall of frames (recognition), the desk
//                 with the monitor (research) and the letter tray (contact), the window
//   floor       – a round rug with the chair; Way lies on the rug, Nori sits on the open floor

// Tour order. anchor = marker position; target/dir/size = camera framing when focused.
export const HOTSPOTS = [
    { id: 'about',        label: 'About',        object: 'The bookshelf',
      anchor: [-2.2, 2.28, -2.72],  target: [-2.2, 1.08, -2.8],  dir: [0.45, 0.22, 1],  size: 1.2 },
    { id: 'mentoring',    label: 'Mentoring',    object: 'The corkboard',
      anchor: [-2.93, 2.52, -1.4],  target: [-3.0, 1.7, -1.4],   dir: [1, 0.1, 0.2],    size: 1.3 },
    { id: 'research',     label: 'Research',     object: 'The monitor',
      anchor: [1.13, 1.84, -2.7],   target: [0.45, 1.4, -2.7],   dir: [0.2, 0.2, 1],    size: 1.0 },
    { id: 'recognition',  label: 'Recognition',  object: 'The wall of frames',
      anchor: [0.4, 2.72, -2.95],   target: [0.4, 2.4, -3.0],    dir: [0.1, -0.02, 1],  size: 1.1 },
    { id: 'news',         label: 'News',         object: 'The calendar',
      anchor: [-1.32, 2.05, -2.93], target: [-1.2, 1.55, -3.0],  dir: [0.15, 0.06, 1],  size: 0.76 },
    { id: 'movement',     label: 'Movement',     object: 'The gym corner',
      anchor: [-2.0, 0.55, -0.6],   target: [-2.3, 0.1, -0.95],  dir: [0.9, 0.75, 0.6], size: 1.0 },
    { id: 'contact',      label: 'Contact',      object: 'The letter tray',
      anchor: [-0.47, 1.06, -2.36], target: [-0.42, 0.88, -2.38], dir: [0.25, 0.65, 1], size: 0.5 },
];
// side = where the always-on label sits next to its dot; desc = hover summary.
const LABELS = {
    'about':        { side: 'top',   desc: 'Who I am · bio & education' },
    'mentoring':    { side: 'top',   desc: 'IT mentoring, presentation club & talks' },
    'research':     { side: 'right', desc: 'Roadmap, DiSPA & all papers' },
    'recognition':  { side: 'top',   desc: 'Awards, fellowship & highlights' },
    'news':         { side: 'top',   desc: 'Next: ISCB-Asia 2026, Highlight Track' },
    'movement':     { side: 'right', desc: 'How I reset: training photos' },
    'contact':      { side: 'left',  desc: 'Email, GitHub, LinkedIn & CV' },
};
HOTSPOTS.forEach((h, i) => { h.index = i; h.kind = 'panel'; Object.assign(h, LABELS[h.id]); });
export const DOOR = { id: 'door', label: '← Lobby', kind: 'exit', side: 'top', desc: 'Step back out to the entrance',
               anchor: [-2.93, 2.35, 0.32] };

// The two cats. They have no dot and no panel: hovering one shows a card with its name and a short clip
// and floats a few hearts; a tap on a touch screen shows the card for a moment. Files live in assets/img/cats/.
export const CATS = [
    { id: 'way',  name: 'Way',  kind: 'card', intro: 'Way is a little shy, but she is so adorable.',     photo: 'assets/img/cats/way-1.jpg',  video: 'assets/img/cats/way.mp4' },
    { id: 'nori', name: 'Nori', kind: 'card', intro: 'Nori has a lot of curiosity, and a lot of energy.', photo: 'assets/img/cats/nori-2.jpg', video: 'assets/img/cats/nori.mp4' },
];
export const byId = Object.fromEntries([...HOTSPOTS, ...CATS].map((h) => [h.id, h]));

// The cats in the room are GLB models (static poses, no animation), one per entry of CATS, in order.
// `height` is the model's height in metres after scaling; `position` is where it sits on the floor;
// `lift` raises it (the rug is 0.017 thick). With `faceVisitor` the model turns toward the camera when you
// walk in; `yaw` is an extra offset in radians (+ turns left) for models whose own forward is not +z.
// Compress models with: npx @gltf-transform/cli optimize in.glb out.glb --compress draco
// --texture-size 2048 (add --simplify-ratio 0.3 --simplify-error 0.001 for very dense scans).
export const CAT_MODELS = [
    { id: 'way',  src: 'assets/img/cats/way.glb',  fallback: null, height: 0.24, position: [1.05, 0, -1.5],  lift: 0.018, faceVisitor: true, yaw: -0.1 },  // lying on the rug beside the chair
    { id: 'nori', src: 'assets/img/cats/nori.glb', fallback: null, height: 0.32, position: [-1.25, 0, 0.35], lift: 0,     faceVisitor: true, yaw: -0.28 }, // sitting on the open floor; the head is turned in the scan, so the body yaws a little right to meet your eye
];

// Photos shown in the Mentoring and Movement panels, as galleries (caption optional).
export const PHOTOS = {
    teaching: [
        { src: 'assets/img/voice/festival.jpg',    caption: 'Festival planning volunteers, 2023' },
        { src: 'assets/img/voice/mentoring2.jpg',  caption: 'Setting up the robots at a mentoring booth' },
        { src: 'assets/img/voice/mentoring3.jpg',  caption: 'A class with the robots' },
        { src: 'assets/img/voice/club2.jpg',       caption: 'Introducing HI-SW to new members, as president' },
        { src: 'assets/img/voice/mentoring.jpg',   caption: 'Co-presenting at the HI-SW open seminar' },
        { src: 'assets/img/voice/club.jpg',        caption: 'Excellence Award at the intercollegiate presentation contest' },
        { src: 'assets/img/voice/conference.jpg',  caption: 'RECOMB 2025, Seoul: the first poster' },
        { src: 'assets/img/voice/conference2.jpg', caption: 'KCC 2025, Jeju: explaining the poster' },
        { src: 'assets/img/voice/ismb.jpg',        caption: 'ISMB 2026, Washington, D.C.: the first talk in English' },
    ],
    exercise: [
        { src: 'assets/img/moments/climbing.jpg', caption: 'Climbing' },
        { src: 'assets/img/moments/jetski.jpg',   caption: 'Jet skiing' },
    ],
};

// Photos pinned on the big corkboard (up to 3 per column, drawn on the board as they load):
// IT Mentoring Club / Presentation Club / Research Presentation. An empty slot shows a plain card.
export const BOARD_PHOTOS = {
    mentoring:    ['assets/img/voice/mentoring2.jpg', 'assets/img/voice/mentoring3.jpg', 'assets/img/voice/club2.jpg'],
    presentation: ['assets/img/voice/club.jpg', 'assets/img/voice/mentoring.jpg', 'assets/img/voice/festival.jpg'],
    research:     ['assets/img/voice/ismb.jpg', 'assets/img/voice/conference.jpg', 'assets/img/voice/conference2.jpg'],
};

// Interior of the room: walls at x = ±3, back wall at z = back. It runs far toward +z (behind the
// camera) so there is always floor, wall and ceiling at the edges of the screen.
export const ROOM = { height: 2.9, back: -3, front: 7, depth: 10 };

// The overview camera stands inside the room near the front-right corner, looking at the back-left
// one, so the back wall (where most objects live) faces it more than the left wall does.
export const OVERVIEW = {
    fov: 46,
    wide:   { target: new THREE.Vector3(-0.1, 0.8, -1.4), theta: 0.5, phi: 1.2 },
    // Portrait screens can't hold both walls, so they face the desk; the rest is a drag away.
    // `look` makes a drag turn the camera on the spot instead of orbiting the target.
    narrow: { target: new THREE.Vector3(0.45, 1.3, -2.6), theta: 0.22, phi: 1.44, look: true },
};
// How far the camera may wander; keeps it inside the walls when dragging or on narrow screens.
export const CAMERA_BOUNDS = { min: new THREE.Vector3(-2.7, 0.5, -2.2), max: new THREE.Vector3(2.75, 2.6, 6.5) };
// Points the overview keeps in frame: the objects, not the walls.
export const KEEP_IN_VIEW = { narrow: [
    [-0.95, 0.7, -2.4], [2.0, 0.7, -2.4],   // desk
    [0.4, 2.78, -3.0],                      // frames
].map((p) => new THREE.Vector3(...p)), wide: [
    [-3.0, 2.3, 0.8], [-3.0, 0.2, 0.8],    // door on the left wall
    [-3.0, 2.5, -1.4],                      // corkboard
    [-2.6, 0.02, -0.2],                     // gym corner on the floor
    [0.4, 2.78, -3.0],                      // frames
    [2.85, 2.5, -3.0], [2.8, 0.1, -2.2],    // window, plant
    [0.45, 0.05, -0.9],                     // chair on the rug
    [-1.25, 0.05, 0.6],                     // Nori
].map((p) => new THREE.Vector3(...p)) };

// Visitor counter shown in the lobby (see visitors.js). Set to { namespace: 'yewoonn-office', key: 'visits' }
// to turn it on (it uses the public Abacus counter API); null keeps the page free of third-party calls.
export const VISITOR_COUNTER = null;

// Environment
export const params = new URLSearchParams(location.search);
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canHover = matchMedia('(hover: hover)').matches;
