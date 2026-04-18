import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth, setPersistence, indexedDBLocalPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

// Hardcoded fallback config to ensure build never fails even if JSON is missing
const fallbackConfig = {
  apiKey: "AIzaSyCNT0OTOOGkkzIQCJa-RXqxs3IOiDfyJ28",
  authDomain: "gen-lang-client-0506805139.firebaseapp.com",
  projectId: "gen-lang-client-0506805139",
  storageBucket: "gen-lang-client-0506805139.firebasestorage.app",
  messagingSenderId: "992102368497",
  appId: "1:992102368497:web:0f5269b5af747177c55550",
  measurementId: "",
  firestoreDatabaseId: "ai-studio-4ac9d73a-69c1-41b0-bec0-8c0f8bf80ad2"
};

let isUsingFallbackConfig = true;

// 1. Get config from Server Injection, Session Storage, Env Vars, or Hardcoded Fallback
const getFirebaseConfig = () => {
  // Check for server-injected config first (Production)
  const injectedConfig = (window as any).FIREBASE_CONFIG;
  if (injectedConfig && injectedConfig.apiKey && injectedConfig.apiKey !== fallbackConfig.apiKey) {
    console.log("Firebase: Using configuration injected by server (Production)");
    isUsingFallbackConfig = false;
    return injectedConfig;
  }

  // Check for session-stored config (Preview/Dev persistence)
  try {
    const storedConfig = sessionStorage.getItem('CATRIS_FIREBASE_CONFIG');
    if (storedConfig) {
      const parsed = JSON.parse(storedConfig);
      if (parsed && parsed.apiKey && parsed.apiKey !== fallbackConfig.apiKey) {
        console.log("Firebase: Using configuration from Session Storage");
        isUsingFallbackConfig = false;
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Firebase: Failed to read from session storage", e);
  }

  try {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    if (apiKey && apiKey !== 'undefined' && apiKey !== '' && apiKey !== fallbackConfig.apiKey) {
      console.log("Firebase: Using configuration from VITE_ environment variables");
      isUsingFallbackConfig = false;
      return {
        apiKey: apiKey,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID,
        measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
        firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)'
      };
    }
  } catch (e) {
    console.warn("Firebase: Error reading environment variables:", e);
  }

  console.warn("Firebase: No custom configuration found. Using hardcoded fallback config.");
  isUsingFallbackConfig = true;
  return fallbackConfig;
};

let firebaseConfig = getFirebaseConfig();

// 2. Initialize App safely
let app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
let auth = getAuth(app);
let db = initializeFirestore(app, { 
  experimentalForceLongPolling: true,
  ignoreUndefinedProperties: true
}, firebaseConfig.firestoreDatabaseId === '(default)' ? undefined : firebaseConfig.firestoreDatabaseId);

// Function to re-initialize with new config (for Preview/Dev mode auto-discovery)
export const refreshFirebaseConfig = async () => {
  try {
    console.log("Firebase: Attempting to fetch actual configuration from server...");
    const res = await fetch('/api/config/firebase');
    if (!res.ok) {
      console.warn(`Firebase: Server config endpoint returned ${res.status}`);
      return false;
    }
    const newConfig = await res.json();
    
    if (newConfig && newConfig.apiKey && newConfig.apiKey !== firebaseConfig.apiKey) {
      console.log("Firebase: New configuration discovered! Saving to session storage...");
      sessionStorage.setItem('CATRIS_FIREBASE_CONFIG', JSON.stringify(newConfig));
      return true;
    } else {
      console.log("Firebase: Server configuration matches current or is empty.");
    }
  } catch (e) {
    console.error("Firebase: Failed to refresh config from server:", e);
  }
  return false;
};

setPersistence(auth, indexedDBLocalPersistence).catch(() => {
  setPersistence(auth, browserLocalPersistence).catch(console.error);
});

export { app, auth, db, isUsingFallbackConfig, firebaseConfig };
