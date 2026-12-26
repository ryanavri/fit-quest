# Fit Quest

A phone web app that turns training for body recomposition into a small RPG: daily and weekly quests, a sensei, a guild manager and a boss whose health is your body fat. Plain web app with no build step, on Firebase's free Spark plan. Screenshots from Mi Fitness are read by the Gemini API.

## Demo
[![Watch the one-minute demo](docs/demo-poster.jpg)](docs/demo.mp4)

One minute, recorded with made-up sample data. Screenshot reading is simulated.

## Features
| Tab | What it shows |
|---|---|
| Home | Today's quest, strength and cardio gauges, and the two submit forms |
| Quests | The coming days, last week's recap, and the coach's notes |
| Progress | Workout calendar and charts for workouts, body fat, steps and sleep |
| Attributes | A chart of long-term habits |
| Boss | Body fat, waist, lean mass and weekly goals |

## What you need
| Part | Used for | Cost |
|---|---|---|
| Google account | Firebase project and sign-in | Free |
| Firebase, Spark plan | Hosting, sign-in, Firestore database | Free within its limits |
| Gemini API key | Reading screenshots | Free tier, rate limited |
| Node.js 20 or newer | Local demo, tests, sync script | Free |
| Firebase CLI | Deploying | Free |

## Try it on your computer
Needs [Node.js](https://nodejs.org) 20 or newer. There are no packages to install.

```
npm start
```

Open http://localhost:5180/?demo. To see your own tables in the demo: `node scripts/serve.mjs 5180 path/to/csv-folder`.

## Set it up
See [docs/SETUP.md](docs/SETUP.md).

## How it fits together

```
Phone ── Firebase Hosting (the app)
  │ ├── Firebase Authentication (Google sign-in)
  │ ├── Firestore  tables/<name>  <── scripts/sync.mjs on your computer (service account key)
  │ └── Gemini API (reads one screenshot, stores nothing in the app)
```

Each table is one Firestore document holding its rows, so a table is limited to 1 MB. The `phone-*` tables are written by the app; `sync.mjs` only reads them. The others are replaced by `sync.mjs push`. There is no built-in coach: the Quests tab shows whatever is in the `plan` and `coach` tables.

## Tables

| Table | Columns |
|---|---|
| `plan` | date, session, detail, why |
| `coach` | kind, title, text |
| `sessions` | date, time, sport, setting, minutes, distance_km, avg_hr, max_hr, ..., active_kcal |
| `readings` | date, time, weight_kg, fat_pct, lean_kg, muscle_pct, water_pct |
| `waist` | date, waist_cm |
| `workouts` | date, workout, exercise, weight_kg, reps, effort |
| `sleep` / `steps` | date, hours ... / date, steps ... |
| `food` | date, meal, food, calories, protein_g |
| `videos` | workout, exercise, sets, url (replaces the built-in programme) |
| `career` | area, score, verdict, advice |
| `settings` | key, value: `name`, `start_fat`, `goal_fat`, `lean_base` |

Weekly targets (3 strength sessions, 150 cardio minutes, 6,000 steps, 7 hours sleep, 100 g protein, about 1,900 kcal) are written in `public/js/app.js`.

## Tests
`npm test` covers saving rules, screenshot reading, the sync script and the access rules file. For the screens, open `/?demo` and run in the console:

```
await (await import('/_test/ui-check.js')).uiCheck()
```

## Privacy
Only the accounts in your access list can read or add data. Pictures in `public/art` are served to anyone with their address. Screenshots go to Google's Gemini API; on the free tier Google may use them to improve its products and people may review them, so crop out anything private ([terms](https://ai.google.dev/gemini-api/terms)). This is a training log, not medical advice.

## Licence
None chosen yet, so all rights are reserved.
