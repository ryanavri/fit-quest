/* The only file to edit when setting up. These values are public identifiers, not secrets.
 * While they are empty the app runs as a demo. NEVER put a password or secret key here. */
export const CONFIG = {
  firebase: {                  // Firebase console > Project settings > Your apps > Web app
    apiKey: 'AIzaSyBjPcYa-Bbj0KssnkbD_C4ndCFx-EQ9ujU',
    authDomain: 'fit-goal-6c45a.firebaseapp.com',
    projectId: 'fit-goal-6c45a',
    appId: '1:767034629924:web:03e6ed0dde5c3160359db1'
  },
  defaultGeminiModel: 'gemini-flash-latest'
};

export const isConfigured = (c) => !!(c.firebase.apiKey && c.firebase.projectId);
