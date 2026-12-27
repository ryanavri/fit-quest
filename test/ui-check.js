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
    for (const t of ['home', 'quests', 'sensei', 'meals', 'progress', 'boss']) {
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

  const sent = () => window.demoInbox().length;
  const submit = async (selector) => { q(selector)?.click(); await wait(1500); };
  const pickKind = (v) => { const s = q('#found [name=kind]'); s.value = v; s.dispatchEvent(new Event('change')); };

  // Daily quest, cardio
  q('[data-q=daily]').click();
  let before = lines('phone-workouts.csv'), waiting = sent();
  await give('shot');
  pickKind('cardio');
  q('#found [name=minutes]').value = '32';
  await submit('#found .go');
  expect(lines('phone-workouts.csv') === before + 1, 'cardio workout was not saved');
  expect(sent() === waiting + 1, 'cardio screenshot was not sent');
  expect(/waiting for review/.test(q('#scanmsg').textContent), 'cardio: ' + q('#scanmsg').textContent);

  // Daily quest, strength
  before = lines('phone-sets.csv');
  await give('shot');
  pickKind('strength');
  const moves = all('.ex').length;
  expect(moves > 0, 'no preset sets offered');
  expect(all('.ex').every((d) => [...d.querySelectorAll('.step input')].every((i) => +i.value > 0)), 'a preset has no sets or reps');
  all('.ex [type=checkbox]')[0]?.click();
  await submit('#found .go');
  expect(lines('phone-sets.csv') === before + moves - 1, `sets saved: ${lines('phone-sets.csv') - before}, expected ${moves - 1}`);

  // Other exercises, with no screenshot: sets are saved, no workout or upload is added
  before = lines('phone-sets.csv'); waiting = sent();
  const workoutsBefore = lines('phone-workouts.csv');
  pickKind('extra');
  expect(all('.ex.own').length === 1, 'no empty exercise row offered');
  await submit('#found .go');
  expect(lines('phone-sets.csv') === before && /name and reps/.test(q('#scanmsg').textContent), 'an empty exercise was accepted');
  q('#found button.plain[type=button]:not(.ex button)')?.click();
  all('.ex.own').forEach((d, i) => { const [name, , , reps] = d.querySelectorAll('input'); name.value = `Hand grip ${i + 1}`; reps.value = '20'; });
  const added = all('.ex.own').length;
  await submit('#found .go');
  expect(added === 2 && lines('phone-sets.csv') === before + 2, `own exercises saved: ${lines('phone-sets.csv') - before} of ${added}`);
  expect(sent() === waiting && lines('phone-workouts.csv') === workoutsBefore, 'other exercises added a workout or an upload');

  // Weekly quest
  q('[data-q=weekly]').click();
  await submit('#weekform button');
  expect(/Nothing to submit/.test(q('#weekmsg').textContent), 'empty weekly report was accepted');
  const body = lines('phone-body.csv'); waiting = sent();
  await give('weekshots', 3);
  q('[name=waist_cm]').value = '80'; await submit('#weekform button');
  expect(sent() === waiting + 3, 'weekly screenshots were not sent');
  expect(lines('phone-body.csv') === body + 1, 'waist was not saved');
  expect(q('#pending').textContent === `${sent()} screenshots waiting for review.`, 'count: ' + q('#pending').textContent);

  // A failed upload must be explained, not crash
  window.demo.failUpload = true;
  q('[data-q=daily]').click(); await give('shot'); await submit('#found .go');
  expect(/Not saved/.test(q('#scanmsg').textContent), 'failed upload not explained');
  delete window.demo.failUpload;

  await look('after submitting');
  expect(!errors.length, 'script errors: ' + errors.join(' | '));
  return { fails, level: q('#level').textContent, title: q('#title').textContent, hero: q('#heroimg').naturalWidth > 0, monthsBack: months, moves };
}
