/* Moves data between this computer and Firestore with a service account key. No packages needed.
 *   node scripts/sync.mjs allow you@example.com        who may sign in to the app
 *   node scripts/sync.mjs push <csv file or folder>... replace those tables in the app
 *   node scripts/sync.mjs pull <folder>                save what was submitted on the phone
 *   node scripts/sync.mjs inbox <folder>               save the screenshots waiting for review
 *   node scripts/sync.mjs inbox-done <id>...           delete reviewed screenshots from the app
 * The key is read from FITTER_KEY, or ~/.fitter/service-account.json. Keep it out of this project. */
import { createSign } from 'node:crypto';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse, stringify } from './csv.mjs';

// Tables this computer may replace. The phone-* tables belong to the app and are only ever read.
export const PUSH = ['readings', 'waist', 'workouts', 'sessions', 'plan', 'coach', 'sleep', 'steps', 'food', 'mealplan', 'videos', 'career', 'settings'];
export const PULL = {
  'phone-workouts': ['date', 'kind', 'sport', 'minutes', 'distance_km', 'avg_hr', 'kcal'],
  'phone-sets': ['date', 'exercise', 'kg', 'reps', 'effort'],
  'phone-health': ['week_ending', 'avg_steps', 'avg_sleep_hours'],
  'phone-body': ['date', 'weight_kg', 'waist_cm']
};

const ID = /^[A-Za-z0-9_-]+$/;

export const encode = (rows) => ({ arrayValue: { values: rows.map((r) => ({ mapValue: { fields: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { stringValue: String(v ?? '') }])) } })) } });
export const decode = (doc) => (doc?.fields?.rows?.arrayValue?.values || []).map((v) => Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, x.stringValue ?? String(Object.values(x)[0])])));

export function assertion(key, now = Math.floor(Date.now() / 1000)) {
  const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
  const body = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  return `${body}.${createSign('RSA-SHA256').update(body).sign(key.private_key, 'base64url')}`;
}

export async function database(key, get = fetch) {
  const res = await get('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: assertion(key) }) });
  if (!res.ok) throw new Error(`Google refused the key (${res.status}). Download a new one if it was deleted.`);
  const token = (await res.json()).access_token;
  const base = `https://firestore.googleapis.com/v1/projects/${key.project_id}/databases/(default)/documents/`;
  const call = (path, options = {}) => get(base + path, { ...options, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
  const check = async (r, what) => { if (!r.ok) throw new Error(`${what} failed (${r.status}): ${(await r.json().catch(() => ({})))?.error?.message || ''}`); };
  return {
    async write(path, fields) { await check(await call(path, { method: 'PATCH', body: JSON.stringify({ fields }) }), `Writing ${path}`); },
    async read(path) { const r = await call(path); if (r.status === 404) return null; await check(r, `Reading ${path}`); return r.json(); },
    async list(collection) {
      const docs = [];
      let page = '';
      do {
        const r = await call(`${collection}?pageSize=20${page && `&pageToken=${encodeURIComponent(page)}`}`);
        await check(r, `Listing ${collection}`);
        const body = await r.json(); docs.push(...(body.documents || [])); page = body.nextPageToken || '';
      } while (page);
      return docs;
    },
    async remove(path) { await check(await call(path, { method: 'DELETE' }), `Deleting ${path}`); }
  };
}

export async function csvFiles(paths) {
  const found = [];
  for (const p of paths) {
    if ((await stat(p)).isDirectory()) found.push(...(await readdir(p)).filter((f) => f.endsWith('.csv')).map((f) => join(p, f)));
    else found.push(p);
  }
  return found.filter((f) => PUSH.includes(basename(f, '.csv')));
}

export async function run([command, ...args], db, log = console.log) {
  if (command === 'allow' && args.length) {
    const emails = args.map((e) => e.trim().toLowerCase());
    await db.write('config/access', { emails: { arrayValue: { values: emails.map((e) => ({ stringValue: e })) } } });
    log(`${emails.length} account(s) may now sign in.`);
  } else if (command === 'push' && args.length) {
    const files = await csvFiles(args);
    if (!files.length) throw new Error('No table files found there.');
    for (const file of files) {
      const rows = parse(await readFile(file, 'utf8')), name = basename(file, '.csv');
      await db.write(`tables/${name}`, { rows: encode(rows) });
      log(`${name}: ${rows.length} rows sent`);
    }
  } else if (command === 'pull' && args.length === 1) {
    await mkdir(args[0], { recursive: true });
    for (const [name, header] of Object.entries(PULL)) {
      const rows = decode(await db.read(`tables/${name}`));
      await writeFile(join(args[0], `${name}.csv`), stringify(header, rows));
      log(`${name}: ${rows.length} rows saved`);
    }
  } else if (command === 'inbox' && args.length === 1) {
    await mkdir(args[0], { recursive: true });
    const items = [];
    for (const doc of await db.list('inbox')) {
      const id = doc.name.split('/').pop(), get = (k) => doc.fields?.[k]?.stringValue || '';
      if (!ID.test(id)) continue;
      await writeFile(join(args[0], `${id}.jpg`), Buffer.from(get('image'), 'base64'));
      items.push({ id, file: `${id}.jpg`, quest: get('quest'), date: get('date'), kind: get('kind'), at: get('at') });
    }
    items.sort((a, b) => a.at.localeCompare(b.at));
    await writeFile(join(args[0], 'inbox.json'), JSON.stringify(items, null, 2));
    log(`${items.length} screenshot(s) waiting for review`);
  } else if (command === 'inbox-done' && args.length && args.every((id) => ID.test(id))) {
    for (const id of args) await db.remove(`inbox/${id}`);
    log(`${args.length} screenshot(s) deleted from the app`);
  } else throw new Error('Use: allow <email>... | push <file or folder>... | pull <folder> | inbox <folder> | inbox-done <id>...');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const path = process.env.FITTER_KEY || join(homedir(), '.fitter', 'service-account.json');
    let key;
    try { key = JSON.parse(await readFile(path, 'utf8')); } catch { throw new Error(`No service account key at ${path}. See docs/SETUP.md.`); }
    await run(process.argv.slice(2), await database(key));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
