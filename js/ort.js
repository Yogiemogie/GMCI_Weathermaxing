// Wird benutzt, solange noch keine Stadt gewählt wurde
const STANDARD_ORT = { name: "Hannover", lat: 52.37, lon: 9.73 };

// Merkt sich die Stadt im Browser
export function speichereOrt(ort) {
    localStorage.setItem("ort", JSON.stringify(ort));
}

// Gibt die gemerkte Stadt zurück, sonst Hannover
export function leseOrt() {
    const gespeichert = localStorage.getItem("ort");
    return gespeichert ? JSON.parse(gespeichert) : STANDARD_ORT;
}

// Schreibt den Stadtnamen oben rechts in die Kopfzeile
export function zeigeOrt() {
    document.getElementById("ort-name").textContent = leseOrt().name;
}