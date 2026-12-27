// Alle Trailer, der neueste zuerst. Der oberste läuft auf der Vitrea-Seite groß.
//
// Neuer Trailer: Datei und Vorschaubild in den Ordner "trailer" legen und hier "datei",
// "bild" und "dauer" eintragen. Ohne "datei" steht auf der Seite "Trailer folgt".
// "voll" ist der Link zur Fassung in voller Qualität und darf leer bleiben.

const VOLL = "https://github.com/Niveeyy/Vitrea-Releases/releases/download/trailers/";
const TRAILER = [
  { id: "trailer-1.4", version: "1.4", titel: "Version 1.4", text: "Mehr Musik, mehr Tempo.", dauer: "1:00", datei: "trailer/vitrea-1.4.mp4", bild: "trailer/vitrea-1.4.jpg", voll: VOLL + "Vitrea-Trailer-1.4.mp4" },
  { id: "trailer-1.4-lang", version: "1.4 lang", titel: "Version 1.4, lange Fassung", text: "Fast ganz Vitrea in zweieinhalb Minuten.", dauer: "2:30", datei: "trailer/vitrea-1.4-lang.mp4", bild: "trailer/vitrea-1.4-lang.jpg", voll: VOLL + "Vitrea-Trailer-1.4-long.mp4" },
  { id: "trailer-1.3", version: "1.3", titel: "Version 1.3", text: "Wiedergabeliste, Equalizer und Mini-Player.", dauer: "1:25", datei: "trailer/vitrea-1.3.mp4", bild: "trailer/vitrea-1.3.jpg", voll: VOLL + "Vitrea-Trailer-1.3.mp4" },
  { id: "trailer-1.2", version: "1.2", titel: "Version 1.2", text: "", dauer: "", datei: "", bild: "", voll: "" },
  { id: "trailer-1.1", version: "1.1", titel: "Version 1.1", text: "Der allererste Trailer.", dauer: "1:05", datei: "trailer/vitrea-1.1.mp4", bild: "trailer/vitrea-1.1.jpg", voll: VOLL + "Vitrea-Trailer-1.1.mp4" },
];
