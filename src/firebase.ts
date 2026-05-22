import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

let app;
try {
  if (!firebaseConfig.projectId || firebaseConfig.projectId.includes('TODO')) {
    throw new Error("Invalid Firebase configuration found in firebase-applet-config.json. Please ensure Firebase is set up correctly.");
  }
  console.log("Initializing Firebase with config:", { 
    projectId: firebaseConfig.projectId, 
    authDomain: firebaseConfig.authDomain,
    databaseId: firebaseConfig.firestoreDatabaseId 
  });
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
    console.log("Firebase App initialized successfully");
  } else {
    app = getApp();
    console.log("Using existing Firebase App");
  }
} catch (error) {
  console.error("Firebase initialization failed", error);
}

// Initialize Firestore with the specific database ID from config
export const db = (() => {
  try {
    if (!app) {
      console.warn("Cannot initialize Firestore: App is null");
      return null;
    }
    const firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    console.log("Firestore initialized successfully");
    return firestore;
  } catch (e) {
    console.error("Firestore initialization failed", e);
    return null;
  }
})();

// Initialize Auth
export const auth = (() => {
  try {
    if (!app) {
      console.warn("Cannot initialize Auth: App is null");
      return null;
    }
    const firebaseAuth = getAuth(app);
    console.log("Auth initialized successfully");
    return firebaseAuth;
  } catch (e) {
    console.error("Auth initialization failed", e);
    return null;
  }
})();
