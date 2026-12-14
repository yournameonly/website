// Die Sammlung (nur Leinwände). Jedes Werk ist ein Eintrag.
// w, h, d = Breite, Höhe, Tiefe in cm.
// img     = Pfad zum Foto (z. B. 'bilder/ufer.jpg'). Solange leer, malt die Seite einen Platzhalter.
// relief  = optionales Streiflicht-Foto (z. B. 'bilder/ufer-streiflicht.jpg') für die 3D-Struktur.
export const WORKS = [
  { id: 'ultramarin', kind: 'leinwand', title: 'Ultramarin über Ocker', w: 50, h: 70, d: 2,
    style: 'felder', seed: 11, palette: ['#c99a4b', '#2b3fd6', '#1f2a6b', '#efe8d6', '#b5452f'] },
  { id: 'rosa-feld', kind: 'leinwand', title: 'Rosa Feld', w: 40, h: 40, d: 2,
    style: 'kreis', seed: 4, palette: ['#ead1c8', '#d96c5f', '#f6efe6', '#7a3b3b', '#3c3a5a'] },
  { id: 'gruene-stunde', kind: 'leinwand', title: 'Grüne Stunde', w: 60, h: 80, d: 2,
    style: 'gesten', seed: 7, palette: ['#2f4a3c', '#6f8f5e', '#d7c9a3', '#14231c', '#e07b39'] },
  { id: 'kleine-nacht', kind: 'leinwand', title: 'Kleine Nacht', w: 30, h: 40, d: 2,
    style: 'kreis', seed: 31, palette: ['#14172b', '#2d3570', '#e8c46a', '#5a6bb0', '#f3efe4'] },
  { id: 'ufer', kind: 'leinwand', title: 'Ufer', w: 70, h: 50, d: 2,
    style: 'felder', seed: 17, palette: ['#9db7c4', '#e7dfcf', '#4f6f7f', '#c2643c', '#23323a'] },
  { id: 'signalgelb', kind: 'leinwand', title: 'Signalgelb', w: 24, h: 30, d: 2,
    style: 'gesten', seed: 3, palette: ['#f1c21b', '#f7e7a1', '#1c1c1a', '#d9531e', '#fffaf0'] },
];
