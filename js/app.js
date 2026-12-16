// Oberfläche: Seiten, Navigation, Klicks.
import { ladeStore, istDemo, neueId } from "./store.js";
import { html, ic, toast, sichereUrl } from "./ui.js";
import {
  euro, betrag, inEuro, saldo, heute, datum, datumLang, zeitraum, countdown, klein, istVorbei, sortKey, monatsRaster, alsDatum, tageBis, ics,
} from "./logic.js";
import { ARTEN, TEILE, meetingForm, reiseForm, teilForm, kasseForm, ausgabeForm, sende } from "./forms.js";

/* ───────── Zustand ───────── */
export const S = { user: undefined, events: [], trips: [], tripItems: [], ledgers: [], expenses: [], settings: [] };
const geladen = new Set();
const jetzt = new Date();
const ansicht = { jahr: jetzt.getFullYear(), monat: jetzt.getMonth(), tag: null, suche: "" };
let store;

export const ich = () => S.user;
export const partner = () => store.members.find((m) => m.uid !== S.user);
export const name = (uid) => store.members.find((m) => m.uid === uid)?.name || "?";
export const speichere = (s, id, daten, neu) => store.save(s, id, {
  ...daten, ...(neu ? { createdBy: ich(), createdAt: Date.now() } : { updatedBy: ich(), updatedAt: Date.now() }),
});
export const entferne = (liste, aenderungen) => store.remove(liste, aenderungen);
export const geheZu = (h) => { if (location.hash === h) zeichne(); else location.hash = h; };
export const saldoVon = (id) => saldo(S.expenses.filter((p) => p.ledgerId === id), ich());
const finde = (s, id) => S[s].find((x) => x.id === id);

/* Was hat der andere seit meinem letzten Besuch eingetragen? */
let zuletztDa = 0;
try { zuletztDa = Number(localStorage.getItem("meeting-zuletzt")) || 0; } catch { /* egal */ }
const merkeBesuch = () => { try { localStorage.setItem("meeting-zuletzt", Date.now()); } catch { /* egal */ } };
const neuVon = (x) => x.createdBy !== ich() && x.createdAt > zuletztDa && html`<span class="neu">Neu</span>`;

/* ───────── Bausteine ───────── */
const person = (uid) => html`<span class="person p${store.members.findIndex((m) => m.uid === uid)}" title="${name(uid)}">${name(uid)[0]}</span>`;
const ort = (e) => [e.address, e.city].filter(Boolean).join(", ");
const karte = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const reserviert = (e) => e.reserved === "ja" ? html`<span class="status ja">${ic("ok")}Reserviert${e.reservedName && ` auf ${e.reservedName}`}</span>`
  : e.reserved === "nein" ? html`<span class="status nein">${ic("offen")}Noch nicht reserviert</span>` : "";
const leer = (text, akt, knopf) => html`<div class="leer"><p>${text}</p>${knopf && html`<button class="btn voll" data-a="${akt}">${ic("plus")}${knopf}</button>`}</div>`;
const meetingZeile = (e) => html`
  <a class="zeile" href="#meeting/${e.id}">
    <span class="kachel t-${e.type}">${ic(e.type)}</span>
    <span class="mitte"><strong>${e.title}${neuVon(e)}</strong><small>${datum(e.date)}${e.time && `, ${e.time} Uhr`}${e.city && `, ${e.city}`}</small></span>
    ${!istVorbei(e) && e.reserved === "nein" && html`<span class="status nein" title="Noch nicht reserviert">${ic("offen")}<i>offen</i></span>`}
  </a>`;
const saldoText = (s) => s === 0 ? "Ihr seid quitt" : s > 0 ? `${partner().name} schuldet dir` : `Du schuldest ${partner().name}`;
const seitenkopf = (titel, zurueck, aktionen) => html`
  <div class="kopf">${zurueck && html`<a class="rund" href="${zurueck}" aria-label="Zurück">${ic("links")}</a>`}<h1>${titel}</h1>${aktionen}</div>`;
const editKnopf = (a, id, was) => html`<button class="rund" data-a="${a}" data-id="${id}" aria-label="${was} bearbeiten">${ic("edit")}</button>`;

/* ───────── Seiten ───────── */
function start() {
  const kommend = S.events.filter((e) => !istVorbei(e)).sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const [naechstes, ...danach] = kommend;
  const reise = S.trips.filter((r) => r.end >= heute()).sort((a, b) => a.start.localeCompare(b.start))[0];
  const vorbei = S.events.filter((e) => istVorbei(e)).sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  const jahr = heute().slice(0, 4), anzahl = vorbei.filter((e) => e.date.startsWith(jahr)).length;
  const s = saldo(S.expenses, ich());
  return html`
    <section class="buehne">
      ${naechstes ? html`
        <p class="wann">${countdown(naechstes.date)}${naechstes.time && ` um ${naechstes.time}`}</p>
        <h1><a href="#meeting/${naechstes.id}">${naechstes.title}</a></h1>
        <p class="wo">${datumLang(naechstes.date)}${ort(naechstes) && html`<br>${ort(naechstes)}`}</p>
        ${reserviert(naechstes)}
        <div class="knoepfe">
          ${ort(naechstes) && html`<a class="btn hell" href="${karte(`${naechstes.title}, ${ort(naechstes)}`)}" target="_blank" rel="noopener">${ic("ort")}Route</a>`}
          <button class="btn hell" data-a="ics-meeting" data-id="${naechstes.id}">${ic("kalplus")}In Kalender</button>
        </div>` : html`
        <p class="wann">Kein Meeting geplant</p>
        <h1>Wo geht ihr als Nächstes essen?</h1>
        ${vorbei[0] && html`<p class="wo">Zuletzt: ${vorbei[0].title}, ${klein(countdown(vorbei[0].date))}</p>`}
        <div class="knoepfe"><button class="btn hell" data-a="meeting-neu">${ic("plus")}Meeting eintragen</button></div>`}
    </section>
    <div class="spalten">
      <section><h2>Danach</h2>
        ${danach.length ? html`<div class="liste">${danach.slice(0, 4).map(meetingZeile)}</div>` : html`<p class="ruhig">Noch nichts weiter geplant.</p>`}
        <p class="ruhig">${anzahl === 1 ? "Ein Meeting" : `${anzahl} Meetings`} hattet ihr ${jahr} schon. <a href="#kalender">Zum Kalender</a></p>
      </section>
      <section><h2>Kasse</h2>
        <a class="kassenstand ${s > 0 ? "plus" : s < 0 ? "minus" : ""}" href="#kasse"><span>${saldoText(s)}</span>${s !== 0 && html`<b>${euro(Math.abs(s))}</b>`}</a>
        ${reise && html`<h2>${reise.start <= heute() ? "Gerade unterwegs" : "Nächste Reise"}</h2>${reiseKarte(reise)}`}
      </section>
    </div>`;
}

function kalender() {
  const { jahr, monat, tag } = ansicht;
  const proTag = {};
  S.events.forEach((e) => (proTag[e.date] ||= []).push(e));
  const inReise = (t) => S.trips.filter((r) => r.start <= t && t <= r.end);
  const tagesListe = tag && [...(proTag[tag] || [])].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  return html`
    ${seitenkopf("Kalender")}
    <div class="spalten kal">
      <section>
        <div class="monat"><button class="rund" data-a="monat" data-n="-1" aria-label="Voriger Monat">${ic("links")}</button>
          <h2>${new Date(jahr, monat, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" })}</h2>
          <button class="rund" data-a="monat" data-n="1" aria-label="Nächster Monat">${ic("rechts")}</button></div>
        <div class="raster wt" aria-hidden="true">${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d) => html`<span>${d}</span>`)}</div>
        <div class="raster">${monatsRaster(jahr, monat).map((t) => {
    const ev = proTag[t] || [], rs = inReise(t), r = rs[0];
    const kl = [alsDatum(t).getMonth() !== monat && "fremd", t === heute() && "heute", t === tag && "gewaehlt", r && "reise",
      rs.some((x) => x.start === t) && "rstart", rs.some((x) => x.end === t) && "rende"].filter(Boolean).join(" ");
    return html`<button class="tag ${kl}" data-a="tag" data-t="${t}" aria-pressed="${t === tag}" aria-label="${datumLang(t)}${ev.length ? `, ${ev.map((e) => e.title).join(", ")}` : ""}${rs.length ? `, Reise ${rs.map((x) => x.title).join(", ")}` : ""}"><b>${alsDatum(t).getDate()}</b><span>${ev.slice(0, 3).map((e) => html`<i class="t-${e.type}">${ic(e.type)}</i>`)}</span></button>`;
  })}</div>
        ${tag ? html`<div class="tagesbox"><h3>${datumLang(tag)}</h3>
            ${inReise(tag).map((r) => html`<a class="zeile" href="#reise/${r.id}"><span class="kachel t-reise">${ic("reisen")}</span><span class="mitte"><strong>${r.title}</strong><small>${zeitraum(r.start, r.end)}</small></span></a>`)}
            ${tagesListe.map(meetingZeile)}
            <button class="btn leise" data-a="meeting-neu" data-t="${tag}">${ic("plus")}An diesem Tag eintragen</button></div>` : ""}
      </section>
      <section>
        <h2>Geplant</h2>${listeGeplant()}
        <h2>Protokoll</h2>
        <label class="suche">${ic("suche")}<input type="search" id="suche" placeholder="Wo waren wir schon?" aria-label="Vergangene Meetings durchsuchen" value="${ansicht.suche}"></label>
        <div id="protokoll">${protokoll()}</div>
      </section>
    </div>`;
}
const listeGeplant = () => {
  const l = S.events.filter((e) => !istVorbei(e)).sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  return l.length ? html`<div class="liste">${l.map(meetingZeile)}</div>` : leer("Noch kein Meeting geplant.", "meeting-neu", "Meeting eintragen");
};
function protokoll() {
  const q = ansicht.suche.toLowerCase();
  const alle = S.events.filter((e) => istVorbei(e));
  const l = alle.filter((e) => [e.title, e.city, e.notes, ARTEN[e.type]].join(" ").toLowerCase().includes(q)).sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  return l.length ? html`<div class="liste">${l.map(meetingZeile)}</div>`
    : html`<p class="ruhig">${alle.length ? "Dazu gibt es keinen Eintrag." : "Vergangene Meetings landen automatisch hier."}</p>`;
}

function meeting(id) {
  const e = finde("events", id);
  if (!e) return fehlt("Dieses Meeting", "#kalender");
  const r = finde("trips", e.tripId), url = sichereUrl(e.link);
  return html`
    ${seitenkopf(e.title, "#kalender", editKnopf("meeting-edit", id, "Meeting"))}
    <div class="detail">
      <p class="gross">${countdown(e.date)}</p>
      <dl>
        <dt>${ic(e.type)}Was</dt><dd>${ARTEN[e.type]}</dd>
        <dt>${ic("uhr")}Wann</dt><dd>${datumLang(e.date)}${e.time && html`<br>${e.time} Uhr`}</dd>
        ${ort(e) && html`<dt>${ic("ort")}Wo</dt><dd>${ort(e)}</dd>`}
        ${e.reserved !== "unnoetig" && html`<dt>${ic("ok")}Tisch/Platz</dt><dd>${reserviert(e)}
          ${e.reserved === "nein" && !istVorbei(e) && html`<br><button class="btn leise" data-a="reserviert" data-id="${id}">Als reserviert markieren</button>`}</dd>`}
        ${r && html`<dt>${ic("reisen")}Reise</dt><dd><a href="#reise/${r.id}">${r.title}</a></dd>`}
        ${url && html`<dt>${ic("link")}Link</dt><dd><a href="${url}" target="_blank" rel="noopener">${new URL(url).hostname}</a></dd>`}
        ${e.notes && html`<dt>${ic("notiz")}Notiz</dt><dd class="notiz">${e.notes}</dd>`}
      </dl>
      <div class="knoepfe">
        ${!istVorbei(e) && html`<button class="btn voll" data-a="ics-meeting" data-id="${id}">${ic("kalplus")}In iPhone-Kalender</button>`}
        ${ort(e) && html`<a class="btn leise" href="${karte(`${e.title}, ${ort(e)}`)}" target="_blank" rel="noopener">${ic("ort")}Route</a>`}
        <button class="btn ${istVorbei(e) ? "voll" : "leise"}" data-a="rechnung" data-id="${id}">${ic("kasse")}Rechnung eintragen</button>
      </div>
      <p class="ruhig">${person(e.createdBy)} eingetragen von ${name(e.createdBy)}</p>
    </div>`;
}

const reiseKarte = (r) => {
  const t = tageBis(r.end, r.start) + 1;
  return html`<a class="reisekarte" href="#reise/${r.id}"><span class="mitte"><strong>${r.title}${neuVon(r)}</strong><small>${zeitraum(r.start, r.end)}</small></span>
    <span class="dauer">${r.start > heute() ? countdown(r.start) : t === 1 ? "1 Tag" : `${t} Tage`}</span></a>`;
};
function reisen() {
  const kommt = S.trips.filter((r) => r.end >= heute()).sort((a, b) => a.start.localeCompare(b.start));
  const war = S.trips.filter((r) => r.end < heute()).sort((a, b) => b.start.localeCompare(a.start));
  return html`${seitenkopf("Reisen", "", html`<button class="btn voll" data-a="reise-neu">${ic("plus")}Reise anlegen</button>`)}
    <div class="schmal">
    ${!S.trips.length && leer("Lege eine Reise an und sammelt dort Flüge, Bahn, Unterkunft und Programm.")}
    ${kommt.length > 0 && html`<h2>Geplant</h2><div class="stapel">${kommt.map(reiseKarte)}</div>`}
    ${war.length > 0 && html`<h2>Da wart ihr schon</h2><div class="stapel war">${war.map(reiseKarte)}</div>`}</div>`;
}

const RICHT = { flug: { hin: "Hinflug", rueck: "Rückflug", weiter: "Weiterflug" }, sonst: { hin: "Hinfahrt", rueck: "Rückfahrt", weiter: "Vor Ort" } };
const werte = (paare) => {
  const p = paare.filter(([, v]) => v);
  return p.length > 0 && html`<dl class="werte">${p.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;
};
function ticket(i) {
  const url = sichereUrl(i.link);
  const fuss = html`${i.notes && html`<p class="notiz">${i.notes}</p>`}${url && html`<a href="${url}" target="_blank" rel="noopener">Buchung öffnen</a>`}`;
  if (i.kind === "hotel") return html`
    <article class="ticket hotel"><header>${ic("hotel")}<span>${i.hotelType === "Andere" ? "Unterkunft" : i.hotelType}</span>${editKnopf("teil-edit", i.id, "Unterkunft")}</header>
      <h3>${i.name}</h3>${i.address && html`<p><a href="${karte(`${i.name}, ${i.address}`)}" target="_blank" rel="noopener">${i.address}</a></p>`}
      ${werte([["Check-in", `${datum(i.date)}${i.time ? `, ab ${i.time}` : ""}`], ["Check-out", `${datum(i.endDate)}${i.endTime ? `, bis ${i.endTime}` : ""}`], ["Buchung", i.booking]])}${fuss}</article>`;
  const plus = i.arrDate && i.arrDate > i.date ? tageBis(i.arrDate, i.date) : 0;
  return html`
    <article class="ticket ${i.kind}"><header>${ic(i.kind)}<span>${(RICHT[i.kind] || RICHT.sonst)[i.direction]}${i.number && ` mit ${i.number}`}</span>${editKnopf("teil-edit", i.id, TEILE[i.kind].titel)}</header>
      <div class="strecke ${Math.max(i.from.length, i.to.length) > 4 ? "lang" : ""}"><div><b>${i.from}</b><span>${i.dep || "Zeit offen"}</span></div><i aria-hidden="true"></i><div><b>${i.to}</b><span>${i.arr || (i.dep ? "Ankunft offen" : "")}${plus > 0 && ` (+${plus} Tag${plus > 1 ? "e" : ""})`}</span></div></div>
      ${werte([["Terminal", i.terminal], ["Gate", i.gate], ["Gleis", i.platform], [i.kind === "bahn" ? "Wagen, Platz" : "Sitze", i.seat], ["Buchung", i.booking]])}
      ${i.changes && html`<p class="notiz">${i.changes}</p>`}${fuss}</article>`;
}
function reise(id) {
  const r = finde("trips", id);
  if (!r) return fehlt("Diese Reise", "#reisen");
  const alles = [...S.tripItems.filter((i) => i.tripId === id), ...S.events.filter((e) => e.tripId === id).map((e) => ({ ...e, istMeeting: true }))]
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const tage = [...new Set(alles.map((x) => x.date))];
  const kasse = S.ledgers.find((k) => k.tripId === id), s = kasse ? saldoVon(kasse.id) : 0;
  return html`
    ${seitenkopf(r.title, "#reisen", editKnopf("reise-edit", id, "Reise"))}
    <p class="unter">${zeitraum(r.start, r.end)}${r.start > heute() && `, ${klein(countdown(r.start))}`}</p>
    <div class="hinzu" role="group" aria-label="Zur Reise hinzufügen">
      ${["flug", "bahn", "auto", "hotel"].map((k) => html`<button class="btn leise" data-a="teil-neu" data-k="${k}" data-id="${id}">${ic(k)}${TEILE[k].titel}</button>`)}
      <button class="btn leise" data-a="meeting-neu" data-t="${r.start}" data-r="${id}">${ic("essen")}Programm</button>
    </div>
    <div class="spalten">
      <section class="ablauf">${tage.length ? tage.map((t) => html`<h2>${datum(t, { weekday: "long", day: "numeric", month: "long" })}</h2>
        <div class="stapel">${alles.filter((x) => x.date === t).map((x) => x.istMeeting ? html`<div class="liste">${meetingZeile(x)}</div>` : ticket(x))}</div>`)
    : html`<p class="ruhig">Noch leer. Trag oben zuerst Anreise und Unterkunft ein.</p>`}</section>
      <section><h2>Kasse</h2>
        ${kasse ? html`<a class="kassenstand ${s > 0 ? "plus" : s < 0 ? "minus" : ""}" href="#kasse/${kasse.id}"><span>${saldoText(s)}</span>${s !== 0 && html`<b>${euro(Math.abs(s))}</b>`}</a>`
    : html`<button class="btn leise" data-a="kasse-fuer-reise" data-id="${id}">${ic("plus")}Kasse für diese Reise anlegen</button>`}
        ${r.notes && html`<h2>Notiz</h2><p class="notiz">${r.notes}</p>`}
        <p><button class="btn leise" data-a="ics-reise" data-id="${id}">${ic("kalplus")}Reise in iPhone-Kalender</button></p>
      </section>
    </div>`;
}

function kassen() {
  const s = saldo(S.expenses, ich());
  return html`${seitenkopf("Kasse", "", html`<button class="btn voll" data-a="kasse-neu">${ic("plus")}Kasse anlegen</button>`)}
    <div class="schmal">
    ${S.ledgers.length ? html`
      <div class="liste">${[...S.ledgers].sort((a, b) => b.createdAt - a.createdAt).map((k) => {
    const x = saldoVon(k.id);
    return html`<a class="zeile" href="#kasse/${k.id}"><span class="mitte"><strong>${k.title}</strong><small>${x ? saldoText(x) : "Ausgeglichen"}</small></span><b class="geld ${x > 0 ? "plus" : x < 0 ? "minus" : ""}">${euro(Math.abs(x))}</b></a>`;
  })}</div>
      <div class="gesamt"><span>Alles zusammen<br><small>${saldoText(s)}</small></span><b class="geld ${s > 0 ? "plus" : s < 0 ? "minus" : ""}">${euro(Math.abs(s))}</b></div>`
    : leer("Lege für jeden Urlaub oder für den Alltag eine eigene Kasse an.")}</div>`;
}
function kasse(id) {
  const k = finde("ledgers", id);
  if (!k) return fehlt("Diese Kasse", "#kasse");
  const posten = S.expenses.filter((p) => p.ledgerId === id).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
  const s = saldo(posten, ich()), r = finde("trips", k.tripId);
  const ausgaben = posten.filter((p) => p.kind === "ausgabe").reduce((x, p) => x + inEuro(p.amount, p.currency, p.rate), 0);
  return html`
    ${seitenkopf(k.title, "#kasse", editKnopf("kasse-edit", id, "Kasse"))}
    <div class="schmal">
    <div class="bon">
      ${posten.length ? html`<ul>${posten.map((p) => {
    const plus = p.payer === ich();
    return html`<li><button data-a="ausgabe-edit" data-id="${p.id}">${person(p.payer)}<span class="mitte"><strong>${p.title}${neuVon(p)}</strong>
        <small>${datum(p.date, { day: "numeric", month: "short" })}, ${p.kind === "zahlung" ? `${plus ? "du hast" : `${name(p.payer)} hat`} zurückgezahlt` : `${plus ? "du hast" : `${name(p.payer)} hat`} ${betrag(p.amount, p.currency)} bezahlt`}</small></span>
        <b class="geld ${plus ? "plus" : "minus"}">${plus ? "+" : "−"}${euro(p.owed)}</b></button></li>`;
  })}</ul>` : html`<p class="ruhig">Noch keine Ausgaben. Trag ein, wer was bezahlt hat.</p>`}
      <div class="summe"><span>${saldoText(s)}</span><b class="${s > 0 ? "plus" : s < 0 ? "minus" : ""}">${euro(Math.abs(s))}</b></div>
      ${ausgaben > 0 && html`<p class="ruhig">Zusammen ausgegeben: ${euro(ausgaben)}</p>`}
    </div>
    <div class="knoepfe"><button class="btn voll" data-a="ausgabe-neu" data-id="${id}">${ic("plus")}Ausgabe eintragen</button>
      ${s !== 0 && html`<button class="btn leise" data-a="begleichen" data-id="${id}">${ic("zahlung")}Begleichen</button>`}</div>
    ${r && html`<p class="ruhig">Gehört zur Reise <a href="#reise/${r.id}">${r.title}</a></p>`}</div>`;
}

function einstellungen() {
  const meins = S.settings.find((x) => x.id === ich())?.ntfyTopic, seins = S.settings.find((x) => x.id === partner().uid)?.ntfyTopic;
  return html`${seitenkopf("Einstellungen")}
    <div class="schmal detail">
      <h2>Benachrichtigungen aufs Handy</h2>
      ${meins ? html`
        <p>Aktiv. Du wirst benachrichtigt, sobald ${partner().name} etwas einträgt, ändert oder löscht.</p>
        <p>Öffne die App „ntfy“, tippe auf Plus und abonniere dieses Thema:</p>
        <p><code>${meins}</code></p>
        <div class="knoepfe"><button class="btn voll" data-a="kopieren" data-text="${meins}">Thema kopieren</button>
          <button class="btn leise" data-a="ntfy-test">${ic("glocke")}Test senden</button><button class="btn leise rot" data-a="ntfy-aus">Ausschalten</button></div>`
    : html`<p>Installiere die kostenlose App „ntfy“ aus dem App Store und schalte die Benachrichtigungen hier ein. Du bekommst dann ein geheimes Thema, das du in ntfy abonnierst.</p>
        <div class="knoepfe"><button class="btn voll" data-a="ntfy-an">${ic("glocke")}Einschalten</button></div>`}
      <p class="ruhig">${seins ? `${partner().name} bekommt Nachrichten über deine Einträge.` : `${partner().name} hat Benachrichtigungen noch nicht eingeschaltet. Das geht nur auf seinem Handy, in dieser App unter Einstellungen.`}</p>
      <h2>Angemeldet als ${name(ich())}</h2>
      <button class="btn leise" data-a="logout">${ic("raus")}${istDemo ? "Demo zurücksetzen" : "Abmelden"}</button>
    </div>`;
}
const fehlt = (was, z) => html`${seitenkopf("Nicht gefunden", z)}<p class="ruhig">${geladen.size < 6 ? "Wird geladen …" : `${was} gibt es nicht mehr.`}</p>`;

function anmeldung() {
  return html`<main class="login"><h1>Meeting</h1><p>Essen, Kino, Reisen und wer wem noch was schuldet.</p>
    <form id="login"><label for="mail">E-Mail</label><input id="mail" type="email" autocomplete="username" required>
      <label for="pw">Passwort</label><input id="pw" type="password" autocomplete="current-password" required>
      <p class="formfehler" role="alert" hidden></p><button class="btn voll">Anmelden</button>
      <button type="button" class="btn leise" data-a="pw-vergessen">Passwort vergessen</button></form></main>`;
}
function unbekannt() {
  return html`<main class="login"><h1>Fast fertig</h1>
    <p>Dieses Konto steht noch nicht in <code>js/config.js</code>. Trag diese UID dort und in den Firestore-Regeln ein:</p>
    <p><code>${S.user}</code></p><button class="btn voll" data-a="kopieren" data-text="${S.user}">UID kopieren</button><button class="btn leise" data-a="logout">Abmelden</button></main>`;
}

/* ───────── Navigation und Zeichnen ───────── */
const TABS = [["start", "Start"], ["kalender", "Kalender"], ["reisen", "Reisen"], ["kasse", "Kasse"]];
const SEITEN = { start, kalender, meeting, reisen, reise, kasse: (id) => (id ? kasse(id) : kassen()), einstellungen };
const ZU_TAB = { meeting: "kalender", reise: "reisen" };
let letzteRoute = null;

function zeichne() {
  const app = document.getElementById("app");
  if (S.user === undefined) return;
  if (!S.user) { app.innerHTML = anmeldung(); return; }
  if (!store.members.some((m) => m.uid === S.user)) { app.innerHTML = unbekannt(); return; }
  const route = location.hash.slice(1) || "start";
  const [seite, id] = route.split("/");
  const tab = ZU_TAB[seite] || seite;
  const imSuchfeld = document.activeElement?.id === "suche";
  app.innerHTML = html`
    <nav aria-label="Hauptmenü"><a class="marke" href="#start">Meeting</a>
      ${TABS.map(([t, l]) => html`<a href="#${t}" ${t === tab ? html`aria-current="page"` : ""}>${ic(t)}<span>${l}</span></a>`)}
      <button class="plus" data-a="meeting-neu">${ic("plus")}<span>Meeting eintragen</span></button></nav>
    <a class="konto" href="#einstellungen" aria-label="Einstellungen">${person(S.user)}</a>
    <main id="inhalt" tabindex="-1">${istDemo && html`<p class="demo">Demo mit Beispieldaten. Trag deine Firebase-Daten in <code>js/config.js</code> ein, dann seid ihr verbunden.</p>`}
      ${geladen.size < 6 && seite === "start" ? html`<p class="ruhig">Wird geladen …</p>` : (SEITEN[seite] || start)(id)}</main>`;
  if (route !== letzteRoute) { scrollTo(0, 0); if (letzteRoute !== null) document.getElementById("inhalt").focus({ preventScroll: true }); letzteRoute = route; }
  if (imSuchfeld) { const f = document.getElementById("suche"); f?.focus(); f?.setSelectionRange(f.value.length, f.value.length); }
}

function kalenderDatei(daten, dateiname) {
  const url = URL.createObjectURL(new Blob([ics(daten)], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${dateiname.replace(/[^\p{L}\d]+/gu, "-")}.ics` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

const AKTIONEN = {
  "meeting-neu": (d) => meetingForm({ date: d.t || ansicht.tag || heute(), tripId: d.r || "", type: d.r ? "ausflug" : "essen", bleiben: !!d.r }),
  "meeting-edit": (d) => meetingForm(finde("events", d.id)),
  reserviert: (d) => { speichere("events", d.id, { reserved: "ja" }); toast("Als reserviert markiert"); },
  rechnung: (d) => {
    const e = finde("events", d.id), k = e.tripId && S.ledgers.find((x) => x.tripId === e.tripId);
    const alltag = k || S.ledgers.find((x) => !x.tripId);
    ausgabeForm({ title: e.title, date: e.date, ...(alltag && { ledgerId: alltag.id }) });
  },
  "ics-meeting": (d) => { const e = finde("events", d.id); kalenderDatei({ id: e.id, titel: e.title, date: e.date, time: e.time, ort: ort(e), notiz: e.notes }, e.title); },
  "ics-reise": (d) => { const r = finde("trips", d.id); kalenderDatei({ id: r.id, titel: r.title, date: r.start, endDate: r.end, notiz: r.notes }, r.title); },
  monat: (d) => { const m = new Date(ansicht.jahr, ansicht.monat + Number(d.n), 1); ansicht.jahr = m.getFullYear(); ansicht.monat = m.getMonth(); ansicht.tag = null; zeichne(); },
  tag: (d) => { ansicht.tag = ansicht.tag === d.t ? null : d.t; zeichne(); document.querySelector(`[data-t="${d.t}"]`)?.focus({ preventScroll: true }); },
  "reise-neu": () => reiseForm(),
  "reise-edit": (d) => reiseForm(finde("trips", d.id)),
  "teil-neu": (d) => teilForm(d.k, finde("trips", d.id)),
  "teil-edit": (d) => { const i = finde("tripItems", d.id); teilForm(i.kind, finde("trips", i.tripId), i); },
  "kasse-neu": () => kasseForm(),
  "kasse-edit": (d) => kasseForm(finde("ledgers", d.id)),
  "kasse-fuer-reise": (d) => { const r = finde("trips", d.id), id = neueId(); speichere("ledgers", id, { title: r.title, tripId: r.id }, true); geheZu(`#kasse/${id}`); },
  "ausgabe-neu": (d) => ausgabeForm({ ledgerId: d.id }),
  "ausgabe-edit": (d) => ausgabeForm(finde("expenses", d.id)),
  begleichen: (d) => { const s = saldoVon(d.id); ausgabeForm({ kind: "zahlung", ledgerId: d.id, payer: s > 0 ? partner().uid : ich(), amount: Math.abs(s) }); },
  kopieren: (d) => navigator.clipboard.writeText(d.text).then(() => toast("Kopiert"), () => toast("Kopieren ging nicht. Markiere den Text von Hand.", true)),
  "ntfy-an": () => speichere("settings", ich(), { ntfyTopic: `meeting-${neueId()}` }),
  "ntfy-aus": () => { speichere("settings", ich(), { ntfyTopic: "" }); toast("Benachrichtigungen ausgeschaltet"); },
  "ntfy-test": () => sende(S.settings.find((x) => x.id === ich()).ntfyTopic, "Test vom Meeting", "Benachrichtigungen funktionieren.").then(() => toast("Test gesendet"), () => toast("Senden ging nicht. Prüfe deine Internetverbindung.", true)),
  logout: () => store.logout(),
  "pw-vergessen": async () => {
    const mail = document.getElementById("mail").value.trim();
    if (!mail) return toast("Trag zuerst oben deine E-Mail ein.", true);
    try { await store.passwortVergessen(mail); toast("E-Mail zum Zurücksetzen ist unterwegs. Schau auch im Spam nach."); } catch (e) { toast(e.message, true); }
  },
};

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-a]");
  if (el) AKTIONEN[el.dataset.a]?.(el.dataset);
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "suche") { ansicht.suche = ev.target.value; document.getElementById("protokoll").innerHTML = protokoll(); }
});
document.addEventListener("submit", async (ev) => {
  if (ev.target.id !== "login") return;
  ev.preventDefault();
  const p = ev.target.querySelector(".formfehler"), b = ev.target.querySelector(".btn.voll");
  p.hidden = true; b.disabled = true;
  try { await store.login(ev.target.mail.value.trim(), ev.target.pw.value); }
  catch (e) { p.textContent = e.message; p.hidden = false; b.disabled = false; }
});
addEventListener("hashchange", zeichne);
// Beim Weglegen des Handys merken, beim Zurückkommen Countdown und „Neu“ auffrischen
document.addEventListener("visibilitychange", () => { if (document.hidden) merkeBesuch(); else if (S.user) zeichne(); });

let geplant = false;
ladeStore().then((s) => {
  store = s;
  s.start({
    onUser(uid) { S.user = uid; geladen.clear(); zeichne(); },
    onData(sammlung, liste) {
      S[sammlung] = liste; geladen.add(sammlung);
      if (!geplant) { geplant = true; queueMicrotask(() => { geplant = false; zeichne(); }); }
    },
    onError: (t) => toast(t, true),
  });
}).catch((e) => { document.getElementById("app").textContent = `Die App konnte nicht starten: ${e.message}`; });

if ("serviceWorker" in navigator && !istDemo) navigator.serviceWorker.register("sw.js");
