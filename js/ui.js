// Kleine Helfer für HTML, Formulare und Hinweise.
import { icon } from "./icons.js";

/* html`…` maskiert alle eingesetzten Werte automatisch (Schutz vor kaputtem HTML). */
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const zuText = (v) =>
  v === null || v === undefined || v === false ? ""
    : Array.isArray(v) ? v.map(zuText).join("")
      : v instanceof Html ? v.s : esc(v);
export const html = (teile, ...werte) =>
  new Html(teile.reduce((s, t, i) => s + t + (i < werte.length ? zuText(werte[i]) : ""), ""));
export const ic = (name) => new Html(icon(name));

export const sichereUrl = (u) => {
  if (!u) return "";
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
};

let toastTimer;
const toastEl = document.getElementById("toast");
document.getElementById("dialog").addEventListener("close", () => document.body.append(toastEl));
export function toast(text, fehler = false) {
  const el = toastEl;
  el.textContent = text;
  el.className = fehler ? "an fehler" : "an";
  // Offene Dialoge liegen über allem – der Hinweis muss mit hinein, sonst ist er verdeckt
  (document.querySelector("dialog[open]") || document.body).append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ""; }, fehler ? 7000 : 3000);
}

/* ───────── Formulare ─────────
   felder: [{ n: Name, l: Beschriftung, t: Typ, o: Optionen, p: Pflicht, h: halbe Breite, ph: Beispiel, wenn: f(werte) }] */
function feld(f, w) {
  const v = w[f.n] ?? f.d ?? "";
  const id = `f-${f.n}`;
  const kl = `feld${f.h ? " halb" : ""}`;
  const pflicht = f.p ? new Html("required") : "";
  if (f.t === "wahl") return html`
    <fieldset class="${kl} wahl" data-feld="${f.n}"><legend>${f.l}</legend><div>
      ${f.o.map(([wert, text, sym]) => html`<label><input type="radio" name="${f.n}" value="${wert}" ${wert === v ? new Html("checked") : ""}><span>${sym && ic(sym)}${text}</span></label>`)}
    </div></fieldset>`;
  if (f.t === "select") return html`
    <div class="${kl}" data-feld="${f.n}"><label for="${id}">${f.l}</label>
      <select id="${id}" name="${f.n}">${f.o.map(([wert, text]) => html`<option value="${wert}" ${wert === v ? new Html("selected") : ""}>${text}</option>`)}</select></div>`;
  if (f.t === "textarea") return html`
    <div class="${kl}" data-feld="${f.n}"><label for="${id}">${f.l}</label><textarea id="${id}" name="${f.n}" rows="3" placeholder="${f.ph || ""}">${v}</textarea></div>`;
  return html`
    <div class="${kl}" data-feld="${f.n}"><label for="${id}">${f.l}</label>
      <input id="${id}" name="${f.n}" type="${f.t === "geld" ? "text" : f.t || "text"}" ${f.t === "geld" ? new Html('inputmode="decimal"') : ""} value="${v}" placeholder="${f.ph || ""}" autocomplete="off" ${pflicht}></div>`;
}

const dlg = () => document.getElementById("dialog");
export const schliessen = () => dlg().close();

/* speichern(werte) gibt einen Fehlertext zurück oder nichts, wenn alles geklappt hat */
export function formular({ titel, felder, werte = {}, knopf = "Speichern", speichern, live, loeschen }) {
  const d = dlg();
  d.innerHTML = html`
    <form novalidate>
      <header><h2 id="dialog-titel">${titel}</h2><button type="button" class="rund" data-zu aria-label="Schließen">${ic("x")}</button></header>
      <div class="felder">${felder.map((f) => feld(f, werte))}</div>
      <p class="live" aria-live="polite" hidden></p>
      <p class="formfehler" role="alert" hidden></p>
      <footer>${loeschen && html`<button type="button" class="btn leise rot" data-weg>${ic("del")}Löschen</button>`}
        <button class="btn voll">${knopf}</button></footer>
    </form>`;
  const form = d.querySelector("form");
  const lesen = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
  const aktualisieren = () => {
    const w = lesen();
    felder.forEach((f) => {
      if (f.wenn) form.querySelector(`[data-feld="${f.n}"]`).hidden = !f.wenn(w);
      if (typeof f.lf === "function") form.querySelector(`[data-feld="${f.n}"] label`).textContent = f.lf(w);
      if (typeof f.of === "function") f.of(w).forEach((t, i) => {
        form.querySelectorAll(`[data-feld="${f.n}"] span`)[i].textContent = t;
      });
    });
    if (live) { const t = live(w), p = form.querySelector(".live"); p.textContent = t || ""; p.hidden = !t; }
  };
  const fehler = (t) => { const p = form.querySelector(".formfehler"); p.textContent = t; p.hidden = !t; };
  form.addEventListener("input", () => { fehler(""); aktualisieren(); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const w = lesen();
    const leer = felder.find((f) => f.p && !w[f.n] && (!f.wenn || f.wenn(w)));
    if (leer) { fehler(`Bitte „${leer.l}“ ausfüllen.`); form.elements[leer.n].focus?.(); return; }
    const t = speichern(w);
    if (t) return fehler(t);
    d.close();
  });
  d.querySelector("[data-zu]").onclick = () => d.close();
  if (loeschen) d.querySelector("[data-weg]").onclick = () => { d.close(); loeschen(); };
  aktualisieren();
  d.showModal();
  d.querySelector(".felder").scrollTop = 0;
}

export function frage({ titel, text, knopf, ja }) {
  const d = dlg();
  d.innerHTML = html`
    <form method="dialog" class="frage"><h2 id="dialog-titel">${titel}</h2><p>${text}</p>
      <footer><button class="btn leise" value="nein">Abbrechen</button><button class="btn rotvoll" value="ja" data-ja>${knopf}</button></footer></form>`;
  d.querySelector("[data-ja]").onclick = ja;
  d.showModal();
}
