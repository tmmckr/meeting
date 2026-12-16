import { initializeApp } from "../vendor/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
} from "../vendor/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, onSnapshot, writeBatch,
} from "../vendor/firebase-firestore.js";
import { firebaseConfig, MITGLIEDER } from "./config.js";
import { SAMMLUNGEN } from "./store.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
// Daten bleiben auf dem Gerät zwischengespeichert → funktioniert auch ohne Netz (Flugmodus!)
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

const FEHLER = {
  "auth/invalid-credential": "E-Mail oder Passwort stimmt nicht.",
  "auth/wrong-password": "E-Mail oder Passwort stimmt nicht.",
  "auth/user-not-found": "E-Mail oder Passwort stimmt nicht.",
  "auth/invalid-email": "Das ist keine gültige E-Mail-Adresse.",
  "auth/too-many-requests": "Zu viele Versuche. Warte ein paar Minuten.",
  "auth/network-request-failed": "Keine Internetverbindung.",
  "auth/operation-not-allowed": "In Firebase ist die Anmeldung per E-Mail noch nicht aktiviert (Anleitung, Schritt 2).",
  "permission-denied": "Kein Zugriff. Prüfe, ob beide UIDs in den Firestore-Regeln stehen (Anleitung, Schritt 5).",
};
const meldung = (e) => FEHLER[e.code] || `Fehler: ${e.code || e.message}`;

let abos = [];

export default {
  members: MITGLIEDER,

  start({ onUser, onData, onError }) {
    this.onError = onError;
    onAuthStateChanged(auth, (user) => {
      abos.forEach((stop) => stop());
      abos = [];
      onUser(user ? user.uid : null);
      if (!user || !MITGLIEDER.some((m) => m.uid === user.uid)) return;
      abos = SAMMLUNGEN.map((name) =>
        onSnapshot(collection(db, name),
          (snap) => onData(name, snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
          (e) => onError(meldung(e))));
    });
  },

  async login(email, passwort) {
    try { await signInWithEmailAndPassword(auth, email, passwort); }
    catch (e) { throw new Error(meldung(e)); }
  },
  async passwortVergessen(email) {
    try { await sendPasswordResetEmail(auth, email); }
    catch (e) { throw new Error(meldung(e)); }
  },
  logout: () => signOut(auth),

  // Nicht auf den Server warten: ohne Netz wird der Eintrag später nachgereicht.
  save(sammlung, id, daten) {
    writeBatch(db).set(doc(db, sammlung, id), daten, { merge: true }).commit()
      .catch((e) => this.onError(meldung(e)));
  },
  // liste: [["events", id], ...], aenderungen: [["events", id, {...}], ...] – alles oder nichts
  remove(liste, aenderungen = []) {
    const b = writeBatch(db);
    liste.forEach(([s, id]) => b.delete(doc(db, s, id)));
    aenderungen.forEach(([s, id, daten]) => b.set(doc(db, s, id), daten, { merge: true }));
    b.commit().catch((e) => this.onError(meldung(e)));
  },
};
