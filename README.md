# GMCI_Weathermaxing
Dieses Repo ist für das Gruppenprojekt der Gruppe 1 im Modul GMCI WISE 2026/2027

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
├── style.css
├── img/               ← Ablage Ort für Fotos
└── js/
    ├── api.js          ← gemeinsam: Open-Meteo- und Geocoding-Abfragen
    ├── ort.js          ← gemeinsam: gewählte Stadt speichern und lesen
    ├── index.js        ← Startseite: Stadt suchen, Standort speichern lassen Standort-Button
    ├── hauptseite.js   ← Übersicht: aktuelle Werte, Banner für Wetterfühlige
    ├── sunmaxing.js    ← Eingaben lesen, Gains berechnen, anzeigen
    ├── rainmaxing.js   ← Regen und Wind am aktuellen Ort und co
    └── airmaxing.js    ← Luftqualität
    ```