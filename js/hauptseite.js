import { holeWetter, holeLuft } from "./api.js";
import { leseOrt, zeigeOrt } from "./ort.js";

const ort = leseOrt();
zeigeOrt();


// ---------- Hilfsfunktionen ----------

// Macht aus "2026-12-25T15:30" → "15:30", am nächsten Tag → "morgen 15:30"
// "jetzt" ist die erste Zeit aus den Daten
function uhrzeit(zeit, jetzt) {
    const morgen = zeit.slice(0, 10) !== jetzt.slice(0, 10);
    return (morgen ? "morgen " : "") + zeit.slice(11, 16);
}

// Macht aus Grad eine Himmelsrichtung, z. B. 225 → "SW"
function himmelsrichtung(grad) {
    const richtungen = ["N", "NO", "O", "SO", "S", "SW", "W", "NW"];
    return richtungen[Math.round(grad / 45) % 8];
}

// Regenstärke nach den Stufen des Deutschen Wetterdienstes (mm pro Stunde)
function regenStaerke(mmProStunde) {
    if (mmProStunde < 2.5) return "leicht";
    if (mmProStunde < 10) return "mäßig";
    if (mmProStunde < 50) return "stark";
    return "sehr stark";
}

// Stufen des UV-Index (WHO)
function uvStufe(uv) {
    if (uv < 3) return "niedrig";
    if (uv < 6) return "mäßig";
    if (uv < 8) return "hoch";
    if (uv < 11) return "sehr hoch";
    return "extrem";
}

// Stufen des europäischen Luftqualitätsindex
function luftStufe(aqi) {
    if (aqi < 20) return "gut";
    if (aqi < 40) return "ordentlich";
    if (aqi < 60) return "mäßig";
    if (aqi < 80) return "schlecht";
    if (aqi < 100) return "sehr schlecht";
    return "extrem schlecht";
}


// ---------- Daten für die drei Spalten ----------
// Jede Funktion gibt zurück: gross = Hauptwert, zeilen = [Name, Wert]

async function sunDaten() {
    const daten = await holeWetter(ort.lat, ort.lon, "current=temperature_2m,uv_index");
    const uv = daten.current.uv_index;

    return {
        gross: `${Math.round(daten.current.temperature_2m)} °C`,
        zeilen: [["UV-Index", `${uv.toFixed(1)} (${uvStufe(uv)})`]]
    };
}

// Wind jetzt, dazu Regen und stärkster Wind der nächsten 24 Stunden
async function rainDaten() {
    const daten = await holeWetter(ort.lat, ort.lon,
        "current=wind_speed_10m,wind_direction_10m" +
        "&minutely_15=precipitation,snowfall&forecast_minutely_15=97" +
        "&hourly=wind_speed_10m,wind_direction_10m&forecast_hours=24");
    const regen = regenDaten(daten.minutely_15);

    return {
        gross: regen.gross,
        zeilen: [
            regen.zeile,
            ["Wind jetzt", windJetzt(daten.current)],
            ["Max. Wind", windMax(daten.hourly)]
        ]
    };
}

function regenDaten(werte) {
    const zeiten = werte.time;
    const mengen = werte.precipitation;   // mm in den 15 Minuten VOR der Uhrzeit

    // Erste Viertelstunde mit Niederschlag. Stelle 0 ist schon vorbei.
    const start = mengen.findIndex((menge, i) => i > 0 && menge >= 0.1);
    if (start === -1) return { gross: "Kein Regen", zeile: ["Zeitraum", "nächste 24 h"] };

    // Stärkste Viertelstunde, mal 4 = mm pro Stunde
    const maximum = Math.max(...mengen.slice(1)) * 4;

    const art = werte.snowfall[start] > 0 ? "Schnee" : "Regen";
    const beginn = zeiten[start - 1];     // die Viertelstunde beginnt 15 Minuten früher
    const wann = start === 1 ? "jetzt" : `ab ${uhrzeit(beginn, zeiten[0])}`;

    return {
        gross: `${art} ${wann}`,
        zeile: ["Stärke", `max. ${maximum.toFixed(1)} mm/h (${regenStaerke(maximum)})`]
    };
}

function windJetzt(aktuell) {
    const richtung = himmelsrichtung(aktuell.wind_direction_10m);
    return `${Math.round(aktuell.wind_speed_10m)} km/h aus ${richtung}`;
}

function windMax(werte) {
    const staerkster = Math.max(...werte.wind_speed_10m);
    const i = werte.wind_speed_10m.indexOf(staerkster);
    const richtung = himmelsrichtung(werte.wind_direction_10m[i]);
    const wann = uhrzeit(werte.time[i], werte.time[0]);

    return `${Math.round(staerkster)} km/h aus ${richtung} (${wann})`;
}

// Luftqualität jetzt und stärkste Pollen der nächsten 24 Stunden
async function airDaten() {
    const daten = await holeLuft(ort.lat, ort.lon,
        "current=european_aqi&forecast_hours=24" +
        "&hourly=alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen");
    const aqi = daten.current.european_aqi;

    return {
        gross: aqi === null ? "Keine Luftdaten" : `Luft ${luftStufe(aqi)}`,
        zeilen: [
            ["Luftindex", aqi === null ? "keine Daten" : Math.round(aqi)],
            ["Pollen", pollenMax(daten.hourly)]
        ]
    };
}

function pollenMax(werte) {
    const arten = {
        alder_pollen: "Erle",
        birch_pollen: "Birke",
        grass_pollen: "Gräser",
        mugwort_pollen: "Beifuß",
        olive_pollen: "Olive",
        ragweed_pollen: "Ambrosia"
    };

    let maximum = -1;
    let staerkste = "";

    for (const art in arten) {
        // Außerhalb von Europa gibt es keine Pollendaten (null)
        const zahlen = werte[art].filter((wert) => wert !== null);
        const hoechster = Math.max(-1, ...zahlen);
        if (hoechster > maximum) {
            maximum = hoechster;
            staerkste = arten[art];
        }
    }

    if (maximum === -1) return "keine Daten";
    if (maximum < 1) return "kaum";
    return `max. ${Math.round(maximum)}/m³ (${staerkste})`;
}


// ---------- Warnung für Wetterfühlige ----------

// 0 = gering, 1 = mittel, 2 = hoch. Steigen und Fallen zählen gleich viel.
function stufe(aenderung, abMittel, abHoch) {
    const betrag = Math.abs(aenderung);
    if (betrag >= abHoch) return 2;
    if (betrag >= abMittel) return 1;
    return 0;
}

// Prüft auf einen Wetterumschwung (eigene Faustregeln, siehe Konzept)
function pruefeUmschwung(daten) {
    // Stelle 0 = vor 24 Stunden, 24 = jetzt, 48 = in 24 Stunden
    const druck = daten.hourly.pressure_msl;
    const bisher = Math.round(druck[24] - druck[0]);
    const kommend = Math.round(druck[48] - druck[24]);

    // Höchsttemperatur: heute minus gestern
    const [gestern, heute] = daten.daily.temperature_2m_max;
    const temperatur = Math.round(heute - gestern);

    // Beim Luftdruck zählt die größere der beiden Änderungen
    const kommt = Math.abs(kommend) >= Math.abs(bisher);
    const druckAenderung = kommt ? kommend : bisher;

    const druckStufe = stufe(druckAenderung, 4, 8);     // hPa
    const temperaturStufe = stufe(temperatur, 5, 8);    // °C

    const gruende = [];
    if (druckStufe > 0) {
        const hPa = Math.abs(druckAenderung);
        gruende.push(kommt
            ? `Der Luftdruck ${druckAenderung > 0 ? "steigt" : "fällt"} in den nächsten 24 h um ${hPa} hPa.`
            : `Der Luftdruck ist in den letzten 24 h um ${hPa} hPa ${druckAenderung > 0 ? "gestiegen" : "gefallen"}.`);
    }
    if (temperaturStufe > 0) {
        gruende.push(`Heute ist es ${Math.abs(temperatur)} °C ${temperatur > 0 ? "wärmer" : "kälter"} als gestern.`);
    }

    return { stufe: Math.max(druckStufe, temperaturStufe), gruende };
}

// Zeigt das Banner nur, wenn es einen Umschwung gibt
async function zeigeWarnung() {
    const banner = document.getElementById("warnung");

    try {
        const daten = await holeWetter(ort.lat, ort.lon,
            "hourly=pressure_msl&past_hours=24&forecast_hours=25" +
            "&daily=temperature_2m_max&past_days=1&forecast_days=1");
        const umschwung = pruefeUmschwung(daten);

        if (umschwung.stufe === 0) return;   // Banner bleibt versteckt

        const titel = umschwung.stufe === 2 ? "Starker Wetterumschwung" : "Wetterumschwung";
        banner.innerText =
            `⚠️ ${titel}: ${umschwung.gruende.join(" ")}\n` +
            "Wetterfühlige können Kopfschmerzen oder Kreislaufprobleme bekommen. Grobe Schätzung, keine medizinische Beratung.";
        banner.classList.toggle("warnung-hoch", umschwung.stufe === 2);
    } catch (fehler) {
        banner.innerText = "Hinweis für Wetterfühlige gerade nicht verfügbar";
        console.error(fehler);
    }

    banner.hidden = false;
}


// ---------- Anzeigen ----------

// Erstellt ein Element mit Klasse und Text
function element(art, klasse, text) {
    const neu = document.createElement(art);
    neu.className = klasse;
    neu.textContent = text;
    return neu;
}

// Füllt das Feld. Geht etwas schief, betrifft es nur diese Spalte.
async function zeige(id, holeDaten) {
    const feld = document.getElementById(id);
    feld.textContent = "Lade Daten …";

    try {
        const daten = await holeDaten();
        feld.textContent = "";
        feld.append(element("p", "werte-gross", daten.gross));

        for (const [name, wert] of daten.zeilen) {
            const zeile = element("p", "werte-zeile", "");
            zeile.append(element("span", "werte-name", name), element("span", "werte-wert", wert));
            feld.append(zeile);
        }
    } catch (fehler) {
        feld.textContent = "Gerade nicht verfügbar";
        console.error(fehler);
    }
}

zeige("sun-werte", sunDaten);
zeige("rain-werte", rainDaten);
zeige("air-werte", airDaten);
zeigeWarnung();
