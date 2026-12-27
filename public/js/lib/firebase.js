/* Firebase SDK from Google's CDN (no build step): Google sign-in and a database that keeps a copy on the phone. */
export const SDK = 'https://www.gstatic.com/firebasejs/12.6.0/';

export async function startFirebase(config) {
  const [app, auth, fs] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
  const instance = app.initializeApp(config);
  let db;
  try { db = fs.initializeFirestore(instance, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
  catch { db = fs.getFirestore(instance); }
  const a = auth.getAuth(instance);
  await a.authStateReady();
  return {
    email: () => a.currentUser?.email || '',
    signIn: () => auth.signInWithPopup(a, new auth.GoogleAuthProvider()),
    signOut: () => auth.signOut(a),
    watch(cb, fail) {
      return fs.onSnapshot(fs.collection(db, 'tables'), (snap) => {
        // An empty answer from the phone's copy does not mean there is nothing: wait for the server.
        if (snap.empty && snap.metadata.fromCache) return;
        cb(Object.fromEntries(snap.docs.map((d) => [d.id, d.data().rows || []])));
      }, fail);
    },
    // How many screenshots still wait for review. A failure here only hides the count.
    watchInbox(cb) { return fs.onSnapshot(fs.collection(db, 'inbox'), (snap) => cb(snap.size), () => cb(0)); },
    upload(doc, fail) { fs.addDoc(fs.collection(db, 'inbox'), doc).catch(fail); },
    // Not awaited by callers: offline, Firestore confirms only after reaching the server.
    add({ table, rows }, fail) { fs.setDoc(fs.doc(db, 'tables', table), { rows: fs.arrayUnion(...rows) }, { merge: true }).catch(fail); }
  };
}
