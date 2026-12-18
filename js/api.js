// Holt Wetterdaten von Open-Meteo für einen Ort.
// "parameter" ist der Teil der URL, der sagt, welche Werte wir wollen.
export async function holeWetter(lat, lon, parameter) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&${parameter}&timezone=auto`;

    const antwort = await fetch(url);

    if (!antwort.ok) {
        throw new Error("Wetterdaten nicht erreichbar");
    }

    return antwort.json();
}