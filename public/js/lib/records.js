/* What gets saved from the app. Values are kept as text, like the CSV files they are exchanged with.
 * Each record carries `at`, so two identical entries are both kept. */
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = (v, now) => (DATE.test(v) ? v : iso(now));
// Many keyboards type decimals with a comma (7,5); tables always use a dot.
const dot = (v) => String(v == null ? '' : v).trim().replace(/^(\d+),(\d+)$/, '$1.$2');
const num = (v, max, min = 0) => (dot(v) !== '' && Number(dot(v)) >= min && Number(dot(v)) <= max ? String(Number(dot(v))) : '');
const text = (v) => String(v == null ? '' : v).slice(0, 200);
const stamp = (now) => `${now.toISOString()}-${Math.random().toString(36).slice(2, 8)}`;

export function workout(e, now = new Date()) {
  return { table: 'phone-workouts', rows: [{ date: day(e.date, now), kind: e.kind === 'strength' ? 'strength' : 'cardio', sport: text(e.sport),
    minutes: num(e.minutes, 600), distance_km: num(e.distance_km, 300), avg_hr: num(e.avg_hr, 230), kcal: num(e.kcal, 5000), at: stamp(now) }] };
}
export function upload(e, now = new Date()) {
  const quest = e.quest === 'weekly' ? 'weekly' : 'daily';
  return { quest, date: day(e.date, now), kind: quest === 'weekly' ? '' : ['strength', 'extra'].includes(e.kind) ? e.kind : 'cardio', image: String(e.image || ''), at: stamp(now) };
}
export function sets(date, list, now = new Date()) {
  return { table: 'phone-sets', rows: list.slice(0, 20).map((e) => ({ date: day(date, now), exercise: text(e.exercise), kg: text(dot(e.kg)), reps: text(e.reps), effort: text(e.effort), at: stamp(now) })) };
}
export function health(e, now = new Date()) {
  return { table: 'phone-health', rows: [{ week_ending: day(e.date, now), avg_steps: num(e.avg_steps, 100000), avg_sleep_hours: num(e.avg_sleep_hours, 24), at: stamp(now) }] };
}
export function body(e, now = new Date()) {
  return { table: 'phone-body', rows: [{ date: day(e.date, now), weight_kg: num(e.weight_kg, 300, 1), waist_cm: num(e.waist_cm, 200, 1), at: stamp(now) }] };
}
