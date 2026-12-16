// Alle Eingabeformulare: Meeting, Reise, Flug/Bahn/Auto/Unterkunft, Kasse, Ausgabe.
import { S, ich, partner, name, speichere, entferne, geheZu, saldoVon } from "./app.js";
import { formular, frage, toast } from "./ui.js";
import { neueId } from "./store.js";
import { heute, parseCents, parseZahl, anteil, euro, centsAlsText, datum } from "./logic.js";

export const ARTEN = {
  essen: "Essen", kino: "Kino", massage: "Massage", ausflug: "Ausflug", sonstiges: "Sonstiges",
};
const WAEHRUNGEN = [["EUR", "Euro (€)"], ["TRY", "Türkische Lira (₺)"], ["USD", "US-Dollar ($)"], ["GBP", "Brit. Pfund (£)"],
  ["CHF", "Schweizer Franken"], ["PLN", "Złoty"], ["CZK", "Tschech. Kronen"], ["DKK", "Dän. Kronen"], ["MAD", "Marokk. Dirham"], ["AED", "VAE-Dirham"]];

const reiseWahl = () => [["", "Keine Reise"], ...[...S.trips].sort((a, b) => b.start.localeCompare(a.start)).map((t) => [t.id, t.title])];

/* ───────── Meeting ───────── */
export function meetingForm(e = {}) {
  const neu = !e.id;
  formular({
    titel: neu ? "Meeting eintragen" : "Meeting bearbeiten",
    werte: { type: "essen", reserved: "nein", date: heute(), ...e },
    felder: [
      { n: "type", l: "Was macht ihr?", t: "wahl", o: Object.entries(ARTEN).map(([k, v]) => [k, v, k]) },
      { n: "title", l: "Lokal oder Titel", p: true, ph: "z. B. Name vom Restaurant" },
      { n: "date", l: "Datum", t: "date", p: true, h: true },
      { n: "time", l: "Uhrzeit", t: "time", h: true },
      { n: "city", l: "Stadt", h: true, ph: "z. B. Emden" },
      { n: "address", l: "Adresse", h: true, ph: "Straße und Nummer" },
      { n: "reserved", l: "Reserviert?", t: "wahl", o: [["ja", "Ja"], ["nein", "Noch nicht"], ["unnoetig", "Nicht nötig"]] },
      { n: "reservedName", l: "Reserviert auf den Namen", wenn: (w) => w.reserved === "ja" },
      { n: "tripId", l: "Gehört zu einer Reise?", t: "select", o: reiseWahl() },
      { n: "link", l: "Link", ph: "Speisekarte, Tickets, Website" },
      { n: "notes", l: "Notiz", t: "textarea" },
    ],
    speichern(w) {
      const id = e.id || neueId();
      speichere("events", id, w, neu);
      melde(`${neu ? "Neues Meeting" : "Meeting geändert"}: ${w.title}`,
        [`${datum(w.date)}${w.time ? `, ${w.time} Uhr` : ""}`, w.city, w.reserved === "ja" && "reserviert"].filter(Boolean).join(", "), `#meeting/${id}`);
      toast(neu ? "Meeting eingetragen" : "Meeting gespeichert");
      if (neu && !e.bleiben) geheZu(`#meeting/${id}`);
    },
    loeschen: !neu && (() => frage({
      titel: "Meeting löschen?", text: `„${e.title}“ am ${datum(e.date)} wird für euch beide gelöscht.`, knopf: "Löschen",
      ja() { entferne([["events", e.id]]); melde(`Meeting abgesagt: ${e.title}`, datum(e.date), "#kalender"); geheZu("#kalender"); toast("Meeting gelöscht"); },
    })),
  });
}

/* ───────── Reise ───────── */
export function reiseForm(r = {}) {
  const neu = !r.id;
  formular({
    titel: neu ? "Reise anlegen" : "Reise bearbeiten",
    werte: { start: heute(), ...r },
    felder: [
      { n: "title", l: "Wohin geht es?", p: true, ph: "z. B. Wochenende Hamburg" },
      { n: "start", l: "Von", t: "date", p: true, h: true },
      { n: "end", l: "Bis", t: "date", p: true, h: true },
      { n: "notes", l: "Notiz", t: "textarea", ph: "Packliste, Ideen, Visum …" },
    ],
    speichern(w) {
      if (w.end < w.start) return "Das Ende liegt vor dem Anfang.";
      const id = r.id || neueId();
      speichere("trips", id, w, neu);
      if (neu) melde(`Neue Reise: ${w.title}`, `${datum(w.start)} bis ${datum(w.end)}`, `#reise/${id}`);
      toast(neu ? "Reise angelegt" : "Reise gespeichert");
      geheZu(`#reise/${id}`);
    },
    loeschen: !neu && (() => frage({
      titel: "Reise löschen?",
      text: `„${r.title}“ wird mit allen Flügen, Bahnfahrten und Unterkünften gelöscht. Meetings und die Kasse bleiben erhalten.`,
      knopf: "Löschen",
      ja() {
        entferne([["trips", r.id], ...S.tripItems.filter((i) => i.tripId === r.id).map((i) => ["tripItems", i.id])],
          [...S.events.filter((e) => e.tripId === r.id).map((e) => ["events", e.id, { tripId: "" }]),
            ...S.ledgers.filter((k) => k.tripId === r.id).map((k) => ["ledgers", k.id, { tripId: "" }])]);
        geheZu("#reisen"); toast("Reise gelöscht");
      },
    })),
  });
}

/* ───────── Flug, Bahn, Auto, Unterkunft ───────── */
const RICHTUNG = { n: "direction", l: "Richtung", t: "wahl", o: [["hin", "Hinfahrt"], ["rueck", "Rückfahrt"], ["weiter", "Vor Ort"]] };
const RICHTUNG_FLUG = { ...RICHTUNG, o: [["hin", "Hinflug"], ["rueck", "Rückflug"], ["weiter", "Weiterflug"]] };
const ZEITEN = [
  { n: "dep", l: "Abfahrt", t: "time", h: true }, { n: "arr", l: "Ankunft", t: "time", h: true },
];
const ENDE = [{ n: "booking", l: "Buchungsnummer" }, { n: "link", l: "Link", ph: "Buchung oder Ticket" }, { n: "notes", l: "Notiz", t: "textarea" }];
export const TEILE = {
  flug: { titel: "Flug", felder: [RICHTUNG_FLUG,
    { n: "from", l: "Von", p: true, h: true, ph: "z. B. BRE" }, { n: "to", l: "Nach", p: true, h: true, ph: "z. B. IST" },
    { n: "date", l: "Abflugtag", t: "date", p: true, h: true }, { n: "arrDate", l: "Ankunftstag (falls anders)", t: "date", h: true },
    { ...ZEITEN[0], l: "Abflug (Ortszeit)" }, { ...ZEITEN[1], l: "Landung (Ortszeit)" },
    { n: "number", l: "Flugnummer", h: true }, { n: "seat", l: "Sitzplätze", h: true },
    { n: "terminal", l: "Terminal", h: true }, { n: "gate", l: "Gate", h: true }, ...ENDE] },
  bahn: { titel: "Bahn", felder: [RICHTUNG,
    { n: "from", l: "Von", p: true, h: true, ph: "Emden Hbf" }, { n: "to", l: "Nach", p: true, h: true, ph: "Hamburg Hbf" },
    { n: "date", l: "Datum", t: "date", p: true, h: true }, { n: "number", l: "Zug", h: true, ph: "z. B. RE 1" }, ...ZEITEN,
    { n: "platform", l: "Gleis", h: true }, { n: "seat", l: "Wagen und Platz", h: true },
    { n: "changes", l: "Umstiege", t: "textarea", ph: "Wo, wie lange, welcher Zug danach" }, ...ENDE] },
  auto: { titel: "Auto oder Bus", felder: [RICHTUNG,
    { n: "from", l: "Von", p: true, h: true }, { n: "to", l: "Nach", p: true, h: true },
    { n: "date", l: "Datum", t: "date", p: true }, ...ZEITEN, ...ENDE] },
  hotel: { titel: "Unterkunft", felder: [
    { n: "hotelType", l: "Art", t: "wahl", d: "Hotel", o: [["Hotel", "Hotel"], ["Airbnb", "Airbnb"], ["Andere", "Andere"]] },
    { n: "name", l: "Name", p: true }, { n: "address", l: "Adresse" },
    { n: "date", l: "Check-in", t: "date", p: true, h: true }, { n: "time", l: "Uhrzeit ab", t: "time", h: true },
    { n: "endDate", l: "Check-out", t: "date", p: true, h: true }, { n: "endTime", l: "Uhrzeit bis", t: "time", h: true }, ...ENDE] },
};
export function teilForm(kind, reise, t = {}) {
  const neu = !t.id, def = TEILE[kind];
  const schonHin = S.tripItems.some((i) => i.tripId === reise.id && i.kind === kind && i.direction === "hin");
  formular({
    titel: neu ? `${def.titel} eintragen` : `${def.titel} bearbeiten`,
    werte: { direction: schonHin ? "rueck" : "hin", date: schonHin && kind !== "hotel" ? reise.end : reise.start, endDate: reise.end, ...t },
    felder: def.felder,
    speichern(w) {
      if (kind === "hotel" && w.endDate < w.date) return "Der Check-out liegt vor dem Check-in.";
      if (w.arrDate && w.arrDate < w.date) return "Der Ankunftstag liegt vor dem Abflugtag.";
      speichere("tripItems", t.id || neueId(), { ...w, kind, tripId: reise.id }, neu);
      melde(`${reise.title}: ${def.titel} ${neu ? "eingetragen" : "geändert"}`, w.name || `${w.from} – ${w.to}, ${datum(w.date)}`, `#reise/${reise.id}`);
      toast(`${def.titel} gespeichert`);
    },
    loeschen: !neu && (() => frage({
      titel: `${def.titel} löschen?`, text: t.name || `${t.from} – ${t.to}, ${datum(t.date)}`, knopf: "Löschen",
      ja() { entferne([["tripItems", t.id]]); toast(`${def.titel} gelöscht`); },
    })),
  });
}

/* ───────── Kasse ───────── */
export function kasseForm(k = {}) {
  const neu = !k.id;
  formular({
    titel: neu ? "Kasse anlegen" : "Kasse bearbeiten", werte: k,
    felder: [
      { n: "title", l: "Wofür?", p: true, ph: "z. B. Urlaub Istanbul" },
      { n: "tripId", l: "Gehört zu einer Reise?", t: "select", o: reiseWahl() },
    ],
    speichern(w) {
      const id = k.id || neueId();
      speichere("ledgers", id, w, neu);
      toast(neu ? "Kasse angelegt" : "Kasse gespeichert");
      geheZu(`#kasse/${id}`);
    },
    loeschen: !neu && (() => {
      const posten = S.expenses.filter((p) => p.ledgerId === k.id), s = saldoVon(k.id);
      frage({
        titel: "Kasse löschen?", knopf: "Löschen",
        text: `„${k.title}“ wird mit ${posten.length === 1 ? "einem Eintrag" : `${posten.length} Einträgen`} gelöscht.${s ? ` Achtung: ${euro(Math.abs(s))} sind noch offen.` : ""}`,
        ja() { entferne([["ledgers", k.id], ...posten.map((p) => ["expenses", p.id])]); geheZu("#kasse"); toast("Kasse gelöscht"); },
      });
    }),
  });
}

const wer = (uid) => (uid === ich() ? "Ich" : name(uid));
const schuldet = (glaeubiger, cents) => glaeubiger === ich()
  ? `${partner().name} schuldet dir ${euro(cents)}` : `Du schuldest ${partner().name} ${euro(cents)}`;

export function ausgabeForm(p = {}) {
  const neu = !p.id, zahlung = p.kind === "zahlung";
  const werte = {
    date: heute(), payer: ich(), split: "halb", currency: "EUR", ledgerId: S.ledgers[0]?.id || "", ...p,
    amount: p.amount ? centsAlsText(p.amount) : "", own: p.own ? centsAlsText(p.own) : "",
    rate: p.rate && p.currency !== "EUR" ? String(p.rate).replace(".", ",") : letzterKurs(p.currency),
  };
  // Formularwerte → Zahlen; gibt { fehler } oder { cents, eigenerCents, kurs, owed } zurück
  const rechne = (w) => {
    const cents = parseCents(w.amount), waehrung = w.currency || "EUR", teilung = zahlung ? "voll" : w.split;
    if (!cents) return { fehler: "Bitte einen gültigen Betrag eingeben, z. B. 48,50." };
    const kurs = waehrung === "EUR" ? 1 : parseZahl(w.rate);
    if (!kurs) return { fehler: "Bitte den Kurs eingeben: Wie viel bekommst du für 1 Euro?" };
    const eigenerCents = teilung === "eigen" ? parseCents(w.own) : null;
    if (teilung === "eigen" && eigenerCents === null) return { fehler: "Bitte den Anteil eingeben." };
    if (eigenerCents > cents) return { fehler: "Der Anteil ist höher als der ganze Betrag." };
    return { cents, eigenerCents, kurs, owed: anteil({ teilung, cents, eigenerCents, waehrung, kurs }) };
  };
  const anderer = (w) => (w.payer === ich() ? partner().name : "Ich");
  formular({
    titel: zahlung ? (neu ? "Schulden begleichen" : "Rückzahlung bearbeiten") : neu ? "Ausgabe eintragen" : "Ausgabe bearbeiten",
    werte,
    felder: [
      ...(zahlung ? [] : [{ n: "title", l: "Was wurde bezahlt?", p: true, ph: "z. B. Abendessen" }]),
      { n: "payer", l: zahlung ? "Wer zahlt zurück?" : "Wer hat bezahlt?", t: "wahl", o: [[ich(), "Ich"], [partner().uid, partner().name]] },
      { n: "amount", l: zahlung ? "Betrag" : "Ganzer Betrag", t: "geld", p: true, h: true, ph: "0,00" },
      { n: "date", l: "Datum", t: "date", p: true, h: true },
      ...(zahlung ? [] : [
        { n: "split", l: "Wie teilt ihr?", t: "wahl", o: [["halb", "Halbe-halbe"], ["voll", "Ganz"], ["eigen", "Eigener Anteil"]],
          of: (w) => ["Halbe-halbe", w.payer === ich() ? `${partner().name} zahlt alles` : "Ich zahle alles", "Eigener Anteil"] },
        { n: "own", l: "Anteil", t: "geld", wenn: (w) => w.split === "eigen", lf: (w) => (w.payer === ich() ? `Anteil von ${partner().name}` : "Mein Anteil"), ph: "0,00" },
        { n: "currency", l: "Währung", t: "select", o: WAEHRUNGEN, h: true },
        { n: "rate", l: "Kurs: 1 € ergibt", t: "geld", h: true, wenn: (w) => w.currency !== "EUR", ph: "z. B. 49,20" }]),
      ...(S.ledgers.length ? [{ n: "ledgerId", l: "Kasse", t: "select", o: S.ledgers.map((k) => [k.id, k.title]) }] : []),
    ],
    live(w) {
      const r = rechne(w);
      if (r.fehler) return "";
      return zahlung ? `${wer(w.payer)}${w.payer === ich() ? " zahle " : " zahlt "}${euro(r.owed)} zurück.` : `${schuldet(w.payer, r.owed)}.`;
    },
    speichern(w) {
      const r = rechne(w);
      if (r.fehler) return r.fehler;
      const ledgerId = w.ledgerId || neueId();
      if (!w.ledgerId) speichere("ledgers", ledgerId, { title: "Alltag", tripId: "" }, true);
      const daten = {
        kind: zahlung ? "zahlung" : "ausgabe", title: zahlung ? "Rückzahlung" : w.title, date: w.date, payer: w.payer, ledgerId,
        amount: r.cents, own: r.eigenerCents, currency: w.currency || "EUR", rate: r.kurs, split: zahlung ? "voll" : w.split, owed: r.owed,
      };
      speichere("expenses", p.id || neueId(), daten, neu);
      const bekommt = w.payer === ich() ? name(ich()) : partner().name;
      melde(zahlung ? `Rückzahlung: ${euro(r.owed)}` : `${neu ? "Neue Ausgabe" : "Ausgabe geändert"}: ${w.title}`,
        zahlung ? `von ${bekommt}` : `${bekommt} hat bezahlt und bekommt ${euro(r.owed)}`, `#kasse/${ledgerId}`);
      toast(zahlung ? "Rückzahlung gespeichert" : "Ausgabe gespeichert");
      geheZu(`#kasse/${ledgerId}`);
    },
    loeschen: !neu && (() => frage({
      titel: "Eintrag löschen?", text: `„${p.title}“ über ${euro(p.owed)} Anteil. Die Gesamtsumme ändert sich für euch beide.`, knopf: "Löschen",
      ja() { entferne([["expenses", p.id]]); melde(`Eintrag gelöscht: ${p.title}`, `Anteil ${euro(p.owed)}`, `#kasse/${p.ledgerId}`); toast("Eintrag gelöscht"); },
    })),
  });
}
function letzterKurs(w) {
  const p = [...S.expenses].filter((x) => x.currency !== "EUR" && (!w || w === "EUR" || x.currency === w)).sort((a, b) => b.createdAt - a.createdAt)[0];
  return p ? String(p.rate).replace(".", ",") : "";
}

/* ───────── Benachrichtigung aufs Handy des anderen (über ntfy.sh) ───────── */
export function melde(titel, text, ziel) {
  const topic = S.settings.find((s) => s.id === partner().uid)?.ntfyTopic;
  if (!topic) return;
  sende(topic, `${name(ich())}: ${titel}`, text, ziel).catch(() => toast("Gespeichert, aber die Benachrichtigung ging nicht raus.", true));
}
export async function sende(topic, title, message, ziel = "") {
  const r = await fetch("https://ntfy.sh/", {
    method: "POST",
    body: JSON.stringify({ topic, title, message: message || title, click: location.origin + location.pathname + ziel }),
  });
  if (!r.ok) throw new Error(r.status);
}
