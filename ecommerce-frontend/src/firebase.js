import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Firebase এর env value না থাকলে (যেমন hosting এ VITE_FIREBASE_* সেট করা নেই) Firebase চালু করা হয় না।
// আগে এই অবস্থায় "auth/invalid-api-key" error এ পুরো Login page সাদা (blank) হয়ে যেত।
export const googleEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

let auth = null;
let provider = null;

if (googleEnabled) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  provider = new GoogleAuthProvider();
}

export { auth, provider };
