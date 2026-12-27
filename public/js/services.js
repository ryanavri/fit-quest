/* Joins the screens to Firebase. Without a Firebase project (or with ?demo) everything stays in memory. */
import { CONFIG, isConfigured } from './config.js';
import * as records from './lib/records.js';

const DENIED = 'This account is not allowed. Add its address to config/access (see docs/SETUP.md).';

function writers(add, upload) {
  return {
    addUpload: async (e) => upload(records.upload(e)),
    addWorkout: async (e) => add(records.workout(e)),
    addSets: async (date, list) => add(records.sets(date, list)),
    addHealth: async (e) => add(records.health(e)),
    addBody: async (e) => add(records.body(e))
  };
}

export async function createServices() {
  localStorage.removeItem('fitter:settings'); // an API key stored by version 1.0
  if (!isConfigured(CONFIG) || new URLSearchParams(location.search).has('demo')) return demo();
  const fb = await (await import('./lib/firebase.js')).startFirebase(CONFIG.firebase);
  let report = () => {};
  const fail = (e) => report(e.code === 'permission-denied' ? new Error(DENIED) : e);
  return {
    demo: false, email: fb.email, signIn: fb.signIn, signOut: fb.signOut,
    watch(cb, onError) { report = onError; return fb.watch(cb, fail); },
    watchInbox: (cb) => fb.watchInbox(cb),
    ...writers((r) => fb.add(r, fail), (u) => fb.upload(u, fail))
  };
}

// The demo reads window.demo if a test page set it up. Nothing leaves the browser.
async function demo() {
  const test = window.demo || {};
  let data = test.tables || {};
  if (!test.tables) { try { const res = await fetch('_local/tables.json'); if (res.ok) data = await res.json(); } catch { /* no local data */ } }
  let changed = () => {}, waiting = () => {};
  const inbox = [];
  window.demoData = () => data;
  window.demoInbox = () => inbox;
  return {
    demo: true, email: () => 'demo', signIn: async () => {}, signOut: async () => {}, data: () => data,
    watch(cb) { changed = () => cb(data); changed(); },
    watchInbox(cb) { waiting = () => cb(inbox.length); waiting(); },
    ...writers((r) => { data = { ...data, [r.table]: [...(data[r.table] || []), ...r.rows] }; changed(); }, (u) => {
      if (window.demo?.failUpload) throw new Error('The upload was refused.');
      inbox.push(u); waiting();
    })
  };
}
