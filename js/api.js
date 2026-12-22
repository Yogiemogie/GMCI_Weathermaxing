// Fragt eine URL ab und gibt die Daten zurück.
// Ohne "export", weil nur diese Datei die Funktion braucht.
async function ladeDaten(url) {
    const antwort = await fetch(url);

    if (!antwort.ok) {
        throw new Error("Daten nicht erreichbar");
    }

    return antwort.json();
}

// Sucht Städte nach Namen und gibt eine Liste mit bis zu 5 Treffern zurück.
// Nichts gefunden = leere Liste.
export async function sucheStadt(name) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=de`;
    const daten = await ladeDaten(url);
    const treffer = daten.results ?? [];

    return treffer.map((stadt) => ({
        name: stadt.name,
        region: stadt.admin1 ?? "",
        land: stadt.country ?? "",
        lat: stadt.latitude,
        lon: stadt.longitude
    }));
}

// Holt Wetterdaten für einen Ort.
// "parameter" sagt, welche Werte wir wollen, z. B. "current=temperature_2m,uv_index"
export async function holeWetter(lat, lon, parameter) {
    return ladeDaten(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&${parameter}&timezone=auto`);
}

// Holt Luftqualität und Pollen, z. B. "current=european_aqi,birch_pollen"
export async function holeLuft(lat, lon, parameter) {
    return ladeDaten(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&${parameter}&timezone=auto`);
}