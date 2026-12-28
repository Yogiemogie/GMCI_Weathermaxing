import { holeWetter } from "./api.js";
import { leseOrt, zeigeOrt } from "./ort.js";

// Gewählte Stadt in der Kopfzeile
zeigeOrt();


// ---------- Zeitraum ----------

const SCHRITT = 15;   // Minuten, wie step="15" im HTML
const startSlider = document.getElementById("zeit-start");
const endeSlider = document.getElementById("zeit-ende");

// Macht aus Minuten seit Mitternacht eine Uhrzeit, z. B. 750 → "12:30"
function alsUhrzeit(minuten) {
    const stunden = String(Math.floor(minuten / 60)).padStart(2, "0");
    const rest = String(minuten % 60).padStart(2, "0");
    return `${stunden}:${rest}`;
}

function zeigeZeitraum() {
    const start = alsUhrzeit(Number(startSlider.value));
    const ende = alsUhrzeit(Number(endeSlider.value));
    document.getElementById("zeit-anzeige").textContent = `${start} – ${ende} Uhr`;
}

// "input" feuert schon während des Ziehens.
// Der Start bleibt immer mindestens einen Schritt vor dem Ende.
startSlider.addEventListener("input", () => {
    startSlider.value = Math.min(startSlider.value, endeSlider.value - SCHRITT);
    zeigeZeitraum();
});

endeSlider.addEventListener("input", () => {
    endeSlider.value = Math.max(endeSlider.value, Number(startSlider.value) + SCHRITT);
    zeigeZeitraum();
});

zeigeZeitraum();   // einmal beim Laden


// ---------- Sonne ----------

const figur = document.getElementById("sun-figur");

// Tauscht das Bild aus
function zeigeFigur(name, beschreibung) {
    figur.src = `img/${name}.svg`;
    figur.alt = beschreibung;
}


// ---------- Rechnen (Formeln siehe Konzept) ----------

const TAGESZIEL = 800;   // IE Vitamin D pro Tag
const UV_GRENZE = 3;     // darunter kaum Vitamin D und laut WHO kein Sonnenschutz nötig
const HITZE_GRENZE = 32; // °C gefühlt, ab hier Hitzschlag-Warnung
const STICH_MINUTEN = 30;   // so lange starke Sonne ohne Kopfbedeckung = Sonnenstich-Warnung

// Wert zu einer Minute des Tages. Die API liefert nur volle Stunden,
// dazwischen wird gleichmäßig übergeblendet: 12:30 = Mitte von 12 und 13 Uhr
function wertUm(werte, minute) {
    const stunde = Math.floor(minute / 60);
    const anteil = (minute % 60) / 60;
    return werte[stunde] * (1 - anteil) + werte[stunde + 1] * anteil;
}

// Größter Wert im Zeitraum
function maximum(werte, start, ende) {
    let groesster = -Infinity;
    for (let minute = start; minute <= ende; minute++) {
        groesster = Math.max(groesster, wertUm(werte, minute));
    }
    return groesster;
}

// Vitamin D in IE, auf 10 gerundet
function vitaminD(dosis, freieHaut) {
    // Sättigung: ab halber Sonnenbrand-Dosis nur noch halb so viel, ab Dosis 1 nichts mehr
    const begrenzt = Math.min(dosis, 1);
    const wirksam = begrenzt <= 0.5 ? begrenzt : 0.5 + (begrenzt - 0.5) / 2;
    return Math.round(4000 * wirksam * (freieHaut / 0.25) / 10) * 10;
}

// Dosis 1 = Sonnenbrand. Rechnet Minute für Minute, weil sich der UV-Index ändert.
function berechneGains(uvWerte, med, freieHaut, start, ende) {
    let dosis = 0;           // läuft bis Mitternacht weiter, um die Brand-Uhrzeit zu finden
    let dosisAmEnde = 0;     // nur im gewählten Zeitraum
    let brandUm = null;      // Minute des Tages, ab der Sonnenbrand droht

    for (let minute = start; minute < 1440; minute++) {
        const uv = wertUm(uvWerte, minute);
        if (uv < UV_GRENZE) continue;   // zählt weder für Gains noch für Sonnenbrand

        dosis += uv * 1.5 / med;
        if (minute < ende) dosisAmEnde = dosis;
        if (dosis >= 1 && brandUm === null) brandUm = minute + 1;
    }

    return {
        ie: vitaminD(dosisAmEnde, freieHaut),
        ieMax: Math.round(3000 * (freieHaut / 0.25)),
        dosis: dosisAmEnde,
        brandUm
    };
}

// Stufen der gefühlten Temperatur nach dem Deutschen Wetterdienst
function hitzeStufe(gefuehlt) {
    if (gefuehlt < 26) return { farbe: "sun-gruen", text: "Keine bis leichte Wärmebelastung" };
    if (gefuehlt < 32) return { farbe: "sun-gelb", text: "Mäßige Wärmebelastung" };
    if (gefuehlt < 38) return { farbe: "sun-orange", text: "Starke Wärmebelastung" };
    return { farbe: "sun-rot", text: "Extreme Wärmebelastung" };
}

// Starke Sonne: hoher UV-Index oder viel Strahlung (W/m²)
function starkeSonne(stunden, minute) {
    return wertUm(stunden.uv_index, minute) >= 6 || wertUm(stunden.shortwave_radiation, minute) >= 600;
}

// Mindestens 30 Minuten starke Sonne ohne Kopfbedeckung
function drohtSonnenstich(stunden, kopfbedeckung, start, ende) {
    if (kopfbedeckung) return false;

    let starkeMinuten = 0;
    for (let minute = start; minute < ende; minute++) {
        if (starkeSonne(stunden, minute)) starkeMinuten++;
    }
    return starkeMinuten >= STICH_MINUTEN;
}


// ---------- Bestes Zeitfenster ----------

const UV_SEHR_HOCH = 8;   // ab hier rät die WHO, die Sonne zu meiden
const LETZTE_MINUTE = 47 * 60 - 1;   // die Daten reichen bis morgen 23 Uhr

// Welche Dosis braucht man für das Tagesziel? (vitaminD rückwärts gerechnet)
function dosisFuerTagesziel(freieHaut) {
    const wirksam = TAGESZIEL / (4000 * (freieHaut / 0.25));
    const dosis = wirksam <= 0.5 ? wirksam : 0.5 + (wirksam - 0.5) * 2;
    return dosis < 0.85 ? dosis : 0.5;   // zu nah am Sonnenbrand: bei halber Dosis aufhören
}

// Geht ab "start" raus, bis das Ziel erreicht ist oder etwas dagegen spricht:
// Sonne zu schwach, UV-Index sehr hoch, zu heiß oder Sonnenstich-Gefahr
function pruefeStart(stunden, med, zielDosis, kopfbedeckung, start) {
    let dosis = 0;
    let starkeMinuten = 0;
    let minute = start;

    while (dosis < zielDosis && minute < LETZTE_MINUTE) {
        const uv = wertUm(stunden.uv_index, minute);
        const gefuehlt = Math.round(wertUm(stunden.apparent_temperature, minute));
        if (uv < UV_GRENZE || uv >= UV_SEHR_HOCH || gefuehlt >= HITZE_GRENZE) break;

        if (starkeSonne(stunden, minute)) starkeMinuten++;
        if (!kopfbedeckung && starkeMinuten >= STICH_MINUTEN) break;

        dosis += uv * 1.5 / med;
        minute++;
    }
    return { start, ende: minute, dosis: Math.min(dosis, zielDosis) };
}

// Probiert ab jetzt alle Startzeiten in 15-Minuten-Schritten durch, heute und morgen.
// Gibt das beste Fenster zurück oder null.
function besteZeit(stunden, med, freieHaut, kopfbedeckung, jetzt) {
    const zielDosis = dosisFuerTagesziel(freieHaut);
    const ersterStart = Math.ceil(jetzt / SCHRITT) * SCHRITT;
    let bestes = null;

    for (let start = ersterStart; start < LETZTE_MINUTE; start += SCHRITT) {
        const fenster = pruefeStart(stunden, med, zielDosis, kopfbedeckung, start);
        if (fenster.dosis === 0) continue;

        // Wichtigste Regel: mehr Vitamin D. Bei Gleichstand: heute vor morgen, dann das kürzere Fenster
        const gleichViel = bestes !== null && fenster.dosis === bestes.dosis;
        const gleicherTag = bestes !== null && (fenster.start < 1440) === (bestes.start < 1440);
        const kuerzer = bestes !== null && fenster.ende - fenster.start < bestes.ende - bestes.start;

        if (bestes === null || fenster.dosis > bestes.dosis || (gleichViel && gleicherTag && kuerzer)) {
            bestes = fenster;
        }
    }
    return bestes;
}


// ---------- Ergebnis-Karten ----------

// Schreibt mehrere Absätze in ein Feld. texte = Liste aus [Klasse, Text]
function zeigeTexte(id, texte) {
    const feld = document.getElementById(id);
    feld.textContent = "";

    for (const [klasse, text] of texte) {
        const absatz = document.createElement("p");
        absatz.className = klasse;
        absatz.textContent = text;
        feld.append(absatz);
    }
}

// Füllt die Hitze-Karte. Gibt true zurück, wenn es eine Warnung gibt.
function zeigeHitze(stunden, kopfbedeckung, start, ende) {
    const temperatur = Math.round(maximum(stunden.temperature_2m, start, ende));
    const gefuehlt = Math.round(maximum(stunden.apparent_temperature, start, ende));
    const stufe = hitzeStufe(gefuehlt);

    document.getElementById("hitze-wert").textContent = `Gefühlt bis ${gefuehlt} °C`;
    document.getElementById("hitze-ampel").className = `sun-ampel ${stufe.farbe}`;
    document.getElementById("hitze-stufe").textContent = stufe.text;

    const warnungen = [];
    if (drohtSonnenstich(stunden, kopfbedeckung, start, ende)) {
        warnungen.push(["sun-warnung", "Sonnenstich-Gefahr: Trage eine Kopfbedeckung und halte dich im Schatten auf."]);
    }
    if (gefuehlt >= HITZE_GRENZE) {
        warnungen.push(["sun-warnung", "Hitzschlag-Gefahr: Mach Pausen im Schatten, trink viel und meide die Mittagshitze."]);
    }

    const texte = [["sun-text", `Lufttemperatur bis ${temperatur} °C`], ...warnungen];
    if (warnungen.length === 0) texte.push(["sun-text", "Keine Hitze- oder Sonnenstich-Warnung für diesen Zeitraum."]);
    zeigeTexte("hitze-texte", texte);

    return warnungen.length > 0;
}

// Entscheidet Farbe und Texte im Gains-Meter
function gainsStufe(gains, uvZeitraum, uvTag) {
    if (gains.dosis >= 1) return {
        farbe: "sun-rot", titel: "Sonnenbrand-Dosis erreicht", warnung: true,
        text: `Sonnenbrand droht ab ca. ${alsUhrzeit(gains.brandUm)} Uhr. Geh vorher in den Schatten.`,
        zusatz: "Mehr Sonne bringt danach kein zusätzliches Vitamin D."
    };
    if (gains.dosis >= 0.85) return {
        farbe: "sun-rot", titel: "Fast Sonnenbrand", warnung: true,
        text: "Geh danach sofort in den Schatten.",
        zusatz: "Sonnencreme oder längere Kleidung schützen deine Haut."
    };
    if (gains.ie >= TAGESZIEL) return {
        farbe: "sun-gelb", titel: "Tagesziel erreicht", warnung: false,
        text: "Mehr Zeit in der Sonne bringt kaum zusätzliches Vitamin D."
    };
    if (uvTag < UV_GRENZE) return {
        farbe: "sun-gruen", titel: "Vitamin-D-Winter", warnung: false,
        text: `Der UV-Index kommt heute nur auf ${uvTag.toFixed(1)}. Unter 3 bildet die Haut kaum Vitamin D.`,
        zusatz: "Das ist im Winterhalbjahr normal."
    };
    if (uvZeitraum < UV_GRENZE) return {
        farbe: "sun-gruen", titel: "Sonne zu schwach", warnung: false,
        text: "In diesem Zeitraum liegt der UV-Index unter 3. Wähle eine Zeit näher am Mittag."
    };
    return {
        farbe: "sun-gruen", titel: "Tagesziel noch nicht erreicht", warnung: false,
        text: gains.ieMax < TAGESZIEL
            ? "Mit so wenig freier Haut ist das Tagesziel nicht erreichbar. Kürzere Ärmel helfen."
            : `Noch ${TAGESZIEL - gains.ie} IE bis zum Tagesziel.`
    };
}

// Füllt die Gains-Karte. Gibt true zurück, wenn es eine Warnung gibt.
function zeigeGains(uvWerte, med, freieHaut, start, ende) {
    const gains = berechneGains(uvWerte, med, freieHaut, start, ende);
    const stufe = gainsStufe(gains, maximum(uvWerte, start, ende), maximum(uvWerte, 0, 1439));

    const prozent = Math.round(gains.ie / TAGESZIEL * 100);
    document.getElementById("gains-wert").textContent = `${gains.ie} IE (${prozent} % vom Tagesziel)`;
    document.getElementById("gains-status").textContent = stufe.titel;

    // Meter: volle Länge = Maximum bis zum Sonnenbrand
    const balken = document.getElementById("meter-balken");
    balken.className = `sun-meter-balken ${stufe.farbe}`;
    balken.style.width = `${Math.min(100, gains.ie / gains.ieMax * 100)}%`;

    const ziel = document.getElementById("meter-ziel");
    ziel.hidden = gains.ieMax < TAGESZIEL;   // Winterjacke: Ziel nicht erreichbar
    ziel.style.left = `${TAGESZIEL / gains.ieMax * 100}%`;
    document.getElementById("meter-max").textContent = `max. ${gains.ieMax} IE bis Sonnenbrand`;

    const texte = [[stufe.warnung ? "sun-warnung" : "sun-text", stufe.text]];
    if (gains.dosis < 1 && gains.brandUm !== null) {
        texte.push(["sun-text", `Bleibst du länger draußen, droht ab ca. ${alsUhrzeit(gains.brandUm)} Uhr Sonnenbrand.`]);
    }
    if (stufe.zusatz) texte.push(["sun-text", stufe.zusatz]);   // nicht jede Stufe hat einen Zusatz
    zeigeTexte("gains-texte", texte);

    return stufe.warnung;
}

// Füllt die Karte "Wann rausgehen?"
function zeigeBesteZeit(stunden, med, freieHaut, kopfbedeckung, jetzt) {
    const fenster = besteZeit(stunden, med, freieHaut, kopfbedeckung, jetzt);
    const wert = document.getElementById("fenster-wert");
    const status = document.getElementById("fenster-status");

    if (fenster === null) {
        const zuSchwach = maximum(stunden.uv_index, jetzt, LETZTE_MINUTE) < UV_GRENZE;
        wert.textContent = "Keine passende Zeit";
        status.textContent = zuSchwach ? "Sonne zu schwach" : "Zu heiß oder UV-Index zu hoch";
        zeigeTexte("fenster-texte", [["sun-text", zuSchwach
            ? "Bis morgen Abend bleibt der UV-Index unter 3. Für Vitamin D reicht das nicht."
            : "Bis morgen Abend gibt es kein Zeitfenster ohne Warnung. Bleib tagsüber besser im Schatten."]]);
        return;
    }

    const tag = fenster.start < 1440 ? "Heute" : "Morgen";
    const minuten = fenster.ende - fenster.start;
    const ie = vitaminD(fenster.dosis, freieHaut);
    const uv = maximum(stunden.uv_index, fenster.start, fenster.ende - 1).toFixed(1);

    wert.textContent = `${tag} ${alsUhrzeit(fenster.start % 1440)} – ${alsUhrzeit(fenster.ende % 1440)} Uhr`;
    status.textContent = ie >= TAGESZIEL
        ? `${minuten} Minuten reichen für dein Tagesziel`
        : `${minuten} Minuten bringen ${ie} IE`;
    zeigeTexte("fenster-texte", [
        ["sun-text", `UV-Index bis ${uv}, du bleibst unter der Sonnenbrand-Grenze.`],
        ["sun-text", "Zeiten mit starker Hitze oder sehr hohem UV-Index (ab 8) sind ausgenommen."]
    ]);
}


// ---------- Button und Eingaben ----------

const hinweis = document.getElementById("hinweis");
const karten = document.getElementById("empfehlungen");

async function berechne() {
    if (!document.querySelector('input[name="hauttyp"]:checked') ||
        !document.querySelector('input[name="outfit"]:checked')) {
        hinweis.textContent = "Bitte wähle Hauttyp und Outfit.";
        return;   // Fragezeichen bleibt
    }

    hinweis.textContent = "Lade Wetterdaten …";
    try {
        const ort = leseOrt();
        const daten = await holeWetter(ort.lat, ort.lon,
            "current=temperature_2m&hourly=uv_index,temperature_2m,apparent_temperature,shortwave_radiation&forecast_days=2");
        const stunden = daten.hourly;   // Stelle 0 = heute 0 Uhr, 13 = heute 13 Uhr

        // Eingaben erst jetzt lesen, falls sie beim Laden noch geändert wurden
        const med = Number(document.querySelector('input[name="hauttyp"]:checked').value);
        const freieHaut = Number(document.querySelector('input[name="outfit"]:checked').value);
        const kopfbedeckung = document.getElementById("kopfbedeckung").checked;
        const start = Number(startSlider.value);
        const ende = Number(endeSlider.value);

        // Aktuelle Uhrzeit in der gewählten Stadt, z. B. "2026-12-28T14:15" → 855 Minuten
        const [stunde, minute] = daten.current.time.slice(11).split(":").map(Number);
        const jetzt = stunde * 60 + minute;

        const hitzeWarnung = zeigeHitze(stunden, kopfbedeckung, start, ende);
        const brandWarnung = zeigeGains(stunden.uv_index, med, freieHaut, start, ende);
        zeigeBesteZeit(stunden, med, freieHaut, kopfbedeckung, jetzt);

        // Mit Warnung Sonnenbrille, sonst freundlich
        if (hitzeWarnung || brandWarnung) {
            zeigeFigur("sonne-brille", "Sonne mit Sonnenbrille, es gibt eine Warnung");
        } else {
            zeigeFigur("sonne-freundlich", "Freundliche Sonne, keine Warnung");
        }

        hinweis.textContent = "";
        karten.classList.remove("versteckt");
        karten.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (fehler) {
        hinweis.textContent = "Wetterdaten gerade nicht verfügbar.";
        console.error(fehler);
    }
}

document.getElementById("berechnen").addEventListener("click", berechne);

// Eingabe geändert: altes Ergebnis gilt nicht mehr
document.querySelector(".sun-eingaben").addEventListener("change", () => {
    zeigeFigur("sonne-frage", "Sonne mit Fragezeichen");
    karten.classList.add("versteckt");
    hinweis.textContent = "";
});
