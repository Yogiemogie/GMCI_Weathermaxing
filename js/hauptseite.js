import { holeWetter } from "./api.js";
import { leseOrt, zeigeOrt } from "./ort.js";

const ort = leseOrt();
zeigeOrt();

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