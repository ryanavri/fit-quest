import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { readFile, readdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as records from '../public/js/lib/records.js';
import { ART } from '../public/js/art.js';
import { PROGRAMME } from '../public/js/programme.js';
import { parse, stringify } from '../scripts/csv.mjs';
import { assertion, database, decode, encode, run } from '../scripts/sync.mjs';

const root = new URL('../', import.meta.url);
const now = new Date(2026, 11, 26, 8, 0);
const reply = (body, status = 200) => ({ ok: status < 300, status, json: async () => body });

test('bad values are dropped and dates fall back to today', () => {
  const [w] = records.workout({ date: 'yesterday', kind: 'x', sport: 'Run', minutes: 9999, avg_hr: 130 }, now).rows;
  assert.deepEqual([w.date, w.kind, w.minutes, w.avg_hr], ['2026-12-26', 'cardio', '', '130']);
  const [b] = records.body({ weight_kg: -1, waist_cm: '80' }, now).rows;
  assert.deepEqual([b.weight_kg, b.waist_cm], ['', '80']);
});

test('identical sets are both kept', () => {
  const { rows } = records.sets('2026-12-26', [{ exercise: 'Row', kg: 10, reps: '8' }, { exercise: 'Row', kg: 10, reps: '8' }], now);
  assert.notEqual(rows[0].at, rows[1].at);
});

test('an upload keeps only what is expected', () => {
  const u = records.upload({ quest: 'weekly', kind: 'strength', date: 'x', image: 'abc', extra: 1 }, now);
  assert.deepEqual(Object.keys(u), ['quest', 'date', 'kind', 'image', 'at']);
  assert.deepEqual([u.quest, u.date, u.kind], ['weekly', '2026-12-26', '']);
});

test('screenshots are saved for review, then deleted by id', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'fitter-')), gone = [];
  const text = (v) => ({ stringValue: v });
  const doc = (id, at) => ({ name: `x/inbox/${id}`, fields: { quest: text('daily'), date: text('2026-12-26'), kind: text('cardio'), at: text(at), image: text(Buffer.from('jpeg').toString('base64')) } });
  const db = { list: async () => [doc('b2', '2'), doc('a1', '1'), doc('..', '3')], remove: async (p) => { gone.push(p); } };
  await run(['inbox', dir], db, () => {});
  assert.deepEqual(JSON.parse(await readFile(join(dir, 'inbox.json'), 'utf8')).map((i) => i.id), ['a1', 'b2']);
  assert.equal(await readFile(join(dir, 'a1.jpg'), 'utf8'), 'jpeg');
  await run(['inbox-done', 'a1'], db, () => {});
  assert.deepEqual(gone, ['inbox/a1']);
  await assert.rejects(run(['inbox-done', '../tables/plan'], db, () => {}), /Use:/);
  await rm(dir, { recursive: true });
});

test('CSV survives a round trip and cannot carry formulas', () => {
  const rows = parse(stringify(['a', 'b'], [{ a: 'one, "two"\nthree', b: '=1+1' }]));
  assert.deepEqual(rows, [{ a: 'one, "two"\nthree', b: "'=1+1" }]);
});

test('the sign-in token is signed with the service account key', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  const [head, body, signature] = assertion({ client_email: 'x@y', private_key: privateKey }, 100).split('.');
  assert.ok(createVerify('RSA-SHA256').update(`${head}.${body}`).verify(publicKey, signature, 'base64url'));
  assert.equal(JSON.parse(Buffer.from(body, 'base64url')).exp, 3700);
});

test('push never replaces what the phone recorded, pull reads it back', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'fitter-')), store = {};
  const db = { write: async (p, fields) => { store[p] = { fields }; }, read: async (p) => store[p] || null };
  await writeFile(join(dir, 'plan.csv'), 'date,session\n2026-12-26,Workout D\n');
  await writeFile(join(dir, 'phone-sets.csv'), 'date\nold\n');
  await run(['push', dir], db, () => {});
  assert.deepEqual(Object.keys(store), ['tables/plan']);
  assert.deepEqual(decode(store['tables/plan']), [{ date: '2026-12-26', session: 'Workout D' }]);
  store['tables/phone-sets'] = { fields: { rows: encode([{ date: '2026-12-26', exercise: 'Row', kg: '10', reps: '8', effort: '', at: 'z' }]) } };
  await run(['pull', dir], db, () => {});
  assert.equal(parse(await readFile(join(dir, 'phone-sets.csv'), 'utf8'))[0].exercise, 'Row');
  await run(['allow', ' Me@Example.com '], db, () => {});
  assert.equal(store['config/access'].fields.emails.arrayValue.values[0].stringValue, 'me@example.com');
  await rm(dir, { recursive: true });
});

test('a refused key and a refused write are reported', async () => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  const key = { client_email: 'x@y', project_id: 'p', private_key: privateKey };
  await assert.rejects(database(key, async () => reply({}, 401)), /refused the key/);
  const db = await database(key, async (url) => (url.includes('oauth2') ? reply({ access_token: 't' }) : reply({ error: { message: 'no' } }, 403)));
  await assert.rejects(db.write('tables/plan', {}), /403.*no/);
});

test('every picture listed exists, and every programme exercise has one', async () => {
  for (const file of Object.values(ART)) await readFile(new URL('public/' + file, root));
  const app = await readFile(new URL('public/js/app.js', root), 'utf8');
  const names = new Function('return ' + app.match(/const ART_NAMES = (\[[\s\S]*?\]);\n/)[1])();
  for (const { exercise } of PROGRAMME.filter((v) => v.workout !== 'P')) {
    const name = names.find(([re]) => re.test(exercise))?.[1];
    assert.ok(name && (ART[name] || name === 'treadmill-run'), exercise);
  }
});

test('only signed-in accounts on the list can reach the data', async () => {
  const rules = await readFile(new URL('firestore.rules', root), 'utf8');
  assert.match(rules, /email_verified == true/);
  assert.doesNotMatch(rules, /if true/);
  assert.doesNotMatch(rules, /match \/config/);
});

test('every module the app imports is present', async () => {
  for (const dir of ['public/js/', 'public/js/lib/']) for (const f of await readdir(new URL(dir, root))) {
    if (!f.endsWith('.js')) continue;
    const text = await readFile(new URL(dir + f, root), 'utf8');
    for (const [, path] of text.matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) await readFile(new URL(path, new URL(dir + f, root)));
  }
});

test('decimals typed with a comma are kept', () => {
  assert.equal(records.body({ date: '2026-12-28', waist_cm: '82,5' }).rows[0].waist_cm, '82.5');
  assert.equal(records.sets('2026-12-28', [{ exercise: 'Row', kg: '7,5', reps: '8' }]).rows[0].kg, '7.5');
});
