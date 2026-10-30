// The cats, built from smooth primitives with painted (vertex-colour) coats: no bolted-on stripes,
// a tail that is one curved surface, gold eyes with slit pupils. `buildCat()` returns the group and the
// parts the room animates. Preview any variant in cat-preview.html.
import { THREE } from './three.js';

const COATS = {
    // Nori: long-haired silver tabby — silver back, dark mackerel stripes, cream ruff, chest and socks.
    tabby: { base: 0xa9a5a1, dark: 0x66625f, light: 0xf1ede6, ear: 0xe3aaa4, nose: 0xd4857f, iris: 0xd6a235, pupil: 0x15130f, striped: true },
    // Cat 1: short-haired solid grey.
    solid: { base: 0x7c7a78, dark: 0x5a5856, light: 0x929090, ear: 0xd9a39d, nose: 0xb97a74, iris: 0xc9b24a, pupil: 0x15130f, striped: false },
};

const tmp = new THREE.Color(), tmp2 = new THREE.Color();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c0, c1, k) => tmp.setHex(c0).lerp(tmp2.setHex(c1), Math.min(1, Math.max(0, k)));

// Colour every vertex of `geo` with fn(nx, ny, nz, x, y, z) → THREE.Color, where n* is the position
// normalised by the geometry's half-extents (so -1..1 across the shape) and x, y, z is the raw position.
function paint(geo, fn) {
    geo.computeBoundingBox();
    const bb = geo.boundingBox, pos = geo.attributes.position;
    const hx = (bb.max.x - bb.min.x) / 2 || 1, hy = (bb.max.y - bb.min.y) / 2 || 1, hz = (bb.max.z - bb.min.z) / 2 || 1;
    const cx = (bb.max.x + bb.min.x) / 2, cy = (bb.max.y + bb.min.y) / 2, cz = (bb.max.z + bb.min.z) / 2;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const c = fn((x - cx) / hx, (y - cy) / hy, (z - cz) / hz, x, y, z);
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
}

const ellipsoid = (rx, ry, rz, w = 40, h = 28) => new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz);

// A tube along a curve whose radius changes along its length (the plume of a tail). Vertex-coloured by t.
function plumeGeometry(points, radiusAt, colorAt, segs = 48, radial = 18) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const frames = curve.computeFrenetFrames(segs, false);
    const positions = [], normals = [], colors = [], index = [];
    const P = new THREE.Vector3(), D = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        curve.getPointAt(t, P);
        const r = radiusAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        for (let j = 0; j <= radial; j++) {
            const a = (j / radial) * Math.PI * 2;
            D.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
            positions.push(P.x + D.x * r, P.y + D.y * r, P.z + D.z * r);
            normals.push(D.x, D.y, D.z);
            const c = colorAt(t, D.y);
            colors.push(c.r, c.g, c.b);
        }
    }
    for (let i = 0; i < segs; i++) {
        for (let j = 0; j < radial; j++) {
            const a = i * (radial + 1) + j, b = a + radial + 1;
            index.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(index);
    return geo;
}

// Mackerel stripes: dark bands across the back that fade out toward the belly.
function stripeAmount(C, nx, ny, nz, freq, phase = 0) {
    if (!C.striped) return 0;
    const band = Math.sin((nz * 1.0 + Math.abs(nx) * 0.3) * freq + phase);
    return smooth(0.4, 0.8, band) * smooth(-0.3, 0.35, ny) * 0.9;
}

export function buildCat({ coat = 'tabby', pose = 'stand' } = {}) {
    const C = COATS[coat] || COATS.tabby;
    const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
    const flat = (hex, o = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9, ...o });
    const earMat = flat(C.base), innerEar = flat(C.ear, { roughness: 0.8 }), noseMat = flat(C.nose, { roughness: 0.6 });
    const irisMat = new THREE.MeshStandardMaterial({ color: C.iris, roughness: 0.25, metalness: 0.1, emissive: C.iris, emissiveIntensity: 0.18 });
    const pupilMat = flat(C.pupil, { roughness: 0.3 });
    const glint = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const lidMat = flat(C.dark);

    const group = new THREE.Group();
    const mesh = (geo, mat, pos = [0, 0, 0], parent = group, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(...pos);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
    };
    const coatColor = (nx, ny, nz, { chest = 0, freq = 46, phase = 0 } = {}) => {
        // back → silver with stripes; belly → cream; a cream chest patch toward the front
        const belly = smooth(-0.15, -0.75, ny);
        const front = chest * smooth(0.2, 0.9, nz) * smooth(0.5, -0.4, ny);
        const c = mix(C.base, C.dark, stripeAmount(C, nx, ny, nz, freq, phase)).clone();
        return c.lerp(tmp2.setHex(C.light), Math.max(belly, front));
    };

    /* ---------- head (looks down +z) ---------- */
    const head = new THREE.Group();
    const R = 0.07;
    const skull = mesh(paint(ellipsoid(R * 1.02, R * 0.94, R * 0.95), (nx, ny, nz) => {
        let c = mix(C.base, C.light, smooth(0.45, 0.95, nz) * smooth(0.25, -0.35, ny)).clone();   // muzzle lightens
        if (C.striped) {
            // the "M": three dark bars over the forehead, and a bar down the bridge of the nose
            const forehead = smooth(0.2, 0.6, ny) * smooth(-0.1, 0.4, nz);
            const bars = Math.max(smooth(0.08, 0.14, Math.abs(nx)) * smooth(0.3, 0.22, Math.abs(nx)),
                                  smooth(0.42, 0.5, Math.abs(nx)) * smooth(0.66, 0.58, Math.abs(nx)));
            const bridge = smooth(0.1, 0.03, Math.abs(nx)) * smooth(0.5, 0.75, nz) * smooth(-0.1, 0.3, ny);
            const cheek = smooth(0.55, 0.75, Math.abs(nx)) * smooth(0.35, 0.05, Math.abs(ny)) * smooth(0.2, 0.5, nz);
            c = c.lerp(tmp2.setHex(C.dark), Math.min(1, forehead * bars * 0.9 + bridge * 0.55 + cheek * 0.5));
        }
        return c;
    }), fur, [0, 0, 0], head);
    // cheek fur (long-haired) and the muzzle
    for (const s of [-1, 1]) {
        const cheek = mesh(paint(ellipsoid(0.026, 0.022, 0.024, 24, 16), (nx, ny) => mix(C.light, C.base, smooth(-0.3, 0.9, ny) * (C.striped ? 0.7 : 0.35))), fur, [s * 0.05, -0.022, 0.034], head);
        cheek.rotation.y = s * 0.45;
        cheek.rotation.z = -s * 0.25;
    }
    mesh(paint(ellipsoid(0.027, 0.02, 0.02, 24, 16), (nx, ny) => mix(C.light, C.base, smooth(0.5, 1.0, ny) * 0.4)), fur, [0, -0.02, 0.058], head);
    const nose = mesh(ellipsoid(0.009, 0.006, 0.0055, 12, 8), noseMat, [0, -0.009, 0.0805], head, false);
    nose.rotation.x = 0.3;
    // ears: tall cones with a pink inner face and a wisp of cream at the base
    const ears = [-1, 1].map((s) => {
        const ear = new THREE.Group();
        ear.position.set(s * 0.04, 0.045, -0.008);
        ear.rotation.set(-0.15, 0, -s * 0.32);
        head.add(ear);
        mesh(new THREE.ConeGeometry(0.024, 0.052, 20), earMat, [0, 0.026, 0], ear);
        const inner = mesh(new THREE.ConeGeometry(0.015, 0.038, 20), innerEar, [0, 0.022, 0.0075], ear, false);
        inner.scale.z = 0.6;
        if (C.striped) {
            const tuft = mesh(paint(ellipsoid(0.008, 0.02, 0.006, 10, 8), () => tmp.setHex(C.light)), fur, [-s * 0.004, 0.012, 0.012], ear, false);
            tuft.rotation.z = s * 0.4;
        }
        return ear;
    });
    // eyes: a gold iris set into the face, a vertical pupil, a glint
    const eyeDir = new THREE.Vector3();
    const eyes = [-1, 1].map((s) => {
        eyeDir.set(s * 0.38, 0.16, 0.9).normalize();
        const eye = new THREE.Group();
        eye.position.copy(eyeDir).multiplyScalar(R * 0.86);
        eye.lookAt(eyeDir.clone().multiplyScalar(2));
        head.add(eye);
        if (pose === 'loaf') {
            // asleep: a closed eye is a dark arc
            const lid = mesh(new THREE.TorusGeometry(0.0115, 0.0022, 6, 14, Math.PI), lidMat, [0, 0.003, 0.004], eye, false);
            lid.rotation.x = Math.PI;
            return eye;
        }
        mesh(ellipsoid(0.0145, 0.0125, 0.011, 20, 14), irisMat, [0, 0, 0], eye, false);
        const pupil = mesh(ellipsoid(0.0038, 0.0105, 0.004, 12, 10), pupilMat, [0, 0, 0.0094], eye, false);
        pupil.rotation.z = -s * 0.05;
        mesh(new THREE.SphereGeometry(0.0028, 8, 6), glint, [-s * 0.0045, 0.0055, 0.0128], eye, false);
        return eye;
    });

    /* ---------- body ---------- */
    const torso = new THREE.Group();
    group.add(torso);
    let legs = [], tail;
    if (pose === 'stand') {
        torso.position.y = 0.19;
        head.position.set(0, 0.085, 0.19);
        torso.add(head);
        // trunk, ruff, haunches: ellipsoids sharing one painted coat
        mesh(paint(ellipsoid(0.082, 0.078, 0.165), (nx, ny, nz) => coatColor(nx, ny, nz, { chest: 0.9 })), fur, [0, 0, -0.02], torso);
        mesh(paint(ellipsoid(0.088, 0.076, 0.072, 36, 24), (nx, ny, nz) => coatColor(nx, ny, nz, { chest: 1.4, freq: 30, phase: 1.2 }).lerp(tmp2.setHex(C.light), smooth(0.5, -0.2, ny) * 0.9)), fur, [0, -0.006, 0.1], torso);
        for (const s of [-1, 1]) mesh(paint(ellipsoid(0.052, 0.06, 0.072, 28, 20), (nx, ny, nz) => coatColor(nx, ny, nz, { freq: 36, phase: 0.6 })), fur, [s * 0.045, -0.012, -0.1], torso);
        // legs with socks
        legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
            const leg = new THREE.Group();
            leg.position.set(sx * 0.05, -0.035, sz * 0.1);
            torso.add(leg);
            mesh(paint(new THREE.CylinderGeometry(0.021, 0.019, 0.15, 18, 12), (nx, ny) => mix(C.light, C.base, smooth(-0.55, 0.1, ny))), fur, [0, -0.075, 0], leg);
            mesh(paint(ellipsoid(0.023, 0.016, 0.029, 18, 12), () => tmp.setHex(C.light)), fur, [0, -0.15, 0.008], leg);
            return leg;
        });
        // the plume: one smooth surface, thick in the middle, dark rings and a dark tip
        tail = new THREE.Group();
        tail.position.set(0, 0.03, -0.17);
        torso.add(tail);
        const pts = [[0, 0, 0], [0, 0.02, -0.07], [0, 0.09, -0.115], [0, 0.18, -0.1], [0, 0.235, -0.035], [0, 0.245, 0.04]].map((p) => new THREE.Vector3(...p));
        const radiusAt = (t) => 0.014 + (C.striped ? 0.04 : 0.012) * Math.sin(Math.PI * Math.min(1, t * 1.12)) ** 0.9 * (1 - 0.25 * t) + 0.002;
        const colorAt = (t, up) => {
            const ring = C.striped ? smooth(0.55, 0.85, Math.sin(t * 26 + 1.2)) * smooth(0.1, 0.9, t) : 0;
            const tip = smooth(0.86, 0.97, t);
            return mix(C.base, C.dark, Math.max(ring * 0.8, tip)).clone().lerp(tmp2.setHex(C.light), C.striped ? smooth(-0.1, -0.8, up) * 0.35 : 0);
        };
        mesh(plumeGeometry(pts, radiusAt, colorAt), fur, [0, 0, 0], tail);
    } else {
        // loaf: a rounded body low on the ground, paws tucked in front, tail wrapped around the side
        torso.position.y = 0.0;
        head.position.set(0, 0.145, 0.135);
        head.rotation.x = 0.1;
        torso.add(head);
        mesh(paint(ellipsoid(0.1, 0.082, 0.15), (nx, ny, nz) => coatColor(nx, ny, nz, { chest: 0.6 })), fur, [0, 0.08, -0.01], torso);
        mesh(paint(ellipsoid(0.09, 0.07, 0.07, 32, 20), (nx, ny, nz) => coatColor(nx, ny, nz, { chest: 1.2, freq: 30 })), fur, [0, 0.09, 0.09], torso);
        for (const s of [-1, 1]) {
            const paw = mesh(paint(ellipsoid(0.026, 0.02, 0.045, 18, 12), () => tmp.setHex(C.light)), fur, [s * 0.045, 0.02, 0.15], torso);
            paw.rotation.y = s * 0.12;
        }
        tail = new THREE.Group();
        torso.add(tail);
        const pts = [[0.03, 0.03, -0.14], [0.11, 0.03, -0.13], [0.15, 0.03, -0.03], [0.13, 0.03, 0.09], [0.05, 0.035, 0.17]].map((p) => new THREE.Vector3(...p));
        const radiusAt = (t) => 0.012 + (C.striped ? 0.026 : 0.012) * Math.sin(Math.PI * Math.min(1, t * 1.1)) ** 0.8 + 0.002;
        const colorAt = (t) => mix(C.base, C.dark, Math.max(C.striped ? smooth(0.55, 0.85, Math.sin(t * 26)) * 0.8 : 0, smooth(0.86, 0.97, t)));
        mesh(plumeGeometry(pts, radiusAt, colorAt), fur, [0, 0, 0], tail);
    }

    return { group, torso, head, ears, eyes, legs, tail, materials: [fur, earMat, innerEar, noseMat, irisMat, pupilMat, lidMat] };
}
