// Firebase for the office page (the guestbook). The web config is public by design — the same values
// ship in the main site's bundle (.env.production); what protects the data is firestore.rules.
// The SDK is loaded from Google's CDN only when the Messages window first opens.
export const config = {
    apiKey: 'AIzaSyDvjWSX7DBa7bFQqgHxnVgBSSRQhKe_Ac0',
    authDomain: 'personal-website-8c321.firebaseapp.com',
    projectId: 'personal-website-8c321',
    storageBucket: 'personal-website-8c321.firebasestorage.app',
    messagingSenderId: '744556004326',
    appId: '1:744556004326:web:f5c3b704303faa4a3bcc27',
};
const CDN = 'https://www.gstatic.com/firebasejs/10.14.1';
let ready = null;
export function firestore() {
    ready ??= Promise.all([import(`${CDN}/firebase-app.js`), import(`${CDN}/firebase-firestore-lite.js`)]).then(([app, fs]) => {
        const db = fs.getFirestore(app.initializeApp(config));
        return { db, ...fs };
    });
    return ready;
}
