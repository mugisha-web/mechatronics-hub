
// Fix: Use compatibility layer for namespaced API in Firebase v9+ environments
import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import "firebase/compat/firestore";
import "firebase/compat/storage";

/**
 * PRODUCTION SETUP INSTRUCTIONS:
 * 1. Go to Firebase Console > Project Settings.
 * 2. Copy your web app's firebaseConfig here.
 * 3. Ensure Environment Variables are used for API Keys in production builds.
 */
const firebaseConfig = {
    apiKey: "AIzaSyCBPOTjJpe74WG3i4U-lSHyIhBJ3MaI0DU",
  authDomain: "mechatronics-hub-e731c.firebaseapp.com",
  projectId: "mechatronics-hub-e731c",
  storageBucket: "mechatronics-hub-e731c.firebasestorage.app",
  messagingSenderId: "990402081184",
  appId: "1:990402081184:web:32c14a2741f17c11feb4c5"
};

// Fix: Safely initialize Firebase app using the compat layer
const app = !firebase.apps.length ? firebase.initializeApp(firebaseConfig) : firebase.app();

export const auth = firebase.auth();
export const db = firebase.firestore();
export const storage = firebase.storage();
export const googleProvider = new firebase.auth.GoogleAuthProvider();

// Security Note: 
// In a standard React build (Vite/Webpack), you would use:
// apiKey: import.meta.env.VITE_FIREBASE_API_KEY
