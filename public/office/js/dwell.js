// Time on each part of the office: counts the seconds the visitor spends in the lobby, the room, a cat's
// panel or each MacBook window (see whereAmI in ui.js) while the tab is visible, and whenever the tab is
// hidden sends them as one document in Firestore `sessions` with page: "office" — the same shape the
// classic site writes (src/lib/analytics.ts), so the admin dashboard reads both. It goes through the
// REST API with `keepalive` so it survives the page closing. The owner's browser (marked by opening the
// admin page) is skipped, and nothing here may ever break the page.
import { config } from './firebase.js';
import { whereAmI } from './ui.js';

const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch { return null; } };
const isOwner = () => store('isOwner') === '1';
function visitorId() {   // shared with the classic site (same origin, same key)
    let id = store('visitorId');
    if (!id) id = store('visitorId', crypto.randomUUID?.() ?? String(Math.random()).slice(2)) || 'unknown';
    return id;
}
const todayKST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const key = (s) => String(s).toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 40);

let dwell = {};
function flush() {
    const entries = Object.entries(dwell).filter(([, s]) => s > 0).slice(0, 40);
    dwell = {};
    if (!entries.length || isOwner()) return;
    const int = (n) => ({ integerValue: String(Math.min(86400, Math.round(n))) });
    const total = entries.reduce((sum, [, s]) => sum + s, 0);
    const body = { fields: {
        ts: { timestampValue: new Date().toISOString() },
        date: { stringValue: todayKST() },
        visitorId: { stringValue: visitorId() },
        page: { stringValue: 'office' },
        total: int(total),
        durations: { mapValue: { fields: Object.fromEntries(entries.map(([k, s]) => [k, int(s)])) } },
    } };
    try {
        fetch(`https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents/sessions?key=${config.apiKey}`,
            { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
    } catch { /* ignore */ }
}

if (!isOwner()) {
    setInterval(() => {
        if (document.visibilityState !== 'visible') return;
        try { const k = key(whereAmI()); dwell[k] = (dwell[k] || 0) + 1; } catch { /* ignore */ }
    }, 1000);
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    addEventListener('pagehide', flush);
}
