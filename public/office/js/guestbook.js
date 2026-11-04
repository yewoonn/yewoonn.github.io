// The guestbook behind the Messages window: notes visitors leave, stored in Firestore `guestbook`
// (see firestore.rules — anyone may read and add one; only the owner may delete).
import { firestore } from './firebase.js';

export const LIMITS = { name: 40, text: 500, cooldownMs: 30_000 };

export async function loadNotes(max = 100) {
    const f = await firestore();
    const snap = await f.getDocs(f.query(f.collection(f.db, 'guestbook'), f.orderBy('ts', 'desc'), f.limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })).reverse();
}

export async function addNote({ name, text }) {
    name = (name || '').trim().slice(0, LIMITS.name) || 'Anonymous';
    text = (text || '').trim().slice(0, LIMITS.text);
    if (!text) throw new Error('empty');
    const last = +localStorage.getItem('office:lastNote') || 0;
    if (Date.now() - last < LIMITS.cooldownMs) throw new Error('cooldown');
    const f = await firestore();
    const date = new Date().toISOString();
    await f.addDoc(f.collection(f.db, 'guestbook'), { name, text, date, ts: f.serverTimestamp() });
    try { localStorage.setItem('office:lastNote', String(Date.now())); } catch {}
    return { name, text, date };
}
