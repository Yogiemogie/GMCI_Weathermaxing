import { sucheStadt } from "./api.js";
import { speichereOrt } from "./ort.js";

// Elemente aus index.html
const eingabe = document.getElementById("stadt-eingabe");
const liste = document.getElementById("treffer-liste");
const startButton = document.getElementById("start-button");
const standortButton = document.getElementById("standort-button");

let ausgewaehlt = null;   // die angeklickte Stadt
let timer;                // damit nicht bei jedem Buchstaben gesucht wird

liste.innerHTML = "";     // Platzhalter aus dem HTML entfernen


// ---------- Anzeige ----------

// Zeigt einen Hinweis statt der Trefferliste
function zeigeMeldung(text) {
    const eintrag = document.createElement("li");
    eintrag.className = "index-treffer-platzhalter";
    eintrag.textContent = text;
    liste.replaceChildren(eintrag);
}

// Macht aus einer Stadt z. B. "Berlin, Land Berlin, Deutschland"
function beschreibe(stadt) {
    return [stadt.name, stadt.region, stadt.land].filter(Boolean).join(", ");
}

// Zeigt die gefundenen Städte an, jede ist anklickbar
function zeigeTreffer(staedte) {
    if (staedte.length === 0) {
        zeigeMeldung("Stadt nicht gefunden. Prüf die Schreibweise.");
        return;
    }

    liste.innerHTML = "";
    for (const stadt of staedte) {
        const eintrag = document.createElement("li");
        eintrag.textContent = beschreibe(stadt);
        eintrag.addEventListener("click", () => {
            ausgewaehlt = stadt;
            eingabe.value = beschreibe(stadt);
            liste.innerHTML = "";
        });
        liste.append(eintrag);
    }
}


// ---------- Aktionen ----------

// Ort merken und zur Hauptseite wechseln
function weiterMit(ort) {
    speichereOrt(ort);
    window.location.href = "hauptseite.html";
}

// Sucht nach dem Text im Eingabefeld und zeigt die Treffer
async function suche() {
    const text = eingabe.value.trim();

    try {
        const staedte = await sucheStadt(text);
        // Nur anzeigen, wenn inzwischen nichts anderes eingegeben wurde
        if (text === eingabe.value.trim()) zeigeTreffer(staedte);
    } catch (fehler) {
        zeigeMeldung("Suche gerade nicht verfügbar. Prüf deine Internetverbindung.");
        console.error(fehler);
    }
}

// START: angeklickte Stadt nehmen, sonst den ersten Treffer
async function start() {
    clearTimeout(timer);

    if (ausgewaehlt) {
        weiterMit(ausgewaehlt);
        return;
    }

    const text = eingabe.value.trim();
    if (text === "") {
        zeigeMeldung("Gib zuerst eine Stadt ein.");
        return;
    }

    try {
        const staedte = await sucheStadt(text);
        if (staedte.length > 0) {
            weiterMit(staedte[0]);
        } else {
            zeigeTreffer(staedte);
        }
    } catch (fehler) {
        zeigeMeldung("Suche gerade nicht verfügbar. Prüf deine Internetverbindung.");
        console.error(fehler);
    }
}


// ---------- Ereignisse ----------

// Beim Tippen: 300 ms warten, dann suchen
eingabe.addEventListener("input", () => {
    ausgewaehlt = null;
    clearTimeout(timer);

    if (eingabe.value.trim().length < 2) {
        liste.innerHTML = "";
        return;
    }
    timer = setTimeout(suche, 300);
});

// Enter im Eingabefeld = START
eingabe.addEventListener("keydown", (ereignis) => {
    if (ereignis.key === "Enter") start();
});

startButton.addEventListener("click", (ereignis) => {
    ereignis.preventDefault();   // der Link soll nicht sofort weiterleiten
    start();
});

// Eigener Standort: der Browser fragt vorher um Erlaubnis
standortButton.addEventListener("click", () => {
    zeigeMeldung("Standort wird gesucht …");

    navigator.geolocation.getCurrentPosition(
        (position) => weiterMit({
            name: "Mein Standort",
            // Auf 2 Nachkommastellen (ca. 1 km) runden, genauer braucht es das Wetter nicht
            lat: Number(position.coords.latitude.toFixed(2)),
            lon: Number(position.coords.longitude.toFixed(2))
        }),
        () => zeigeMeldung("Standort nicht verfügbar. Gib deine Stadt ein."),
        { timeout: 10000 }
    );
});