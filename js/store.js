// Datenschicht. Die Oberfläche kennt nur dieses Objekt und weiß nicht,
// ob dahinter Firebase oder der Demo-Modus steckt.
//
//   state   = { me, members, events, trips, tripItems, ledgers, expenses, settings }
//   save()  = Eintrag anlegen oder ändern
//   remove()= einen oder mehrere Einträge löschen

import { firebaseConfig } from "./config.js";

export const SAMMLUNGEN = ["events", "trips", "tripItems", "ledgers", "expenses", "settings"];
export const neueId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

export const istDemo = !firebaseConfig.apiKey;
export const ladeStore = async () =>
  (istDemo ? await import("./store-demo.js") : await import("./store-firebase.js")).default;
