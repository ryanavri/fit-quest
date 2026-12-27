# Changelog

## 1.4.0 (2026-12-27)
- Meals: a new menu with what you ate against calorie, protein and fiber targets, a weekly meal plan and a food guide.
- Goals: 115 g protein, 25 g fiber and 8,000 steps a day.
- Sensei: the feedback has its own menu. Attributes moved to the top of Progress.
- Workouts are shown by name (for example "Chest and back"), and the presses and rows in two of them have a fourth set.
- Logging a workout: sets and reps start from the programme and change with - and + buttons.
- Sensei: a large portrait and an icon for each kind of feedback.
- New pictures: the sensei is neutral, proud or worried depending on your week; the guild manager cheers after a daily or weekly quest; a cardio picture.
- New boss pictures: cocky, wounded and defeated.
- Fixed: a waist or weight typed with a comma (82,5) is no longer lost.

## 1.3.0 (2026-12-26)
- Attributes: an overall rank (E to S) from the average of the attribute scores.

## 1.2.0 (2026-12-26)
- Daily quest: add exercises outside the programme (for example grip training), with or without a screenshot. They do not count as a strength session.

## 1.1.0 (2026-12-26)
- Screenshots go to an inbox in your database for review, replacing Gemini reading. No API key is needed.
- `sync.mjs inbox` and `inbox-done`. `firebase deploy` also updates the database rules.

## 1.0.0 (2026-12-26)
- First release: daily and weekly quests, quest board, coach notes, calendar and charts, attributes and boss.
- Google sign-in with an access list, Firestore data, Gemini screenshot reading.
- `sync.mjs` to send plans and fetch phone submissions.
