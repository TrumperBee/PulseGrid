// Firebase configuration (public client config — not a secret)
export const firebaseConfig = {
  apiKey: "AIzaSyDfjv_pqvhJVp9x5cDcxp5RZbegp2eMbdE",
  authDomain: "pulsegrid-f5631.firebaseapp.com",
  projectId: "pulsegrid-f5631",
  storageBucket: "pulsegrid-f5631.firebasestorage.app",
  messagingSenderId: "546734052192",
  appId: "1:546734052192:web:a15ee622fdf1d0c8c78405",
};

// Initialize Firebase from the CDN-loaded window.firebase.
// If the SDK fails to load, auth/db remain null and the app degrades gracefully.
export let app = null;
export let auth = null;
export let db = null;

export function initFirebase() {
  if (typeof window === 'undefined' || typeof window.firebase === 'undefined') {
    console.warn('Firebase SDK not loaded');
    return;
  }
  try {
    app = window.firebase.initializeApp(firebaseConfig);
    auth = window.firebase.auth();
    db = window.firebase.firestore();
  } catch (e) {
    console.warn('Firebase initialization failed:', e.message);
    auth = null;
    db = null;
  }
}