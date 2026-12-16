// Demo-Modus: Beispieldaten im Browser, damit du die App ohne Firebase testen kannst.
import { SAMMLUNGEN } from "./store.js";
import { heute, plusTage } from "./logic.js";

const KEY = "meeting-demo-v1";
const T = "timo", K = "kollege";

function beispiel() {
  const t = (n) => plusTage(heute(), n), alt = Date.now() - 9e8;
  const mit = (o) => Object.fromEntries(Object.entries(o).map(([id, v]) => [id, { createdBy: T, createdAt: alt, ...v }]));
  return {
    events: mit({
      e1: { type: "essen", title: "Steakhouse am Hafen", city: "Emden", address: "", date: t(3), time: "19:30", reserved: "ja", reservedName: "Timo", notes: "Tisch am Fenster" },
      e2: { type: "kino", title: "Kinoabend", city: "Leer", date: t(16), time: "20:15", reserved: "nein", createdBy: K, createdAt: Date.now() },
      e3: { type: "massage", title: "Thai-Massage", city: "Oldenburg", date: t(29), time: "14:00", reserved: "ja" },
      e4: { type: "essen", title: "Sushi-Abend", city: "Emden", date: t(-12), time: "19:00", reserved: "ja" },
      e5: { type: "essen", title: "Kebap-Haus", city: "Istanbul", date: t(-58), time: "20:00", reserved: "nein", tripId: "r1" },
      e6: { type: "ausflug", title: "Bosporus-Tour", city: "Istanbul", date: t(-57), time: "11:00", reserved: "ja", tripId: "r1" },
      e7: { type: "ausflug", title: "Hafenrundfahrt", city: "Hamburg", date: t(45), time: "13:00", reserved: "nein", tripId: "r2" },
    }),
    trips: mit({
      r1: { title: "Istanbul", start: t(-59), end: t(-54), notes: "" },
      r2: { title: "Wochenende Hamburg", start: t(44), end: t(46), notes: "Regenjacke mitnehmen" },
    }),
    tripItems: mit({
      i1: { tripId: "r1", kind: "flug", direction: "hin", number: "XX 1234", from: "BRE", to: "IST", date: t(-59), dep: "10:40", arr: "16:05", terminal: "1", gate: "B12", seat: "14A, 14B", booking: "DEMO12" },
      i2: { tripId: "r1", kind: "hotel", hotelType: "Airbnb", name: "Wohnung in Karaköy", address: "Karaköy, Istanbul", date: t(-59), time: "17:00", endDate: t(-54), endTime: "11:00" },
      i3: { tripId: "r1", kind: "flug", direction: "rueck", number: "XX 1235", from: "IST", to: "BRE", date: t(-54), dep: "17:20", arr: "18:50", gate: "F4", seat: "20C, 20D", booking: "DEMO12" },
      i4: { tripId: "r2", kind: "bahn", direction: "hin", number: "RE 1", from: "Emden Hbf", to: "Hamburg Hbf", date: t(44), dep: "08:05", arr: "11:20", platform: "3", changes: "Umstieg in Bremen, 12 Minuten" },
      i5: { tripId: "r2", kind: "hotel", hotelType: "Hotel", name: "Hotel an der Alster", address: "Hamburg", date: t(44), time: "15:00", endDate: t(46), endTime: "11:00" },
    }),
    ledgers: mit({
      k1: { title: "Urlaub Istanbul", tripId: "r1" },
      k2: { title: "Alltag" },
    }),
    expenses: mit({
      a1: { ledgerId: "k1", kind: "ausgabe", title: "Airbnb", date: t(-59), payer: T, amount: 42000, currency: "EUR", rate: 1, split: "halb", owed: 21000 },
      a2: { ledgerId: "k1", kind: "ausgabe", title: "Abendessen Kebap-Haus", date: t(-58), payer: K, amount: 245000, currency: "TRY", rate: 49, split: "halb", owed: 2500 },
      a3: { ledgerId: "k1", kind: "ausgabe", title: "Bosporus-Tour", date: t(-57), payer: T, amount: 6400, currency: "EUR", rate: 1, split: "halb", owed: 3200 },
      a4: { ledgerId: "k1", kind: "zahlung", title: "Rückzahlung", date: t(-40), payer: K, amount: 15000, currency: "EUR", rate: 1, split: "voll", owed: 15000 },
      a5: { ledgerId: "k2", kind: "ausgabe", title: "Sushi-Abend", date: t(-12), payer: K, amount: 5780, currency: "EUR", rate: 1, split: "eigen", own: 3150, owed: 3150 },
    }),
    settings: {},
  };
}

let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch { /* kein Speicher verfügbar */ }
db ||= beispiel();
let melden = () => {};
const sichern = () => {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* egal im Demo-Modus */ }
  senden();
};
const senden = () => SAMMLUNGEN.forEach((s) =>
  melden(s, Object.entries(db[s]).map(([id, v]) => ({ ...v, id }))));

export default {
  members: [{ uid: T, name: "Timo" }, { uid: K, name: "Kollege" }],
  start({ onUser, onData }) { melden = onData; onUser(T); senden(); },
  async login() {}, async passwortVergessen() {},
  logout() { try { localStorage.removeItem(KEY); } catch { /* egal */ } location.hash = ""; location.reload(); },
  save(s, id, daten) { db[s][id] = { ...db[s][id], ...daten }; sichern(); },
  remove(liste, aenderungen = []) {
    liste.forEach(([s, id]) => delete db[s][id]);
    aenderungen.forEach(([s, id, d]) => Object.assign(db[s][id], d));
    sichern();
  },
};
