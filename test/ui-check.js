// On the local demo page (/?demo) run in the console:  await (await import('/_test/ui-check.js')).uiCheck()
const errors = [];
addEventListener('error', (e) => errors.push(e.message));
addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));

export async function uiCheck() {
  window.demo = {};
  const fails = [], q = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
  const wait = (ms = 400) => new Promise((r) => setTimeout(r, ms));
  const expect = (ok, what) => { if (!ok) fails.push(what); };
  const tab = async (t) => { q(`[data-tab=${t}]`).click(); await wait(150); };
  const lines = (name) => (window.demoData()[name.replace('.csv', '')] || []).length;
  const give = async (id, count = 1) => {
    const c = document.createElement('canvas'); c.width = c.height = 20;
    const blob = await new Promise((r) => c.toBlob(r)), dt = new DataTransfer();
    for (let i = 0; i < count; i++) dt.items.add(new File([blob], `shot${i}.png`, { type: 'image/png' }));
    q('#' + id).files = dt.files; q('#' + id).dispatchEvent(new Event('change')); await wait(900);
  };
  const look = async (when) => {
    for (const t of ['home', 'quests', 'progress', 'attributes', 'boss']) {
      await tab(t);
      const view = q(`[data-view=${t}]`), text = view.innerText;
      expect(!/\b(NaN|undefined|null|Infinity)\b/.test(text), `${when} ${t}: bad value in "${(text.match(/.{0,30}\b(NaN|undefined|null|Infinity)\b.{0,20}/) || [''])[0]}"`);
      expect(document.documentElement.scrollWidth <= innerWidth, `${when} ${t}: scrolls sideways`);
      for (const img of view.querySelectorAll('img')) { if (img.hidden || !img.src) continue; await img.decode().catch(() => fails.push(`${when} ${t}: broken picture`)); }
    }
    await tab('home');
  };

  await look('start');
  if (errors.length) return { fails: [...fails, 'script errors on load: ' + errors.join(' | ')] };
  await tab('progress');
  let months = 0; while (!q('#prev').disabled && months < 60) { q('#prev').click(); months++; }
  expect(!/NaN|undefined/.test(q('[data-view=progress]').innerText), 'oldest month: bad value');
  for (let i = 0; i < 60 && !q('#next').disabled; i++) q('#next').click();
  await tab('home');

  // Daily quest, cardio
  q('[data-q=daily]').click();
  let before = lines('phone-workouts.csv');
  window.demo.scan = { kind: 'cardio', sport: 'Treadmill', minutes: 32, distance_km: 4.9, avg_hr: 134, kcal: 160 };
  await give('shot');
  expect(!q('#found input'), 'cardio should need no typing');
  q('#found button')?.click(); await wait(900);
  expect(lines('phone-workouts.csv') === before + 1, 'cardio workout was not saved');
  expect(q('#scanmsg').textContent === 'Daily quest submitted.', 'cardio: ' + q('#scanmsg').textContent);

  // Daily quest, strength
  before = lines('phone-sets.csv');
  window.demo.scan = { kind: 'strength', sport: 'Strength', minutes: 45, avg_hr: 120, kcal: 260 };
  await give('shot');
  const moves = all('.ex').length;
  expect(moves > 0, 'no preset sets offered');
  expect(all('.ex').every((d) => d.querySelectorAll('input')[2].value), 'a preset has no reps');
  all('.ex [type=checkbox]')[0]?.click();
  q('#found button')?.click(); await wait(1200);
  expect(lines('phone-sets.csv') === before + moves - 1, `sets saved: ${lines('phone-sets.csv') - before}, expected ${moves - 1}`);

  window.demo.scan = { kind: 'health', avg_steps: 5000 };
  await give('shot');
  expect(/weekly/i.test(q('#scanmsg').textContent) && !q('#found button'), 'weekly screenshot accepted as a workout');

  // Weekly quest
  q('[data-q=weekly]').click();
  q('#weekform button').click(); await wait();
  expect(/Nothing to submit/.test(q('#weekmsg').textContent), 'empty weekly report was accepted');
  const health = lines('phone-health.csv'), body = lines('phone-body.csv');
  window.demo.scan = { kind: 'health', avg_steps: 6120, avg_sleep_hours: 7.1, weight_kg: 62.7 };
  await give('weekshots', 3);
  expect(all('#weekfields input').length === 1, 'only the waist should be typed');
  q('[name=waist_cm]').value = '80'; q('#weekform button').click(); await wait(1200);
  expect(lines('phone-health.csv') === health + 1 && lines('phone-body.csv') === body + 1, 'weekly report was not saved');

  // A failed reading must be explained, not crash
  window.demo.status = 429;
  q('[data-q=daily]').click(); await give('shot');
  expect(/429/.test(q('#scanmsg').textContent), 'failed scan not explained');
  delete window.demo.status;

  await look('after submitting');
  expect(!errors.length, 'script errors: ' + errors.join(' | '));
  return { fails, level: q('#level').textContent, title: q('#title').textContent, hero: q('#heroimg').naturalWidth > 0, monthsBack: months, moves };
}
