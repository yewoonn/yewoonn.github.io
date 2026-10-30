// The room and everything in it. Each hotspot object is a group registered under its section id.
// Layout: door, corkboard and gym corner on the left wall; bookshelf, calendar, frames, desk and window
// on the back wall; a round rug with the chair in the middle. See config.js for the hotspots.
import { THREE, GLTFLoader, DRACOLoader, DRACO_DECODER_PATH } from './three.js';
import { DOOR, ROOM, CAT_MODELS, BOARD_PHOTOS, byId } from './config.js';
import { std, rbox, add, rod, rng, TAU, canvasTex } from './util.js';
import {
    plankTexture, awardTexture, stickyTexture, spineTexture, envelopeTexture, keyboardTexture, signTexture,
    corkboardTexture,
} from './textures.js';

// Site palette, as materials.
const INK = 0x1a1916, TERRA = 0xc0432a, TEAL = 0x2f6f6a, GOLD = 0xc9a85a, CREAM = 0xfffdfa;

export function buildRoom({ scene, world, register, entries }) {
    // Materials and lights the time of day changes; scene.js drives them.
    const lights = { mood: [] };
    /* ---------- room shell ---------- */
    // A closed box that runs well past the camera, so the view is filled with room at any aspect ratio.
    {
        const planks = plankTexture();
        planks.wrapS = planks.wrapT = THREE.RepeatWrapping;
        planks.repeat.set(1, ROOM.depth / 6);
        const zMid = (ROOM.back + ROOM.front) / 2;
        const floor = add(world, new THREE.PlaneGeometry(6, ROOM.depth), std(0xffffff, { map: planks, roughness: 0.7 }),
            [0, 0, zMid], { cast: false });
        floor.rotation.x = -Math.PI / 2;
        // Unlit, or the hemisphere light would tint it with the floor's bounce colour.
        lights.ceiling = new THREE.MeshBasicMaterial({ color: 0xf5f1ea });
        const ceiling = add(world, new THREE.PlaneGeometry(6, ROOM.depth), lights.ceiling,
            [0, ROOM.height, zMid], { cast: false, receive: false });
        ceiling.rotation.x = Math.PI / 2;

        const back = std(0xf3eee6), sideWall = std(0xe9e2d8);
        add(world, new THREE.BoxGeometry(6.4, ROOM.height, 0.2), back, [0, ROOM.height / 2, ROOM.back - 0.1]);
        add(world, new THREE.BoxGeometry(0.2, ROOM.height, ROOM.depth), sideWall, [-3.1, ROOM.height / 2, zMid]);
        // The sun shines in over the right wall, so it must not cast a shadow across the room.
        // It also faces away from the sun, so it glows a little to match the left wall.
        const rightWall = lights.rightWall = std(0xe9e2d8, { emissive: 0xe9e2d8, emissiveIntensity: 0.3 });
        add(world, new THREE.BoxGeometry(0.2, ROOM.height, ROOM.depth), rightWall, [3.1, ROOM.height / 2, zMid], { cast: false });
        const trim = std(CREAM);
        add(world, new THREE.BoxGeometry(6.0, 0.1, 0.03), trim, [0, 0.05, ROOM.back + 0.015], { cast: false });
        for (const x of [-2.985, 2.985]) add(world, new THREE.BoxGeometry(0.03, 0.1, ROOM.depth), trim, [x, 0.05, zMid], { cast: false });

        // rug under the chair
        add(world, new THREE.CylinderGeometry(1.2, 1.2, 0.015, 64), std(0xe0d3bf), [0.45, 0.0075, -1.4], { cast: false });
        add(world, new THREE.CylinderGeometry(0.98, 0.98, 0.017, 64), std(0xeee5d6), [0.45, 0.0085, -1.4], { cast: false });

        // recessed light panels
        const glow = lights.panels = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
        for (const [x, z] of [[-1.4, -1.6], [1.4, -1.6], [-1.4, 1.2], [1.4, 1.2]]) {
            const p = add(world, new THREE.PlaneGeometry(1.3, 0.28), glow, [x, ROOM.height - 0.004, z], { cast: false, receive: false });
            p.rotation.x = Math.PI / 2;
        }
    }

    /* ---------- desk + decor ---------- */
    {
        const wood = std(0xd6b27f, { roughness: 0.6 }), dark = std(0x2b2a26, { roughness: 0.6 });
        add(world, rbox(2.8, 0.06, 1.0, 0.02), wood, [0.55, 0.75, -2.5]);
        add(world, rbox(0.05, 0.72, 0.92, 0.01), dark, [-0.8, 0.36, -2.5]);
        add(world, rbox(0.05, 0.72, 0.92, 0.01), dark, [1.9, 0.36, -2.5]);
        add(world, rbox(2.6, 0.34, 0.03, 0.01), dark, [0.55, 0.5, -2.92]);
        // drawer cabinet
        const cab = std(0xf3f0ea);
        add(world, rbox(0.46, 0.62, 0.8, 0.015), cab, [1.58, 0.33, -2.5]);
        for (const y of [0.48, 0.2]) add(world, rbox(0.16, 0.025, 0.02, 0.008), dark, [1.58, y, -2.095]);

        // keyboard + mouse
        const kb = std(0xffffff, { map: keyboardTexture(), roughness: 0.6 });
        const kbSide = std(0xd9d4ca);
        add(world, new THREE.BoxGeometry(0.62, 0.022, 0.2), [kbSide, kbSide, kb, kbSide, kbSide, kbSide], [0.45, 0.791, -2.2]);
        add(world, new THREE.BoxGeometry(0.28, 0.004, 0.22), std(TEAL), [0.98, 0.782, -2.19], { cast: false });
        add(world, rbox(0.065, 0.03, 0.105, 0.014), std(0xffffff, { roughness: 0.4 }), [0.98, 0.797, -2.19]);

        // mug
        const mug = new THREE.Group();
        mug.position.set(-0.06, 0.78, -2.12);
        const white = std(0xffffff, { roughness: 0.35 });
        add(mug, new THREE.CylinderGeometry(0.045, 0.04, 0.1, 24), white, [0, 0.05, 0]);
        add(mug, new THREE.CylinderGeometry(0.0458, 0.0452, 0.025, 24), std(TERRA), [0, 0.062, 0]);
        add(mug, new THREE.CylinderGeometry(0.04, 0.04, 0.002, 20), std(0x6b4226), [0, 0.1005, 0], { cast: false });
        const handle = add(mug, new THREE.TorusGeometry(0.026, 0.008, 8, 16, Math.PI), white, [0.045, 0.05, 0]);
        handle.rotation.z = -Math.PI / 2;
        world.add(mug);

        // pen holder
        const pens = new THREE.Group();
        pens.position.set(-0.42, 0.78, -2.84);
        add(pens, new THREE.CylinderGeometry(0.04, 0.04, 0.1, 20), std(INK), [0, 0.05, 0]);
        [[TEAL, 0.3, 0.2], [TERRA, -0.25, 0.1], [GOLD, 0.05, -0.3]].forEach(([col, rx, rz], i) => {
            const p = add(pens, new THREE.CylinderGeometry(0.006, 0.006, 0.16, 8), std(col), [0.012 * (i - 1), 0.1, 0.01 * (i - 1)]);
            p.rotation.set(rx * 0.4, 0, rz * 0.4);
        });
        world.add(pens);

        // a water bottle where the desk meets the window
        add(world, new THREE.CylinderGeometry(0.035, 0.035, 0.22, 20), std(TEAL, { roughness: 0.4 }), [1.85, 0.89, -2.62]);
        add(world, new THREE.CylinderGeometry(0.02, 0.03, 0.04, 20), std(INK), [1.85, 1.02, -2.62]);

        // desk lamp (light turns on after sunset in Seoul)
        const lampMat = std(INK, { roughness: 0.45 });
        const B = new THREE.Vector3(-0.62, 0.8, -2.82), E = new THREE.Vector3(-0.68, 1.22, -2.9), Hd = new THREE.Vector3(-0.46, 1.26, -2.62);
        add(world, new THREE.CylinderGeometry(0.075, 0.085, 0.025, 24), lampMat, [B.x, 0.7925, B.z]);
        rod(world, B, E, 0.011, lampMat);
        rod(world, E, Hd, 0.011, lampMat);
        const D = new THREE.Vector3(-0.3, 0.78, -2.35);
        const aim = new THREE.Vector3().subVectors(D, Hd).normalize();
        const head = add(world, new THREE.ConeGeometry(0.075, 0.12, 24, 1, true), std(INK, { side: THREE.DoubleSide }));
        head.position.copy(Hd);
        head.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), aim);
        const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffc977, emissiveIntensity: 0.2 });
        const bulb = add(world, new THREE.SphereGeometry(0.03, 16, 12), bulbMat, [0, 0, 0], { cast: false });
        bulb.position.copy(Hd).addScaledVector(aim, 0.04);
        const lampLight = new THREE.PointLight(0xffc27a, 0, 3.5, 2);
        lampLight.position.copy(Hd).addScaledVector(aim, 0.09);
        scene.add(lampLight);
        lights.lamp = { light: lampLight, bulb: bulbMat };

        // Mood lights, only lit at night: an LED strip behind the desk and a glowing orb on the bookshelf.
        const moodLight = (pos, color, power, range, glow, off) => {
            const light = new THREE.PointLight(color, 0, range, 1.6);
            light.position.set(...pos);
            scene.add(light);
            lights.mood.push({ light, power, glow, on: color, off });
        };
        const strip = new THREE.MeshBasicMaterial({ color: 0xd9d4ca, toneMapped: false });
        add(world, new THREE.BoxGeometry(2.5, 0.025, 0.025), strip, [0.55, 0.8, -2.975], { cast: false, receive: false });
        moodLight([0.5, 1.25, -2.8], 0xff9a5a, 2.2, 3.6, strip, 0xd9d4ca);
        const orb = new THREE.MeshBasicMaterial({ color: 0xf3efe6, toneMapped: false });
        add(world, new THREE.CylinderGeometry(0.05, 0.06, 0.03, 20), std(INK), [-2.55, 2.135, -2.77]);
        add(world, new THREE.SphereGeometry(0.11, 24, 18), orb, [-2.55, 2.25, -2.77], { cast: false, receive: false });
        moodLight([-2.45, 2.3, -2.45], 0xffb061, 2.6, 4.5, orb, 0xf3efe6);

        // chair
        const chair = new THREE.Group();
        chair.position.set(0.4, 0, -1.45);
        chair.rotation.y = Math.PI + 0.45;
        const seat = std(TEAL, { roughness: 0.7 }), chairDark = std(INK, { roughness: 0.5 }), chrome = std(0xb7bcc4, { roughness: 0.3, metalness: 0.5 });
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU;
            const leg = add(chair, rbox(0.035, 0.03, 0.3, 0.01), chairDark, [Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15]);
            leg.rotation.y = a;
            add(chair, new THREE.SphereGeometry(0.025, 10, 8), chairDark, [Math.sin(a) * 0.29, 0.025, Math.cos(a) * 0.29]);
        }
        add(chair, new THREE.CylinderGeometry(0.025, 0.025, 0.34, 12), chrome, [0, 0.24, 0]);
        add(chair, rbox(0.5, 0.08, 0.48, 0.035), seat, [0, 0.44, 0]);
        add(chair, rbox(0.05, 0.3, 0.03, 0.01), chairDark, [0, 0.58, -0.24]);
        const backrest = add(chair, rbox(0.46, 0.46, 0.06, 0.03), seat, [0, 0.82, -0.25]);
        backrest.rotation.x = -0.12;
        world.add(chair);

        // plant
        const plant = new THREE.Group();
        plant.position.set(2.45, 0, -2.4);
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

    /* ---------- window (tooltip: Seoul time) ---------- */
    const skyMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    {
        const g = new THREE.Group();
        g.position.set(2.3, 1.85, -2.99);
        add(g, new THREE.PlaneGeometry(0.9, 1.1), skyMat, [0, 0, 0.005], { cast: false, receive: false });
        const frame = std(CREAM, { roughness: 0.5 });
        add(g, rbox(1.02, 0.06, 0.06, 0.01), frame, [0, 0.58, 0.03]);
        add(g, rbox(1.02, 0.06, 0.06, 0.01), frame, [0, -0.58, 0.03]);
        add(g, rbox(0.06, 1.22, 0.06, 0.01), frame, [-0.48, 0, 0.03]);
        add(g, rbox(0.06, 1.22, 0.06, 0.01), frame, [0.48, 0, 0.03]);
        add(g, rbox(0.03, 1.1, 0.03, 0.005), frame, [0, 0, 0.02]);
        add(g, rbox(0.9, 0.03, 0.03, 0.005), frame, [0, 0.12, 0.02]);
        add(g, rbox(1.14, 0.04, 0.16, 0.01), frame, [0, -0.62, 0.07]);
        g.userData.entry = { def: { id: 'window', kind: 'tooltip' }, group: g };
        world.add(g);
    }

    /* ---------- hotspot: monitor → Research ---------- */
    {
        const g = new THREE.Group();
        g.position.set(0.45, 0.78, -2.72);
        g.scale.setScalar(1.35);  // oversized on purpose: it's the centerpiece
        const dark = std(0x1f1e1b, { roughness: 0.4 }), metal = std(0xb7bcc4, { roughness: 0.35, metalness: 0.4 });
        add(g, rbox(0.34, 0.02, 0.22, 0.008), metal, [0, 0.01, 0.02]);
        add(g, rbox(0.06, 0.34, 0.04, 0.01), metal, [0, 0.18, -0.035]);
        add(g, rbox(1.06, 0.68, 0.045, 0.015), dark, [0, 0.47, 0]);
        // The screen: the research roadmap.
        const screen = canvasTex(1024, 640, (c, W, H) => {
            const TERRA_H = '#c0432a', TEAL_H = '#2f6f6a', INK_H = '#1a1916', SOFT_H = '#5f5953';
            c.fillStyle = '#fffdfa';
            c.fillRect(0, 0, W, H);
            c.fillStyle = INK_H;
            c.fillRect(0, 0, W, 6);
            c.textAlign = 'left';
            c.fillStyle = INK_H;
            c.font = '600 48px "EB Garamond"';
            c.fillText('Research roadmap', 48, 76);
            c.fillStyle = SOFT_H;
            c.font = 'italic 500 26px "EB Garamond"';
            c.fillText('explainable AI → precision medicine', 48, 112);
            c.fillStyle = TERRA_H;
            c.font = '500 16px "DM Mono"';
            c.textAlign = 'right';
            c.fillText('PRISM LAB · DONGGUK UNIVERSITY', W - 48, 72);
            c.textAlign = 'left';
            const steps = [
                { n: '01', tag: 'NOW',       color: INK_H,   title: ['Interpretable', 'models'],     sub: ['attention you can audit:', 'which substructure,', 'which pathway, and why'] },
                { n: '02', tag: 'ISMB 2026', color: TEAL_H,  title: ['Drug response', 'prediction'], sub: ['DiSPA · 94 KEGG pathways', 'as the cellular context', 'of a drug response'] },
                { n: '03', tag: 'NEXT',      color: TERRA_H, title: ['Precision', 'medicine'],       sub: ['from cell lines to patients', 'single-cell · spatial', 'decisions a clinician reads'] },
            ];
            const bw = 280, gap = 44, bx0 = 48, by = 150, bh = 300;
            steps.forEach((st, i) => {
                const x = bx0 + i * (bw + gap);
                if (i === 2) { c.fillStyle = 'rgba(192,67,42,0.07)'; c.fillRect(x, by, bw, bh); }
                c.strokeStyle = st.color;
                c.lineWidth = i === 2 ? 5 : 3;
                c.strokeRect(x, by, bw, bh);
                c.fillStyle = st.color;
                c.font = '500 22px "DM Mono"';
                c.fillText(st.n, x + 22, by + 44);
                c.textAlign = 'right';
                c.font = '500 15px "DM Mono"';
                c.fillText(st.tag, x + bw - 22, by + 42);
                c.textAlign = 'left';
                c.fillStyle = INK_H;
                c.font = '600 34px "EB Garamond"';
                c.fillText(st.title[0], x + 22, by + 112);
                c.fillText(st.title[1], x + 22, by + 152);
                c.fillStyle = SOFT_H;
                c.font = '400 20px "DM Sans"';
                st.sub.forEach((t, k) => c.fillText(t, x + 22, by + 214 + k * 30));
                if (i < 2) {
                    const ax = x + bw + 8, ay = by + bh / 2;
                    c.strokeStyle = SOFT_H;
                    c.lineWidth = 3;
                    c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + gap - 16, ay); c.stroke();
                    c.beginPath(); c.moveTo(ax + gap - 26, ay - 9); c.lineTo(ax + gap - 16, ay); c.lineTo(ax + gap - 26, ay + 9); c.stroke();
                }
            });
            c.fillStyle = INK_H;
            c.font = 'italic 500 28px "EB Garamond"';
            c.fillText('a model is only useful if a clinician can read why', 48, 520);
            c.fillStyle = TERRA_H;
            c.font = '500 17px "DM Mono"';
            c.fillText('NEXT: PHD IN BIOMEDICAL AI · AI FOR DRUG DISCOVERY · EXPLAINABLE AI', 48, 566);
            c.fillStyle = SOFT_H;
            c.textAlign = 'right';
            c.fillText('DiSPA · Bioinformatics (ISMB 2026)', W - 48, 602);
        });
        add(g, new THREE.PlaneGeometry(0.98, 0.6125), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }), [0, 0.47, 0.0235], { cast: false, receive: false });
        register(byId.research, g);
    }

    /* ---------- hotspot: bookshelf → About ---------- */
    {
        const g = new THREE.Group();
        g.position.set(-2.2, 0, -2.77);
        const frame = std(0xf6f3ee, { roughness: 0.6 });
        add(g, new THREE.BoxGeometry(1.2, 2.1, 0.015), std(0xe3dccf), [0, 1.05, -0.2]);
        for (const x of [-0.6, 0.6]) add(g, rbox(0.035, 2.1, 0.42, 0.008), frame, [x, 1.05, 0]);
        const levels = [0.04, 0.52, 1.0, 1.48, 1.96];
        for (const y of levels) add(g, rbox(1.2, 0.035, 0.42, 0.008), frame, [0, y, 0]);
        add(g, rbox(1.24, 0.04, 0.44, 0.008), frame, [0, 2.1, 0]);

        const palette = [INK, TERRA, TEAL, GOLD, 0xe8dfcf, 0x7a9886, 0x3d5a80, 0xd9b98c];
        const r = rng(21);
        const labelled = {
            2: [['B.S. CS', '#1a1916'], ['PRISM', '#2f6f6a'], ['DiSPA', '#c0432a'], ['ISCB', '#b8923f']],
        };
        levels.slice(0, 4).forEach((y, li) => {
            const base = y + 0.0175;
            let x = -0.56;
            if (li === 0) {
                add(g, rbox(0.5, 0.3, 0.36, 0.02), std(0xe0d3bf), [-0.28, base + 0.15, 0]);
                add(g, rbox(0.5, 0.3, 0.36, 0.02), std(0xf3efe6), [0.28, base + 0.15, 0]);
                return;
            }
            const labels = labelled[li] || [];
            labels.forEach(([text, bg]) => {
                const w = 0.085, h = 0.38, d = 0.3;
                const side = std(new THREE.Color(bg).getHex());
                const spine = std(0xffffff, { map: spineTexture(text, bg) });
                add(g, new THREE.BoxGeometry(w, h, d), [side, side, side, side, spine, side], [x + w / 2, base + h / 2, 0.02]);
                x += w + 0.006;
            });
            const stop = li === 3 ? 0.18 : 0.56;
            while (x < stop - 0.05) {
                const w = 0.035 + r() * 0.04, h = 0.26 + r() * 0.13, d = 0.26 + r() * 0.05;
                add(g, new THREE.BoxGeometry(w, h, d), std(palette[Math.floor(r() * palette.length)]), [x + w / 2, base + h / 2, 0.02]);
                x += w + 0.004;
            }
            if (li === 3) {
                // globe
                add(g, new THREE.CylinderGeometry(0.06, 0.07, 0.02, 20), std(INK), [0.38, base + 0.01, 0]);
                add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), std(0xb7bcc4, { metalness: 0.5 }), [0.38, base + 0.05, 0]);
                const globe = add(g, new THREE.IcosahedronGeometry(0.12, 2), std(TEAL, { flatShading: true }), [0.38, base + 0.2, 0]);
                globe.rotation.z = 0.4;
            }
        });
        // small succulent on top
        add(g, new THREE.CylinderGeometry(0.07, 0.055, 0.1, 16), std(0xf3efe6), [0.35, 2.17, 0]);
        add(g, new THREE.IcosahedronGeometry(0.08, 0), std(0x5fae7a, { flatShading: true }), [0.35, 2.26, 0]);
        register(byId.about, g);
    }

    /* ---------- hotspot: the big corkboard on the left wall → Mentoring ---------- */
    // Three columns under sticky notes: IT Mentoring Club, Presentation Club, Research Presentation.
    // Photos listed in BOARD_PHOTOS are drawn onto the board as they load.
    {
        const g = new THREE.Group();
        g.position.set(-2.995, 1.7, -1.4);
        g.rotation.y = Math.PI / 2;
        const wood = std(0xa98457, { roughness: 0.7 });
        add(g, rbox(2.16, 1.46, 0.04, 0.008), wood, [0, 0, 0]);
        const boardMat = std(0xffffff, { map: corkboardTexture(), roughness: 0.9 });
        add(g, new THREE.PlaneGeometry(2.04, 1.35), boardMat, [0, 0, 0.021], { cast: false });
        const loaded = {};
        for (const [key, list] of Object.entries(BOARD_PHOTOS)) {
            loaded[key] = [];
            list.slice(0, 3).forEach((src, i) => {
                const img = new Image();
                img.onload = () => {
                    loaded[key][i] = img;
                    boardMat.map?.dispose();
                    boardMat.map = corkboardTexture(loaded);
                    boardMat.needsUpdate = true;
                };
                img.src = src;
            });
        }
        register(byId.mentoring, g);
    }

    /* ---------- hotspot: frames → Recognition ---------- */
    {
        const g = new THREE.Group();
        const gold = std(0xd4a32a, { roughness: 0.35, metalness: 0.45 });
        const awards = [
            { venue: 'ISMB 2026', year: 'Washington, D.C.', badge: 'Proceedings · Oral', color: '#c0432a', paper: 'DiSPA' },
            { venue: 'ISCB', year: '2026', badge: 'Fellowship', color: '#b8923f', paper: 'Int. Society for Comp. Biology' },
            { venue: 'KOGO 2026', year: 'Winter Symposium', badge: 'Excellence Award', color: '#2f6f6a', paper: 'poster' },
            { venue: 'KCC 2025', year: 'KIISE', badge: 'Excellence Award', color: '#2f6f6a', paper: 'poster' },
        ];
        awards.forEach((a, i) => {
            const f = new THREE.Group();
            f.position.set(-0.62 + i * 0.68, 2.4 + (i % 2 ? 0.04 : -0.02), -2.98);
            f.rotation.z = [0.015, -0.01, 0.02, -0.015][i];
            f.scale.setScalar(1.2);
            add(f, rbox(0.5, 0.4, 0.03, 0.008), gold, [0, 0, 0]);
            add(f, new THREE.PlaneGeometry(0.44, 0.344), std(0xffffff, { map: awardTexture(a), roughness: 0.5 }), [0, 0, 0.0155], { cast: false });
            g.add(f);
        });
        register(byId.recognition, g);
    }

    /* ---------- hotspot: calendar → News ---------- */
    let calendarPage;
    {
        const g = new THREE.Group();
        g.position.set(-1.2, 1.55, -2.988);
        g.scale.setScalar(1.2);
        add(g, rbox(0.5, 0.64, 0.012, 0.004), std(0xffffff), [0, 0, 0]);
        calendarPage = add(g, new THREE.PlaneGeometry(0.48, 0.6), std(0xffffff, { roughness: 0.6 }), [0, -0.01, 0.0065], { cast: false });
        add(g, rbox(0.5, 0.05, 0.02, 0.006), std(TERRA), [0, 0.33, 0.004]);
        add(g, new THREE.SphereGeometry(0.012, 10, 8), std(0x8a99ab, { metalness: 0.5 }), [0, 0.37, 0.01]);
        const note = add(g, new THREE.PlaneGeometry(0.19, 0.19), std(0xffffff, { map: stickyTexture(["ISCB-Asia '26", 'Nov 18 · oral', 'Highlight Track']) }), [0.2, -0.24, 0.012], { cast: false });
        note.rotation.z = 0.09;
        register(byId.news, g);
    }

    /* ---------- DNA double helix on the desk (it turns slowly) ---------- */
    let helixSpin;
    {
        const g = new THREE.Group();
        g.position.set(1.42, 0.78, -2.74);
        add(g, new THREE.CylinderGeometry(0.065, 0.075, 0.02, 24), std(INK, { roughness: 0.4 }), [0, 0.01, 0]);
        helixSpin = new THREE.Group();
        helixSpin.position.y = 0.02;
        g.add(helixSpin);
        add(helixSpin, new THREE.CylinderGeometry(0.004, 0.004, 0.44, 8), std(0xb7bcc4, { metalness: 0.6, roughness: 0.3 }), [0, 0.22, 0]);
        const strandA = std(TEAL, { roughness: 0.4 }), strandB = std(TERRA, { roughness: 0.4 }), rung = std(0xf3efe6, { roughness: 0.5 });
        const N = 24, Hh = 0.4, R = 0.055, turns = 2;
        for (let i = 0; i < N; i++) {
            const y = 0.03 + (i / (N - 1)) * Hh, th = (i / (N - 1)) * turns * TAU;
            const p1 = new THREE.Vector3(Math.cos(th) * R, y, Math.sin(th) * R);
            const p2 = new THREE.Vector3(-p1.x, y, -p1.z);
            add(helixSpin, new THREE.SphereGeometry(0.012, 10, 8), strandA, p1.toArray());
            add(helixSpin, new THREE.SphereGeometry(0.012, 10, 8), strandB, p2.toArray());
            rod(helixSpin, p1, p2, 0.0035, rung);
        }
        world.add(g);
    }

    /* ---------- hotspot: gym corner → Movement ---------- */
    {
        const g = new THREE.Group();
        g.position.set(-2.3, 0, -0.95);
        const mat = std(TEAL, { roughness: 0.9 }), iron = std(INK, { roughness: 0.5, metalness: 0.3 });
        // yoga mat, half unrolled along the wall
        add(g, rbox(0.6, 0.012, 1.5, 0.006), mat, [0, 0.006, 0.1]);
        const roll = add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.6, 24), mat, [0, 0.07, -0.68]);
        roll.rotation.z = Math.PI / 2;
        // a pair of dumbbells
        for (const [x, z, rot] of [[0.48, -0.35, 0.12], [0.5, -0.02, -0.08]]) {
            const d = new THREE.Group();
            d.position.set(x, 0.05, z);
            d.rotation.y = rot;
            const bar = add(d, new THREE.CylinderGeometry(0.012, 0.012, 0.34, 12), std(0xb7bcc4, { metalness: 0.6, roughness: 0.3 }));
            bar.rotation.z = Math.PI / 2;
            for (const px of [-0.13, 0.13]) {
                const plate = add(d, new THREE.CylinderGeometry(0.05, 0.05, 0.045, 24), iron, [px, 0, 0]);
                plate.rotation.z = Math.PI / 2;
            }
            g.add(d);
        }
        // kettlebell
        add(g, new THREE.SphereGeometry(0.085, 20, 16), iron, [0.22, 0.085, 0.75]);
        const handle = add(g, new THREE.TorusGeometry(0.06, 0.012, 10, 20, Math.PI), iron, [0.22, 0.16, 0.75]);
        handle.rotation.y = Math.PI / 2;
        // running shoes, kicked off by the mat
        for (const [x, z, rot] of [[0.55, 0.5, 0.25], [0.66, 0.62, 0.12]]) {
            const s = new THREE.Group();
            s.position.set(x, 0, z);
            s.rotation.y = rot;
            add(s, rbox(0.11, 0.02, 0.29, 0.008), std(CREAM, { roughness: 0.6 }), [0, 0.01, 0]);
            add(s, rbox(0.1, 0.07, 0.27, 0.03), std(TERRA, { roughness: 0.7 }), [0, 0.055, 0]);
            add(s, rbox(0.06, 0.03, 0.1, 0.012), std(CREAM, { roughness: 0.6 }), [0, 0.1, 0.03]);
            g.add(s);
        }
        register(byId.movement, g);
    }

    /* ---------- hotspot: letter tray → Contact ---------- */
    {
        const g = new THREE.Group();
        g.position.set(-0.47, 0.78, -2.36);
        g.rotation.y = 0.12;
        g.scale.setScalar(1.25);
        const tray = std(TEAL, { roughness: 0.55 });
        add(g, new THREE.BoxGeometry(0.36, 0.012, 0.27), tray, [0, 0.006, 0]);
        add(g, new THREE.BoxGeometry(0.36, 0.045, 0.01), tray, [0, 0.0225, 0.13]);
        add(g, new THREE.BoxGeometry(0.36, 0.06, 0.01), tray, [0, 0.03, -0.13]);
        for (const x of [-0.175, 0.175]) add(g, new THREE.BoxGeometry(0.01, 0.045, 0.27), tray, [x, 0.0225, 0]);
        const paper = std(0xf7f1e3);
        const env = std(0xffffff, { map: envelopeTexture() });
        [[0xffffff, -0.05], [0xf2ede0, 0.04], [null, -0.02]].forEach(([col, rot], i) => {
            const mats = col === null ? [paper, paper, env, paper, paper, paper] : std(col);
            const m = add(g, new THREE.BoxGeometry(0.3, 0.006, 0.21), mats, [0, 0.016 + i * 0.008, 0]);
            m.rotation.y = rot;
        });
        register(byId.contact, g);
    }

    /* ---------- two cats: hover one for its card ---------- */
    // Both are GLB models from CAT_MODELS (Way lying on the rug, Nori sitting on the floor). Their own
    // textures are kept; only size, direction, lighting and shadows are set here. Each turns toward the
    // visitor on the first frame. No deformation animation: a scanned cat should keep its pose.
    const cats = {};
    {
        const loader = new GLTFLoader();
        loader.setDRACOLoader(new DRACOLoader().setDecoderPath(DRACO_DECODER_PATH));
        const placed = CAT_MODELS.map((cfg) => {
            const root = new THREE.Group();
            root.position.set(...cfg.position);
            root.rotation.y = cfg.yaw;
            root.userData.entry = { def: byId[cfg.id], group: root, glow: false };
            world.add(root);
            const it = { cfg, root, body: null, faced: !cfg.faceVisitor };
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
                it.body = new THREE.Group();
                it.body.add(model);
                root.add(it.body);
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
        cats.update = (dt, t, camera, still) => {
            helixSpin.rotation.y = still ? 0.6 : t * 0.45;
            for (const it of placed) {
                if (!it.faced && camera.isCamera) {
                    it.root.rotation.y = Math.atan2(camera.position.x - it.root.position.x, camera.position.z - it.root.position.z) + it.cfg.yaw;
                    it.faced = true;
                }
            }
        };
        cats.update(0, 0, { position: new THREE.Vector3(2, 1, 3) }, true);
    }

    /* ---------- door → lobby ---------- */
    const door = {};
    {
        const g = new THREE.Group();
        g.position.set(-2.99, 0, 0.32);
        g.rotation.y = Math.PI / 2;
        const trim = std(CREAM, { roughness: 0.5 });
        add(g, rbox(0.06, 2.18, 0.05, 0.01), trim, [-0.48, 1.09, 0.02]);
        add(g, rbox(0.06, 2.18, 0.05, 0.01), trim, [0.48, 1.09, 0.02]);
        add(g, rbox(1.02, 0.06, 0.05, 0.01), trim, [0, 2.15, 0.02]);
        add(g, new THREE.PlaneGeometry(0.9, 2.1), new THREE.MeshBasicMaterial({ color: 0xfdf1d3, toneMapped: false }), [0, 1.05, 0.004], { cast: false, receive: false });
        const hinge = new THREE.Group();
        hinge.position.set(-0.45, 0, 0.012);
        g.add(hinge);
        const panelMat = std(TERRA, { roughness: 0.55 });   // terracotta, same as the lobby door
        add(hinge, rbox(0.9, 2.08, 0.045, 0.01), panelMat, [0.45, 1.05, 0.022]);
        add(hinge, rbox(0.62, 0.7, 0.012, 0.006), std(0xcb5a42, { roughness: 0.55 }), [0.45, 0.55, 0.048]);
        add(hinge, new THREE.SphereGeometry(0.035, 16, 12), std(0xc9a15a, { metalness: 0.5, roughness: 0.3 }), [0.8, 1.0, 0.07]);
        add(hinge, new THREE.PlaneGeometry(0.42, 0.145), std(0xffffff, { map: signTexture() }), [0.45, 1.5, 0.046], { cast: false });
        Object.assign(door, { hinge, open: 0 });
        const entry = { def: DOOR, group: g, glow: false };
        g.userData.entry = entry;
        entries.set(DOOR.id, entry);
        world.add(g);
    }

    return { skyMat, calendarPage, door, lights, cats };
}
