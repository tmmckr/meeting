// ─────────────────────────────────────────────────────────────
// HIER trägst du deine Daten ein (siehe ANLEITUNG.md).
// Solange apiKey leer ist, läuft die App im Demo-Modus:
// Beispieldaten, gespeichert nur in deinem Browser.
// ─────────────────────────────────────────────────────────────

// Firebase Console → Projekteinstellungen → Meine Apps → Web-App
export const firebaseConfig = {
  apiKey: "AIzaSyA4rEz5ZC-XJvP3UF4uRWXLOzW0BNOy81w",
  authDomain: "meeting-app-efaf5.firebaseapp.com",
  projectId: "meeting-app-efaf5",
  storageBucket: "meeting-app-efaf5.firebasestorage.app",
  messagingSenderId: "734410464977",
  appId: "1:734410464977:web:c7e4c6d4ce6fc62c05aff0",
  measurementId: "G-JFY4827XFR"
};

// Firebase Console → Authentication → Nutzer → Spalte „Nutzer-UID“
export const MITGLIEDER = [
  { uid: "5zDzbxaaLVU5YJXSEh59STgcpjf1", name: "Timo" },
  { uid: "GOdEIALasNNJXTWlQKtgS63dcmu1", name: "Dirk" },
];
