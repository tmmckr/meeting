// Reine Rechen- und Hilfsfunktionen (ohne Oberfläche, ohne Datenbank).

/* ───────── Geld: immer in ganzen Cent rechnen ───────── */

// "1.234,50" / "12,5" / "12.50" / "1.250" → Zahl, sonst null
export function parseZahl(text) {
  let s = String(text ?? "").replace(/[\s€₺$£]/g, "");
  if (s.includes(",")) {
    if (!/^(\d+|\d{1,3}(\.\d{3})+),\d*$/.test(s)) return null;
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  if (!/^\d+(\.\d*)?$/.test(s)) return null;
  return Number(s);
}
export const parseCents = (text) => {
  const n = parseZahl(text);
  return n === null ? null : Math.round(n * 100 + 1e-6);
};
export const euro = (cents) =>
  (cents / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
export const betrag = (cents, waehrung = "EUR") =>
  (cents / 100).toLocaleString("de-DE", { style: "currency", currency: waehrung });
export const centsAlsText = (cents) =>
  (cents / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, useGrouping: false });

// kurs = wie viel Fremdwährung bekommt man für 1 €
export const inEuro = (cents, waehrung, kurs) =>
  waehrung === "EUR" ? cents : Math.round(cents / kurs);

// Wie viel schuldet der jeweils andere dem, der bezahlt hat? (in Euro-Cent)
export function anteil({ teilung, cents, eigenerCents, waehrung, kurs }) {
  const basis = teilung === "voll" ? cents : teilung === "eigen" ? eigenerCents : cents / 2;
  return Math.round(waehrung === "EUR" ? basis : basis / kurs);
}

// Saldo aus Sicht von `ich`: positiv = ich bekomme Geld, negativ = ich schulde
export const saldo = (posten, ich) =>
  posten.reduce((s, p) => s + (p.payer === ich ? p.owed : -p.owed), 0);

/* ───────── Datum: überall als Text "JJJJ-MM-TT" ───────── */

const zwei = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
export const heute = () => iso(new Date());
export const alsDatum = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const plusTage = (s, n) => { const d = alsDatum(s); d.setDate(d.getDate() + n); return iso(d); };
export const tageBis = (s, von = heute()) => Math.round((alsDatum(s) - alsDatum(von)) / 864e5);
export const datum = (s, opt = { weekday: "short", day: "numeric", month: "short" }) =>
  s ? alsDatum(s).toLocaleDateString("de-DE", opt) : "";
export const datumLang = (s) => datum(s, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const zeitraum = (a, b) =>
  !b || a === b ? datumLang(a)
    : `${datum(a, a.slice(0, 4) === b.slice(0, 4) ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" })} bis ${datum(b, { day: "numeric", month: "short", year: "numeric" })}`;
export function countdown(s) {
  const t = tageBis(s);
  if (t === 0) return "Heute";
  if (t === 1) return "Morgen";
  if (t === 2) return "Übermorgen";
  if (t < 0) return t === -1 ? "Gestern" : `Vor ${-t} Tagen`;
  return `In ${t} Tagen`;
}
export const klein = (t) => t[0].toLowerCase() + t.slice(1);
// Termin vorbei? (mit Uhrzeit: 3 Stunden nach Beginn, sonst am nächsten Tag)
export function istVorbei(e, jetzt = new Date()) {
  const d = alsDatum(e.date);
  if (e.time) { const [h, m] = e.time.split(":").map(Number); d.setHours(h + 3, m); }
  else d.setDate(d.getDate() + 1);
  return d <= jetzt;
}
export const sortKey = (e) => `${e.date || "9999"} ${e.time || e.dep || "00:00"}`;

// Kalenderraster: immer volle Wochen, Montag zuerst
export function monatsRaster(jahr, monat) {
  const erster = new Date(jahr, monat, 1);
  const start = new Date(jahr, monat, 1 - ((erster.getDay() + 6) % 7));
  const tage = [];
  do {
    for (let i = 0; i < 7; i++) { tage.push(iso(start)); start.setDate(start.getDate() + 1); }
  } while (start.getMonth() === monat && start.getFullYear() === jahr);
  return tage;
}

/* ───────── Kalenderdatei (.ics) für den iPhone-Kalender ───────── */

const icsText = (s) => String(s).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
// Zeilen dürfen höchstens 75 Byte lang sein
function falten(zeile) {
  const enc = new TextEncoder(); let out = "", len = 0;
  for (const z of zeile) {
    const b = enc.encode(z).length;
    if (len + b > 74) { out += "\r\n "; len = 1; }
    out += z; len += b;
  }
  return out;
}
export function ics({ id, titel, date, time, endDate, ort, notiz }) {
  const tag = (s) => s.replace(/-/g, "");
  const z = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Meeting//DE", "BEGIN:VEVENT",
    `UID:${id}@meeting-app`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`];
  if (time) {
    const s = alsDatum(date), [h, m] = time.split(":").map(Number); s.setHours(h, m);
    const e = new Date(s.getTime() + 2 * 36e5);
    const f = (d) => `${tag(iso(d))}T${zwei(d.getHours())}${zwei(d.getMinutes())}00`;
    z.push(`DTSTART:${f(s)}`, `DTEND:${f(e)}`);
  } else {
    z.push(`DTSTART;VALUE=DATE:${tag(date)}`, `DTEND;VALUE=DATE:${tag(plusTage(endDate || date, 1))}`);
  }
  z.push(`SUMMARY:${icsText(titel)}`);
  if (ort) z.push(`LOCATION:${icsText(ort)}`);
  if (notiz) z.push(`DESCRIPTION:${icsText(notiz)}`);
  if (time) z.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(titel)}`, "TRIGGER:-PT2H", "END:VALARM");
  z.push("END:VEVENT", "END:VCALENDAR");
  return z.map(falten).join("\r\n") + "\r\n";
}
