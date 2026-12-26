# Set up Fit Quest

About 30 minutes, once. Free tiers only; do not choose the Blaze plan. Google's console labels change now and then.

**Use a new Firebase project, only for Fit Quest.** Deploying replaces the project's database rules.

## 1. Create the project
1. At https://console.firebase.google.com add a project. Its ID becomes your address, `https://YOUR-PROJECT.web.app`. Analytics is not needed.
2. **Authentication > Get started > Sign-in method > Google**: enable, pick a support email, save.
3. **Firestore Database > Create database**: production mode, location `asia-southeast2` (Jakarta). If you pick another, change `location` in `firebase.json`.
4. **Project settings > Your apps > Web `</>`**: register an app and copy the `firebaseConfig` values into `public/js/config.js`, replacing the ones there (they belong to the original deployment). They are public identifiers, not secrets.

## 2. Get the sync key
**Project settings > Service accounts > Generate new private key.** Move the downloaded file to:

- Windows: `%USERPROFILE%\.fitter\service-account.json`
- macOS or Linux: `~/.fitter/service-account.json`

This key gives full access to the project. Never put it inside this folder, in a chat or on GitHub. If it leaks, delete it in the same screen (Google Cloud > IAM > Service accounts > Keys).

## 3. Deploy
In this folder:

```
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy
```

Choose your project at `firebase use --add`. Do not run `firebase init`; it can overwrite the files here.

## 4. Allow your account and send your data

```
node scripts/sync.mjs allow you@example.com
node scripts/sync.mjs push path/to/your/csv-folder path/to/settings.csv
```

`allow` replaces the whole list, so name every account each time. A new user with no history only needs `starter/settings.csv`, filled in:

| key | meaning | if empty |
|---|---|---|
| `name` | Shown in the app | Hero |
| `start_fat` | Body fat % where the boss has full health | first morning reading, else 20 |
| `goal_fat` | Body fat % that defeats it | 12 |
| `lean_base` | Lean mass in kg the shield protects | first 3 morning readings |

## 5. On the phone
1. Open `https://YOUR-PROJECT.web.app` and sign in.
2. Tap the gear, paste a Gemini key from https://aistudio.google.com/apikey, save.
3. **Android (Chrome):** menu > **Add to Home screen**. **iPhone (Safari):** Share > **Add to Home Screen**.

## Day to day
- Get what you submitted on the phone: `node scripts/sync.mjs pull some-folder`
- Send a new plan and coach notes: `node scripts/sync.mjs push plan.csv coach.csv`
- Publish code changes: `firebase deploy`

## Check before relying on it
- [ ] Your account signs in; a second account is refused.
- [ ] A cardio screenshot shows the right numbers and appears after `pull`.
- [ ] A strength screenshot saves your sets.
- [ ] Sleep, steps and weight screenshots read correctly.
- [ ] In flight mode the app still opens and shows your logs.

## Problems

| Message | Fix |
|---|---|
| This account is not allowed | Run `allow` with that address |
| `auth/operation-not-allowed` | Enable Google sign-in (step 1.2) |
| `auth/unauthorized-domain` | Add your address under Authentication > Settings > Authorized domains |
| Gemini returned 400 or 403 | Check the key in Settings |
| Gemini returned 404 | Change the model name in Settings |
| Gemini returned 429 | Free-tier limit; wait and retry |
