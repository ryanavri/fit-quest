import { createServices } from './services.js';
import { ART } from './art.js';
import { PROGRAMME } from './programme.js';

  let services;
  const $ = (id) => document.getElementById(id);
  const el = (parent, tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; parent.appendChild(e); return e; };
  const row = (parent, a, b) => { const r = el(parent, 'div', null, 'row'); el(r, 'span', a); el(r, 'span', b); return r; };
  const meter = (parent, pct, color) => { const i = el(el(parent, 'div', null, 'bar'), 'i'); i.style.width = Math.max(2, Math.min(100, pct)) + '%'; i.style.background = color; };
  let data = {}, strength = 0;
  const table = (name) => (data[name]?.length ? data[name] : name === 'videos' ? PROGRAMME : []);
  // The settings table (key,value) holds what differs per person; anything missing is taken from their own readings.
  const settings = () => {
    const s = Object.fromEntries(table('settings').map((r) => [r.key, r.value])), first = table('readings').filter((r) => r.fat_pct && r.time < '10:00');
    const goal = +s.goal_fat || 12, start = +s.start_fat || (first.length ? +first[0].fat_pct : 20), lean = first.filter((r) => r.lean_kg).slice(0, 3);
    return { name: s.name || 'Hero', goal, start: Math.max(start, goal + 0.1), lean: +s.lean_base || (lean.length ? lean.reduce((a, r) => a + +r.lean_kg, 0) / lean.length : null) };
  };
  const bossHp = (fat) => { const c = settings(); return Math.round(Math.max(0, Math.min(1, (fat - c.goal) / (c.start - c.goal))) * 100); };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  let art = {};
  const icon = (d, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFC857" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const LESSONS = { good: 'M12 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z', fix: 'M12 3l10 18H2zM12 10v5M12 18v.5', food: 'M6 2v7a3 3 0 006 0V2M9 2v20M18 2q-4 3-3 11h3M18 2v20',
    rest: 'M20 15A9 9 0 019 4a9 9 0 1011 11z', run: 'M5 22V3M5 4h13l-3 4 3 4H5' };
  const ICONS = { meals: 'M6 2v7a3 3 0 006 0V2M9 2v20M18 2q-4 3-3 11h3M18 2v20', home: 'M2 6q10 3 20 0M5 11h14M7 7v14M17 7v14', quests: 'M4 4l13 13M20 4L7 17M4 17l3 3M20 17l-3 3', progress: 'M5 20v-6M12 20V9M19 20V4', sensei: 'M3 4h18v12H11l-6 5v-5H3zM8 9h8M8 12h5', boss: 'M4 3l4 5h8l4-5v10q-2 8-8 8t-8-8zM8 13l3 1M16 13l-3 1M10 18h4',
    shield: 'M12 2l8 3v6q0 7-8 11q-8-4-8-11V5zM8 12l3 3 5-6', glass: 'M6 2h12M6 22h12M7 2q0 7 5 10q5-3 5-10M7 22q0-7 5-10q5 3 5 10', bell: 'M9 8q-3-6 3-6t3 6M12 8a7 7 0 016 11l-2 3H8l-2-3a7 7 0 016-11' };
  const ART_NAMES = [[/close-grip/i, 'close-grip-push-up'], [/wide-grip push/i, 'wide-grip-push-up'], [/incline ez/i, 'incline-ez-bar-press'], [/flat ez/i, 'flat-ez-bar-press'], [/reverse fly/i, 'reverse-fly'], [/fly/i, 'dumbbell-fly'],
    [/bench press/i, 'dumbbell-bench-press'], [/incline dumbbell press/i, 'incline-dumbbell-press'], [/shoulder press/i, 'shoulder-press'], [/lateral/i, 'lateral-raise'], [/triceps/i, 'triceps-extension'], [/bent-over/i, 'bent-over-row'], [/row/i, 'one-arm-row'],
    [/y raise/i, 'y-raise'], [/treadmill|run/i, 'treadmill-run'], [/curl/i, 'curl'], [/goblet/i, 'goblet-squat'], [/deadlift/i, 'romanian-deadlift'], [/hip thrust/i, 'hip-thrust'], [/split squat/i, 'split-squat'], [/lunge/i, 'reverse-lunge'], [/plank/i, 'plank']];
  const artFor = (name) => art[(ART_NAMES.find(([re]) => re.test(name)) || [])[1]];

  function foe() {
    const poly = (p, c) => `<polygon points="${p}" fill="${c}"/>`;
    return '<svg viewBox="0 0 268 140" role="img" aria-label="The Crescent Oni, an armoured creature">' + poly('134,8 176,30 214,22 204,66 232,96 180,132 88,132 36,96 64,66 54,22 92,30', '#2A1622') + poly('134,8 92,30 108,70 134,56 160,70 176,30', '#45222F') + poly('108,70 134,56 160,70 150,104 118,104', '#5C2A38') + poly('96,58 122,68 100,72', '#FF4D6D') + poly('172,58 146,68 168,72', '#FF4D6D') + '</svg>';
  }
  function radar(rows) {
    const n = rows.length; if (n < 3) return;
    const at = (i, r) => [180 + r * Math.sin(i * 2 * Math.PI / n), 130 - r * Math.cos(i * 2 * Math.PI / n)];
    const ring = (f) => rows.map((_, i) => at(i, 90 * f).join(',')).join(' ');
    let s = [0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${ring(f)}" fill="none" stroke="#3A4472"/>`).join('');
    s += `<polygon points="${rows.map((r, i) => at(i, 0.9 * r.score).join(',')).join(' ')}" fill="rgba(73,242,182,.3)" stroke="#49F2B6" stroke-width="2"/>`;
    rows.forEach((r, i) => { const [x, y] = at(i, 108); s += `<text x="${x}" y="${y + 4}" text-anchor="${Math.abs(x - 180) < 10 ? 'middle' : x > 180 ? 'start' : 'end'}" font-size="12" fill="#F6ECD9"></text>`; });
    $('radar').innerHTML = `<svg viewBox="0 0 360 260" role="img" aria-label="Attribute chart; the scores are listed below">${s}</svg>`;
    $('radar').querySelectorAll('text').forEach((t, i) => { t.textContent = rows[i].area; });
  }
  // Overall rank: the average of the attribute scores. Lowest score needed for each letter.
  const RANKS = [['S', 90], ['A', 75], ['B', 60], ['C', 45], ['D', 30], ['E', 0]];
  function rank(rows) {
    const box = $('rank'); box.replaceChildren();
    if (!rows.length) return el(box, 'p', 'No rank yet. It appears once your attributes are scored.', 'muted');
    const score = Math.round(rows.reduce((s, r) => s + +r.score, 0) / rows.length);
    const at = RANKS.findIndex(([, min]) => score >= min), next = RANKS[at - 1];
    const weakest = rows.reduce((a, r) => (+r.score < +a.score ? r : a));
    el(box, 'b', RANKS[at][0]).setAttribute('aria-hidden', 'true');
    const text = el(box, 'div');
    el(text, 'strong', `Overall rank ${RANKS[at][0]}, ${score} / 100`);
    el(text, 'span', next ? `${next[1] - score} points to rank ${next[0]}. Weakest: ${weakest.area}, ${weakest.score}.` : 'The highest rank. Hold it.', 'muted');
    meter(text, score, 'var(--gold)');
  }
  // Food: what was logged against the daily targets, today's menu from the meal plan, and the food guide.
  const GOALS = [['Calories', 'calories', 1900, 'kcal'], ['Protein', 'protein_g', 115, 'g'], ['Fiber', 'fiber_g', 25, 'g']];
  const numbers = (r) => `${r.calories} kcal · ${r.protein_g} g protein · ${r.fiber_g || 0} g fiber`;
  const dish = (parent, r) => { const d = el(parent, 'div', null, 'dish'); el(d, 'strong', r.meal); el(d, 'p', r.food); el(d, 'span', numbers(r), 'muted'); };
  const total = (rows) => Object.fromEntries(GOALS.map(([, col]) => [col, Math.round(rows.reduce((s, r) => s + (+r[col] || 0), 0))]));
  function meals(now) {
    const today = iso(now), food = table('food').filter((r) => r.date <= today);
    const date = food.reduce((a, r) => (r.date > a ? r.date : a), '');
    const day = food.filter((r) => r.date === date);
    $('eathead').textContent = !date || date === today ? 'What you ate today' : `What you ate on ${date}`;
    $('eaten').replaceChildren();
    if (!day.length) el($('eaten'), 'p', 'No meals logged yet. Tell Claude what you ate.', 'muted');
    else {
      const sum = total(day);
      GOALS.forEach(([name, col, goal, unit]) => {
        row($('eaten'), name, `${sum[col]} / ${goal} ${unit}`);
        meter($('eaten'), sum[col] / goal * 100, col === 'calories' ? (sum[col] > goal * 1.1 ? '#FF4D6D' : 'var(--cyan)') : sum[col] >= goal ? '#49F2B6' : 'var(--gold)');
      });
      day.forEach((r) => dish($('eaten'), r));
    }
    const plan = table('mealplan'), weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], name = weekday[now.getDay()];
    const fill = (box, rows) => { rows.forEach((r) => dish(box, r)); el(box, 'p', `Day total: ${numbers(total(rows))}. Estimates.`, 'muted'); };
    $('menu').replaceChildren(); $('menuweek').replaceChildren(); $('foods').replaceChildren();
    $('menuhead').textContent = `Today's menu, ${name}`;
    const mine = plan.filter((r) => r.day === name);
    if (mine.length) fill($('menu'), mine); else el($('menu'), 'p', 'No meal plan yet.', 'muted');
    for (let i = 1; i < 7; i++) {
      const other = weekday[(now.getDay() + i) % 7], rows = plan.filter((r) => r.day === other);
      if (!rows.length) continue;
      const d = el($('menuweek'), 'details', null, 'lesson'); el(d, 'summary', `${other} menu`); fill(d, rows);
    }
    plan.filter((r) => r.day === 'Choose').forEach((r) => { const d = el($('foods'), 'div', null, 'dish'); el(d, 'strong', r.meal); el(d, 'p', r.food); });
  }
  let today_moves = '', goodWeek = false;
  const NAMES = { A: 'Chest and back', B: 'Legs and shoulders', C: 'Upper chest and core', D: 'Back and legs' };
  const named = (text) => text.replace(/Workout ([A-D])/g, (m, x) => NAMES[x]);
  const programme = (letter) => table('videos').filter((v) => v.workout === letter);
  const segments = (parent, total, filled, label) => { const s = el(parent, 'div', null, 'seg'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); for (let i = 0; i < total; i++) el(s, 'i', null, i < filled ? 'on' : ''); };
  const morning = () => table('readings').filter((r) => r.fat_pct && r.time < '10:00');
  // Stage 1 until 3 points above the goal, stage 2 down to the goal, stage 3 once it is reached.
  function boss() {
    const latest = morning().pop(), cfg = settings(), goal = cfg.goal;
    const stage = !latest || latest.fat_pct > goal + 3 ? 1 : latest.fat_pct > goal ? 2 : 3;
    const left = latest ? bossHp(latest.fat_pct) : 100;
    $('thp').textContent = `HP ${left}%`; $('thpbar').style.width = left + '%';
    const picture = art['boss-' + stage] || (stage === 3 && art['boss-defeated']) || art.boss;
    // A JPG is a full scene with its own background; a PNG is a cut-out placed on the arena.
    $('arena').classList.toggle('scene', !!picture && /^data:image\/jpeg|\.jpe?g$/.test(picture));
    if (picture) { $('foe').replaceChildren(); const i = el($('foe'), 'img'); i.src = picture; i.alt = `The Crescent Oni, stage ${stage}`; } else $('foe').innerHTML = foe();
    $('stage').textContent = `Stage ${stage} of 3: ` + [`fully armoured, until ${goal + 3}% body fat`, `armour cracking, until ${goal}% body fat`, 'armour broken, defeated'][stage - 1];

    ['armour', 'shield'].forEach((id) => $(id).replaceChildren());
    const waists = [...table('waist'), ...table('phone-body')].filter((r) => r.waist_cm).sort((a, b) => a.date.localeCompare(b.date));
    if (!waists.length) el($('armour'), 'p', 'Not armed yet. Measure your waist at navel level in the morning.', 'muted');
    else {
      const first = +waists[0].waist_cm, now = +waists[waists.length - 1].waist_cm, broken = Math.max(0, Math.floor(first - now));
      row($('armour'), `${now} cm now, ${first} cm at the start`, `${broken} broken`); segments($('armour'), 6, 6 - Math.min(6, broken), `${broken} armour pieces broken`);
    }
    const recent = morning().filter((r) => r.lean_kg).slice(-3);
    if (!recent.length || !cfg.lean) return el($('shield'), 'p', 'Waiting for a morning scale reading.', 'muted');
    const base = cfg.lean, lean = recent.reduce((s, r) => s + +r.lean_kg, 0) / recent.length, held = lean >= base - 0.5;
    row($('shield'), `${lean.toFixed(1)} kg, start ${base.toFixed(1)} kg`, held ? 'Holding' : 'Cracked'); meter($('shield'), lean / base * 100, held ? '#B6F23A' : '#FF4D6D');
    el($('shield'), 'p', `Average of your last ${recent.length} morning readings, latest ${recent[recent.length - 1].date}. It cracks if it falls more than 0.5 kg.`, 'muted');
  }
  let shown = null;
  const dayKind = (r) => `${r.date} ${r.kind ? r.kind === 'strength' : r.sport === 'Strength'}`;
  const workouts = () => {
    const band = table('sessions'), dates = new Set(band.map(dayKind));
    const typed = table('phone-workouts').filter((r) => !dates.has(dayKind(r))).map((r) => ({ ...r, sport: r.kind === 'strength' ? 'Strength' : r.sport, active_kcal: r.kcal }));
    return [...band, ...typed];
  };
  const sum = (rows, key) => rows.reduce((s, r) => s + (+r[key] || 0), 0);
  function columns(box, items, color, unit) {
    $(box).replaceChildren();
    if (!items.length) return el($(box), 'p', 'Nothing recorded yet.', 'muted');
    const max = Math.max(1, ...items.map((i) => i[1])), wrap = el($(box), 'div', null, 'cols');
    wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', items.map((i) => `${i[0]}: ${i[1]} ${unit}`).join(', '));
    items.forEach(([label, value], n) => { const c = el(wrap, 'div'); c.title = `${label}: ${value} ${unit}`; el(c, 'b', n === items.length - 1 || value === max ? value.toLocaleString('en-US') : ''); el(c, 'i').style.cssText = `height:${value / max * 90}px;background:${color}`; el(c, 'small', label); });
  }
  function calendar() {
    const all = workouts(), key = iso(shown).slice(0, 7), month = all.filter((r) => r.date.startsWith(key));
    $('next').disabled = key >= iso(new Date()).slice(0, 7); $('prev').disabled = !all.some((r) => r.date.slice(0, 7) < key);
    $('monthname').textContent = shown.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    $('cal').replaceChildren(); $('daytext').textContent = 'Tap a day to see the workout.';
    'Mon Tue Wed Thu Fri Sat Sun'.split(' ').forEach((d) => el($('cal'), 'span', d, 'dow'));
    for (let i = (shown.getDay() + 6) % 7; i > 0; i--) el($('cal'), 'span');
    const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
    for (let n = 1; n <= days; n++) {
      const date = `${key}-${String(n).padStart(2, '0')}`, done = month.filter((r) => r.date === date);
      const s = done.some((r) => r.sport === 'Strength'), c = done.some((r) => r.sport !== 'Strength');
      const b = el($('cal'), 'button', null, `day${s && c ? ' both' : s ? ' s' : c ? ' c' : ''}${date === iso(new Date()) ? ' now' : ''}`); b.type = 'button';
      el(b, 'span', n); el(b, 'small', (s ? 'S' : '') + (c ? 'C' : ''));
      const text = `${n} ${$('monthname').textContent}: ` + (done.length ? done.map((r) => `${r.sport} ${Math.round(r.minutes) || '?'} min${+r.distance_km ? `, ${r.distance_km} km` : ''}`).join('; ') : 'no workout recorded');
      b.setAttribute('aria-label', text); b.onclick = () => { $('daytext').textContent = text; };
    }
    $('tiles').replaceChildren();
    [[month.length, 'workouts'], [(sum(month, 'minutes') / 60).toFixed(1), 'hours'], [sum(month, 'distance_km').toFixed(1), 'km'], [Math.round(sum(month, 'active_kcal')).toLocaleString('en-US'), 'kcal burned']]
      .forEach(([v, l]) => { const t = el($('tiles'), 'div'); el(t, 'span', v, 'num'); el(t, 'span', l, 'muted'); });
    $('mix').replaceChildren();
    const sports = {};
    month.forEach((r) => { sports[r.sport] = (sports[r.sport] || 0) + 1; });
    const top = Math.max(1, ...Object.values(sports));
    Object.entries(sports).sort((a, b) => b[1] - a[1]).forEach(([name, count]) => { row($('mix'), name, `${count}`); meter($('mix'), count / top * 100, name === 'Strength' ? '#FF4D6D' : '#49F2B6'); });
    if (!month.length) el($('mix'), 'p', 'No workouts this month.', 'muted');
    charts();
  }
  function charts() {
    const all = workouts(), key = iso(shown).slice(0, 7), name = shown.toLocaleDateString('en-GB', { month: 'long' });
    weeks(all, key);
    const fat = Object.values(Object.fromEntries(morning().filter((r) => r.date.startsWith(key)).map((r) => [r.date, r])));
    columns('fatchart', fat.map((r) => [`${+r.date.slice(8)}/${+r.date.slice(5, 7)}`, +r.fat_pct]), '#FF4D6D', 'percent');
    daily('stepchart', 'steps', 'steps', key, '#49F2B6', 'steps');
    daily('sleepchart', 'sleep', 'hours', key, '#C9A6FF', 'hours');
    $('workhead').textContent = `Workouts each week of ${name}`;
  }
  function weeks(all, key) {
    $('months').replaceChildren();
    const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
    const wrap = el($('months'), 'div', null, 'bamboo'), spoken = [];
    for (let from = 1; from <= days;) {
      const to = Math.min(days, from + 6 - ((new Date(shown.getFullYear(), shown.getMonth(), from).getDay() + 6) % 7));
      const found = all.filter((r) => r.date.startsWith(key) && +r.date.slice(8) >= from && +r.date.slice(8) <= to);
      const s = found.filter((r) => r.sport === 'Strength').length, c = found.length - s, label = from === to ? `${from}` : `${from}-${to}`;
      const col = el(wrap, 'div'); el(col, 'b', found.length || '');
      for (let i = 0; i < found.length; i++) el(col, 'i', null, i < s ? 's' : 'c');
      el(col, 'small', label); spoken.push(`days ${label}: ${s} strength, ${c} cardio`);
      from = to + 1;
    }
    wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', spoken.join('; '));
    const legend = el($('months'), 'p', null, 'legend');
    [['s', 'Strength'], ['c', 'Cardio']].forEach(([cls, text]) => { const sp = el(legend, 'span'); el(sp, 'i', null, cls); sp.append(text); });
  }
  // One bar per day of the month; days without a record stay empty.
  function daily(box, name, field, key, color, unit) {
    const found = Object.fromEntries(table(name).filter((r) => r.date.startsWith(key) && r[field] !== '').map((r) => [+r.date.slice(8), +r[field]]));
    const recorded = Object.values(found);
    if (!recorded.length) { $(box).replaceChildren(); return el($(box), 'p', 'Nothing recorded this month.', 'muted'); }
    const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate(), max = Math.max(...recorded, 1);
    const average = Math.round(recorded.reduce((s, x) => s + x, 0) / recorded.length * (unit === 'hours' ? 10 : 1)) / (unit === 'hours' ? 10 : 1);
    $(box).replaceChildren();
    el($(box), 'p', `Average ${average.toLocaleString('en-US')} ${unit} over ${recorded.length} recorded days`, 'muted');
    const wrap = el($(box), 'div', null, 'cols month'); wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', `${unit} by day, average ${average}, highest ${max}`);
    for (let n = 1; n <= days; n++) { const c = el(wrap, 'div'); c.title = `Day ${n}: ${found[n] ?? 'no record'}`; el(c, 'i').style.cssText = found[n] == null ? 'height:0;min-height:0' : `height:${found[n] / max * 90}px;background:${color}`; el(c, 'small', n % 7 === 1 ? n : ''); }
  }
  function progress() {
    if (!shown) { shown = new Date(); shown.setDate(1); shown.setHours(12, 0, 0, 0); }
    calendar();
  }
  $('prev').onclick = () => { shown.setMonth(shown.getMonth() - 1); calendar(); };
  $('next').onclick = () => { shown.setMonth(shown.getMonth() + 1); calendar(); };
  function render() {
    const now = new Date(), today = iso(now);
    const mon = new Date(now); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const inWeek = (r) => r.date >= iso(mon) && r.date <= today;
    const sessions = table('sessions'), phone = table('phone-sets'), extra = table('phone-workouts');
    const bandKinds = new Set(sessions.map(dayKind));
    const newer = extra.filter((r) => !bandKinds.has(dayKind(r)));
    const n = sessions.length + newer.length;
    $('level').textContent = Math.floor(n / 10);
    $('xptext').textContent = `${(n % 10) * 100} / 1,000 XP`; $('xpbar').style.width = (n % 10) * 10 + '%';
    const active = new Set([...sessions, ...newer].map((r) => r.date));
    let day = new Date(now), streak = 0;
    if (!active.has(iso(day))) day.setDate(day.getDate() - 1);
    while (active.has(iso(day))) { streak++; day.setDate(day.getDate() - 1); }
    $('streak').textContent = `🔥 ${streak} ${streak === 1 ? 'day' : 'days'}`;

    const sets = {};
    const inProgramme = new Set(table('videos').map((v) => v.exercise));
    phone.filter((r) => inProgramme.has(r.exercise)).forEach((r) => { sets[r.date] = (sets[r.date] || 0) + 1; });
    const strength = new Set([...sessions.filter((r) => r.sport === 'Strength'), ...Object.keys(sets).filter((d) => sets[d] >= 3).map((date) => ({ date })), ...extra.filter((r) => r.kind === 'strength')].filter(inWeek).map((r) => r.date)).size;

    const plan = table('plan'), p = plan.find((r) => r.date === today), videos = table('videos');
    const letter = p && (p.session.match(/Workout ([A-E])/) || [])[1];
    const moves = videos.filter((v) => v.workout === letter);
    const part = p && (p.session.match(/\(([^)]+)\)/) || [])[1];
    $('title').textContent = !p ? 'No quest yet' : (part || (letter ? NAMES[letter] || `Workout ${letter}` : p.session)).replace(/^./, (c) => c.toUpperCase());
    $('who').textContent = settings().name;
    $('sub').textContent = p ? p.why : 'Your next plan arrives with the Monday review.';
    $('count').textContent = moves.length ? `${moves.length} exercises` : (p ? p.detail : '');
    $('moves').replaceChildren();
    const done = new Set(phone.filter((r) => r.date === today).map((r) => r.exercise));
    moves.forEach((v) => {
      const b = el($('moves'), 'div', null, 'move');
      const src = artFor(v.exercise);
      const pic = el(b, src ? 'img' : 'span', null, src ? '' : 'noart'); if (src) { pic.src = src; pic.alt = ''; }
      const t = el(b, 'div'); el(t, 'h3', v.exercise); el(t, 'p', v.sets.replace(/^(\d+) x ([\d-]+)/, (m, n, reps) => `${n} sets × ${reps}${/seconds/.test(v.sets) ? '' : ' reps'}`));
      el(b, 'span', null, 'mark' + (done.has(v.exercise) ? ' on' : '')).setAttribute('aria-label', done.has(v.exercise) ? 'Recorded' : 'Not recorded');
    });
    today_moves = letter || '';
    const isCardio = !moves.length && p && /run|walk|cardio|cycl|hik|swim|badminton/i.test(p.session);
    $('objhead').textContent = isCardio ? 'Cardio quest' : 'Quest objectives';
    if (isCardio) {
      const box = el($('moves'), 'div', null, 'box cardio');
      if (art['treadmill-run']) { const i = el(box, 'img'); i.src = art['treadmill-run']; i.alt = ''; }
      const target = +(p.detail.match(/\d+/) || [30])[0];
      const got = Math.round([...sessions.filter((r) => r.date === today && r.sport !== 'Strength'), ...(sessions.some((r) => r.date === today && r.sport !== 'Strength') ? [] : extra.filter((r) => r.date === today && r.kind === 'cardio'))].reduce((s, r) => s + (+r.minutes || 0), 0));
      el(box, 'div', `${got} / ${target} min`, 'big'); meter(box, got / target * 100, got >= target ? '#B6F23A' : 'var(--cyan)');
      el(box, 'p', p.detail + '. Run, walk, cycle or any sport you enjoy.', 'muted');
      $('count').textContent = `${target} minutes`;
    } else if (!moves.length) el($('moves'), 'p', p ? p.detail : 'Nothing planned today.', 'box');
    const goal = (box, name, value, target, text) => { row($(box), (value != null && value >= target ? '✓ ' : '') + name, value == null ? 'Not logged yet' : text); meter($(box), value == null ? 0 : value / target * 100, value >= target ? '#B6F23A' : 'var(--cyan)'); };
    ['recap', 'gauges'].forEach((id) => $(id).replaceChildren());
    const since = new Date(now); since.setDate(since.getDate() - 6);
    const weekAvg = (col, name, key) => {
      const up = table('phone-health').filter((r) => r.week_ending >= iso(since) && r[col] !== '').pop();
      if (up) return +up[col];
      const days = table(name).filter((r) => r.date >= iso(since) && r.date <= today && r[key] !== '');
      return days.length ? Math.round(days.reduce((s, r) => s + +r[key], 0) / days.length * 10) / 10 : null;
    };
    const avgSteps = weekAvg('avg_steps', 'steps', 'steps'), avgSleep = weekAvg('avg_sleep_hours', 'sleep', 'hours');
    const body = table('phone-body').filter(inWeek);
    const band = sessions.filter((r) => inWeek(r) && r.sport !== 'Strength');
    const bandDays = new Set(band.map((r) => r.date));
    const typed = extra.filter((r) => inWeek(r) && r.kind === 'cardio' && !bandDays.has(r.date));
    const cardio = Math.round(band.reduce((s, r) => s + +r.minutes, 0) + typed.reduce((s, r) => s + (+r.minutes || 0), 0));
    const weighs = new Set([...table('readings').filter((r) => inWeek(r) && r.time < '10:00'), ...body.filter((r) => r.weight_kg)].map((r) => r.date)).size;
    const waists = new Set([...table('waist').filter(inWeek), ...body.filter((r) => r.waist_cm)].map((r) => r.date)).size;
    const weekGoals = [['Strength sessions', strength, 3, `${strength} / 3`], ['Cardio minutes', cardio, 150, `${cardio} / 150`], ['Morning weigh-ins', weighs, 3, `${weighs} / 3`], ['Waist measurement', waists, 1, `${waists} / 1`]];
    weekGoals.push(['Average 8,000 steps', avgSteps, 8000, `${Math.round(avgSteps)} a day`], ['Average sleep 7 hours', avgSleep, 7, `${avgSleep} h`]);
    const hits = weekGoals.filter((g) => g[1] != null && g[1] >= g[2]).length;
    $('attacks').replaceChildren(); row($('attacks'), 'Weekly quests completed', `${hits} / ${weekGoals.length}`); segments($('attacks'), weekGoals.length, hits, `${hits} hits this week`);
    el($('attacks'), 'p', 'Attacks show your effort. Only weigh-ins take the boss\'s health.', 'muted');
    const start = new Date(mon); start.setDate(start.getDate() - 7);
    const end = new Date(mon); end.setDate(end.getDate() - 1);
    const last = (d) => d >= iso(start) && d <= iso(end);
    const lastSets = Object.keys(sets).filter((d) => sets[d] >= 3);
    const lastStrength = new Set([...sessions.filter((r) => r.sport === 'Strength'), ...extra.filter((r) => r.kind === 'strength')].map((r) => r.date).concat(lastSets).filter(last)).size;
    const lastBand = sessions.filter((r) => last(r.date) && r.sport !== 'Strength');
    const lastCardio = Math.round([...lastBand, ...extra.filter((r) => last(r.date) && r.kind === 'cardio' && !bandKinds.has(dayKind(r)))].reduce((s, r) => s + (+r.minutes || 0), 0));
    const lastBody = table('phone-body').filter((r) => last(r.date));
    const lastWeighs = new Set([...table('readings').filter((r) => last(r.date) && r.time < '10:00'), ...lastBody.filter((r) => r.weight_kg)].map((r) => r.date)).size;
    const lastWaists = new Set([...table('waist').filter((r) => last(r.date)), ...lastBody.filter((r) => r.waist_cm)].map((r) => r.date)).size;
    const lastAvg = (col, name, key) => {
      const up = table('phone-health').filter((r) => last(r.week_ending) && r[col] !== '').pop();
      if (up) return +up[col];
      const days = table(name).filter((r) => last(r.date) && r[key] !== '');
      return days.length ? Math.round(days.reduce((s, r) => s + +r[key], 0) / days.length * 10) / 10 : null;
    };
    const lastSteps = lastAvg('avg_steps', 'steps', 'steps'), lastSleep = lastAvg('avg_sleep_hours', 'sleep', 'hours');
    const short = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    $('recapdates').textContent = `${short(start)} to ${short(end)}`;
    [['Strength sessions', lastStrength, 3, `${lastStrength} / 3`], ['Cardio minutes', lastCardio, 150, `${lastCardio} / 150`], ['Morning weigh-ins', lastWeighs, 3, `${lastWeighs} / 3`], ['Waist measurement', lastWaists, 1, `${lastWaists} / 1`],
      ['Average 8,000 steps', lastSteps, 8000, `${Math.round(lastSteps)} a day`], ['Average sleep 7 hours', lastSleep, 7, `${lastSleep} h`]].forEach((g) => goal('recap', ...g));
    // The sensei is proud when at least 5 of those 6 weekly quests were met last week.
    goodWeek = [[lastStrength, 3], [lastCardio, 150], [lastWeighs, 3], [lastWaists, 1], [lastSteps, 8000], [lastSleep, 7]].filter(([v, t]) => v != null && v >= t).length >= 5;
    const food = table('food').filter((r) => last(r.date)), foodDays = new Set(food.map((r) => r.date)).size;
    const perDay = (col) => (foodDays ? Math.round(food.reduce((s, r) => s + +r[col], 0) / foodDays) : null);
    goal('recap', 'Daily protein, 115 g', perDay('protein_g'), 115, `${perDay('protein_g')} g a day`);
    goal('recap', 'Daily fiber, 25 g', perDay('fiber_g'), 25, `${perDay('fiber_g')} g a day`);
    const kcal = perDay('calories');
    row($('recap'), 'Daily calories, about 1,900', kcal == null ? 'Not logged yet' : `${kcal} kcal a day`); meter($('recap'), kcal == null ? 0 : kcal / 1900 * 100, kcal > 2090 ? '#FF4D6D' : 'var(--cyan)');
    if (foodDays) el($('recap'), 'p', `Food average from ${foodDays} logged ${foodDays === 1 ? 'day' : 'days'}, estimated.`, 'muted');
    const strengthToday = [...sessions.filter((r) => r.sport === 'Strength'), ...extra.filter((r) => r.kind === 'strength')].some((r) => r.date === today) || (sets[today] || 0) >= 3;
    const cardioToday = [...sessions.filter((r) => r.sport !== 'Strength'), ...extra.filter((r) => r.kind === 'cardio')].some((r) => r.date === today);
    const todays = programme(today_moves), cardioDay = !todays.length && p && /run|walk|cardio|cycl|hik|swim|badminton/i.test(p.session);
    const type = cardioDay ? 'cardio' : !todays.length ? 'rest' : today_moves === 'D' ? 'back-legs' : today_moves ? 'full-body' : /back|leg/i.test(p.session) ? 'back-legs' : /push|chest/i.test(p.session) ? 'push' : 'full-body';
    const finished = cardioDay ? cardioToday : todays.length > 0 && strengthToday;
    const pose = (finished && art['hero-victory']) || art['hero-' + type] || art.hero;
    if (pose) { $('heroimg').src = pose; $('heroimg').hidden = false; }
    $('powertext').textContent = `${Math.min(3, strength)} / 3`; goal('gauges', 'Stamina', cardio, 150, `${cardio} / 150`);
    $('limit').replaceChildren(); $('limit').setAttribute('aria-label', `${Math.min(3, strength)} of 3 strength sessions`);
    for (let i = 0; i < 3; i++) el($('limit'), 'i', null, i < strength ? 'on' : '');
    boss();
    radar(table('career'));
    rank(table('career'));

    $('plan').replaceChildren();
    plan.filter((r) => r.date >= today).forEach((r) => {
      const d = el($('plan'), 'div', null, r.date === today ? 'note today' : 'note');
      const day = new Date(r.date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      el(d, 'span', r.date === today ? `Today, ${day}` : day); el(d, 'strong', named(r.session)); el(d, 'p', r.detail); el(d, 'em', r.why);
    });
    if (!$('plan').children.length) el($('plan'), 'div', 'Your next plan arrives with the Monday review.', 'note');
    $('coach').replaceChildren();
    const notes = table('coach');
    if (!notes.length) el($('coach'), 'div', "Your sensei's feedback arrives with the Monday review.", 'note');
    if (notes.length) {
      el($('coach'), 'h2', "Sensei's feedback");
      // A large picture whose pose can follow the week, if those pictures exist.
      const warned = notes.some((r) => /^muscle warning/i.test(r.text));
      const face = art[warned ? 'sensei-warning' : goodWeek ? 'sensei-proud' : 'sensei'] || art.sensei;
      const sage = el($('coach'), 'div', null, 'sage');
      if (art.background) sage.style.backgroundImage = `url(${art.background})`;
      if (face) { const i = el(sage, 'img'); i.src = face; i.alt = 'Your sensei'; } else el(sage, 'span', 'S', 'seal').setAttribute('aria-hidden', 'true');
      const first = el($('coach'), 'div', null, 'say'); el(first, 'strong', notes[0].title); el(first, 'p', notes[0].text);
      notes.slice(1).forEach((r) => { const d = el($('coach'), 'details', null, `lesson ${r.kind}`), s = el(d, 'summary');
        s.innerHTML = icon(LESSONS[r.kind] || ICONS.sensei, 24); s.append(r.title); el(d, 'p', r.text); });
    }

    const fat = table('readings').filter((r) => r.fat_pct && r.time < '10:00').pop() || table('readings').filter((r) => r.fat_pct).pop();
    $('body').replaceChildren();
    if (fat) { row($('body'), 'Latest body fat', `${fat.fat_pct}% (${fat.date})`); row($('body'), 'Weight', `${fat.weight_kg} kg`); const hp = bossHp(fat.fat_pct), c = settings(); row($('body'), 'Boss HP', `${hp}%`); meter($('body'), hp, '#FF4D6D'); el($('body'), 'p', `Full at ${c.start}% body fat, defeated at ${c.goal}%. Only your weigh-ins take its health.`, 'muted'); }
    progress();
    meals(now);
    $('career').replaceChildren();
    table('career').forEach((r) => { row($('career'), r.area, `${r.score} / 100`); meter($('career'), +r.score, 'var(--gold)'); });
  }

  [['home', 'Home'], ['quests', 'Quests'], ['sensei', 'Sensei'], ['meals', 'Meals'], ['progress', 'Progress'], ['boss', 'Boss']].forEach(([id, label], i) => {
    const b = el($('nav'), 'button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === 0); b.dataset.tab = id;
    b.innerHTML = icon(ICONS[id], 26) + label;
  });
  document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('nav button').forEach((x) => x.setAttribute('aria-selected', x === b));
    document.querySelectorAll('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== b.dataset.tab; });
    scrollTo(0, 0);
  }));
  $('target').onclick = () => document.querySelector('[data-tab=boss]').click();
  $('start').onclick = () => $('moves').scrollIntoView({ behavior: 'smooth' });
  const failed = (e) => { $('title').textContent = 'Could not load'; $('sub').textContent = e.message; say(e.message); weekSay(e.message); };
  const say = (text) => { $('scanmsg').textContent = text; };
  // Makes a screenshot small enough for one database document. The width is kept so long screenshots stay readable.
  async function shrink(file) {
    let pic;
    try { pic = await createImageBitmap(file); } catch (e) { throw new Error('That file could not be opened as a picture.'); }
    let k = Math.min(1, 1080 / pic.width, Math.sqrt(12e6 / (pic.width * pic.height)));
    for (;;) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height);
      for (const quality of [0.85, 0.7, 0.55]) {
        const image = c.toDataURL('image/jpeg', quality).split(',')[1];
        if (image.length <= 900000) return image;
      }
      k *= 0.8;
    }
  }
  const send = (name, ...args) => services[name](...args);
  const field = (parent, name, label, value, type) => { const l = el(parent, 'label', label, 'muted'); const i = el(l, 'input'); i.name = name; i.type = type || 'text'; i.value = value ?? ''; return i; };

  // Daily quest: a workout, with its screenshot if there is one (reviewed later). Exercises outside the programme can be added.
  let workout = null;
  $('shot').addEventListener('change', () => { if (workout) workout.sent = false; else showWorkout(); });
  // The last weight recorded for a move, to pre-fill the set.
  const lastKg = (name) => { const r = [...table('workouts').map((x) => ({ date: x.date, exercise: x.exercise, kg: x.weight_kg })), ...table('phone-sets')]
    .filter((x) => x.exercise === name && parseFloat(x.kg)).sort((a, b) => a.date.localeCompare(b.date)).pop(); return r ? parseFloat(String(r.kg).replace(',', '.')) : ''; };
  // "3 x 8-12" starts at 3 sets of 8.
  const preset = (text) => { const m = String(text).match(/(\d+)\D+?(\d+)/); return m ? [Math.min(+m[1], 6), +m[2]] : [3, 12]; };
  // A number with - and + buttons; it can also be typed.
  function stepper(parent, label, value, step) {
    const box = el(parent, 'div', null, 'step'); el(box, 'span', label, 'muted');
    const line = el(box, 'span'), input = document.createElement('input');
    const nudge = (sign, by) => { const b = el(line, 'button', sign, 'plain'); b.type = 'button'; b.setAttribute('aria-label', `${by > 0 ? 'More' : 'Fewer'} ${label.toLowerCase()}`);
      b.onclick = () => { input.value = Math.max(1, (parseInt(input.value, 10) || 0) + by); }; };
    nudge('\u2212', -step); line.append(input); nudge('+', step);
    input.value = value; input.inputMode = 'numeric'; input.setAttribute('aria-label', label);
  }
  function counts(d, sets, step = 1) {
    const line = el(d, 'div', null, 'counts');
    stepper(line, 'Sets', sets[0], 1); stepper(line, step > 1 ? 'Seconds' : 'Reps', sets[1], step);
  }
  // Names typed before, to suggest again.
  const ownNames = () => { const known = new Set(table('videos').map((v) => v.exercise));
    return [...new Set([...table('workouts'), ...table('phone-sets')].map((r) => r.exercise).filter((x) => x && !known.has(x)))].sort(); };
  function ownExercise(list) {
    const d = el(list, 'div', null, 'ex own');
    const name = field(d, '', 'Exercise', ''); name.setAttribute('list', 'ownnames'); name.placeholder = 'e.g. Hand grip';
    const line = el(d, 'div');
    const kg = field(line, '', 'kg', ''); kg.inputMode = 'decimal';
    counts(d, [3, 12]);
    name.onchange = () => { if (!kg.value) kg.value = lastKg(name.value.trim()); };
    const remove = el(d, 'button', 'Remove', 'plain'); remove.type = 'button'; remove.onclick = () => d.remove();
  }
  function showWorkout() {
    const box = $('found'); box.replaceChildren();
    workout = {};
    const kind = el(box, 'select'); kind.name = 'kind'; kind.setAttribute('aria-label', 'Type of workout');
    [['strength', 'Strength'], ['cardio', 'Cardio'], ['extra', 'Other exercises (grip, abs, ...)']].forEach(([v, l]) => { el(kind, 'option', l).value = v; });
    kind.value = programme(today_moves).length ? 'strength' : 'cardio';
    const date = field(box, 'date', 'Date of the workout', iso(new Date()), 'date'); date.max = iso(new Date()); date.required = true;
    const more = el(box, 'div'), own = el(box, 'div');
    const names = el(box, 'datalist'); names.id = 'ownnames'; ownNames().forEach((n) => { el(names, 'option').value = n; });
    const add = el(box, 'button', 'Add another exercise', 'plain'); add.type = 'button'; add.onclick = () => ownExercise(own);
    const draw = () => {
      more.replaceChildren();
      add.hidden = kind.value === 'cardio';
      if (kind.value === 'cardio') { own.replaceChildren(); field(more, 'minutes', 'Minutes (optional, counts right away)').inputMode = 'numeric'; return; }
      if (kind.value === 'extra') { if (!own.children.length) ownExercise(own); return; }
      el(more, 'p', 'Your sets are filled in from the programme. Use \u2212 and + to change them, add your kg, and untick anything you skipped.');
      const pick = el(more, 'select'); pick.setAttribute('aria-label', 'Workout');
      const letters = [...new Set(table('videos').map((v) => v.workout))].filter((x) => x !== 'P');
      letters.forEach((x) => { const o = el(pick, 'option', NAMES[x] || 'Workout ' + x); o.value = x; });
      pick.value = letters.includes(today_moves) ? today_moves : letters[0];
      const list = el(more, 'div');
      const fill = () => { list.replaceChildren(); programme(pick.value).forEach((v) => {
        const d = el(list, 'div', null, 'ex'); d.dataset.name = v.exercise;
        const head = el(d, 'label', null, 'did'); const tick = el(head, 'input'); tick.type = 'checkbox'; tick.checked = true; el(head, 'strong', `${v.exercise}, ${v.sets}`);
        const line = el(d, 'div');
        field(line, '', 'kg', lastKg(v.exercise)).inputMode = 'decimal'; counts(d, preset(v.sets), /seconds/.test(v.sets) ? 5 : 1); }); };
      pick.onchange = fill; fill();
    };
    kind.onchange = draw; draw();
    el(box, 'button', 'Submit daily quest', 'go');
  }
  // One row of the form as a set record; programme rows can be unticked, own rows have a typed name.
  const setOf = (d) => {
    const inputs = [...d.querySelectorAll('input')], [first, kg, sets, reps] = inputs, own = d.classList.contains('own');
    if (!own && !first.checked) return null;
    const exercise = own ? first.value.trim() : d.dataset.name;
    const count = Math.min(parseInt(sets.value, 10) || 0, 10), each = parseInt(reps.value, 10) || 0;
    return exercise && count > 0 && each > 0 ? { exercise, kg: kg.value, reps: Array(count).fill(each).join(', '), effort: '' } : null;
  };
  $('scanform').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!workout) return;
    const f = e.target.elements, button = e.target.querySelector('#found .go');
    const kind = f.kind.value, date = f.date.value, file = $('shot').files[0], minutes = f.minutes?.value;
    const rows = [...e.target.querySelectorAll('.ex')], sets = rows.map(setOf).filter(Boolean);
    if (rows.some((d) => d.classList.contains('own') && !setOf(d))) return say('Give each added exercise a name and reps, or remove it.');
    if (kind === 'cardio' && !file && !minutes) return say('Add the screenshot or type the minutes.');
    if (kind !== 'cardio' && !sets.length) return say('Nothing to submit yet. Add at least one exercise.');
    button.disabled = true; say('Sending...');
    try {
      // Each step is remembered, so a retry after a failure does not save anything twice.
      if (file && !workout.sent) { await send('addUpload', { quest: 'daily', date, kind, image: await shrink(file) }); workout.sent = true; }
      if (kind !== 'extra' && !workout.saved) { await send('addWorkout', { date, kind, sport: kind === 'strength' ? 'Strength' : 'Cardio', minutes }); workout.saved = true; }
      if (sets.length) await send('addSets', date, sets);
      $('shot').value = ''; showWorkout(); say(file ? 'Daily quest submitted. The screenshot is waiting for review.' : 'Daily quest submitted.');
      guildCheers('daily', 'Quest complete. Well fought!');
    } catch (err) { button.disabled = false; say('Not saved: ' + err.message); }
  });

  // Weekly quest: screenshots of sleep, steps and weight, reviewed later, and the waist typed in.
  const weekSay = (text) => { $('weekmsg').textContent = text; };
  const waistField = () => { $('weekfields').replaceChildren(); field($('weekfields'), 'waist_cm', 'Waist (cm), measured this week').inputMode = 'decimal'; };
  waistField();
  let sent = new Set();
  $('weekshots').addEventListener('change', () => { sent = new Set(); weekSay(''); });
  $('weekform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const files = [...$('weekshots').files].slice(0, 6), waist = e.target.elements.waist_cm.value, date = iso(new Date());
    if (!files.length && !waist) return weekSay('Nothing to submit yet. Add your screenshots or type your waist.');
    const cm = Number(waist.replace(',', '.'));
    if (waist && !(cm >= 1 && cm <= 200)) return weekSay('Type your waist in centimetres, for example 82.5.');
    const button = e.target.querySelector('button'); button.disabled = true; weekSay('Sending...');
    try {
      for (const file of files) if (!sent.has(file)) { await send('addUpload', { quest: 'weekly', date, image: await shrink(file) }); sent.add(file); }
      if (waist) await send('addBody', { date, waist_cm: waist });
      $('weekshots').value = ''; sent = new Set(); waistField();
      weekSay(files.length ? 'Weekly quest submitted. The screenshots are waiting for review.' : 'Waist saved.');
      guildCheers('weekly', 'Your weekly report is in. You have earned this!');
    } catch (err) { weekSay('Not saved: ' + err.message); }
    button.disabled = false;
  });
  // The guild manager's picture: at the desk, or reacting to a submitted quest.
  function guildPose(pose) {
    const src = art['guild-' + pose] || art['guild-manager'];
    if (!src) return;
    const i = document.createElement('img'); i.src = src; i.alt = 'Guild manager'; i.id = 'guildface'; $('guildface').replaceWith(i);
  }
  function guildCheers(pose, text) { guildPose(pose); $('guildsays').textContent = text; $('guildscene').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  const showPending = (n) => { $('pending').textContent = n ? `${n} screenshot${n > 1 ? 's' : ''} waiting for review.` : ''; };
  function showQuest(q) {
    guildPose('manager');
    $('guildsays').textContent = q === 'daily' ? 'A daily quest. Show me the workout you finished.' : 'The weekly report. Bring your sleep, steps, weight and waist.';
    document.querySelectorAll('.switch button').forEach((b) => b.setAttribute('aria-selected', b.dataset.q === q));
    document.querySelectorAll('[data-panel]').forEach((d) => { d.hidden = d.dataset.panel !== q; });
    if (q === 'daily' && !workout) showWorkout();
  }
  document.querySelectorAll('.switch button').forEach((b) => { b.onclick = () => showQuest(b.dataset.q); });
  art = ART;
  if (art.background) $('scene').style.backgroundImage = $('arena').style.backgroundImage = `url(${art.background})`;
  if (art.background) $('guildscene').style.backgroundImage = `url(${art.background})`;
  guildPose('manager');

  $('gear').onclick = () => { $('signout').hidden = services.demo; $('settings').showModal(); };

  // Nothing is read until someone allowed is signed in.
  function gate(message, denied) { $('gate').hidden = false; $('gatemsg').textContent = message; $('signin').hidden = !!denied; $('switchaccount').hidden = !denied; }
  function open() {
    $('gate').hidden = true;
    services.watchInbox(showPending);
    services.watch((d) => { data = d; render(); }, (e) => { if (/not allowed/.test(e.message)) gate(e.message, true); else failed(e); });
  }
  $('signin').onclick = async () => {
    try { await services.signIn(); open(); } catch (e) { gate(/popup/.test(e.code || '') ? 'The sign-in window was closed or blocked. Try again.' : 'Sign-in failed: ' + e.message); }
  };
  const out = async () => { await services.signOut(); location.reload(); };
  $('signout').onclick = out; $('switchaccount').onclick = out;
  try {
    services = await createServices();
    if (services.email()) open(); else gate('Sign in to see your quests.');
  } catch (e) { failed(e); }
  if ('serviceWorker' in navigator && !services?.demo) navigator.serviceWorker.register('sw.js');
