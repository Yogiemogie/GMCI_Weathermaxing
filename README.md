# GMCI_Weathermaxing ☀️🌧️🍃

Dieses Repo ist für das Gruppenprojekt der Gruppe 1 („HCI oui oui“) im Modul
Grundlagen der Mensch-Computer-Interaktion (GMCI), WiSe 2026/2027, Leibniz Universität Hannover.

## Ziel des Projekts

Mit Weathermaxxing wollen wir das Wetter als Chance sehen, statt uns nur darüber zu ärgern.
Die Website soll Nutzer\*innen helfen, das Wetter vor Ort bestmöglich auszunutzen, und ihnen
die wichtigsten Infos schnell, übersichtlich und effektiv bereitstellen.

Dafür gibt es drei Bereiche:
- **Sunmaxxing:** Sonne sicher genießen: UV, Vitamin D, beste Zeit zum Rausgehen
- **Rainmaxxing:** gut durch den Regen kommen: Regenvorhersage, Outfit- und Transporttipps, Regenwasser sammeln
- **Airmaxxing:** Luftqualität und Pollen im Blick

Die Wetterdaten kommen von der kostenlosen [Open-Meteo-API](https://open-meteo.com/).

## Voraussetzungen

- Einen **GitHub-Account** (für den Zugriff auf das Repo)
- **Visual Studio Code** mit der Erweiterung **Live Server** (von Ritwick Dey)
- Einen aktuellen **Browser**, z. B. Chrome oder Edge

## Projekt starten

1. Repo klonen:
   ```bash
   git clone https://github.com/Yogiemogie/GMCI_Weathermaxing.git
   ```
2. Den Ordner `GMCI_Weathermaxing` in VS Code öffnen
3. `index.html` öffnen und unten rechts auf **„Go Live“** klicken
4. Die Seite öffnet sich im Browser unter `http://127.0.0.1:5500/index.html`

> ⚠️ Die Seiten **nicht per Doppelklick** öffnen (`file://`). Die JavaScript-Dateien sind
> Module (`type="module"`), und die blockiert der Browser ohne lokalen Server.

## Seiten

| Seite | Datei | Inhalt |
|---|---|---|
| Startseite | `index.html` | Stadt eingeben oder eigenen Standort nutzen, Start |
| Hauptseite | `hauptseite.html` | Übersicht mit Warnbanner und den drei Bereichen |
| Sunmaxxing | `sunmaxing.html` | Hauttyp, Outfit, Zeitraum → Empfehlungen |
| Rainmaxxing | `rainmaxing.html` | Transportmittel, Wasser sparen, Regenvorhersage |
| Airmaxxing | `airmaxing.html` | Luftqualität und Pollen |

## Aufbau

`api.js` und `ort.js` werden von allen Seiten genutzt, die anderen Skripte nur
von ihrer jeweiligen Seite.

```
weathermaxing-repo/
├── index.html
├── hauptseite.html
├── sunmaxing.html
├── rainmaxing.html
├── airmaxing.html
├── style.css           ← gemeinsam, jede Seite hat ihren eigenen Abschnitt
├── img/                ← Ablageort für Fotos
└── js/
    ├── api.js          ← gemeinsam: Open-Meteo- und Geocoding-Abfragen
    ├── ort.js          ← gemeinsam: gewählte Stadt speichern und lesen
    ├── index.js        ← Startseite: Stadt suchen, Standort speichern, Standort-Button
    ├── hauptseite.js   ← Übersicht: aktuelle Werte, Banner für Wetterfühlige
    ├── sunmaxing.js    ← Eingaben lesen, Gains berechnen, anzeigen
    ├── rainmaxing.js   ← Regen und Wind am aktuellen Ort
    └── airmaxing.js    ← Luftqualität und Pollen
```
## Funktionen
Zu Beginn kann der User seine gewünschte Stadt auswählen und bestätigen. Auf der Hauptseite werden ihm erste Informationen wie UV-Index, Temperatur, Regen-/Windereignisse und Luftqualität angezeigt. Auf der Sunmaxing-Seite werden nach Aufenthaltszeitraum, Hauttyp und Kleidungswahl Empfehlungen bezüglich Sonnenstich/Hitzschlag, Vitamin-D-Gains und Aufenthaltsfenster ausgesprochen. Auf der Rainmaxing-Seite werden nach bevorzugtem Transportmittel und Gefäßgröße Empfehlungen bezüglich Outfit, Fortbewegung und Wassersammeln ausgesprochen. Zusätzlich zeigen zwei Diagramme die Wahrscheinlichkeit und Menge des Niederschlags im Tagesverlauf. Auf der Airmaxing-Seite werden nach Allergenen, Aktivität und Zeitraum Empfehlungen bezüglich Luftqualität, Pollenbelastung und dem besten Zeitfenster zum Lüften oder Rausgehen ausgesprochen.