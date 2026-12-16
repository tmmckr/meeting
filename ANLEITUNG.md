# Meeting: Einrichtung

Du brauchst etwa 20 Minuten. Es muss nichts installiert oder gebaut werden: kein npm, nur Dateien.

## 1. Ausprobieren (ohne Firebase)

1. ZIP entpacken und den Ordner `meeting-app` in VS Code öffnen.
2. Die Erweiterung **Live Server** installieren (falls noch nicht da).
3. Rechtsklick auf `index.html`, dann **Open with Live Server**.

Die App startet im Demo-Modus mit Beispieldaten. Klick alles durch. Ein Doppelklick auf `index.html` reicht nicht, der Browser blockiert dann die Module.

## 2. Firebase-Projekt anlegen

1. Auf https://console.firebase.google.com ein neues Projekt anlegen. Nimm nicht das Projekt einer anderen Webapp, sonst überschreibst du dort die Regeln.
2. **Authentication** öffnen, **Anmeldemethode**, **E-Mail/Passwort** aktivieren.
3. **Firestore Database** öffnen, **Datenbank erstellen**: Standard-Edition, Standort in Europa (z. B. `europe-west3`, Frankfurt), **Produktionsmodus**.

## 3. Eure zwei Konten anlegen

1. In **Authentication** unter **Nutzer** auf **Nutzer hinzufügen**: einmal deine E-Mail, einmal die deines Kollegen, jeweils mit einem Startpasswort.
2. In der Liste steht bei jedem eine **Nutzer-UID**. Die brauchst du gleich.

Dein Kollege kann sich später auf der Anmeldeseite über „Passwort vergessen“ ein eigenes Passwort setzen.

## 4. `js/config.js` ausfüllen

1. In Firebase: **Projekteinstellungen** (Zahnrad), ganz unten **Meine Apps**, Symbol `</>`, einen Namen eingeben, registrieren.
2. Die Werte aus `firebaseConfig` nach `js/config.js` kopieren.
3. Darunter bei `MITGLIEDER` beide UIDs eintragen und „Kollege“ durch seinen Namen ersetzen.

Diese Werte dürfen öffentlich auf GitHub stehen. Sie sind keine Passwörter, geschützt werden eure Daten durch die Regeln in Schritt 5.

## 5. Regeln eintragen (wichtig)

1. In `firestore.rules` dieselben beiden UIDs eintragen.
2. Den ganzen Inhalt kopieren, in Firebase unter **Firestore Database**, **Regeln** einfügen (alles Alte ersetzen) und **Veröffentlichen**.

Damit können nur eure zwei Konten lesen und schreiben.

Jetzt die Seite im Live Server neu laden und anmelden. Die Beispieldaten sind weg, ihr startet leer.

## 6. Auf GitHub veröffentlichen

1. Auf GitHub ein neues, leeres Repository anlegen, z. B. `meeting`. Mit einem kostenlosen GitHub-Konto muss es öffentlich sein, damit Pages funktioniert.
2. Im VS-Code-Terminal (im Ordner `meeting-app`), `DEINNAME` ersetzen:

```
git init
git add .
git commit -m "Meeting App"
git branch -M main
git remote add origin https://github.com/DEINNAME/meeting.git
git push -u origin main
```

3. Auf GitHub: **Settings**, **Pages**, Branch `main`, Ordner `/ (root)`, **Save**.
4. Nach ein bis zwei Minuten läuft die App unter `https://DEINNAME.github.io/meeting/`.

## 7. Auf beide iPhones

1. Adresse in **Safari** öffnen, **Teilen**, **Zum Home-Bildschirm**.
2. Über das neue Symbol öffnen und anmelden.

## 8. Benachrichtigungen einschalten

Das macht jeder auf seinem eigenen Handy:

1. Die kostenlose App **ntfy** aus dem App Store laden und Mitteilungen erlauben.
2. In der Meeting-App oben rechts auf den eigenen Buchstaben, **Einschalten**, **Thema kopieren**.
3. In ntfy auf **Plus** tippen, Thema einfügen, abonnieren.
4. Zurück in der Meeting-App **Test senden**.

Ab dann bekommt ihr eine Nachricht, sobald der andere etwas einträgt.

Gut zu wissen: Die Nachrichten (Titel, Datum, Stadt, Beträge) laufen über den Server von ntfy.sh. Wer euer Thema kennt, kann mitlesen, also gebt es nicht weiter. Wenn ihr das nicht wollt, lasst es aus. Der Rest der App funktioniert genauso.

Alternative ohne ntfy: Beim Meeting auf **In iPhone-Kalender** tippen und euren gemeinsamen Kalender auswählen. Dann meldet sich der iPhone-Kalender beim anderen wie bisher.

## Wo finde ich was im Code?

| Ich möchte … | Datei |
| --- | --- |
| Farben ändern | `css/style.css`, ganz oben bei `:root` |
| Neue Meeting-Art (z. B. Sauna) | `ARTEN` in `js/forms.js`, Symbol in `js/icons.js`, Farbe `.t-sauna` in `css/style.css` |
| Formularfelder ändern | `js/forms.js` |
| Seiten und Texte ändern | `js/app.js` |
| Rechenlogik der Kasse | `js/logic.js` |
| Speichern und Laden | `js/store-firebase.js` |

## Wenn etwas nicht klappt

- **„Kein Zugriff“**: UIDs in `firestore.rules` prüfen und Regeln in Firebase noch einmal veröffentlichen.
- **„Fast fertig“ nach der Anmeldung**: Die angezeigte UID fehlt in `js/config.js`.
- **Änderung kommt online nicht an**: Eine bis zwei Minuten nach dem Push warten, App ganz schließen und neu öffnen.
- **GitHub warnt wegen „Google API Key“**: Das ist der Firebase-Schlüssel aus `config.js`. Bei Firebase-Web-Apps ist er öffentlich, die Warnung kannst du schließen.
