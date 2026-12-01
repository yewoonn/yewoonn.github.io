// Everything with text or a pattern on it is drawn on a canvas at load time — no image assets.
import { canvasTex, rng, setFit, wobble, sketchRect, sketchArrow, roundRect, star, TAU } from './util.js';
import { MONTHS } from './clock.js';

// Site palette, as drawn on objects.
const INK = '#1a1916', SOFT = '#5f5953', TERRA = '#c0432a', TEAL = '#2f6f6a', GOLD = '#c9a85a';

export function plankTexture() {
    return canvasTex(1024, 1024, (c, W, H) => {
        const r = rng(7);
        const rows = 12;
        const rh = H / rows;
        for (let i = 0; i < rows; i++) {
            let x = -r() * 300;
            while (x < W) {
                const len = 260 + r() * 320;
                c.fillStyle = `hsl(33, 40%, ${73 + r() * 6}%)`;
                c.fillRect(x, i * rh, len, rh);
                c.strokeStyle = 'rgba(120, 85, 45, 0.08)';
                c.lineWidth = 1.5;
                for (let g = 0; g < 4; g++) {
                    const gy = i * rh + 8 + r() * (rh - 16);
                    c.beginPath();
                    c.moveTo(x + 6, gy);
                    c.bezierCurveTo(x + len * 0.3, gy + (r() - 0.5) * 6, x + len * 0.7, gy + (r() - 0.5) * 6, x + len - 6, gy);
                    c.stroke();
                }
                c.fillStyle = 'rgba(110, 75, 40, 0.28)';
                c.fillRect(x, i * rh, 2, rh);
                x += len;
            }
            c.fillStyle = 'rgba(110, 75, 40, 0.3)';
            c.fillRect(0, i * rh, W, 2);
        }
    });
}

export function whiteboardTexture() {
    return canvasTex(1728, 1144, (c, W, H) => {
        const r = rng(11);
        c.fillStyle = '#fdfcfa';
        c.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) {
            c.fillStyle = 'rgba(150, 140, 120, 0.05)';
            c.beginPath();
            c.ellipse(r() * W, r() * H, 120 + r() * 220, 40 + r() * 60, r() * 3, 0, TAU);
            c.fill();
        }
        c.lineCap = 'round';
        c.lineJoin = 'round';

        c.fillStyle = INK;
        c.font = '700 92px Caveat';
        c.fillText('Mentoring & Presentation', 80, 140);
        c.strokeStyle = INK;
        c.lineWidth = 5;
        wobble(c, 80, 164, 980, 158, r, 3);

        // divider down the middle
        c.strokeStyle = SOFT;
        c.lineWidth = 4;
        wobble(c, W / 2, 230, W / 2 + 4, 1000, r, 3);

        const columns = [
            { x: 80, color: TEAL, title: 'Mentoring', lines: [
                'HI-SW Mentoring Club', '  president & mentor · 2024–26',
                '60+ member club · 3 schools',
                'special-education classes', '  · 1.5 years',
                'explain the loop first,', '  then the model',
            ] },
            { x: W / 2 + 60, color: TERRA, title: 'Presentation', lines: [
                'PTSTAR · exec member · 2025–26',
                '  100+ audience · Excellence Award',
                'talks: ISMB ’26 · KCC ’26 (oral)',
                '  ISCB-Asia ’26 · Highlight Track',
                'posters: RECOMB ’25 · KCC ’25',
                '  · KOGO ’26  (2 awards ★)',
            ] },
        ];
        for (const col of columns) {
            c.fillStyle = col.color;
            c.font = '700 70px Caveat';
            c.fillText(col.title, col.x, 290);
            c.strokeStyle = col.color;
            c.lineWidth = 5;
            wobble(c, col.x, 308, col.x + 300, 304, r, 2.5);
            c.fillStyle = INK;
            col.lines.forEach((t, j) => {
                const sub = t.startsWith('  ');
                setFit(c, sub ? t.trim() : `– ${t}`, W / 2 - 150, sub ? 42 : 46, 500, 'Caveat');
                c.fillStyle = sub ? SOFT : INK;
                c.fillText(sub ? t.trim() : `– ${t}`, col.x + (sub ? 40 : 0), 380 + j * 68);
            });
        }

        // bottom line
        c.fillStyle = INK;
        c.font = '700 56px Caveat';
        c.fillText('teach → explain → present → repeat', 80, 1040);

        // doodle, left: three students
        c.strokeStyle = TEAL;
        c.lineWidth = 5;
        for (const x of [560, 640, 720]) {
            c.beginPath(); c.arc(x, 900, 22, 0, TAU); c.stroke();
            wobble(c, x, 922, x, 980, r, 1.5);
            wobble(c, x - 24, 950, x + 24, 950, r, 1.5);
            c.beginPath(); c.arc(x, 904, 10, 0.2, Math.PI - 0.2); c.stroke();   // smile
        }
        // doodle, right: a podium with a speaker and a speech bubble
        c.strokeStyle = TERRA;
        sketchRect(c, 1380, 900, 120, 100, r);
        c.beginPath(); c.arc(1440, 848, 24, 0, TAU); c.stroke();
        wobble(c, 1440, 872, 1440, 900, r, 1.5);
        wobble(c, 1410, 886, 1470, 886, r, 1.5);
        c.lineWidth = 4;
        c.beginPath(); c.ellipse(1560, 820, 70, 40, 0, 0, TAU); c.stroke();
        wobble(c, 1505, 848, 1480, 866, r, 1.5);
        c.fillStyle = TERRA;
        c.font = '700 40px Caveat';
        c.textAlign = 'center';
        c.fillText('DiSPA!', 1560, 834);
        c.textAlign = 'left';
        star(c, 1620, 760, 22, 9, GOLD);
    });
}

export function awardTexture({ venue, year, badge, color, paper }) {
    return canvasTex(512, 400, (c, W, H) => {
        c.fillStyle = '#fbf8f0';
        c.fillRect(0, 0, W, H);
        c.strokeStyle = '#d8c28a';
        c.lineWidth = 4;
        c.strokeRect(18, 18, W - 36, H - 36);
        c.lineWidth = 1.5;
        c.strokeRect(30, 30, W - 60, H - 60);
        c.textAlign = 'center';
        star(c, W / 2, 80, 24, 10, color);
        c.fillStyle = INK;
        setFit(c, venue, W - 90, 64, 600, 'EB Garamond');
        c.fillText(venue, W / 2, 170);
        c.fillStyle = SOFT;
        c.font = '500 28px "DM Mono"';
        c.fillText(year, W / 2, 210);
        c.fillStyle = color;
        roundRect(c, W / 2 - 118, 236, 236, 50, 25);
        c.fill();
        c.fillStyle = '#fff';
        c.font = '600 26px "DM Sans"';
        c.fillText(badge, W / 2, 270);
        c.fillStyle = SOFT;
        c.font = 'italic 500 28px "EB Garamond"';
        c.fillText(paper, W / 2, 334);
    });
}

export function calendarTexture(now) {
    return canvasTex(512, 640, (c, W) => {
        const r = rng(now.day);
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, W, 640);
        c.fillStyle = TERRA;
        c.fillRect(0, 0, W, 140);
        c.textAlign = 'center';
        c.fillStyle = '#fff';
        setFit(c, MONTHS[now.month - 1].toUpperCase(), W - 60, 56, 600, 'EB Garamond');
        c.fillText(MONTHS[now.month - 1].toUpperCase(), W / 2, 82);
        c.font = '500 28px "DM Mono"';
        c.fillText(String(now.year), W / 2, 120);

        const gx = 30, cw = (W - 60) / 7;
        c.fillStyle = '#857d74';
        c.font = '500 22px "DM Mono"';
        ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => c.fillText(d, gx + cw * i + cw / 2, 186));
        const first = new Date(Date.UTC(now.year, now.month - 1, 1)).getUTCDay();
        const nDays = new Date(Date.UTC(now.year, now.month, 0)).getUTCDate();
        c.font = '500 28px "DM Sans"';
        for (let d = 1; d <= nDays; d++) {
            const idx = first + d - 1;
            const x = gx + cw * (idx % 7) + cw / 2;
            const y = 244 + Math.floor(idx / 7) * 68;
            c.fillStyle = idx % 7 === 0 ? TERRA : INK;
            c.fillText(String(d), x, y);
            if (d === now.day) {
                c.strokeStyle = TERRA;
                c.lineWidth = 4;
                c.beginPath();
                for (let k = 0; k <= 26; k++) {
                    const a = (k / 24) * TAU - 0.4;
                    const rad = 30 + (r() - 0.5) * 3;
                    c.lineTo(x + Math.cos(a) * rad * 1.1, y - 10 + Math.sin(a) * rad);
                }
                c.stroke();
            }
        }
    });
}

export function stickyTexture(lines) {
    return canvasTex(256, 256, (c, W, H) => {
        c.fillStyle = '#ffe27a';
        c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(0,0,0,0.05)';
        c.fillRect(0, 0, W, 34);
        c.fillStyle = INK;
        c.textAlign = 'center';
        lines.forEach((t, i) => { setFit(c, t, W - 30, 50, 700, 'Caveat'); c.fillText(t, W / 2, 92 + i * 54); });
    });
}

export function spineTexture(text, bg) {
    return canvasTex(128, 576, (c, W, H) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(0, 40, W, 6);
        c.fillRect(0, H - 46, W, 6);
        c.save();
        c.translate(W / 2, H / 2);
        c.rotate(Math.PI / 2);
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        setFit(c, text, H - 130, 52, 600, 'EB Garamond');
        c.fillText(text, 0, 2);
        c.restore();
    });
}

export function envelopeTexture() {
    return canvasTex(512, 360, (c, W, H) => {
        c.fillStyle = '#fbf6ea';
        c.fillRect(0, 0, W, H);
        c.strokeStyle = 'rgba(120, 100, 70, 0.35)';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(8, 8);
        c.lineTo(W / 2, 200);
        c.lineTo(W - 8, 8);
        c.stroke();
        c.fillStyle = TERRA;
        c.beginPath();
        c.arc(W / 2, 200, 40, 0, TAU);
        c.fill();
        c.fillStyle = '#fff';
        c.font = '600 44px "EB Garamond"';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('@', W / 2, 198);
    });
}

export function keyboardTexture() {
    return canvasTex(512, 168, (c, W, H) => {
        c.fillStyle = '#d9d4ca';
        c.fillRect(0, 0, W, H);
        c.fillStyle = '#fdfcfa';
        const cols = 14, pad = 12, gap = 5;
        const kw = (W - pad * 2 - gap * (cols - 1)) / cols, kh = 24;
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < cols; col++) {
                roundRect(c, pad + col * (kw + gap), pad + row * (kh + gap), kw, kh, 4);
                c.fill();
            }
        }
        roundRect(c, pad + 4 * (kw + gap), pad + 4 * (kh + gap), kw * 6 + gap * 5, kh, 4);
        c.fill();
    });
}

export function signTexture() {
    return canvasTex(320, 110, (c, W, H) => {
        c.fillStyle = '#fffdfa';
        roundRect(c, 0, 0, W, H, 18);
        c.fill();
        c.fillStyle = INK;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        setFit(c, '← LOBBY', W - 40, 38, 600, 'EB Garamond');
        c.fillText('← LOBBY', W / 2, H / 2 + 2);
    });
}

// The big corkboard on the left wall: three columns headed by sticky notes, each with pinned photos and a
// handwritten memo card. `images` = { mentoring: [Image], presentation: [Image], research: [Image] };
// a missing photo is a plain tinted card. Redrawn once the real photos load (see room.js).
export function corkboardTexture(images = {}) {
    return canvasTex(1728, 1144, (c, W, H) => {
        const r = rng(17);
        c.fillStyle = '#d2b185';
        c.fillRect(0, 0, W, H);
        for (let i = 0; i < 5000; i++) {
            c.fillStyle = `rgba(90, 60, 30, ${0.04 + r() * 0.08})`;
            c.fillRect(r() * W, r() * H, 2 + r() * 3, 2 + r() * 3);
        }
        const pin = (x, y, col) => {
            c.fillStyle = 'rgba(0,0,0,0.25)';
            c.beginPath(); c.arc(x + 2, y + 3, 11, 0, TAU); c.fill();
            c.fillStyle = col;
            c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill();
            c.fillStyle = 'rgba(255,255,255,0.5)';
            c.beginPath(); c.arc(x - 3, y - 3, 4, 0, TAU); c.fill();
        };
        const paper = (x, y, w, h, rot, fill, draw) => {
            c.save();
            c.translate(x + w / 2, y + h / 2);
            c.rotate(rot);
            c.fillStyle = 'rgba(0,0,0,0.18)';
            c.fillRect(-w / 2 + 5, -h / 2 + 7, w, h);
            c.fillStyle = fill;
            c.fillRect(-w / 2, -h / 2, w, h);
            draw(-w / 2, -h / 2, w, h);
            c.restore();
        };
        const photo = (x, y, w, h, rot, img, tint) => paper(x, y, w, h, rot, '#fffdfa', (px, py, pw, ph) => {
            const ix = px + 12, iy = py + 12, iw = pw - 24, ih = ph - 44;
            if (img) {
                const sc = Math.max(iw / img.width, ih / img.height);
                const sw = iw / sc, shh = ih / sc;
                c.drawImage(img, (img.width - sw) / 2, (img.height - shh) / 2, sw, shh, ix, iy, iw, ih);
            } else {
                c.fillStyle = tint;
                c.fillRect(ix, iy, iw, ih);
                c.fillStyle = 'rgba(255,255,255,0.35)';
                c.fillRect(ix, iy, iw, ih * 0.55);
            }
        });
        const memo = (x, y, w, h, rot, lines) => paper(x, y, w, h, rot, '#fbf8f0', (px, py, pw) => {
            c.strokeStyle = 'rgba(192,67,42,0.35)';
            c.lineWidth = 2;
            for (let k = 1; k <= lines.length; k++) { c.beginPath(); c.moveTo(px + 16, py + 22 + k * 40); c.lineTo(px + pw - 16, py + 22 + k * 40); c.stroke(); }
            c.fillStyle = INK;
            c.textAlign = 'left';
            lines.forEach((t, k) => { setFit(c, t, pw - 36, 34, 500, 'Caveat'); c.fillText(t, px + 18, py + 16 + k * 40 + 34); });
        });
        const sticky = (x, y, w, h, rot, title, col) => paper(x, y, w, h, rot, '#ffe27a', (px, py, pw, ph) => {
            c.fillStyle = 'rgba(0,0,0,0.05)';
            c.fillRect(px, py, pw, 26);
            c.fillStyle = col;
            c.textAlign = 'center';
            const words = title.split(' ');
            const l1 = words.slice(0, -1).join(' '), l2 = words.slice(-1)[0];
            setFit(c, l1, pw - 30, 54, 700, 'Caveat'); c.fillText(l1, px + pw / 2, py + 78);
            setFit(c, l2, pw - 30, 54, 700, 'Caveat'); c.fillText(l2, px + pw / 2, py + 132);
        });

        const cols = [
            { x: 48,   title: 'IT Mentoring Club',      col: TEAL,  tint: '#9fb8a8', pins: TEAL,
              memo: ['HI-SW · president & mentor', '60+ members · 3 schools', '2024–26', 'special-education', 'classes · 1.5 yr'] },
            { x: 616,  title: 'Presentation Club',      col: TERRA, tint: '#cfa58f', pins: TERRA,
              memo: ['PTSTAR · exec member', '2025–26', '100+ audience', 'Excellence Award ★', 'peer-feedback website'] },
            { x: 1184, title: 'Research Presentation',  col: INK,   tint: '#b9c6d8', pins: GOLD,
              memo: ["ISMB '26 · oral · D.C.", "KCC '26 · oral", "ISCB-Asia '26 · Highlight", "posters: KOGO '26 ★", "KCC '25 ★ · RECOMB '25"] },
        ];
        // thin twine between the columns
        c.strokeStyle = 'rgba(90,60,30,0.35)';
        c.lineWidth = 3;
        for (const x of [600, 1168]) wobble(c, x, 40, x + 2, H - 40, r, 2);
        cols.forEach((k, i) => {
            const imgs = images[['mentoring', 'presentation', 'research'][i]] || [];
            sticky(k.x + 20, 36, 200, 170, -0.04 + i * 0.03, k.title, k.col);
            pin(k.x + 120, 48, k.pins);
            photo(k.x + 256, 48, 262, 200, 0.04 - i * 0.03, imgs[0], k.tint);
            pin(k.x + 387, 58, i === 1 ? TEAL : TERRA);
            photo(k.x + 30, 260, 262, 200, -0.03 + i * 0.02, imgs[1], k.tint);
            pin(k.x + 161, 270, k.pins);
            memo(k.x + 318, 282, 214, 252, 0.05 - i * 0.04, k.memo.slice(0, 5));
            pin(k.x + 425, 294, i === 2 ? TEAL : GOLD);
            photo(k.x + 60, 510, 262, 200, 0.03, imgs[2], k.tint);
            pin(k.x + 191, 520, i === 0 ? TERRA : k.pins);
            if (i === 2) {
                // a small ribbon for the two poster awards
                c.save(); c.translate(k.x + 440, 600);
                c.fillStyle = TERRA; c.beginPath(); c.moveTo(-18, 0); c.lineTo(18, 0); c.lineTo(12, 70); c.lineTo(0, 56); c.lineTo(-12, 70); c.closePath(); c.fill();
                c.fillStyle = GOLD; c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.fill();
                c.fillStyle = '#fff'; c.font = '700 26px Caveat'; c.textAlign = 'center'; c.fillText('×2', 0, 9);
                c.restore();
            }
        });
        c.fillStyle = INK;
        c.textAlign = 'left';
        c.font = '700 54px Caveat';
        c.fillText('teach → explain → present → repeat', 48, H - 48);
    });
}

// A news card pinned at the corkboard's edge: three short lines, details live in the News panel.
export function newsCardTexture() {
    return canvasTex(512, 640, (c, W, H) => {
        c.fillStyle = '#fffdfa';
        c.fillRect(0, 0, W, H);
        c.fillStyle = TERRA;
        c.fillRect(0, 0, W, 92);
        c.fillStyle = '#fff';
        c.textAlign = 'left';
        c.font = '600 44px "EB Garamond"';
        c.fillText('News', 32, 62);
        c.font = '500 18px "DM Mono"';
        c.textAlign = 'right';
        c.fillText('2026', W - 32, 60);
        c.textAlign = 'left';
        const items = [['NOV', 'ISCB-Asia 2026', 'Highlight Track oral'], ['AUG', 'Graduated', 'summa cum laude'], ['JUL', 'ISMB 2026 · oral', 'Washington, D.C.'], ['JUL', 'DiSPA published', 'Bioinformatics']];
        items.forEach(([m, t, sub], i) => {
            const y = 150 + i * 118;
            c.fillStyle = TERRA;
            c.font = '500 20px "DM Mono"';
            c.fillText(m, 32, y);
            c.fillStyle = INK;
            c.font = '600 34px "EB Garamond"';
            c.fillText(t, 110, y);
            if (sub) { c.fillStyle = SOFT; c.font = '400 22px "DM Sans"'; c.fillText(sub, 110, y + 34); }
            c.strokeStyle = 'rgba(26,25,22,0.12)';
            c.lineWidth = 2;
            c.beginPath(); c.moveTo(32, y + 62); c.lineTo(W - 32, y + 62); c.stroke();
        });
    });
}

// The open research notebook on the desk (Publications): a title, a sketched figure, a few lines.
export function notebookTexture() {
    return canvasTex(1024, 720, (c, W, H) => {
        const r = rng(23);
        c.fillStyle = '#fbf8f0';
        c.fillRect(0, 0, W, H);
        c.fillStyle = '#e8e2d8';
        c.fillRect(W / 2 - 4, 0, 8, H);
        c.strokeStyle = 'rgba(47,111,106,0.25)';
        c.lineWidth = 2;
        for (let y = 90; y < H; y += 44) for (const x0 of [40, W / 2 + 36]) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + W / 2 - 76, y); c.stroke(); }
        c.fillStyle = INK;
        c.textAlign = 'left';
        c.font = '700 54px Caveat';
        c.fillText('DiSPA', 48, 70);
        c.font = '500 34px Caveat';
        c.fillStyle = SOFT;
        c.fillText('substructure × pathway', 48, 130);
        c.fillText('attention', 48, 176);
        // a small attention grid and a molecule doodle
        const cells = rng(5);
        for (let row = 0; row < 4; row++) for (let col = 0; col < 6; col++) {
            const v = cells();
            c.fillStyle = v > 0.82 ? TERRA : v > 0.6 ? 'rgba(192,67,42,0.45)' : 'rgba(192,67,42,0.14)';
            c.fillRect(60 + col * 48, 230 + row * 44, 40, 36);
        }
        c.strokeStyle = TEAL;
        c.lineWidth = 5;
        const hex = [[420, 300], [455, 280], [490, 300], [490, 340], [455, 360], [420, 340]];
        c.beginPath(); hex.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
        c.fillStyle = INK;
        c.font = '500 32px Caveat';
        c.fillText('papers · talks · posters', 48, 520);
        c.fillText("ISMB '26 · KCC '26 · ISCB-Asia '26", 48, 568);
        // right page: a sketched roadmap arrow and a to-do
        c.strokeStyle = SOFT;
        c.lineWidth = 4;
        sketchArrow(c, W / 2 + 60, 160, W - 80, 160, r);
        c.fillStyle = SOFT;
        c.font = '500 32px Caveat';
        c.fillText('cell lines → patients', W / 2 + 60, 130);
        ['single-cell transfer', 'spatial contexts', 'clinician-readable'].forEach((t, i) => {
            c.strokeStyle = INK; c.lineWidth = 3;
            c.strokeRect(W / 2 + 60, 215 + i * 60, 26, 26);
            if (i === 0) { c.beginPath(); c.moveTo(W / 2 + 66, 228); c.lineTo(W / 2 + 74, 236); c.lineTo(W / 2 + 84, 218); c.stroke(); }
            c.fillStyle = INK; c.font = '500 32px Caveat';
            c.fillText(t, W / 2 + 102, 238 + i * 60);
        });
    });
}

// A conference badge on a lanyard (Recognition shelf): venue and name only.
export function badgeTexture(venue, line) {
    return canvasTex(360, 480, (c, W, H) => {
        c.fillStyle = '#fffdfa';
        c.fillRect(0, 0, W, H);
        c.fillStyle = TEAL;
        c.fillRect(0, 0, W, 110);
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        setFit(c, venue, W - 40, 44, 600, 'EB Garamond');
        c.fillText(venue, W / 2, 70);
        c.fillStyle = INK;
        setFit(c, 'Yewon Han', W - 40, 46, 600, 'EB Garamond');
        c.fillText('Yewon Han', W / 2, 230);
        c.fillStyle = SOFT;
        c.font = '500 22px "DM Mono"';
        c.fillText(line, W / 2, 280);
        c.fillStyle = TERRA;
        roundRect(c, W / 2 - 80, 340, 160, 44, 22);
        c.fill();
        c.fillStyle = '#fff';
        c.font = '600 22px "DM Sans"';
        c.fillText('SPEAKER', W / 2, 370);
    });
}

export function skyTexture(phase) {
    return canvasTex(512, 640, (c, W, H) => {
        const r = rng(3);
        const G = {
            day:   ['#7fbcef', '#d6ebfb', '#9fb3c9'],
            dawn:  ['#9fb7e3', '#fbd9c0', '#8f8aa3'],
            dusk:  ['#4f5f9f', '#f3a37b', '#5b4f6e'],
            night: ['#0a1631', '#253c69', '#18233d'],
        }[phase];
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, G[0]);
        g.addColorStop(1, G[1]);
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);

        if (phase === 'night') {
            for (let i = 0; i < 70; i++) {
                c.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`;
                c.fillRect(r() * W, r() * H * 0.62, 2 + r() * 2, 2 + r() * 2);
            }
            c.fillStyle = '#fdf3cf';
            c.beginPath(); c.arc(360, 130, 42, 0, TAU); c.fill();
            c.fillStyle = G[0];
            c.beginPath(); c.arc(380, 118, 38, 0, TAU); c.fill();
        } else if (phase === 'day') {
            c.fillStyle = '#fff6c9';
            c.beginPath(); c.arc(380, 120, 40, 0, TAU); c.fill();
            c.fillStyle = 'rgba(255,255,255,0.85)';
            for (const [x, y, s] of [[120, 170, 1], [330, 260, 0.8], [60, 330, 0.6]]) {
                for (const [dx, dy, rr] of [[0, 0, 36], [40, -14, 44], [86, 0, 34], [44, 12, 38]]) {
                    c.beginPath(); c.arc(x + dx * s, y + dy * s, rr * s, 0, TAU); c.fill();
                }
            }
        } else {
            c.fillStyle = phase === 'dusk' ? '#ffb46b' : '#ffd2a1';
            c.beginPath(); c.arc(150, 400, 54, 0, TAU); c.fill();
        }

        // Skyline with N Seoul Tower on Namsan
        c.fillStyle = G[2];
        c.beginPath();
        c.moveTo(0, H);
        c.quadraticCurveTo(250, 380, 512, 520);
        c.lineTo(512, H);
        c.fill();
        c.fillRect(252, 262, 10, 150);
        c.beginPath(); c.ellipse(257, 290, 24, 13, 0, 0, TAU); c.fill();
        c.fillRect(255, 200, 4, 70);
        const bld = [[0, 470, 70], [64, 430, 58], [118, 500, 64], [178, 450, 50], [226, 520, 80], [300, 470, 60], [356, 430, 70], [424, 490, 88]];
        const dark = phase === 'night' ? '#141d33' : phase === 'day' ? '#8aa0b8' : '#4e4462';
        for (const [x, y, w] of bld) {
            c.fillStyle = dark;
            c.fillRect(x, y, w, H - y);
            if (phase !== 'day') {
                for (let wy = y + 14; wy < H - 10; wy += 22) {
                    for (let wx = x + 8; wx < x + w - 10; wx += 16) {
                        if (r() < (phase === 'night' ? 0.45 : 0.2)) {
                            c.fillStyle = '#ffd98a';
                            c.fillRect(wx, wy, 7, 9);
                        }
                    }
                }
            }
        }
    });
}

// The MacBook screen: a quiet wallpaper with a row of small folder icons, as seen from the room. The real
// desktop is HTML; this is only what the little screen shows before you click.
export function desktopScreenTexture(folders) {
    return canvasTex(1024, 640, (c, W, H) => {
        // the blue wallpaper
        const g = c.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#5a45d8'); g.addColorStop(0.42, '#2b4ae0'); g.addColorStop(1, '#0e2a8c');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        const blob = (x, y, r, col) => { const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H); };
        blob(W * 0.18, H * 0.12, W * 0.5, 'rgba(150,125,255,0.8)');
        blob(W * 0.78, H * 0.22, W * 0.42, 'rgba(80,120,255,0.65)');
        blob(W * 0.55, H, W * 0.6, 'rgba(8,36,140,0.95)');
        c.save(); c.translate(W / 2, H / 2); c.rotate(-0.5);
        const rib = c.createLinearGradient(-80, 0, 80, 0); rib.addColorStop(0, 'rgba(255,255,255,0)'); rib.addColorStop(0.5, 'rgba(255,255,255,0.22)'); rib.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = rib; c.fillRect(-80, -H, 160, 2 * H); c.restore();
        // menu bar
        c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(0, 0, W, 36);
        c.fillStyle = '#111'; c.beginPath(); c.arc(26, 18, 7, 0, TAU); c.fill();
        c.font = '700 16px "DM Sans"'; c.textAlign = 'left'; c.fillText("Yewon's Corner", 44, 24);
        c.font = '500 15px "DM Sans"';
        let mx = 230; for (const m of ['Research', 'Contact', 'CV']) { c.fillText(m, mx, 24); mx += c.measureText(m).width + 22; }
        c.textAlign = 'right'; c.fillText('Fri Oct 30  9:51 PM', W - 24, 24);
        // folders down the left
        folders.forEach((f, i) => {
            const x = 30, y = 60 + i * 92, cx = x + 46;
            c.fillStyle = '#5ea6d8'; roundRect(c, cx - 30, y + 8, 60, 44, 6); c.fill(); roundRect(c, cx - 30, y + 4, 24, 10, 3); c.fill();
            c.fillStyle = '#a6d4f0'; roundRect(c, cx - 30, y + 16, 60, 36, 6); c.fill();
            c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '500 13px "DM Sans"'; c.fillText(f.label, cx, y + 70, 110);
        });
        // welcome text
        c.fillStyle = '#e5e7eb'; c.textAlign = 'center';
        c.font = '200 28px "DM Sans"'; c.fillText("Hey, I'm Yewon! Welcome to my", W / 2 + 40, H / 2 - 60);
        c.font = 'italic 400 120px "EB Garamond"'; c.fillText('MacBook', W / 2 + 40, H / 2 + 60);
        // dock
        const tiles = ['#3f93de', '#1f8ff0', '#f3f4f6', '#c8a06a', '#22262b', '#e5e7eb', '#cbd5e1', null, '#c8573c'];
        const tw = 46, gap = 8, sep = 10, n = tiles.filter(Boolean).length;
        const dockW = n * tw + (n - 1) * gap + sep + 20, dx = W / 2 - dockW / 2, dy = H - 72;
        c.fillStyle = 'rgba(255,255,255,0.22)'; roundRect(c, dx, dy, dockW, 60, 16); c.fill();
        let tx = dx + 10;
        for (const col of tiles) {
            if (!col) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(tx + 1, dy + 12, 1, 36); tx += sep; continue; }
            c.fillStyle = col; roundRect(c, tx, dy + 7, tw, tw, 11); c.fill(); tx += tw + gap;
        }
    });
}
