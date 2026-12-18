import { holeWetter } from "./api.js";

// Vorerst fest Hannover, später kommt der Ort aus ort.js
const ort = { name: "Hannover", lat: 52.37, lon: 9.73 };

// Stadt oben rechts anzeigen
document.getElementById("ort-name").textContent = ort.name;

// Feld für die Sun-Werte
const sunWerte = document.getElementById("sun-werte");
sunWerte.textContent = "Lade Wetter …";

try {
    const daten = await holeWetter(ort.lat, ort.lon, "current=temperature_2m,uv_index");

    const temperatur = Math.round(daten.current.temperature_2m);
    const uv = daten.current.uv_index.toFixed(1);

    sunWerte.textContent = `UV ${uv} · ${temperatur} °C`;
} catch (fehler) {
    sunWerte.textContent = "Wetter gerade nicht verfügbar";
    console.error(fehler);
}