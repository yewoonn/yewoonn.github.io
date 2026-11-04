// The room and everything in it: a small desk scene. Each clickable object is a group registered with
// its definition from config.js (the MacBook, the two Yeba drawings, the two cats, the door).
// Layout: Nori sits on the desk top left of the MacBook, Wei lies in the blue bed on the floor under the desk's
// right side, the drawings are pinned to the wall just above the desk.
import { THREE, GLTFLoader, DRACOLoader, DRACO_DECODER_PATH } from './three.js';
import { DOOR, ROOM, CAT_MODELS, FOLDERS, byId } from './config.js';
import { std, rbox, add, rod, rng, TAU } from './util.js';
import { plankTexture, signTexture, desktopScreenTexture } from './textures.js';

// Site palette, as materials.
const INK = 0x1a1916, TERRA = 0xc0432a, TEAL = 0x2f6f6a, CREAM = 0xfffdfa, WOOD = 0xd6b27f, WOOD_LIGHT = 0xe6cfa6;

export function buildRoom({ scene, world, register, entries }) {
    const lights = { mood: [] };
    /* ---------- room shell ---------- */
    {
        const planks = plankTexture();
        planks.wrapS = planks.wrapT = THREE.RepeatWrapping;
        planks.repeat.set(1, ROOM.depth / 6);
        const zMid = (ROOM.back + ROOM.front) / 2;
        const floor = add(world, new THREE.PlaneGeometry(6, ROOM.depth), std(0xffffff, { map: planks, roughness: 0.7 }), [0, 0, zMid], { cast: false });
        floor.rotation.x = -Math.PI / 2;
        lights.ceiling = new THREE.MeshBasicMaterial({ color: 0xf5f1ea });
        const ceiling = add(world, new THREE.PlaneGeometry(6, ROOM.depth), lights.ceiling, [0, ROOM.height, zMid], { cast: false, receive: false });
        ceiling.rotation.x = Math.PI / 2;
        const back = std(0xf3eee6), sideWall = std(0xe9e2d8);
        add(world, new THREE.BoxGeometry(6.4, ROOM.height, 0.2), back, [0, ROOM.height / 2, ROOM.back - 0.1]);
        add(world, new THREE.BoxGeometry(0.2, ROOM.height, ROOM.depth), sideWall, [-3.1, ROOM.height / 2, zMid]);
        const rightWall = lights.rightWall = std(0xe9e2d8, { emissive: 0xe9e2d8, emissiveIntensity: 0.3 });
        add(world, new THREE.BoxGeometry(0.2, ROOM.height, ROOM.depth), rightWall, [3.1, ROOM.height / 2, zMid], { cast: false });
        const trim = std(CREAM);
        add(world, new THREE.BoxGeometry(6.0, 0.1, 0.03), trim, [0, 0.05, ROOM.back + 0.015], { cast: false });
        for (const x of [-2.985, 2.985]) add(world, new THREE.BoxGeometry(0.03, 0.1, ROOM.depth), trim, [x, 0.05, zMid], { cast: false });
        // the cream rug in front of the desk
        add(world, rbox(1.6, 0.012, 0.9, 0.004), std(0xe4d8c4, { roughness: 0.95 }), [0, 0.006, -1.5], { cast: false });
        add(world, rbox(1.4, 0.013, 0.72, 0.004), std(0xf0e8da, { roughness: 0.95 }), [0, 0.0065, -1.5], { cast: false });
        // recessed light panels
        const glow = lights.panels = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
        for (const [x, z] of [[-1.4, -1.6], [1.4, -1.6], [-1.4, 1.2], [1.4, 1.2]]) {
            const p = add(world, new THREE.PlaneGeometry(1.3, 0.28), glow, [x, ROOM.height - 0.004, z], { cast: false, receive: false });
            p.rotation.x = Math.PI / 2;
        }
    }

    /* ---------- the desk: light wooden top, dark legs; Wei's bed goes under its right side ---------- */
    {
        const wood = std(WOOD, { roughness: 0.6 }), dark = std(0x2b2a26, { roughness: 0.6 });
        add(world, rbox(2.0, 0.05, 0.8, 0.015), wood, [0, 0.745, -2.35]);
        for (const [x, z] of [[-0.95, -2.7], [-0.95, -2.0], [0.95, -2.7], [0.95, -2.0]]) add(world, rbox(0.05, 0.72, 0.05, 0.01), dark, [x, 0.36, z]);
        add(world, rbox(1.9, 0.04, 0.03, 0.01), dark, [0, 0.62, -2.72]);

        // the MacBook, open, facing the room
        const mac = new THREE.Group();
        mac.position.set(0, 0.77, -2.3);
        const alu = std(0xd8dade, { roughness: 0.35, metalness: 0.5 }), keys = std(0x1f1e1b, { roughness: 0.7 });
        add(mac, rbox(0.62, 0.014, 0.42, 0.005), alu, [0, 0.007, 0]);                                   // base
        add(mac, rbox(0.52, 0.004, 0.2, 0.002), keys, [0, 0.016, -0.06]);                                 // keyboard
        add(mac, rbox(0.2, 0.002, 0.13, 0.002), std(0xcfd2d6, { roughness: 0.3, metalness: 0.4 }), [0, 0.016, 0.12], { cast: false });   // trackpad
        const lid = new THREE.Group();
        lid.position.set(0, 0.014, -0.21);
        lid.rotation.x = -0.32;   // open a little past upright, leaning back
        mac.add(lid);
        add(lid, rbox(0.62, 0.42, 0.01, 0.004), alu, [0, 0.21, 0]);                                       // lid
        add(lid, rbox(0.6, 0.4, 0.004, 0.002), std(0x101010, { roughness: 0.4 }), [0, 0.21, 0.006], { cast: false });   // bezel
        const screen = new THREE.MeshBasicMaterial({ map: desktopScreenTexture(FOLDERS), toneMapped: false });
        add(lid, new THREE.PlaneGeometry(0.57, 0.356), screen, [0, 0.215, 0.0085], { cast: false, receive: false });
        register(byId.desktop, mac);

        // lamp at the back-left corner of the desk, aimed at Nori
        const lampMat = std(INK, { roughness: 0.45 });
        const B = new THREE.Vector3(-0.9, 0.77, -2.66), E = new THREE.Vector3(-0.94, 1.18, -2.72), Hd = new THREE.Vector3(-0.82, 1.2, -2.58);
        add(world, new THREE.CylinderGeometry(0.07, 0.08, 0.025, 24), lampMat, [B.x, 0.7825, B.z]);
        rod(world, B, E, 0.011, lampMat);
        rod(world, E, Hd, 0.011, lampMat);
        const aim = new THREE.Vector3().subVectors(new THREE.Vector3(-0.55, 0.8, -2.3), Hd).normalize();
        const head = add(world, new THREE.ConeGeometry(0.07, 0.11, 24, 1, true), std(INK, { side: THREE.DoubleSide }));
        head.position.copy(Hd);
        head.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), aim);
        const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffc977, emissiveIntensity: 0.2 });
        add(world, new THREE.SphereGeometry(0.028, 16, 12), bulbMat, [0, 0, 0], { cast: false }).position.copy(Hd).addScaledVector(aim, 0.04);
        const lampLight = new THREE.PointLight(0xffc27a, 0, 3.5, 2);
        lampLight.position.copy(Hd).addScaledVector(aim, 0.09);
        scene.add(lampLight);
        lights.lamp = { light: lampLight, bulb: bulbMat };
        // a mug
        const mug = new THREE.Group();
        mug.position.set(0.5, 0.77, -2.12);
        const white = std(0xffffff, { roughness: 0.35 });
        add(mug, new THREE.CylinderGeometry(0.042, 0.038, 0.095, 24), white, [0, 0.0475, 0]);
        add(mug, new THREE.CylinderGeometry(0.0428, 0.0422, 0.022, 24), std(TERRA), [0, 0.06, 0]);
        add(mug, new THREE.CylinderGeometry(0.037, 0.037, 0.002, 20), std(0x6b4226), [0, 0.0955, 0], { cast: false });
        add(mug, new THREE.TorusGeometry(0.024, 0.0075, 8, 16, Math.PI), white, [0.042, 0.048, 0]).rotation.z = -Math.PI / 2;
        world.add(mug);
        // a night-time mood light on the drawer unit
        const moodLight = (pos, color, power, range, glow, off) => {
            const light = new THREE.PointLight(color, 0, range, 1.6);
            light.position.set(...pos);
            scene.add(light);
            lights.mood.push({ light, power, glow, on: color, off });
        };
        const orb = new THREE.MeshBasicMaterial({ color: 0xf3efe6, toneMapped: false });
        add(world, new THREE.CylinderGeometry(0.04, 0.05, 0.025, 20), std(INK), [0.78, 0.7825, -2.55]);
        add(world, new THREE.SphereGeometry(0.08, 24, 18), orb, [0.78, 0.87, -2.55], { cast: false, receive: false });
        moodLight([0.7, 1.0, -2.3], 0xffb061, 2.2, 4.0, orb, 0xf3efe6);
    }

    /* ---------- Yeba's two drawings, pinned straight onto the wall above the desk ---------- */
    {
        const g = new THREE.Group();
        g.position.set(0, 0, -2.996);   // the wall's face is at z = -3
        const loader = new THREE.TextureLoader();
        const pin = (x, y, col) => add(g, new THREE.SphereGeometry(0.011, 10, 8), std(col, { roughness: 0.4 }), [x, y, 0.012], { cast: false });
        // each at its own proportion: yeba.jpg is square (1400×1400), yeba2.jpeg a wide strip (2554×1038)
        const prints = [
            { id: 'yeba1', w: 0.36, h: 0.36,  x: -0.78, y: 1.2, rot: -0.035, pinCol: TERRA },
            { id: 'yeba2', w: 0.5,  h: 0.203, x: -0.08, y: 1.3, rot: 0.03,   pinCol: TEAL },
        ];
        for (const p of prints) {
            const def = byId[p.id];
            const paper = new THREE.Group();
            paper.position.set(p.x, p.y, 0);
            paper.rotation.z = p.rot;
            add(paper, new THREE.PlaneGeometry(p.w + 0.02, p.h + 0.02), std(CREAM, { roughness: 0.8 }), [0, 0, 0], { cast: false });
            const mat = std(0xf6f1e6, { roughness: 0.8 });
            loader.load(def.src, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true; });
            add(paper, new THREE.PlaneGeometry(p.w, p.h), mat, [0, 0, 0.002], { cast: false });
            g.add(paper);
            // Deliberately not pickable: the drawings are decoration, readable from the overview as is.
            pin(p.x, p.y + p.h / 2 + 0.004, p.pinCol);
        }
        world.add(g);
    }

    /* ---------- the window, right of the desk (tooltip: Seoul time) ---------- */
    const skyMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    {
        const g = new THREE.Group();
        g.position.set(1.45, 1.72, -2.99);
        add(g, new THREE.PlaneGeometry(0.96, 0.92), skyMat, [0, 0, 0.005], { cast: false, receive: false });
        const frame = std(CREAM, { roughness: 0.5 });
        add(g, rbox(1.08, 0.06, 0.06, 0.01), frame, [0, 0.49, 0.03]);
        add(g, rbox(1.08, 0.06, 0.06, 0.01), frame, [0, -0.49, 0.03]);
        for (const x of [-0.51, 0.51]) add(g, rbox(0.06, 1.04, 0.06, 0.01), frame, [x, 0, 0.03]);
        add(g, rbox(0.03, 0.92, 0.03, 0.005), frame, [0, 0, 0.02]);
        add(g, rbox(0.96, 0.03, 0.03, 0.005), frame, [0, 0.08, 0.02]);
        add(g, rbox(1.2, 0.04, 0.16, 0.01), frame, [0, -0.53, 0.07]);
        g.userData.entry = { def: { id: 'window', kind: 'tooltip' }, group: g };
        world.add(g);
    }

    /* ---------- the plant under the window, right of the desk ---------- */
    {
        const plant = new THREE.Group();
        plant.position.set(1.75, 0, -2.45);
        add(plant, new THREE.CylinderGeometry(0.2, 0.15, 0.38, 20), std(0xd67a58), [0, 0.19, 0]);
        add(plant, new THREE.CylinderGeometry(0.215, 0.215, 0.05, 20), std(0xc96d4c), [0, 0.37, 0]);
        add(plant, new THREE.CylinderGeometry(0.19, 0.19, 0.01, 20), std(0x5b4636), [0, 0.393, 0], { cast: false });
        const leafGeo = new THREE.IcosahedronGeometry(1, 1);
        const greens = [0x4f9a6b, 0x5fae7a, 0x3f845a];
        const pr = rng(5);
        for (let i = 0; i < 11; i++) {
            const pivot = new THREE.Group();
            pivot.position.y = 0.39;
            pivot.rotation.set(0, (i / 11) * TAU + pr() * 0.4, 0.25 + pr() * 0.55);
            const leaf = add(pivot, leafGeo, std(greens[i % 3], { flatShading: true, roughness: 0.8 }), [0, 0.3 + pr() * 0.12, 0]);
            leaf.scale.set(0.09, 0.3 + pr() * 0.1, 0.025);
            plant.add(pivot);
        }
        world.add(plant);
    }

    /* ---------- Wei's bed: a low blue oval with a rounded rim and an ivory cushion ---------- */
    {
        const g = new THREE.Group();
        g.position.set(0.6, 0, -2.25);   // under the desk's right side, between the legs
        const blue = std(0x7f93a8, { roughness: 0.95 }), ivory = std(0xf3ede0, { roughness: 0.95 });
        add(g, new THREE.CylinderGeometry(1, 1, 0.05, 36), blue, [0, 0.025, 0]).scale.set(0.33, 1, 0.25);
        const rim = add(g, new THREE.TorusGeometry(1, 0.045, 12, 40), blue, [0, 0.075, 0]);
        rim.rotation.x = Math.PI / 2;
        rim.scale.set(0.295, 0.215, 1);
        add(g, new THREE.CylinderGeometry(1, 1, 0.03, 36), ivory, [0, 0.065, 0], { cast: false }).scale.set(0.26, 1, 0.18);
        world.add(g);
    }

    /* ---------- the two cats (GLB), each a clickable object ---------- */
    const cats = {};
    {
        const loader = new GLTFLoader();
        loader.setDRACOLoader(new DRACOLoader().setDecoderPath(DRACO_DECODER_PATH));
        const placed = CAT_MODELS.map((cfg) => {
            const root = new THREE.Group();
            root.position.set(...cfg.position);
            root.rotation.y = cfg.yaw;
            register(byId[cfg.id], root);
            const it = { cfg, root, faced: !cfg.faceVisitor };
            const onModel = (gltf) => {
                const model = gltf.scene;
                model.traverse((o) => {
                    if (!o.isMesh) return;
                    o.castShadow = true;
                    o.receiveShadow = true;
                    for (const m of [].concat(o.material)) {
                        if (m.roughness !== undefined) m.roughness = Math.max(m.roughness, 0.85);
                        if (m.metalness !== undefined) m.metalness = 0;
                    }
                });
                const box = new THREE.Box3().setFromObject(model);
                model.scale.setScalar(cfg.height / box.getSize(new THREE.Vector3()).y);
                const box2 = new THREE.Box3().setFromObject(model);
                const c = box2.getCenter(new THREE.Vector3());
                model.position.set(-c.x, -box2.min.y + (cfg.lift || 0), -c.z);
                root.add(model);
            };
            const fail = (err) => console.warn(`[office] cat model ${cfg.src} did not load:`, err);
            it.loaded = new Promise((done) => {
                const ok = (gltf) => { onModel(gltf); done(true); };
                const bad = (err) => { fail(err); done(false); };
                loader.load(cfg.src, ok, undefined, () => (cfg.fallback ? loader.load(cfg.fallback, ok, undefined, bad) : bad('missing')));
            });
            return it;
        });
        cats.ready = Promise.all(placed.map((it) => it.loaded));
        cats.update = (dt, t, camera) => {
            for (const it of placed) {
                if (!it.faced && camera.isCamera) {
                    it.root.rotation.y = Math.atan2(camera.position.x - it.root.position.x, camera.position.z - it.root.position.z) + it.cfg.yaw;
                    it.faced = true;
                }
            }
        };
    }

    /* ---------- the door on the left wall, outside the opening view → lobby ---------- */
    const door = {};
    {
        const g = new THREE.Group();
        g.position.set(-2.99, 0, 1.6);
        g.rotation.y = Math.PI / 2;
        const trim = std(CREAM, { roughness: 0.5 });
        add(g, rbox(0.06, 2.18, 0.05, 0.01), trim, [-0.48, 1.09, 0.02]);
        add(g, rbox(0.06, 2.18, 0.05, 0.01), trim, [0.48, 1.09, 0.02]);
        add(g, rbox(1.02, 0.06, 0.05, 0.01), trim, [0, 2.15, 0.02]);
        add(g, new THREE.PlaneGeometry(0.9, 2.1), new THREE.MeshBasicMaterial({ color: 0xfdf1d3, toneMapped: false }), [0, 1.05, 0.004], { cast: false, receive: false });
        const hinge = new THREE.Group();
        hinge.position.set(-0.45, 0, 0.012);
        g.add(hinge);
        add(hinge, rbox(0.9, 2.08, 0.045, 0.01), std(TERRA, { roughness: 0.55 }), [0.45, 1.05, 0.022]);
        add(hinge, rbox(0.62, 0.7, 0.012, 0.006), std(0xcb5a42, { roughness: 0.55 }), [0.45, 0.55, 0.048]);
        add(hinge, new THREE.SphereGeometry(0.035, 16, 12), std(0xc9a15a, { metalness: 0.5, roughness: 0.3 }), [0.8, 1.0, 0.07]);
        add(hinge, new THREE.PlaneGeometry(0.42, 0.145), std(0xffffff, { map: signTexture() }), [0.45, 1.5, 0.046], { cast: false });
        Object.assign(door, { hinge, open: 0 });
        const entry = { def: DOOR, group: g, glow: false };
        g.userData.entry = entry;
        entries.set(DOOR.id, entry);
        world.add(g);
    }

    return { skyMat, door, lights, cats };
}
