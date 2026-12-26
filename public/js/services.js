/* Joins the screens to Firebase and Gemini. Without a Firebase project (or with ?demo) everything stays in memory. */
import { CONFIG, isConfigured } from './config.js';
import * as records from './lib/records.js';
import { scan } from './lib/gemini.js';

const KEY = 'fitter:settings';
const DENIED = 'This account is not allowed. Add its address to config/access (see docs/SETUP.md).';

function local() {
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  return {
    load: () => ({ key: '', model: CONFIG.defaultGeminiModel, ...read() }),
    save: (s) => localStorage.setItem(KEY, JSON.stringify({ key: String(s.key || '').trim(), model: String(s.model || '').trim() || CONFIG.defaultGeminiModel }))
  };
}

function writers(add) {
  return {
    addWorkout: async (e) => add(records.workout(e)),
    addSets: async (date, list) => add(records.sets(date, list)),
    addHealth: async (e) => add(records.health(e)),
    addBody: async (e) => add(records.body(e))
  };
}

export async function createServices() {
  const settings = local();
  if (!isConfigured(CONFIG) || new URLSearchParams(location.search).has('demo')) return demo(settings);
  const fb = await (await import('./lib/firebase.js')).startFirebase(CONFIG.firebase);
  let report = () => {};
  const fail = (e) => report(e.code === 'permission-denied' ? new Error(DENIED) : e);
  return {
    demo: false, settings, email: fb.email, signIn: fb.signIn, signOut: fb.signOut,
    watch(cb, onError) { report = onError; return fb.watch(cb, fail); },
    scan: (data, type) => scan({ ...settings.load(), data, type, today: records.iso(new Date()) }),
    ...writers((r) => fb.add(r, fail))
  };
}

// The demo reads window.demo if a test page set it up. Nothing leaves the browser.
async function demo(settings) {
  const test = window.demo || {};
  let data = test.tables || {};
  if (!test.tables) { try { const res = await fetch('_local/tables.json'); if (res.ok) data = await res.json(); } catch { /* no local data */ } }
  let changed = () => {};
  window.demoData = () => data;
  return {
    demo: true, settings, email: () => 'demo', signIn: async () => {}, signOut: async () => {}, data: () => data,
    watch(cb) { changed = () => cb(data); changed(); },
    scan: async () => {
      const t = window.demo || {};
      if (t.status) throw new Error(`Gemini returned ${t.status}. Check the key, model name and free-tier limit.`);
      if (!t.scan) throw new Error('Screenshot reading is off in the demo.');
      return { ...t.scan };
    },
    ...writers((r) => { data = { ...data, [r.table]: [...(data[r.table] || []), ...r.rows] }; changed(); })
  };
}
