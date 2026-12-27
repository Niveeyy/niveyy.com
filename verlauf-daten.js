// Inhalt der Verlauf-Seite. Neuestes steht oben.
//
// YouTube: Neues Video einfach oben als Zeile ergänzen. "datum" als "2026-12-31".
// "bild" ist das Thumbnail aus dem Ordner "bilder", ohne Bild bleibt der Platz frei. "fuer" ist der kleine Zusatz.
//
// Vitrea und Vaultify: Neue Versionen holt sich die Seite selbst von GitHub.
// Ein eigener Eintrag hier hat Vorrang vor dem Text von GitHub.

const VERLAUF = {
  youtube: [
    { titel: "Mario Kart World is a $80 Album", datum: "2026-12-26", fuer: "13 Minuten", text: "Wie Nintendo den Soundtrack mit über 200 Arrangements gemacht hat.", url: "https://www.youtube.com/watch?v=NPoad_bF26w", bild: "bilder/yt-NPoad_bF26w.jpg" },
    { titel: "The CRAZY Story of THE SPACE RACE", datum: "2026-05-24", fuer: "15 Minuten", text: "Vom Kalten Krieg über die Mondlandung bis zu Artemis II.", url: "https://www.youtube.com/watch?v=5GgypE7euVA", bild: "bilder/yt-5GgypE7euVA.jpg" },
    { titel: "Kanal eröffnet", datum: "2025-08-22", ohneBild: true },
  ],

  vitrea: [
    { titel: "1.4", tag: "v1.4.0", datum: "2026-12-27", fuer: "Windows, Mac und Linux", text: "Liedtexte laufen mit der Musik mit und lassen sich aus dem Gesang erstellen. Kopieren per Rechtsklick und Strg + C. Die Zeitleiste folgt beim Ziehen sofort." },
    { titel: "1.3", tag: "v1.3.0", datum: "2026-12-26", fuer: "Windows, Mac und Linux", text: "Wiedergabeliste, Mini-Player und Equalizer. Doppelte Bilder finden. Große Fotos öffnen schneller." },
    { titel: "1.2", tag: "v1.2.0", datum: "2026-12-26", fuer: "Windows, Mac und Linux", text: "Videos auf eine Zielgröße verkleinern, PDF-Seiten sortieren und zusammenfügen, Hintergrund aus Bildern entfernen, Videos weiterschauen." },
    { titel: "1.1", tag: "v1.1.0", datum: "2026-12-25", fuer: "Windows, zum ersten Mal auch Mac und Linux", text: "PDF, ZIP und MIDI. Viele Bilder auf einmal umwandeln, Screenshots, Texterkennung und Bild-in-Bild." },
    { titel: "1.0", tag: "v1.0.0", datum: "2026-12-25", fuer: "Windows", text: "Die erste Version." },
  ],

  vaultify: [
    { titel: "1.0", tag: "v1.0.0", datum: "2026-12-26", text: "Neues Layout mit Tabs oben und schwebendem Player. Eigenes Künstlerprofil, eine Ansicht für den laufenden Song und ein eigenes Logo." },
    { titel: "0.18.102", tag: "v0.18.102", datum: "2026-12-24", text: "Der Name Vaultify. Login in Magenta und die erste Version für Linux." },
    { titel: "0.18.101", tag: "v0.18.101", datum: "2026-12-24", text: "Test für automatische Updates." },
    { titel: "0.18.100", tag: "v0.18.100", datum: "2026-12-24", text: "Eigene Dateien als richtige Alben, Farbverlauf passend zum Cover, neue Schrift und ein Installer für Windows." },
    { titel: "0.1", tag: "fork-v0.1", datum: "2026-12-22", text: "Der Anfang: Eigene Dateien spielen mitten in der Playlist." },
  ],

  ipad: [
    { titel: "Version 1", datum: "", offen: "In Arbeit", text: "Alben, Cover und Tags im neuen Design." },
    { titel: "Test-App", datum: "2026-12-26", text: "Musikordner öffnen, eigene Songs abspielen und eine Spotify-Playlist starten." },
  ],
};
